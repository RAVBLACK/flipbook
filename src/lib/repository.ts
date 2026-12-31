import { Flipbook, FlipbookPage, ThemeId, UserProfile, Visibility } from '../types/flipbook';
import { compressImage, generateSlug, idbDelete, idbGet, idbGetAll, idbPut } from './utils';
import { createBlankPage, createSampleFlipbook } from '../data/samples';
import { getTheme } from '../data/themes';

const LOCAL_USER_KEY = 'flipora_local_user';
const CREATOR_TOKEN_KEY = 'flipora_creator_token';

export interface FlipbookAccessMeta {
  id: string;
  title: string;
  description: string;
  theme: ThemeId;
  visibility: Visibility;
  published: boolean;
  has_password: boolean;
  is_owner: boolean;
  owner_name?: string;
}

export interface SaveFlipbookOptions {
  /** Provide a new plaintext password to set/change it (hashed before saving). */
  newPassword?: string;
  /** Set true to remove an existing password. */
  removePassword?: boolean;
}

let netlifyApiAvailable: boolean | null = null;
let netlifyCheckPromise: Promise<boolean> | null = null;

/**
 * Automatically detects whether Netlify Functions + Netlify Blobs API is active.
 * Zero environment variables or external database setup required!
 */
export async function checkNetlifyApi(): Promise<boolean> {
  if (netlifyApiAvailable !== null) return netlifyApiAvailable;
  if (netlifyCheckPromise) return netlifyCheckPromise;

  netlifyCheckPromise = (async () => {
    try {
      const res = await fetch('/api/flipbooks?ping=1', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        netlifyApiAvailable = false;
        return false;
      }
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        netlifyApiAvailable = false;
        return false;
      }
      const data = await res.json();
      netlifyApiAvailable = Boolean(data?.ok);
      return netlifyApiAvailable;
    } catch {
      netlifyApiAvailable = false;
      return false;
    }
  })();

  return netlifyCheckPromise;
}

