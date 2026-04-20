import { useState, useEffect } from 'react';

function fmt(dt) {
  const d = new Date(dt);
  return d.toLocaleString('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isPast(dt) {
  return new Date(dt) < new Date();
}

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [title, setTitle] = useState('');
  const [remindAt, setRemindAt] = useState('');

  const load = () =>
    fetch('/api/reminders').then((r) => r.json()).then(setReminders);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim() || !remindAt) return;
    await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, remind_at: remindAt }),
    });
    setTitle('');
    setRemindAt('');
    load();
  };

  const toggle = async (r) => {
    await fetch(`/api/reminders/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !r.done }),
    });
    load();
  };

  const remove = async (id) => {
    await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    load();
  };

  const now = reminders.filter((r) => !r.done && isPast(r.remind_at));
  const upcoming = reminders.filter((r) => !r.done && !isPast(r.remind_at));
  const done = reminders.filter((r) => r.done);

  const minDate = new Date();
  minDate.setMinutes(minDate.getMinutes() - minDate.getTimezoneOffset());
  const minStr = minDate.toISOString().slice(0, 16);

  return (
    <div className="panel">
      <h2 className="panel-title">Eslatmalar</h2>
      <form onSubmit={add} className="reminder-form">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Eslatma matni..."
          className="text-input"
        />
        <input
          type="datetime-local"
          value={remindAt}
          min={minStr}
          onChange={(e) => setRemindAt(e.target.value)}
          className="text-input date-input"
        />
        <button type="submit" className="btn-primary">Qo'sh</button>
      </form>

      {now.length > 0 && (
        <div className="reminder-section overdue">
          <span className="section-label">Vaqti o'tgan</span>
          {now.map((r) => (
            <div key={r.id} className="item reminder-item overdue-item">
              <span className="bell">🔔</span>
              <div className="item-body">
                <span className="item-text">{r.title}</span>
                <span className="item-sub">{fmt(r.remind_at)}</span>
              </div>
              <button className="check-btn" onClick={() => toggle(r)} title="Bajarildi">✓</button>
              <button className="del-btn" onClick={() => remove(r.id)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="reminder-section">
          <span className="section-label">Kutilmoqda</span>
          {upcoming.map((r) => (
            <div key={r.id} className="item reminder-item">
              <span className="bell">🕐</span>
              <div className="item-body">
                <span className="item-text">{r.title}</span>
                <span className="item-sub">{fmt(r.remind_at)}</span>
              </div>
              <button className="check-btn" onClick={() => toggle(r)} title="Bajarildi">✓</button>
              <button className="del-btn" onClick={() => remove(r.id)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {done.map((r) => (
        <div key={r.id} className="item reminder-item done">
          <span className="bell">✅</span>
          <div className="item-body">
            <span className="item-text">{r.title}</span>
            <span className="item-sub">{fmt(r.remind_at)}</span>
          </div>
          <button className="del-btn" onClick={() => remove(r.id)}>✕</button>
        </div>
      ))}

      {reminders.length === 0 && <p className="empty-msg">Hozircha eslatmalar yo'q</p>}
    </div>
  );
}
