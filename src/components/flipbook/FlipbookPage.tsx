import React from 'react';
import { FlipbookPage as FlipbookPageData, PagePhoto, PhotoFilter, PhotoFrame, ThemeDefinition } from '../../types/flipbook';
import { resolveFontFamily } from '../../data/themes';
import { cn, toRoman } from '../../lib/utils';
import { StickerArt } from './StickerArt';
import { MapPin, Calendar, Image as ImageIcon } from 'lucide-react';

interface FlipbookPageProps {
  page: FlipbookPageData;
  allPages?: FlipbookPageData[];
  theme: ThemeDefinition;
  pageNumber: number; // 1-indexed
  isLeft?: boolean;
  isHard?: boolean;
  showPageNumbers?: boolean;
  bookTitle?: string;
  bookAuthor?: string;
  className?: string;
  onStickerClick?: (stickerInstanceId: string) => void;
  onPhotoClick?: (photoId: string) => void;
  selectedPhotoId?: string | null;
  interactive?: boolean;
}

function getFilterClass(filter?: PhotoFilter): string {
  return `photo-filter-${filter || 'none'}`;
}

function renderCornerDecor(theme: ThemeDefinition) {
  if (theme.cornerStyle === 'ornate' || theme.cornerStyle === 'gold') {
    const color = theme.cornerStyle === 'gold' ? theme.accentColor : theme.borderColor;
    return (
      <>
        <div
          className="pointer-events-none absolute top-3 left-3 h-7 w-7 border-t border-l"
          style={{ borderColor: color }}
        />
        <div
          className="pointer-events-none absolute top-3 right-3 h-7 w-7 border-t border-r"
          style={{ borderColor: color }}
        />
        <div
          className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 border-b border-l"
          style={{ borderColor: color }}
        />
        <div
          className="pointer-events-none absolute bottom-3 right-3 h-7 w-7 border-b border-r"
          style={{ borderColor: color }}
        />
      </>
    );
  }

  if (theme.cornerStyle === 'tape') {
    return (
      <>
        <div className="washi-tape pointer-events-none absolute -top-2 left-6 h-5 w-14 -rotate-6 opacity-80" />
        <div className="washi-tape washi-tape-sage pointer-events-none absolute -top-2 right-7 h-5 w-14 rotate-6 opacity-75" />
      </>
    );
  }

  if (theme.cornerStyle === 'floral') {
    return (
      <>
        <svg className="pointer-events-none absolute top-2.5 left-2.5 h-10 w-10 opacity-45" viewBox="0 0 40 40" fill="none">
          <path d="M4 36C4 18 18 4 36 4" stroke={theme.accentColor} strokeWidth="1" />
          <circle cx="14" cy="14" r="3" fill={theme.accentColor} opacity="0.45" />
          <circle cx="22" cy="8" r="2" fill={theme.accentColor} opacity="0.35" />
          <circle cx="8" cy="22" r="2" fill={theme.accentColor} opacity="0.35" />
        </svg>
        <svg className="pointer-events-none absolute right-2.5 bottom-2.5 h-10 w-10 rotate-180 opacity-45" viewBox="0 0 40 40" fill="none">
          <path d="M4 36C4 18 18 4 36 4" stroke={theme.accentColor} strokeWidth="1" />
          <circle cx="14" cy="14" r="3" fill={theme.accentColor} opacity="0.45" />
          <circle cx="22" cy="8" r="2" fill={theme.accentColor} opacity="0.35" />
          <circle cx="8" cy="22" r="2" fill={theme.accentColor} opacity="0.35" />
        </svg>
      </>
    );
  }

  if (theme.cornerStyle === 'stamp') {
    return (
      <div
        className="pointer-events-none absolute inset-2.5 border border-dashed opacity-45"
        style={{ borderColor: theme.borderColor }}
      />
    );
  }

  return null;
}

