import * as fs from 'fs';
import * as path from 'path';
import Ajv from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

let _ajv: InstanceType<typeof Ajv> | null = null;

function getAjv(): InstanceType<typeof Ajv> {
  if (!_ajv) {
    _ajv = new Ajv({
      allErrors: true,
      verbose: true,
      strict: false,
      validateFormats: true,
      allowUnionTypes: true,
    });
    addFormats(_ajv);
  }
  return _ajv;
}

/**
 * One compiled validator per schema file. Compiling the same schema twice
 * into the shared Ajv instance throws ("schema with key or id … already
 * exists"), so a second validateManifest() call in one process failed.
 */
type Validator = ReturnType<InstanceType<typeof Ajv>['compile']>;
const _validators = new Map<string, Validator>();

function compiledValidator(schemaPath: string): Validator {
  const cached = _validators.get(schemaPath);
  if (cached) return cached;
  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
  const ajv = getAjv();
  const existing = schema.$id ? (ajv.getSchema(schema.$id) as Validator | undefined) : undefined;
  const validate = existing ?? ajv.compile(schema);
  _validators.set(schemaPath, validate);
  return validate;
}

/**
 * Resolve the schema file for a given version.
 * Looks first in the bundled `schema/` directory shipped with the CLI package,
 * then falls back to a local `schema/` directory relative to cwd.
 */
export function resolveSchemaPath(version: string): string {
  const major = version.split('.')[0];

  // Bundled with CLI package
  const bundled = path.resolve(__dirname, '..', 'schema', `${major}.0`, 'panelwave.schema.json');
  if (fs.existsSync(bundled)) return bundled;

  // Fallback: workspace-local (monorepo development)
  const local = path.resolve(process.cwd(), 'schema', `${major}.0`, 'panelwave.schema.json');
  if (fs.existsSync(local)) return local;

  // Fallback: traverse up from cwd
  let dir = process.cwd();
  for (let i = 0; i < 5; i++) {
    const candidate = path.join(dir, 'schema', `${major}.0`, 'panelwave.schema.json');
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  throw new Error(
    `Schema file not found for version ${version}. ` +
    `Expected at: ${bundled} or ${local}`
  );
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    path: string;
    message: string;
    keyword: string;
  }>;
  warnings: string[];
}

export function validateManifest(manifest: unknown, schemaVersion: string): ValidationResult {
  const validate = compiledValidator(resolveSchemaPath(schemaVersion));
  const valid = validate(manifest);

  const errors: ValidationResult['errors'] = [];
  const warnings: string[] = [];

  if (!valid && validate.errors) {
    for (const err of validate.errors) {
      errors.push({
        path: err.instancePath || '/',
        message: err.message || 'Unknown error',
        keyword: err.keyword,
      });
    }
  }

  // Structural warnings (non-blocking)
  const m = manifest as Record<string, unknown>;
  if (m && typeof m === 'object') {
    if (!m.assets) {
      warnings.push('No "assets" section — panels referencing assetIds will fail at runtime.');
    }
    const meta = m.meta as Record<string, unknown> | undefined;
    if (meta && !meta.characters) {
      warnings.push('No "characters" defined in meta — speech bubbles with characterId will be unresolved.');
    }

    checkCanvasSemantics(m, errors, warnings);
    checkFrameSemantics(m, errors);
    checkFontSemantics(m, errors);
    checkSfxSemantics(m, errors, warnings);
    checkDescriptionSemantics(m, errors, warnings);
    checkScrollViewSemantics(m, warnings);
    checkBalloonMarkSemantics(m, warnings);
    checkDisplayTextSemantics(m, errors, warnings);
  }

  return { valid: valid === true && errors.length === 0, errors, warnings };
}

/**
 * Sound effects (schema 1.18): an `sfx` layer's `assetId` must name an audio
 * item of the catalog (error — a player has nothing to play), and its
 * `styleRef` should name a style of settings.typography.sfxStyles (warning —
 * players draw the work's base style instead). Layers inside panel variants
 * are checked too.
 */