export function getCreatorToken(): string {
  try {
    let token = localStorage.getItem(CREATOR_TOKEN_KEY);
    if (!token || token.length < 16) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      token = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      localStorage.setItem(CREATOR_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
  }
}

export function getLocalUser(): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {
    // ignore
  }
  const user: UserProfile = {
    id: getCreatorToken().slice(0, 16),
    email: '',
    username: 'Creator',
    isLocal: false,
  };
  try {
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
  return user;
}

export function setLocalUser(username: string): UserProfile {
  const user: UserProfile = {
    id: getCreatorToken().slice(0, 16),
    email: '',
    username: username.trim() || 'Creator',
    isLocal: false,
  };
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  return user;
}

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`flipora:${password}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function listMyFlipbooks(userId: string): Promise<Flipbook[]> {
  let books = await idbGetAll<Flipbook>();
  if (books.length === 0) {
    const starter = createSampleFlipbook('vintage');
    starter.id = `starter_${userId.slice(0, 8)}_${Date.now().toString(36)}`;
    starter.owner_id = userId;
    starter.share_slug = generateSlug('autumn-in-tuscany');
    starter.published = false;
    starter.visibility = 'unlisted';
    starter.has_password = false;
    starter.pages = starter.pages.map((p) => ({ ...p, flipbook_id: starter.id }));
    await idbPut(starter);
    books = [starter];
  }
  return books.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}

export async function getFlipbookById(id: string): Promise<Flipbook | null> {
  const found = await idbGet<Flipbook>(id);
  if (found) return found;

  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    try {
      const res = await fetch(`/api/flipbooks?id=${encodeURIComponent(id)}`, {
        headers: { 'x-flipora-token': getCreatorToken() },
      });
      if (res.ok) {
        const remote = (await res.json()) as Flipbook;
        await idbPut(remote);
        return remote;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

/**
 * Fetch ONLY non-sensitive metadata for a shared flipbook URL.
 * Never returns pages or password hashes to unauthorized viewers.
 */
export async function getFlipbookAccessMeta(slug: string): Promise<FlipbookAccessMeta | null> {
  if (slug.startsWith('demo-')) {
    const themeId = slug.replace('demo-', '') as ThemeId;
    const sample = createSampleFlipbook(themeId);
    return {
      id: sample.id,
      title: sample.title,
      description: sample.description,
      theme: sample.theme,
      visibility: 'public',
      published: true,
      has_password: false,
      is_owner: false,
      owner_name: sample.owner_name,
    };
  }

  // Try Netlify Blobs serverless API first (works across ALL devices!)
  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    try {
      const res = await fetch(`/api/flipbooks?meta=1&slug=${encodeURIComponent(slug)}`, {
        headers: { 'x-flipora-token': getCreatorToken() },
      });
      if (res.ok) {
        return (await res.json()) as FlipbookAccessMeta;
      }
      if (res.status === 404) {
        // Fall through to local IndexedDB check for unpublished local-only books
      }
    } catch {
      // ignore
    }
  }

  // Local IndexedDB fallback
  const all = await idbGetAll<Flipbook>();
  const book = all.find((b) => b.share_slug === slug);
  if (!book) return null;
  const localUser = getLocalUser();
  const isOwner = book.owner_id === localUser.id;
  if (!isOwner && (!book.published || book.visibility === 'private')) {
    return null;
  }
  return {
    id: book.id,
    title: book.title,
    description: book.description,
    theme: book.theme,
    visibility: book.visibility,
    published: book.published,
    has_password: Boolean(book.has_password || book.password),
    is_owner: isOwner,
    owner_name: book.owner_name,
  };
}

/**
 * Unlock and fetch the full flipbook (with pages).
 * On Netlify, password verification happens strictly server-side in Netlify Functions.
 */
export async function unlockFlipbookBySlug(
  slug: string,
  inputPassword = ''
): Promise<Flipbook | null> {
  if (slug.startsWith('demo-')) {
    const themeId = slug.replace('demo-', '') as ThemeId;
    return createSampleFlipbook(themeId);
  }

  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    try {
      const res = await fetch('/api/flipbooks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-flipora-token': getCreatorToken(),
        },
        body: JSON.stringify({
          action: 'unlock',
          slug,
          password: inputPassword,
        }),
      });
      if (res.ok) {
        return (await res.json()) as Flipbook;
      }
      if (res.status === 401) {
        return null;
      }
    } catch {
      // fallback to local
    }
  }

  // Local IndexedDB fallback
  const all = await idbGetAll<Flipbook>();
  const book = all.find((b) => b.share_slug === slug);
  if (!book) return null;

  const localUser = getLocalUser();
  const isOwner = book.owner_id === localUser.id;
  if (!isOwner && (!book.published || book.visibility === 'private')) {
    return null;
  }

  if (!isOwner && (book.has_password || book.password)) {
    const ok = await verifyBookPassword(book, inputPassword);
    if (!ok) return null;
  }

  return book;
}

export async function createFlipbook(
  owner: UserProfile,
  title: string,
  themeId: ThemeId,
  description = ''
): Promise<Flipbook> {
  const theme = getTheme(themeId);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const shareSlug = generateSlug(title);

  const initialPages: FlipbookPage[] = [
    createBlankPage(id, 0, 'cover', themeId),
    createBlankPage(id, 1, 'toc', themeId),
    createBlankPage(id, 2, 'photo_text', themeId),
    createBlankPage(id, 3, 'single_photo', themeId),
    createBlankPage(id, 4, 'text', themeId),
    createBlankPage(id, 5, 'back_cover', themeId),
  ];
  initialPages[0].content.title = title;
  initialPages[0].content.subtitle = description || 'A personal digital flipbook';
  initialPages[0].content.author = owner.username;

  const book: Flipbook = {
    id,
    owner_id: owner.id,
    owner_name: owner.username,
    title,
    description,
    theme: themeId,
    design_settings: {
      showPageNumbers: true,
      showTableOfContents: true,
      coverStyle: theme.defaultCoverStyle,
      aspectRatio: 'portrait',
      pageTurnSound: true,
    },
    visibility: 'unlisted',
    has_password: false,
    share_slug: shareSlug,
    published: false,
    views_count: 0,
    likes_count: 0,
    created_at: now,
    updated_at: now,
    pages: initialPages,
  };

  await idbPut(book);
  return book;
}

export async function saveFlipbook(
  book: Flipbook,
  options?: SaveFlipbookOptions
): Promise<Flipbook> {
  const coverPhoto =
    book.pages.find((p) => p.page_type === 'cover')?.content.photos?.[0]?.url ||
    book.cover_image ||
    book.pages.flatMap((p) => p.content.photos)[0]?.url;

  const hasNewPassword = Boolean(options?.newPassword && options.newPassword.trim().length > 0);
  const nextPasswordHash = hasNewPassword
    ? await hashPassword(options!.newPassword!.trim())
    : options?.removePassword
    ? undefined
    : book.password;

  const nextHasPassword = hasNewPassword
    ? true
    : options?.removePassword
    ? false
    : Boolean(book.has_password || book.password);

  const localUpdated: Flipbook = {
    ...book,
    cover_image: coverPhoto,
    has_password: nextHasPassword,
    password: nextPasswordHash,
    updated_at: new Date().toISOString(),
  };

  // Always save locally in IndexedDB for instant offline/editor speed
  await idbPut(localUpdated);

  // Sync to Netlify Blobs when deployed on Netlify (so shareable links & passwords work across ALL devices!)
  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    const res = await fetch('/api/flipbooks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-flipora-token': getCreatorToken(),
      },
      body: JSON.stringify({
        action: 'save',
        book: {
          ...localUpdated,
          password: undefined, // never send plaintext or client hash directly
        },
        newPassword: hasNewPassword ? options!.newPassword!.trim() : undefined,
        removePassword: Boolean(options?.removePassword),
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Failed to sync flipbook to Netlify');
    }

    const savedRemote = (await res.json()) as Flipbook;
    const merged: Flipbook = {
      ...localUpdated,
      has_password: Boolean(savedRemote.has_password),
      updated_at: savedRemote.updated_at || localUpdated.updated_at,
    };
    await idbPut(merged);
    return merged;
  }

  return localUpdated;
}

export async function deleteFlipbook(id: string): Promise<void> {
  await idbDelete(id);
  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    try {
      await fetch(`/api/flipbooks?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-flipora-token': getCreatorToken() },
      });
    } catch {
      // ignore network cleanup errors
    }
  }
}

