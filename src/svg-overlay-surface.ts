import {
  normalizeInlineAppearance,
  type BubbleInlineAppearance,
} from "./inline-appearance.js";
import { actorRelativeBubbleCenter } from "./actor-transform.js";
import { speakerTailTarget } from "./speaker-tail.js";
import {
  bubbleBodyCenterOffset,
  bubbleBodySizeForContent,
  renderBubbleSvg,
} from "./bubble-svg.js";
import {
  BubbleCompositionError,
  type BubbleAssetTarget,
  type BubbleImageCapability,
  type BubbleLayer,
  type BubbleKind,
  type BubbleMotionInput,
  type BubbleScheduler,
  type BubbleStyle,
  type BubbleSurface,
  type BubbleFigureAttachment,
  type BubbleSurfaceTargets,
  type BubbleTextCapability,
  type BubbleVisualStyle,
} from "./composition.js";
import type { BubbleContent } from "./content-run.js";
import {
  bubbleDirectionVector,
  type BubbleDirectionName,
} from "./placement.js";
import {
  clampMotionProgress,
  easeMotionProgress,
  runMotionTimeline,
} from "./surface-motion.js";
import {
  positionScratchBubble,
  renderScratchBubbleSvg,
  scratchBubbleMetrics,
  type ScratchBubbleTextLayout,
} from "./scratch-default.js";

const svgNamespace = "http://www.w3.org/2000/svg";
const xmlNamespace = "http://www.w3.org/XML/1998/namespace";
const portraitBoxSize = 96;
const indicatorBoxSize = 18;
const contentGap = 8;
const bubblePadding = 24;
const stageSafeMargin = 16;
const overlayTextTargetMarker = Symbol("BubbleSvgOverlayTextTarget");
const overlayImageTargetMarker = Symbol("BubbleSvgOverlayImageTarget");
let overlaySurfaceSequence = 0;

export type BubbleRenderBackend = "scratch-render" | "svg-overlay";
export type BubbleOverlayUnsupportedBehavior = "error" | "fallback";
export const bubbleRenderBackends = Object.freeze([
  "scratch-render",
  "svg-overlay",
] as const);
export const defaultBubbleRenderBackend: BubbleRenderBackend = "svg-overlay";
export const defaultBubbleOverlayUnsupportedBehavior: BubbleOverlayUnsupportedBehavior =
  "error";

export interface BubbleSvgOverlayTextLine {
  /** Optional baseline relative to the center of the text layout. */
  readonly baseline?: number;
  readonly text: string;
  /** Optional x coordinate relative to the center of the text layout. */
  readonly x?: number;
}

export interface BubbleSvgOverlayTextLayout {
  readonly alignment: "center" | "left" | "right";
  readonly backgroundColor?: string;
  readonly backgroundCornerRadius?: number;
  readonly fill: string;
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontStyle?: "normal" | "italic";
  readonly fontWeight?: "normal" | "bold" | number;
  readonly height: number;
  readonly lineHeight: number;
  readonly lines: readonly (string | BubbleSvgOverlayTextLine)[];
  readonly preserveWhitespace?: boolean;
  readonly width: number;
}

/** A run of plain text placed by a rich layout. */
export interface BubbleSvgOverlayRichTextTextFragment {
  readonly appearance?: BubbleInlineAppearance;
  /** Baseline relative to the center of the text layout. */
  readonly baseline: number;
  readonly text: string;
  readonly type: "text";
  /** Start x coordinate relative to the center of the text layout. */
  readonly x: number;
}

/** One glyph group of a ruby fragment: its base or its reading. */
export interface BubbleSvgOverlayRichTextGlyph {
  /** Baseline relative to the center of the text layout. */
  readonly baseline: number;
  readonly fontSize: number;
  readonly text: string;
  /** Start x coordinate relative to the center of the text layout. */
  readonly x: number;
}

/** A ruby annotation: the base sits on the line and the reading above it. */
export interface BubbleSvgOverlayRichTextRubyFragment {
  readonly base: BubbleSvgOverlayRichTextGlyph;
  readonly reading: BubbleSvgOverlayRichTextGlyph;
  readonly type: "ruby";
}

export type BubbleSvgOverlayRichTextFragment =
  BubbleSvgOverlayRichTextRubyFragment | BubbleSvgOverlayRichTextTextFragment;

export interface BubbleSvgOverlayRichTextLine {
  readonly fragments: readonly BubbleSvgOverlayRichTextFragment[];
}

/**
 * A laid-out content run sequence. Style fields match the plain layout; the
 * width and height include the vertical room ruby readings need.
 */
export interface BubbleSvgOverlayRichTextLayout extends Omit<
  BubbleSvgOverlayTextLayout,
  "lines"
> {
  readonly lines: readonly BubbleSvgOverlayRichTextLine[];
}

export interface BubbleSvgOverlayTextCapability {
  layoutText(
    input: Readonly<{
      nativeSize: Readonly<{ height: number; width: number }>;
      styleName: string;
      text: string;
    }>,
  ): BubbleSvgOverlayTextLayout;
  measureText?(
    input: Readonly<{
      nativeSize: Readonly<{ height: number; width: number }>;
      styleName: string;
      text: string;
    }>,
  ): number;
  /**
   * Optional rich layout for content runs. Without it the overlay renders
   * plain text only, and ruby content fails with BUBBLE-COMPOSITION-007.
   */
  layoutRichText?(
    input: Readonly<{
      maxWidth?: number;
      nativeSize: Readonly<{ height: number; width: number }>;
      runs: BubbleContent;
      styleName: string;
    }>,
  ): BubbleSvgOverlayRichTextLayout;
}

export interface BubbleSvgOverlayImageResource {
  readonly height: number;
  readonly mimeType: string;
  /** A capability-owned blob URL or an approved raster data URL. */
  readonly src: string;
  /** Required when mimeType is image/svg+xml; the provider owns sanitizing bytes. */
  readonly svgSecurity?: "sanitized";
  readonly width: number;
  /** Required for blob URLs and called on replacement and disposal. */
  readonly release?: () => void | Promise<void>;
}

export interface BubbleSvgOverlayImageCapability {
  getMimeType(name: unknown): string;
  isRegistered(name: unknown): boolean;
  resolveImage(
    name: unknown,
  ): BubbleSvgOverlayImageResource | Promise<BubbleSvgOverlayImageResource>;
}

export interface BubbleSvgOverlayRenderer {
  addOverlay(element: Element, mode?: string): unknown;
  getNativeSize(): unknown;
  removeOverlay(element: Element): void;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  off?(event: string, listener: (...args: unknown[]) => void): void;
}

export interface BubbleSvgOverlayActor {
  readonly id: string;
  readonly isStage: boolean;
  readonly visible?: boolean;
  readonly x?: number;
  readonly y?: number;
  getBoundsForBubble?(): {
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
    readonly top: number;
  };
  onTargetVisualChange?: ((target?: BubbleSvgOverlayActor) => void) | null;
}

interface DrawableSize {
  readonly height: number;
  readonly width: number;
}

interface TextSize extends DrawableSize {
  readonly lastLineOffset: number;
}

function measureTextBlock(
  layout: BubbleSvgOverlayTextLayout | BubbleSvgOverlayRichTextLayout,
): TextSize {
  const { width, height, lines, lineHeight } = layout;
  // A ruby reading can increase the height of an individual line.
  const last = lines.at(-1);
  let lastLineOffset = (Math.max(0, lines.length - 1) * lineHeight) / 2;
  if (last && typeof last !== "string") {
    if ("fragments" in last) {
      const fragment = last.fragments.at(-1);
      const base = fragment?.type === "ruby" ? fragment.base : fragment;
      if (base) lastLineOffset = base.baseline - layout.fontSize / 2;
    } else if (last.baseline !== undefined) {
      lastLineOffset = last.baseline - layout.fontSize / 2;
    }
  }
  return { width, height, lastLineOffset };
}

interface BubbleSvgOverlayTextTarget {
  readonly [overlayTextTargetMarker]: true;
  readonly group: SVGGElement;
  captureLayout(): void;
  clear(): void;
  clearCapturedLayout(): void;
  getReservedHorizontalOffset(): number;
  getCapturedSize(): TextSize | undefined;
  getSize(): TextSize;
  refresh(): void;
  render(
    layout: BubbleSvgOverlayTextLayout,
    layoutProvider?: () => BubbleSvgOverlayTextLayout,
  ): void;
  renderRich(
    layout: BubbleSvgOverlayRichTextLayout,
    layoutProvider?: () => BubbleSvgOverlayRichTextLayout,
  ): void;
}

interface BubbleSvgOverlayImageTarget extends BubbleAssetTarget {
  readonly [overlayImageTargetMarker]: true;
  readonly group: SVGGElement;
  applyResource(resource: BubbleSvgOverlayImageResource): Promise<void>;
  getSize(): DrawableSize;
  release(): Promise<void>;
  setDisplaySize(size: DrawableSize): void;
  setVisible(visible: boolean): void;
}

