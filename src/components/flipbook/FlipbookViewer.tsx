import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { PageFlip } from 'page-flip';
import { Flipbook } from '../../types/flipbook';
import { getTheme } from '../../data/themes';
import { FlipbookPage } from './FlipbookPage';
import { cn, playPageTurnSound } from '../../lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  BookOpen,
} from 'lucide-react';

interface FlipbookViewerProps {
  book: Flipbook;
  initialPage?: number;
  activePageIndex?: number;
  onPageChange?: (pageIndex: number) => void;
  showControls?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Realistic 3D page-turning flipbook powered by StPageFlip (`page-flip`).
 *
 * Architecture note:
 * StPageFlip mutates and reparents the DOM nodes passed to `loadFromHTML`.
 * To prevent React 19 (and StrictMode) reconciliation crashes or blank previews,
 * React renders the pages into a hidden off-screen staging container, and we clone
 * those nodes into a separate empty DOM host owned exclusively by StPageFlip.
 */
export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({
  book,
  initialPage = 0,
  activePageIndex,
  onPageChange,
  showControls = true,
  compact = false,
  className,
}) => {
  const theme = useMemo(() => getTheme(book.theme), [book.theme]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stagingRef = useRef<HTMLDivElement | null>(null);
  const flipHostRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const isProgrammaticRef = useRef(false);
  const soundEnabledRef = useRef(book.design_settings.pageTurnSound ?? true);
  const onPageChangeRef = useRef(onPageChange);
  const currentPageRef = useRef(initialPage);

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(book.pages.length);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(book.design_settings.pageTurnSound ?? true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  // Structural signature so StPageFlip rebuilds cleanly whenever content/theme/layout changes
  const pageSignature = useMemo(() => {
    return `${book.id}:${book.theme}:${book.design_settings.aspectRatio}:${book.design_settings.showPageNumbers ? '1' : '0'}:${book.pages.length}:${book.pages
      .map(
        (p) =>
          `${p.id}:${p.page_type}:${p.background ?? ''}:${p.content.title ?? ''}:${p.content.subtitle ?? ''}:${
            p.content.body?.slice(0, 40) ?? ''
          }:${p.content.quote?.slice(0, 40) ?? ''}:${p.content.date ?? ''}:${p.content.location ?? ''}:${
            p.content.author ?? ''
          }:${p.content.photos
            .map(
              (ph) =>
                `${ph.id}:${ph.url.slice(-16)}:${ph.filter ?? ''}:${ph.frame ?? ''}:${ph.caption ?? ''}:${ph.positionX ?? 50}:${ph.positionY ?? 50}:${ph.zoom ?? 1}:${ph.rotation ?? 0}`
            )
            .join(',')}:${p.content.stickers
            .map((s) => `${s.id}:${s.stickerId}:${s.x}:${s.y}:${s.scale}:${s.rotation}`)
            .join(',')}:${p.layout_settings.align}:${p.layout_settings.font}:${p.layout_settings.photoFrame}:${p.layout_settings.photoFilter}:${
            p.layout_settings.fullBleed ? '1' : '0'
          }:${p.layout_settings.textPosition ?? ''}:${p.layout_settings.multiLayout ?? ''}`
      )
      .join('|')}`;
  }, [book]);

  const dimensions = useMemo(() => {
    if (compact) {
      return { width: 300, height: 400, minWidth: 220, maxWidth: 340, minHeight: 295, maxHeight: 455 };
    }
    switch (book.design_settings.aspectRatio) {
      case 'square':
        return { width: 420, height: 420, minWidth: 240, maxWidth: 500, minHeight: 240, maxHeight: 500 };
      case 'landscape':
        return { width: 460, height: 345, minWidth: 260, maxWidth: 560, minHeight: 200, maxHeight: 420 };
      case 'portrait':
      default:
        return { width: 400, height: 530, minWidth: 240, maxWidth: 480, minHeight: 320, maxHeight: 640 };
    }
  }, [compact, book.design_settings.aspectRatio]);

  useEffect(() => {
    const host = flipHostRef.current;
    const staging = stagingRef.current;
    if (!host || !staging || book.pages.length === 0) return;

    let cancelled = false;
    let rafId = 0;

    const cleanup = () => {
      if (pageFlipRef.current) {
        try {
          pageFlipRef.current.destroy();
        } catch {
          // ignore
        }
        pageFlipRef.current = null;
      }
      if (host) {
        host.innerHTML = '';
      }
    };

    const mountFlipbook = () => {
      if (cancelled || !host || !staging) return;

      cleanup();

      // Create an isolated container inside host for this PageFlip instance
      const bookMount = document.createElement('div');
      bookMount.className = 'flipora-stf-book mx-auto';
      bookMount.style.width = '100%';
      host.appendChild(bookMount);

      // Clone React-rendered pages so StPageFlip owns its own DOM tree safely
      const sourcePages = staging.querySelectorAll<HTMLElement>('.flip-staging-page');
      if (sourcePages.length === 0) return;

      const clonedPages: HTMLElement[] = [];
      sourcePages.forEach((node) => {
        const clone = node.cloneNode(true) as HTMLElement;
        clone.classList.remove('flip-staging-page');
        clone.classList.add('flip-page-item');
        bookMount.appendChild(clone);
        clonedPages.push(clone);
      });

      const startPage = Math.min(Math.max(0, currentPageRef.current), Math.max(0, clonedPages.length - 1));

      try {
        const pf = new PageFlip(bookMount, {
          width: dimensions.width,
          height: dimensions.height,
          size: 'stretch',
          minWidth: dimensions.minWidth,
          maxWidth: dimensions.maxWidth,
          minHeight: dimensions.minHeight,
          maxHeight: dimensions.maxHeight,
          drawShadow: true,
          maxShadowOpacity: theme.id === 'luxury' ? 0.65 : 0.42,
          showCover: true,
          mobileScrollSupport: false,
          flippingTime: 780,
          usePortrait: true,
          autoSize: true,
          clickEventForward: true,
          useMouseEvents: true,
          swipeDistance: 24,
          showPageCorners: true,
          startPage,
          startZIndex: 10,
        });

        pf.loadFromHTML(clonedPages);

        pf.on('flip', (evt: { data: number }) => {
          setCurrentPage(evt.data);
          if (!isProgrammaticRef.current && soundEnabledRef.current) {
            playPageTurnSound();
          }
          isProgrammaticRef.current = false;
          onPageChangeRef.current?.(evt.data);
        });

        setTotalPages(pf.getPageCount());
        pageFlipRef.current = pf;
      } catch (err) {
        console.error('Flipora PageFlip init error:', err);
      }
    };

    // Wait one animation frame so parent flex dimensions have settled
    rafId = window.requestAnimationFrame(mountFlipbook);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      cleanup();
    };
  }, [pageSignature, dimensions, theme.id, book.pages.length]);

  // Keep synced when editor externally selects a page
  useEffect(() => {
    if (activePageIndex === undefined || !pageFlipRef.current) return;
    const current = pageFlipRef.current.getCurrentPageIndex();
    if (current !== activePageIndex && activePageIndex >= 0 && activePageIndex < book.pages.length) {
      isProgrammaticRef.current = true;
      pageFlipRef.current.turnToPage(activePageIndex);
      setCurrentPage(activePageIndex);
    }
  }, [activePageIndex, book.pages.length]);

  const flipPrev = useCallback(() => {
    if (!pageFlipRef.current) return;
    if (soundEnabledRef.current) playPageTurnSound();
    pageFlipRef.current.flipPrev('bottom');
  }, []);

  const flipNext = useCallback(() => {
    if (!pageFlipRef.current) return;
    if (soundEnabledRef.current) playPageTurnSound();
    pageFlipRef.current.flipNext('bottom');
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        flipNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flipPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flipNext, flipPrev]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => undefined);
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => undefined);
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const progress = totalPages > 1 ? Math.round((currentPage / (totalPages - 1)) * 100) : 100;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex w-full flex-col items-center justify-center',
        isFullscreen ? 'h-screen w-screen p-6' : compact ? 'py-2' : 'h-full min-h-[460px] p-2 sm:p-4',
        className
      )}
    >
      {/* Hidden React staging tree (cloned cleanly for StPageFlip) */}
      <div
        ref={stagingRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[99999px] top-0 h-0 w-0 overflow-hidden opacity-0"
      >
        {book.pages.map((page, idx) => {
          const isHard = page.page_type === 'cover' || page.page_type === 'back_cover';
          const isLeft = idx > 0 && idx % 2 === 1;
          return (
            <div
              key={page.id}
              className="flip-staging-page"
              data-density={isHard ? 'hard' : 'soft'}
            >
              <FlipbookPage
                page={page}
                allPages={book.pages}
                theme={theme}
                pageNumber={idx + 1}
                isLeft={isLeft}
                isHard={isHard}
                showPageNumbers={book.design_settings.showPageNumbers}
                bookTitle={book.title}
                bookAuthor={book.owner_name}
              />
            </div>
          );
        })}
      </div>

      {/* Book Stage */}
      <div
        className={cn(
          'relative flex w-full items-center justify-center',
          compact ? 'min-h-[360px] max-w-[700px]' : 'min-h-[420px] flex-1 max-w-[1040px]'
        )}
      >
        {showControls && !compact && (
          <>
            <button
              type="button"
              onClick={flipPrev}
              disabled={currentPage <= 0}
              aria-label="Previous page"
              className="hidden sm:flex absolute left-0 lg:-left-2 z-30 h-11 w-11 items-center justify-center rounded-full bg-white/85 text-[#221F1B] shadow-[0_8px_24px_rgba(0,0,0,0.16)] backdrop-blur-md transition hover:scale-105 hover:bg-white disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={flipNext}
              disabled={currentPage >= totalPages - 1}
              aria-label="Next page"
              className="hidden sm:flex absolute right-0 lg:-right-2 z-30 h-11 w-11 items-center justify-center rounded-full bg-white/85 text-[#221F1B] shadow-[0_8px_24px_rgba(0,0,0,0.16)] backdrop-blur-md transition hover:scale-105 hover:bg-white disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Isolated StPageFlip DOM host */}
        <div
          ref={flipHostRef}
          className="flex w-full items-center justify-center drop-shadow-[0_24px_54px_rgba(0,0,0,0.34)]"
        />
      </div>

      {/* Bottom Reading Controls Bar */}
      {showControls && (
        <div className="no-print z-30 mt-4 flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-white/15 bg-[#1E1B18]/78 px-3.5 py-2 text-[#F5EFE6] shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-md">
          <button
            type="button"
            onClick={flipPrev}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/12 disabled:opacity-35"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2.5 px-1 text-[11px] font-medium tracking-wide">
            <BookOpen className="h-3.5 w-3.5 opacity-70" />
            <span className="tabular-nums">
              {currentPage + 1} <span className="opacity-45">/ {totalPages}</span>
            </span>
            <div className="hidden h-1 w-20 overflow-hidden rounded-full bg-white/15 sm:block">
              <div
                className="h-full rounded-full bg-[#D8B48A] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={flipNext}
            disabled={currentPage >= totalPages - 1}
            className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/12 disabled:opacity-35"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {!compact && (
            <>
              <div className="mx-0.5 h-4 w-[1px] bg-white/15" />
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/12"
                title={soundEnabled ? 'Mute page sound' : 'Enable page sound'}
                aria-label="Toggle sound"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/12"
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen reading'}
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
