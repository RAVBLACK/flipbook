import { create } from 'zustand';
import {
  DesignSettings,
  Flipbook,
  FlipbookPage,
  PageContent,
  PageLayoutSettings,
  PagePhoto,
  PageSticker,
  PageType,
  ThemeId,
  Visibility,
} from '../types/flipbook';
import { createBlankPage } from '../data/samples';
import { getTheme } from '../data/themes';
import { saveFlipbook, SaveFlipbookOptions } from '../lib/repository';

const MAX_HISTORY = 30;

interface EditorState {
  book: Flipbook | null;
  activePageId: string | null;
  selectedPhotoId: string | null;
  mode: 'edit' | 'preview';
  saveStatus: 'saved' | 'saving' | 'dirty' | 'error';
  lastSavedAt: string | null;
  saveError: string | null;
  past: Flipbook[];
  future: Flipbook[];

  loadBook: (book: Flipbook) => void;
  setActivePage: (pageId: string) => void;
  setSelectedPhoto: (photoId: string | null) => void;
  setMode: (mode: 'edit' | 'preview') => void;

  // Book metadata & theme
  updateBookMeta: (patch: Partial<Pick<Flipbook, 'title' | 'description' | 'visibility' | 'password' | 'published' | 'share_slug'>>) => void;
  setTheme: (themeId: ThemeId) => void;
  updateDesignSettings: (patch: Partial<DesignSettings>) => void;

  // Page operations
  addPage: (pageType: PageType, afterPageId?: string) => string;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  reorderPages: (fromIndex: number, toIndex: number) => void;
  changePageType: (pageId: string, pageType: PageType) => void;
  updatePageContent: (pageId: string, patch: Partial<PageContent>) => void;
  updatePageLayout: (pageId: string, patch: Partial<PageLayoutSettings>) => void;
  updatePageBackground: (pageId: string, background: string | undefined) => void;

  // Photo operations
  addPhotosToPage: (pageId: string, photos: PagePhoto[]) => void;
  updatePhoto: (pageId: string, photoId: string, patch: Partial<PagePhoto>) => void;
  removePhoto: (pageId: string, photoId: string) => void;
  reorderPhotos: (pageId: string, fromIndex: number, toIndex: number) => void;

  // Sticker operations
  addSticker: (pageId: string, stickerId: string) => void;
  updateSticker: (pageId: string, instanceId: string, patch: Partial<PageSticker>) => void;
  removeSticker: (pageId: string, instanceId: string) => void;

  // History & persistence
  undo: () => void;
  redo: () => void;
  persist: (options?: SaveFlipbookOptions) => Promise<Flipbook | null>;
}

function pushHistory(state: EditorState, nextBook: Flipbook): Partial<EditorState> {
  if (!state.book) return { book: nextBook, saveStatus: 'dirty' };
  const past = [...state.past.slice(-(MAX_HISTORY - 1)), state.book];
  return {
    book: nextBook,
    past,
    future: [],
    saveStatus: 'dirty',
    saveError: null,
  };
}

function reindex(pages: FlipbookPage[]): FlipbookPage[] {
  return pages.map((p, i) => ({ ...p, page_order: i }));
}

