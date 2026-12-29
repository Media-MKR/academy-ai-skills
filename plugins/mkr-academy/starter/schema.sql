-- Tables and empty defaults. The student's own values go in content.sql, not here.
-- Safe to run again: it only creates what is missing and never overwrites saved data.
-- items = what the business offers: product, service, file, treatment, catalogue line.
CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, name TEXT NOT NULL, section TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
  price INTEGER, cost INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
-- Every item has at least one variant (label '' when there is no size or colour). stock NULL = unlimited.
CREATE TABLE IF NOT EXISTS variants (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL, label TEXT NOT NULL DEFAULT '',
  stock INTEGER CHECK (stock IS NULL OR stock >= 0), UNIQUE (item_id, label));
-- A photo is either a file in public/ (url) or an upload from the dashboard (data).
CREATE TABLE IF NOT EXISTS images (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL, url TEXT, data BLOB);
CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now')), done_at TEXT,
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
  item_id INTEGER, variant_id INTEGER, item_name TEXT NOT NULL DEFAULT '', qty INTEGER NOT NULL DEFAULT 1,
  price INTEGER NOT NULL DEFAULT 0, cost INTEGER NOT NULL DEFAULT 0, fee INTEGER NOT NULL DEFAULT 0, ship_cost INTEGER NOT NULL DEFAULT 0, return_cost INTEGER NOT NULL DEFAULT 0,
  day TEXT, slot TEXT, tracking TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT 'site', stock_taken INTEGER NOT NULL DEFAULT 0);
-- Two visitors can never hold the same appointment.
CREATE UNIQUE INDEX IF NOT EXISTS one_booking_per_slot ON requests (day, slot) WHERE kind = 'booking' AND status <> 'cancelled';
CREATE TABLE IF NOT EXISTS request_log (id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL, at TEXT NOT NULL DEFAULT (datetime('now')), text TEXT NOT NULL);
-- A customer's own account. phone is a cleaned key (phoneKey), pass is salt:hash. Links live in their own table so older sites gain accounts without changing requests.
CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', pass TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS customer_requests (request_id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY, day TEXT NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, at INTEGER NOT NULL);
-- Keys starting with _ are never sent to visitors.
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES
 ('name', '[اسم المشروع]'), ('phone', ''), ('whatsapp', ''), ('email', ''), ('address', ''),
 ('headline', '[العنوان الرئيسي]'), ('subheadline', ''), ('about', ''), ('delivery_text', ''), ('returns_text', ''), ('privacy', ''),
 ('fee', '0'), ('_ship_cost', '0'), ('_return_cost', '0'),
 ('hours_1', '09:00-12:00, 14:00-18:00'), ('hours_2', '09:00-12:00, 14:00-18:00'), ('hours_3', '09:00-12:00, 14:00-18:00'),
 ('hours_4', '09:00-12:00, 14:00-18:00'), ('hours_5', '09:00-12:00, 14:00-18:00'), ('hours_6', ''), ('hours_0', ''),
 ('slot_minutes', '30'), ('closed_days', '');
