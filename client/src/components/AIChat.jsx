import { useState, useRef, useEffect } from 'react';

export default function AIChat() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Assalomu alaykum! Men Savol — sizning shaxsiy yordamchingizman. Qanday yordam kerak?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { role: 'user', content: input.trim() };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.slice(1).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages([...history, { role: 'assistant', content: data.content || data.error }]);
    } catch {
      setMessages([...history, { role: 'assistant', content: 'Xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel chat-panel">
      <h2 className="panel-title">AI Yordamchi</h2>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            <span className="bubble-text">{m.content}</span>
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant">
            <span className="typing-dots"><span /><span /><span /></span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="input-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Savolingizni yozing..."
          className="text-input"
          disabled={loading}
        />
        <button type="submit" className="btn-primary" disabled={loading || !input.trim()}>
          Yuborish
        </button>
      </form>
    </div>
  );
}
