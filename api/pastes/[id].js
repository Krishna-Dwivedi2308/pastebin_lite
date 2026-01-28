import { connectDB } from '../../api/db/db.js';
import Paste from '../../api/models/Paste.js';

export default async function handler(req, res) {
  const { id } = req.query;

  try {
    await connectDB();

    // Determine "now" FIRST (supports TEST_MODE)
    const now =
      process.env.TEST_MODE === '1' && req.headers['x-test-now-ms']
        ? Number(req.headers['x-test-now-ms'])
        : Date.now();

    const paste = await Paste.findOneAndUpdate(
      {
        _id: id,

        $and: [
          // TTL condition
          {
            $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date(now) } }],
          },

          // View limit condition
          {
            $or: [{ maxViews: null }, { $expr: { $lt: ['$views', '$maxViews'] } }],
          },
        ],
      },
      {
        $inc: { views: 1 },
      },
      {
        new: true,
      }
    );

    if (!paste) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.status(200).json({
      content: paste.content,
      remaining_views: paste.maxViews === null ? null : Math.max(paste.maxViews - paste.views, 0),
      expires_at: paste.expiresAt,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