function PhotoFrameBox({
  photo,
  frame,
  defaultFilter,
  theme,
  aspectClass = 'aspect-[4/3]',
  fillParent = false,
  selected = false,
  onClick,
  showCaption = true,
  rotationOverride,
}: {
  photo: PagePhoto;
  frame: PhotoFrame;
  defaultFilter: PhotoFilter;
  theme: ThemeDefinition;
  aspectClass?: string;
  fillParent?: boolean;
  selected?: boolean;
  onClick?: () => void;
  showCaption?: boolean;
  rotationOverride?: number;
}) {
  const effectiveFrame = photo.frame ?? frame;
  const effectiveFilter = photo.filter ?? defaultFilter;
  const rot = rotationOverride ?? photo.rotation ?? (effectiveFrame === 'polaroid' ? -1.5 : 0);
  const posX = photo.positionX ?? 50;
  const posY = photo.positionY ?? 50;
  const zoom = photo.zoom ?? 1;

  const wrapperClass = cn(
    'relative overflow-hidden transition-transform',
    fillParent && 'h-full w-full',
    effectiveFrame === 'polaroid' && 'bg-[#FFFEFB] p-2 pb-7 shadow-[0_8px_22px_rgba(34,25,18,0.16)] rounded-[2px]',
    effectiveFrame === 'classic' && 'bg-[#FFFDF8] p-2 border shadow-[0_4px_14px_rgba(40,28,16,0.12)]',
    effectiveFrame === 'rounded' && 'rounded-2xl shadow-[0_6px_18px_rgba(74,46,53,0.12)]',
    effectiveFrame === 'shadow' && 'shadow-[0_14px_34px_rgba(0,0,0,0.42)]',
    effectiveFrame === 'film' && 'bg-[#171614] p-2.5 border-y-[6px] border-dashed border-[#3B3732] rounded-[2px]',
    effectiveFrame === 'stamp' && 'bg-[#FAF6EE] p-1.5 border-[2px] border-dashed shadow-[0_4px_12px_rgba(37,53,61,0.14)]',
    selected && 'ring-2 ring-[#B97A56] ring-offset-2'
  );

  return (
    <div
      onClick={onClick}
      className={wrapperClass}
      style={{
        borderColor: effectiveFrame === 'classic' || effectiveFrame === 'stamp' ? theme.borderColor : undefined,
        transform: rot ? `rotate(${rot}deg)` : undefined,
      }}
    >
      {effectiveFrame === 'polaroid' && (
        <div className="washi-tape pointer-events-none absolute -top-1.5 left-1/2 z-10 h-3.5 w-12 -translate-x-1/2 -rotate-2 opacity-80" />
      )}
      <div
        className={cn(
          'relative w-full overflow-hidden bg-black/5',
          fillParent ? 'h-full' : aspectClass,
          effectiveFrame === 'rounded' && 'rounded-xl'
        )}
      >
        <img
          src={photo.url}
          alt={photo.alt || photo.caption || 'Flipbook photo'}
          loading="lazy"
          draggable={false}
          className={cn('h-full w-full object-cover transition-transform duration-300', getFilterClass(effectiveFilter))}
          style={{
            objectPosition: `${posX}% ${posY}%`,
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
          }}
        />
      </div>
      {showCaption && photo.caption && (
        <p
          className={cn(
            'truncate px-1 pt-1.5 text-center leading-tight',
            effectiveFrame === 'polaroid' ? 'text-[11px] font-medium' : 'text-[10px]'
          )}
          style={{
            color:
              effectiveFrame === 'film'
                ? '#D6D1C7'
                : effectiveFrame === 'polaroid'
                ? '#4A3D33'
                : theme.mutedTextColor,
            fontFamily: effectiveFrame === 'polaroid' ? theme.handFont : theme.bodyFont,
          }}
        >
          {photo.caption}
        </p>
      )}
    </div>
  );
}

