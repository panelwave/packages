/**
 * @panelwave/types — Full TypeScript interfaces for the PanelWave 1.7 manifest format.
 *
 * Generated from: https://panelwave.org/schema/1.0/panelwave.schema.json (schema version 1.13.0)
 * JSON Schema Draft: 2020-12
 * License: MIT
 */

// ---------------------------------------------------------------------------
// Branded primitives (string aliases for documentation / readability)
// ---------------------------------------------------------------------------

/** Alphanumeric ID: `^[a-zA-Z0-9][a-zA-Z0-9._:-]*$`, 1-200 chars */
export type Identifier = string;

/** BCP-47-like locale code, e.g. `en-US`, `de-DE` */
export type LocaleCode = string;

/** Absolute URI (`format: "uri"`) */
export type Uri = string;

/** CSS hex color, e.g. `#FF0000` or `#F00` */
export type ColorHex = string;

/** CSS hex color with optional alpha: `#rgb`, `#rrggbb` or `#rrggbbaa` (schema 1.10+) */
export type ColorHexAlpha = string;

/** ISO 8601 date-time string */
export type Timestamp = string;

/** Non-empty string (minLength 1) */
export type NonEmptyString = string;

/** Integer >= 0 */
export type PositiveInt = number;

/** Number in [0, 1] */
export type NormalizedNumber = number;

/** Tuple `[x, y]` where both are NormalizedNumber */
export type NormalizedPoint = [NormalizedNumber, NormalizedNumber];

// ---------------------------------------------------------------------------
// Common reusable types
// ---------------------------------------------------------------------------

/** Localized string keyed by BCP-47 locale codes */
export type LocalizedString = Record<LocaleCode, string>;

/** Axis-aligned rectangle in normalized coordinates */
export interface NormalizedRect {
  x: NormalizedNumber;
  y: NormalizedNumber;
  w: NormalizedNumber;
  h: NormalizedNumber;
}

/** Generic JSON value (recursive) */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

/** JSON Logic expression (see jsonlogic.com) */
export type JsonLogic =
  | boolean
  | number
  | string
  | null
  | JsonLogic[]
  | { [operator: string]: JsonLogic };

/** Output format preset identifiers */
export type OutputFormat =
  | 'flex-landscape'
  | 'mobile-portrait'
  | 'bigscreen-landscape'
  | 'a4-portrait'
  | 'a4-landscape'
  | 'us-portrait'
  | 'us-landscape'
  | 'video-16-9'
  | 'square'
  | 'desktop-landscape'
  | 'tablet-portrait';

// ---------------------------------------------------------------------------
// Transition
// ---------------------------------------------------------------------------

export type TransitionType = 'none' | 'cut' | 'fade' | 'slide' | 'zoom' | 'push' | 'cover';
export type TransitionDir = 'left' | 'right' | 'up' | 'down';
export type Easing = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface Transition {
  type?: TransitionType;
  dir?: TransitionDir;
  /** Duration in milliseconds (0-60000) */
  durationMs?: number;
  easing?: Easing;
}

// ---------------------------------------------------------------------------
// PanelWave header
// ---------------------------------------------------------------------------

export interface PanelwaveHeader {
  /** Semver string, e.g. `"1.0.0"` */
  version: string;
  /** Absolute URI to schema, e.g. `"https://panelwave.org/schema/1.0/panelwave.schema.json"` */
  schema: Uri;
  /** Optional generator identifier */
  generator?: string;
}

// ---------------------------------------------------------------------------
// Meta / Characters
// ---------------------------------------------------------------------------

export interface Creator {
  role: string;
  name: string;
  url?: Uri;
  /** Craft role code (writer, artist, penciler, inker, colorist, letterer, cover_artist, …); `role` stays the display text. Since 1.15. */
  role_code?: string;
}

// ---------------------------------------------------------------------------
// Distribution metadata (format 1.15)
// ---------------------------------------------------------------------------

export type WorkFormat = 'comic' | 'manga' | 'manhwa' | 'manhua' | 'webtoon' | 'graphic_novel' | 'comic_strip' | 'bande_dessinee' | 'fumetti' | 'other';
export type PublicationType = 'serialized' | 'one_shot' | 'anthology' | 'web_original' | 'print_original';
export type ReleaseKind = 'issue' | 'chapter' | 'episode' | 'volume' | 'graphic_novel' | 'collected_edition' | 'one_shot' | 'special' | 'anthology' | 'other';
export type RatingCode = 'E' | 'T' | 'M' | 'A';
export type AiLevel = 'none' | 'assisted' | 'generated_edited' | 'generated';
export type AiArea = 'script' | 'lineArt' | 'colouring' | 'lettering' | 'cover' | 'translation' | 'voices' | 'music' | 'animation' | 'sound';
export type WorkFeature = 'branching' | 'variables' | 'hotspots' | 'audio' | 'voice' | 'video' | 'animation' | 'widgets';
export type LicenseCode = 'all_rights_reserved' | 'cc_by' | 'cc_by_sa' | 'cc_by_nd' | 'cc_by_nc' | 'cc_by_nc_sa' | 'cc_by_nc_nd' | 'cc0' | 'public_domain' | 'custom';

export interface GenreRef {
  /** Genre code of the PanelWave vocabulary (roadbeat comic genre codes). */
  code: string;
  primary?: boolean;
}

export interface WorkRating {
  code: RatingCode;
  min_age?: number;
  regional?: { region: string; system: string; rating: string }[];
  /** Warning codes of the PanelWave vocabulary. */
  warnings?: string[];
}

export interface SeriesInfo {
  id: string;
  title: LocalizedString;
  number?: number;
  display?: string;
  volume?: string;
  url?: Uri;
}

export interface WorkIdentifier {
  system: 'isbn13' | 'isbn10' | 'issn' | 'asin' | 'doi' | 'gtin' | 'other';
  value: string;
  edition?: string;
}

/** Per craft area: who made the first version. `declared: false` = not answered yet. */
export interface AiDisclosure {
  declared: boolean;
  areas?: Partial<Record<AiArea, AiLevel>>;
  tools?: string;
  /** Optional public line readers see. */
  statement?: LocalizedString;
  declared_at?: Timestamp;
}

/** Computed when a release is frozen; never typed by the author. */
export interface WorkFacts {
  chapter_count?: number;
  panel_count?: number;
  page_count?: number;
  reading_minutes?: number;
  features?: WorkFeature[];
  content_hash?: string;
}

/** The author's distribution terms. */
export interface DistributionTerms {
  listing?: 'listed_channels' | 'open';
  embedding?: 'anywhere' | 'listed_channels';
  purchase?: { checkout?: string; min_price?: number; max_channel_fee_bps?: number };
  preview?: 'as_paywall';
  attribution?: string;
  contact?: string;
}

/** Top-level `distribution` (since 1.15): where the work lives and how channels may present it. */
export interface Distribution {
  canonical?: Uri;
  listing?: { id: string; channel: string };
  terms?: DistributionTerms;
  checkout?: { provider?: string; url?: Uri };
  unlock?: { url?: Uri };
  editions?: { locale: LocaleCode; url: Uri }[];
  integrity?: { algorithm?: 'sha256'; manifest?: string; signature?: string; keyId?: string };
  /** Channel- and gateway-specific data (x-*) */
  [key: `x-${string}`]: unknown;
}

export interface ContentWarning {
  id: Identifier;
  label: LocalizedString;
  defaultBlur?: boolean;
}

export type BalloonType =
  | 'normal'
  | 'rectangle'
  | 'narrator'
  | 'cutTop'
  | 'cutTopRight'
  | 'cutTopLeft'
  | 'thought'
  | 'shout'
  | 'whisper'
  | 'connector';

export type TailCurve = 'straight' | 'left' | 'right';

export interface TailConfig {
  enabled?: boolean;
  /** Degrees 0-359 (compass: 0=top, 90=right, 180=bottom, 270=left) */
  position?: number;
  /** Length in pixels (0-2000; 0-500 before schema 1.11) */
  length?: number;
  curve?: TailCurve;
  /** 0 = straight, 1 = max curve */
  curveAmount?: number;
}

export interface HideBorderConfig {
  enabled?: boolean;
  /** Center angle in degrees 0-359 */
  angle?: number;
  /** Arc width in degrees 10-180 */
  arc?: number;
}

/**
 * What a balloon does when the active language's text needs more room than
 * its authored size: `grow` (default) lets the renderer enlarge the body until
 * the text fits, `fixed` keeps the authored size and lets the text spill.
 * Since 1.8.0.
 */
export type BalloonTextFit = 'grow' | 'fixed';

/**
 * How a balloon's outline is inked, independent of its type: every style
 * works with every type; a `whisper` breaks the line of any style into
 * dashes. `brush`: a line of varying width, like a broad nib. `rough`: a
 * hand-drawn, slightly uneven line (the fill follows it). `dotted`: dots of
 * the line width. `none`: no line. Since 1.17.0.
 */
export type BalloonStrokeStyle = 'solid' | 'dashed' | 'dotted' | 'brush' | 'rough' | 'none';

export interface BalloonConfig {
  balloonType?: BalloonType;
  /** 0 = rectangle, 1 = ellipse */
  cornerRadius?: number;
  /** Authored width in reference px — the floor; with textFit 'grow' the body grows for longer text */
  maxWidth?: number;
  /** Authored height in reference px — the floor; with textFit 'grow' the body grows for longer text */
  maxHeight?: number;
  /** grow (default) | fixed. Since 1.8.0. */
  textFit?: BalloonTextFit;
  fontFamily?: string;
  fontSize?: number;
  /** Line width in px; 0 draws no line. */
  strokeWidth?: number;
  strokeColor?: ColorHex;
  fillColor?: ColorHex;
  /** Lettering colour (CSS hex, default #000000). Since 1.7.0. */
  textColor?: ColorHex;
  /** How the outline is inked (default solid). Since 1.17.0. */
  strokeStyle?: BalloonStrokeStyle;
  /** Soft edge in px, 0–40: the fill fades into the artwork across this band (default 0). Since 1.17.0. */
  fillFade?: number;
  /** Fill opacity 0–1; line and lettering stay opaque (default 1). Since 1.17.0. */
  fillOpacity?: number;
  tail?: TailConfig;
  hideBorder?: HideBorderConfig;
}

export interface BalloonConfigOverride {
  balloonType?: BalloonType;
  cornerRadius?: number;
  maxWidth?: number;
  maxHeight?: number;
  /** grow (default) | fixed. Since 1.8.0. */
  textFit?: BalloonTextFit;
  fontFamily?: string;
  fontSize?: number;
  strokeWidth?: number;
  strokeColor?: ColorHex;
  fillColor?: ColorHex;
  /** Lettering colour (CSS hex). Since 1.7.0. */
  textColor?: ColorHex;
  /** Since 1.17.0. */
  strokeStyle?: BalloonStrokeStyle;
  /** Soft edge in px, 0–40. Since 1.17.0. */
  fillFade?: number;
  /** Fill opacity 0–1. Since 1.17.0. */
  fillOpacity?: number;
  tail?: Partial<TailConfig>;
  hideBorder?: Partial<HideBorderConfig>;
}

export interface CharacterVoice {
  provider?: 'elevenlabs' | 'custom';
  voiceId?: string;
}

