import { connectDB } from './db/db.js';
import Paste from './models/Paste.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { content, ttl_seconds, max_views } = req.body;

  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Invalid content' });
  }

  try {
    await connectDB();

    const expiresAt = ttl_seconds ? new Date(Date.now() + ttl_seconds * 1000) : null;

    const paste = await Paste.create({
      content,
      expiresAt,
      maxViews: max_views ?? null,
    });

    res.status(200).json({
      id: paste._id.toString(),
      url: `${req.headers.origin}/api/p/${paste._id}`, //could have also accessed the base url from .env and added here to create the full url
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