function EmptyPhotoPlaceholder({ theme, label = 'Drop or upload a photo' }: { theme: ThemeDefinition; label?: string }) {
  return (
    <div
      className="flex h-full min-h-[140px] w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center"
      style={{
        borderColor: theme.borderColor,
        color: theme.mutedTextColor,
        background: 'rgba(125, 110, 95, 0.04)',
      }}
    >
      <ImageIcon className="mb-2 h-6 w-6 opacity-50" strokeWidth={1.5} />
      <span className="text-[11px] tracking-wide opacity-75">{label}</span>
    </div>
  );
}

export const FlipbookPage = React.memo<FlipbookPageProps>(
  ({
    page,
    allPages = [],
    theme,
    pageNumber,
    isLeft = false,
    showPageNumbers = true,
    bookTitle,
    bookAuthor,
    className,
    onStickerClick,
    onPhotoClick,
    selectedPhotoId,
    interactive = false,
  }) => {
    const layout = page.layout_settings;
    const content = page.content;
    const headingFont = resolveFontFamily(layout.font, theme, 'heading');
    const bodyFont = resolveFontFamily(layout.font, theme, 'body');
    const alignClass =
      layout.align === 'left' ? 'text-left items-start' : layout.align === 'right' ? 'text-right items-end' : 'text-center items-center';

    const pageBg =
      page.page_type === 'cover' || page.page_type === 'back_cover'
        ? page.background || theme.coverBg
        : page.background || (pageNumber % 2 === 0 ? theme.pageBg : theme.pageBgAlt);

    const textColor =
      page.page_type === 'cover' || page.page_type === 'back_cover' ? theme.coverText : theme.textColor;

    const accent = layout.accentColor || theme.accentColor;
    const pageNumText =
      theme.pageNumberStyle === 'roman'
        ? toRoman(pageNumber)
        : theme.pageNumberStyle === 'editorial'
        ? String(pageNumber).padStart(2, '0')
        : String(pageNumber);

    const renderStickers = () =>
      (content.stickers || []).map((st) => (
        <div
          key={st.id}
          onClick={
            interactive && onStickerClick
              ? (e) => {
                  e.stopPropagation();
                  onStickerClick(st.id);
                }
              : undefined
          }
          className={cn(
            'absolute z-20 select-none',
            interactive ? 'cursor-pointer hover:brightness-105' : 'pointer-events-none'
          )}
          style={{
            left: `${st.x}%`,
            top: `${st.y}%`,
            opacity: st.opacity ?? 0.94,
            transform: `translate(-50%, -50%) scale(${st.scale}) rotate(${st.rotation}deg)`,
          }}
        >
          <StickerArt stickerId={st.stickerId} size={58} />
        </div>
      ));

    // ---------- COVER ----------
    if (page.page_type === 'cover') {
      const coverPhoto = content.photos[0];
      const isMagazine = theme.id === 'magazine';
      const isMinimal = theme.id === 'minimal';

      return (
        <div
          className={cn('relative flex h-full w-full flex-col overflow-hidden', className)}
          style={{ background: pageBg, color: textColor }}
        >
          {coverPhoto && isMagazine ? (
            <>
              <img
                src={coverPhoto.url}
                alt={content.title}
                className={cn('absolute inset-0 h-full w-full object-cover', getFilterClass(coverPhoto.filter ?? layout.photoFilter))}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/75" />
              <div className="relative z-10 flex h-full flex-col justify-between p-7 text-white">
                <div className="flex items-center justify-between border-b border-white/30 pb-2 text-[10px] tracking-[0.26em] uppercase">
                  <span>{content.edition || 'ISSUE 01'}</span>
                  <span>{content.date || '2026'}</span>
                </div>
                <div className="my-auto text-center">
                  <h1
                    className="text-4xl font-semibold tracking-[0.06em] uppercase drop-shadow-sm sm:text-[42px]"
                    style={{ fontFamily: headingFont }}
                  >
                    {content.title || bookTitle || 'FLIPORA'}
                  </h1>
                </div>
                <div className="text-center">
                  <p className="text-xs tracking-[0.14em] uppercase opacity-90">{content.subtitle}</p>
                  {content.author && <p className="mt-2 text-[10px] tracking-[0.22em] uppercase opacity-75">BY {content.author}</p>}
                </div>
              </div>
            </>
          ) : (
            <div className={cn('relative flex h-full flex-col justify-between p-7 sm:p-9', theme.pageTextureClass)}>
              {theme.id === 'vintage' || theme.id === 'luxury' || theme.id === 'romantic' ? (
                <div
                  className="pointer-events-none absolute inset-4 border"
                  style={{ borderColor: `${theme.coverAccent}66` }}
                />
              ) : null}
              {theme.id === 'luxury' && (
                <div
                  className="pointer-events-none absolute inset-5 border opacity-40"
                  style={{ borderColor: theme.coverAccent }}
                />
              )}

              {/* Spine edge highlight on cover */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-3"
                style={{
                  background: 'linear-gradient(to right, rgba(0,0,0,0.28), rgba(255,255,255,0.08), transparent)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between text-[9px] tracking-[0.26em] uppercase opacity-75">
                <span>{content.edition || 'EDITION I'}</span>
                <span style={{ color: theme.coverAccent }}>{content.date || '2026'}</span>
              </div>

              <div className="relative z-10 my-auto flex flex-col items-center text-center">
                {coverPhoto ? (
                  <div
                    className={cn(
                      'mb-5 w-[64%] overflow-hidden shadow-[0_14px_30px_rgba(0,0,0,0.3)]',
                      isMinimal ? 'rounded-none' : theme.id === 'romantic' ? 'rounded-t-full rounded-b-lg' : 'rounded-sm border p-1.5 bg-white/10'
                    )}
                    style={{ borderColor: `${theme.coverAccent}77` }}
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden">
                      <img
                        src={coverPhoto.url}
                        alt={content.title}
                        className={cn('h-full w-full object-cover', getFilterClass(coverPhoto.filter ?? layout.photoFilter))}
                        style={{ objectPosition: `${coverPhoto.positionX ?? 50}% ${coverPhoto.positionY ?? 50}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    className="mb-5 h-[1px] w-16 opacity-60"
                    style={{ background: theme.coverAccent }}
                  />
                )}

                <h1
                  className={cn(
                    'max-w-[92%] leading-[1.1] tracking-tight',
                    theme.id === 'scrapbook' ? 'text-4xl font-bold' : 'text-[28px] font-semibold sm:text-[32px]'
                  )}
                  style={{ fontFamily: headingFont }}
                >
                  {content.title || bookTitle || 'Untitled Book'}
                </h1>

                {content.subtitle && (
                  <p
                    className="mt-2.5 max-w-[80%] text-[12px] leading-relaxed opacity-80"
                    style={{ fontFamily: bodyFont }}
                  >
                    {content.subtitle}
                  </p>
                )}
              </div>

              <div className="relative z-10 text-center">
                <div className="mx-auto mb-2.5 h-[1px] w-10 opacity-45" style={{ background: theme.coverAccent }} />
                <p className="text-[10px] tracking-[0.22em] uppercase opacity-80">
                  {content.author || bookAuthor || 'Flipora Edition'}
                </p>
              </div>
            </div>
          )}
          {renderStickers()}
        </div>
      );
    }

    // ---------- BACK COVER ----------
    if (page.page_type === 'back_cover') {
      return (
        <div
          className={cn('relative flex h-full w-full flex-col items-center justify-center p-8 text-center', theme.pageTextureClass, className)}
          style={{ background: pageBg, color: textColor }}
        >
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-3"
            style={{
              background: 'linear-gradient(to left, rgba(0,0,0,0.28), rgba(255,255,255,0.06), transparent)',
            }}
          />
          <div className="h-[1px] w-10 opacity-50" style={{ background: theme.coverAccent }} />
          <h2 className="mt-5 text-3xl font-medium italic" style={{ fontFamily: headingFont }}>
            {content.title || 'Fin.'}
          </h2>
          {content.body && (
            <p className="mt-3 max-w-[70%] text-xs leading-relaxed opacity-70" style={{ fontFamily: bodyFont }}>
              {content.body}
            </p>
          )}
          <div className="absolute bottom-8 text-center">
            <p className="text-[9px] tracking-[0.28em] uppercase opacity-55">
              {content.subtitle || 'Created with Flipora'}
            </p>
          </div>
          {renderStickers()}
        </div>
      );
    }

    // ---------- TABLE OF CONTENTS ----------
    const innerBase = (children: React.ReactNode, customPadding = 'p-7 sm:p-8') => (
      <div
        className={cn(
          'relative flex h-full w-full flex-col overflow-hidden',
          theme.pageTextureClass,
          isLeft ? 'flipbook-page-left' : 'flipbook-page-right',
          className
        )}
        style={{ background: pageBg, color: textColor }}
      >
        {renderCornerDecor(theme)}
        <div className={cn('relative z-10 flex h-full w-full flex-col', customPadding)}>{children}</div>
        {showPageNumbers && layout.showPageNumber && (
          <div
            className={cn(
              'pointer-events-none absolute bottom-3.5 z-20 text-[10px] tracking-[0.16em] opacity-65',
              isLeft ? 'left-6' : 'right-6'
            )}
            style={{
              color: theme.mutedTextColor,
              fontFamily: theme.pageNumberStyle === 'stamp' ? '"JetBrains Mono", monospace' : bodyFont,
            }}
          >
            {pageNumText}
          </div>
        )}
        {renderStickers()}
      </div>
    );

    if (page.page_type === 'toc') {
      const chapters = allPages
        .map((p, idx) => ({ page: p, num: idx + 1 }))
        .filter(({ page: p }) => p.page_type !== 'cover' && p.page_type !== 'toc' && p.page_type !== 'back_cover');

      return innerBase(
        <div className="flex h-full flex-col justify-center">
          <p className="text-[9px] tracking-[0.26em] uppercase opacity-65" style={{ color: accent }}>
            {content.subtitle || 'Index'}
          </p>
          <h2 className="mt-1.5 text-3xl font-medium" style={{ fontFamily: headingFont }}>
            {content.title || 'Contents'}
          </h2>
          <div className="my-4 h-[1px] w-12" style={{ background: accent, opacity: 0.6 }} />
          <div className="space-y-3">
            {chapters.length === 0 ? (
              <p className="text-xs italic opacity-60">Add pages to populate your table of contents.</p>
            ) : (
              chapters.map(({ page: ch, num }) => (
                <div
                  key={ch.id}
                  className="flex items-baseline justify-between gap-2 border-b pb-1.5"
                  style={{ borderColor: theme.borderColor }}
                >
                  <span className="truncate text-[13px]" style={{ fontFamily: bodyFont }}>
                    {ch.content.title || `Page ${num}`}
                  </span>
                  <span
                    className="shrink-0 text-[11px] opacity-65"
                    style={{ fontFamily: '"JetBrains Mono", monospace', color: accent }}
                  >
                    {String(num).padStart(2, '0')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>,
        'p-8 sm:p-10'
      );
    }

    // ---------- SINGLE PHOTO ----------
    if (page.page_type === 'single_photo') {
      const photo = content.photos[0];
      if (layout.fullBleed && photo) {
        return (
          <div
            className={cn(
              'relative h-full w-full overflow-hidden',
              isLeft ? 'flipbook-page-left' : 'flipbook-page-right',
              className
            )}
          >
            <img
              src={photo.url}
              alt={photo.caption || content.title}
              className={cn('h-full w-full object-cover', getFilterClass(photo.filter ?? layout.photoFilter))}
              style={{
                objectPosition: `${photo.positionX ?? 50}% ${photo.positionY ?? 50}%`,
                transform: (photo.zoom ?? 1) !== 1 ? `scale(${photo.zoom})` : undefined,
              }}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-6 text-white">
              {content.title && (
                <h3 className="text-xl font-medium" style={{ fontFamily: headingFont }}>
                  {content.title}
                </h3>
              )}
              {(content.location || content.date) && (
                <p className="mt-1 flex items-center gap-2 text-[10px] tracking-[0.14em] uppercase opacity-85">
                  {content.location && <span>{content.location}</span>}
                  {content.location && content.date && <span>·</span>}
                  {content.date && <span>{content.date}</span>}
                </p>
              )}
            </div>
            {renderStickers()}
          </div>
        );
      }

      return innerBase(
        <div className={cn('flex h-full flex-col justify-between gap-3', alignClass)}>
          <div className={cn('flex w-full flex-col', alignClass)}>
            {content.date && (
              <span
                className="mb-1 flex items-center gap-1 text-[9px] tracking-[0.22em] uppercase"
                style={{ color: accent, fontFamily: '"JetBrains Mono", monospace' }}
              >
                <Calendar className="h-2.5 w-2.5" /> {content.date}
              </span>
            )}
            {content.title && (
              <h3 className="text-xl leading-tight font-medium sm:text-2xl" style={{ fontFamily: headingFont }}>
                {content.title}
              </h3>
            )}
          </div>

          <div className="flex min-h-0 flex-1 w-full items-center justify-center py-1">
            {photo ? (
              <div className="h-full max-h-[340px] w-full">
                <PhotoFrameBox
                  photo={photo}
                  frame={layout.photoFrame}
                  defaultFilter={layout.photoFilter}
                  theme={theme}
                  fillParent
                  selected={selectedPhotoId === photo.id}
                  onClick={interactive && onPhotoClick ? () => onPhotoClick(photo.id) : undefined}
                />
              </div>
            ) : (
              <EmptyPhotoPlaceholder theme={theme} />
            )}
          </div>

          <div className={cn('flex w-full flex-col pb-2', alignClass)}>
            {content.location && (
              <span className="flex items-center gap-1 text-[10px] tracking-[0.12em] opacity-75" style={{ color: theme.mutedTextColor }}>
                <MapPin className="h-2.5 w-2.5" style={{ color: accent }} /> {content.location}
              </span>
            )}
            {content.body && (
              <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed opacity-85" style={{ fontFamily: bodyFont }}>
                {content.body}
              </p>
            )}
          </div>
        </div>
      );
    }

    // ---------- PHOTO + TEXT ----------
    if (page.page_type === 'photo_text') {
      const photo = content.photos[0];
      const textTop = layout.textPosition === 'top';
      const photoBlock = (
        <div className="min-h-0 w-full flex-[1.2]">
          {photo ? (
            <PhotoFrameBox
              photo={photo}
              frame={layout.photoFrame}
              defaultFilter={layout.photoFilter}
              theme={theme}
              aspectClass="aspect-[4/3]"
              selected={selectedPhotoId === photo.id}
              onClick={interactive && onPhotoClick ? () => onPhotoClick(photo.id) : undefined}
            />
          ) : (
            <EmptyPhotoPlaceholder theme={theme} />
          )}
        </div>
      );

      const textBlock = (
        <div className={cn('flex w-full flex-col', alignClass)}>
          {(content.date || content.location) && (
            <div
              className="mb-1.5 flex flex-wrap items-center gap-2 text-[9px] tracking-[0.18em] uppercase"
              style={{ color: accent, fontFamily: '"JetBrains Mono", monospace' }}
            >
              {content.date && <span>{content.date}</span>}
              {content.date && content.location && <span className="opacity-40">•</span>}
              {content.location && <span>{content.location}</span>}
            </div>
          )}
          {content.title && (
            <h3 className="text-[22px] leading-[1.15] font-medium" style={{ fontFamily: headingFont }}>
              {content.title}
            </h3>
          )}
          {content.body && (
            <p
              className="mt-2.5 text-[12px] leading-[1.68] opacity-85"
              style={{ fontFamily: bodyFont, color: theme.textColor }}
            >
              {content.body}
            </p>
          )}
        </div>
      );

      return innerBase(
        <div className="flex h-full flex-col justify-between gap-4 pb-3">
          {textTop ? (
            <>
              {textBlock}
              {photoBlock}
            </>
          ) : (
            <>
              {photoBlock}
              {textBlock}
            </>
          )}
        </div>
      );
    }

    // ---------- MULTI PHOTO / COLLAGE ----------
    if (page.page_type === 'multi_photo' || page.page_type === 'collage') {
      const photos = content.photos.slice(0, 4);
      const isCollage = page.page_type === 'collage';
      const gridClass =
        layout.multiLayout === 'stack2' || photos.length === 2
          ? 'grid-cols-1 gap-3.5'
          : photos.length === 1
          ? 'grid-cols-1'
          : 'grid-cols-2 gap-3';

      return innerBase(
        <div className="flex h-full flex-col gap-3 pb-3">
          <div className={cn('flex flex-col', alignClass)}>
            {content.title && (
              <h3 className="text-xl font-medium" style={{ fontFamily: headingFont }}>
                {content.title}
              </h3>
            )}
            {content.subtitle && (
              <p className="mt-0.5 text-[11px] opacity-70" style={{ fontFamily: bodyFont }}>
                {content.subtitle}
              </p>
            )}
          </div>

          {photos.length === 0 ? (
            <div className="flex-1">
              <EmptyPhotoPlaceholder theme={theme} label="Upload 2–4 photos for this layout" />
            </div>
          ) : (
            <div className={cn('grid min-h-0 flex-1 content-center', gridClass)}>
              {photos.map((ph, idx) => (
                <PhotoFrameBox
                  key={ph.id}
                  photo={ph}
                  frame={isCollage ? 'polaroid' : layout.photoFrame}
                  defaultFilter={layout.photoFilter}
                  theme={theme}
                  aspectClass={photos.length === 2 && layout.multiLayout === 'stack2' ? 'aspect-[16/9]' : 'aspect-square'}
                  selected={selectedPhotoId === ph.id}
                  onClick={interactive && onPhotoClick ? () => onPhotoClick(ph.id) : undefined}
                  rotationOverride={
                    isCollage ? (idx % 2 === 0 ? -2.2 : 2.1) : ph.rotation
                  }
                />
              ))}
            </div>
          )}

          {content.body && (
            <p
              className={cn('text-[11px] italic opacity-75', alignClass)}
              style={{ fontFamily: bodyFont }}
            >
              {content.body}
            </p>
          )}
        </div>
      );
    }

    // ---------- TEXT / QUOTE ----------
    return innerBase(
      <div className={cn('flex h-full flex-col justify-center gap-4 px-2', alignClass)}>
        {content.title && (
          <p className="text-[10px] tracking-[0.26em] uppercase" style={{ color: accent }}>
            {content.title}
          </p>
        )}
        <div className="h-[1px] w-10" style={{ background: accent, opacity: 0.5 }} />
        {content.quote && (
          <blockquote
            className="text-[22px] leading-[1.38] italic sm:text-[24px]"
            style={{ fontFamily: headingFont }}
          >
            {content.quote}
          </blockquote>
        )}
        {content.body && (
          <p
            className="max-w-[92%] text-[12.5px] leading-[1.8] opacity-80"
            style={{ fontFamily: bodyFont }}
          >
            {content.body}
          </p>
        )}
        {content.author && (
          <p
            className="mt-2 text-[11px] tracking-[0.16em] uppercase opacity-70"
            style={{ color: accent, fontFamily: '"JetBrains Mono", monospace' }}
          >
            {content.author}
          </p>
        )}
      </div>,
      'p-8 sm:p-10'
    );
  }
);

FlipbookPage.displayName = 'FlipbookPage';
