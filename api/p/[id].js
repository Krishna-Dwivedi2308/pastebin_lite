import { connectDB } from '../../api/db/db.js';
import Paste from '../../api/models/Paste.js';

export default async function handler(req, res) {
  const { id } = req.query;

  try {
    await connectDB();

    const paste = await Paste.findById(id);
    if (!paste) {
      return res.status(404).send('Not Found');
    }

    const now = Date.now();

    // Check TTL
    if (paste.expiresAt && paste.expiresAt.getTime() <= now) {
      return res.status(404).send('Not Found');
    }

    // Check view limit
    if (paste.maxViews !== null && paste.views >= paste.maxViews) {
      return res.status(404).send('Not Found');
    }

    // Increment views
    paste.views += 1;
    await paste.save();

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
