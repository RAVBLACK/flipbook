import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Eye, Lock, Printer, Share2, Check, Loader2 } from 'lucide-react';
import {
  FlipbookAccessMeta,
  getFlipbookAccessMeta,
  unlockFlipbookBySlug,
} from '../lib/repository';
import { getTheme } from '../data/themes';
import { Flipbook } from '../types/flipbook';
import { FlipbookViewer } from '../components/flipbook/FlipbookViewer';
import { FlipbookPage } from '../components/flipbook/FlipbookPage';
import { MusicPlayer } from '../components/flipbook/MusicPlayer';

export const ViewerPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [meta, setMeta] = useState<FlipbookAccessMeta | null>(null);
  const [book, setBook] = useState<Flipbook | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setBook(null);
      setPwError(null);
      try {
        // Step 1: Fetch ONLY non-sensitive metadata (pages are NOT sent if password-protected)
        const accessMeta = await getFlipbookAccessMeta(slug);
        if (cancelled) return;
        setMeta(accessMeta);

        if (!accessMeta) return;

        // Step 2: If no password is required (or viewer is the owner), unlock immediately
        if (!accessMeta.has_password || accessMeta.is_owner) {
          const full = await unlockFlipbookBySlug(slug, '');
          if (!cancelled) setBook(full);
        }
      } catch {
        if (!cancelled) setMeta(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const theme = useMemo(
    () => (book ? getTheme(book.theme) : meta ? getTheme(meta.theme) : null),
    [book, meta]
  );

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setUnlocking(true);
    setPwError(null);
    try {
      const unlockedBook = await unlockFlipbookBySlug(slug, passwordInput);
      if (unlockedBook) {
        setBook(unlockedBook);
        setPasswordInput('');
      } else {
        setPwError('Incorrect password. Please try again.');
      }
    } catch {
      setPwError('Could not verify password right now. Please try again.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: book?.title || meta?.title, url });
        return;
      } catch {
        // fallback to copy
      }
    }
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#1C1916] text-[#F2ECE2]">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl border border-[#C9A96E]/40 bg-white/5">
          <BookOpen className="h-6 w-6 text-[#C9A96E]" strokeWidth={1.6} />
        </div>
        <p className="mt-4 font-serif text-xl tracking-wide">Opening flipbook…</p>
      </div>
    );
  }

  if (!meta || !theme) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center">
        <BookOpen className="h-10 w-10 text-[#968E84]" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-3xl text-[#221F1B]">This flipbook isn’t available</h1>
        <p className="mt-2 max-w-sm text-sm text-[#6C655D]">
          The link may have been revoked, set to private, or belongs to another browser in Local Dev Mode.
        </p>
        <Link
          to="/"
          className="mt-6 rounded-full bg-[#221F1B] px-5 py-2.5 text-xs font-medium text-white"
        >
          Back to Flipora
        </Link>
      </div>
    );
  }

  // Password Gate — ZERO page content is fetched or rendered until password is verified
  if (!book) {
    return (
      <div
        className="flex h-screen flex-col items-center justify-center px-4"
        style={{ background: theme.backdropBg, color: theme.backdropText }}
      >
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-3xl border border-white/15 bg-black/40 p-7 text-center backdrop-blur-md shadow-[0_28px_70px_rgba(0,0,0,0.4)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-3 text-[10px] tracking-[0.22em] uppercase opacity-60">
            Private Flipbook
          </p>
          <h1 className="mt-1 font-serif text-2xl font-medium">{meta.title}</h1>
          {meta.owner_name && (
            <p className="mt-1 text-xs opacity-65">by {meta.owner_name}</p>
          )}
          <p className="mt-3 text-xs opacity-80">
            Enter the password set by the creator to view this flipbook.
          </p>
          <input
            type="password"
            autoFocus
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Enter password"
            className="mt-5 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:border-white/50 focus:outline-none"
          />
          {pwError && <p className="mt-2.5 text-xs text-red-300">{pwError}</p>}
          <button
            type="submit"
            disabled={unlocking || !passwordInput}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-xs font-semibold text-[#221F1B] transition hover:bg-white/90 disabled:opacity-50"
          >
            {unlocking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {unlocking ? 'Verifying…' : 'Unlock Flipbook'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen flex-col overflow-hidden"
      style={{ background: theme.backdropBg, color: theme.backdropText }}
    >
      {/* Top Floating Reader Header */}
      <header className="no-print z-30 flex items-center justify-between px-4 py-3.5 sm:px-7">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-xs font-medium backdrop-blur-md transition hover:bg-black/40"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="font-serif text-base leading-none">Flipora</span>
        </Link>

        <div className="hidden text-center md:block">
          <h1 className="font-serif text-lg font-medium leading-tight">{book.title}</h1>
          {book.owner_name && <p className="text-[11px] opacity-65">by {book.owner_name}</p>}
        </div>

        <div className="flex items-center gap-2">
          {typeof book.views_count === 'number' && book.views_count > 0 && (
            <span className="hidden items-center gap-1 rounded-full bg-black/25 px-2.5 py-1.5 text-[11px] opacity-80 backdrop-blur-md sm:flex">
              <Eye className="h-3 w-3" /> {book.views_count}
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/25 backdrop-blur-md transition hover:bg-black/40"
            title="Print / Save as PDF"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#221F1B] shadow-sm transition hover:bg-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>
      </header>

      {/* Main Immersive Flipbook Stage */}
      <main className="no-print flex flex-1 items-center justify-center px-2 pb-4 sm:px-6">
        <FlipbookViewer book={book} />
      </main>

      {/* Creator-added Soundtrack Player */}
      {book.design_settings.backgroundMusicUrl && (
        <MusicPlayer
          src={book.design_settings.backgroundMusicUrl}
          title={book.design_settings.backgroundMusicTitle}
          autoplay={book.design_settings.backgroundMusicAutoplay ?? true}
        />
      )}

      {/* Clean Printable Page Stack (for PDF export / printing) */}
      <div className="print-only">
        {book.pages.map((page, idx) => (
          <div key={page.id} className="print-page">
            <FlipbookPage
              page={page}
              allPages={book.pages}
              theme={theme}
              pageNumber={idx + 1}
              isLeft={false}
              showPageNumbers={book.design_settings.showPageNumbers}
              bookTitle={book.title}
              bookAuthor={book.owner_name}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