export interface Character {
  id: Identifier;
  name: LocalizedString;
  description?: LocalizedString;
  images?: Record<string, string>;
  voice?: CharacterVoice;
  balloonConfig?: BalloonConfigOverride;
}

/**
 * One entry of the work's source list (top-level `sources`, since 1.17.0): a book, article, website, film,
 * interview … that panel footnotes cite by id (`PanelFootnote.sourceId`), each citation with its own place in the
 * source (`PanelFootnote.locator`).
 */
export interface Source {
  /** Unique within the work's source list. */
  id: Identifier;
  /**
   * Short form, e.g. `Author 2024` (1–80 characters, not localized): the label authoring tools show and the citation
   * printed notes use (the full citation is printed once in the source list).
   */
  name?: string;
  /** The full citation per language, in the scroll-text Markdown subset. Translating it is optional. */
  citation: LocalizedString;
  /** Link to the source; `http` or `https` only. */
  url?: Uri;
  /** Extension properties (x-*). */
  [key: `x-${string}`]: unknown;
}

/**
 * A voice from a voice library that the work's audio uses, credited with its owner (`meta.voice_credits`, since
 * 1.19.0). Players list these with the sound credits; one entry per voice.
 */
export interface VoiceCredit {
  /** The voice's name in the library (1–200 characters). */
  name: string;
  /** Who shared the voice, as the library names them, e.g. a social handle (≤ 200 characters). */
  owner?: string;
  /** The owner's public page. */
  url?: Uri;
  /** The library the voice comes from, e.g. "ElevenLabs Voice Library" (≤ 100 characters). */
  library?: string;
  /** The languages whose audio uses the voice; absent means all. */
  locales?: LocaleCode[];
}

export interface Meta {
  id: Identifier;
  title: LocalizedString;
  description?: LocalizedString;
  creators?: Creator[];
  publisher?: string;
  series?: string;
  issue?: string;
  /** ISO 8601 date */
  release_date?: string;
  age_rating?: string;
  tags?: string[];
  locales: LocaleCode[];
  default_locale: LocaleCode;
  /** Asset catalog ID or URI */
  cover?: Identifier | Uri;
  characters?: Character[];
  /** Voices from a voice library that the work's audio uses, with their owners (1.19). */
  voice_credits?: VoiceCredit[];
  content_warnings?: ContentWarning[];
  copyright?: string;
  license?: string;
  // --- Distribution metadata (since 1.15, all optional) ---
  subtitle?: LocalizedString;
  /** Short synopsis; `description` stays the long text. */
  synopsis?: LocalizedString;
  format?: WorkFormat;
  publication_type?: PublicationType;
  release_kind?: ReleaseKind;
  /** At most 5, at most one primary. */
  genres?: GenreRef[];
  /** At most 7 per locale. */
  keywords?: Record<LocaleCode, string[]>;
  /** `age_rating` stays and should carry the same code. */
  rating?: WorkRating;
  /** `series` (string) stays. */
  series_info?: SeriesInfo;
  identifiers?: WorkIdentifier[];
  /** `publisher` (string) stays. */
  publisher_info?: { name?: string; imprint?: string; url?: Uri; country?: string };
  /** `license` (string) stays. */
  license_info?: { code: LicenseCode; url?: Uri };
  original_language?: LocaleCode;
  translation?: { is_translation?: boolean; translators?: string[] };
  ai_disclosure?: AiDisclosure;
  facts?: WorkFacts;
}

// ---------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------

export interface AssetBase {
  mediaBase?: Uri;
  imageBase?: Uri;
  audioBase?: Uri;
  videoBase?: Uri;
  sfxBase?: Uri;
  thumbsBase?: Uri;
  pluginsBase?: Uri;
  /** Base URL for `file` assets (schema 1.10+). */
  filesBase?: Uri;
  /** Base URL for `font` assets (schema 1.17+). */
  fontsBase?: Uri;
}

export interface AssetCommon {
  id: Identifier;
  locale?: LocaleCode;
  alt?: LocalizedString;
  caption?: LocalizedString;
  transcript?: LocalizedString;
  durationMs?: number;
  sha256?: string;
  tags?: string[];
  /** Since schema 1.5: ids of `Assets.folders` entries this asset is filed under (n:m). */
  folderIds?: Identifier[];
  /** Where the file comes from and under which licence (schema 1.18+). */
  attribution?: AssetAttribution;
}

/**
 * Origin and licence of an asset (schema 1.18+), typically a sound taken from
 * a library. When `required` is true (e.g. CC BY) a consumer that plays or
 * distributes the asset must make the credit reachable for its audience.
 */
export interface AssetAttribution {
  title?: string;
  author?: string;
  /** Address of the original. */
  source?: Uri;
  /** Licence identifier, SPDX where one exists: `CC0-1.0`, `CC-BY-4.0`, `CC-BY-3.0`. */
  license?: string;
  licenseUrl?: Uri;
  /** What was changed against the original, e.g. "converted and normalised". */
  changes?: string;
  /** true: the licence demands this credit. @default false */
  required?: boolean;
}

export interface ImageVariant {
  src: string;
  /** Optional since schema 1.2: derived from the src file extension when omitted. */
  mime?: string;
  w: number;
  h: number;
  density?: number;
  /**
   * Language version (schema 1.11+): the artwork for readers of this locale
   * (a sign or lettering drawn into the image). Variants without a locale
   * serve every language; consumers narrow to the reader's language
   * (exact → base language → no locale → meta.default_locale → all) before
   * choosing by width or density.
   */
  locale?: LocaleCode;
}

export interface AudioVariant {
  src: string;
  /** Optional since schema 1.2: derived from the src file extension when omitted. */
  mime?: string;
  bitrateKbps?: number;
  channels?: number;
  sampleRateHz?: number;
  loop?: boolean;
  locale?: LocaleCode;
}

/** Playback direction of a VideoVariant. `reverse` is a pre-rendered, time-reversed encode used for smooth ping-pong playback. */
export type VideoDirection = 'forward' | 'reverse';

export interface VideoVariant {
  src: string;
  /** Optional since schema 1.2: derived from the src file extension when omitted. */
  mime?: string;
  w: number;
  h: number;
  fps?: number;
  codec?: string;
  streaming?: boolean;
  locale?: LocaleCode;
  /** @default 'forward' */
  direction?: VideoDirection;
}

/** Poster/preview frame shown before playback starts (schema 1.1+), e.g. for click-to-play and reduced-motion presentations. */
export interface VideoPoster {
  src: string;
  mime?: string;
  w?: number;
  h?: number;
}

export interface SubtitleVariant {
  src: string;
  /** Optional since schema 1.2: derived from the src file extension when omitted. */
  mime?: 'text/vtt' | 'application/x-subrip';
  locale: LocaleCode;
}

export interface VectorVariant {
  src: string;
  /** Optional since schema 1.2: derived from the src file extension when omitted. */
  mime?: 'image/svg+xml' | 'application/pdf';
}

export interface JsonVariant {
  src: string;
  mime: 'application/json';
}

/** `description` (schema 1.19+): a spoken panel description (`AccessibilityHints.audioAssetId`). */
export type AudioRole = 'ambient' | 'music' | 'voiceover' | 'sfx' | 'ui' | 'description' | 'none';

export interface AssetCatalogItemImage extends AssetCommon {
  category: 'image';
  variants: ImageVariant[];
}

export interface AssetCatalogItemAudio extends AssetCommon {
  category: 'audio';
  role?: AudioRole;
  /** Since schema 1.10: 16–1024 normalised peak amplitudes (0..1), evenly spaced over `durationMs`; drawn by audio player widgets. */
  waveform?: number[];
  variants: AudioVariant[];
}

export interface AssetCatalogItemVideo extends AssetCommon {
  category: 'video';
  variants: VideoVariant[];
  poster?: VideoPoster;
}

export interface AssetCatalogItemSubtitle extends AssetCommon {
  category: 'subtitle';
  variants: SubtitleVariant[];
}

export interface AssetCatalogItemVector extends AssetCommon {
  category: 'vector';
  variants: VectorVariant[];
}

export interface AssetCatalogItemJson extends AssetCommon {
  category: 'json';
  variants: JsonVariant[];
}

export interface AssetCatalogItemPluginPayload extends AssetCommon {
  category: 'pluginPayload';
  variants: JsonVariant[];
}

/** A downloadable file variant (schema 1.10+). */
export interface FileVariant {
  src: string;
  /** Derived from the src / fileName extension when omitted. */
  mime?: string;
  sizeBytes?: number;
  /** Original file name including extension; the default download name. */
  fileName?: string;
  sha256?: string;
  locale?: LocaleCode;
}

/** A downloadable document or archive, referenced by DownloadLayer (schema 1.10+). */
export interface AssetCatalogItemFile extends AssetCommon {
  category: 'file';
  variants: FileVariant[];
}

/** A web-font file of a `font` catalog item (schema 1.17+). */
export interface FontVariant {
  /** Relative values resolve against `assets.base.fontsBase`, then `mediaBase`, then the manifest URL. */
  src: string;
  /** Default `woff2`. */
  format?: 'woff2' | 'woff';
  sizeBytes?: number;
  sha256?: string;
}

/**
 * A web font the work uses (schema 1.17+). Players register it under `family`
 * (normal weight, upright) unless the host page declares that family, and
 * may load the file on first use. Font fields name it by family, with a
 * fallback: `"'Kalam', 'Comic Neue', sans-serif"`.
 */
export interface AssetCatalogItemFont extends AssetCommon {
  category: 'font';
  /** Letters, digits, space, `.`, `_`, `-` (no quotes or commas), max 64; unique per manifest ignoring case. */
  family: string;
  variants: FontVariant[];
}

export type AssetCatalogItem =
  | AssetCatalogItemImage
  | AssetCatalogItemAudio
  | AssetCatalogItemVideo
  | AssetCatalogItemSubtitle
  | AssetCatalogItemVector
  | AssetCatalogItemJson
  | AssetCatalogItemPluginPayload
  | AssetCatalogItemFile
  | AssetCatalogItemFont;

/** Since schema 1.5: authoring asset-library folder (tree via parentId). */
export interface AssetFolder {
  id: Identifier;
  name: string;
  parentId?: Identifier;
  order?: number;
}

export interface Assets {
  base?: AssetBase;
  /** Since schema 1.5: authoring asset-library folder tree. Rendering consumers may ignore this. */
  folders?: AssetFolder[];
  catalog?: AssetCatalogItem[];
}

// ---------------------------------------------------------------------------
// Localization (schema 1.5) — translation workflow state (authoring metadata)
// ---------------------------------------------------------------------------

