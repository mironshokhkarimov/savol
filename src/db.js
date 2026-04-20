import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, '..', 'data.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id  INTEGER NOT NULL,
    title    TEXT NOT NULL,
    done     INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS reminders (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id    INTEGER NOT NULL,
    title      TEXT NOT NULL,
    remind_at  TEXT NOT NULL,
    sent       INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
`);

// ── Tasks ──────────────────────────────────────────────
export const getTasks = (chatId) =>
  db.prepare('SELECT * FROM tasks WHERE chat_id = ? ORDER BY done ASC, created_at DESC').all(chatId);

export const addTask = (chatId, title) =>
  db.prepare('INSERT INTO tasks (chat_id, title) VALUES (?, ?)').run(chatId, title);

export const toggleTask = (id, chatId) => {
  const task = db.prepare('SELECT done FROM tasks WHERE id = ? AND chat_id = ?').get(id, chatId);
  if (!task) return null;
  db.prepare('UPDATE tasks SET done = ? WHERE id = ?').run(task.done ? 0 : 1, id);
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
};

export const deleteTask = (id, chatId) =>
  db.prepare('DELETE FROM tasks WHERE id = ? AND chat_id = ?').run(id, chatId);

// ── Reminders ─────────────────────────────────────────
export const getReminders = (chatId) =>
  db.prepare('SELECT * FROM reminders WHERE chat_id = ? AND sent = 0 ORDER BY remind_at ASC').all(chatId);

export const addReminder = (chatId, title, remindAt) =>
  db.prepare('INSERT INTO reminders (chat_id, title, remind_at) VALUES (?, ?, ?)').run(chatId, title, remindAt);

export const deleteReminder = (id, chatId) =>
  db.prepare('DELETE FROM reminders WHERE id = ? AND chat_id = ?').run(id, chatId);

export const getDueReminders = () =>
  db.prepare("SELECT * FROM reminders WHERE sent = 0 AND remind_at <= datetime('now','localtime')").all();

export const markReminderSent = (id) =>
  db.prepare('UPDATE reminders SET sent = 1 WHERE id = ?').run(id);
