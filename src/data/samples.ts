import { Flipbook, FlipbookPage, PageType, ThemeId } from '../types/flipbook';
import { getTheme } from './themes';

const SAMPLE_PHOTOS = {
  amalfi1: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1000&q=82',
  amalfi2: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=82',
  coffee: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=82',
  beach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=82',
  roadtrip: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1000&q=82',
  kyoto: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=82',
  wedding: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=82',
  minimalRoom: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=82',
  fashion: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=82',
  flowers: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1000&q=82',
  mountains: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=82',
  polaroidGirl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1000&q=82',
  lake: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=82',
  architecture: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=82',
};

export function createBlankPage(
  flipbookId: string,
  pageOrder: number,
  pageType: PageType,
  themeId: ThemeId
): FlipbookPage {
  const theme = getTheme(themeId);
  const id = `page_${crypto.randomUUID().slice(0, 8)}`;

  const baseLayout = {
    align: 'center' as const,
    font: 'theme' as const,
    photoFrame: theme.defaultFrame,
    photoFilter: theme.defaultFilter,
    showPageNumber: pageType !== 'cover' && pageType !== 'back_cover',
    multiLayout: 'grid2' as const,
    textPosition: 'bottom' as const,
  };

  const defaults: Record<PageType, Partial<FlipbookPage['content']>> = {
    cover: {
      title: 'Untitled Story',
      subtitle: 'A collection of quiet, unforgettable moments',
      author: 'Your Name',
      date: new Date().getFullYear().toString(),
      edition: 'VOL. 01',
      photos: [],
      stickers: [],
    },
    toc: {
      title: 'Contents',
      subtitle: 'Chapters & Memories',
      photos: [],
      stickers: [],
    },
    single_photo: {
      title: 'A Moment Held Still',
      location: 'Somewhere special',
      date: 'Autumn 2026',
      body: '',
      photos: [],
      stickers: [],
    },
    photo_text: {
      title: 'Morning Light',
      subtitle: 'Notes from the road',
      date: 'October 14',
      location: 'Old Town',
      body: 'Write the story behind this photograph. Recall the scent of the air, the sound of laughter, or the small detail you never want to forget.',
      photos: [],
      stickers: [],
    },
    multi_photo: {
      title: 'Collected Frames',
      subtitle: 'Two scenes from the same afternoon',
      photos: [],
      stickers: [],
    },
    collage: {
      title: 'Scrapbook Notes',
      subtitle: 'Postcards & fragments',
      body: 'Little things that made the day unforgettable.',
      photos: [],
      stickers: [],
    },
    text: {
      title: 'Reflection',
      quote: '“We keep this love in a photograph, we made these memories for ourselves.”',
      body: 'A dedicated page for letters, poems, travel notes, or a quiet chapter introduction.',
      author: '— Journal Entry',
      photos: [],
      stickers: [],
    },
    back_cover: {
      title: 'Fin.',
      subtitle: 'Created with Flipora',
      body: 'Every memory deserves a place to turn the page back to.',
      photos: [],
      stickers: [],
    },
  };

  return {
    id,
    flipbook_id: flipbookId,
    page_order: pageOrder,
    page_type: pageType,
    content: {
      photos: [],
      stickers: [],
      ...defaults[pageType],
    },
    layout_settings: baseLayout,
  };
}

