import { useState } from 'react';
import Clock from './components/Clock';
import Tasks from './components/Tasks';
import Reminders from './components/Reminders';
import AIChat from './components/AIChat';

const TABS = [
  { id: 'tasks', label: 'Vazifalar' },
  { id: 'reminders', label: 'Eslatmalar' },
  { id: 'ai', label: 'AI Yordamchi' },
];

export default function App() {
  const [tab, setTab] = useState('tasks');

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-logo">Savol</h1>
        <Clock />
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="app-main">
        {tab === 'tasks' && <Tasks />}
        {tab === 'reminders' && <Reminders />}
        {tab === 'ai' && <AIChat />}
      </main>
    </div>
  );
}
