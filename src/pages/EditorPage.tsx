import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Save,
  Eye,
  Pencil,
  Share2,
  Plus,
  Copy,
  Trash2,
  Upload,
  Image as ImageIcon,
  Type,
  Palette,
  Sparkles,
  BookOpen,
  AlignLeft,
  AlignCenter,
  AlignRight,
  GripVertical,
  Check,
  Loader2,
  AlertCircle,
  Layers,
  X,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Music,
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { useAuthStore } from '../store/authStore';
import { getFlipbookById, uploadFlipbookAudio, uploadFlipbookPhoto } from '../lib/repository';
import { getTheme, PAGE_BACKGROUND_SWATCHES, THEME_LIST } from '../data/themes';
import { STICKERS } from '../data/stickers';
import { FlipbookPage } from '../components/flipbook/FlipbookPage';
import { FlipbookViewer } from '../components/flipbook/FlipbookViewer';
import { StickerArt } from '../components/flipbook/StickerArt';
import { ShareModal } from '../components/modals/ShareModal';
import {
  FlipbookPage as FlipbookPageData,
  FontChoice,
  PagePhoto,
  PageType,
  PhotoFilter,
  PhotoFrame,
} from '../types/flipbook';
import { cn } from '../lib/utils';

type InspectorTab = 'content' | 'photos' | 'design' | 'stickers' | 'book';

const PAGE_TYPE_OPTIONS: Array<{ type: PageType; label: string; desc: string }> = [
  { type: 'photo_text', label: 'Photo + Story', desc: 'Image paired with title & narrative' },
  { type: 'single_photo', label: 'Single Photo', desc: 'Showcase one hero photograph' },
  { type: 'multi_photo', label: 'Multi Photo', desc: 'Grid or stacked photo layout' },
  { type: 'collage', label: 'Collage', desc: 'Playful tilted Polaroid arrangement' },
  { type: 'text', label: 'Text / Quote', desc: 'Journal entry, letter, or quote' },
  { type: 'toc', label: 'Table of Contents', desc: 'Auto-generated chapter index' },
];

const FRAME_OPTIONS: Array<{ id: PhotoFrame; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'classic', label: 'Classic' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'film', label: 'Film' },
  { id: 'stamp', label: 'Stamp' },
];

const FILTER_OPTIONS: Array<{ id: PhotoFilter; label: string }> = [
  { id: 'none', label: 'Original' },
  { id: 'warm', label: 'Warm' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'bw', label: 'B&W' },
  { id: 'fade', label: 'Soft Fade' },
  { id: 'crisp', label: 'Crisp' },
];

const FONT_OPTIONS: Array<{ id: FontChoice; label: string }> = [
  { id: 'theme', label: 'Theme Default' },
  { id: 'serif', label: 'Cormorant Serif' },
  { id: 'display', label: 'Playfair Display' },
  { id: 'sans', label: 'DM Sans' },
  { id: 'hand', label: 'Caveat Script' },
  { id: 'mono', label: 'JetBrains Mono' },
];