export interface LocalizationLocale {
  code: LocaleCode;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface LocalizationValue {
  text: string;
  /** True when the translation was machine-generated. */
  machine?: boolean;
}

export interface LocalizationEntry {
  key: string;
  defaultText: string;
  category?: string;
  context?: string;
  /** True when the default text changed after this entry was translated. */
  isStale?: boolean;
  values?: Record<string, LocalizationValue>;
}

export interface GlossaryTerm {
  term: string;
  caseSensitive?: boolean;
  translations?: Record<string, string>;
}

/** Since schema 1.5: translation workflow state. Rendering consumers may ignore this block. */
export interface Localization {
  locales?: LocalizationLocale[];
  entries?: LocalizationEntry[];
  glossary?: GlossaryTerm[];
}

// ---------------------------------------------------------------------------
// Variables
// ---------------------------------------------------------------------------

export type VariableType = 'boolean' | 'number' | 'integer' | 'string' | 'enum' | 'date' | 'time' | 'datetime';
export type VariableScope = 'global' | 'chapter' | 'page' | 'session' | 'persistent';
export type VariableVisibility = 'public' | 'private';

export interface VariableDefinition {
  id: string;
  description?: string;
  type: VariableType;
  enum?: string[];
  default?: JsonValue;
  scope: VariableScope;
  visibility?: VariableVisibility;
  readOnly?: boolean;
}

export interface Variables {
  definitions?: VariableDefinition[];
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/**
 * Line style of a panel border (schema `PanelBorderStyle.style`).
 * `double`, `rough` (hand-inked) and `wavy` (dream outline) since 1.14.0.
 */
export type PanelBorderStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'rough' | 'wavy' | 'none';
export type PreloadStrategy = 'none' | 'lookahead' | 'aggressive';

/**
 * The line around a panel (schema `$defs/PanelBorderStyle`, 1.14.0): the work
 * default in `settings.typography.panel_border_style`, overridden field by
 * field by `Panel.border`. Lengths are px of the page's output-format frame
 * (A4 portrait 794×1123, mobile 375×667, desktop 1920×1080, …) and scale with
 * the page. The line lies inside the panel frame, above artwork and balloons;
 * `radius`, `rough` and `wavy` clip the artwork to the outline. Format
 * defaults: `#000000`, thickness 2, `solid`, radius 0.
 */
export interface PanelBorder {
  /** Line colour. Default `#000000`. */
  color?: ColorHex;
  /** Thickness in frame px, 0–10 (0 = no border). Default 2. An integer before 1.14.0. */
  thickness?: number;
  /** Default `solid`. */
  style?: PanelBorderStyle;
  /** Corner radius in frame px, 0–200 (1.14.0+); also rounds a borderless panel. Default 0. */
  radius?: number;
  /** Extension properties (x-*). */
  [key: `x-${string}`]: unknown;
}

export interface TypographySettings {
  default_font?: string;
  default_font_size?: number;
  default_page_bg_color?: ColorHex;
  balloon_config?: BalloonConfig;
  /** The work's panel border; `Panel.border` overrides it per field. Without it players use the format default (1.14.0+). */
  panel_border_style?: PanelBorder;
  /** How the work's reading arrows look (schema 1.23+): {@link Page.readingArrows} on every page share one look. */
  reading_arrow_style?: ReadingArrowStyle;
  gutter_width?: number;
  /**
   * Named reusable text style presets (schema 1.3+), referenced by
   * TextLayer.styleRef. Resolution: preset -> inline `style` (inline wins).
   */
  textStyles?: Record<string, TextLayerStyle>;
  /**
   * Named reusable balloon presets (schema 1.3+), referenced by
   * SpeechBubble.styleRef. Merge cascade:
   * work balloon_config -> character balloonConfig -> preset -> inline balloonConfig.
   */
  balloonPresets?: Record<string, BalloonConfigOverride>;
  /** The work's base style for sound effects (schema 1.18+): what all of them share. */
  sfx_style?: SfxStyle;
  /**
   * The work's named sound-effect styles (schema 1.18+), referenced by
   * SfxLayer.styleRef. A name says what kind of sound it is (built in: impact,
   * sharp, whoosh, rumble, soft, voice, electric, eerie). Cascade:
   * format default -> sfx_style -> sfxStyles[styleRef] -> the layer's style.
   */
  sfxStyles?: Record<string, SfxStyleOverride>;
  /** The work's base style for text blocks (schema 1.22+): usually two typefaces and three colours. */
  display_style?: DisplayStyle;
  /**
   * The work's named designs for text blocks (schema 1.22+) — its text panel
   * sheet — referenced by DisplayTextLayer.styleRef. The built-in names are the
   * eight purposes (chapter, part, quote, intertitle, dedication, end, credits,
   * note). Cascade: format default -> display_style -> displayStyles[styleRef]
   * -> the layer's style; `roles` merge per role.
   */
  displayStyles?: Record<string, DisplayStyleOverride>;
}

export interface UIDefaults {
  mangaMode?: boolean;
  autoplayDefault?: boolean;
  secondsPerPanel?: number;
  speechDefault?: boolean;
  audioDefault?: boolean;
  sfxDefault?: boolean;
  /** Initial state of the reader's Voices toggle (schema 1.12+): spoken lines (speech-bubble audio) and voiceover tracks. Off unless the work sets it. @default false */
  voicesDefault?: boolean;
  scrollingDefault?: boolean;
  /** Work-level default for VideoLayer `playMode`, used when a layer does not specify its own. @default 'once' */
  videoPlayModeDefault?: VideoPlayMode;
  /** Work-level default for VideoLayer `startMode`, used when a layer does not specify its own. @default 'on-view' */
  videoStartModeDefault?: VideoStartMode;
  /** Work-level default for VideoLayer `muted`, used when a layer does not specify its own. @default true */
  videoMutedDefault?: boolean;
  /**
   * Initial state of the reader's footnote toggle (schema 1.17+): whether the numbered marks of `Panel.footnotes`
   * are shown on the panels. Off, the notes stay reachable through the reader's notes overview. @default true
   */
  footnotesDefault?: boolean;
  /**
   * Initial state of the reader's Describe-panels toggle (schema 1.19+): whether spoken panel descriptions
   * (`Panel.accessibility.audioAssetId`) play. Independent of the Voices toggle. @default false
   */
  descriptionsDefault?: boolean;
  /**
   * Balloon size a reader starts with in panel view (schema 1.20+), for low-vision readers:
   * `large` keeps lettering at least 18 CSS px on screen, `extra-large` at least 26 px. Only in
   * panel view on screens that are not phones. A reader's own choice wins once made. @default 'normal'
   */
  balloonSizeDefault?: BalloonSize;
  /**
   * Offer the reader's Balloon size switch on tablets and larger (schema 1.20+). `false`: no
   * switch, `balloonSizeDefault` applies and a reader's stored choice is not used. @default true
   */
  showBalloonSizeToggle?: boolean;
}

/** `settings.ui.balloonSizeDefault` (schema 1.20+). */
export type BalloonSize = 'normal' | 'large' | 'extra-large';

export interface PreloadSettings {
  strategy?: PreloadStrategy;
  panelsAhead?: number;
  maxConcurrent?: number;
}

export interface FormatPreset {
  panelView?: boolean;
  pageView?: boolean;
  /**
   * Enable infinite-canvas view for this output format (default false).
   * A chapter renders in canvas view only when this is true AND the chapter
   * defines a `canvas`; otherwise players fall back to panel view. Since 1.4.
   */
  canvasView?: boolean;
  defaultTransition?: Transition;
  /** Default camera move for edges without an explicit `cameraMove`. Since 1.4. */
  defaultCameraMove?: CameraMove;
  /**
   * Offer vertical scroll view (schema 1.20+, default false): the panels on the
   * reader's path, full width, one below the other. Players apply it on screens
   * whose home format is this one — `mobile-portrait` on phones,
   * `tablet-portrait` on tablets — whatever page sequence is active. Other
   * formats ignore it in 1.20.
   */
  scrollView?: boolean;
  /** Vertical scroll view (schema 1.20+): the gap between panels as a share of the strip width, 0–0.5. @default 0.05 */
  scrollGap?: number;
  /**
   * Vertical scroll view (schema 1.20+): the view a new reader starts in.
   * `ask` lets the player ask. A reader's remembered choice, and a host or
   * link that names a view, win over it. @default 'ask'
   */
  startView?: ScrollStartView;
}

/** `FormatPreset.startView` (schema 1.20+). */
export type ScrollStartView = 'ask' | 'page' | 'scroll';

export interface Settings {
  typography?: TypographySettings;
  ui?: UIDefaults;
  preload?: PreloadSettings;
  outputPresets?: Partial<Record<OutputFormat, FormatPreset>> & Record<string, FormatPreset>;
}

// ---------------------------------------------------------------------------
// Graph / Edges / Mutations
// ---------------------------------------------------------------------------

export type MutationOp = 'set' | 'increment' | 'toggle' | 'append' | 'remove';

export interface Mutation {
  op: MutationOp;
  var: string;
  value?: JsonValue;
}

export interface Edge {
  /** Source panel — a panel of the chapter that holds this graph. */
  from: Identifier;
  /**
   * Target panel — usually in the same chapter, but any panel of the work is
   * allowed; the reader then continues in the target's chapter.
   */
  to: Identifier;
  condition?: JsonLogic;
  action?: Mutation[];
  /** Reader-facing choice text of this path (branch chooser buttons). Since 1.7.0. */
  label?: LocalizedString;
  transition?: Transition;
  /**
   * Camera travel used when this edge is traversed in canvas view.
   * Inheritance mirrors `transition`: edge → format preset `defaultCameraMove`
   * → built-in direct move (hold zoom, 800ms, ease-in-out). Since 1.4.
   */
  cameraMove?: CameraMove;
  priority?: number;
  /** Editor edge metadata/mutation ops (e.g. hotspot/edge-type descriptors). */
  mutations?: Record<string, unknown>[];
}

export interface GraphNode {
  label?: LocalizedString;
}

export interface Graph {
  entry: Identifier | Identifier[];
  nodes?: Record<string, GraphNode>;
  /** May be empty since 1.7.0 — the chapter then follows its reading order. */
  edges: Edge[];
}

// ---------------------------------------------------------------------------
// Infinite canvas (since 1.4)
// ---------------------------------------------------------------------------

/**
 * A point on the infinite-canvas plane. World units: 1 unit = 1 CSS pixel at
 * zoom 1.0. Unbounded; negatives allowed.
 */
export interface WorldPoint {
  x: number;
  y: number;
}

/** A rectangle on the infinite-canvas plane in world units. */
export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CameraMovePath = 'direct' | 'arc' | 'waypoints';

/**
 * `hold` keeps the framing zoom, `pull-back` zooms out far enough to see
 * source and target before gliding in, `dive` zooms straight into the target.
 */
export type CameraZoomProfile = 'hold' | 'pull-back' | 'dive';

/** Animated world-space camera travel between two panels in canvas view. */
export interface CameraMove {
  path?: CameraMovePath;
  /** Intermediate world-space points; only used when `path` is `"waypoints"`. */
  waypoints?: WorldPoint[];
  zoomProfile?: CameraZoomProfile;
  /** Duration in milliseconds (0-60000) */
  durationMs?: number;
  easing?: Easing;
  /** Transition used instead of the glide under prefers-reduced-motion. */
  reducedMotionFallback?: Transition;
}

export type CanvasRevealMode = 'always' | 'on-approach' | 'on-visit';

/** Position and size of one panel on the infinite-canvas plane (world units). */
export interface CanvasPlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Stacking order on the plane; overlapping panels are allowed. */
  z?: number;
  /** Rotation in degrees (-180..180). */
  r?: number;
  origin?: PlacementOrigin;
  /** Panel-relative rect the camera frames when this panel becomes current. */
  enterFraming?: NormalizedRect;
  revealMode?: CanvasRevealMode;
}

/** Non-panel set dressing placed on the plane. Purely presentational. */
export interface CanvasDecoration {
  assetId: Identifier;
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  r?: number;
  opacity?: NormalizedNumber;
  /** Parallax factor relative to camera movement (0 = locked to the plane). */
  parallaxDepth?: number;
}

export type CanvasFitMode = 'contain' | 'cover' | 'width' | 'height';
export type CanvasFreeRoam = 'off' | 'between-moves' | 'always';

export interface CanvasOverviewPolicy {
  enabled?: boolean;
  /** Lowest allowed zoom factor when zooming out to the overview. */
  maxZoomOut?: number;
}

/** Chapter-level camera behavior in canvas view. */
export interface CanvasCameraPolicy {
  fitMode?: CanvasFitMode;
  overview?: CanvasOverviewPolicy;
  freeRoam?: CanvasFreeRoam;
  /** `"auto"` = union of placements plus margin, or an explicit world rect. */
  bounds?: 'auto' | WorldRect;
}

export interface CanvasBackground {
  color?: ColorHex;
  assetId?: Identifier;
  repeat?: 'tile' | 'stretch' | 'fixed';
}

/**
 * Infinite-canvas layout for a chapter: all placed panels share one continuous
 * world-space plane; the reader's viewport travels across it along the graph.
 * The graph remains the trail — canvas only adds spatial position.
 */
export interface CanvasLayout {
  background?: CanvasBackground;
  /** Map of panel id (must exist in the chapter's `panels`) to its placement. */
  placements: Record<Identifier, CanvasPlacement>;
  camera?: CanvasCameraPolicy;
  decorations?: CanvasDecoration[];
}

// ---------------------------------------------------------------------------
// Pages & Layout
// ---------------------------------------------------------------------------

export interface PlacementOrigin {
  x?: NormalizedNumber;
  y?: NormalizedNumber;
}

/**
 * A panel on a page. `x`/`y`/`w`/`h` describe the panel's IMAGE BOX (the
 * artwork's aspect ratio, normalized to the page); the optional quartet
 * `vx`/`vy`/`vw`/`vh` is the FRAME: the window of that box the page shows,
 * at `(x + vx·w, y + vy·h, vw·w, vh·h)`. Players crop to the frame on every
 * screen (schema 1.13+; player 1.5–2.0 cropped on phones only). The frame must
 * lie on the page; the box may not (since 1.13.0 `x`/`y` ≥ −9, `w`/`h` ≤ 10),
 * which is how an author enlarges and moves the artwork behind a fixed frame.
 */
export interface Placement {
  panelId: Identifier;
  /** Left edge of the image box, normalized to the page width (−9 … 1). */
  x: number;
  /** Top edge of the image box, normalized to the page height (−9 … 1). */
  y: number;
  /** Width of the image box (1 = the page width; up to 10). */
  w: number;
  /** Height of the image box (1 = the page height; up to 10). */
  h: number;
  z?: number;
  /** Rotation in degrees (-180 to 180) */
  r?: number;
  origin?: PlacementOrigin;
  /** Frame: left edge of the visible window as a fraction of the box (`vx + vw ≤ 1`). Omitted = whole box. */
  vx?: NormalizedNumber;
  /** Frame: top edge of the visible window as a fraction of the box (`vy + vh ≤ 1`). */
  vy?: NormalizedNumber;
  /** Frame width as a fraction of the box (zooming lowers it and raises `w`). */
  vw?: NormalizedNumber;
  /** Frame height as a fraction of the box. */
  vh?: NormalizedNumber;
}

export interface GridHelper {
  cols?: number;
  rows?: number;
  visible?: boolean;
  snapEnabled?: boolean;
  snapDistance?: number;
}

export interface CanvasSize {
  width?: number;
  height?: number;
}

export interface PageLayout {
  format: OutputFormat;
  canvasSize?: CanvasSize;
  gridHelper?: GridHelper;
  placements: Placement[];
}

export interface PageMargins {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface PageVisual {
  background_color?: ColorHex;
  background_image?: Identifier | Uri;
  background_texture?: Identifier | Uri;
  margins?: PageMargins;
}

export interface PageTransitions {
  in?: Transition;
  out?: Transition;
}

/**
 * An arrow that leads from one panel of a page to the next (schema 1.23+),
 * for layouts where the order is unclear. Drawn only where a whole page is
 * shown (page view, print). The target is not stored: it is the panel that
 * follows `from` in the page's `readingOrder` (the placements' order when the
 * page has none). An entry whose panel is not placed on the page, or that has
 * no following panel, is ignored; of two entries with the same `from` the
 * first counts. On a branching page an arrow never shows a path the reader has
 * not chosen.
 */
export interface ReadingArrow {
  /** The panel the arrow leaves. */
  from: Identifier;
  /** [dx, dy] from the automatic place, as fractions of the page width and height (−1…1). Default [0, 0]. */
  offset?: [number, number];
  /** Direction in degrees clockwise from "to the right" (−180…180: 90 down, −90 up). Absent: towards the next panel. */
  angle?: number;
  /** Factor on the work's arrow size (0.5–3). Default 1. */
  scale?: number;
  [key: `x-${string}`]: unknown;
}

/** The look shared by all reading arrows of a work (schema 1.23+). Every field is optional. */
export interface ReadingArrowStyle {
  /** Default `arrow` (a shaft with a head); `chevron` is an angle bracket, `triangle` a solid pointer. */
  shape?: 'arrow' | 'chevron' | 'triangle';
  /** Default `clean`; `hand-drawn` wobbles like a pen line, seeded by the arrow's `from` id. */
  line?: 'clean' | 'hand-drawn';
  /** Length as a percentage of the page's shorter side (1–10). Default 3.5. */
  size?: number;
  /** Fill colour. Default #ffffff. */
  color?: ColorHex;
  /** Outline colour. Default #000000. */
  outlineColor?: ColorHex;
  /** Outline width in px of the page's format frame (0–10), outside the fill. Default 2; 0 = none. */
  outlineWidth?: number;
  [key: `x-${string}`]: unknown;
}

export interface Page {
  id: Identifier;
  title?: LocalizedString;
  layout: PageLayout;
  readingOrder?: Identifier[];
  /** Arrows that lead from a panel to the next one, at most 100 (schema 1.23+). */
  readingArrows?: ReadingArrow[];
  visual?: PageVisual;
  transitions?: PageTransitions;
}

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------

export interface LayerTransform {
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
}

export interface LayerCommon {
  id?: Identifier;
  z?: number;
  opacity?: NormalizedNumber;
  parallaxDepth?: number;
  dragReveal?: boolean | NormalizedRect;
  transform?: LayerTransform;
  visibleIf?: JsonLogic;
  /** Human-friendly layer name (authoring aid). */
  name?: string;
  /** Flat editor transform (CMS-authored) — alternative to {@link transform}. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  /**
   * Static rotation in degrees, clockwise, about the centre of the layer's box.
   * A keyframed `transform.rotation` adds to it (players before the 1.18 release ignored it).
   */
  rotation?: number;
  /** Editor state: layer locked from selection/edits. */
  locked?: boolean;
  /** Editor state: layer visibility toggle. */
  visible?: boolean;
  /** Editor text-layer content + styling (authoring aids). */
  content?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  color?: string;
  align?: string;
  verticalAlign?: string;
}

export interface ImageLayer extends LayerCommon {
  kind: 'image';
  assetId: Identifier;
  clipRect?: NormalizedRect;
  visibleRect?: NormalizedRect;
}

export interface VectorLayer extends LayerCommon {
  kind: 'vector';
  assetId: Identifier;
}

/** Playback mode for a VideoLayer. @default 'once' */
export type VideoPlayMode = 'once' | 'loop' | 'pingpong' | 'loop-from';

/** Playback start trigger for a VideoLayer. `on-hover` is page-view only and falls back to `on-click` elsewhere. @default 'on-view' */
export type VideoStartMode = 'on-view' | 'on-hover' | 'on-click';

export interface VideoLayer extends LayerCommon {
  kind: 'video';
  assetId: Identifier;
  /**
   * Legacy field (schema 1.0), not deprecated. Superseded by `startMode`. If `startMode` is absent: `true` maps to
   * `startMode: 'on-view'`, explicit `false` maps to `startMode: 'on-click'`. Ignored when `startMode` is present.
   */
  autoplay?: boolean;
  /**
   * Legacy field (schema 1.0), not deprecated. Superseded by `playMode`. If `playMode` is absent, `true` maps to
   * `playMode: 'loop'`. Ignored when `playMode` is present.
   */
  loop?: boolean;
  muted?: boolean;
  startAtMs?: number;
  /** Takes precedence over the legacy `loop` field when present. @default 'once' */
  playMode?: VideoPlayMode;
  /**
   * Loop re-entry point in milliseconds, only used when `playMode` is `'loop-from'`.
   * Absolute media time on the video's own timeline (independent of `startAtMs`).
   * Constraint (enforced in application code, not in the type system): `startAtMs <= loopFromMs < asset.durationMs`.
   */
  loopFromMs?: number;
  /** Takes precedence over the legacy `autoplay` field when present. @default 'on-view' */
  startMode?: VideoStartMode;
  /** Show native video controls. @default false */
  controls?: boolean;
}

export interface AudioLayer extends LayerCommon {
  kind: 'audio';
  assetId: Identifier;
  loop?: boolean;
  gain?: number;
  startAtMs?: number;
}

export interface TextLayerStyle {
  font?: string;
  sizePt?: number;
  color?: ColorHex;
  strokeColor?: ColorHex;
  strokeWidth?: number;
}

export interface TextLayer extends LayerCommon {
  kind: 'text';
  /** Localized text. Optional because CMS text layers may instead carry a plain `content` string. */
  text?: LocalizedString;
  /** Name of a reusable preset in settings.typography.textStyles (schema 1.3+). */
  styleRef?: Identifier;
  style?: TextLayerStyle;
}

// ---------------------------------------------------------------------------
// Sound effects (schema 1.18+)
// ---------------------------------------------------------------------------

/** The built-in style names of an SFX style sheet: what kind of sound it is. */
export type SfxStyleName = 'impact' | 'sharp' | 'whoosh' | 'rumble' | 'soft' | 'voice' | 'electric' | 'eerie';

/**
 * How a sound effect is lettered (schema 1.18+). Every field is optional: an
 * absent field inherits from the level above, the format defaults apply last.
 * All lengths are in em — 1 = the letter size that fitting the lettering to
 * its box produces.
 */
export interface SfxStyle {
  /** CSS font-family list. @default "'Bangers', 'Comic Neue', sans-serif" */
  fontFamily?: string;
  /** Letter the text in capitals. @default true */
  uppercase?: boolean;
  /** Extra space between letters, em (−0.2 … 1). @default 0 */
  letterSpacing?: number;
  /** Line distance for explicit line breaks (0.6 … 2). @default 0.9 */
  lineHeight?: number;
  /** `vertical` stacks the letters top to bottom, lines right to left. @default 'horizontal' */
  writingMode?: 'horizontal' | 'vertical';
  /** Fill colour. @default '#FFD400' */
  fill?: ColorHex;
  /** Second fill colour: one gradient from `fill` to `fill2` across the whole word. */
  fill2?: ColorHex;
  /** Gradient direction in degrees; 90 = top to bottom. @default 90 */
  fillAngle?: number;
  /** Outline colour; the outline is drawn behind the fill. @default '#000000' */
  strokeColor?: ColorHex;
  /** Outline width, em outward from the letter edge (0 … 0.5). @default 0.08 */
  strokeWidth?: number;
  /** Colour of a second outline around the first. */
  outerStrokeColor?: ColorHex;
  /** Width of the second outline, em outward from the first (0 … 0.5). @default 0 */
  outerStrokeWidth?: number;
  /** @default 'round' */
  lineJoin?: 'round' | 'miter' | 'bevel';
  /** Shadow colour (#rgb, #rrggbb or #rrggbbaa). Absent = no shadow. */
  shadowColor?: string;
  /** Shadow offset to the right, em (−1 … 1). @default 0.06 */
  shadowX?: number;
  /** Shadow offset downward, em (−1 … 1). @default 0.06 */
  shadowY?: number;
  /** Blur of a `drop` shadow, em (0 … 1). @default 0 */
  shadowBlur?: number;
  /** `block` fills the path between lettering and shadow (a solid 3-D block). @default 'drop' */
  shadowStyle?: 'drop' | 'block';
  /** Bend of the baseline (−1 … 1): positive arches, negative makes a valley; ±1 = a third of a circle. @default 0 */
  arc?: number;
  /** The baseline swings along the word (0 … 1); 1 = an amplitude of a quarter em. @default 0 */
  wave?: number;
  /** Letters grow (positive) or shrink from first to last (−1 … 1); ±1 = twice / half the size. @default 0 */
  grow?: number;
  /** Shear of the whole word in degrees (−40 … 40); positive leans right. @default 0 */
  slant?: number;
  /** Each letter slightly turned and shifted (0 … 1), seeded by the layer id. @default 0 */
  jitter?: number;
  /** How the sound effect appears at `showAtMs`. @default 'none' */
  enter?: 'none' | 'pop' | 'slam' | 'shake' | 'fade' | 'wipe';
  /** Length of the entrance in ms (0 … 2000). @default 250 */
  enterMs?: number;
  /** Extension fields. */
  [extension: `x-${string}`]: unknown;
}

/** A diff over a resolved sound-effect style: the same fields, only the ones that differ. */
export type SfxStyleOverride = SfxStyle;

/**
 * A sound effect (schema 1.18+): a word as display lettering with an optional
 * sound. The lettering is fitted to the layer box (`x`, `y`, `width`,
 * `height`, `rotation`) — there is no font size.
 */
export interface SfxLayer extends LayerCommon {
  kind: 'sfx';
  /** The word, per language. A language without an entry shows the default language. */
  text: LocalizedString;
  /** Key of a named style in settings.typography.sfxStyles; absent or unknown = the base style. */
  styleRef?: Identifier;
  /** This sound effect's own changes, as a diff over the resolved style. */
  style?: SfxStyleOverride;
  /** `contain`: scaled evenly, centred. `stretch`: fills the box in both directions. @default 'contain' */
  fit?: 'contain' | 'stretch';
  /** When it appears on the panel's clock, ms (0 … 120000) — the rules of SpeechBubble.showAtMs. @default 0 */
  showAtMs?: number;
  /** The sound: an audio item of the catalog. Without it the sound effect is silent lettering. */
  assetId?: Identifier;
  /** @default 1 */
  gain?: number;
  /** The sound starts at showAtMs + soundOffsetMs, never before 0 (−2000 … 10000). @default 0 */
  soundOffsetMs?: number;
  /** Text for screen readers; without it the accessible name is the word. */
  alt?: LocalizedString;
}

// ---------------------------------------------------------------------------
// Text blocks and text panels (schema 1.22+)
// ---------------------------------------------------------------------------

/** The roles of a text block, in their default stacking order. */
export type DisplayRole = 'kicker' | 'title' | 'subtitle' | 'body' | 'attribution' | 'number';

/** What a text block is. Drives the accessible markup and the chapter-divider rule, not the looks. */
export type DisplayPurpose = 'chapter' | 'part' | 'quote' | 'intertitle' | 'dedication' | 'end' | 'credits' | 'note';

/**
 * How one role of a text block is set (schema 1.22+). Lengths in em are
 * multiples of the role's own font size.
 */
export interface DisplayRoleStyle {
  /** `heading` (the design's headingFont), `text` (its textFont) or a CSS font-family list. */
  font?: string;
  /** Font size as a multiple of the unit (0.05 … 4). The role with size 1 is the one the eye lands on. */
  size?: number;
  case?: 'none' | 'upper' | 'lower';
  /** Tracking, em (−0.1 … 1). */
  letterSpacing?: number;
  /** Line distance as a multiple of the role's font size (0.7 … 2). */
  lineHeight?: number;
  /** `ink`, `accent`, `ground` (the design's colours) or a colour. */
  color?: 'ink' | 'accent' | 'ground' | ColorHex;
  opacity?: number;
  /** `balance`: even lines. `pretty`: running text without a lone last word. `fit`: every line fills the width. */
  wrap?: 'balance' | 'pretty' | 'fit';
  /** Longest line as a share of the box's inner width (0.2 … 1). */
  measure?: number;
  /** At most this many lines (1 … 40); the type gets smaller rather than breaking into more. */
  maxLines?: number;
  /** Overrides the design's alignment for this role. */
  align?: 'start' | 'center' | 'end';
  /** Outline colour, drawn behind the fill. */
  strokeColor?: ColorHex;
  /** Outline width, em (0 … 0.3). */
  strokeWidth?: number;
  /** Shadow colour (#rgb, #rrggbb or #rrggbbaa). Absent = no shadow. */
  shadowColor?: string;
  /** Shadow offset to the right, em (−0.5 … 0.5). */
  shadowX?: number;
  /** Shadow offset downward, em (−0.5 … 0.5). */
  shadowY?: number;
  /** Shadow blur, em (0 … 0.5). */
  shadowBlur?: number;
  /** Extension fields. */
  [extension: `x-${string}`]: unknown;
}

/**
 * How a text block is set (schema 1.22+). Every field is optional: an absent
 * field inherits from the level above, the format defaults apply last. The
 * unit is the font size of a role with `size` 1; the consumer finds the
 * largest unit for which the stack of roles fits the box.
 */
export interface DisplayStyle {
  /** The heading face; roles refer to it as `heading`. @default "'Anton', 'Arial Narrow', sans-serif" */
  headingFont?: string;
  /** The text face; roles refer to it as `text`. @default "'Crimson Text', Georgia, serif" */
  textFont?: string;
  /** Text colour. @default '#111111' */
  ink?: ColorHex;
  /** Background colour of the box. @default '#FFFFFF' */
  ground?: ColorHex;
  /** The one highlight colour. @default '#C8102E' */
  accent?: ColorHex;
  /** Second ground colour: a gradient from `ground` to `ground2`. */
  ground2?: ColorHex;
  /** Gradient direction in degrees; 90 = top to bottom. @default 90 */
  groundAngle?: number;
  /** An image of the catalog behind the type, cover-fitted. */
  groundAssetId?: Identifier;
  /** Point of the ground image that stays in view (0 … 1). @default 0.5 */
  groundFocusX?: number;
  /** @default 0.5 */
  groundFocusY?: number;
  /** With a ground image: how much of the ground colour lies over it (0 … 1). @default 0.5 */
  groundDim?: number;
  /** 0 = no ground. @default 1; 0 for a text block with a box of its own (over artwork) */
  groundOpacity?: number;
  /** @default 'center' */
  align?: 'start' | 'center' | 'end';
  /** @default 'middle' */
  valign?: 'top' | 'middle' | 'bottom';
  /** Margin as a share of the box's short side (0 … 0.3). @default 0.08 */
  padding?: number;
  /** Space between roles, em (0 … 3). @default 0.6 */
  gap?: number;
  /** Stacking order; roles missing from the list follow in the default order. */
  order?: DisplayRole[];
  /** The largest unit as a share of the box's short side (0.02 … 0.6). @default 0.22; a block with a box of its own takes it from its own `style` only */
  maxUnit?: number;
  /** A line in the accent colour after this role. @default 'none' */
  rule?: 'none' | DisplayRole;
  /** Length of the rule as a share of the line width (0 … 1). @default 0.12 */
  ruleWidth?: number;
  /** Thickness of the rule, em (0 … 0.2). @default 0.03 */
  ruleWeight?: number;
  /** A line around the box, em (0 … 0.1). @default 0 */
  frameWeight?: number;
  /** Distance of the frame from the edge, share of the short side (0 … 0.2). @default 0.04 */
  frameInset?: number;
  /** Quotation marks around the body, in the marks of the language. @default 'none' */
  quoteMarks?: 'none' | 'inline' | 'hang' | 'big';
  /** `behind`: the number role stands large behind the stack. @default 'flow' */
  numberPlace?: 'flow' | 'behind';
  /** @default 0.12 */
  numberOpacity?: number;
  /** How the text appears when its panel is shown; never with reduced motion or in print. @default 'none' */
  enter?: 'none' | 'fade' | 'rise' | 'lines';
  /** @default 400 */
  enterMs?: number;
  /** The look of each role. */
  roles?: Partial<Record<DisplayRole, DisplayRoleStyle>>;
  /** Extension fields. */
  [extension: `x-${string}`]: unknown;
}

/** A diff over a resolved text block style: the same fields, only the ones that differ; `roles` merge per role. */
export type DisplayStyleOverride = DisplayStyle;

/**
 * A text block (schema 1.22+): words set as strong typography, given by role
 * and fitted to the box — there is no font size. A panel without an image or
 * video layer whose text block has no box (`x`, `y`, `width`, `height` absent)
 * is a TEXT PANEL: it takes the box of the view (the viewport, the page frame,
 * strip width × `stripHeight`, the canvas rectangle). Placeholders
 * `{chapter.number}`, `{chapter.number:roman}`, `{chapter.number:00}`,
 * `{chapter.title}`, `{work.title}` are resolved per language by the consumer;
 * `\{` is a literal brace. Every role accepts `**bold**` and `*italic*`.
 */
export interface DisplayTextLayer extends LayerCommon {
  kind: 'displayText';
  /** The words by role, each per language. At least one role. */
  texts: Partial<Record<DisplayRole, LocalizedString>>;
  purpose?: DisplayPurpose;
  /** Key of a named design in settings.typography.displayStyles; absent or unknown = the base style. */
  styleRef?: Identifier;
  /** This text block's own changes, as a diff over the resolved style. */
  style?: DisplayStyleOverride;
  /** Height of a text panel in vertical scroll view, × the strip width (0.2 … 3). @default 1 */
  stripHeight?: number;
  /**
   * The block read aloud: an audio item with one variant per language. Plays as the first voice line of its panel
   * while Voices is on; on a text panel without a spoken description also for Describe panels, never twice.
   */
  audioAssetId?: Identifier;
}

export interface PluginLayer extends LayerCommon {
  kind: 'plugin';
  plugin: PluginInstance;
}

// ---------------------------------------------------------------------------
// Content widget layers (schema 1.10+)
// ---------------------------------------------------------------------------

export type WidgetAppearance = 'card' | 'plain';

/**
 * Fields shared by the content widget layers. Widgets are reader-facing UI the
 * player draws with `ui.theme`; their box is `x`/`y`/`width`/`height` in the layer
 * reference space, and `width` / `height` are required.
 */
export interface WidgetLayerCommon extends LayerCommon {
  width: number;
  height: number;
  /** Heading / accessible name of the widget. */
  title?: LocalizedString;
  /** `card` (default): themed surface. `plain`: only the control itself. */
  appearance?: WidgetAppearance;
  /** Per-layer colour overrides (rare). Fonts and shape are work-wide only. */
  themeOverrides?: ThemeColors;
  /**
   * Print renders (PDF export): `card` (default) shows a static card — the export can add a QR code that opens the
   * panel in the online reader (a scroll text prints its text laid out in its box, shrunk to fit); `hide` leaves the
   * widget out.
   */
  print?: WidgetPrint;
}

export type WidgetPrint = 'card' | 'hide';

/** A downloadable file shown as a card with icon, name and size. */
export interface DownloadLayer extends WidgetLayerCommon {
  kind: 'download';
  /** A catalog item of category `file`. */
  assetId: Identifier;
  /** Display and download name; default = the file variant's `fileName`. */
  fileName?: LocalizedString;
  description?: LocalizedString;
  /** Default true. */
  showIcon?: boolean;
  /** Default true. */
  showSize?: boolean;
}

/** A visible audio player (play/pause, waveform, position, seeking). Never autoplays; panel background audio is `AudioLayer`. */
export interface AudioPlayerLayer extends WidgetLayerCommon {
  kind: 'audioPlayer';
  /** A catalog item of category `audio`. */
  assetId: Identifier;
  /** Default true. */
  showWaveform?: boolean;
  /** Default true. */
  showTime?: boolean;
  /** Lower music and ambient audio while playing. Default true. */
  duckMusic?: boolean;
  startAtMs?: number;
  /**
   * Keep playing when the reader moves to another panel or page, until the audio ends, the reader pauses it or
   * another audio/video widget starts. Default false: playback stops when the reader leaves the panel.
   */
  keepPlaying?: boolean;
}

export type VideoPlayerTrigger = 'poster' | 'button';

/** A video that opens in a modal player. */
export interface VideoPlayerLayer extends WidgetLayerCommon {
  kind: 'videoPlayer';
  /** A catalog item of category `video`. */
  assetId: Identifier;
  /** Default `poster`. */
  trigger?: VideoPlayerTrigger;
  /** Default true. */
  autoplayInModal?: boolean;
  /** Default true. */
  showDuration?: boolean;
}

export type ScrollTextFormat = 'plain' | 'markdown';
/**
 * `box` (default): the text scrolls inside the widget box at the widget text size. `reading` (since 1.16): a page
 * of text — book-size type that follows the page format, at most ~70 characters per line, two columns when the box
 * is landscape and two columns fit (a `---` line starts the second column), otherwise one centred column.
 */
export type ScrollTextLayout = 'box' | 'reading';

/** A box with longer text that scrolls inside its bounds. */
export interface ScrollTextLayer extends WidgetLayerCommon {
  kind: 'scrollText';
  text: LocalizedString;
  /**
   * `markdown` = safe subset (headings, paragraphs, bold/italic, lists, links, inline code, and since 1.16 a `---`
   * thematic break: column break in the reading layout's two columns, else a divider); no raw HTML. Default `plain`.
   */
  format?: ScrollTextFormat;
  /** Default `box`; `reading` lays the text out as a page (since 1.16). */
  layout?: ScrollTextLayout;
  /** Name of a preset in settings.typography.textStyles. */
  styleRef?: Identifier;
  style?: TextLayerStyle;
}

export type IframeAllow = 'fullscreen' | 'autoplay' | 'encrypted-media' | 'picture-in-picture' | 'clipboard-write';
export type IframeSandbox = 'default' | 'strict' | 'none';

/** An embedded external page. */
export interface IframeLayer extends WidgetLayerCommon {
  kind: 'iframe';
  /** https URL only. */
  src: Uri;
  /** Required accessible name of the frame. */
  title: LocalizedString;
  allow?: IframeAllow[];
  /** Default `default`. */
  sandbox?: IframeSandbox;
  /** Default true. */
  lazy?: boolean;
  /** Default true. */
  showOpenLink?: boolean;
}

export type WidgetLayer = DownloadLayer | AudioPlayerLayer | VideoPlayerLayer | ScrollTextLayer | IframeLayer;

export type Layer =
  | ImageLayer
  | AudioLayer
  | VideoLayer
  | TextLayer
  | VectorLayer
  | PluginLayer
  | DownloadLayer
  | AudioPlayerLayer
  | VideoPlayerLayer
  | ScrollTextLayer
  | IframeLayer
  | SfxLayer
  | DisplayTextLayer;

// ---------------------------------------------------------------------------
// Audio tracks
// ---------------------------------------------------------------------------

export interface AudioTrack {
  assetId: Identifier;
  role?: AudioRole;
  loop?: boolean;
  gain?: number;
  startAtMs?: number;
  visibleIf?: JsonLogic;
}

/** `description` (schema 1.19+) plays only with the reader's Describe-panels toggle on. */
export type SequenceAudioRole = 'ambient' | 'music' | 'voiceover' | 'sfx' | 'description';
export type SequenceAudioFormat = 'tablet-portrait' | 'mobile-portrait' | 'bigscreen-landscape';
/**
 * How long a timeline track lasts, as authored (1.8.0, additive): 'custom'
 * = startTime + duration; 'page' / 'chapter' = that panel range (startTime /
 * duration hold it resolved); 'work' = keeps playing across chapter
 * boundaries until endPanelId (else the last panel).
 */
export type SequenceAudioSpan = 'custom' | 'page' | 'chapter' | 'work';

export interface SequenceAudioTrack {
  id: Identifier;
  friendlyId: Identifier;
  name?: string;
  assetId: Identifier;
  role: SequenceAudioRole;
  format?: SequenceAudioFormat;
  /** Start time in ms relative to chapter start */
  startTime: number;
  /** Duration in ms */
  duration: number;
  volume?: number;
  loop?: boolean;
  fadeIn?: number;
  fadeOut?: number;
  playbackRate?: number;
  muted?: boolean;
  startPanelId?: Identifier;
  /** Range end; for span 'work' it may be a panel of a later chapter. */
  endPanelId?: Identifier;
  /** Default 'custom'. */
  span?: SequenceAudioSpan;
}

// ---------------------------------------------------------------------------
// Speech bubbles
// ---------------------------------------------------------------------------

export interface BoundingBox {
  x: NormalizedNumber;
  y: NormalizedNumber;
  w: NormalizedNumber;
  h: NormalizedNumber;
}

export interface SpeechBubble {
  id: Identifier;
  characterId?: Identifier;
  /**
   * The words, per locale. Plain text: line breaks are kept, nothing is HTML.
   * Since 1.21.0 `**bold**`, `*italic*` and `***both***` letter in the bold /
   * italic cut of the balloon font (italic only shows when the balloon font is
   * not italic already). An opener is followed by a non-space, a closer
   * preceded by one; asterisks inside a word or between two symbols (`f*ck`,
   * `#@*!`) and asterisks without a partner letter as typed; `\*` is a literal
   * asterisk, `\\` a literal backslash. Marks nest and may span line breaks;
   * nothing else is markup. Older players letter the marks as typed.
   */
  text: LocalizedString;
  audioAssetId?: Identifier;
  shape: BoundingBox;
  /** Name of a reusable preset in settings.typography.balloonPresets (schema 1.3+). */
  styleRef?: Identifier;
  balloonConfig?: BalloonConfigOverride;
  visibleIf?: JsonLogic;
  /**
   * When the balloon appears, in ms on its panel's clock (schema 1.10+, integer
   * 0–120000; 0 or absent = with the panel). The clock starts when the panel is
   * shown, or — on a panel with an on-view video layer — when that video starts
   * playing, and pauses with the video. Later balloons fade in and stay;
   * reduced-motion and print renders show every balloon at once.
   */
  showAtMs?: number;
  /** Editor-computed balloon tail geometry (tip/anchor points, width). */
  tail?: Record<string, unknown>;
  /** Editor tail style preset (e.g. "normal"). */
  tailStyle?: string;
  /** Editor text styling (font, color, alignment, padding). */
  textStyle?: Record<string, unknown>;
  /** Editor-computed shape geometry (e.g. ellipse cx/cy/rx/ry). */
  data?: Record<string, unknown>;
  /** Editor bubble style (font, colors, stroke). */
  style?: Record<string, unknown>;
  /** Editor state: bubble locked from selection/edits. */
  locked?: boolean;
  /** Editor state: bubble visibility toggle. */
  visible?: boolean;
}

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

export interface RectShape {
  type: 'rect';
  x: NormalizedNumber;
  y: NormalizedNumber;
  w: NormalizedNumber;
  h: NormalizedNumber;
}

export interface CircleShape {
  type: 'circle';
  cx: NormalizedNumber;
  cy: NormalizedNumber;
  r: NormalizedNumber;
}

export interface EllipseShape {
  type: 'ellipse';
  x: NormalizedNumber;
  y: NormalizedNumber;
  w: NormalizedNumber;
  h: NormalizedNumber;
}

export interface PolygonShape {
  type: 'polygon';
  points: NormalizedPoint[];
}

export type Shape = RectShape | CircleShape | EllipseShape | PolygonShape;

// ---------------------------------------------------------------------------
// Hotspots
// ---------------------------------------------------------------------------

export interface HotspotActionGoTo {
  type: 'goTo';
  /** Target panel — any panel of the work, including one in another chapter. */
  to: Identifier;
  mutations?: Mutation[];
  transition?: Transition;
}

export interface HotspotActionSetVariables {
  type: 'setVariables';
  mutations: Mutation[];
}

export interface HotspotActionOpenExtras {
  type: 'openExtras';
  extrasId: Identifier;
}

export interface HotspotActionOpenModal {
  type: 'openModal';
  title: LocalizedString;
  content: LocalizedString;
}

export interface HotspotActionPluginEvent {
  type: 'pluginEvent';
  pluginId: Identifier;
  event: string;
  payload?: JsonValue;
}

export type HotspotAction =
  | HotspotActionGoTo
  | HotspotActionSetVariables
  | HotspotActionOpenExtras
  | HotspotActionOpenModal
  | HotspotActionPluginEvent;

export interface Hotspot {
  id: Identifier;
  shape: Shape;
  label: LocalizedString;
  ariaLabel?: LocalizedString;
  /**
   * How readers see the hotspot: `area` (invisible click area; the label is its
   * accessible name), `button` (the label shown as a button), `auto` (default:
   * button when the panel's goTo hotspots lead to 2+ panels, else area). Since 1.7.0.
   */
  display?: 'auto' | 'button' | 'area';
  action: HotspotAction;
  visibleIf?: JsonLogic;
}

// ---------------------------------------------------------------------------
// Plugins
// ---------------------------------------------------------------------------

export interface PluginInstance {
  pluginId: Identifier;
  instanceId: Identifier;
  payloadId?: Identifier;
  props?: JsonValue;
  sandbox?: 'iframe' | 'worker';
  stateVariables?: string[];
}

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

/**
 * A panel's description for readers who cannot see it. `alt` is the panel's
 * accessible name (aria-label / image alt): what a sighted reader sees first,
 * in one to three sentences, without the balloon text. Players fall back to
 * the alt text of the panel's main image.
 */
export interface AccessibilityHints {
  alt?: LocalizedString;
  labels?: Record<string, LocalizedString>;
  /**
   * The spoken description (schema 1.19+): an audio catalog item of role
   * `description` (usually one source per locale) that reads `alt` aloud.
   * With the reader's Describe-panels toggle on, entering the panel plays it
   * first and the panel's clock starts when it ends.
   */
  audioAssetId?: string;
}

// ---------------------------------------------------------------------------
// Panel animations
// ---------------------------------------------------------------------------

/**
 * Layer property a keyframe animates (schema 1.6+).
 *
 * - `opacity`: 0-1, replaces the layer's opacity
 * - `transform.x` / `transform.y`: offset from the layer's resting position as a
 *   fraction of the panel's width / height (0.1 = 10 % right / down)
 * - `transform.scale`: scale factor around the layer's center (1 = unchanged)
 * - `transform.rotation`: degrees clockwise around the layer's center
 * - `blur`: blur radius in px at a panel width of 1024 px (scaled with the rendered panel)
 * - `brightness` / `contrast` / `saturate`: multiplier (1 = unchanged)
 */
export type AnimatableProperty =
  | 'opacity'
  | 'transform.x'
  | 'transform.y'
  | 'transform.scale'
  | 'transform.rotation'
  | 'blur'
  | 'brightness'
  | 'contrast'
  | 'saturate';

/** One keyframe of a layer animation (schema 1.6+). */
export interface AnimationKeyframe {
  id?: Identifier;
  /** Id of the animated layer (`Panel.layers[].id`). */
  layerId: Identifier;
  property: AnimatableProperty;
  /** Position on the animation's timeline in milliseconds (0-120000). */
  timeMs: number;
  value: number;
  /** Easing applied from this keyframe to the next one of the same track. Default `linear`. */
  easing?: Easing;
}

export interface PanelAnimations {
  /** Human-friendly animation name (authoring aid). */
  name?: string;
  /**
   * Camera move: the part of the panel shown when the animation starts
   * (normalized to the panel box). Omitted = the whole panel.
   */
  startViewportRect?: NormalizedRect;
  /**
   * Camera move: the part of the panel shown when the animation ends. Omitted
   * = the whole panel. Players fit the rect with a uniform scale and move
   * layers, hotspots and speech bubbles together.
   */
  endViewportRect?: NormalizedRect;
  /** Total running time of the camera move and the keyframes; when omitted, keyframes run until their last keyframe. */
  durationMs?: number;
  /** Easing of the camera move; keyframes carry their own easing. */
  easing?: Easing;
  /** Restart from 0 when durationMs is reached (schema 1.6+). Default false. */
  loop?: boolean;
  /**
   * Layer keyframes (schema 1.6+). Keyframes with the same layerId + property
   * form one track; values hold before the first / after the last keyframe and
   * are interpolated in between with the earlier keyframe's easing.
   */
  keyframes?: AnimationKeyframe[];
}

export interface PanelFormatView {
  minimalFocusRect?: NormalizedRect;
  allowPageView?: boolean;
  allowPanelView?: boolean;
  /**
   * Vertical scroll view (schema 1.20+): the gap above this panel as a share of
   * the strip width, 0–2; overrides `FormatPreset.scrollGap`. Players read the
   * entry of the screen's home format, else `mobile-portrait`'s.
   */
  scrollGapBefore?: number;
}

// ---------------------------------------------------------------------------
// Panel variants
// ---------------------------------------------------------------------------

export interface PanelPartial {
  title?: LocalizedString;
  description?: LocalizedString;
  durationMs?: number;
  formatViews?: Record<string, PanelFormatView>;
  layers?: Layer[];
  animations?: PanelAnimations;
  speechBubbles?: SpeechBubble[];
  hotspots?: Hotspot[];
  audio?: AudioTrack[];
  video?: VideoLayer[];
  plugins?: PluginInstance[];
  shareable?: boolean;
  age_rating_override?: string;
  preloadHints?: Identifier[];
  memoryBudgetHint?: number;
  contentWarnings?: Identifier[];
}

export interface PanelVariant {
  id: Identifier;
  when: JsonLogic;
  overrides: PanelPartial;
}

// ---------------------------------------------------------------------------
// Panel footnotes (1.17.0)
// ---------------------------------------------------------------------------

/** `note`: an explanation or aside. `source`: where a fact, a quote or a picture comes from. */
export type PanelFootnoteKind = 'note' | 'source';

/**
 * A footnote or source reference of a panel (schema `$defs/PanelFootnote`, since 1.17.0), in one of three shapes:
 * - a note: `text`;
 * - a free-text source: `kind: 'source'` and `text` (the citation);
 * - a listed source: `sourceId` (an entry of the top-level `sources`), optional `locator` (the place in the source)
 *   and optional `text` (a remark after the citation).
 *
 * Every shape may carry a `url` (http/https); a listed source without one uses the source's. At least `text` or
 * `sourceId` is required; `locator` requires `sourceId`.
 *
 * Readers see a small numbered mark: on the speech bubble `bubbleId` while it is shown, else at `anchor`, else in
 * the panel corner. Numbers are derived (never stored) and run through the chapter in the reading order of the page
 * format being shown or printed — see `Panel.footnotes`.
 */
export interface PanelFootnote {
  /** Unique within the panel. */
  id: Identifier;
  /** Default `note`; a footnote with a `sourceId` is a source whatever `kind` says. */
  kind?: PanelFootnoteKind;
  /** The note, the free-text citation, or the remark after a listed source — scroll-text Markdown subset. */
  text?: LocalizedString;
  /** Link for the footnote; `http` or `https` only. */
  url?: Uri;
  /** Id of the cited entry in the work's `sources`. */
  sourceId?: Identifier;
  /** Where in the cited source, per language ('p. 45', 'S. 45'). Only with `sourceId`. */
  locator?: LocalizedString;
  /** A speech bubble of the same panel the mark sits on (and follows); while it is not shown the mark falls back. */
  bubbleId?: Identifier;
  /** Point of the mark in the panel box, [x, y] normalized 0–1 (like hotspot shapes). */
  anchor?: NormalizedPoint;
  /** Extension properties (x-*). */
  [key: `x-${string}`]: unknown;
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export interface Panel {
  id?: Identifier;
  /** Editor placement of the panel within its page layout (normalized x/y/w/h, rotation, grid rows/columns). */
  placement?: Record<string, unknown>;
  title?: LocalizedString;
  description?: LocalizedString;
  /** Duration in ms for autoplay */
  durationMs?: number;
  formatViews?: Record<string, PanelFormatView>;
  layers?: Layer[];
  animations?: PanelAnimations;
  speechBubbles?: SpeechBubble[];
  hotspots?: Hotspot[];
  audio?: AudioTrack[];
  video?: VideoLayer[];
  plugins?: PluginInstance[];
  accessibility?: AccessibilityHints;
  shareable?: boolean;
  age_rating_override?: string;
  /** This panel's border: fields set here override the work's `settings.typography.panel_border_style`. Since 1.14.0. */
  border?: PanelBorder;
  /**
   * Footnotes and source references (since 1.17.0), at most 20, in order. Numbers run through the chapter starting
   * at 1: the chapter's pages of the page format shown or printed in order, on each page its panels in
   * `readingOrder`, then the panels on no page of that format in `chapter.panels` order; a panel counts once, its
   * footnotes in array order. Language, reading path and variants never change a number. A withheld panel (paywall,
   * `x-locked`) may carry `x-footnote-count` instead. Variants do not replace footnotes.
   */
  footnotes?: PanelFootnote[];
  variants?: PanelVariant[];
  preloadHints?: Identifier[];
  memoryBudgetHint?: number;
  contentWarnings?: Identifier[];
  /** Extension properties (x-*). Since 1.7.0. */
  [key: `x-${string}`]: unknown;
}

// ---------------------------------------------------------------------------
// Chapter
// ---------------------------------------------------------------------------

export interface Chapter {
  id: Identifier;
  title?: LocalizedString;
  /**
   * Whether the chapter counts in the chapter numbering (schema 1.22+). `false`
   * for a prologue or an interlude: skipped when `{chapter.number}` is counted;
   * in it a text block role that names a `{chapter.number…}` placeholder is left
   * out whole. @default true
   */
  numbered?: boolean;
  pages?: Page[];
  panels: Record<Identifier, Panel>;
  sequenceAudioTracks?: SequenceAudioTrack[];
  graph: Graph;
  /**
   * Optional infinite-canvas layout placing this chapter's panels on one
   * continuous world-space plane. Chapters without it render in panel/page
   * view as before. Since 1.4.
   */
  canvas?: CanvasLayout;
}

// ---------------------------------------------------------------------------
// Extras
// ---------------------------------------------------------------------------

export interface ExtraBlockImage {
  assetId?: Identifier;
  caption?: LocalizedString;
}

export interface ExtraBlock {
  id?: Identifier;
  title?: LocalizedString;
  text?: LocalizedString;
  images?: ExtraBlockImage[];
  audio?: AudioTrack[];
  video?: VideoLayer[];
  shareable?: boolean;
  gated?: boolean;
  /** Primary media kind of the extra (CMS-authored single-asset extras). */
  contentType?: 'image' | 'video' | 'audio' | 'pdf' | 'text';
  /** Direct content URL/path for single-asset extras (alternative to images/audio/video). */
  url?: string;
  /** Thumbnail/poster URL/path. */
  thumbnail?: string;
  width?: number;
  height?: number;
  /** Duration in milliseconds for time-based media. */
  durationMs?: number;
  mimeType?: string;
  downloadable?: boolean;
  /** Entitlement tier required when {@link gated} is true. */
  requiredTier?: string;
  /** Extension properties (x-*). Since 1.7.0. */
  [key: `x-${string}`]: unknown;
}

/**
 * A character sheet names its character(s) with `characterId`, `characterIds`
 * (ensemble sheet, schema 1.6+) or both — at least one is required. When
 * `characterIds` is present it is the authoritative list and `characterId`
 * should equal its first entry.
 */
export interface ExtraCharacterSheet extends ExtraBlock {
  characterId?: Identifier;
  characterIds?: Identifier[];
}

export interface Extras {
  cover?: ExtraBlock;
  /** One alternative cover, or several (array form, schema 1.6+). */
  alt_cover?: ExtraBlock | ExtraBlock[];
  character_sheets?: ExtraCharacterSheet[];
  author_info?: ExtraBlock;
  author_interviews?: ExtraBlock[];
  bonus_art?: ExtraBlock[];
  fan_art?: ExtraBlock[];
  behind_the_scenes?: ExtraBlock[];
}

// ---------------------------------------------------------------------------
// Paywall
// ---------------------------------------------------------------------------

export type PaywallScope = 'work' | 'chapter' | 'panel' | 'extras';

export interface PaywallRule {
  id?: Identifier;
  scope: PaywallScope;
  refId?: Identifier;
  requireEntitlement: string;
  previewPanels?: number;
  ageGate?: number;
  /** CMS: human-friendly rule name. */
  name?: string;
  description?: string;
  /** CMS entitlement kind (e.g. `purchase`, `subscription`). */
  entitlementType?: string;
  subscriptionTiers?: string[];
  /**
   * Since schema 1.6: the products (host catalogue ids) that unlock a purchase
   * rule. Owning AT LEAST ONE satisfies the rule; players offer one Buy option
   * per listed product. Absent = pre-1.6 behaviour (`requireEntitlement` is the
   * only product hint). Unique, at least one item.
   */
  requiredProductIds?: Identifier[];
  /** CMS embedded display price. */
  price?: { amount?: number; currency?: string };
  minimumAge?: number;
  previewPanelCount?: number;
  targetPanelIds?: Identifier[];
}

/**
 * Since schema 1.6: reader-facing info about one product or subscription tier
 * from the host's catalogue. Rules reference it by `id` (`requiredProductIds`,
 * a product-key `requireEntitlement`, `subscriptionTiers`). Informational only.
 */
export interface PaywallProduct {
  id: Identifier;
  name?: LocalizedString;
  description?: LocalizedString;
  /** Display price; the host's checkout stays the authority on the charged price. */
  price?: { amount: number; currency: string };
  type?: 'purchase' | 'subscription';
}

export interface Paywall {
  rules?: PaywallRule[];
  /** Since schema 1.6: display info for the products/tiers the rules reference (ids should be unique). */
  products?: PaywallProduct[];
}

// ---------------------------------------------------------------------------
// Tracking
// ---------------------------------------------------------------------------

export type TrackingEvent =
  | 'session_start'
  | 'session_end'
  | 'panel_view'
  | 'dwell_time'
  | 'transition'
  | 'hotspot_click'
  | 'decision'
  | 'autoplay_start'
  | 'autoplay_stop'
  | 'lang_change'
  | 'audio_toggle'
  | 'sfx_toggle'
  | 'speech_toggle'
  /** Since 1.19.0 in the whitelist (players send it since 1.12): the reader switched Voices on or off. */
  | 'voices_toggle'
  /** Since 1.19.0 in the whitelist (players send it since 1.17): the reader showed or hid the footnote marks. */
  | 'footnotes_toggle'
  /** Since 1.19.0: the reader switched Describe panels on or off. */
  | 'descriptions_toggle'
  /** Since 1.20.0: the reader switched views (payload `{ from, to, source }`), e.g. into vertical scroll view. */
  | 'view_change'
  | 'paywall_view'
  /** Reader acted on a paywall gate (purchase / subscribe / login / dismiss). Since 1.9.0; camelCase like the video events, matching the player's event name. */
  | 'paywallAction'
  | 'like'
  | 'bookmark'
  | 'share'
  | 'comment_posted'
  | 'export_triggered'
  | 'work_complete'
  | 'videoPlay'
  | 'videoPause'
  | 'videoEnded'
  | 'videoLoop'
  /** Since 1.10.0: a download widget was clicked. */
  | 'download'
  /** Since 1.10.0: an audio or video player widget started playback. */
  | 'widgetPlay'
  /** Since 1.10.0: a video modal or iframe widget was shown. */
  | 'widgetOpen'
  /** Since 1.17.0: a reader opened a panel footnote. */
  | 'footnoteOpen'
  /** Since 1.24.0: the closing page was shown (once per session). */
  | 'closing_view'
  /** Since 1.24.0: the reader used the closing page (payload `{ action, target?, tierFrom? }`). */
  | 'closing_action';

export interface TrackingConsent {
  required?: boolean;
  defaultOptIn?: boolean;
}

export interface Tracking {
  enabled?: boolean;
  consent?: TrackingConsent;
  eventWhitelist?: TrackingEvent[];
  endpoint?: Uri;
}

// ---------------------------------------------------------------------------
// Closing page (schema 1.24+)
// ---------------------------------------------------------------------------

/** An `https://` address opened from the closing page. Players refuse other schemes. */
export type ClosingHttpsUri = string;
/** An `https://` or `mailto:` address for feedback. */
export type ClosingFeedbackUri = string;

/** Share buttons of the closing page, the same set as the player's share modal. `native` = the device's share sheet. */
export type ClosingShareTarget = 'twitter' | 'facebook' | 'reddit' | 'email' | 'copy' | 'qr' | 'native';

/** Something a supporter gets; may be announced while still in production. */
export interface ClosingPerk {
  text: LocalizedString;
  /** Default `available`; `in_production` shows `expected`. */
  state?: 'available' | 'in_production';
  /** When a perk in production is expected, as text (e.g. "Spring 2027"). */
  expected?: LocalizedString;
  /** Checkout mode: the `paywall.products` entry granted. Link mode ignores it. */
  productId?: Identifier;
  [key: `x-${string}`]: unknown;
}

/** One support step: what a supporter gets from an amount on (`from` 0 = any amount). */
export interface ClosingTier {
  from: number;
  title?: LocalizedString;
  /** Link mode only: a payment page of its own for this step; absent = `ClosingSupport.url`. */
  url?: ClosingHttpsUri;
  /** At most 6. */
  perks?: ClosingPerk[];
  [key: `x-${string}`]: unknown;
}

/**
 * A call to support the work with a payment. `link`: the button opens the
 * creator's own payment page. `checkout`: the reader picks an amount and the
 * player hands it to the host. Amounts in major units of `currency`.
 */
export interface ClosingSupport {
  /** Default `link`. */
  mode?: 'link' | 'checkout';
  url?: ClosingHttpsUri;
  headline?: LocalizedString;
  body?: LocalizedString;
  button?: LocalizedString;
  note?: LocalizedString;
  /** ISO 4217, upper case. */
  currency?: string;
  /** Suggested amounts (checkout mode), at most 6. */
  amounts?: number[];
  suggested?: number;
  min?: number;
  max?: number;
  /** Steps ascending by `from`, at most 4. */
  tiers?: ClosingTier[];
  [key: `x-${string}`]: unknown;
}

export interface ClosingShare {
  headline?: LocalizedString;
  /** Shared with the address; absent = the work's title. */
  text?: LocalizedString;
  /** Absent = all. */
  targets?: ClosingShareTarget[];
  [key: `x-${string}`]: unknown;
}

/** `form` mode requires `consent` and `privacyUrl`; players show a form only when their host handles it. */
export interface ClosingNewsletter {
  /** Default `link`. */
  mode?: 'link' | 'form';
  url?: ClosingHttpsUri;
  headline?: LocalizedString;
  body?: LocalizedString;
  button?: LocalizedString;
  consent?: LocalizedString;
  privacyUrl?: ClosingHttpsUri;
  [key: `x-${string}`]: unknown;
}

/** Feedback is private to the work's team. Players show a form only when their host handles it. */
export interface ClosingFeedback {
  /** Default `link`. */
  mode?: 'link' | 'form';
  url?: ClosingFeedbackUri;
  headline?: LocalizedString;
  body?: LocalizedString;
  button?: LocalizedString;
  /** Form mode. Default `stars` (1–5). */
  rating?: 'none' | 'stars';
  [key: `x-${string}`]: unknown;
}

export interface ClosingLink {
  label: LocalizedString;
  url: ClosingHttpsUri;
  [key: `x-${string}`]: unknown;
}

/** The invitation to build a work with PanelWave; shown unless `show` is false. */
export interface ClosingMadeWith {
  /** Default true. */
  show?: boolean;
  /** The creator's own sentence; absent = the player's sentence in the reader's language. */
  text?: LocalizedString;
  [key: `x-${string}`]: unknown;
}

/**
 * A page from the creator after the last panel (schema 1.24+). Not a panel: no
 * graph node, page or page number. Sections in a fixed order: message
 * (`headline`, `body`) → support → share → newsletter → feedback → links →
 * madeWith. An absent section is off; `madeWith` shows unless `show` is false.
 * Absent, empty or only `madeWith`: no closing page. Texts are plain text.
 */
export interface Closing {
  headline?: LocalizedString;
  body?: LocalizedString;
  support?: ClosingSupport;
  share?: ClosingShare;
  newsletter?: ClosingNewsletter;
  feedback?: ClosingFeedback;
  /** At most 4. */
  links?: ClosingLink[];
  madeWith?: ClosingMadeWith;
  [key: `x-${string}`]: unknown;
}

// ---------------------------------------------------------------------------
// UI Settings
// ---------------------------------------------------------------------------

export interface UIBranding {
  primaryColor?: ColorHex;
  accentColor?: ColorHex;
  logo?: string;
}

export interface UIControls {
  showLanguageToggle?: boolean;
  showAutoplayToggle?: boolean;
  showSfxToggle?: boolean;
  showSpeechToggle?: boolean;
  /** Show the reader's Voices toggle (schema 1.12+). @default true */
  showVoicesToggle?: boolean;
  showToc?: boolean;
  showThumbnails?: boolean;
  /** Show the reader's footnote toggle (schema 1.17+); players show it only for works with footnotes. @default true */
  showFootnotesToggle?: boolean;
  /** Show the reader's Describe-panels toggle (schema 1.19+); set when panels have spoken descriptions. @default false */
  showDescriptionsToggle?: boolean;
}

/** Colour tokens of the reader-facing widgets (schema 1.10+). Every key is optional. */
export interface ThemeColors {
  surface?: ColorHex;
  onSurface?: ColorHex;
  surfaceMuted?: ColorHex;
  onSurfaceMuted?: ColorHex;
  accent?: ColorHex;
  onAccent?: ColorHex;
  border?: ColorHex;
  focus?: ColorHex;
  track?: ColorHex;
  progress?: ColorHex;
  waveform?: ColorHex;
  waveformProgress?: ColorHex;
  link?: ColorHex;
  backdrop?: ColorHexAlpha;
}

export interface ThemeFont {
  family: string;
  /** CSS fallback stack, e.g. `system-ui, sans-serif`. */
  fallback?: string;
}

export interface UIThemeShape {
  /** CSS px, 0–32. Default 12. */
  radius?: number;
  /** CSS px, 0–4. Default 1. */
  borderWidth?: number;
  shadow?: 'none' | 'soft' | 'hard';
}

/**
 * Work-wide look of the reader-facing widgets (schema 1.10+). Cascade in the player:
 * layer `themeOverrides` -> `colors` -> derived from `UISettings.branding` -> built-in defaults for `mode`.
 */
export interface UITheme {
  /** Default `dark`; `auto` follows prefers-color-scheme. */
  mode?: 'light' | 'dark' | 'auto';
  colors?: ThemeColors;
  fonts?: { ui?: ThemeFont; body?: ThemeFont };
  shape?: UIThemeShape;
  density?: 'regular' | 'compact';
}

export interface UISettings {
  /** Since schema 1.10. */
  theme?: UITheme;
  branding?: UIBranding;
  controls?: UIControls;
}

// ---------------------------------------------------------------------------
// Root manifest
// ---------------------------------------------------------------------------

/**
 * A complete PanelWave 1.0 manifest.
 *
 * Three top-level sections are required: `panelwave`, `meta`, `chapters`.
 * All others are optional. Extension properties prefixed `x-` are allowed.
 */
export interface PanelwaveManifest {
  panelwave: PanelwaveHeader;
  meta: Meta;
  chapters: Chapter[];
  assets?: Assets;
  variables?: Variables;
  settings?: Settings;
  extras?: Extras;
  paywall?: Paywall;
  tracking?: Tracking;
  ui?: UISettings;
  /** Since schema 1.15: canonical address, the author's terms, checkout, editions. */
  distribution?: Distribution;
  /** Since schema 1.17: the work's source list, cited from `Panel.footnotes`, in bibliography order. */
  sources?: Source[];
  /** Since schema 1.24: the page from the creator after the last panel. */
  closing?: Closing;
  /** Since schema 1.5: translation workflow state (authoring metadata). */
  localization?: Localization;
  /** Extension properties (x-*) */
  [key: `x-${string}`]: unknown;
}