function checkSfxSemantics(
  m: Record<string, unknown>,
  errors: ValidationResult['errors'],
  warnings: string[]
): void {
  const assets = m.assets as Record<string, unknown> | undefined;
  const catalog = Array.isArray(assets?.catalog) ? (assets!.catalog as Record<string, unknown>[]) : [];
  const categoryOf = new Map<string, unknown>();
  for (const item of catalog) {
    if (item && typeof item.id === 'string') categoryOf.set(item.id, item.category);
  }
  const settings = m.settings as Record<string, unknown> | undefined;
  const typography = settings?.typography as Record<string, unknown> | undefined;
  const styles = (typography?.sfxStyles && typeof typography.sfxStyles === 'object' ? typography.sfxStyles : {}) as Record<string, unknown>;

  const checkLayers = (layers: unknown, at: string): void => {
    if (!Array.isArray(layers)) return;
    layers.forEach((layer: Record<string, unknown>, li: number) => {
      if (!layer || layer.kind !== 'sfx') return;
      const assetId = layer.assetId;
      if (typeof assetId === 'string') {
        if (!categoryOf.has(assetId)) {
          errors.push({ path: `${at}/${li}/assetId`, message: `sound effect references unknown asset "${assetId}"`, keyword: 'sfx' });
        } else if (categoryOf.get(assetId) !== 'audio') {
          errors.push({
            path: `${at}/${li}/assetId`,
            message: `sound effect references asset "${assetId}" of category "${String(categoryOf.get(assetId))}" — the sound must be an audio item`,
            keyword: 'sfx',
          });
        }
      }
      const styleRef = layer.styleRef;
      if (typeof styleRef === 'string' && !Object.prototype.hasOwnProperty.call(styles, styleRef)) {
        warnings.push(`${at}/${li}/styleRef: no style "${styleRef}" in settings.typography.sfxStyles — players draw the work's base style.`);
      }
    });
  };

  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  chapters.forEach((chapter, ci) => {
    const panels = (chapter?.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, Record<string, unknown>>;
    for (const [panelId, panel] of Object.entries(panels)) {
      if (!panel || typeof panel !== 'object') continue;
      const at = `/chapters/${ci}/panels/${panelId}`;
      checkLayers(panel.layers, `${at}/layers`);
      const variants = Array.isArray(panel.variants) ? (panel.variants as Record<string, unknown>[]) : [];
      variants.forEach((variant, vi) => {
        const overrides = variant?.overrides as Record<string, unknown> | undefined;
        checkLayers(overrides?.layers, `${at}/variants/${vi}/overrides/layers`);
      });
    }
  });
}

/** The placeholders a text block may use (schema 1.22); `chapter.number` also takes the formats `roman` and `00`. */
const DISPLAY_PLACEHOLDERS = new Set(['chapter.number', 'chapter.number:roman', 'chapter.number:00', 'chapter.title', 'work.title']);

/**
 * The `{…}` groups of a text block text that are no placeholder (schema 1.22),
 * in order. A brace preceded by a backslash (`\{`) is literal; any other
 * `{name}` that is not one of `{chapter.number}`, `{chapter.number:roman}`,
 * `{chapter.number:00}`, `{chapter.title}`, `{work.title}` is shown as typed.
 */
export function unknownDisplayPlaceholders(source: string): string[] {
  const unknown: string[] = [];
  const pattern = /\{([^{}\n]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) {
    if (match.index > 0 && source[match.index - 1] === '\\') continue;
    if (!DISPLAY_PLACEHOLDERS.has(match[1])) unknown.push(match[0]);
  }
  return unknown;
}

/**
 * Text blocks (schema 1.22): an `audioAssetId` must name an audio item and a
 * `groundAssetId` (on the layer's style, the base style or a named design) an
 * image item of the catalog (errors — a player has nothing to play or draw).
 * Warnings: a `styleRef` that names no design of settings.typography.
 * displayStyles (players draw the base style) and a `{…}` that is no
 * placeholder (players show it as typed). Layers inside panel variants are
 * checked too.
 */
function checkDisplayTextSemantics(
  m: Record<string, unknown>,
  errors: ValidationResult['errors'],
  warnings: string[]
): void {
  const assets = m.assets as Record<string, unknown> | undefined;
  const catalog = Array.isArray(assets?.catalog) ? (assets!.catalog as Record<string, unknown>[]) : [];
  const categoryOf = new Map<string, unknown>();
  for (const item of catalog) {
    if (item && typeof item.id === 'string') categoryOf.set(item.id, item.category);
  }
  const settings = m.settings as Record<string, unknown> | undefined;
  const typography = settings?.typography as Record<string, unknown> | undefined;
  const designs = (typography?.displayStyles && typeof typography.displayStyles === 'object' ? typography.displayStyles : {}) as Record<string, unknown>;

  const checkAsset = (id: unknown, at: string, category: 'image' | 'audio', what: string): void => {
    if (typeof id !== 'string') return;
    if (!categoryOf.has(id)) {
      errors.push({ path: at, message: `${what} references unknown asset "${id}"`, keyword: 'displayText' });
    } else if (categoryOf.get(id) !== category) {
      errors.push({
        path: at,
        message: `${what} references asset "${id}" of category "${String(categoryOf.get(id))}" — it must be an ${category} item`,
        keyword: 'displayText',
      });
    }
  };
  const checkGround = (style: unknown, at: string): void => {
    if (!style || typeof style !== 'object') return;
    checkAsset((style as Record<string, unknown>).groundAssetId, `${at}/groundAssetId`, 'image', 'text block ground');
  };

  checkGround(typography?.display_style, '/settings/typography/display_style');
  for (const [name, design] of Object.entries(designs)) {
    checkGround(design, `/settings/typography/displayStyles/${name}`);
  }

  const checkLayers = (layers: unknown, at: string): void => {
    if (!Array.isArray(layers)) return;
    layers.forEach((layer: Record<string, unknown>, li: number) => {
      if (!layer || layer.kind !== 'displayText') return;
      const here = `${at}/${li}`;
      checkAsset(layer.audioAssetId, `${here}/audioAssetId`, 'audio', 'text block voice');
      checkGround(layer.style, `${here}/style`);
      const styleRef = layer.styleRef;
      if (typeof styleRef === 'string' && !Object.prototype.hasOwnProperty.call(designs, styleRef)) {
        warnings.push(`${here}/styleRef: no design "${styleRef}" in settings.typography.displayStyles — players draw the work's base style.`);
      }
      const texts = (layer.texts && typeof layer.texts === 'object' ? layer.texts : {}) as Record<string, unknown>;
      for (const [role, text] of Object.entries(texts)) {
        if (!text || typeof text !== 'object') continue;
        for (const [locale, value] of Object.entries(text as Record<string, unknown>)) {
          if (typeof value !== 'string' || !value.includes('{')) continue;
          const unknown = unknownDisplayPlaceholders(value);
          if (unknown.length === 0) continue;
          warnings.push(
            `${here}/texts/${role}/${locale}: ${unknown.join(', ')} ${unknown.length === 1 ? 'is no placeholder and shows' : 'are no placeholders and show'} as typed — use {chapter.number}, {chapter.title} or {work.title}, or write \\{ for a literal brace.`
          );
        }
      }
    });
  };

  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  chapters.forEach((chapter, ci) => {
    const panels = (chapter?.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, Record<string, unknown>>;
    for (const [panelId, panel] of Object.entries(panels)) {
      if (!panel || typeof panel !== 'object') continue;
      const at = `/chapters/${ci}/panels/${panelId}`;
      checkLayers(panel.layers, `${at}/layers`);
      const variants = Array.isArray(panel.variants) ? (panel.variants as Record<string, unknown>[]) : [];
      variants.forEach((variant, vi) => {
        const overrides = variant?.overrides as Record<string, unknown> | undefined;
        checkLayers(overrides?.layers, `${at}/variants/${vi}/overrides/layers`);
      });
    }
  });
}

/**
 * Spoken panel descriptions (schema 1.19): a panel's
 * `accessibility.audioAssetId` must name an audio item of the catalog (error —
 * a player has nothing to play). Warnings: the item's role is not
 * `description` (players may treat it as a voice), and a spoken description
 * without `alt` (screen readers get no text). Variants do not carry
 * `accessibility`, so only the panels are checked.
 */
function checkDescriptionSemantics(
  m: Record<string, unknown>,
  errors: ValidationResult['errors'],
  warnings: string[]
): void {
  const assets = m.assets as Record<string, unknown> | undefined;
  const catalog = Array.isArray(assets?.catalog) ? (assets!.catalog as Record<string, unknown>[]) : [];
  const byId = new Map<string, Record<string, unknown>>();
  for (const item of catalog) {
    if (item && typeof item.id === 'string') byId.set(item.id, item);
  }
  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  chapters.forEach((chapter, ci) => {
    const panels = (chapter?.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, Record<string, unknown>>;
    for (const [panelId, panel] of Object.entries(panels)) {
      const hints = panel?.accessibility as Record<string, unknown> | undefined;
      if (!hints || typeof hints !== 'object') continue;
      const audioAssetId = hints.audioAssetId;
      if (typeof audioAssetId !== 'string') continue;
      const at = `/chapters/${ci}/panels/${panelId}/accessibility/audioAssetId`;
      const item = byId.get(audioAssetId);
      if (!item) {
        errors.push({ path: at, message: `spoken description references unknown asset "${audioAssetId}"`, keyword: 'description' });
        continue;
      }
      if (item.category !== 'audio') {
        errors.push({
          path: at,
          message: `spoken description references asset "${audioAssetId}" of category "${String(item.category)}" — it must be an audio item`,
          keyword: 'description',
        });
        continue;
      }
      if (item.role !== 'description') {
        warnings.push(`${at}: the audio item "${audioAssetId}" has role "${String(item.role ?? 'none')}", not "description" — players may play it as a voice.`);
      }
      const alt = hints.alt as Record<string, unknown> | undefined;
      if (!alt || typeof alt !== 'object' || !Object.values(alt).some((v) => typeof v === 'string' && v.trim())) {
        warnings.push(`/chapters/${ci}/panels/${panelId}/accessibility: a spoken description without alt text — screen readers get no description.`);
      }
    }
  });
}

/** Formats whose preset can offer vertical scroll view in 1.20: the home formats of phones and tablets. */
const SCROLL_HOME_FORMATS = new Set(['mobile-portrait', 'tablet-portrait']);

/**
 * Vertical scroll view (schema 1.20): warnings only. `scrollView` on a format
 * that is no device's home format is ignored by players; `scrollGap` /
 * `startView` without `scrollView` have no effect; a panel's `scrollGapBefore`
 * on a format that offers no scroll view is never read.
 */
function checkScrollViewSemantics(m: Record<string, unknown>, warnings: string[]): void {
  const settings = m.settings as Record<string, unknown> | undefined;
  const presets = (settings?.outputPresets && typeof settings.outputPresets === 'object'
    ? settings.outputPresets
    : {}) as Record<string, Record<string, unknown>>;
  for (const [format, preset] of Object.entries(presets)) {
    if (!preset || typeof preset !== 'object') continue;
    const at = `/settings/outputPresets/${format}`;
    if (preset.scrollView === true && !SCROLL_HOME_FORMATS.has(format)) {
      warnings.push(`${at}/scrollView: players offer vertical scroll view only on mobile-portrait and tablet-portrait in 1.20 — ignored on "${format}".`);
    }
    if (preset.scrollView !== true && (preset.scrollGap !== undefined || preset.startView !== undefined)) {
      warnings.push(`${at}: scrollGap / startView have no effect without scrollView: true.`);
    }
  }
  const offered = new Set(Object.entries(presets).filter(([f, p]) => p?.scrollView === true && SCROLL_HOME_FORMATS.has(f)).map(([f]) => f));
  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  let stray = 0;
  let firstStray = '';
  chapters.forEach((chapter, ci) => {
    const panels = (chapter?.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, Record<string, unknown>>;
    for (const [panelId, panel] of Object.entries(panels)) {
      const views = panel?.formatViews as Record<string, Record<string, unknown>> | undefined;
      if (!views || typeof views !== 'object') continue;
      for (const [format, view] of Object.entries(views)) {
        if (view?.scrollGapBefore === undefined) continue;
        // tablet-portrait falls back to mobile-portrait's entry, so a phone entry counts when tablets offer it too.
        const read = offered.has(format) || (format === 'mobile-portrait' && offered.has('tablet-portrait'));
        if (!read) {
          stray++;
          if (!firstStray) firstStray = `/chapters/${ci}/panels/${panelId}/formatViews/${format}/scrollGapBefore`;
        }
      }
    }
  });
  if (stray) {
    warnings.push(`${firstStray}${stray > 1 ? ` (and ${stray - 1} more)` : ''}: scrollGapBefore on a format that offers no vertical scroll view is never read.`);
  }
}

/**
 * Bold and italic in balloon text (schema 1.21): a warning for every balloon
 * text (each locale, in panels and panel variants) with an asterisk that could
 * open or close a mark but found no partner. Players letter it as typed,
 * which is rarely what the author meant. Asterisks inside a word or between
 * two symbols (f*ck, #@*!), lone spaced ones and `\*` are literal by rule and
 * never warned about.
 */
function checkBalloonMarkSemantics(m: Record<string, unknown>, warnings: string[]): void {
  const checkBubbles = (bubbles: unknown, at: string): void => {
    if (!Array.isArray(bubbles)) return;
    bubbles.forEach((bubble: Record<string, unknown>, bi: number) => {
      const text = bubble?.text;
      const entries: Array<[string, unknown]> =
        typeof text === 'string' ? [['', text]] : text && typeof text === 'object' ? Object.entries(text) : [];
      for (const [locale, value] of entries) {
        if (typeof value !== 'string' || !value.includes('*')) continue;
        const unpaired = unpairedBalloonMarks(value);
        if (!unpaired) continue;
        const path = `${at}/${bi}/text${locale ? `/${locale}` : ''}`;
        warnings.push(
          `${path}: ${unpaired === 1 ? 'an asterisk' : `${unpaired} asterisks`} without a partner ${unpaired === 1 ? 'letters' : 'letter'} as typed — close the mark (**bold**, *italic*) or write \\* for a literal asterisk.`
        );
      }
    });
  };
  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  chapters.forEach((chapter, ci) => {
    const panels = (chapter?.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, Record<string, unknown>>;
    for (const [panelId, panel] of Object.entries(panels)) {
      if (!panel || typeof panel !== 'object') continue;
      const at = `/chapters/${ci}/panels/${panelId}`;
      checkBubbles(panel.speechBubbles, `${at}/speechBubbles`);
      const variants = Array.isArray(panel.variants) ? (panel.variants as Record<string, unknown>[]) : [];
      variants.forEach((variant, vi) => {
        const overrides = variant?.overrides as Record<string, unknown> | undefined;
        checkBubbles(overrides?.speechBubbles, `${at}/variants/${vi}/overrides/speechBubbles`);
      });
    }
  });
}

const MARK_SPACE = /\s/;
const MARK_WORD = /[\p{L}\p{N}]/u;

function markCharKind(ch: string): 'space' | 'word' | 'symbol' {
  if (ch === '' || MARK_SPACE.test(ch)) return 'space';
  return MARK_WORD.test(ch) ? 'word' : 'symbol';
}

/**
 * Number of asterisks in balloon text that could open or close a mark but
 * found no partner. The same pairing as the player's balloon-markup.ts: an
 * opener is followed by a non-space, a closer preceded by one, asterisks with
 * word characters (or symbols) on both sides are literal, `\*` and `\\` are
 * escapes; a closer pairs with the nearest opener, two asterisks on both sides
 * make bold, otherwise italic.
 */
export function unpairedBalloonMarks(source: string): number {
  interface Mark { count: number; canOpen: boolean; canClose: boolean }
  const marks: Mark[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\' && (source[i + 1] === '*' || source[i + 1] === '\\')) {
      i += 2;
      continue;
    }
    if (ch !== '*') {
      i++;
      continue;
    }
    let end = i;
    while (source[end] === '*') end++;
    const before = markCharKind(i > 0 ? source[i - 1] : '');
    const after = markCharKind(end < source.length ? source[end] : '');
    const literal = (before === 'word' && after === 'word') || (before === 'symbol' && after === 'symbol');
    marks.push({ count: end - i, canOpen: !literal && after !== 'space', canClose: !literal && before !== 'space' });
    i = end;
  }
  const openers: Mark[] = [];
  for (const mark of marks) {
    if (mark.canClose) {
      while (mark.count > 0 && openers.length > 0) {
        const opener = openers[openers.length - 1];
        const use = opener.count >= 2 && mark.count >= 2 ? 2 : 1;
        opener.count -= use;
        mark.count -= use;
        if (opener.count === 0) openers.pop();
      }
    }
    if (mark.count > 0 && mark.canOpen) openers.push(mark);
  }
  return marks.reduce((sum, mark) => sum + (mark.count > 0 && (mark.canOpen || mark.canClose) ? mark.count : 0), 0);
}

/**
 * Font catalog items (schema 1.17): two items must not declare the same
 * family (ignoring case) — a player could register only one of them.
 */
function checkFontSemantics(m: Record<string, unknown>, errors: ValidationResult['errors']): void {
  const assets = m.assets as Record<string, unknown> | undefined;
  const catalog = Array.isArray(assets?.catalog) ? (assets!.catalog as Record<string, unknown>[]) : [];
  const seen = new Map<string, number>();
  catalog.forEach((item, i) => {
    if (item?.category !== 'font' || typeof item.family !== 'string') return;
    const key = item.family.trim().toLowerCase();
    const first = seen.get(key);
    if (first !== undefined) {
      errors.push({
        path: `/assets/catalog/${i}/family`,
        message: `font family "${item.family}" is already declared by /assets/catalog/${first}`,
        keyword: 'font',
      });
    } else {
      seen.set(key, i);
    }
  });
}

/**
 * Framed page placements (schema 1.13): the frame `(x + vx·w, y + vy·h, vw·w, vh·h)`
 * must lie on the page and the image box must cover it (`vx + vw ≤ 1`,
 * `vy + vh ≤ 1`). The box itself may leave the page. JSON Schema cannot express
 * these cross-field rules.
 */
const FRAME_EPSILON = 0.001;

function checkFrameSemantics(m: Record<string, unknown>, errors: ValidationResult['errors']): void {
  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  chapters.forEach((chapter, ci) => {
    const pages = Array.isArray(chapter?.pages) ? (chapter.pages as Record<string, unknown>[]) : [];
    pages.forEach((page, pi) => {
      const layout = page?.layout as Record<string, unknown> | undefined;
      const placements = Array.isArray(layout?.placements) ? (layout!.placements as Record<string, unknown>[]) : [];
      placements.forEach((pl, li) => {
        const num = (k: string, d: number): number => (typeof pl?.[k] === 'number' ? (pl[k] as number) : d);
        const x = num('x', 0), y = num('y', 0), w = num('w', 1), h = num('h', 1);
        const vx = num('vx', 0), vy = num('vy', 0), vw = num('vw', 1), vh = num('vh', 1);
        const at = `/chapters/${ci}/pages/${pi}/layout/placements/${li}`;
        const push = (message: string) => errors.push({ path: at, message, keyword: 'frame' });
        if (vx + vw > 1 + FRAME_EPSILON) push(`vx + vw must not exceed 1 (the image box must cover the frame); got ${vx} + ${vw}`);
        if (vy + vh > 1 + FRAME_EPSILON) push(`vy + vh must not exceed 1 (the image box must cover the frame); got ${vy} + ${vh}`);
        const fx = x + vx * w, fy = y + vy * h, fw = vw * w, fh = vh * h;
        if (fx < -FRAME_EPSILON || fx + fw > 1 + FRAME_EPSILON) {
          push(`the frame must lie on the page horizontally: frame x ${fx.toFixed(4)} … ${(fx + fw).toFixed(4)} (page 0 … 1)`);
        }
        if (fy < -FRAME_EPSILON || fy + fh > 1 + FRAME_EPSILON) {
          push(`the frame must lie on the page vertically: frame y ${fy.toFixed(4)} … ${(fy + fh).toFixed(4)} (page 0 … 1)`);
        }
      });
    });
  });
}

/** Semantic canvas rules (schema 1.4) that JSON Schema cannot express structurally. */
const CANVAS_PANEL_BUDGET = 150;

function checkCanvasSemantics(
  m: Record<string, unknown>,
  errors: ValidationResult['errors'],
  warnings: string[]
): void {
  const chapters = Array.isArray(m.chapters) ? (m.chapters as Record<string, unknown>[]) : [];
  let anyCanvas = false;

  chapters.forEach((chapter, ci) => {
    if (!chapter || typeof chapter !== 'object') return;
    const canvas = chapter.canvas as Record<string, unknown> | undefined;
    const graph = chapter.graph as Record<string, unknown> | undefined;
    const edges = graph && Array.isArray(graph.edges) ? (graph.edges as Record<string, unknown>[]) : [];

    // waypoints/path consistency applies with or without a canvas
    edges.forEach((edge, ei) => {
      const move = edge?.cameraMove as Record<string, unknown> | undefined;
      if (!move) return;
      const hasWaypoints = Array.isArray(move.waypoints) && move.waypoints.length > 0;
      if (move.path === 'waypoints' && !hasWaypoints) {
        warnings.push(
          `/chapters/${ci}/graph/edges/${ei}/cameraMove: path is "waypoints" but no waypoints are given — players treat this as "direct".`
        );
      } else if (hasWaypoints && move.path !== 'waypoints') {
        warnings.push(
          `/chapters/${ci}/graph/edges/${ei}/cameraMove: waypoints are only used when path is "waypoints" (path is "${move.path ?? 'direct'}").`
        );
      }
    });

    if (!canvas) return;
    anyCanvas = true;

    const panels = (chapter.panels && typeof chapter.panels === 'object' ? chapter.panels : {}) as Record<string, unknown>;
    const placements = (canvas.placements && typeof canvas.placements === 'object' ? canvas.placements : {}) as Record<string, unknown>;
    const placementIds = Object.keys(placements);

    // Error: every placement key must be an existing panel of this chapter
    for (const id of placementIds) {
      if (!(id in panels)) {
        errors.push({
          path: `/chapters/${ci}/canvas/placements/${id}`,
          message: `placement references unknown panel "${id}" (not in this chapter's panels)`,
          keyword: 'canvas-reference',
        });
      }
    }

    // Warning: reachable panels without a placement
    if (graph) {
      const reachable = collectReachablePanels(graph, edges);
      const unplaced = [...reachable].filter((id) => id in panels && !(id in placements));
      if (unplaced.length > 0) {
        warnings.push(
          `/chapters/${ci}/canvas: ${unplaced.length} reachable panel(s) without a placement (${unplaced.slice(0, 5).join(', ')}${unplaced.length > 5 ? ', …' : ''}) — players lay these out heuristically.`
        );
      }
    }

    // Warning: performance budget
    if (placementIds.length > CANVAS_PANEL_BUDGET) {
      warnings.push(
        `/chapters/${ci}/canvas: ${placementIds.length} placed panels exceed the tested budget of ${CANVAS_PANEL_BUDGET} — expect degraded performance on low-end devices; consider splitting the chapter.`
      );
    }
  });

  // Warning: canvasView enabled but no chapter has a canvas (or vice versa)
  const settings = m.settings as Record<string, unknown> | undefined;
  const presets = (settings?.outputPresets ?? {}) as Record<string, Record<string, unknown>>;
  const anyCanvasView = Object.values(presets).some((p) => p && p.canvasView === true);
  if (anyCanvasView && !anyCanvas) {
    warnings.push('settings.outputPresets enables canvasView, but no chapter defines a canvas — canvas view will never activate.');
  }
  if (anyCanvas && !anyCanvasView) {
    warnings.push('A chapter defines a canvas, but no output preset enables canvasView — players will always fall back to panel view.');
  }
}

/** Panels reachable from the graph entry by following edges (both endpoints count as touched). */
function collectReachablePanels(graph: Record<string, unknown>, edges: Record<string, unknown>[]): Set<string> {
  const entries = Array.isArray(graph.entry) ? (graph.entry as string[]) : typeof graph.entry === 'string' ? [graph.entry] : [];
  const out = new Map<string, string[]>();
  for (const edge of edges) {
    const from = edge?.from as string | undefined;
    const to = edge?.to as string | undefined;
    if (typeof from !== 'string' || typeof to !== 'string') continue;
    const targets = out.get(from) || [];
    targets.push(to);
    out.set(from, targets);
  }
  const reachable = new Set<string>();
  const queue = [...entries];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const next of out.get(id) || []) queue.push(next);
  }
  return reachable;
}