export const useEditorStore = create<EditorState>((set, get) => ({
  book: null,
  activePageId: null,
  selectedPhotoId: null,
  mode: 'edit',
  saveStatus: 'saved',
  lastSavedAt: null,
  saveError: null,
  past: [],
  future: [],

  loadBook: (book) => {
    const sorted = [...book.pages].sort((a, b) => a.page_order - b.page_order);
    set({
      book: { ...book, pages: sorted },
      activePageId: sorted[0]?.id ?? null,
      selectedPhotoId: null,
      mode: 'edit',
      saveStatus: 'saved',
      lastSavedAt: book.updated_at,
      saveError: null,
      past: [],
      future: [],
    });
  },

  setActivePage: (pageId) => set({ activePageId: pageId, selectedPhotoId: null }),
  setSelectedPhoto: (photoId) => set({ selectedPhotoId: photoId }),
  setMode: (mode) => set({ mode }),

  updateBookMeta: (patch) => {
    const state = get();
    if (!state.book) return;
    set(pushHistory(state, { ...state.book, ...patch }));
  },

  setTheme: (themeId) => {
    const state = get();
    if (!state.book) return;
    const theme = getTheme(themeId);
    const updatedPages = state.book.pages.map((p) => ({
      ...p,
      layout_settings: {
        ...p.layout_settings,
        photoFrame: p.page_type === 'back_cover' ? 'none' : theme.defaultFrame,
        photoFilter: p.page_type === 'back_cover' ? 'none' : theme.defaultFilter,
      },
    }));
    set(
      pushHistory(state, {
        ...state.book,
        theme: themeId,
        design_settings: {
          ...state.book.design_settings,
          coverStyle: theme.defaultCoverStyle,
        },
        pages: updatedPages,
      })
    );
  },

  updateDesignSettings: (patch) => {
    const state = get();
    if (!state.book) return;
    set(
      pushHistory(state, {
        ...state.book,
        design_settings: { ...state.book.design_settings, ...patch },
      })
    );
  },

  addPage: (pageType, afterPageId) => {
    const state = get();
    if (!state.book) return '';
    const pages = [...state.book.pages];
    let insertIdx = pages.length;

    if (afterPageId) {
      const idx = pages.findIndex((p) => p.id === afterPageId);
      if (idx !== -1) insertIdx = idx + 1;
    } else {
      // Insert before back_cover if present
      const backIdx = pages.findIndex((p) => p.page_type === 'back_cover');
      if (backIdx !== -1 && pageType !== 'back_cover') insertIdx = backIdx;
    }

    const newPage = createBlankPage(state.book.id, insertIdx, pageType, state.book.theme);
    pages.splice(insertIdx, 0, newPage);

    set({
      ...pushHistory(state, { ...state.book, pages: reindex(pages) }),
      activePageId: newPage.id,
      selectedPhotoId: null,
    });
    return newPage.id;
  },

  duplicatePage: (pageId) => {
    const state = get();
    if (!state.book) return;
    const idx = state.book.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const original = state.book.pages[idx];
    const copy: FlipbookPage = {
      ...original,
      id: `page_${crypto.randomUUID().slice(0, 8)}`,
      content: {
        ...original.content,
        photos: original.content.photos.map((ph) => ({ ...ph, id: `ph_${crypto.randomUUID().slice(0, 8)}` })),
        stickers: original.content.stickers.map((st) => ({ ...st, id: `st_${crypto.randomUUID().slice(0, 8)}` })),
      },
      layout_settings: { ...original.layout_settings },
    };
    const pages = [...state.book.pages];
    pages.splice(idx + 1, 0, copy);
    set({
      ...pushHistory(state, { ...state.book, pages: reindex(pages) }),
      activePageId: copy.id,
    });
  },

  deletePage: (pageId) => {
    const state = get();
    if (!state.book || state.book.pages.length <= 2) return;
    const idx = state.book.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const pages = reindex(state.book.pages.filter((p) => p.id !== pageId));
    const nextActive = state.activePageId === pageId ? pages[Math.max(0, idx - 1)]?.id ?? pages[0].id : state.activePageId;
    set({
      ...pushHistory(state, { ...state.book, pages }),
      activePageId: nextActive,
      selectedPhotoId: null,
    });
  },

  reorderPages: (fromIndex, toIndex) => {
    const state = get();
    if (!state.book || fromIndex === toIndex) return;
    const pages = [...state.book.pages];
    const [moved] = pages.splice(fromIndex, 1);
    if (!moved) return;
    pages.splice(toIndex, 0, moved);
    set(pushHistory(state, { ...state.book, pages: reindex(pages) }));
  },

  changePageType: (pageId, pageType) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId ? { ...p, page_type: pageType } : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  updatePageContent: (pageId, patch) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId ? { ...p, content: { ...p.content, ...patch } } : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  updatePageLayout: (pageId, patch) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId ? { ...p, layout_settings: { ...p.layout_settings, ...patch } } : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  updatePageBackground: (pageId, background) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId ? { ...p, background: background || undefined } : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  addPhotosToPage: (pageId, photos) => {
    const state = get();
    if (!state.book || photos.length === 0) return;
    const pages = state.book.pages.map((p) => {
      if (p.id !== pageId) return p;
      const merged = [...p.content.photos, ...photos];
      const nextType: PageType =
        p.page_type === 'cover' || p.page_type === 'back_cover'
          ? p.page_type
          : merged.length > 1 && (p.page_type === 'single_photo' || p.page_type === 'text')
          ? 'multi_photo'
          : p.page_type === 'text'
          ? 'photo_text'
          : p.page_type;
      return {
        ...p,
        page_type: nextType,
        content: { ...p.content, photos: merged },
      };
    });
    set({
      ...pushHistory(state, { ...state.book, pages }),
      selectedPhotoId: photos[0].id,
    });
  },

  updatePhoto: (pageId, photoId, patch) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) => {
      if (p.id !== pageId) return p;
      return {
        ...p,
        content: {
          ...p.content,
          photos: p.content.photos.map((ph) => (ph.id === photoId ? { ...ph, ...patch } : ph)),
        },
      };
    });
    set(pushHistory(state, { ...state.book, pages }));
  },

  removePhoto: (pageId, photoId) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) => {
      if (p.id !== pageId) return p;
      return {
        ...p,
        content: {
          ...p.content,
          photos: p.content.photos.filter((ph) => ph.id !== photoId),
        },
      };
    });
    set({
      ...pushHistory(state, { ...state.book, pages }),
      selectedPhotoId: state.selectedPhotoId === photoId ? null : state.selectedPhotoId,
    });
  },

  reorderPhotos: (pageId, fromIndex, toIndex) => {
    const state = get();
    if (!state.book || fromIndex === toIndex) return;
    const pages = state.book.pages.map((p) => {
      if (p.id !== pageId) return p;
      const arr = [...p.content.photos];
      const [moved] = arr.splice(fromIndex, 1);
      if (!moved) return p;
      arr.splice(toIndex, 0, moved);
      return { ...p, content: { ...p.content, photos: arr } };
    });
    set(pushHistory(state, { ...state.book, pages }));
  },

  addSticker: (pageId, stickerId) => {
    const state = get();
    if (!state.book) return;
    const sticker: PageSticker = {
      id: `st_${crypto.randomUUID().slice(0, 8)}`,
      stickerId,
      x: 78 + (Math.random() * 8 - 4),
      y: 18 + (Math.random() * 14 - 7),
      scale: 0.95,
      rotation: Math.round(Math.random() * 18 - 9),
      opacity: 0.94,
    };
    const pages = state.book.pages.map((p) =>
      p.id === pageId
        ? { ...p, content: { ...p.content, stickers: [...p.content.stickers, sticker] } }
        : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  updateSticker: (pageId, instanceId, patch) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId
        ? {
            ...p,
            content: {
              ...p.content,
              stickers: p.content.stickers.map((s) => (s.id === instanceId ? { ...s, ...patch } : s)),
            },
          }
        : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  removeSticker: (pageId, instanceId) => {
    const state = get();
    if (!state.book) return;
    const pages = state.book.pages.map((p) =>
      p.id === pageId
        ? {
            ...p,
            content: {
              ...p.content,
              stickers: p.content.stickers.filter((s) => s.id !== instanceId),
            },
          }
        : p
    );
    set(pushHistory(state, { ...state.book, pages }));
  },

  undo: () => {
    const state = get();
    if (!state.book || state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    const past = state.past.slice(0, -1);
    set({
      book: previous,
      past,
      future: [state.book, ...state.future.slice(0, MAX_HISTORY - 1)],
      saveStatus: 'dirty',
    });
  },

  redo: () => {
    const state = get();
    if (!state.book || state.future.length === 0) return;
    const next = state.future[0];
    const future = state.future.slice(1);
    set({
      book: next,
      past: [...state.past.slice(-(MAX_HISTORY - 1)), state.book],
      future,
      saveStatus: 'dirty',
    });
  },

  persist: async (options) => {
    const state = get();
    if (!state.book) return null;
    set({ saveStatus: 'saving', saveError: null });
    try {
      const saved = await saveFlipbook(state.book, options);
      set({
        book: saved,
        saveStatus: 'saved',
        lastSavedAt: saved.updated_at,
        saveError: null,
      });
      return saved;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save flipbook';
      set({ saveStatus: 'error', saveError: msg });
      return null;
    }
  },
}));

export function getVisibilityLabel(v: Visibility): string {
  if (v === 'public') return 'Public';
  if (v === 'unlisted') return 'Unlisted Link';
  return 'Private';
}