export interface BubbleSvgOverlaySurfaceManager {
  readonly document: Document;
  readonly renderer: BubbleSvgOverlayRenderer;
  acquire(group: SVGGElement): void;
  release(group: SVGGElement): void;
  setInteractive(group: SVGGElement, interactive: boolean): void;
  updateNativeSize(): Readonly<{ height: number; width: number }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNativeSize(
  renderer: Pick<BubbleSvgOverlayRenderer, "getNativeSize">,
): Readonly<{ height: number; width: number }> {
  const raw = renderer.getNativeSize();
  const width = Array.isArray(raw) ? Number(raw[0]) : Number.NaN;
  const height = Array.isArray(raw) ? Number(raw[1]) : Number.NaN;
  return Object.freeze({
    width: width > 0 ? width : 480,
    height: height > 0 ? height : 360,
  });
}

function requireFiniteDimension(value: unknown, label: string): number {
  const result = Number(value);
  if (!Number.isFinite(result) || result <= 0) {
    throw new TypeError(`${label} must be a positive finite number.`);
  }
  return result;
}

function requireSafeColor(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 128) {
    throw new TypeError(`${label} must be a non-empty color string.`);
  }
  if (/url\s*\(|[<>;]/iu.test(value)) {
    throw new TypeError(`${label} contains a disallowed SVG value.`);
  }
  return value;
}

function requireSafeFontFamily(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    /url\s*\(|[<>{};]/iu.test(value)
  ) {
    throw new TypeError("SVG overlay fontFamily is invalid.");
  }
  return value;
}

function normalizeTextLayout(value: unknown): BubbleSvgOverlayTextLayout {
  if (!isRecord(value) || !Array.isArray(value.lines)) {
    throw new TypeError("SVG overlay text layout is invalid.");
  }
  const alignment = value.alignment;
  if (alignment !== "left" && alignment !== "center" && alignment !== "right") {
    throw new TypeError("SVG overlay text alignment is invalid.");
  }
  const fontStyle = value.fontStyle;
  if (
    fontStyle !== undefined &&
    fontStyle !== "normal" &&
    fontStyle !== "italic"
  ) {
    throw new TypeError("SVG overlay fontStyle is invalid.");
  }
  const fontWeight = value.fontWeight;
  if (
    fontWeight !== undefined &&
    fontWeight !== "normal" &&
    fontWeight !== "bold" &&
    (!Number.isFinite(fontWeight) ||
      Number(fontWeight) < 1 ||
      Number(fontWeight) > 1000)
  ) {
    throw new TypeError("SVG overlay fontWeight is invalid.");
  }
  const lines = Object.freeze(
    value.lines.map((line) => {
      if (typeof line === "string") return line;
      if (!isRecord(line) || typeof line.text !== "string") {
        throw new TypeError(
          "SVG overlay text lines must be strings or positioned line records.",
        );
      }
      const hasX = line.x !== undefined;
      const hasBaseline = line.baseline !== undefined;
      if (hasX !== hasBaseline) {
        throw new TypeError(
          "SVG overlay positioned text lines require both x and baseline.",
        );
      }
      if (
        hasX &&
        (!Number.isFinite(line.x) || !Number.isFinite(line.baseline))
      ) {
        throw new TypeError(
          "SVG overlay text line coordinates must be finite numbers.",
        );
      }
      return Object.freeze({
        text: line.text,
        ...(hasX ? { x: Number(line.x), baseline: Number(line.baseline) } : {}),
      });
    }),
  );
  const backgroundColor =
    value.backgroundColor === undefined
      ? undefined
      : requireSafeColor(value.backgroundColor, "SVG overlay backgroundColor");
  const backgroundCornerRadius =
    value.backgroundCornerRadius === undefined
      ? undefined
      : Number(value.backgroundCornerRadius);
  if (
    backgroundCornerRadius !== undefined &&
    (!Number.isFinite(backgroundCornerRadius) || backgroundCornerRadius < 0)
  ) {
    throw new TypeError(
      "SVG overlay backgroundCornerRadius must be a non-negative finite number.",
    );
  }
  const preserveWhitespace = value.preserveWhitespace;
  if (
    preserveWhitespace !== undefined &&
    typeof preserveWhitespace !== "boolean"
  ) {
    throw new TypeError("SVG overlay preserveWhitespace must be a boolean.");
  }
  return Object.freeze({
    alignment,
    fill: requireSafeColor(value.fill, "SVG overlay text fill"),
    fontFamily: requireSafeFontFamily(value.fontFamily),
    fontSize: requireFiniteDimension(value.fontSize, "SVG overlay fontSize"),
    height: requireFiniteDimension(value.height, "SVG overlay text height"),
    lineHeight: requireFiniteDimension(
      value.lineHeight,
      "SVG overlay lineHeight",
    ),
    lines,
    width: requireFiniteDimension(value.width, "SVG overlay text width"),
    ...(backgroundColor === undefined ? {} : { backgroundColor }),
    ...(backgroundCornerRadius === undefined ? {} : { backgroundCornerRadius }),
    ...(fontStyle === undefined ? {} : { fontStyle }),
    ...(fontWeight === undefined
      ? {}
      : { fontWeight: fontWeight as "normal" | "bold" | number }),
    ...(preserveWhitespace === undefined ? {} : { preserveWhitespace }),
  });
}

function requireFiniteCoordinate(value: unknown, label: string): number {
  const result = Number(value);
  if (typeof value !== "number" || !Number.isFinite(result)) {
    throw new TypeError(`${label} must be a finite number.`);
  }
  return result;
}

function normalizeRichTextGlyph(
  value: unknown,
  label: string,
): BubbleSvgOverlayRichTextGlyph {
  if (!isRecord(value) || typeof value.text !== "string") {
    throw new TypeError(`SVG overlay ruby ${label} is invalid.`);
  }
  return Object.freeze({
    baseline: requireFiniteCoordinate(
      value.baseline,
      `SVG overlay ruby ${label} baseline`,
    ),
    fontSize: requireFiniteDimension(
      value.fontSize,
      `SVG overlay ruby ${label} fontSize`,
    ),
    text: value.text,
    x: requireFiniteCoordinate(value.x, `SVG overlay ruby ${label} x`),
  });
}

function normalizeRichTextFragment(
  value: unknown,
): BubbleSvgOverlayRichTextFragment {
  if (!isRecord(value)) {
    throw new TypeError("SVG overlay rich text fragment is invalid.");
  }
  if (value.type === "text") {
    if (typeof value.text !== "string") {
      throw new TypeError("SVG overlay rich text fragment text is invalid.");
    }
    const appearance = normalizeInlineAppearance(value.appearance);
    return Object.freeze({
      ...(appearance === undefined ? {} : { appearance }),
      baseline: requireFiniteCoordinate(
        value.baseline,
        "SVG overlay rich text fragment baseline",
      ),
      text: value.text,
      type: "text" as const,
      x: requireFiniteCoordinate(value.x, "SVG overlay rich text fragment x"),
    });
  }
  if (value.type === "ruby") {
    return Object.freeze({
      base: normalizeRichTextGlyph(value.base, "base"),
      reading: normalizeRichTextGlyph(value.reading, "reading"),
      type: "ruby" as const,
    });
  }
  throw new TypeError(
    "SVG overlay rich text fragment type must be text or ruby.",
  );
}

function normalizeRichTextLayout(
  value: unknown,
): BubbleSvgOverlayRichTextLayout {
  if (!isRecord(value) || !Array.isArray(value.lines)) {
    throw new TypeError("SVG overlay rich text layout is invalid.");
  }
  // Style fields share the plain layout's validation.
  const { lines: _plainLines, ...style } = normalizeTextLayout({
    ...value,
    lines: [],
  });
  void _plainLines;
  const lines = Object.freeze(
    value.lines.map((line: unknown) => {
      if (!isRecord(line) || !Array.isArray(line.fragments)) {
        throw new TypeError("SVG overlay rich text line is invalid.");
      }
      return Object.freeze({
        fragments: Object.freeze(
          line.fragments.map((fragment: unknown) =>
            normalizeRichTextFragment(fragment),
          ),
        ),
      });
    }),
  );
  return Object.freeze({ ...style, lines });
}

type BubbleSvgOverlayRenderedText =
  | Readonly<{ kind: "plain"; layout: BubbleSvgOverlayTextLayout }>
  | Readonly<{ kind: "rich"; layout: BubbleSvgOverlayRichTextLayout }>;

function normalizeRenderedText(
  value: BubbleSvgOverlayRenderedText,
): BubbleSvgOverlayRenderedText {
  return value.kind === "rich"
    ? Object.freeze({
        kind: "rich" as const,
        layout: normalizeRichTextLayout(value.layout),
      })
    : Object.freeze({
        kind: "plain" as const,
        layout: normalizeTextLayout(value.layout),
      });
}

function createTextTarget(
  document: Document,
  group: SVGGElement,
): BubbleSvgOverlayTextTarget {
  let size: TextSize = { width: 180, height: 48, lastLineOffset: 0 };
  let alignment: BubbleSvgOverlayTextLayout["alignment"] = "center";
  let layoutProvider: (() => BubbleSvgOverlayRenderedText) | undefined;
  let capturedLayoutProvider: (() => BubbleSvgOverlayRenderedText) | undefined;
  let capturedSize: TextSize | undefined;

  const createBackground = (
    layout: Omit<BubbleSvgOverlayTextLayout, "lines">,
  ): SVGElement | undefined => {
    if (
      layout.backgroundColor === undefined ||
      layout.backgroundColor === "transparent"
    ) {
      return undefined;
    }
    const background = document.createElementNS(svgNamespace, "rect");
    background.setAttribute("x", String(-layout.width / 2));
    background.setAttribute("y", String(-layout.height / 2));
    background.setAttribute("width", String(layout.width));
    background.setAttribute("height", String(layout.height));
    background.setAttribute("fill", layout.backgroundColor);
    if (layout.backgroundCornerRadius !== undefined) {
      background.setAttribute("rx", String(layout.backgroundCornerRadius));
    }
    return background;
  };

  const createTextElement = (
    layout: Omit<BubbleSvgOverlayTextLayout, "lines">,
    anchor: "end" | "middle" | "start",
  ): SVGElement => {
    const text = document.createElementNS(svgNamespace, "text");
    text.setAttribute("text-anchor", anchor);
    text.setAttribute("fill", layout.fill);
    text.setAttribute("font-family", layout.fontFamily);
    text.setAttribute("font-size", String(layout.fontSize));
    if (layout.preserveWhitespace !== false) {
      text.setAttributeNS(xmlNamespace, "xml:space", "preserve");
    }
    if (layout.fontStyle !== undefined)
      text.setAttribute("font-style", layout.fontStyle);
    if (layout.fontWeight !== undefined)
      text.setAttribute("font-weight", String(layout.fontWeight));
    return text;
  };

  /**
   * Fragments carry absolute positions, so every tspan is start-anchored. A
   * ruby fragment draws its reading before its base; both always come from
   * the same fragment, so a reading never appears without its whole base.
   */
  const applyRichLayout = (layout: BubbleSvgOverlayRichTextLayout): void => {
    const children: SVGElement[] = [];
    const background = createBackground(layout);
    if (background !== undefined) children.push(background);
    const text = createTextElement(layout, "start");
    const appendTspan = (
      content: string,
      x: number,
      baseline: number,
      fontSize?: number,
      rubyPart?: "base" | "reading",
      appearance?: BubbleInlineAppearance,
    ): void => {
      const tspan = document.createElementNS(svgNamespace, "tspan");
      tspan.setAttribute("x", String(x));
      tspan.setAttribute("y", String(baseline));
      if (fontSize !== undefined)
        tspan.setAttribute("font-size", String(fontSize));
      if (rubyPart !== undefined)
        tspan.setAttribute("data-bubble-ruby", rubyPart);
      if (appearance?.color) tspan.setAttribute("fill", appearance.color);
      if (appearance?.fontWeight)
        tspan.setAttribute("font-weight", appearance.fontWeight);
      tspan.textContent = content;
      text.appendChild(tspan);
    };
    for (const line of layout.lines) {
      for (const fragment of line.fragments) {
        if (fragment.type === "text") {
          appendTspan(
            fragment.text,
            fragment.x,
            fragment.baseline,
            undefined,
            undefined,
            fragment.appearance,
          );
          continue;
        }
        const { base, reading } = fragment;
        appendTspan(
          reading.text,
          reading.x,
          reading.baseline,
          reading.fontSize,
          "reading",
        );
        appendTspan(base.text, base.x, base.baseline, base.fontSize, "base");
      }
    }
    children.push(text);
    group.replaceChildren(...children);
    size = measureTextBlock(layout);
    alignment = layout.alignment;
  };

  const applyLayout = (layoutInput: BubbleSvgOverlayTextLayout): void => {
    const layout = normalizeTextLayout(layoutInput);
    const children: SVGElement[] = [];
    const background = createBackground(layout);
    if (background !== undefined) children.push(background);
    const anchor =
      layout.alignment === "left"
        ? "start"
        : layout.alignment === "right"
          ? "end"
          : "middle";
    const x =
      layout.alignment === "left"
        ? -layout.width / 2
        : layout.alignment === "right"
          ? layout.width / 2
          : 0;
    const text = createTextElement(layout, anchor);
    const contentHeight = Math.max(
      layout.fontSize,
      (layout.lines.length - 1) * layout.lineHeight + layout.fontSize,
    );
    const firstBaseline = -contentHeight / 2 + layout.fontSize;
    layout.lines.forEach((line, index) => {
      const tspan = document.createElementNS(svgNamespace, "tspan");
      const positionedLine = typeof line === "string" ? undefined : line;
      tspan.setAttribute("x", String(positionedLine?.x ?? x));
      tspan.setAttribute(
        "y",
        String(
          positionedLine?.baseline ?? firstBaseline + index * layout.lineHeight,
        ),
      );
      tspan.textContent = typeof line === "string" ? line : line.text;
      text.appendChild(tspan);
    });
    children.push(text);
    group.replaceChildren(...children);
    size = measureTextBlock(layout);
    alignment = layout.alignment;
  };

  const applyRendered = (rendered: BubbleSvgOverlayRenderedText): void => {
    if (rendered.kind === "rich") {
      applyRichLayout(normalizeRichTextLayout(rendered.layout));
      return;
    }
    applyLayout(rendered.layout);
  };

  const plainProvider = (
    provider: (() => BubbleSvgOverlayTextLayout) | undefined,
  ): (() => BubbleSvgOverlayRenderedText) | undefined =>
    provider === undefined
      ? undefined
      : () => ({ kind: "plain", layout: provider() });

  return Object.freeze({
    [overlayTextTargetMarker]: true as const,
    group,
    captureLayout(): void {
      capturedLayoutProvider = layoutProvider;
      capturedSize = { ...size };
    },
    clear(): void {
      group.replaceChildren();
      size = { width: 180, height: 48, lastLineOffset: 0 };
      layoutProvider = undefined;
      capturedLayoutProvider = undefined;
      capturedSize = undefined;
    },
    clearCapturedLayout(): void {
      capturedLayoutProvider = undefined;
      capturedSize = undefined;
    },
    getReservedHorizontalOffset(): number {
      if (capturedSize === undefined || alignment === "center") return 0;
      // The visible layout has its own center. Align its edge to the reserved layout.
      const halfWidthDifference = (capturedSize.width - size.width) / 2;
      return alignment === "left" ? -halfWidthDifference : halfWidthDifference;
    },
    getCapturedSize(): TextSize | undefined {
      return capturedSize;
    },
    getSize(): TextSize {
      return size;
    },
    refresh(): void {
      if (capturedLayoutProvider !== undefined) {
        const { layout: capturedLayout } = normalizeRenderedText(
          capturedLayoutProvider(),
        );
        capturedSize = measureTextBlock(capturedLayout);
      }
      if (layoutProvider !== undefined) applyRendered(layoutProvider());
    },
    render(
      layout: BubbleSvgOverlayTextLayout,
      nextLayoutProvider?: () => BubbleSvgOverlayTextLayout,
    ): void {
      layoutProvider = plainProvider(nextLayoutProvider);
      applyLayout(layout);
    },
    renderRich(
      layout: BubbleSvgOverlayRichTextLayout,
      nextLayoutProvider?: () => BubbleSvgOverlayRichTextLayout,
    ): void {
      layoutProvider =
        nextLayoutProvider === undefined
          ? undefined
          : () => ({ kind: "rich", layout: nextLayoutProvider() });
      applyRichLayout(normalizeRichTextLayout(layout));
    },
  });
}

function requireTextTarget(value: unknown): BubbleSvgOverlayTextTarget {
  const candidate = value as Partial<BubbleSvgOverlayTextTarget> | null;
  if (candidate?.[overlayTextTargetMarker] !== true) {
    throw new TypeError("SVG overlay text target is invalid.");
  }
  return candidate as BubbleSvgOverlayTextTarget;
}

export function createSvgOverlayTextAdapter(
  capabilityInput: BubbleSvgOverlayTextCapability,
  renderer: Pick<BubbleSvgOverlayRenderer, "getNativeSize">,
): BubbleTextCapability {
  if (
    !isRecord(capabilityInput) ||
    typeof capabilityInput.layoutText !== "function"
  ) {
    throw new TypeError(
      "SVG overlay backend requires a text layout capability.",
    );
  }
  const capability = capabilityInput;
  const adapter: BubbleTextCapability = {
    setText({
      styleName,
      target,
      text,
    }: Parameters<BubbleTextCapability["setText"]>[0]): void {
      const overlayTarget = requireTextTarget(target);
      const layoutProvider = (): BubbleSvgOverlayTextLayout =>
        capability.layoutText({
          nativeSize: readNativeSize(renderer),
          styleName,
          text,
        });
      overlayTarget.render(layoutProvider(), layoutProvider);
    },
    releaseTarget(
      target: Parameters<BubbleTextCapability["releaseTarget"]>[0],
    ): void {
      requireTextTarget(target).clear();
    },
    measureText({
      styleName,
      text,
    }: Parameters<
      NonNullable<BubbleTextCapability["measureText"]>
    >[0]): number {
      const nativeSize = readNativeSize(renderer);
      const measured =
        capability.measureText?.({ nativeSize, styleName, text }) ??
        capability.layoutText({ nativeSize, styleName, text }).width;
      return requireFiniteDimension(
        measured,
        "SVG overlay measured text width",
      );
    },
    /**
     * Ruby needs a rich layout. A capability without one fails here rather
     * than drawing the base text and dropping the reading.
     */
    setRichText({
      maxWidth,
      runs,
      styleName,
      target,
    }: Parameters<NonNullable<BubbleTextCapability["setRichText"]>>[0]): void {
      const overlayTarget = requireTextTarget(target);
      const layoutRichText = requireOverlayRichLayout(capability);
      const layoutProvider = (): BubbleSvgOverlayRichTextLayout =>
        layoutRichText({
          nativeSize: readNativeSize(renderer),
          runs,
          styleName,
          ...(maxWidth === undefined ? {} : { maxWidth }),
        });
      overlayTarget.renderRich(layoutProvider(), layoutProvider);
    },
  };
  if (typeof capability.layoutRichText === "function") {
    adapter.measureRichText = ({ maxWidth, runs, styleName }): number =>
      requireFiniteDimension(
        requireOverlayRichLayout(capability)({
          nativeSize: readNativeSize(renderer),
          runs,
          styleName,
          ...(maxWidth === undefined ? {} : { maxWidth }),
        }).width,
        "SVG overlay measured rich text width",
      );
  }
  return Object.freeze(adapter);
}

function requireOverlayRichLayout(
  capability: BubbleSvgOverlayTextCapability,
): NonNullable<BubbleSvgOverlayTextCapability["layoutRichText"]> {
  const layoutRichText = capability.layoutRichText;
  if (typeof layoutRichText !== "function") {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-007",
      "Bubble ruby content on the SVG overlay requires the overlay text capability layoutRichText method.",
    );
  }
  return (input) => layoutRichText.call(capability, input);
}