export async function duplicateFlipbook(book: Flipbook, owner: UserProfile): Promise<Flipbook> {
  const newId = crypto.randomUUID();
  const now = new Date().toISOString();
  const copy: Flipbook = {
    ...book,
    id: newId,
    owner_id: owner.id,
    title: `${book.title} (Copy)`,
    share_slug: generateSlug(`${book.title}-copy`),
    published: false,
    visibility: 'unlisted',
    password: undefined,
    has_password: false,
    views_count: 0,
    likes_count: 0,
    created_at: now,
    updated_at: now,
    pages: book.pages.map((p, idx) => ({
      ...p,
      id: crypto.randomUUID(),
      flipbook_id: newId,
      page_order: idx,
    })),
  };

  await idbPut(copy);
  return copy;
}

export async function uploadFlipbookPhoto(
  file: File,
  _ownerId: string,
  _flipbookId: string,
  onProgress?: (pct: number) => void
): Promise<{ url: string; width: number; height: number }> {
  onProgress?.(15);
  const { dataUrl, width, height } = await compressImage(file, 1400, 0.82);
  onProgress?.(55);

  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        onProgress?.(100);
        return { url: data.url, width, height };
      }
    } catch {
      // fall back to compressed dataUrl if upload fails
    }
  }

  onProgress?.(100);
  return { url: dataUrl, width, height };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read audio file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFlipbookAudio(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ url: string; title: string }> {
  const MAX_BYTES = 4.2 * 1024 * 1024; // ~4.2 MB keeps base64 safely under Netlify Function payload limit
  if (file.size > MAX_BYTES) {
    throw new Error('Audio file must be under 4 MB for direct upload (or paste a direct MP3 URL below).');
  }
  onProgress?.(20);
  const dataUrl = await readFileAsDataUrl(file);
  onProgress?.(55);

  const defaultTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();

  const hasCloud = await checkNetlifyApi();
  if (hasCloud) {
    const res = await fetch('/api/assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Audio upload failed');
    }
    const data = await res.json();
    onProgress?.(100);
    return { url: data.url, title: defaultTitle };
  }

  onProgress?.(100);
  return { url: dataUrl, title: defaultTitle };
}

export async function verifyBookPassword(book: Flipbook, input: string): Promise<boolean> {
  if (!book.password) return !book.has_password;
  if (book.password === input) return true;
  const hashed = await hashPassword(input);
  return book.password === hashed;
}
