import { useState, useEffect } from 'react';

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState('');

  const load = () =>
    fetch('/api/tasks').then((r) => r.json()).then(setTasks);

  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: input }),
    });
    setInput('');
    load();
  };

  const toggle = async (task) => {
    await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: !task.done }),
    });
    load();
  };

  const remove = async (id) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    load();
  };

  const pending = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <div className="panel">
      <h2 className="panel-title">Vazifalar</h2>
      <form onSubmit={add} className="input-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Yangi vazifa qo'shish..."
          className="text-input"
        />
        <button type="submit" className="btn-primary">Qo'sh</button>
      </form>

      <ul className="item-list">
        {pending.map((t) => (
          <li key={t.id} className="item">
            <button className="check-btn" onClick={() => toggle(t)} title="Bajarildi">
              <span className="check-circle" />
            </button>
            <span className="item-text">{t.title}</span>
            <button className="del-btn" onClick={() => remove(t.id)}>✕</button>
          </li>
        ))}
        {done.map((t) => (
          <li key={t.id} className="item done">
            <button className="check-btn checked" onClick={() => toggle(t)} title="Bekor qilish">
              <span className="check-circle" />
            </button>
            <span className="item-text">{t.title}</span>
            <button className="del-btn" onClick={() => remove(t.id)}>✕</button>
          </li>
        ))}
      </ul>
      {tasks.length === 0 && <p className="empty-msg">Hozircha vazifalar yo'q</p>}
    </div>
  );
}