function isSafeImageSource(resource: BubbleSvgOverlayImageResource): boolean {
  const supportedMimeTypes = new Set([
    "image/avif",
    "image/gif",
    "image/jpeg",
    "image/png",
    "image/svg+xml",
    "image/webp",
  ]);
  if (!supportedMimeTypes.has(resource.mimeType.toLowerCase())) return false;
  if (
    resource.mimeType.toLowerCase() === "image/svg+xml" &&
    resource.svgSecurity !== "sanitized"
  ) {
    return false;
  }
  if (resource.src.startsWith("blob:"))
    return typeof resource.release === "function";
  return /^data:image\/(?:avif|gif|jpeg|png|webp);base64,/iu.test(resource.src);
}

async function releaseImageResource(
  resource: BubbleSvgOverlayImageResource | undefined,
): Promise<void> {
  await resource?.release?.();
}

function createImageTarget(
  document: Document,
  id: string,
  group: SVGGElement,
): BubbleSvgOverlayImageTarget {
  const image = document.createElementNS(svgNamespace, "image");
  image.setAttribute("preserveAspectRatio", "xMidYMid meet");
  group.appendChild(image);
  let resource: BubbleSvgOverlayImageResource | undefined;
  let displaySize: DrawableSize = { width: 1, height: 1 };
  let resourceGeneration = 0;

  const applyDisplaySize = (): void => {
    image.setAttribute("x", String(-displaySize.width / 2));
    image.setAttribute("y", String(-displaySize.height / 2));
    image.setAttribute("width", String(displaySize.width));
    image.setAttribute("height", String(displaySize.height));
  };
  applyDisplaySize();

  return Object.freeze({
    id,
    isStage: false,
    [overlayImageTargetMarker]: true as const,
    group,
    async applyResource(
      nextResource: BubbleSvgOverlayImageResource,
    ): Promise<void> {
      const generation = resourceGeneration + 1;
      resourceGeneration = generation;
      try {
        requireFiniteDimension(nextResource.width, "SVG overlay image width");
        requireFiniteDimension(nextResource.height, "SVG overlay image height");
        if (
          typeof nextResource.mimeType !== "string" ||
          !nextResource.mimeType.startsWith("image/") ||
          typeof nextResource.src !== "string" ||
          !isSafeImageSource(nextResource)
        ) {
          throw new TypeError(
            "SVG overlay image resources must use a supported MIME type, a releasable blob URL or approved raster data URL, and sanitized SVG metadata when applicable.",
          );
        }
      } catch (error) {
        await releaseImageResource(nextResource);
        throw error;
      }
      if (generation !== resourceGeneration) {
        await releaseImageResource(nextResource);
        return;
      }
      const previous = resource;
      resource = nextResource;
      image.setAttribute("href", nextResource.src);
      await releaseImageResource(previous);
    },
    getSize(): DrawableSize {
      return resource
        ? { width: resource.width, height: resource.height }
        : { width: 1, height: 1 };
    },
    async release(): Promise<void> {
      resourceGeneration += 1;
      const previous = resource;
      resource = undefined;
      image.removeAttribute("href");
      await releaseImageResource(previous);
    },
    setDisplaySize(nextSize: DrawableSize): void {
      displaySize = nextSize;
      applyDisplaySize();
    },
    setVisible(visible: boolean): void {
      group.setAttribute("visibility", visible ? "visible" : "hidden");
    },
  });
}

