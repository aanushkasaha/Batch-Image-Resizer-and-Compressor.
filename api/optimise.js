// api/optimize.js - Vercel Serverless Function (Node.js)
// Note: keep payload sizes reasonable; sending many huge images may hit platform limits.
const sharp = require('sharp');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.statusCode = 405; res.end('Only POST allowed');
    return;
  }
  try {
    // collect raw body (Vercel doesn't auto-parse huge JSON reliably)
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    const payload = JSON.parse(raw);

    const { images = [], width = null, height = null, quality = 90 } = payload;
    const results = [];

    for (const item of images) {
      const name = item.name || `image_${Date.now()}.jpg`;
      const b64 = item.data.split(',')[1] || item.data;
      const inputBuffer = Buffer.from(b64, 'base64');
      const originalSize = inputBuffer.length;

      let transformer = sharp(inputBuffer).rotate();
      if (width || height) {
        transformer = transformer.resize(width || null, height || null, { fit: 'inside' });
      }
      const outBuffer = await transformer.jpeg({ quality: Math.max(60, Math.min(100, quality)) }).toBuffer();
      const newSize = outBuffer.length;
      const outB64 = 'data:image/jpeg;base64,' + outBuffer.toString('base64');

      results.push({ name, data: outB64, originalSize, newSize });
    }

    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({ results }));
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.end(JSON.stringify({ error: String(err) }));
  }
};
