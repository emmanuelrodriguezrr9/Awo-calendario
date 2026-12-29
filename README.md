# Awo Calendario — Cloudflare Workers + D1

Paquete completo listo para conectar tu aplicación **Awo Calendario** con una base de datos real **Cloudflare D1 (gratis)** sin instalar nada en tu computadora.

## Pasos en Cloudflare Dashboard (5 minutos)

1. **Crea la base de datos D1:**
   - En Cloudflare, ve a **Storage & databases** > **D1 SQL Database** > **Create**.
   - Escribe el nombre **`awo-calendario-db`** y pulsa **Create**.
   - Copia el **Database ID** que aparece en la pantalla.

2. **Crea las tablas:**
   - Dentro de tu nueva base de datos `awo-calendario-db`, abre la pestaña **Console**.
   - Abre el archivo `schema.sql` de este ZIP, copia todo su contenido, pégalo en la consola y pulsa **Execute**.

3. **Actualiza `wrangler.toml`:**
   - Abre `wrangler.toml` con el Bloc de notas y reemplaza `PEGA_AQUI_TU_DATABASE_ID` por el **Database ID** que copiaste en el paso 1.

4. **Sube los archivos a GitHub:**
   - Sube a tu repositorio **`Awo-calendario`** en GitHub:
     - `worker.js`
     - `wrangler.toml`
     - `schema.sql`
     - La carpeta `public/` (con `index.html`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`)
   - Haz clic en **Commit changes**.

5. **Conecta el binding en tu Worker (si Cloudflare te lo pide):**
   - Ve a **Workers & Pages** > **`emmanuelrtrainer`** > **Settings** > **Bindings** > **Add** > **D1 database**.
   - **Variable name:** `DB`
   - **D1 database:** `awo-calendario-db`
   - Guarda y espera 30 segundos a que Cloudflare publique la nueva versión.

## Cuenta inicial de Entrenador
- **Correo:** `emmanuel@awocalendario.com`
- **Contraseña:** `2026`
