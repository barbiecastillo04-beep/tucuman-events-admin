import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Asegurarse de que el directorio data exista
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbFile = path.join(dataDir, 'places.db');
const db = new Database(dbFile);

// Inicializar la tabla si no existe
db.exec(`
  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    category TEXT NOT NULL,
    source TEXT NOT NULL,
    fetch_date TEXT NOT NULL,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    place_id TEXT NOT NULL,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    price TEXT NOT NULL,
    description TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY(place_id) REFERENCES places(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details TEXT,
    timestamp TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    timestamp TEXT NOT NULL
  );
`);

export interface Place {
  id: string;
  name: string;
  location: string;
  category: string;
  source: string;
  fetch_date: string;
  is_active: number;
}

export interface Event {
  id: string;
  place_id: string;
  title: string;
  date: string;
  price: string;
  description: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entity_id: string;
  details: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  message: string;
  is_read: number;
  timestamp: string;
}

export function logAudit(action: string, entity: string, entityId: string, details?: any) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (id, action, entity, entity_id, details, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      action,
      entity,
      entityId,
      details ? JSON.stringify(details) : null,
      new Date().toISOString()
    );
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}

export function createNotification(message: string) {
  try {
    db.prepare(`
      INSERT INTO notifications (id, message, is_read, timestamp)
      VALUES (?, ?, 0, ?)
    `).run(
      crypto.randomUUID(),
      message,
      new Date().toISOString()
    );
    console.log(`[ALERTA SIMULADA A SLACK/MAIL] Nueva Notificación: ${message}`);
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
}

export default db;
