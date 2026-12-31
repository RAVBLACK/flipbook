import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const BOOKS_STORE = 'flipora-books';
const SLUGS_STORE = 'flipora-slugs';

function sha256(input) {
  return crypto.createHash('sha256').update(`flipora:${input}`).digest('hex');
}

function json(statusCode, data) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(data),
  };
}

function getCreatorToken(event) {
  return (
    event.headers?.['x-flipora-token'] ||
    event.headers?.['X-Flipora-Token'] ||
    ''
  );
}

function sanitizeForOwner(book) {
  const { password_hash, edit_token_hash, ...safe } = book;
  return {
    ...safe,
    has_password: Boolean(password_hash),
  };
}

function sanitizeForViewer(book) {
  const { password_hash, edit_token_hash, ...safe } = book;
  return {
    ...safe,
    has_password: Boolean(password_hash),
  };
}

function sanitizeMeta(book, isOwner) {
  return {
    id: book.id,
    title: book.title,
    description: book.description || '',
    theme: book.theme || 'vintage',
    visibility: book.visibility || 'unlisted',
    published: Boolean(book.published),
    has_password: Boolean(book.password_hash),
    is_owner: Boolean(isOwner),
    owner_name: book.owner_name || undefined,
  };
}

export async function handler(event) {
  try {
    const method = event.httpMethod;
    const qs = event.queryStringParameters || {};
    const books = getStore(BOOKS_STORE);
    const slugs = getStore(SLUGS_STORE);
    const token = getCreatorToken(event);

    // ------------------------------------------------------------------------
    // GET: Health / Fetch meta / Fetch full book for owner
    // ------------------------------------------------------------------------
    if (method === 'GET') {
      if (qs.ping === '1') {
        return json(200, { ok: true, mode: 'netlify-blobs' });
      }

      // Public/private preview metadata ONLY (never returns pages or hashes)
      if (qs.meta === '1' && qs.slug) {
        const bookId = await slugs.get(qs.slug, { type: 'text' });
        if (!bookId) return json(404, { error: 'Not found' });
        const book = await books.get(bookId, { type: 'json' });
        if (!book) return json(404, { error: 'Not found' });

        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner && (!book.published || book.visibility === 'private')) {
          return json(404, { error: 'Not found' });
        }
        return json(200, sanitizeMeta(book, isOwner));
      }

      // Owner fetching their own book for editing
      if (qs.id) {
        const book = await books.get(qs.id, { type: 'json' });
        if (!book) return json(404, { error: 'Not found' });
        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner) return json(403, { error: 'Creator token required' });
        return json(200, sanitizeForOwner(book));
      }

      return json(400, { error: 'Missing query parameter' });
    }

    // ------------------------------------------------------------------------
    // POST: Create, Save/Update (creator-only), or Unlock (viewer password check)
    // ------------------------------------------------------------------------
    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');

      // Unlock a shared flipbook (server-side password check!)
      if (body.action === 'unlock') {
        const slug = String(body.slug || '').trim();
        const password = String(body.password || '');
        if (!slug) return json(400, { error: 'Missing slug' });

        const bookId = await slugs.get(slug, { type: 'text' });
        if (!bookId) return json(404, { error: 'Not found' });
        const book = await books.get(bookId, { type: 'json' });
        if (!book) return json(404, { error: 'Not found' });

        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner && (!book.published || book.visibility === 'private')) {
          return json(404, { error: 'Not found' });
        }

        if (!isOwner && book.password_hash) {
          if (sha256(password) !== book.password_hash) {
            return json(401, { error: 'Incorrect password' });
          }
        }

        if (!isOwner) {
          book.views_count = (book.views_count || 0) + 1;
          await books.setJSON(book.id, book);
        }

        return json(200, sanitizeForViewer(book));
      }

      // Save / Create / Update flipbook (only creator with matching edit_token can overwrite)
      if (body.action === 'save') {
        const incoming = body.book;
        if (!incoming || !incoming.id || !incoming.share_slug) {
          return json(400, { error: 'Invalid flipbook payload' });
        }

        const existing = await books.get(incoming.id, { type: 'json' });
        let editTokenHash;
        let nextPasswordHash;

        if (existing) {
          if (!token || existing.edit_token_hash !== sha256(token)) {
            return json(403, { error: 'Only the creator can modify this flipbook or its password.' });
          }
          editTokenHash = existing.edit_token_hash;
          nextPasswordHash = existing.password_hash || null;

          // Clean up old slug mapping if creator revoked/regenerated link
          if (existing.share_slug && existing.share_slug !== incoming.share_slug) {
            await slugs.delete(existing.share_slug);
          }
        } else {
          // New flipbook — bind to creator's secret edit token
          if (!token || token.length < 16) {
            return json(400, { error: 'Missing creator token' });
          }
          editTokenHash = sha256(token);
          nextPasswordHash = null;
        }

        // Only creator can set, change, or remove password
        if (typeof body.newPassword === 'string' && body.newPassword.trim().length > 0) {
          nextPasswordHash = sha256(body.newPassword.trim());
        } else if (body.removePassword === true) {
          nextPasswordHash = null;
        }

        const record = {
          ...incoming,
          views_count: existing?.views_count || incoming.views_count || 0,
          likes_count: existing?.likes_count || incoming.likes_count || 0,
          password_hash: nextPasswordHash,
          edit_token_hash: editTokenHash,
          updated_at: new Date().toISOString(),
        };
        delete record.password;
        delete record.has_password;

        await books.setJSON(record.id, record);
        await slugs.set(record.share_slug, record.id);

        return json(200, sanitizeForOwner(record));
      }

      return json(400, { error: 'Unsupported action' });
    }

    // ------------------------------------------------------------------------
    // DELETE: Creator-only deletion
    // ------------------------------------------------------------------------
    if (method === 'DELETE') {
      const id = qs.id;
      if (!id) return json(400, { error: 'Missing book id' });
      const existing = await books.get(id, { type: 'json' });
      if (!existing) return json(200, { ok: true });
      if (!token || existing.edit_token_hash !== sha256(token)) {
        return json(403, { error: 'Only the creator can delete this flipbook.' });
      }
      if (existing.share_slug) await slugs.delete(existing.share_slug);
      await books.delete(id);
      return json(200, { ok: true });
    }

    return json(405, { error: 'Method not allowed' });
  } catch (err) {
    console.error('Netlify flipbooks function error:', err);
    return json(500, { error: err?.message || 'Internal server error' });
  }
}
