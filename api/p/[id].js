import { connectDB } from '../db/db.js';
import Paste from '../models/Paste.js';

export default async function handler(req, res) {
  const { id } = req.query;

  try {
    await connectDB();
    const now =
      process.env.TEST_MODE === '1' && req.headers['x-test-now-ms']
        ? Number(req.headers['x-test-now-ms'])
        : Date.now();

    // const paste = await Paste.findById(id);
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
      return res.status(404).send('Not Found');
    }

    // const now = Date.now();

    const expiresText = paste.expiresAt
      ? (() => {
          const remainingMs = paste.expiresAt.getTime() - now;
          if (remainingMs <= 0) return 'Expired';
          return `Expires in ${Math.ceil(remainingMs / 1000)} seconds`;
        })()
      : 'Expires at: Never';

    const viewsText =
      paste.maxViews !== null
        ? `Remaining views: ${Math.max(paste.maxViews - paste.views, 0)}`
        : 'Remaining views: Unlimited';

    // Return HTML safely
    res.status(200).setHeader('Content-Type', 'text/html');
    res.send(`
    <!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Paste</title>
    <style>
      body {
        margin: 0;
        padding: 24px;
        background-color: #0d0d0d;
        color: #ffffff;
        font-family: system-ui, -apple-system, BlinkMacSystemFont,
          "Segoe UI", Roboto, Ubuntu, "Helvetica Neue", Arial, sans-serif;
      }

      .meta {
        margin-bottom: 16px;
        font-size: 13px;
        color: #b3b3b3;
      }

      .meta div {
        margin-bottom: 4px;
      }

      pre {
        white-space: pre-wrap;
        word-wrap: break-word;
        font-size: 15px;
        line-height: 1.6;
        background-color: #161616;
        padding: 16px;
        border-radius: 6px;
        overflow-x: auto;
      }
    </style>
  </head>
  <body>
    <div class="meta">
      <div>${expiresText}</div>
      <div>${viewsText}</div>
    </div>
    <pre>${escapeHtml(paste.content)}</pre>
  </body>
</html>

    `);
  } catch (err) {
    return res.status(500).send('Internal Server Error');
  }
}

// Prevent script execution (VERY IMPORTANT)
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