export function createSampleFlipbook(themeId: ThemeId = 'vintage'): Flipbook {
  const theme = getTheme(themeId);
  const now = new Date().toISOString();
  const id = `demo_${themeId}`;

  const copyByTheme: Record<
    ThemeId,
    { title: string; subtitle: string; author: string; p1: string; p2: string; loc: string; quote: string; imgs: string[] }
  > = {
    vintage: {
      title: 'Autumn in Tuscany',
      subtitle: 'Heirloom notes & slow mornings',
      author: 'Clara Bennett',
      p1: 'Espresso at Dawn',
      p2: 'Golden Hour Over the Hills',
      loc: 'Val d’Orcia, Italy',
      quote: 'Some afternoons smell of cedarwood, warm stone, and stories worth retelling.',
      imgs: [SAMPLE_PHOTOS.coffee, SAMPLE_PHOTOS.amalfi2, SAMPLE_PHOTOS.roadtrip, SAMPLE_PHOTOS.flowers],
    },
    minimal: {
      title: 'Quiet Interiors',
      subtitle: 'Light, plaster & stillness',
      author: 'Studio Nord',
      p1: 'Form & Shadow',
      p2: 'Negative Space',
      loc: 'Copenhagen',
      quote: 'Simplicity is never the absence of warmth; it is room for light to breathe.',
      imgs: [SAMPLE_PHOTOS.minimalRoom, SAMPLE_PHOTOS.architecture, SAMPLE_PHOTOS.coffee, SAMPLE_PHOTOS.lake],
    },
    scrapbook: {
      title: 'Our Summer Tape',
      subtitle: 'Polaroids, detours & laughs',
      author: 'Maya & Leo',
      p1: 'Windows Down',
      p2: 'Beach Hair Forever',
      loc: 'Big Sur Coast',
      quote: 'Best days never follow the itinerary — just a camera roll full of blurs.',
      imgs: [SAMPLE_PHOTOS.polaroidGirl, SAMPLE_PHOTOS.beach, SAMPLE_PHOTOS.roadtrip, SAMPLE_PHOTOS.flowers],
    },
    travel: {
      title: 'Kyoto to Coast',
      subtitle: 'Field notes from 14 days away',
      author: 'Arjun Mehta',
      p1: 'Lanterns After Rain',
      p2: 'Alpine Crossing',
      loc: 'Kyoto · 35.0116° N',
      quote: 'To travel gently is to collect small greetings, train tickets, and new horizons.',
      imgs: [SAMPLE_PHOTOS.kyoto, SAMPLE_PHOTOS.mountains, SAMPLE_PHOTOS.amalfi1, SAMPLE_PHOTOS.lake],
    },
    romantic: {
      title: 'Always, With You',
      subtitle: 'Our engagement & first autumn',
      author: 'Elena & James',
      p1: 'The Softest Yes',
      p2: 'Flowers on Sunday',
      loc: 'Lake Como',
      quote: 'In a world full of noise, you have always been my quietest harbor.',
      imgs: [SAMPLE_PHOTOS.wedding, SAMPLE_PHOTOS.flowers, SAMPLE_PHOTOS.amalfi2, SAMPLE_PHOTOS.beach],
    },
    luxury: {
      title: 'Nocturne No. 04',
      subtitle: 'A monochrome monograph',
      author: 'Atelier Vance',
      p1: 'Coastal Dusk',
      p2: 'Architectural Poise',
      loc: 'Amalfi Coast',
      quote: 'Elegance is restraint illuminated at the exact right moment.',
      imgs: [SAMPLE_PHOTOS.beach, SAMPLE_PHOTOS.architecture, SAMPLE_PHOTOS.fashion, SAMPLE_PHOTOS.mountains],
    },
    magazine: {
      title: 'KINSHIP',
      subtitle: 'Issue 07 · The Art of Slowing Down',
      author: 'Editorial Desk',
      p1: 'The New Heritage',
      p2: 'After the Season',
      loc: 'Milan · Paris',
      quote: 'Every great story feels like stepping into someone else’s afternoon.',
      imgs: [SAMPLE_PHOTOS.fashion, SAMPLE_PHOTOS.amalfi1, SAMPLE_PHOTOS.minimalRoom, SAMPLE_PHOTOS.kyoto],
    },
  };

  const c = copyByTheme[themeId];

  const pages: FlipbookPage[] = [
    {
      id: `${id}_cover`,
      flipbook_id: id,
      page_order: 0,
      page_type: 'cover',
      content: {
        title: c.title,
        subtitle: c.subtitle,
        author: c.author,
        date: '2026',
        edition: themeId === 'magazine' ? 'ISSUE 07' : 'EDITION I',
        photos: [{ id: `${id}_cp`, url: c.imgs[0], alt: c.title, filter: theme.defaultFilter }],
        stickers: [],
      },
      layout_settings: {
        align: 'center',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: false,
      },
    },
    {
      id: `${id}_toc`,
      flipbook_id: id,
      page_order: 1,
      page_type: 'toc',
      content: {
        title: 'Contents',
        subtitle: c.subtitle,
        photos: [],
        stickers: themeId === 'vintage' ? [{ id: 's1', stickerId: 'wax-seal', x: 82, y: 82, scale: 0.9, rotation: -8 }] : [],
      },
      layout_settings: {
        align: 'left',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: true,
      },
    },
    {
      id: `${id}_p2`,
      flipbook_id: id,
      page_order: 2,
      page_type: 'photo_text',
      content: {
        title: c.p1,
        date: 'October 12',
        location: c.loc,
        body: 'The light arrived softly across the table, lingering just long enough to turn an ordinary morning into a keepsake worth binding.',
        photos: [
          {
            id: `${id}_ph1`,
            url: c.imgs[1],
            caption: c.loc,
            frame: theme.defaultFrame,
            filter: theme.defaultFilter,
          },
        ],
        stickers:
          themeId === 'travel'
            ? [{ id: 's2', stickerId: 'passport-stamp', x: 84, y: 14, scale: 0.95, rotation: 12 }]
            : themeId === 'scrapbook'
            ? [{ id: 's3', stickerId: 'star-doodle', x: 86, y: 14, scale: 0.85, rotation: 10 }]
            : [],
      },
      layout_settings: {
        align: themeId === 'minimal' ? 'left' : 'center',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: true,
        textPosition: 'bottom',
      },
    },
    {
      id: `${id}_p3`,
      flipbook_id: id,
      page_order: 3,
      page_type: 'single_photo',
      content: {
        title: c.p2,
        location: c.loc,
        date: 'Golden Hour',
        photos: [
          {
            id: `${id}_ph2`,
            url: c.imgs[2],
            caption: 'Captured just before dusk.',
            frame: theme.defaultFrame,
            filter: theme.defaultFilter,
          },
        ],
        stickers:
          themeId === 'romantic'
            ? [{ id: 's4', stickerId: 'heart-outline', x: 85, y: 84, scale: 0.85, rotation: 8 }]
            : [],
      },
      layout_settings: {
        align: 'center',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: true,
        fullBleed: themeId === 'magazine',
      },
    },
    {
      id: `${id}_p4`,
      flipbook_id: id,
      page_order: 4,
      page_type: 'multi_photo',
      content: {
        title: 'Collected Frames',
        subtitle: 'Fragments of the afternoon',
        photos: [
          { id: `${id}_ph3`, url: c.imgs[3], caption: 'Field notes', filter: theme.defaultFilter },
          { id: `${id}_ph4`, url: c.imgs[0], caption: 'Stillness', filter: theme.defaultFilter },
        ],
        stickers: [],
      },
      layout_settings: {
        align: 'center',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: true,
        multiLayout: 'stack2',
      },
    },
    {
      id: `${id}_p5`,
      flipbook_id: id,
      page_order: 5,
      page_type: 'text',
      content: {
        title: 'A Quiet Note',
        quote: `“${c.quote}”`,
        body: 'Years from now, we will flip back to these pages and remember not just where we stood, but how deeply present we felt.',
        author: c.author,
        photos: [],
        stickers:
          themeId === 'vintage'
            ? [{ id: 's5', stickerId: 'botanical-sprig', x: 50, y: 82, scale: 0.9, rotation: 0 }]
            : themeId === 'luxury'
            ? [{ id: 's6', stickerId: 'sparkle-gold', x: 50, y: 20, scale: 0.8, rotation: 0 }]
            : [],
      },
      layout_settings: {
        align: 'center',
        font: 'theme',
        photoFrame: theme.defaultFrame,
        photoFilter: theme.defaultFilter,
        showPageNumber: true,
      },
    },
    {
      id: `${id}_back`,
      flipbook_id: id,
      page_order: 6,
      page_type: 'back_cover',
      content: {
        title: 'Fin.',
        subtitle: 'Bound with Flipora',
        body: `${c.title} · ${c.author}`,
        photos: [],
        stickers: [],
      },
      layout_settings: {
        align: 'center',
        font: 'theme',
        photoFrame: 'none',
        photoFilter: 'none',
        showPageNumber: false,
      },
    },
  ];

  return {
    id,
    owner_id: 'demo',
    owner_name: c.author,
    title: c.title,
    description: c.subtitle,
    cover_image: c.imgs[0],
    theme: themeId,
    design_settings: {
      showPageNumbers: true,
      showTableOfContents: true,
      coverStyle: theme.defaultCoverStyle,
      aspectRatio: 'portrait',
      pageTurnSound: true,
    },
    visibility: 'public',
    share_slug: `demo-${themeId}`,
    published: true,
    views_count: 128 + themeId.length * 14,
    likes_count: 34 + themeId.length * 5,
    created_at: now,
    updated_at: now,
    pages,
  };
}