function requireImageTarget(value: unknown): BubbleSvgOverlayImageTarget {
  const candidate = value as Partial<BubbleSvgOverlayImageTarget> | null;
  if (candidate?.[overlayImageTargetMarker] !== true) {
    throw new TypeError("SVG overlay image target is invalid.");
  }
  return candidate as BubbleSvgOverlayImageTarget;
}

export function createSvgOverlayImageAdapter(
  capabilityInput: BubbleSvgOverlayImageCapability,
): BubbleImageCapability {
  if (
    !isRecord(capabilityInput) ||
    typeof capabilityInput.isRegistered !== "function" ||
    typeof capabilityInput.getMimeType !== "function" ||
    typeof capabilityInput.resolveImage !== "function"
  ) {
    throw new TypeError("SVG overlay image capability is invalid.");
  }
  const capability = capabilityInput;
  const adapter: BubbleImageCapability = {
    isRegistered(name: unknown): boolean {
      return capability.isRegistered(name);
    },
    getMimeType(name: unknown): string {
      return capability.getMimeType(name);
    },
    async applyToTarget(
      name: unknown,
      target: BubbleAssetTarget,
    ): Promise<void> {
      await requireImageTarget(target).applyResource(
        await capability.resolveImage(name),
      );
    },
  };
  return Object.freeze(adapter);
}

export function createSvgOverlaySurfaceManager(
  renderer: BubbleSvgOverlayRenderer,
  documentInput: Document,
): BubbleSvgOverlaySurfaceManager {
  const root = documentInput.createElementNS(svgNamespace, "svg");
  root.setAttribute("xmlns", svgNamespace);
  root.setAttribute("aria-hidden", "true");
  root.setAttribute("focusable", "false");
  root.setAttribute("data-bubble-render-backend", "svg-overlay");
  root.style.display = "block";
  root.style.overflow = "hidden";
  root.style.pointerEvents = "none";
  const groups = new Set<SVGGElement>();
  const interactiveGroups = new Set<SVGGElement>();
  const updateAccessibility = () =>
    root.setAttribute("aria-hidden", interactiveGroups.size ? "false" : "true");
  let attached = false;

  const updateNativeSize = (): Readonly<{ height: number; width: number }> => {
    const size = readNativeSize(renderer);
    root.setAttribute("width", String(size.width));
    root.setAttribute("height", String(size.height));
    root.setAttribute("viewBox", `0 0 ${size.width} ${size.height}`);
    return size;
  };

  return Object.freeze({
    document: documentInput,
    renderer,
    acquire(group: SVGGElement): void {
      if (groups.has(group)) return;
      updateNativeSize();
      if (!attached) {
        try {
          renderer.addOverlay(root, "scale");
          attached = true;
        } catch (error) {
          renderer.removeOverlay(root);
          throw error;
        }
      }
      root.appendChild(group);
      groups.add(group);
    },
    setInteractive(group: SVGGElement, interactive: boolean) {
      if (interactive) interactiveGroups.add(group);
      else interactiveGroups.delete(group);
      updateAccessibility();
    },
    release(group: SVGGElement): void {
      interactiveGroups.delete(group);
      updateAccessibility();
      if (!groups.delete(group)) return;
      group.remove();
      if (groups.size === 0 && attached) {
        renderer.removeOverlay(root);
        attached = false;
      }
    },
    updateNativeSize,
  });
}

