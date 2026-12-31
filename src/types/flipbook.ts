export type ThemeId =
  | 'vintage'
  | 'minimal'
  | 'scrapbook'
  | 'travel'
  | 'romantic'
  | 'luxury'
  | 'magazine';

export type PageType =
  | 'cover'
  | 'toc'
  | 'single_photo'
  | 'photo_text'
  | 'multi_photo'
  | 'collage'
  | 'text'
  | 'back_cover';

export type PhotoFrame =
  | 'none'
  | 'classic'
  | 'polaroid'
  | 'rounded'
  | 'shadow'
  | 'film'
  | 'stamp';

export type PhotoFilter =
  | 'none'
  | 'warm'
  | 'vintage'
  | 'bw'
  | 'fade'
  | 'crisp';

export type TextAlign = 'left' | 'center' | 'right';

export type FontChoice = 'theme' | 'serif' | 'display' | 'sans' | 'hand' | 'mono';

export type Visibility = 'private' | 'unlisted' | 'public';

export interface PagePhoto {
  id: string;
  url: string;
  caption?: string;
  alt?: string;
  positionX?: number; // 0..100
  positionY?: number; // 0..100
  zoom?: number; // 1..2
  rotation?: number; // -8..8 deg
  frame?: PhotoFrame;
  filter?: PhotoFilter;
  width?: number;
  height?: number;
}

export interface PageSticker {
  id: string;
  stickerId: string;
  x: number; // % 0..100
  y: number; // % 0..100
  scale: number; // 0.5..2
  rotation: number; // -45..45
  opacity?: number;
}

export interface PageContent {
  title?: string;
  subtitle?: string;
  body?: string;
  quote?: string;
  date?: string;
  location?: string;
  author?: string;
  edition?: string;
  tag?: string;
  photos: PagePhoto[];
  stickers: PageSticker[];
}

export interface PageLayoutSettings {
  align: TextAlign;
  font: FontChoice;
  photoFrame: PhotoFrame;
  photoFilter: PhotoFilter;
  showPageNumber: boolean;
  fullBleed?: boolean;
  accentColor?: string;
  imageRatio?: 'portrait' | 'landscape' | 'square' | 'auto';
  textPosition?: 'bottom' | 'top' | 'overlay';
  multiLayout?: 'grid2' | 'stack2' | 'grid3' | 'grid4' | 'asymmetric';
}

export interface FlipbookPage {
  id: string;
  flipbook_id: string;
  page_order: number;
  page_type: PageType;
  content: PageContent;
  background?: string; // hex/css background override
  layout_settings: PageLayoutSettings;
}

export interface DesignSettings {
  fontOverride?: FontChoice;
  showPageNumbers: boolean;
  showTableOfContents: boolean;
  coverStyle: 'classic' | 'editorial' | 'minimal' | 'framed';
  aspectRatio: 'portrait' | 'square' | 'landscape';
  pageTurnSound: boolean;
  backgroundMusicUrl?: string;
  backgroundMusicTitle?: string;
  backgroundMusicAutoplay?: boolean;
  accentColor?: string;
}

export interface Flipbook {
  id: string;
  owner_id: string;
  owner_name?: string;
  title: string;
  description: string;
  cover_image?: string;
  theme: ThemeId;
  design_settings: DesignSettings;
  visibility: Visibility;
  password?: string;
  has_password?: boolean;
  share_slug: string;
  published: boolean;
  views_count?: number;
  likes_count?: number;
  created_at: string;
  updated_at: string;
  pages: FlipbookPage[];
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  isLocal?: boolean;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  category: 'Classic' | 'Modern' | 'Creative' | 'Editorial';
  swatches: string[];
  backdropBg: string;
  backdropText: string;
  pageBg: string;
  pageBgAlt: string;
  coverBg: string;
  coverText: string;
  coverAccent: string;
  pageTextureClass: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  borderColor: string;
  headingFont: string;
  bodyFont: string;
  handFont: string;
  defaultFrame: PhotoFrame;
  defaultFilter: PhotoFilter;
  defaultCoverStyle: DesignSettings['coverStyle'];
  cornerStyle: 'ornate' | 'none' | 'tape' | 'stamp' | 'floral' | 'gold' | 'editorial';
  pageNumberStyle: 'serif' | 'minimal' | 'hand' | 'stamp' | 'roman' | 'editorial';
  recommendedStickers: string[];
  sampleCoverImage: string;
}

export interface StickerDefinition {
  id: string;
  label: string;
  category: 'Love' | 'Travel' | 'Vintage' | 'Scrapbook' | 'Minimal' | 'Celebration';
  color: string;
  accent?: string;
}
