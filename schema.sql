-- Awo Calendario - Esquema para Cloudflare D1 (SQLite)
-- Pega y ejecuta este script en Cloudflare Dashboard > Storage & databases > D1 > Console

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  service_id TEXT NOT NULL,
  date_iso TEXT NOT NULL,
  time TEXT NOT NULL,
  client_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  modality TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  attendance TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blocked_slots (
  slot_key TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  phone TEXT,
  total INTEGER NOT NULL,
  remaining INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_reminders (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  phone TEXT,
  concept TEXT NOT NULL,
  amount TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reminded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS supplement_requests (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  supplement_name TEXT NOT NULL,
  price TEXT,
  intent TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  phone TEXT,
  title TEXT NOT NULL,
  exercises_json TEXT NOT NULL,
  notes TEXT
);

-- Cuenta inicial del entrenador (Emmanuel Rodríguez)
INSERT OR IGNORE INTO users (id, name, email, phone, password, role, created_at)
VALUES ('u_trainer', 'Emmanuel Rodríguez', 'emmanuel@awocalendario.com', '+57 300 000 0000', '2026', 'trainer', 1735490000000);
