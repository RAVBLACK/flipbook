import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const ASSETS_STORE = 'flipora-assets';

export async function handler(event) {
  try {
    const store = getStore(ASSETS_STORE);

    // GET /api/assets?key=... -> serve uploaded image
    if (event.httpMethod === 'GET') {
      const key = event.queryStringParameters?.key;
      if (!key) {
        return { statusCode: 400, body: 'Missing key' };
      }
      const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!result || !result.data) {
        return { statusCode: 404, body: 'Not found' };
      }
      const contentType = result.metadata?.contentType || 'image/jpeg';
      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
        body: Buffer.from(result.data).toString('base64'),
      };
    }

    // POST /api/assets -> store compressed image from dataUrl
    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Invalid image payload' }),
        };
      }
      const contentType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const key = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

      await store.set(key, buffer, {
        metadata: { contentType },
      });

      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key,
          url: `/api/assets?key=${encodeURIComponent(key)}`,
        }),
      };
    }

    return { statusCode: 405, body: 'Method not allowed' };
  } catch (err) {
    console.error('Netlify assets function error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err?.message || 'Upload error' }),
    };
  }
}