function targetBounds(target: BubbleSvgOverlayActor) {
  try {
    const bounds = target.getBoundsForBubble?.();
    if (
      bounds &&
      [bounds.bottom, bounds.left, bounds.right, bounds.top].every((value) =>
        Number.isFinite(value),
      )
    ) {
      return bounds;
    }
  } catch {
    // Fall back to the actor position when the host cannot calculate bounds.
  }
  const x = Number.isFinite(target.x) ? Number(target.x) : 0;
  const y = Number.isFinite(target.y) ? Number(target.y) : 0;
  return { bottom: y, left: x, right: x, top: y };
}

function clamp(value: number, minimum: number, maximum: number): number {
  if (maximum < minimum) return (minimum + maximum) / 2;
  return Math.min(maximum, Math.max(minimum, value));
}

function tailDirectionForPlacement(
  direction: BubbleDirectionName | number,
): number {
  const vector = bubbleDirectionVector(direction);
  const degrees = (Math.atan2(-vector.x, -vector.y) * 180) / Math.PI;
  return ((degrees % 360) + 360) % 360;
}

const allowedBodyElements = new Set([
  "circle",
  "g",
  "path",
  "rect",
  "text",
  "title",
]);
const allowedBodyAttributes = new Set([
  "cx",
  "cy",
  "d",
  "data-boolean-operation",
  "data-tail-base-on-border",
  "fill",
  "fill-rule",
  "font-family",
  "font-size",
  "height",
  "opacity",
  "paint-order",
  "r",
  "rx",
  "stroke",
  "stroke-dasharray",
  "stroke-linejoin",
  "stroke-width",
  "transform",
  "width",
  "xml:space",
  "x",
  "y",
]);