function SortablePageThumb({
  page,
  index,
  active,
  themeId,
  onSelect,
  onDuplicate,
  onDelete,
  canDelete,
}: {
  page: FlipbookPageData;
  index: number;
  active: boolean;
  themeId: FlipbookPageData['layout_settings'] extends object ? string : string;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
  };
  const thumbImg = page.content.photos[0]?.url;
  const label =
    page.page_type === 'cover'
      ? 'Cover'
      : page.page_type === 'back_cover'
      ? 'Back Cover'
      : page.page_type === 'toc'
      ? 'Contents'
      : page.content.title || `Page ${index + 1}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        'group relative flex items-center gap-2 rounded-xl border p-2 transition',
        active
          ? 'border-[#221F1B] bg-white shadow-sm'
          : 'border-transparent bg-white/50 hover:border-[#E6DDD0] hover:bg-white',
        isDragging && 'opacity-75 shadow-lg'
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab text-[#968E84] opacity-50 hover:opacity-100 active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <div
        className={cn(
          'relative flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-black/10 text-[9px] font-medium',
          page.page_type === 'cover' || page.page_type === 'back_cover' ? 'bg-[#2C2520] text-[#F2E5CE]' : 'bg-[#FAF6EE] text-[#6C655D]'
        )}
        data-theme={themeId}
      >
        {thumbImg ? (
          <img src={thumbImg} alt="" className="h-full w-full object-cover" />
        ) : (
          <span>{index + 1}</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-[#221F1B]">{label}</p>
        <p className="text-[10px] capitalize text-[#968E84]">
          #{index + 1} · {page.page_type.replace('_', ' ')}
        </p>
      </div>

      <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          className="rounded-md p-1 text-[#6C655D] hover:bg-[#F1ECE3] hover:text-[#221F1B]"
          title="Duplicate page"
        >
          <Copy className="h-3 w-3" />
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded-md p-1 text-[#6C655D] hover:bg-red-50 hover:text-red-600"
            title="Delete page"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export const EditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    book,
    activePageId,
    selectedPhotoId,
    mode,
    saveStatus,
    saveError,
    past,
    future,
    loadBook,
    setActivePage,
    setSelectedPhoto,
    setMode,
    updateBookMeta,
    setTheme,
    updateDesignSettings,
    addPage,
    duplicatePage,
    deletePage,
    reorderPages,
    changePageType,
    updatePageContent,
    updatePageLayout,
    updatePageBackground,
    addPhotosToPage,
    updatePhoto,
    removePhoto,
    reorderPhotos,
    addSticker,
    updateSticker,
    removeSticker,
    undo,
    redo,
    persist,
  } = useEditorStore();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('content');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'pages' | 'inspector'>('none');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetPhotoIdRef = useRef<string | null>(null);
  const [audioUploadProgress, setAudioUploadProgress] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // Load flipbook
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const found = await getFlipbookById(id);
        if (cancelled) return;
        if (!found) {
          setNotFound(true);
        } else {
          loadBook(found);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, loadBook]);

  // Debounced auto-save
  useEffect(() => {
    if (!book || saveStatus !== 'dirty') return;
    const timer = window.setTimeout(() => {
      persist();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [book, saveStatus, persist]);

  // Keyboard shortcuts for Undo / Redo / Save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        persist();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, persist]);

  const theme = useMemo(() => (book ? getTheme(book.theme) : null), [book]);
  const activePageIndex = useMemo(
    () => (book ? Math.max(0, book.pages.findIndex((p) => p.id === activePageId)) : 0),
    [book, activePageId]
  );
  const activePage = book?.pages[activePageIndex] ?? null;

  const handleFilesUpload = useCallback(
    async (files: FileList | File[]) => {
      if (!book || !activePage) return;
      const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        setUploadError('Please select image files (JPG, PNG, WebP).');
        return;
      }

      setUploadError(null);
      setUploadProgress(5);
      const uploaded: PagePhoto[] = [];

      try {
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i];
          const base = (i / imageFiles.length) * 100;
          const res = await uploadFlipbookPhoto(
            file,
            user?.id || 'local-creator',
            book.id,
            (pct) => {
              setUploadProgress(Math.round(base + pct / imageFiles.length));
            }
          );
          uploaded.push({
            id: `ph_${crypto.randomUUID().slice(0, 8)}`,
            url: res.url,
            alt: file.name.replace(/\.[^.]+$/, ''),
            caption: '',
            width: res.width,
            height: res.height,
            positionX: 50,
            positionY: 50,
            zoom: 1,
          });
        }
        addPhotosToPage(activePage.id, uploaded);
        setInspectorTab('photos');
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Upload failed');
      } finally {
        setTimeout(() => setUploadProgress(null), 500);
      }
    },
    [book, activePage, user?.id, addPhotosToPage]
  );

  const handleReplaceFile = async (file: File) => {
    const targetId = replaceTargetPhotoIdRef.current;
    if (!book || !activePage || !targetId) return;
    setUploadProgress(15);
    try {
      const res = await uploadFlipbookPhoto(file, user?.id || 'local-creator', book.id, setUploadProgress);
      updatePhoto(activePage.id, targetId, { url: res.url, width: res.width, height: res.height });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not replace image');
    } finally {
      replaceTargetPhotoIdRef.current = null;
      setTimeout(() => setUploadProgress(null), 400);
    }
  };

  const handlePageDragEnd = (event: DragEndEvent) => {
    if (!book) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = book.pages.findIndex((p) => p.id === active.id);
    const newIndex = book.pages.findIndex((p) => p.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderPages(oldIndex, newIndex);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#FAF7F2] text-[#6C655D]">
        <Loader2 className="h-7 w-7 animate-spin text-[#B97A56]" />
        <p className="mt-3 text-sm">Opening your studio…</p>
      </div>
    );
  }

  if (notFound || !book || !theme || !activePage) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#FAF7F2] p-6 text-center">
        <BookOpen className="h-10 w-10 text-[#968E84]" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-3xl text-[#221F1B]">Flipbook not found</h1>
        <p className="mt-2 max-w-sm text-sm text-[#6C655D]">
          This flipbook may have been deleted or isn’t available in this browser’s library.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 rounded-full bg-[#221F1B] px-5 py-2.5 text-xs font-medium text-white"
        >
          Back to My Library
        </Link>
      </div>
    );
  }

  const selectedPhoto =
    activePage.content.photos.find((ph) => ph.id === selectedPhotoId) ?? activePage.content.photos[0] ?? null;
  const selectedSticker =
    activePage.content.stickers.find((s) => s.id === selectedStickerId) ?? null;

  const renderPagesList = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E6DDD0] px-4 py-3">
        <span className="text-xs font-semibold tracking-wider text-[#6C655D] uppercase">
          Pages ({book.pages.length})
        </span>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAddMenu((s) => !s)}
            className="flex items-center gap-1 rounded-full bg-[#221F1B] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#3A342E]"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
          {showAddMenu && (
            <div className="absolute top-8 right-0 z-50 w-56 rounded-2xl border border-[#E6DDD0] bg-white p-1.5 shadow-xl">
              {PAGE_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => {
                    addPage(opt.type, activePage.id);
                    setShowAddMenu(false);
                    setMobilePanel('none');
                  }}
                  className="flex w-full flex-col rounded-xl px-3 py-2 text-left transition hover:bg-[#FAF7F2]"
                >
                  <span className="text-xs font-medium text-[#221F1B]">{opt.label}</span>
                  <span className="text-[10px] text-[#968E84]">{opt.desc}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handlePageDragEnd}>
          <SortableContext items={book.pages.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            {book.pages.map((p, idx) => (
              <SortablePageThumb
                key={p.id}
                page={p}
                index={idx}
                active={p.id === activePage.id}
                themeId={book.theme}
                onSelect={() => {
                  setActivePage(p.id);
                  setSelectedStickerId(null);
                  setMobilePanel('none');
                }}
                onDuplicate={() => duplicatePage(p.id)}
                onDelete={() => deletePage(p.id)}
                canDelete={book.pages.length > 2}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );

  const renderInspector = () => (
    <div className="flex h-full flex-col">
      {/* Tabs */}
      <div className="grid grid-cols-5 border-b border-[#E6DDD0] bg-[#FAF7F2]/60 px-2 pt-2">
        {(
          [
            { id: 'content', icon: Type, label: 'Text' },
            { id: 'photos', icon: ImageIcon, label: 'Photos' },
            { id: 'design', icon: Palette, label: 'Design' },
            { id: 'stickers', icon: Sparkles, label: 'Decor' },
            { id: 'book', icon: BookOpen, label: 'Book' },
          ] as Array<{ id: InspectorTab; icon: React.FC<{ className?: string }>; label: string }>
        ).map(({ id: tabId, icon: Icon, label }) => {
          const active = inspectorTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setInspectorTab(tabId)}
              className={cn(
                'flex flex-col items-center gap-1 border-b-2 pb-2 pt-1.5 text-[10px] font-medium transition',
                active
                  ? 'border-[#221F1B] text-[#221F1B]'
                  : 'border-transparent text-[#968E84] hover:text-[#221F1B]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* CONTENT TAB */}
        {inspectorTab === 'content' && (
          <>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Page Layout
              </label>
              <select
                value={activePage.page_type}
                onChange={(e) => changePageType(activePage.id, e.target.value as PageType)}
                className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
              >
                <option value="cover">Front Cover</option>
                <option value="toc">Table of Contents</option>
                <option value="photo_text">Photo + Story</option>
                <option value="single_photo">Single Photo</option>
                <option value="multi_photo">Multi Photo Grid</option>
                <option value="collage">Polaroid Collage</option>
                <option value="text">Text / Quote Page</option>
                <option value="back_cover">Back Cover</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Title / Heading
              </label>
              <input
                type="text"
                value={activePage.content.title ?? ''}
                onChange={(e) => updatePageContent(activePage.id, { title: e.target.value })}
                placeholder="Page title"
                className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
              />
            </div>

            {(activePage.page_type === 'cover' ||
              activePage.page_type === 'toc' ||
              activePage.page_type === 'multi_photo' ||
              activePage.page_type === 'collage' ||
              activePage.page_type === 'back_cover') && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={activePage.content.subtitle ?? ''}
                  onChange={(e) => updatePageContent(activePage.id, { subtitle: e.target.value })}
                  placeholder="Subtitle or note"
                  className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
                />
              </div>
            )}

            {activePage.page_type === 'text' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  Pull Quote
                </label>
                <textarea
                  rows={3}
                  value={activePage.content.quote ?? ''}
                  onChange={(e) => updatePageContent(activePage.id, { quote: e.target.value })}
                  placeholder="Add an inspiring quote or memory..."
                  className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs leading-relaxed text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
                />
              </div>
            )}

            {activePage.page_type !== 'toc' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  Description / Story
                </label>
                <textarea
                  rows={4}
                  value={activePage.content.body ?? ''}
                  onChange={(e) => updatePageContent(activePage.id, { body: e.target.value })}
                  placeholder="Write your caption, paragraph, or memory..."
                  className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs leading-relaxed text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  Date
                </label>
                <input
                  type="text"
                  value={activePage.content.date ?? ''}
                  onChange={(e) => updatePageContent(activePage.id, { date: e.target.value })}
                  placeholder="Oct 2026"
                  className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  {activePage.page_type === 'cover' || activePage.page_type === 'text' ? 'Author' : 'Location'}
                </label>
                <input
                  type="text"
                  value={
                    activePage.page_type === 'cover' || activePage.page_type === 'text'
                      ? activePage.content.author ?? ''
                      : activePage.content.location ?? ''
                  }
                  onChange={(e) =>
                    activePage.page_type === 'cover' || activePage.page_type === 'text'
                      ? updatePageContent(activePage.id, { author: e.target.value })
                      : updatePageContent(activePage.id, { location: e.target.value })
                  }
                  placeholder={activePage.page_type === 'cover' ? 'Your Name' : 'Kyoto, Japan'}
                  className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Alignment
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E6DDD0] bg-white p-1">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                  ] as const
                ).map(({ id: al, icon: Icon }) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => updatePageLayout(activePage.id, { align: al })}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg transition',
                      activePage.layout_settings.align === al
                        ? 'bg-[#221F1B] text-white'
                        : 'text-[#6C655D] hover:bg-[#FAF7F2]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* PHOTOS TAB */}
        {inspectorTab === 'photos' && (
          <>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files.length) handleFilesUpload(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition',
                isDragOver
                  ? 'border-[#B97A56] bg-[#B97A56]/10'
                  : 'border-[#D8CFC2] bg-white/70 hover:border-[#221F1B]/40 hover:bg-white'
              )}
            >
              <Upload className="mb-2 h-5 w-5 text-[#B97A56]" />
              <p className="text-xs font-medium text-[#221F1B]">Upload photos</p>
              <p className="mt-0.5 text-[10px] text-[#968E84]">Drag & drop or click · Multiple supported</p>
              {uploadProgress !== null && (
                <div className="mt-3 w-full">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                    <div
                      className="h-full rounded-full bg-[#B97A56] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-[#6C655D]">Optimizing & uploading… {uploadProgress}%</p>
                </div>
              )}
            </div>

            {uploadError && (
              <p className="flex items-center gap-1.5 text-[11px] text-red-600">
                <AlertCircle className="h-3.5 w-3.5" /> {uploadError}
              </p>
            )}

            {/* Existing photos on this page */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  On this page ({activePage.content.photos.length})
                </span>
              </div>
              {activePage.content.photos.map((ph, idx) => {
                const isSel = selectedPhoto?.id === ph.id;
                return (
                  <div
                    key={ph.id}
                    onClick={() => setSelectedPhoto(ph.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border p-2 transition',
                      isSel ? 'border-[#221F1B] bg-white shadow-sm' : 'border-[#E6DDD0] bg-white/60 hover:bg-white'
                    )}
                  >
                    <img src={ph.url} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={ph.caption ?? ''}
                        onChange={(e) => updatePhoto(activePage.id, ph.id, { caption: e.target.value })}
                        placeholder="Add caption..."
                        onClick={(e) => e.stopPropagation()}
                        className="w-full bg-transparent text-xs text-[#221F1B] placeholder:text-[#968E84] focus:outline-none"
                      />
                      <div className="mt-1 flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderPhotos(activePage.id, idx, idx - 1);
                          }}
                          className="rounded p-0.5 text-[#6C655D] hover:bg-[#F1ECE3] disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activePage.content.photos.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderPhotos(activePage.id, idx, idx + 1);
                          }}
                          className="rounded p-0.5 text-[#6C655D] hover:bg-[#F1ECE3] disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            replaceTargetPhotoIdRef.current = ph.id;
                            replaceInputRef.current?.click();
                          }}
                          className="rounded p-0.5 text-[#6C655D] hover:bg-[#F1ECE3]"
                          title="Replace photo"
                        >
                          <RefreshCw className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removePhoto(activePage.id, ph.id);
                          }}
                          className="ml-auto rounded p-0.5 text-[#6C655D] hover:bg-red-50 hover:text-red-600"
                          title="Remove photo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Photo Fine-tuning */}
            {selectedPhoto && (
              <div className="space-y-3 rounded-2xl border border-[#E6DDD0] bg-white p-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#6C655D] uppercase">
                  Adjust Selected Photo
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] text-[#6C655D]">Frame</label>
                    <select
                      value={selectedPhoto.frame ?? activePage.layout_settings.photoFrame}
                      onChange={(e) =>
                        updatePhoto(activePage.id, selectedPhoto.id, { frame: e.target.value as PhotoFrame })
                      }
                      className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1.5 text-[11px]"
                    >
                      {FRAME_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] text-[#6C655D]">Filter</label>
                    <select
                      value={selectedPhoto.filter ?? activePage.layout_settings.photoFilter}
                      onChange={(e) =>
                        updatePhoto(activePage.id, selectedPhoto.id, { filter: e.target.value as PhotoFilter })
                      }
                      className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1.5 text-[11px]"
                    >
                      {FILTER_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#6C655D]">
                    <span>Zoom</span>
                    <span>{Math.round((selectedPhoto.zoom ?? 1) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={1.8}
                    step={0.05}
                    value={selectedPhoto.zoom ?? 1}
                    onChange={(e) =>
                      updatePhoto(activePage.id, selectedPhoto.id, { zoom: Number(e.target.value) })
                    }
                    className="w-full accent-[#221F1B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-[#6C655D]">Focus X ({selectedPhoto.positionX ?? 50}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selectedPhoto.positionX ?? 50}
                      onChange={(e) =>
                        updatePhoto(activePage.id, selectedPhoto.id, { positionX: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-[#6C655D]">Focus Y ({selectedPhoto.positionY ?? 50}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selectedPhoto.positionY ?? 50}
                      onChange={(e) =>
                        updatePhoto(activePage.id, selectedPhoto.id, { positionY: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#6C655D]">
                    <span>Tilt</span>
                    <span>{selectedPhoto.rotation ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={selectedPhoto.rotation ?? 0}
                    onChange={(e) =>
                      updatePhoto(activePage.id, selectedPhoto.id, { rotation: Number(e.target.value) })
                    }
                    className="w-full accent-[#221F1B]"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* DESIGN TAB */}
        {inspectorTab === 'design' && (
          <>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Page Background
              </label>
              <div className="grid grid-cols-5 gap-2">
                {PAGE_BACKGROUND_SWATCHES.map((sw) => {
                  const active = (activePage.background || '') === sw.value;
                  return (
                    <button
                      key={sw.label}
                      type="button"
                      title={sw.label}
                      onClick={() => updatePageBackground(activePage.id, sw.value || undefined)}
                      className={cn(
                        'flex h-8 w-full items-center justify-center rounded-lg border transition',
                        active ? 'border-[#221F1B] ring-2 ring-[#221F1B]/15' : 'border-[#E6DDD0]'
                      )}
                      style={{ background: sw.value || theme.pageBg }}
                    >
                      {active && <Check className={cn('h-3 w-3', sw.value === '#181715' || sw.value === '#2B211A' ? 'text-white' : 'text-[#221F1B]')} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Font Style
              </label>
              <select
                value={activePage.layout_settings.font}
                onChange={(e) => updatePageLayout(activePage.id, { font: e.target.value as FontChoice })}
                className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3 py-2 text-xs text-[#221F1B]"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Default Photo Frame
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {FRAME_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updatePageLayout(activePage.id, { photoFrame: f.id })}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-[11px] font-medium transition',
                      activePage.layout_settings.photoFrame === f.id
                        ? 'border-[#221F1B] bg-[#221F1B] text-white'
                        : 'border-[#E6DDD0] bg-white text-[#221F1B] hover:bg-[#FAF7F2]'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Default Photo Filter
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {FILTER_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updatePageLayout(activePage.id, { photoFilter: f.id })}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-[11px] font-medium transition',
                      activePage.layout_settings.photoFilter === f.id
                        ? 'border-[#221F1B] bg-[#221F1B] text-white'
                        : 'border-[#E6DDD0] bg-white text-[#221F1B] hover:bg-[#FAF7F2]'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {activePage.page_type === 'single_photo' && (
              <label className="flex items-center justify-between rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-xs text-[#221F1B]">
                <span>Full-bleed photo</span>
                <input
                  type="checkbox"
                  checked={Boolean(activePage.layout_settings.fullBleed)}
                  onChange={(e) => updatePageLayout(activePage.id, { fullBleed: e.target.checked })}
                  className="accent-[#221F1B]"
                />
              </label>
            )}

            {activePage.page_type === 'photo_text' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                  Text Position
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['bottom', 'top'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => updatePageLayout(activePage.id, { textPosition: pos })}
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-[11px] font-medium capitalize',
                        (activePage.layout_settings.textPosition ?? 'bottom') === pos
                          ? 'border-[#221F1B] bg-[#221F1B] text-white'
                          : 'border-[#E6DDD0] bg-white text-[#221F1B]'
                      )}
                    >
                      Text on {pos}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* STICKERS TAB */}
        {inspectorTab === 'stickers' && (
          <>
            <p className="text-[11px] text-[#6C655D]">
              Click any element to stamp it onto this page. Click a sticker on the page to move or resize it.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {STICKERS.map((st) => {
                const recommended = theme.recommendedStickers.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => addSticker(activePage.id, st.id)}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-xl border p-2 transition hover:-translate-y-0.5 hover:shadow-sm',
                      recommended ? 'border-[#C9A96E]/50 bg-[#FBF6EC]' : 'border-[#E6DDD0] bg-white'
                    )}
                    title={st.label}
                  >
                    <StickerArt stickerId={st.id} size={42} />
                    <span className="mt-1 truncate max-w-full text-[9px] text-[#6C655D]">{st.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedSticker && (
              <div className="space-y-2.5 rounded-2xl border border-[#E6DDD0] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6C655D]">
                    Sticker Position
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeSticker(activePage.id, selectedSticker.id);
                      setSelectedStickerId(null);
                    }}
                    className="text-[11px] text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-[#6C655D]">
                  <label>
                    Left ({Math.round(selectedSticker.x)}%)
                    <input
                      type="range"
                      min={8}
                      max={92}
                      value={selectedSticker.x}
                      onChange={(e) =>
                        updateSticker(activePage.id, selectedSticker.id, { x: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </label>
                  <label>
                    Top ({Math.round(selectedSticker.y)}%)
                    <input
                      type="range"
                      min={8}
                      max={92}
                      value={selectedSticker.y}
                      onChange={(e) =>
                        updateSticker(activePage.id, selectedSticker.id, { y: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </label>
                  <label>
                    Scale ({selectedSticker.scale.toFixed(1)}x)
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.1}
                      value={selectedSticker.scale}
                      onChange={(e) =>
                        updateSticker(activePage.id, selectedSticker.id, { scale: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </label>
                  <label>
                    Angle ({selectedSticker.rotation}°)
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={selectedSticker.rotation}
                      onChange={(e) =>
                        updateSticker(activePage.id, selectedSticker.id, { rotation: Number(e.target.value) })
                      }
                      className="w-full accent-[#221F1B]"
                    />
                  </label>
                </div>
              </div>
            )}
          </>
        )}

        {/* BOOK TAB */}
        {inspectorTab === 'book' && (
          <>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Book Theme
              </label>
              <div className="space-y-2">
                {THEME_LIST.map((t) => {
                  const active = book.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition',
                        active ? 'border-[#221F1B] bg-white shadow-sm' : 'border-[#E6DDD0] bg-white/60 hover:bg-white'
                      )}
                    >
                      <div
                        className="h-9 w-9 shrink-0 rounded-lg border border-black/10"
                        style={{ background: t.coverBg }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[#221F1B]">{t.name}</p>
                        <p className="truncate text-[10px] text-[#968E84]">{t.tagline}</p>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 text-[#221F1B]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
                Book Proportions
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['portrait', 'square', 'landscape'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => updateDesignSettings({ aspectRatio: ratio })}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-[11px] font-medium capitalize',
                      book.design_settings.aspectRatio === ratio
                        ? 'border-[#221F1B] bg-[#221F1B] text-white'
                        : 'border-[#E6DDD0] bg-white text-[#221F1B]'
                    )}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center justify-between rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-xs text-[#221F1B]">
                <span>Show page numbers</span>
                <input
                  type="checkbox"
                  checked={book.design_settings.showPageNumbers}
                  onChange={(e) => updateDesignSettings({ showPageNumbers: e.target.checked })}
                  className="accent-[#221F1B]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-xs text-[#221F1B]">
                <span>Page turn sound</span>
                <input
                  type="checkbox"
                  checked={book.design_settings.pageTurnSound}
                  onChange={(e) => updateDesignSettings({ pageTurnSound: e.target.checked })}
                  className="accent-[#221F1B]"
                />
              </label>
            </div>

            {/* Background Song / Soundtrack */}
            <div className="space-y-3 rounded-2xl border border-[#E6DDD0] bg-white p-3.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#221F1B] uppercase">
                  <Music className="h-3.5 w-3.5 text-[#B97A56]" />
                  Background Song
                </label>
                {book.design_settings.backgroundMusicUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDesignSettings({
                        backgroundMusicUrl: undefined,
                        backgroundMusicTitle: undefined,
                      })
                    }
                    className="text-[10px] text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              <p className="text-[11px] leading-relaxed text-[#6C655D]">
                Add a song so viewers can listen while flipping through your shared book.
              </p>

              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setAudioError(null);
                  setAudioUploadProgress(10);
                  try {
                    const res = await uploadFlipbookAudio(file, setAudioUploadProgress);
                    updateDesignSettings({
                      backgroundMusicUrl: res.url,
                      backgroundMusicTitle:
                        book.design_settings.backgroundMusicTitle?.trim() || res.title,
                      backgroundMusicAutoplay: book.design_settings.backgroundMusicAutoplay ?? true,
                    });
                  } catch (err) {
                    setAudioError(err instanceof Error ? err.message : 'Could not upload song');
                  } finally {
                    setTimeout(() => setAudioUploadProgress(null), 500);
                  }
                }}
              />

              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8CFC2] bg-[#FAF7F2] px-3 py-2.5 text-xs font-medium text-[#221F1B] transition hover:border-[#221F1B]/40 hover:bg-[#F3EDE2]"
              >
                <Upload className="h-3.5 w-3.5 text-[#B97A56]" />
                {book.design_settings.backgroundMusicUrl ? 'Replace Audio File' : 'Upload Song (MP3 / WAV / M4A)'}
              </button>

              {audioUploadProgress !== null && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                    <div
                      className="h-full rounded-full bg-[#B97A56] transition-all"
                      style={{ width: `${audioUploadProgress}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-[#6C655D]">Uploading song… {audioUploadProgress}%</p>
                </div>
              )}

              {audioError && (
                <p className="flex items-start gap-1 text-[10px] text-red-600">
                  <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{audioError}</span>
                </p>
              )}

              <div>
                <label className="mb-1 block text-[10px] text-[#6C655D]">Or paste direct audio URL (.mp3)</label>
                <input
                  type="url"
                  value={
                    book.design_settings.backgroundMusicUrl?.startsWith('data:')
                      ? ''
                      : book.design_settings.backgroundMusicUrl ?? ''
                  }
                  onChange={(e) =>
                    updateDesignSettings({
                      backgroundMusicUrl: e.target.value.trim() || undefined,
                      backgroundMusicAutoplay: book.design_settings.backgroundMusicAutoplay ?? true,
                    })
                  }
                  placeholder="https://example.com/song.mp3"
                  className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] text-[#6C655D]">Song title shown to viewers</label>
                <input
                  type="text"
                  value={book.design_settings.backgroundMusicTitle ?? ''}
                  onChange={(e) => updateDesignSettings({ backgroundMusicTitle: e.target.value })}
                  placeholder="e.g. Golden Hour — Piano"
                  className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
                />
              </div>

              {book.design_settings.backgroundMusicUrl && (
                <>
                  <audio
                    controls
                    src={book.design_settings.backgroundMusicUrl}
                    className="h-9 w-full"
                    preload="metadata"
                  />
                  <label className="flex items-center justify-between text-[11px] text-[#221F1B]">
                    <span>Auto-play when opened</span>
                    <input
                      type="checkbox"
                      checked={book.design_settings.backgroundMusicAutoplay ?? true}
                      onChange={(e) =>
                        updateDesignSettings({ backgroundMusicAutoplay: e.target.checked })
                      }
                      className="accent-[#221F1B]"
                    />
                  </label>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F3EEE5]">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFilesUpload(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleReplaceFile(f);
          e.target.value = '';
        }}
      />

      {/* TOP TOOLBAR */}
      <header className="glass-panel z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#E6DDD0] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6C655D] transition hover:bg-[#EFEAE0] hover:text-[#221F1B]"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={book.title}
            onChange={(e) => updateBookMeta({ title: e.target.value })}
            className="min-w-[100px] max-w-[180px] sm:max-w-[260px] truncate rounded-lg bg-transparent px-1.5 py-1 font-serif text-lg font-semibold text-[#221F1B] hover:bg-black/5 focus:bg-white focus:outline-none"
          />

          <div className="hidden items-center gap-1.5 text-[11px] text-[#968E84] md:flex">
            {saveStatus === 'saving' && (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-[#B97A56]" />
                <span>Saving…</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <Check className="h-3 w-3 text-[#7A8B76]" />
                <span>Saved</span>
              </>
            )}
            {saveStatus === 'dirty' && <span className="text-[#B97A56]">Unsaved</span>}
            {saveStatus === 'error' && (
              <span className="text-red-600" title={saveError ?? ''}>
                Save error
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center rounded-full border border-[#E6DDD0] bg-white/70 p-0.5 sm:flex">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#221F1B] transition hover:bg-[#F1ECE3] disabled:opacity-30"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#221F1B] transition hover:bg-[#F1ECE3] disabled:opacity-30"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => persist()}
            className="hidden items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#221F1B] transition hover:bg-white sm:flex"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
              mode === 'preview'
                ? 'bg-[#B97A56] text-white shadow-sm'
                : 'border border-[#E6DDD0] bg-white/80 text-[#221F1B] hover:bg-white'
            )}
          >
            {mode === 'preview' ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{mode === 'preview' ? 'Edit' : 'Preview'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              persist();
              setShareOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-full bg-[#221F1B] px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-[#3A342E]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT SIDEBAR: Pages (Desktop) */}
        {mode === 'edit' && (
          <aside className="hidden w-64 shrink-0 border-r border-[#E6DDD0] bg-[#FAF7F2] lg:block">
            {renderPagesList()}
          </aside>
        )}

        {/* CENTER STAGE */}
        <main
          className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-auto transition-colors"
          style={{
            background: mode === 'preview' ? theme.backdropBg : 'radial-gradient(circle at 50% 35%, #F0EAE0 0%, #E3DBD0 100%)',
          }}
          onDragOver={(e) => {
            if (mode === 'edit') {
              e.preventDefault();
              setIsDragOver(true);
            }
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            if (mode === 'edit' && e.dataTransfer.files.length) {
              e.preventDefault();
              setIsDragOver(false);
              handleFilesUpload(e.dataTransfer.files);
            }
          }}
        >
          {mode === 'preview' ? (
            <div className="flex h-full w-full items-center justify-center p-2 sm:p-6">
              <FlipbookViewer
                book={book}
                initialPage={activePageIndex}
                onPageChange={(idx) => {
                  const target = book.pages[idx];
                  if (target) setActivePage(target.id);
                }}
              />
            </div>
          ) : (
            <div className="flex w-full flex-col items-center justify-center p-4 pb-24 sm:p-8 lg:pb-8">
              <div className="mb-3 flex items-center gap-2 text-[11px] text-[#6C655D]">
                <span className="rounded-full bg-white/75 px-3 py-1 font-medium shadow-xs">
                  Editing Page {activePageIndex + 1} of {book.pages.length}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-full bg-white/75 px-3 py-1 font-medium text-[#221F1B] shadow-xs hover:bg-white"
                >
                  <Upload className="h-3 w-3 text-[#B97A56]" /> Add Photo
                </button>
              </div>

              <div
                className={cn(
                  'relative overflow-hidden rounded-sm shadow-[0_28px_70px_rgba(32,24,18,0.22)] transition-all',
                  isDragOver && 'ring-4 ring-[#B97A56]/60'
                )}
                style={{
                  width:
                    book.design_settings.aspectRatio === 'landscape'
                      ? 'min(92vw, 560px)'
                      : book.design_settings.aspectRatio === 'square'
                      ? 'min(88vw, 460px)'
                      : 'min(86vw, 420px)',
                  aspectRatio:
                    book.design_settings.aspectRatio === 'landscape'
                      ? '4 / 3'
                      : book.design_settings.aspectRatio === 'square'
                      ? '1 / 1'
                      : '3 / 4',
                }}
              >
                <FlipbookPage
                  page={activePage}
                  allPages={book.pages}
                  theme={theme}
                  pageNumber={activePageIndex + 1}
                  isLeft={activePageIndex > 0 && activePageIndex % 2 === 1}
                  showPageNumbers={book.design_settings.showPageNumbers}
                  bookTitle={book.title}
                  bookAuthor={book.owner_name}
                  selectedPhotoId={selectedPhotoId}
                  interactive
                  onPhotoClick={(photoId) => {
                    setSelectedPhoto(photoId);
                    setInspectorTab('photos');
                  }}
                  onStickerClick={(stickerInstanceId) => {
                    setSelectedStickerId(stickerInstanceId);
                    setInspectorTab('stickers');
                  }}
                />
              </div>

              <p className="mt-4 text-[11px] text-[#7C7369]">
                Drag & drop images onto the page, or click <strong className="font-medium text-[#221F1B]">Preview</strong> for 3D page flipping.
              </p>
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR: Inspector (Desktop) */}
        {mode === 'edit' && (
          <aside className="hidden w-80 shrink-0 border-l border-[#E6DDD0] bg-[#FAF7F2] lg:block">
            {renderInspector()}
          </aside>
        )}

        {/* MOBILE BOTTOM TOOLBAR */}
        {mode === 'edit' && (
          <div className="glass-panel fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E6DDD0] px-2 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePanel(mobilePanel === 'pages' ? 'none' : 'pages')}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium text-[#221F1B]"
            >
              <Layers className="h-4 w-4" /> Pages
            </button>
            <button
              type="button"
              onClick={() => {
                setInspectorTab('photos');
                setMobilePanel('inspector');
              }}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium text-[#221F1B]"
            >
              <ImageIcon className="h-4 w-4" /> Photos
            </button>
            <button
              type="button"
              onClick={() => {
                setInspectorTab('content');
                setMobilePanel('inspector');
              }}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium text-[#221F1B]"
            >
              <Type className="h-4 w-4" /> Text
            </button>
            <button
              type="button"
              onClick={() => {
                setInspectorTab('design');
                setMobilePanel('inspector');
              }}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium text-[#221F1B]"
            >
              <Palette className="h-4 w-4" /> Style
            </button>
          </div>
        )}

        {/* MOBILE DRAWER */}
        {mobilePanel !== 'none' && mode === 'edit' && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden">
            <div className="absolute inset-0 bg-black/35" onClick={() => setMobilePanel('none')} />
            <div className="relative z-10 flex h-[68vh] flex-col overflow-hidden rounded-t-3xl bg-[#FAF7F2] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#E6DDD0] px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6C655D]">
                  {mobilePanel === 'pages' ? 'Manage Pages' : 'Edit Page'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobilePanel('none')}
                  className="rounded-full p-1 text-[#6C655D] hover:bg-[#EFEAE0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {mobilePanel === 'pages' ? renderPagesList() : renderInspector()}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SHARE MODAL */}
      <ShareModal
        open={shareOpen}
        book={book}
        onClose={() => setShareOpen(false)}
        onSaveShareSettings={async (patch) => {
          updateBookMeta({
            visibility: patch.visibility,
            published: patch.published,
            share_slug: patch.share_slug,
          });
          await persist({
            newPassword: patch.newPassword,
            removePassword: patch.removePassword,
          });
        }}
      />
    </div>
  );
};
