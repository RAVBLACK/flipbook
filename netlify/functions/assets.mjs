import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const ASSETS_STORE = 'flipora-assets';

export default async function handler(req) {
  try {
    const store = getStore(ASSETS_STORE);
    const url = new URL(req.url);

    // GET /api/assets?key=... -> serve uploaded image
    if (req.method.toUpperCase() === 'GET') {
      const key = url.searchParams.get('key');
      if (!key) {
        return new Response('Missing key', { status: 400 });
      }
      const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!result || !result.data) {
        return new Response('Not found', { status: 404 });
      }
      const contentType = result.metadata?.contentType || 'image/jpeg';
      return new Response(result.data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // POST /api/assets -> store compressed image from dataUrl
    if (req.method.toUpperCase() === 'POST') {
      const body = await req.json().catch(() => ({}));
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return new Response(JSON.stringify({ error: 'Invalid image payload' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const contentType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const key = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

      await store.set(key, buffer, {
        metadata: { contentType },
      });

      return new Response(
        JSON.stringify({
          key,
          url: `/api/assets?key=${encodeURIComponent(key)}`,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response('Method not allowed', { status: 405 });
  } catch (err) {
    console.error('Netlify assets function error:', err);
    return new Response(JSON.stringify({ error: err?.message || 'Upload error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export const config = {
  path: '/api/assets',
};