function copyAllowedBodyNode(source: Element, document: Document): SVGElement {
  const name = source.localName;
  if (!allowedBodyElements.has(name)) {
    throw new TypeError(`Bubble body SVG element is not allowed: ${name}`);
  }
  const result = document.createElementNS(svgNamespace, name);
  for (const attribute of source.getAttributeNames()) {
    if (!allowedBodyAttributes.has(attribute)) {
      throw new TypeError(
        `Bubble body SVG attribute is not allowed: ${attribute}`,
      );
    }
    const value = source.getAttribute(attribute) ?? "";
    if (/javascript:|url\s*\(/iu.test(value)) {
      throw new TypeError(
        "Bubble body SVG contains an unsafe attribute value.",
      );
    }
    result.setAttribute(attribute, value);
  }
  if (name === "title" || name === "text")
    result.textContent = source.textContent ?? "";
  for (const child of Array.from(source.children)) {
    result.appendChild(copyAllowedBodyNode(child, document));
  }
  return result;
}

function replaceBodyFromCanonicalSvg(
  group: SVGGElement,
  svg: string,
  document: Document,
): void {
  const Parser = document.defaultView?.DOMParser;
  if (!Parser) {
    throw new TypeError("SVG overlay backend requires DOMParser.");
  }
  const parsed = new Parser().parseFromString(svg, "image/svg+xml");
  if (parsed.querySelector("parsererror")) {
    throw new TypeError("Canonical Bubble body SVG could not be parsed.");
  }
  const children = Array.from(parsed.documentElement.children).map((child) =>
    copyAllowedBodyNode(child, document),
  );
  group.replaceChildren(...children);
}

function fitImage(
  target: BubbleSvgOverlayImageTarget,
  boxSize: number,
  scaleMultiplier = 1,
): DrawableSize {
  const native = target.getSize();
  const scale = Math.min(boxSize / native.width, boxSize / native.height);
  const size = {
    width: native.width * scale * scaleMultiplier,
    height: native.height * scale * scaleMultiplier,
  };
  target.setDisplaySize(size);
  return size;
}

export function createSvgOverlaySurface(
  manager: BubbleSvgOverlaySurfaceManager,
  actor: BubbleSvgOverlayActor,
  actorKey: string,
  kind: BubbleKind,
  style: BubbleStyle,
  scheduler: BubbleScheduler,
): BubbleSurface {
  const { document, renderer } = manager;
  const sequence = overlaySurfaceSequence;
  overlaySurfaceSequence += 1;
  const surfaceGroup = document.createElementNS(svgNamespace, "g");
  surfaceGroup.setAttribute("data-bubble-surface", `${actorKey}:${sequence}`);
  const bodyGroup = document.createElementNS(svgNamespace, "g");
  bodyGroup.setAttribute("data-bubble-layer", "body");
  surfaceGroup.appendChild(bodyGroup);

  const createLayerGroup = (layer: string): SVGGElement => {
    const group = document.createElementNS(svgNamespace, "g");
    group.setAttribute("data-bubble-layer", layer);
    group.setAttribute("visibility", "hidden");
    surfaceGroup.appendChild(group);
    return group;
  };

  const portraitBase = createImageTarget(
    document,
    `bubble:${actorKey}:${sequence}:portrait-base`,
    createLayerGroup("portrait-base"),
  );
  const portraitBlink = createImageTarget(
    document,
    `bubble:${actorKey}:${sequence}:portrait-blink`,
    createLayerGroup("portrait-blink"),
  );
  const portraitLipSync = createImageTarget(
    document,
    `bubble:${actorKey}:${sequence}:portrait-lip-sync`,
    createLayerGroup("portrait-lip-sync"),
  );
  const textGroup = createLayerGroup("text");
  const text = createTextTarget(document, textGroup);
  const figureGroup = createLayerGroup("figure");
  figureGroup.setAttribute("data-kamishibai-keymap-ignore", "");
  figureGroup.setAttribute("role", "button");
  figureGroup.setAttribute("tabindex", "-1");
  figureGroup.style.pointerEvents = "none";
  let figure: BubbleFigureAttachment | undefined;
  const openFigure = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    figure?.onOpen();
  };
  figureGroup.addEventListener("click", openFigure);
  for (const eventName of [
    "pointerdown",
    "pointerup",
    "mousedown",
    "mouseup",
    "touchstart",
    "touchend",
  ]) {
    figureGroup.addEventListener(eventName, (event) => event.stopPropagation());
  }
  figureGroup.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") openFigure(event);
  });
  const continueIndicator = createImageTarget(
    document,
    `bubble:${actorKey}:${sequence}:continue-indicator`,
    createLayerGroup("continue-indicator"),
  );
  const continueIndicatorNext = createImageTarget(
    document,
    `bubble:${actorKey}:${sequence}:continue-indicator-next`,
    createLayerGroup("continue-indicator-next"),
  );
  let indicatorMix = 0;
  const targets: BubbleSurfaceTargets = Object.freeze({
    text,
    portraitBase,
    portraitBlink,
    portraitLipSync,
    continueIndicator,
    continueIndicatorNext,
  });
  const layerTargets = new Map<BubbleLayer, BubbleSvgOverlayImageTarget>([
    ["portraitBase", portraitBase],
    ["portraitBlink", portraitBlink],
    ["portraitLipSync", portraitLipSync],
    ["continueIndicator", continueIndicator],
  ]);
  const layerVisibility = new Map<BubbleLayer, boolean>();
  const clipId = `bubble-portrait-clip-${sequence}`;
  const definitions = document.createElementNS(svgNamespace, "defs");
  const clipPath = document.createElementNS(svgNamespace, "clipPath");
  const clipRect = document.createElementNS(svgNamespace, "rect");
  clipPath.setAttribute("id", clipId);
  clipPath.appendChild(clipRect);
  definitions.appendChild(clipPath);
  surfaceGroup.insertBefore(definitions, bodyGroup);

  let currentStyle = style;
  let disposed = false;
  let surfaceVisible = false;
  let bodySignature = "";
  let motionTranslation: [number, number] = [0, 0];
  let motionScaleMultiplier = 1;
  let motionOpacity = 1;
  let center: [number, number] = [0, 0];
  let shapeTransition:
    | {
        readonly from: BubbleVisualStyle;
        readonly progress: number;
        readonly to: BubbleVisualStyle;
      }
    | undefined;
  let scratchTextLayout: ScratchBubbleTextLayout | undefined;
  let scratchPointsLeft = false;

  const applyMotionTransform = (native = manager.updateNativeSize()): void => {
    const centerX = native.width / 2 + center[0];
    const centerY = native.height / 2 - center[1];
    const translatedX = centerX + motionTranslation[0];
    const translatedY = centerY - motionTranslation[1];
    surfaceGroup.setAttribute(
      "transform",
      `translate(${translatedX} ${translatedY}) scale(${motionScaleMultiplier}) translate(${-centerX} ${-centerY})`,
    );
    surfaceGroup.setAttribute("opacity", String(motionOpacity));
  };

  const layerAllowedByStyle = (layer: BubbleLayer): boolean => {
    if (layer === "continueIndicator")
      return currentStyle.continueIndicator !== undefined;
    if (layer === "portraitBase") return currentStyle.portrait !== undefined;
    if (layer === "portraitBlink")
      return currentStyle.portrait?.blink !== undefined;
    return currentStyle.portrait?.lipSync !== undefined;
  };

  const updateVisibility = (
    nativeSize?: Readonly<{ height: number; width: number }>,
  ): void => {
    const actorVisible =
      currentStyle.placement.basis === "background" || actor.visible !== false;
    const visible = surfaceVisible && actorVisible && motionOpacity > 0;
    const scratchDefaultRendered =
      currentStyle.layoutProfile === "scratch-default" &&
      scratchTextLayout !== undefined;
    surfaceGroup.setAttribute("visibility", visible ? "visible" : "hidden");
    bodyGroup.setAttribute(
      "visibility",
      visible &&
        (scratchDefaultRendered || currentStyle.visualStyle !== "NO_BUBBLE")
        ? "visible"
        : "hidden",
    );
    textGroup.setAttribute(
      "visibility",
      visible && !scratchDefaultRendered ? "visible" : "hidden",
    );
    figureGroup.setAttribute(
      "visibility",
      visible && figure ? "visible" : "hidden",
    );
    figureGroup.setAttribute("tabindex", visible && figure ? "0" : "-1");
    figureGroup.style.pointerEvents = visible && figure ? "auto" : "none";
    manager.setInteractive(surfaceGroup, Boolean(visible && figure));
    for (const [layer, target] of layerTargets) {
      target.setVisible(
        visible &&
          layerAllowedByStyle(layer) &&
          (layerVisibility.get(layer) ?? false),
      );
    }
    continueIndicator.group.setAttribute("opacity", String(1 - indicatorMix));
    continueIndicatorNext.group.setAttribute("opacity", String(indicatorMix));
    continueIndicatorNext.setVisible(
      visible &&
        currentStyle.continueIndicator !== undefined &&
        (layerVisibility.get("continueIndicator") ?? false) &&
        indicatorMix > 0,
    );
    applyMotionTransform(nativeSize);
  };

  const position = (): void => {
    if (disposed) return;
    const native = manager.updateNativeSize();
    if (
      currentStyle.layoutProfile === "scratch-default" &&
      scratchTextLayout !== undefined
    ) {
      const metrics = scratchBubbleMetrics(scratchTextLayout);
      const nextPosition = positionScratchBubble({
        bounds: targetBounds(actor),
        gap:
          kind === "say" ? currentStyle.distance + currentStyle.tailLength : 0,
        height: metrics.height,
        pointsLeft: scratchPointsLeft,
        stageHeight: native.height,
        stageWidth: native.width,
        width: metrics.width,
      });
      scratchPointsLeft = nextPosition.pointsLeft;
      center = [nextPosition.centerX, nextPosition.centerY];
      const tailTarget =
        kind === "say"
          ? speakerTailTarget(
              actor,
              targetBounds(actor),
              { x: -nextPosition.left, y: nextPosition.top },
              currentStyle.distance,
            )
          : undefined;
      const nextBodySignature = JSON.stringify({
        kind,
        layout: scratchTextLayout,
        pointsLeft: scratchPointsLeft,
        tailTarget,
      });
      if (nextBodySignature !== bodySignature) {
        replaceBodyFromCanonicalSvg(
          bodyGroup,
          renderScratchBubbleSvg({
            kind,
            layout: scratchTextLayout,
            pointsLeft: scratchPointsLeft,
            ...(tailTarget === undefined ? {} : { tailTarget }),
            title: `${currentStyle.name} ${kind} Bubble`,
          }),
          document,
        );
        bodySignature = nextBodySignature;
      }
      bodyGroup.setAttribute("data-bubble-style", "SCRATCH_DEFAULT");
      bodyGroup.setAttribute("data-bubble-profile", "scratch-default");
      bodyGroup.setAttribute("data-bubble-kind", kind);
      bodyGroup.setAttribute("data-bubble-body-width", String(metrics.width));
      bodyGroup.setAttribute("data-bubble-body-height", String(metrics.height));
      bodyGroup.setAttribute(
        "transform",
        `translate(${native.width / 2 + nextPosition.left} ${native.height / 2 - nextPosition.top})`,
      );
      updateVisibility(native);
      return;
    }
    bodyGroup.removeAttribute("data-bubble-profile");
    bodyGroup.removeAttribute("data-bubble-kind");
    const scaleMultiplier =
      currentStyle.placement.basis === "actor"
        ? currentStyle.offset.scalePercent / 100
        : 1;
    const nativeTextSize = text.getCapturedSize() ?? text.getSize();
    const textSize = {
      width: nativeTextSize.width * scaleMultiplier,
      height: nativeTextSize.height * scaleMultiplier,
    };
    const portraitZoomMultiplier =
      (currentStyle.portrait?.offset.zoomPercent ?? 100) / 100;
    const hasPortrait = currentStyle.portrait !== undefined;
    const portraitSize = hasPortrait
      ? fitImage(
          portraitBase,
          portraitBoxSize * portraitZoomMultiplier,
          scaleMultiplier,
        )
      : { width: 0, height: 0 };
    for (const target of [portraitBlink, portraitLipSync]) {
      if (hasPortrait)
        fitImage(
          target,
          portraitBoxSize * portraitZoomMultiplier,
          scaleMultiplier,
        );
    }
    fitImage(continueIndicator, indicatorBoxSize, scaleMultiplier);
    fitImage(continueIndicatorNext, indicatorBoxSize, scaleMultiplier);
    // Reserve a fixed slot beside the text, even while the indicator is hidden.
    const indicatorSlot = currentStyle.continueIndicator
      ? indicatorBoxSize * scaleMultiplier
      : 0;
    const indicatorGap = indicatorSlot > 0 ? contentGap * scaleMultiplier : 0;
    const figureWidth = figure
      ? Math.min(128 * scaleMultiplier, native.width * 0.32)
      : 0;
    const figureHeight = figure ? figureWidth * 0.68 : 0;
    const figureGap = figure ? contentGap * scaleMultiplier : 0;
    const textRowWidth = textSize.width + indicatorGap + indicatorSlot;
    const textRowHeight = Math.max(textSize.height, indicatorSlot);
    const textColumnWidth = Math.max(textRowWidth, figureWidth);
    const textColumnHeight = textRowHeight + figureGap + figureHeight;
    const totalWidth =
      portraitSize.width +
      (hasPortrait ? contentGap * scaleMultiplier : 0) +
      textColumnWidth;
    const contentHeight = Math.max(portraitSize.height, textColumnHeight);
    // Grow the body until its outline encloses the content with clearance.
    const { width: baseBubbleWidth, height: baseBubbleHeight } =
      bubbleBodySizeForContent({
        contentWidth: totalWidth / scaleMultiplier,
        contentHeight: contentHeight / scaleMultiplier,
        styles: [
          currentStyle.visualStyle,
          ...(shapeTransition === undefined
            ? []
            : [shapeTransition.from, shapeTransition.to]),
        ],
      });
    const bubbleWidth = Math.max(
      totalWidth,
      (baseBubbleWidth - bubblePadding * 2) * scaleMultiplier,
    );
    const bubbleHeight = Math.max(
      contentHeight,
      (baseBubbleHeight - bubblePadding * 2) * scaleMultiplier,
    );
    const stageLeft = -native.width / 2;
    const stageRight = native.width / 2;
    const stageTop = native.height / 2;
    const stageBottom = -native.height / 2;
    let centerX: number;
    let centerY: number;
    if (currentStyle.placement.basis === "background") {
      centerX = 0;
      if (currentStyle.placement.region === "HEADER_LIKE") {
        centerY = stageTop - stageSafeMargin - bubbleHeight / 2;
      } else if (currentStyle.placement.region === "FOOTER_LIKE") {
        centerY = stageBottom + stageSafeMargin + bubbleHeight / 2;
      } else {
        centerY = 0;
      }
    } else {
      const nextCenter = actorRelativeBubbleCenter({
        bounds: targetBounds(actor),
        bubbleWidth,
        bubbleHeight,
        direction: currentStyle.placement.direction,
        distance: currentStyle.distance,
        tailLength: currentStyle.tailLength,
        offset: currentStyle.offset,
      });
      centerX = nextCenter.x;
      centerY = nextCenter.y;
    }
    centerX = clamp(
      centerX,
      stageLeft + bubbleWidth / 2,
      stageRight - bubbleWidth / 2,
    );
    centerY = clamp(
      centerY,
      stageBottom + bubbleHeight / 2,
      stageTop - bubbleHeight / 2,
    );
    center = [centerX, centerY];

    const tailDirection =
      currentStyle.placement.basis === "actor"
        ? tailDirectionForPlacement(currentStyle.placement.direction)
        : null;
    const bodyOffset =
      currentStyle.placement.basis === "actor"
        ? ([
            currentStyle.offset.x,
            currentStyle.offset.y,
            currentStyle.offset.scalePercent,
          ] as const)
        : ([0, 0, 100] as const);
    const bodyCenterOffset =
      tailDirection === null
        ? { x: 0, y: 0 }
        : bubbleBodyCenterOffset({
            style: currentStyle.visualStyle,
            width: baseBubbleWidth,
            height: baseBubbleHeight,
            tailDirection,
            tailLength: currentStyle.tailLength,
            offset: bodyOffset,
          });
    const bounds = targetBounds(actor);
    const actorCenterX = Number.isFinite(actor.x)
      ? Number(actor.x)
      : (bounds.left + bounds.right) / 2;
    const actorCenterY = Number.isFinite(actor.y)
      ? Number(actor.y)
      : (bounds.bottom + bounds.top) / 2;
    // Convert the speaker and its bounds after fencing into SVG coordinates.
    const tailTarget =
      tailDirection === null
        ? undefined
        : kind === "say"
          ? speakerTailTarget(
              actor,
              bounds,
              {
                x: baseBubbleWidth / 2 + bodyCenterOffset.x - centerX,
                y: baseBubbleHeight / 2 + bodyCenterOffset.y + centerY,
              },
              currentStyle.distance,
            )
          : {
              x:
                baseBubbleWidth / 2 +
                bodyCenterOffset.x +
                actorCenterX -
                centerX,
              y:
                baseBubbleHeight / 2 +
                bodyCenterOffset.y +
                centerY -
                actorCenterY,
            };
    const nextBodySignature = JSON.stringify({
      baseBubbleHeight,
      baseBubbleWidth,
      bodyOffset,
      shapeTransition,
      tailDirection,
      tailTarget,
      tailLength: currentStyle.tailLength,
      visualStyle: currentStyle.visualStyle,
      fillColor: currentStyle.fillColor,
      borderColor: currentStyle.borderColor,
    });
    if (nextBodySignature !== bodySignature) {
      replaceBodyFromCanonicalSvg(
        bodyGroup,
        renderBubbleSvg({
          style: currentStyle.visualStyle,
          lines: [],
          width: baseBubbleWidth,
          height: baseBubbleHeight,
          tailDirection,
          ...(tailTarget === undefined ? {} : { tailTarget }),
          tailLength: currentStyle.tailLength,
          offset: bodyOffset,
          title: `${currentStyle.name} Bubble body`,
          ...(currentStyle.fillColor === undefined
            ? {}
            : { fillColor: currentStyle.fillColor }),
          ...(currentStyle.borderColor === undefined
            ? {}
            : { borderColor: currentStyle.borderColor }),
          ...(shapeTransition === undefined ? {} : { shapeTransition }),
        }),
        document,
      );
      bodySignature = nextBodySignature;
    }
    bodyGroup.setAttribute("data-bubble-style", currentStyle.visualStyle);
    bodyGroup.setAttribute("data-bubble-body-width", String(baseBubbleWidth));
    bodyGroup.setAttribute("data-bubble-body-height", String(baseBubbleHeight));
    if (shapeTransition === undefined) {
      bodyGroup.removeAttribute("data-bubble-shape-transition-from");
      bodyGroup.removeAttribute("data-bubble-shape-transition-to");
      bodyGroup.removeAttribute("data-bubble-shape-transition-progress");
    } else {
      bodyGroup.setAttribute(
        "data-bubble-shape-transition-from",
        shapeTransition.from,
      );
      bodyGroup.setAttribute(
        "data-bubble-shape-transition-to",
        shapeTransition.to,
      );
      bodyGroup.setAttribute(
        "data-bubble-shape-transition-progress",
        String(shapeTransition.progress),
      );
    }
    const bodyDrawableX = centerX - bodyCenterOffset.x;
    const bodyDrawableY = centerY + bodyCenterOffset.y;
    bodyGroup.setAttribute(
      "transform",
      `translate(${native.width / 2 + bodyDrawableX - baseBubbleWidth / 2} ${native.height / 2 - bodyDrawableY - baseBubbleHeight / 2})`,
    );

    const left = centerX - totalWidth / 2;
    const portraitPlacement = currentStyle.portrait?.placement ?? "left";
    const portraitOnRight = portraitPlacement.endsWith("right");
    const portraitOffsetX =
      (currentStyle.portrait?.offset.x ?? 0) * scaleMultiplier;
    const portraitOffsetY =
      (currentStyle.portrait?.offset.y ?? 0) * scaleMultiplier;
    const portraitX =
      (portraitOnRight
        ? left + textColumnWidth + contentGap * scaleMultiplier
        : left) +
      portraitSize.width / 2 +
      portraitOffsetX;
    let portraitY = centerY;
    if (portraitPlacement.startsWith("top-")) {
      portraitY = centerY + contentHeight / 2 - portraitSize.height / 2;
    } else if (portraitPlacement.startsWith("bottom-")) {
      portraitY = centerY - contentHeight / 2 + portraitSize.height / 2;
    }
    portraitY += portraitOffsetY;
    const columnLeft =
      portraitOnRight || !hasPortrait
        ? left
        : left + portraitSize.width + contentGap * scaleMultiplier;
    const textX =
      columnLeft + (textColumnWidth - textRowWidth) / 2 + textSize.width / 2;
    const textY = centerY + (figureGap + figureHeight) / 2;
    const toDomTransform = (x: number, y: number): string =>
      `translate(${native.width / 2 + x} ${native.height / 2 - y})`;
    for (const target of [portraitBase, portraitBlink, portraitLipSync]) {
      target.group.setAttribute(
        "transform",
        toDomTransform(portraitX, portraitY),
      );
    }
    const visibleTextX =
      textX + text.getReservedHorizontalOffset() * scaleMultiplier;
    textGroup.setAttribute(
      "transform",
      `${toDomTransform(visibleTextX, textY)} scale(${scaleMultiplier})`,
    );
    if (figure) {
      const figureX = columnLeft + (textColumnWidth - figureWidth) / 2;
      const figureY = textY - textRowHeight / 2 - figureGap;
      figureGroup.setAttribute("transform", toDomTransform(figureX, figureY));
      for (const element of figureGroup.querySelectorAll("rect, image")) {
        element.setAttribute("width", String(figureWidth));
        element.setAttribute("height", String(figureHeight));
      }
    }
    const indicatorX =
      textX + textSize.width / 2 + indicatorGap + indicatorSlot / 2;
    const indicatorY = textY - nativeTextSize.lastLineOffset * scaleMultiplier;
    const indicatorTransform = toDomTransform(indicatorX, indicatorY);
    continueIndicator.group.setAttribute("transform", indicatorTransform);
    continueIndicatorNext.group.setAttribute("transform", indicatorTransform);

    const radius = Math.min(
      currentStyle.portrait?.cornerRadius ?? 0,
      portraitSize.width / 2,
      portraitSize.height / 2,
    );
    clipRect.setAttribute("x", String(-portraitSize.width / 2));
    clipRect.setAttribute("y", String(-portraitSize.height / 2));
    clipRect.setAttribute("width", String(portraitSize.width));
    clipRect.setAttribute("height", String(portraitSize.height));
    clipRect.setAttribute("rx", String(radius));
    for (const target of [portraitBase, portraitBlink, portraitLipSync]) {
      if (radius > 0) target.group.setAttribute("clip-path", `url(#${clipId})`);
      else target.group.removeAttribute("clip-path");
    }
    updateVisibility(native);
  };

  const originalVisualChange = actor.onTargetVisualChange;
  const visualChangeHook = (changedTarget?: BubbleSvgOverlayActor): void => {
    originalVisualChange?.(changedTarget);
    position();
  };
  const nativeSizeHook = (): void => {
    text.refresh();
    position();
  };
  manager.acquire(surfaceGroup);
  if (currentStyle.placement.basis === "actor") {
    actor.onTargetVisualChange = visualChangeHook;
  }
  renderer.on?.("NativeSizeChanged", nativeSizeHook);

  return Object.freeze({
    targets,
    setFigure(next: BubbleFigureAttachment | undefined): void {
      if (disposed) return;
      figure = next;
      figureGroup.replaceChildren();
      if (next) {
        figureGroup.setAttribute("aria-label", next.alt);
        figureGroup.style.cursor = "zoom-in";
        const title = document.createElementNS(svgNamespace, "title");
        title.textContent = next.alt;
        const background = document.createElementNS(svgNamespace, "rect");
        background.setAttribute("fill", "#ffffff");
        background.setAttribute("stroke", "#64748b");
        background.setAttribute("rx", "4");
        const image = document.createElementNS(svgNamespace, "image");
        image.setAttribute("href", next.url);
        image.setAttribute("preserveAspectRatio", "xMidYMid meet");
        figureGroup.append(title, background, image);
      }
      position();
    },
    setContinueIndicatorMix(progress: number): void {
      if (disposed) return;
      const atFrameBoundary = indicatorMix === 0 || indicatorMix === 1;
      indicatorMix = Math.max(0, Math.min(1, progress));
      // Image geometry only changes when a new frame enters the loop.
      if (atFrameBoundary) position();
      else updateVisibility();
    },
    setLayerVisible(layer: BubbleLayer, visible: boolean): void {
      if (disposed) return;
      layerVisibility.set(layer, visible);
      updateVisibility();
    },
    async updateStyle(nextStyle: BubbleStyle): Promise<void> {
      if (disposed) return;
      const removedTargets = [
        ...(nextStyle.portrait === undefined
          ? [portraitBase, portraitBlink, portraitLipSync]
          : [
              ...(nextStyle.portrait.blink === undefined
                ? [portraitBlink]
                : []),
              ...(nextStyle.portrait.lipSync === undefined
                ? [portraitLipSync]
                : []),
            ]),
        ...(nextStyle.continueIndicator === undefined
          ? [continueIndicator, continueIndicatorNext]
          : []),
      ];
      await Promise.all(removedTargets.map((target) => target.release()));
      const wasActorRelative = currentStyle.placement.basis === "actor";
      currentStyle = nextStyle;
      motionTranslation = [0, 0];
      motionScaleMultiplier = 1;
      motionOpacity = 1;
      shapeTransition = undefined;
      bodySignature = "";
      if (nextStyle.reveal?.layout !== "RESERVED") text.clearCapturedLayout();
      const isActorRelative = currentStyle.placement.basis === "actor";
      if (wasActorRelative && !isActorRelative) {
        if (actor.onTargetVisualChange === visualChangeHook)
          actor.onTargetVisualChange = originalVisualChange ?? null;
      } else if (!wasActorRelative && isActorRelative) {
        actor.onTargetVisualChange = visualChangeHook;
      }
      position();
    },
    captureTextLayout(): void {
      if (disposed) return;
      text.captureLayout();
      position();
    },
    clearTextLayout(): void {
      text.clearCapturedLayout();
      position();
    },
    renderScratchText(layout: ScratchBubbleTextLayout): void {
      if (disposed) return;
      scratchTextLayout = layout;
      bodySignature = "";
      position();
    },
    async animate(motion: BubbleMotionInput): Promise<void> {
      if (disposed) return;
      const durationSeconds = Math.max(0, motion.durationSeconds ?? 0);
      const setFrame = (): void => {
        if (disposed) return;
        updateVisibility();
      };
      const eased = (progress: number): number =>
        easeMotionProgress(progress, motion.ease ?? "easeInOut");
      if (
        motion.name === "fadeIn" ||
        motion.name === "floatIn" ||
        motion.name === "zoomIn" ||
        motion.name === "riseUp"
      ) {
        surfaceVisible = true;
        const startingTranslation =
          motion.name === "floatIn" || motion.name === "riseUp"
            ? ([0, 16] as [number, number])
            : ([0, 0] as [number, number]);
        const startingScale = motion.name === "zoomIn" ? 0.01 : 1;
        motionTranslation = startingTranslation;
        motionScaleMultiplier = startingScale;
        motionOpacity = motion.name === "fadeIn" ? 0 : 1;
        setFrame();
        await runMotionTimeline(scheduler, durationSeconds, (progress) => {
          const easedProgress = eased(progress);
          motionTranslation = [
            startingTranslation[0] * (1 - easedProgress),
            startingTranslation[1] * (1 - easedProgress),
          ];
          motionScaleMultiplier =
            startingScale + (1 - startingScale) * easedProgress;
          motionOpacity = motion.name === "fadeIn" ? easedProgress : 1;
          setFrame();
        });
        motionTranslation = [0, 0];
        motionScaleMultiplier = 1;
        motionOpacity = 1;
        position();
        return;
      }
      if (
        motion.name === "fadeOut" ||
        motion.name === "floatOut" ||
        motion.name === "zoomOut" ||
        motion.name === "sink"
      ) {
        const endingTranslation =
          motion.name === "floatOut" || motion.name === "sink"
            ? ([0, -16] as [number, number])
            : ([0, 0] as [number, number]);
        const endingScale = motion.name === "zoomOut" ? 0.01 : 1;
        await runMotionTimeline(scheduler, durationSeconds, (progress) => {
          const easedProgress = eased(progress);
          motionTranslation = [
            endingTranslation[0] * easedProgress,
            endingTranslation[1] * easedProgress,
          ];
          motionScaleMultiplier = 1 + (endingScale - 1) * easedProgress;
          motionOpacity = motion.name === "fadeOut" ? 1 - easedProgress : 1;
          setFrame();
        });
        surfaceVisible = false;
        updateVisibility();
        motionTranslation = [0, 0];
        motionScaleMultiplier = 1;
        motionOpacity = 1;
        return;
      }
      if (motion.name === "shake") {
        const count = Math.max(1, Math.floor(motion.count ?? 1));
        const animationDuration =
          durationSeconds > 0 ? durationSeconds : count * 0.08;
        const direction =
          typeof motion.direction === "number"
            ? motion.direction
            : ((motion.direction as BubbleDirectionName | undefined) ??
              "right");
        const vector = bubbleDirectionVector(direction);
        await runMotionTimeline(scheduler, animationDuration, (progress) => {
          const displacement =
            Math.sin(eased(progress) * count * Math.PI * 2) * 5;
          motionTranslation = [
            vector.x * displacement,
            vector.y * displacement,
          ];
          setFrame();
        });
        motionTranslation = [0, 0];
        position();
        return;
      }
      if (motion.name === "explode") {
        const count = Math.max(1, Math.floor(motion.count ?? 1));
        const animationDuration =
          durationSeconds > 0 ? durationSeconds : count * 0.12;
        const factor = motion.relativeScale ?? 1.15;
        await runMotionTimeline(scheduler, animationDuration, (progress) => {
          const wave = Math.abs(Math.sin(eased(progress) * count * Math.PI));
          motionScaleMultiplier = 1 + (factor - 1) * wave;
          setFrame();
        });
        motionScaleMultiplier = 1;
        position();
        return;
      }
      if (motion.name === "animateBubbleShape") {
        const targetStyle = motion.visualStyle ?? currentStyle.visualStyle;
        const fromStyle = currentStyle.visualStyle;
        const speed =
          motion.speed === undefined ? 1 : Math.max(0, motion.speed);
        shapeTransition = { from: fromStyle, to: targetStyle, progress: 0 };
        position();
        await runMotionTimeline(scheduler, durationSeconds, (progress) => {
          const speedProgress =
            durationSeconds === 0
              ? 1
              : clampMotionProgress(progress * Math.max(speed, 1));
          shapeTransition = {
            from: fromStyle,
            to: targetStyle,
            progress: easeMotionProgress(
              speedProgress,
              motion.ease ?? "easeInOut",
            ),
          };
          bodySignature = "";
          position();
        });
        shapeTransition = undefined;
        bodySignature = "";
        position();
      }
    },
    show(): void {
      if (disposed) return;
      surfaceVisible = true;
      position();
    },
    hide(): void {
      if (disposed) return;
      surfaceVisible = false;
      updateVisibility();
    },
    async dispose(): Promise<void> {
      if (disposed) return;
      disposed = true;
      const cleanupErrors: unknown[] = [];
      const runCleanup = (operation: () => void): void => {
        try {
          operation();
        } catch (error) {
          cleanupErrors.push(error);
        }
      };
      runCleanup(() => {
        if (actor.onTargetVisualChange === visualChangeHook)
          actor.onTargetVisualChange = originalVisualChange ?? null;
      });
      runCleanup(() => renderer.off?.("NativeSizeChanged", nativeSizeHook));
      runCleanup(() => manager.release(surfaceGroup));
      runCleanup(() => text.clear());
      const releaseResults = await Promise.allSettled(
        [...layerTargets.values(), continueIndicatorNext].map((target) =>
          target.release(),
        ),
      );
      cleanupErrors.push(
        ...releaseResults.flatMap((result) =>
          result.status === "rejected" ? [result.reason] : [],
        ),
      );
      if (cleanupErrors.length === 1) throw cleanupErrors[0];
      if (cleanupErrors.length > 1) {
        throw new AggregateError(
          cleanupErrors,
          "Failed to dispose SVG overlay Bubble surface.",
        );
      }
    },
  });
}
