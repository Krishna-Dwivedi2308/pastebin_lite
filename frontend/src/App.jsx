import { useState } from 'react';
import './styles.css';

function App() {
  const [content, setContent] = useState('');
  const [ttl, setTtl] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [error, setError] = useState('');

  async function createPaste() {
    setError('');
    setResultUrl('');

    if (!content.trim()) {
      setError('Content is required');
      return;
    }

    const body = {
      content,
      ...(ttl && { ttl_seconds: Number(ttl) }),
      ...(maxViews && { max_views: Number(maxViews) }),
    };

    try {
      const res = await fetch('/api/pastes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || 'Failed to create paste');
        return;
      }

      const data = await res.json();
      setResultUrl(data.url);
      setContent('');
      setTtl('');
      setMaxViews('');
    } catch {
      setError('Network error');
    }
  }

  return (
    <div className="container">
      <h1>Pastebin Lite</h1>

      <textarea
        placeholder="Enter your paste here..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <input
        type="number"
        placeholder="TTL (seconds, optional)"
        value={ttl}
        onChange={(e) => setTtl(e.target.value)}
      />

      <input
        type="number"
        placeholder="Max views (optional)"
        value={maxViews}
        onChange={(e) => setMaxViews(e.target.value)}
      />

      <button onClick={createPaste}>Create Paste</button>

      {error && <p className="error">{error}</p>}

      {resultUrl && (
        <p className="success">
          Paste created:{' '}
          <a href={resultUrl} target="_blank" rel="noreferrer">
            {resultUrl}
          </a>
        </p>
      )}
    </div>
  );
}

export default App;
