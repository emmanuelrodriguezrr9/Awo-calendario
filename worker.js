function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'OPTIONS') {
      return json({ ok: true });
    }

    // API routes backed by Cloudflare D1 (env.DB)
    if (path.startsWith('/api/')) {
      if (!env.DB) {
        return json({ error: 'D1 binding DB no está configurado aún.' }, 503);
      }

      try {
        if (path === '/api/state' && request.method === 'GET') {
          const [usersRes, bookingsRes, blockedRes, pkgsRes, paysRes, suppsRes, routinesRes] = await Promise.all([
            env.DB.prepare('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC').all(),
            env.DB.prepare('SELECT * FROM bookings ORDER BY date_iso, time').all(),
            env.DB.prepare('SELECT slot_key FROM blocked_slots').all(),
            env.DB.prepare('SELECT * FROM packages').all(),
            env.DB.prepare('SELECT * FROM payment_reminders').all(),
            env.DB.prepare('SELECT * FROM supplement_requests').all(),
            env.DB.prepare('SELECT * FROM routines').all()
          ]);

          const blockedSlots = {};
          for (const row of (blockedRes.results || [])) blockedSlots[row.slot_key] = true;

          return json({
            ok: true,
            users: usersRes.results || [],
            bookings: (bookingsRes.results || []).map(r => ({
              id: r.id,
              userId: r.user_id,
              serviceId: r.service_id,
              dateIso: r.date_iso,
              time: r.time,
              clientName: r.client_name,
              phone: r.phone,
              modality: r.modality,
              paymentStatus: r.payment_status,
              attendance: r.attendance || null,
              notes: r.notes || '',
              createdAt: r.created_at,
              isMine: false
            })),
            blockedSlots,
            packages: (pkgsRes.results || []).map(r => ({
              id: r.id,
              clientName: r.client_name,
              phone: r.phone || '',
              total: r.total,
              remaining: r.remaining
            })),
            paymentReminders: (paysRes.results || []).map(r => ({
              id: r.id,
              clientName: r.client_name,
              phone: r.phone || '',
              concept: r.concept,
              amount: r.amount,
              dueDate: r.due_date || '',
              status: r.status,
              reminded: Boolean(r.reminded),
              isMine: false
            })),
            supplementRequests: (suppsRes.results || []).map(r => ({
              id: r.id,
              clientName: r.client_name,
              supplementName: r.supplement_name,
              price: r.price || '',
              intent: r.intent,
              status: r.status,
              isMine: false
            })),
            routines: (routinesRes.results || []).map(r => ({
              id: r.id,
              clientName: r.client_name,
              phone: r.phone || '',
              title: r.title,
              exercises: JSON.parse(r.exercises_json || '[]'),
              notes: r.notes || ''
            }))
          });
        }

        if (path === '/api/register' && request.method === 'POST') {
          const body = await request.json();
          const name = String(body.name || '').trim();
          const email = String(body.email || '').trim().toLowerCase();
          const phone = String(body.phone || '').trim();
          const password = String(body.password || '');
          if (!name || !email || !phone || password.length < 4) {
            return json({ error: 'Completa todos los campos (clave mín. 4 caracteres).' }, 400);
          }
          const exists = await env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?').bind(email).first();
          if (exists) {
            return json({ error: 'Ya existe una cuenta registrada con ese correo.' }, 409);
          }
          const id = 'u_' + Date.now();
          await env.DB.prepare(
            'INSERT INTO users (id, name, email, phone, password, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).bind(id, name, email, phone, password, 'client', Date.now()).run();
          return json({ ok: true, user: { id, name, email, phone, role: 'client' } }, 201);
        }

        if (path === '/api/login' && request.method === 'POST') {
          const body = await request.json();
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          const user = await env.DB.prepare(
            'SELECT id, name, email, phone, role FROM users WHERE LOWER(email) = ? AND password = ?'
          ).bind(email, password).first();
          if (!user) {
            return json({ error: 'Correo o contraseña incorrectos.' }, 401);
          }
          return json({ ok: true, user });
        }

        if (path === '/api/change-password' && request.method === 'POST') {
          const body = await request.json();
          const userId = String(body.userId || '');
          const newPassword = String(body.newPassword || '');
          if (!userId || newPassword.length < 4) {
            return json({ error: 'Clave inválida.' }, 400);
          }
          await env.DB.prepare('UPDATE users SET password = ? WHERE id = ?').bind(newPassword, userId).run();
          return json({ ok: true });
        }

        if (path === '/api/save' && request.method === 'POST') {
          const body = await request.json();
          const stmts = [];

          if (Array.isArray(body.bookings)) {
            stmts.push(env.DB.prepare('DELETE FROM bookings'));
            for (const b of body.bookings) {
              stmts.push(env.DB.prepare(
                'INSERT INTO bookings (id, user_id, service_id, date_iso, time, client_name, phone, modality, payment_status, attendance, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
              ).bind(
                b.id, b.userId || null, b.serviceId, b.dateIso, b.time,
                b.clientName, b.phone, b.modality, b.paymentStatus || 'pending',
                b.attendance || null, b.notes || '', b.createdAt || Date.now()
              ));
            }
          }

          if (body.blockedSlots && typeof body.blockedSlots === 'object') {
            stmts.push(env.DB.prepare('DELETE FROM blocked_slots'));
            for (const [k, v] of Object.entries(body.blockedSlots)) {
              if (v) stmts.push(env.DB.prepare('INSERT INTO blocked_slots (slot_key) VALUES (?)').bind(k));
            }
          }

          if (Array.isArray(body.packages)) {
            stmts.push(env.DB.prepare('DELETE FROM packages'));
            for (const p of body.packages) {
              stmts.push(env.DB.prepare(
                'INSERT INTO packages (id, client_name, phone, total, remaining) VALUES (?, ?, ?, ?, ?)'
              ).bind(p.id, p.clientName, p.phone || '', Number(p.total) || 8, Number(p.remaining) || 0));
            }
          }

          if (Array.isArray(body.paymentReminders)) {
            stmts.push(env.DB.prepare('DELETE FROM payment_reminders'));
            for (const p of body.paymentReminders) {
              stmts.push(env.DB.prepare(
                'INSERT INTO payment_reminders (id, client_name, phone, concept, amount, due_date, status, reminded) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
              ).bind(p.id, p.clientName, p.phone || '', p.concept, p.amount, p.dueDate || '', p.status || 'pending', p.reminded ? 1 : 0));
            }
          }

          if (Array.isArray(body.supplementRequests)) {
            stmts.push(env.DB.prepare('DELETE FROM supplement_requests'));
            for (const s of body.supplementRequests) {
              stmts.push(env.DB.prepare(
                'INSERT INTO supplement_requests (id, client_name, supplement_name, price, intent, status) VALUES (?, ?, ?, ?, ?, ?)'
              ).bind(s.id, s.clientName, s.supplementName, s.price || '', s.intent, s.status || 'pending'));
            }
          }

          if (Array.isArray(body.routines)) {
            stmts.push(env.DB.prepare('DELETE FROM routines'));
            for (const r of body.routines) {
              stmts.push(env.DB.prepare(
                'INSERT INTO routines (id, client_name, phone, title, exercises_json, notes) VALUES (?, ?, ?, ?, ?, ?)'
              ).bind(r.id, r.clientName, r.phone || '', r.title, JSON.stringify(r.exercises || []), r.notes || ''));
            }
          }

          if (stmts.length > 0) {
            await env.DB.batch(stmts);
          }
          return json({ ok: true });
        }

        return json({ error: 'Ruta API no encontrada' }, 404);
      } catch (err) {
        return json({ error: String(err && err.message ? err.message : err) }, 500);
      }
    }

    // Serve static frontend files from ./public
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Assets no configurados', { status: 404 });
  }
};
