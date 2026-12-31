import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Copy,
  Eye,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { ThemePickerModal } from '../components/modals/ThemePickerModal';
import { ShareModal } from '../components/modals/ShareModal';
import { useAuthStore } from '../store/authStore';
import {
  createFlipbook,
  deleteFlipbook,
  duplicateFlipbook,
  listMyFlipbooks,
  saveFlipbook,
} from '../lib/repository';
import { getTheme } from '../data/themes';
import { formatRelativeDate } from '../lib/utils';
import { Flipbook, ThemeId } from '../types/flipbook';

type FilterTab = 'all' | 'drafts' | 'published' | 'recent';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, loading: authLoading } = useAuthStore();

  const [books, setBooks] = useState<Flipbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(params.get('new') === '1');
  const [sharingBook, setSharingBook] = useState<Flipbook | null>(null);

  useEffect(() => {
    if (params.get('new') === '1') {
      setCreateOpen(true);
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const reload = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listMyFlipbooks(user.id);
      setBooks(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate('/auth');
      } else {
        reload();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const handleCreate = async (title: string, theme: ThemeId, description: string) => {
    if (!user) return;
    const book = await createFlipbook(user, title, theme, description);
    setCreateOpen(false);
    navigate(`/editor/${book.id}`);
  };

  const handleDuplicate = async (book: Flipbook) => {
    if (!user) return;
    const copy = await duplicateFlipbook(book, user);
    setBooks((prev) => [copy, ...prev]);
  };

  const handleDelete = async (book: Flipbook) => {
    if (!window.confirm(`Delete “${book.title}”? This cannot be undone.`)) return;
    await deleteFlipbook(book.id);
    setBooks((prev) => prev.filter((b) => b.id !== book.id));
  };

  const filtered = useMemo(() => {
    let list = [...books];
    if (tab === 'drafts') list = list.filter((b) => !b.published);
    if (tab === 'published') list = list.filter((b) => b.published);
    if (tab === 'recent') list = list.slice(0, 6);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (b) => b.title.toLowerCase().includes(q) || b.theme.toLowerCase().includes(q)
      );
    }
    return list;
  }, [books, tab, query]);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <Navbar onCreateNew={() => setCreateOpen(true)} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-[#B97A56] uppercase">
              Your Studio
            </p>
            <h1 className="mt-1 font-serif text-4xl font-semibold text-[#221F1B]">
              My Flipbooks
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex items-center justify-center gap-2 rounded-full bg-[#221F1B] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#3A342E]"
          >
            <Plus className="h-4 w-4" />
            Create New Flipbook
          </button>
        </div>

        {/* Filters & Search */}
        <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${books.length})` },
                { id: 'drafts', label: `Drafts (${books.filter((b) => !b.published).length})` },
                { id: 'published', label: `Published (${books.filter((b) => b.published).length})` },
                { id: 'recent', label: 'Recently Edited' },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  tab === t.id
                    ? 'bg-[#221F1B] text-white'
                    : 'border border-[#E6DDD0] bg-white/70 text-[#6C655D] hover:bg-white hover:text-[#221F1B]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#968E84]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search flipbooks…"
              className="w-full rounded-full border border-[#E6DDD0] bg-white py-2 pr-4 pl-9 text-xs text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
            />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#6C655D]">
            <Loader2 className="h-6 w-6 animate-spin text-[#B97A56]" />
            <p className="mt-3 text-sm">Loading your library…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D8CFC2] bg-white/50 px-6 py-20 text-center">
            <BookOpen className="h-10 w-10 text-[#B97A56]/70" strokeWidth={1.4} />
            <h2 className="mt-4 font-serif text-2xl font-medium text-[#221F1B]">No flipbooks here yet</h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#6C655D]">
              Start a photo album, travel journal, or digital magazine with one of our 7 handcrafted themes.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 flex items-center gap-2 rounded-full bg-[#221F1B] px-5 py-2.5 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create Flipbook
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((book) => {
              const theme = getTheme(book.theme);
              const coverPhoto =
                book.cover_image || book.pages.flatMap((p) => p.content.photos)[0]?.url;

              return (
                <div
                  key={book.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#E6DDD0] bg-white transition hover:-translate-y-1 hover:shadow-[0_20px_48px_rgba(34,31,27,0.09)]"
                >
                  {/* Cover Preview */}
                  <Link
                    to={`/editor/${book.id}`}
                    className="relative flex h-52 items-center justify-center overflow-hidden p-5"
                    style={{ background: theme.coverBg, color: theme.coverText }}
                  >
                    {coverPhoto && (
                      <img
                        src={coverPhoto}
                        alt={book.title}
                        className="h-full w-32 rounded-sm object-cover shadow-[0_14px_30px_rgba(0,0,0,0.35)] transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    {!coverPhoto && (
                      <span
                        className="text-center text-2xl font-medium"
                        style={{ fontFamily: theme.headingFont }}
                      >
                        {book.title}
                      </span>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                      {book.published ? (
                        <>
                          <Globe className="h-2.5 w-2.5" /> {book.visibility}
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5" /> Draft
                        </>
                      )}
                    </div>
                  </Link>

                  {/* Metadata */}
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="truncate font-serif text-xl font-semibold text-[#221F1B]">
                      {book.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#968E84]">
                      {theme.name} · {book.pages.length} pages · {formatRelativeDate(book.updated_at)}
                    </p>

                    <div className="mt-5 flex items-center gap-1.5 border-t border-[#EFEAE0] pt-3.5">
                      <Link
                        to={`/editor/${book.id}`}
                        className="flex items-center gap-1.5 rounded-full bg-[#221F1B] px-3.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#3A342E]"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Link>
                      {book.published && (
                        <Link
                          to={`/book/${book.share_slug}`}
                          className="flex items-center gap-1 rounded-full border border-[#E6DDD0] px-3 py-1.5 text-[11px] font-medium text-[#221F1B] hover:bg-[#FAF7F2]"
                        >
                          <Eye className="h-3 w-3" /> Read
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setSharingBook(book)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DDD0] text-[#6C655D] hover:bg-[#FAF7F2] hover:text-[#221F1B]"
                        title="Share settings"
                      >
                        <Share2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(book)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DDD0] text-[#6C655D] hover:bg-[#FAF7F2] hover:text-[#221F1B]"
                        title="Duplicate"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(book)}
                        className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-[#968E84] hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ThemePickerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />

      {sharingBook && (
        <ShareModal
          open={Boolean(sharingBook)}
          book={sharingBook}
          onClose={() => setSharingBook(null)}
          onSaveShareSettings={async (patch) => {
            const updated = await saveFlipbook(
              {
                ...sharingBook,
                visibility: patch.visibility,
                published: patch.published,
                share_slug: patch.share_slug,
              },
              {
                newPassword: patch.newPassword,
                removePassword: patch.removePassword,
              }
            );
            setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
            setSharingBook(updated);
          }}
        />
      )}
    </div>
  );
};
