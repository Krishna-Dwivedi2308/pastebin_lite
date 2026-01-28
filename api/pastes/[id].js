import { connectDB } from '../../api/db/db.js';
import Paste from '../../api/models/Paste.js';

export default async function handler(req, res) {
  const { id } = req.query;

  await connectDB();

  const paste = await Paste.findById(id);
  if (!paste) return res.status(404).json({ error: 'Not found' });

  const now = Date.now();
  if (paste.expiresAt && paste.expiresAt.getTime() <= now) {
    return res.status(404).json({ error: 'Expired' });
  }

  if (paste.maxViews !== null && paste.views >= paste.maxViews) {
    return res.status(404).json({ error: 'View limit reached' });
  }

  paste.views += 1;
  await paste.save();

  res.status(200).json({
    content: paste.content,
    remaining_views: paste.maxViews === null ? null : Math.max(paste.maxViews - paste.views, 0),
    expires_at: paste.expiresAt,
  });
}
