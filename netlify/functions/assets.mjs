import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const ASSETS_STORE = 'flipora-assets';

const AUDIO_EXT_MAP = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/webm': 'webm',
};

export default async function handler(req) {
  try {
    const store = getStore(ASSETS_STORE);
    const url = new URL(req.url);

    // GET /api/assets?key=... -> serve uploaded image or audio
    if (req.method.toUpperCase() === 'GET') {
      const key = url.searchParams.get('key');
      if (!key) {
        return new Response('Missing key', { status: 400 });
      }
      const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!result || !result.data) {
        return new Response('Not found', { status: 404 });
      }
      const contentType = result.metadata?.contentType || 'application/octet-stream';
      return new Response(result.data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // POST /api/assets -> store compressed image or audio file from dataUrl
    if (req.method.toUpperCase() === 'POST') {
      const body = await req.json().catch(() => ({}));
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:((image|audio)\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return new Response(JSON.stringify({ error: 'Invalid image or audio payload' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const contentType = match[1];
      const kind = match[2];
      const buffer = Buffer.from(match[3], 'base64');

      // Safety cap: 6 MB for audio, 5 MB for images (Netlify Functions request limit friendly)
      if (buffer.byteLength > 6 * 1024 * 1024) {
        return new Response(
          JSON.stringify({ error: 'File too large. Please keep audio under 4.5 MB (or paste a direct audio URL).' }),
          {
            status: 413,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const ext =
        kind === 'audio'
          ? AUDIO_EXT_MAP[contentType] || 'mp3'
          : contentType === 'image/png'
          ? 'png'
          : contentType === 'image/webp'
          ? 'webp'
          : 'jpg';

      const prefix = kind === 'audio' ? 'song' : 'img';
      const key = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

      await store.set(key, buffer, {
        metadata: { contentType, kind },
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
