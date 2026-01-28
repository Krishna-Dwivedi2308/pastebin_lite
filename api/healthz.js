import { connectDB } from './db/db.js';

export default async function handler(req, res) {
  try {
    await connectDB();
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false });
  }
}
