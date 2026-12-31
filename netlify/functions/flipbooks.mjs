import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const BOOKS_STORE = 'flipora-books';
const SLUGS_STORE = 'flipora-slugs';

function sha256(input) {
  return crypto.createHash('sha256').update(`flipora:${input}`).digest('hex');
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeBook(book) {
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

export default async function handler(req) {
  try {
    const method = req.method.toUpperCase();
    const url = new URL(req.url);
    const qs = url.searchParams;
    const token = req.headers.get('x-flipora-token') || '';

    const books = getStore(BOOKS_STORE);
    const slugs = getStore(SLUGS_STORE);

    // ------------------------------------------------------------------------
    // GET: Health / Fetch meta / Fetch full book for owner
    // ------------------------------------------------------------------------
    if (method === 'GET') {
      if (qs.get('ping') === '1') {
        return json({ ok: true, mode: 'netlify-blobs' });
      }

      // Public/private preview metadata ONLY (never returns pages or hashes)
      if (qs.get('meta') === '1' && qs.get('slug')) {
        const bookId = await slugs.get(qs.get('slug'), { type: 'text' });
        if (!bookId) return json({ error: 'Not found' }, 404);
        const book = await books.get(bookId, { type: 'json' });
        if (!book) return json({ error: 'Not found' }, 404);

        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner && (!book.published || book.visibility === 'private')) {
          return json({ error: 'Not found' }, 404);
        }
        return json(sanitizeMeta(book, isOwner));
      }

      // Owner fetching their own book for editing
      const id = qs.get('id');
      if (id) {
        const book = await books.get(id, { type: 'json' });
        if (!book) return json({ error: 'Not found' }, 404);
        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner) return json({ error: 'Creator token required' }, 403);
        return json(sanitizeBook(book));
      }

      return json({ error: 'Missing query parameter' }, 400);
    }

    // ------------------------------------------------------------------------
    // POST: Create, Save/Update (creator-only), or Unlock (viewer password check)
    // ------------------------------------------------------------------------
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}));

      // Unlock a shared flipbook (server-side password check!)
      if (body.action === 'unlock') {
        const slug = String(body.slug || '').trim();
        const password = String(body.password || '');
        if (!slug) return json({ error: 'Missing slug' }, 400);

        const bookId = await slugs.get(slug, { type: 'text' });
        if (!bookId) return json({ error: 'Not found' }, 404);
        const book = await books.get(bookId, { type: 'json' });
        if (!book) return json({ error: 'Not found' }, 404);

        const isOwner = Boolean(token && book.edit_token_hash === sha256(token));
        if (!isOwner && (!book.published || book.visibility === 'private')) {
          return json({ error: 'Not found' }, 404);
        }

        if (!isOwner && book.password_hash) {
          if (sha256(password) !== book.password_hash) {
            return json({ error: 'Incorrect password' }, 401);
          }
        }

        if (!isOwner) {
          book.views_count = (book.views_count || 0) + 1;
          await books.setJSON(book.id, book);
        }

        return json(sanitizeBook(book));
      }

      // Save / Create / Update flipbook (only creator with matching edit_token can overwrite)
      if (body.action === 'save') {
        const incoming = body.book;
        if (!incoming || !incoming.id || !incoming.share_slug) {
          return json({ error: 'Invalid flipbook payload' }, 400);
        }

        const existing = await books.get(incoming.id, { type: 'json' });
        let editTokenHash;
        let nextPasswordHash;

        if (existing) {
          if (!token || existing.edit_token_hash !== sha256(token)) {
            return json(
              { error: 'Only the creator can modify this flipbook or its password.' },
              403
            );
          }
          editTokenHash = existing.edit_token_hash;
          nextPasswordHash = existing.password_hash || null;

          // Clean up old slug mapping if creator revoked/regenerated link
          if (existing.share_slug && existing.share_slug !== incoming.share_slug) {
            await slugs.delete(existing.share_slug);
          }
        } else {
          if (!token || token.length < 16) {
            return json({ error: 'Missing creator token' }, 400);
          }
          editTokenHash = sha256(token);
          nextPasswordHash = null;
        }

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

        return json(sanitizeBook(record));
      }

      return json({ error: 'Unsupported action' }, 400);
    }

    // ------------------------------------------------------------------------
    // DELETE: Creator-only deletion
    // ------------------------------------------------------------------------
    if (method === 'DELETE') {
      const id = qs.get('id');
      if (!id) return json({ error: 'Missing book id' }, 400);
      const existing = await books.get(id, { type: 'json' });
      if (!existing) return json({ ok: true });
      if (!token || existing.edit_token_hash !== sha256(token)) {
        return json({ error: 'Only the creator can delete this flipbook.' }, 403);
      }
      if (existing.share_slug) await slugs.delete(existing.share_slug);
      await books.delete(id);
      return json({ ok: true });
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('Netlify flipbooks function error:', err);
    return json({ error: err?.message || 'Internal server error' }, 500);
  }
}

export const config = {
  path: '/api/flipbooks',
};
