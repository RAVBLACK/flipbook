# Flipora — Aesthetic Interactive Flipbook Creator

Build personalized digital photo albums, travel journals, scrapbooks, wedding albums, and editorial magazines with realistic 3D page-turning animations.

**Zero external database or Supabase setup required!** Flipora runs with built-in **Netlify Functions + Netlify Blobs** when deployed to Netlify, so private shareable links, uploaded photos, and server-side password protection work across all devices automatically.

## Tech Stack
- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4**
- **StPageFlip (`page-flip`)** for realistic 3D curling, shadows, corner dragging, touch swipe, hard covers, and responsive single/double-page modes
- **Framer Motion** for UI animations
- **Zustand** for editor state & Undo/Redo history
- **@dnd-kit** for drag-and-drop page reordering
- **Netlify Functions + Netlify Blobs** for zero-config cloud storage, image hosting, and server-side password verification
- **Lucide React** icons & **qrcode.react** for shareable QR codes

## Quick Start (Local)

```bash
npm install
npm run dev
```

When running plain `npm run dev` locally, Flipora stores your books and photos inside **IndexedDB** automatically.

## Deploy to Netlify (No Env Vars or Database Needed!)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Netlify, click **Add new site → Import an existing project** and select your repo.
   - Build command: `npm run build` (auto-detected from [`netlify.toml`](./netlify.toml))
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
3. Click **Deploy site** — no API keys, no SQL, no Supabase account required!

Once deployed:
- The navbar badge automatically switches to **Netlify Cloud**.
- Creators receive a secret browser `edit_token` per book so **only the creator** can edit, delete, revoke links, or set/change/remove passwords.
- Viewers opening `/book/:slug` on **any device** only receive book metadata until they enter the correct password, which is verified **server-side** inside the Netlify Function.

## Available Routes
- `/` — Landing page with interactive live 3D flipbook hero
- `/themes` — Preview all 7 themes live before creating a book
- `/auth` — Set your Creator display name (no signup required)
- `/dashboard` — My Flipbooks, Drafts, Published Books, Recently Edited
- `/editor/:id` — Full 3-pane Flipbook Editor with photo uploads, stickers, undo/redo, auto-save, and live preview
- `/book/:slug` — Immersive private/password-protected Flipbook Viewer with print/PDF support

## Build

```bash
npm run typecheck
npm run build
```
