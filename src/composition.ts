import {
  defaultBubblePlacementInput,
  normalizeBubblePlacement,
  type BubblePlacement,
  type BubblePlacementInput,
} from "./placement.js";
import {
  defaultBubbleDistance,
  defaultBubbleOffset,
  defaultBubbleTailLength,
  normalizeBubbleDistance,
  normalizeBubbleOffset,
  normalizeBubbleTailLength,
  type BubbleOffset,
  type BubbleOffsetInput,
} from "./actor-transform.js";
import { bubbleVisualStyles, type BubbleVisualStyle } from "./bubble-svg.js";
import { wrapText } from "./text-layout.js";
import {
  normalizeBubbleReveal,
  revealedBubbleContent,
  splitBubbleContent,
  type BubbleRevealInput,
  type BubbleRevealUnit,
  type NormalizedBubbleReveal,
} from "./reveal.js";
import {
  bubbleContentPlainText,
  isPlainBubbleContent,
  normalizeBubbleContent,
  type BubbleContent,
  type BubbleContentInput,
} from "./content-run.js";
import type {
  BubbleTextCapability,
  BubbleTextTarget,
} from "./text-capability.js";
import {
  defaultBubblePortraitCornerRadius,
  defaultBubblePortraitOffset,
  defaultBubblePortraitPlacement,
  normalizeBubblePortraitCornerRadius,
  normalizeBubblePortraitOffset,
  normalizeBubblePortraitPlacement,
  type BubblePortraitOffset,
  type BubblePortraitOffsetInput,
  type BubblePortraitPlacement,
} from "./portrait-layout.js";
import {
  bubbleLayoutProfileForStyleInput,
  layoutScratchBubbleText,
  type BubbleLayoutProfile,
  type ScratchBubbleTextLayout,
} from "./scratch-default.js";

export type {
  BubbleTextCapability,
  BubbleTextTarget,
} from "./text-capability.js";

export {
  UnicodeLineBreakProvider,
  wrapText,
  type LineBreakOpportunity,
  type LineBreakProvider,
  type TextWidthMeasurer,
  type WrappedTextLayout,
  type WrappedTextLine,
  type WrapTextInput,
} from "./text-layout.js";
export {
  bubbleBackgroundRegions,
  bubbleDirectionAliases,
  bubbleDirectionNames,
  defaultBubblePlacementInput,
  normalizeBubblePlacement,
  type BubbleActorPlacement,
  type BubbleBackgroundPlacement,
  type BubbleBackgroundRegion,
  type BubbleDirectionAlias,
  type BubbleDirectionName,
  type BubblePlacement,
  type BubblePlacementInput,
} from "./placement.js";
export {
  actorRelativeBubbleCenter,
  defaultBubbleDistance,
  defaultBubbleOffset,
  defaultBubbleTailLength,
  normalizeBubbleDistance,
  normalizeBubbleOffset,
  normalizeBubbleTailLength,
  type ActorBounds,
  type ActorRelativeCenterInput,
  type BubbleOffset,
  type BubbleOffsetInput,
} from "./actor-transform.js";
export {
  bubbleBodyCenterOffset,
  bubbleVisualStyles,
  renderBubbleSvg,
  type BubbleBodyCenterOffsetInput,
  type BubbleShapeTransition,
  type BubbleVisualStyle,
  type RenderBubbleSvgInput,
} from "./bubble-svg.js";
export {
  bubbleRevealUnits,
  normalizeBubbleReveal,
  revealedBubbleContent,
  revealedBubbleText,
  splitBubbleContent,
  splitBubbleText,
  type BubbleRevealInput,
  type BubbleRevealLayout,
  type BubbleRevealUnit,
  type NormalizedBubbleReveal,
} from "./reveal.js";
export {
  bubbleContentPlainText,
  bubbleContentReadingText,
  isPlainBubbleContent,
  mergeBubbleContent,
  normalizeBubbleContent,
  type BubbleContent,
  type BubbleContentInput,
  type BubbleContentRubyRun,
  type BubbleContentRun,
  type BubbleContentTextRun,
} from "./content-run.js";
export {
  bubblePortraitPlacements,
  defaultBubblePortraitCornerRadius,
  defaultBubblePortraitOffset,
  defaultBubblePortraitPlacement,
  normalizeBubblePortraitCornerRadius,
  normalizeBubblePortraitOffset,
  normalizeBubblePortraitPlacement,
  type BubblePortraitOffset,
  type BubblePortraitOffsetInput,
  type BubblePortraitPlacement,
} from "./portrait-layout.js";
export {
  bubbleLayoutProfileForStyleInput,
  formatScratchBubbleArgument,
  isScratchDefaultBubbleStyleInput,
  layoutScratchBubbleText,
  positionScratchBubble,
  renderScratchBubbleSvg,
  scratchBubbleMetrics,
  scratchBubbleCornerRadius,
  scratchBubbleFontSize,
  scratchBubbleLineHeight,
  scratchBubbleMaximumLineWidth,
  scratchBubbleMinimumTextWidth,
  scratchBubblePadding,
  scratchBubbleStrokeWidth,
  scratchBubbleTailHeight,
  scratchBubbleTextLimit,
  type BubbleLayoutProfile,
  type ScratchBubbleKind,
  type ScratchBubbleMetrics,
  type ScratchBubblePosition,
  type ScratchBubblePositionInput,
  type ScratchBubbleTextLayout,
  type ScratchBubbleTextLine,
} from "./scratch-default.js";

export type BubbleKind = "say" | "think";
export type BubbleAnimationMode = "idle" | "talking" | "awaiting-continue";
export type BubbleEase = "linear" | "easeIn" | "easeOut" | "easeInOut";
export type BubbleMotionName =
  | "fadeIn"
  | "fadeOut"
  | "floatIn"
  | "floatOut"
  | "zoomIn"
  | "zoomOut"
  | "riseUp"
  | "sink"
  | "shake"
  | "explode"
  | "animateBubbleShape";

export interface BubbleMotionInput {
  readonly name: BubbleMotionName;
  readonly durationSeconds?: number;
  readonly ease?: BubbleEase;
  readonly direction?: number | string;
  readonly count?: number;
  readonly relativeScale?: number;
  readonly speed?: number;
  readonly visualStyle?: BubbleVisualStyle;
}

export interface BubbleAudioInput {
  readonly voice?: string;
  readonly reveal?: string;
  readonly finish?: string;
}

export interface BubbleFinishInput {
  readonly unit?: BubbleRevealUnit;
  readonly condition?: () => boolean | Promise<boolean>;
  readonly timeoutSeconds?: number;
}
export type BubbleLayer =
  "portraitBase" | "portraitBlink" | "portraitLipSync" | "continueIndicator";

export interface BubbleFrameAnimationInput {
  readonly frames: ReadonlyArray<string>;
  readonly frameIntervalSeconds: number;
}

export type BubbleContinueIndicatorMode = "crossfade" | "blink";

export interface BubbleContinueIndicatorInput {
  readonly frames: ReadonlyArray<string>;
  /** Full loop duration; takes precedence over the legacy per-frame interval. */
  readonly periodSeconds?: number;
  readonly frameIntervalSeconds?: number;
  readonly mode?: BubbleContinueIndicatorMode;
}

export interface BubbleContinueIndicator extends BubbleFrameAnimation {
  readonly periodSeconds: number;
  readonly mode: BubbleContinueIndicatorMode;
}

export interface BubblePortraitInput {
  readonly base: string;
  readonly blink?: BubbleFrameAnimationInput;
  readonly lipSync?: BubbleFrameAnimationInput;
  readonly placement?: BubblePortraitPlacement;
  /** Portrait-local [x, y, zoom percent]. */
  readonly offset?: BubblePortraitOffsetInput;
  /** Radius in pixels. */
  readonly cornerRadius?: number;
}

export interface BubbleStyleInput {
  readonly name: string;
  readonly textStyle: string;
  readonly maxWidth?: number;
  readonly textLocale?: string;
  readonly placement?: BubblePlacementInput;
  readonly distance?: number;
  readonly tailLength?: number;
  readonly offset?: BubbleOffsetInput;
  readonly visualStyle?: BubbleVisualStyle;
  /** Body fill colour; the default is the light yellow of the canonical bubble. */
  readonly fillColor?: string;
  /** Body outline colour. */
  readonly borderColor?: string;
  readonly portrait?: BubblePortraitInput;
  readonly continueIndicator?: BubbleContinueIndicatorInput;
  readonly reveal?: BubbleRevealInput;
  readonly audio?: BubbleAudioInput;
  /** Animation played when the Bubble drawable first becomes visible. */
  readonly showAnimation?: BubbleMotionInput;
  /** Animation played before the Bubble drawable is hidden. */
  readonly hideAnimation?: BubbleMotionInput;
}

export interface BubbleFrameAnimation {
  readonly frames: ReadonlyArray<string>;
  readonly frameIntervalSeconds: number;
}

export interface BubblePortrait {
  readonly base: string;
  readonly blink?: BubbleFrameAnimation;
  readonly lipSync?: BubbleFrameAnimation;
  readonly placement: BubblePortraitPlacement;
  readonly offset: BubblePortraitOffset;
  readonly cornerRadius: number;
}

export interface BubbleStyle {
  readonly name: string;
  readonly textStyle: string;
  readonly layoutProfile: BubbleLayoutProfile;
  readonly maxWidth?: number;
  readonly textLocale?: string;
  readonly placement: BubblePlacement;
  readonly distance: number;
  readonly tailLength: number;
  readonly offset: BubbleOffset;
  readonly visualStyle: BubbleVisualStyle;
  readonly fillColor?: string;
  readonly borderColor?: string;
  readonly portrait?: BubblePortrait;
  readonly continueIndicator?: BubbleContinueIndicator;
  readonly reveal?: NormalizedBubbleReveal;
  readonly audio?: BubbleAudioInput;
  readonly showAnimation?: BubbleMotionInput;
  readonly hideAnimation?: BubbleMotionInput;
}

export interface BubbleAssetTarget {
  readonly id: string;
  readonly isStage: boolean;
}

export interface BubbleImageCapability {
  readonly applyToTarget: (
    name: unknown,
    target: BubbleAssetTarget,
  ) => void | Promise<void>;
  readonly getMimeType: (name: unknown) => string;
  readonly isRegistered: (name: unknown) => boolean;
}

export interface BubbleAudioCapability {
  readonly playSound: (
    name: unknown,
    options?: Readonly<{ untilDone?: boolean }>,
  ) => Promise<void>;
  readonly isRegistered?: (name: unknown) => boolean;
  readonly getMimeType?: (name: unknown) => string;
}

export interface BubbleSurfaceTargets {
  readonly text: BubbleTextTarget;
  readonly portraitBase?: BubbleAssetTarget;
  readonly portraitBlink?: BubbleAssetTarget;
  readonly portraitLipSync?: BubbleAssetTarget;
  readonly continueIndicator?: BubbleAssetTarget;
  readonly continueIndicatorNext?: BubbleAssetTarget;
}

/** Host-owned safe URL. The host retains/releases the image resource. */
export interface BubbleFigureAttachment {
  readonly url: string;
  readonly alt: string;
  readonly onOpen: () => void;
}

export interface BubbleSurface {
  readonly targets: BubbleSurfaceTargets;
  setLayerVisible(layer: BubbleLayer, visible: boolean): void | Promise<void>;
  setFigure?(figure: BubbleFigureAttachment | undefined): void;
  /** Blend the two indicator targets. Older custom surfaces fall back to blink. */
  setContinueIndicatorMix?(progress: number): void;
  updateStyle(style: BubbleStyle): void | Promise<void>;
  show(): void | Promise<void>;
  hide(): void | Promise<void>;
  dispose(): void | Promise<void>;
  /** Optional host-native motion implementation. */
  animate?(motion: BubbleMotionInput): void | Promise<void>;
  /** Supplies wrapped lines to renderers that only receive a rasterized text size. */
  setTextLineCount?(count: number): void;
  /** Captures the currently rendered text size for RESERVED reveal layout. */
  captureTextLayout?(): void;
  clearTextLayout?(): void;
  /** Renders the built-in Scratch-compatible text and body as one surface. */
  renderScratchText?(layout: ScratchBubbleTextLayout): void | Promise<void>;
}

export interface BubbleSurfaceFactoryInput {
  readonly actor: unknown;
  readonly actorKey: string;
  readonly kind: BubbleKind;
  readonly style: BubbleStyle;
}

export type BubbleSurfaceFactory = (
  input: BubbleSurfaceFactoryInput,
) => BubbleSurface | Promise<BubbleSurface>;

export interface BubbleScheduler {
  setTimeout(callback: () => void, milliseconds: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface BubbleAnimationErrorContext {
  readonly actorKey: string;
  readonly layer: Exclude<BubbleLayer, "portraitBase">;
  readonly assetName: string;
}

export interface BubbleCompositionOptions {
  readonly imageResolver?: BubbleImageCapability;
  readonly audio?: BubbleAudioCapability;
  readonly textCapability: BubbleTextCapability;
  readonly createSurface: BubbleSurfaceFactory;
  /** Host viewport limit for text before actor-relative scale and portrait layout. */
  readonly getMaxTextWidth?: (style: BubbleStyle) => number;
  readonly scheduler?: BubbleScheduler;
  readonly onAnimationError?: (
    error: unknown,
    context: BubbleAnimationErrorContext,
  ) => void;
}

export interface ShowBubbleInput {
  readonly actor: unknown;
  readonly actorKey: string;
  readonly kind: BubbleKind;
  /** Plain text, or content runs carrying ruby annotations. */
  readonly text: BubbleContentInput;
  readonly styleName: string;
  readonly animationMode?: BubbleAnimationMode;
  readonly reveal?: BubbleRevealInput;
}

export interface BubbleHandle {
  readonly actorKey: string;
  readonly kind: BubbleKind;
  readonly animationMode: BubbleAnimationMode;
  setText(text: BubbleContentInput): Promise<void>;
  /** False for a surface that cannot display an interactive figure. */
  setFigure?(figure: BubbleFigureAttachment | undefined): boolean;
  updateStyle(style: BubbleStyleInput): Promise<void>;
  setAnimationMode(mode: BubbleAnimationMode): Promise<void>;
  revealNext(): Promise<boolean>;
  revealAll(): Promise<void>;
  finish(input?: BubbleFinishInput): Promise<void>;
  animate(motion: BubbleMotionInput): Promise<void>;
  close(): Promise<void>;
}

export interface BubbleComposition {
  defineStyle(input: BubbleStyleInput): void;
  hasActiveBubble(actorKey: unknown): boolean;
  show(input: ShowBubbleInput): Promise<BubbleHandle>;
  releaseTarget(actorKey: unknown): Promise<void>;
  releaseAll(): Promise<void>;
  dispose(): Promise<void>;
}

export type BubbleCompositionErrorCode =
  | "BUBBLE-COMPOSITION-001"
  | "BUBBLE-COMPOSITION-002"
  | "BUBBLE-COMPOSITION-003"
  | "BUBBLE-COMPOSITION-004"
  | "BUBBLE-COMPOSITION-005"
  | "BUBBLE-COMPOSITION-006"
  | "BUBBLE-COMPOSITION-007";

export class BubbleCompositionError extends Error {
  public readonly code: BubbleCompositionErrorCode;

  public constructor(code: BubbleCompositionErrorCode, message: string) {
    super(message);
    this.name = "BubbleCompositionError";
    this.code = code;
  }
}

interface NormalizedFrameAnimation extends BubbleFrameAnimation {
  readonly frames: readonly string[];
}

interface NormalizedPortrait extends BubblePortrait {
  readonly blink?: NormalizedFrameAnimation;
  readonly lipSync?: NormalizedFrameAnimation;
}

interface NormalizedStyle extends BubbleStyle {
  readonly portrait?: NormalizedPortrait;
  readonly continueIndicator?: BubbleContinueIndicator;
}

interface FrameLoop {
  start(options?: Readonly<{ primed?: boolean }>): Promise<void>;
  stop(options?: Readonly<{ reset?: boolean }>): Promise<void>;
}

const validKinds = new Set<BubbleKind>(["say", "think"]);
const validAnimationModes = new Set<BubbleAnimationMode>([
  "idle",
  "talking",
  "awaiting-continue",
]);
const validMotionNames = new Set<BubbleMotionName>([
  "fadeIn",
  "fadeOut",
  "floatIn",
  "floatOut",
  "zoomIn",
  "zoomOut",
  "riseUp",
  "sink",
  "shake",
  "explode",
  "animateBubbleShape",
]);
const validEases = new Set<BubbleEase>([
  "linear",
  "easeIn",
  "easeOut",
  "easeInOut",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireExactKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[],
  label: string,
): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(
    (key) => !Object.prototype.hasOwnProperty.call(value, key),
  );
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (missing.length > 0 || unknown.length > 0) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} has missing or unknown properties.`,
    );
  }
}

function requireName(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be a non-empty string.`,
    );
  }
  return value.trim();
}

function requireAssetName(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be a non-empty string.`,
    );
  }
  return value;
}

function normalizeAnimation(
  value: unknown,
  label: string,
  minimumFrames: number,
): NormalizedFrameAnimation {
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be an object.`,
    );
  }
  requireExactKeys(value, ["frames", "frameIntervalSeconds"], [], label);
  if (!Array.isArray(value.frames) || value.frames.length < minimumFrames) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.frames must contain at least ${minimumFrames} image asset name${minimumFrames === 1 ? "" : "s"}.`,
    );
  }
  const frames = Object.freeze(
    value.frames.map((frame, index) =>
      requireAssetName(frame, `${label}.frames[${index}]`),
    ),
  );
  const interval = value.frameIntervalSeconds;
  if (
    typeof interval !== "number" ||
    !Number.isFinite(interval) ||
    interval <= 0
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.frameIntervalSeconds must be a positive finite number.`,
    );
  }
  return Object.freeze({ frames, frameIntervalSeconds: interval });
}

function normalizeContinueIndicator(value: unknown): BubbleContinueIndicator {
  const label = "Bubble continue indicator";
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be an object.`,
    );
  }
  requireExactKeys(
    value,
    ["frames"],
    ["frameIntervalSeconds", "periodSeconds", "mode"],
    label,
  );
  for (const key of ["periodSeconds", "frameIntervalSeconds"] as const) {
    const number = value[key];
    if (
      number !== undefined &&
      (typeof number !== "number" || !Number.isFinite(number) || number <= 0)
    ) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-001",
        `${label}.${key} must be a positive finite number.`,
      );
    }
  }
  const mode = value.mode ?? "crossfade";
  if (mode !== "crossfade" && mode !== "blink") {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.mode must be crossfade or blink.`,
    );
  }
  const count = Array.isArray(value.frames) ? value.frames.length : 0;
  const period =
    value.periodSeconds ??
    (value.frameIntervalSeconds === undefined
      ? 2
      : Number(value.frameIntervalSeconds) * count);
  const animation = normalizeAnimation(
    { frames: value.frames, frameIntervalSeconds: Number(period) / count },
    label,
    2,
  );
  return Object.freeze({ ...animation, periodSeconds: Number(period), mode });
}

function normalizePortrait(value: unknown): NormalizedPortrait {
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Bubble portrait must be an object.",
    );
  }
  requireExactKeys(
    value,
    ["base"],
    ["blink", "lipSync", "placement", "offset", "cornerRadius"],
    "Bubble portrait",
  );
  const blink =
    value.blink === undefined
      ? undefined
      : normalizeAnimation(value.blink, "Bubble portrait blink", 1);
  const lipSync =
    value.lipSync === undefined
      ? undefined
      : normalizeAnimation(value.lipSync, "Bubble portrait lip-sync", 1);
  let placement: BubblePortraitPlacement;
  let offset: BubblePortraitOffset;
  let cornerRadius: number;
  try {
    placement = normalizeBubblePortraitPlacement(
      value.placement ?? defaultBubblePortraitPlacement,
    );
    offset =
      value.offset === undefined
        ? defaultBubblePortraitOffset
        : normalizeBubblePortraitOffset(
            value.offset as BubblePortraitOffsetInput,
          );
    cornerRadius = normalizeBubblePortraitCornerRadius(
      value.cornerRadius ?? defaultBubblePortraitCornerRadius,
    );
  } catch (error) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      error instanceof Error
        ? error.message
        : "Bubble portrait layout is invalid.",
    );
  }
  return Object.freeze({
    base: requireAssetName(value.base, "Bubble portrait base"),
    ...(blink === undefined ? {} : { blink }),
    ...(lipSync === undefined ? {} : { lipSync }),
    placement,
    offset,
    cornerRadius,
  });
}

function normalizeMotion(value: unknown, label: string): BubbleMotionInput {
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be an object.`,
    );
  }
  requireExactKeys(
    value,
    ["name"],
    [
      "durationSeconds",
      "ease",
      "direction",
      "count",
      "relativeScale",
      "speed",
      "visualStyle",
    ],
    label,
  );
  if (!validMotionNames.has(value.name as BubbleMotionName)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.name is not a supported Bubble motion.`,
    );
  }
  const numberField = (
    key: string,
    minimum: number,
    integer = false,
  ): number | undefined => {
    const candidate = value[key];
    if (candidate === undefined) return undefined;
    if (
      typeof candidate !== "number" ||
      !Number.isFinite(candidate) ||
      candidate < minimum ||
      (integer && !Number.isInteger(candidate))
    ) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-001",
        `${label}.${key} is invalid.`,
      );
    }
    return candidate;
  };
  const durationSeconds = numberField("durationSeconds", 0);
  const count = numberField("count", 1, true);
  const relativeScale = numberField("relativeScale", 0);
  const speed = numberField("speed", 0);
  const direction = value.direction;
  if (
    direction !== undefined &&
    typeof direction !== "number" &&
    typeof direction !== "string"
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.direction is invalid.`,
    );
  }
  const ease = value.ease ?? "easeInOut";
  if (typeof ease !== "string" || !validEases.has(ease as BubbleEase)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.ease is invalid.`,
    );
  }
  const visualStyle = value.visualStyle;
  if (
    visualStyle !== undefined &&
    (typeof visualStyle !== "string" ||
      !bubbleVisualStyles.includes(visualStyle as BubbleVisualStyle))
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label}.visualStyle is invalid.`,
    );
  }
  return Object.freeze({
    name: value.name as BubbleMotionName,
    ...(durationSeconds === undefined ? {} : { durationSeconds }),
    ease: ease as BubbleEase,
    ...(direction === undefined ? {} : { direction }),
    ...(count === undefined ? {} : { count }),
    ...(relativeScale === undefined ? {} : { relativeScale }),
    ...(speed === undefined ? {} : { speed }),
    ...(visualStyle === undefined
      ? {}
      : { visualStyle: visualStyle as BubbleVisualStyle }),
  });
}

function normalizeAudio(value: unknown): BubbleAudioInput | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Bubble audio must be an object.",
    );
  }
  requireExactKeys(value, [], ["voice", "reveal", "finish"], "Bubble audio");
  const result: Record<string, string> = {};
  for (const key of ["voice", "reveal", "finish"] as const) {
    const asset = value[key];
    if (asset !== undefined)
      result[key] = requireAssetName(asset, `Bubble audio ${key}`);
  }
  return Object.freeze(result);
}

/** Colours are written into SVG attributes, so only plain CSS colour tokens are accepted. */
function requireBubbleColor(value: unknown, label: string): string {
  if (
    typeof value !== "string" ||
    !/^(?:#[0-9a-f]{3,8}|[a-z]+|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s]+\))$/iu.test(
      value.trim(),
    ) ||
    /^url$/iu.test(value.trim())
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `${label} must be a CSS colour such as #dbeeff or rgb(219, 238, 255).`,
    );
  }
  return value.trim();
}

function normalizeStyle(value: unknown): NormalizedStyle {
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Bubble style must be an object.",
    );
  }
  requireExactKeys(
    value,
    ["name", "textStyle"],
    [
      "placement",
      "maxWidth",
      "textLocale",
      "distance",
      "tailLength",
      "offset",
      "visualStyle",
      "fillColor",
      "borderColor",
      "portrait",
      "continueIndicator",
      "reveal",
      "audio",
      "showAnimation",
      "hideAnimation",
    ],
    "Bubble style",
  );
  const portrait =
    value.portrait === undefined
      ? undefined
      : normalizePortrait(value.portrait);
  const continueIndicator =
    value.continueIndicator === undefined
      ? undefined
      : normalizeContinueIndicator(value.continueIndicator);
  let reveal: NormalizedBubbleReveal | undefined;
  if (value.reveal !== undefined) {
    try {
      reveal = normalizeBubbleReveal(value.reveal);
    } catch (error) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-001",
        error instanceof Error ? error.message : "Bubble reveal is invalid.",
      );
    }
  }
  const audio = normalizeAudio(value.audio);
  const showAnimation =
    value.showAnimation === undefined
      ? undefined
      : normalizeMotion(value.showAnimation, "Bubble showAnimation");
  const hideAnimation =
    value.hideAnimation === undefined
      ? undefined
      : normalizeMotion(value.hideAnimation, "Bubble hideAnimation");
  let placement: BubblePlacement;
  try {
    placement = normalizeBubblePlacement(
      value.placement ?? defaultBubblePlacementInput,
    );
  } catch (error) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      error instanceof Error ? error.message : "Bubble placement is invalid.",
    );
  }
  let distance: number;
  let tailLength: number;
  let offset: BubbleOffset;
  try {
    distance = normalizeBubbleDistance(value.distance ?? defaultBubbleDistance);
    tailLength = normalizeBubbleTailLength(
      value.tailLength ?? defaultBubbleTailLength,
    );
    offset =
      value.offset === undefined
        ? defaultBubbleOffset
        : normalizeBubbleOffset(value.offset);
  } catch (error) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      error instanceof Error
        ? error.message
        : "Bubble actor-relative transform is invalid.",
    );
  }
  const visualStyle = value.visualStyle ?? "NORMAL";
  if (
    typeof visualStyle !== "string" ||
    !bubbleVisualStyles.includes(visualStyle as BubbleVisualStyle)
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      `Unsupported Bubble visual style: ${String(visualStyle)}`,
    );
  }
  let maxWidth: number | undefined;
  if (value.maxWidth !== undefined) {
    if (
      typeof value.maxWidth !== "number" ||
      !Number.isFinite(value.maxWidth) ||
      value.maxWidth <= 0
    ) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-001",
        "Bubble style maxWidth must be a positive finite number.",
      );
    }
    maxWidth = value.maxWidth;
  }
  const textLocale =
    value.textLocale === undefined
      ? undefined
      : requireName(value.textLocale, "Bubble style text locale");
  const fillColor =
    value.fillColor === undefined
      ? undefined
      : requireBubbleColor(value.fillColor, "Bubble style fillColor");
  const borderColor =
    value.borderColor === undefined
      ? undefined
      : requireBubbleColor(value.borderColor, "Bubble style borderColor");
  const layoutProfile = bubbleLayoutProfileForStyleInput(value);
  return Object.freeze({
    name: requireName(value.name, "Bubble style name"),
    textStyle: requireName(value.textStyle, "Bubble text style name"),
    layoutProfile,
    ...(maxWidth === undefined ? {} : { maxWidth }),
    ...(textLocale === undefined ? {} : { textLocale }),
    placement,
    distance,
    tailLength,
    offset,
    visualStyle: visualStyle as BubbleVisualStyle,
    ...(fillColor === undefined ? {} : { fillColor }),
    ...(borderColor === undefined ? {} : { borderColor }),
    ...(portrait === undefined ? {} : { portrait }),
    ...(continueIndicator === undefined ? {} : { continueIndicator }),
    ...(reveal === undefined ? {} : { reveal }),
    ...(audio === undefined ? {} : { audio }),
    ...(showAnimation === undefined ? {} : { showAnimation }),
    ...(hideAnimation === undefined ? {} : { hideAnimation }),
  });
}

function validateImageResolver(
  value: unknown,
): BubbleImageCapability | undefined {
  if (value === undefined) return undefined;
  if (
    !isRecord(value) ||
    typeof value.applyToTarget !== "function" ||
    typeof value.getMimeType !== "function" ||
    typeof value.isRegistered !== "function"
  ) {
    throw new TypeError(
      "Bubble image capability must provide applyToTarget, getMimeType, and isRegistered.",
    );
  }
  return value as unknown as BubbleImageCapability;
}

function validateAudioCapability(
  value: unknown,
): BubbleAudioCapability | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value) || typeof value.playSound !== "function") {
    throw new TypeError("Bubble audio capability must provide playSound.");
  }
  if (
    value.isRegistered !== undefined &&
    typeof value.isRegistered !== "function"
  ) {
    throw new TypeError(
      "Bubble audio capability isRegistered must be a function.",
    );
  }
  if (
    value.getMimeType !== undefined &&
    typeof value.getMimeType !== "function"
  ) {
    throw new TypeError(
      "Bubble audio capability getMimeType must be a function.",
    );
  }
  return value as unknown as BubbleAudioCapability;
}

function requireImageResolver(
  value: BubbleImageCapability | undefined,
): BubbleImageCapability {
  if (value === undefined) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-006",
      "Bubble image assets require an image capability. Provide options.imageResolver.",
    );
  }
  return value;
}

function validateTextCapability(value: unknown): BubbleTextCapability {
  if (
    !isRecord(value) ||
    typeof value.setText !== "function" ||
    typeof value.releaseTarget !== "function"
  ) {
    throw new TypeError(
      "Bubble text capability must provide setText and releaseTarget.",
    );
  }
  return value as unknown as BubbleTextCapability;
}

function defaultScheduler(): BubbleScheduler {
  return Object.freeze({
    setTimeout: (callback: () => void, milliseconds: number) =>
      globalThis.setTimeout(callback, milliseconds),
    clearTimeout: (handle: unknown) =>
      globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
  });
}

function validateScheduler(value: unknown): BubbleScheduler {
  if (
    !isRecord(value) ||
    typeof value.setTimeout !== "function" ||
    typeof value.clearTimeout !== "function"
  ) {
    throw new TypeError(
      "Bubble scheduler must provide setTimeout and clearTimeout.",
    );
  }
  return value as unknown as BubbleScheduler;
}

function validateAssetTarget(value: unknown, label: string): BubbleAssetTarget {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    typeof value.isStage !== "boolean"
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-004",
      `${label} must provide id and isStage.`,
    );
  }
  return value as unknown as BubbleAssetTarget;
}

function validateTextTarget(value: unknown): BubbleTextTarget {
  if (typeof value !== "object" || value === null) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-004",
      "Bubble text target must be a non-null object.",
    );
  }
  return value;
}

function validateSurface(
  value: unknown,
  style: NormalizedStyle,
): BubbleSurface {
  if (
    !isRecord(value) ||
    !isRecord(value.targets) ||
    typeof value.setLayerVisible !== "function" ||
    typeof value.updateStyle !== "function" ||
    typeof value.show !== "function" ||
    typeof value.hide !== "function" ||
    typeof value.dispose !== "function"
  ) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-004",
      "Bubble surface is invalid.",
    );
  }
  const targets = value.targets;
  validateTextTarget(targets.text);
  const assetTargetIds = new Set<string>();
  const requireLayerTarget = (
    key: keyof Omit<BubbleSurfaceTargets, "text">,
    required: boolean,
  ): void => {
    const target = targets[key];
    if (!required && target === undefined) return;
    const validated = validateAssetTarget(target, `Bubble surface ${key}`);
    if (assetTargetIds.has(validated.id)) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-004",
        "Bubble image layers must use distinct target IDs.",
      );
    }
    assetTargetIds.add(validated.id);
  };
  requireLayerTarget("portraitBase", style.portrait !== undefined);
  requireLayerTarget("portraitBlink", style.portrait?.blink !== undefined);
  requireLayerTarget("portraitLipSync", style.portrait?.lipSync !== undefined);
  requireLayerTarget(
    "continueIndicator",
    style.continueIndicator !== undefined,
  );
  requireLayerTarget("continueIndicatorNext", false);
  return value as unknown as BubbleSurface;
}

function requireImageAsset(
  imageResolver: BubbleImageCapability | undefined,
  name: string,
): void {
  if (imageResolver === undefined) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-006",
      `Bubble image capability is required for: ${name}. Provide options.imageResolver.`,
    );
  }
  if (!imageResolver.isRegistered(name)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-003",
      `Bubble image asset is not registered: ${name}`,
    );
  }
  const mimeType = imageResolver.getMimeType(name);
  if (!mimeType.startsWith("image/")) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-003",
      `Bubble asset is not an image: ${name}`,
    );
  }
}

function requireAudioAsset(
  audio: BubbleAudioCapability | undefined,
  name: string,
): void {
  if (audio === undefined) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-006",
      `Bubble audio assets require an audio capability: ${name}. Provide options.audio.`,
    );
  }
  if (audio.isRegistered?.(name) === false) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-003",
      `Bubble audio asset is not registered: ${name}`,
    );
  }
  const mimeType = audio.getMimeType?.(name);
  if (mimeType !== undefined && !mimeType.startsWith("audio/")) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-003",
      `Bubble asset is not audio: ${name}`,
    );
  }
}

function styleAssetNames(style: NormalizedStyle): readonly string[] {
  return [
    ...(style.portrait === undefined
      ? []
      : [
          style.portrait.base,
          ...(style.portrait.blink?.frames ?? []),
          ...(style.portrait.lipSync?.frames ?? []),
        ]),
    ...(style.continueIndicator?.frames ?? []),
  ];
}

/**
 * Ruby annotations must never be dropped silently, so content that carries a
 * ruby run requires a text capability that implements the rich path.
 */
function requireRichTextCapability(
  textCapability: BubbleTextCapability,
): NonNullable<BubbleTextCapability["setRichText"]> {
  const setRichText = textCapability.setRichText;
  if (typeof setRichText !== "function") {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-007",
      "Bubble ruby content requires the text capability setRichText method.",
    );
  }
  return setRichText;
}

/**
 * Splits content into reveal chunks, preferring a capability that lays the
 * runs out itself. The Bubble fallback keeps every ruby run whole.
 */
function splitContentForReveal(
  content: BubbleContent,
  reveal: NormalizedBubbleReveal,
  styleName: string,
  textCapability: BubbleTextCapability,
): readonly BubbleContent[] {
  if (
    !isPlainBubbleContent(content) &&
    typeof textCapability.splitRichText === "function"
  ) {
    return textCapability.splitRichText({ reveal, runs: content, styleName });
  }
  return splitBubbleContent(content, reveal);
}

function formatBubbleText(
  text: string,
  style: BubbleStyle,
  textCapability: BubbleTextCapability,
): string {
  if (style.layoutProfile === "scratch-default") {
    return layoutScratchBubbleText(text, (candidate) =>
      typeof textCapability.measureText === "function"
        ? textCapability.measureText({
            styleName: style.textStyle,
            text: candidate,
          })
        : Number.NaN,
    ).text;
  }
  if (style.maxWidth === undefined) return text;
  if (typeof textCapability.measureText !== "function") {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-007",
      "Bubble style maxWidth requires the text capability measureText method.",
    );
  }
  const layout = wrapText({
    text,
    maxWidth: style.maxWidth,
    ...(style.textLocale === undefined ? {} : { locale: style.textLocale }),
    measureText: (candidate) =>
      textCapability.measureText?.({
        styleName: style.textStyle,
        text: candidate,
      }) ?? 0,
  });
  return layout.lines.map(({ text: line }) => line).join("\n");
}

function aggregateErrors(errors: unknown[], message: string): void {
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, message);
}

function createFrameLoop(options: {
  readonly actorKey: string;
  readonly layer: Exclude<BubbleLayer, "portraitBase">;
  readonly animation: NormalizedFrameAnimation;
  readonly target: BubbleAssetTarget;
  readonly imageResolver: BubbleImageCapability;
  readonly scheduler: BubbleScheduler;
  readonly crossfade?: Readonly<{
    target: BubbleAssetTarget;
    setMix: (progress: number) => void;
  }>;
  readonly onError?: BubbleCompositionOptions["onAnimationError"];
}): FrameLoop {
  let running = false;
  let generation = 0;
  let frameIndex = 0;
  let timer: unknown;
  let pending = Promise.resolve();
  let elapsed = 0;
  let primary = true;
  const interval = options.animation.frameIntervalSeconds * 1000;

  const applyFrame = async (index: number): Promise<void> => {
    const assetName = options.animation.frames[index];
    if (assetName === undefined) return;
    await options.imageResolver.applyToTarget(assetName, options.target);
  };

  const reportError = (error: unknown, assetName: string): void => {
    options.onError?.(
      error,
      Object.freeze({
        actorKey: options.actorKey,
        layer: options.layer,
        assetName,
      }),
    );
  };

  const schedule = (expectedGeneration: number): void => {
    timer = options.scheduler.setTimeout(() => {
      timer = undefined;
      if (!running || generation !== expectedGeneration) return;
      frameIndex = (frameIndex + 1) % options.animation.frames.length;
      const assetName = options.animation.frames[frameIndex];
      pending = pending
        .then(() => applyFrame(frameIndex))
        .catch((error: unknown) => {
          running = false;
          generation += 1;
          reportError(error, assetName ?? "");
        })
        .then(() => {
          if (running && generation === expectedGeneration) {
            schedule(expectedGeneration);
          }
        });
    }, interval);
  };

  const scheduleFade = (expectedGeneration: number): void => {
    const step = Math.min(16, interval - elapsed);
    timer = options.scheduler.setTimeout(() => {
      timer = undefined;
      pending = pending
        .then(async () => {
          if (!running || generation !== expectedGeneration) return;
          elapsed += step;
          const progress = Math.min(1, elapsed / interval);
          options.crossfade!.setMix(primary ? progress : 1 - progress);
          if (progress === 1) {
            frameIndex = (frameIndex + 1) % options.animation.frames.length;
            primary = !primary;
            elapsed = 0;
            // Two-frame loops keep both images resident throughout the animation.
            if (options.animation.frames.length > 2) {
              const next =
                options.animation.frames[
                  (frameIndex + 1) % options.animation.frames.length
                ]!;
              await options.imageResolver.applyToTarget(
                next,
                primary ? options.crossfade!.target : options.target,
              );
            }
          }
          if (running && generation === expectedGeneration)
            scheduleFade(expectedGeneration);
        })
        .catch((error: unknown) => {
          running = false;
          generation += 1;
          reportError(error, options.animation.frames[frameIndex] ?? "");
        });
    }, step);
  };

  return Object.freeze({
    async start(
      startOptions: Readonly<{ primed?: boolean }> = {},
    ): Promise<void> {
      if (running) return;
      running = true;
      generation += 1;
      const expectedGeneration = generation;
      frameIndex = 0;
      if (options.crossfade) {
        elapsed = 0;
        primary = true;
        options.crossfade.setMix(0);
        await applyFrame(0);
        await options.imageResolver.applyToTarget(
          options.animation.frames[1]!,
          options.crossfade.target,
        );
      } else if (!(startOptions.primed ?? false)) await applyFrame(frameIndex);
      if (!running || generation !== expectedGeneration) return;
      if (options.crossfade) scheduleFade(expectedGeneration);
      else schedule(expectedGeneration);
    },
    async stop(stopOptions: Readonly<{ reset?: boolean }> = {}): Promise<void> {
      const wasRunning = running;
      running = false;
      generation += 1;
      if (timer !== undefined) options.scheduler.clearTimeout(timer);
      timer = undefined;
      await pending;
      if ((stopOptions.reset ?? false) && (wasRunning || frameIndex !== 0)) {
        frameIndex = 0;
        await applyFrame(frameIndex);
      }
    },
  });
}

interface NormalizedShowBubbleInput {
  readonly actor: unknown;
  readonly actorKey: string;
  readonly kind: BubbleKind;
  readonly content: BubbleContent;
  readonly styleName: string;
  readonly animationMode: BubbleAnimationMode;
  readonly reveal?: NormalizedBubbleReveal;
}

function normalizeShowInput(value: unknown): NormalizedShowBubbleInput {
  if (!isRecord(value)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Show bubble input must be an object.",
    );
  }
  requireExactKeys(
    value,
    ["actor", "actorKey", "kind", "text", "styleName"],
    ["animationMode", "reveal"],
    "Show bubble input",
  );
  if (!validKinds.has(value.kind as BubbleKind)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Bubble kind must be say or think.",
    );
  }
  let content: BubbleContent;
  try {
    content = normalizeBubbleContent(value.text);
  } catch (error) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      error instanceof Error ? error.message : "Bubble text is invalid.",
    );
  }
  const animationMode = value.animationMode ?? "talking";
  if (!validAnimationModes.has(animationMode as BubbleAnimationMode)) {
    throw new BubbleCompositionError(
      "BUBBLE-COMPOSITION-001",
      "Bubble animation mode is invalid.",
    );
  }
  let reveal: NormalizedBubbleReveal | undefined;
  if (value.reveal !== undefined) {
    try {
      reveal = normalizeBubbleReveal(value.reveal);
    } catch (error) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-001",
        error instanceof Error ? error.message : "Bubble reveal is invalid.",
      );
    }
  }
  return {
    actor: value.actor,
    actorKey: requireName(value.actorKey, "Bubble actor key"),
    kind: value.kind as BubbleKind,
    content,
    styleName: requireName(value.styleName, "Bubble style name"),
    animationMode: animationMode as BubbleAnimationMode,
    ...(reveal === undefined ? {} : { reveal }),
  };
}

export function createBubbleComposition(
  options: BubbleCompositionOptions,
): BubbleComposition {
  if (!isRecord(options)) {
    throw new TypeError("Bubble composition options must be an object.");
  }
  const imageResolver = validateImageResolver(options.imageResolver);
  const audio = validateAudioCapability(options.audio);
  const textCapability = validateTextCapability(options.textCapability);
  if (typeof options.createSurface !== "function") {
    throw new TypeError("Bubble composition createSurface must be a function.");
  }
  if (
    options.onAnimationError !== undefined &&
    typeof options.onAnimationError !== "function"
  ) {
    throw new TypeError(
      "Bubble composition onAnimationError must be a function.",
    );
  }
  const scheduler = validateScheduler(options.scheduler ?? defaultScheduler());
  const styles = new Map<string, NormalizedStyle>();
  const active = new Map<string, BubbleHandle>();
  const actorQueues = new Map<string, Promise<unknown>>();
  let disposed = false;

  const ensureActive = (): void => {
    if (disposed) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-005",
        "Bubble composition has been disposed.",
      );
    }
  };

  const enqueueActor = async <T>(
    actorKey: string,
    operation: () => Promise<T>,
  ): Promise<T> => {
    const previous = actorQueues.get(actorKey) ?? Promise.resolve();
    const current = previous.catch(() => undefined).then(operation);
    actorQueues.set(actorKey, current);
    try {
      return await current;
    } finally {
      if (actorQueues.get(actorKey) === current) actorQueues.delete(actorKey);
    }
  };

  const showNow = async (
    input: NormalizedShowBubbleInput,
  ): Promise<BubbleHandle> => {
    ensureActive();
    const style = styles.get(input.styleName);
    if (!style) {
      throw new BubbleCompositionError(
        "BUBBLE-COMPOSITION-002",
        `Bubble style is not defined: ${input.styleName}`,
      );
    }
    let activeStyle: NormalizedStyle = style;
    if (input.reveal !== undefined) {
      activeStyle = Object.freeze({
        ...style,
        layoutProfile: "custom",
        reveal: input.reveal,
      });
    }
    let currentContent = input.content;
    const resolveStyleImageCapability = (
      nextStyle: BubbleStyle,
    ): BubbleImageCapability | undefined => {
      const assetNames = new Set(styleAssetNames(nextStyle));
      const nextImageResolver =
        assetNames.size === 0 ? undefined : requireImageResolver(imageResolver);
      for (const assetName of assetNames) {
        requireImageAsset(nextImageResolver, assetName);
      }
      return nextImageResolver;
    };
    const styleImageResolver = resolveStyleImageCapability(activeStyle);
    for (const audioAsset of [
      activeStyle.audio?.voice,
      activeStyle.audio?.reveal,
      activeStyle.audio?.finish,
      activeStyle.reveal?.sound,
    ]) {
      if (audioAsset !== undefined) requireAudioAsset(audio, audioAsset);
    }
    const playAudio = async (
      assetName: string | undefined,
      untilDone = false,
    ): Promise<void> => {
      if (assetName === undefined || audio === undefined) return;
      await audio.playSound(assetName, { untilDone });
    };

    const primeStyleImages = async (
      nextStyle: BubbleStyle,
      nextImageResolver: BubbleImageCapability | undefined,
      nextSurface: BubbleSurface,
    ): Promise<void> => {
      const imageCapability =
        styleAssetNames(nextStyle).length === 0
          ? undefined
          : requireImageResolver(nextImageResolver);
      const operations: Array<Promise<void>> = [];
      if (nextStyle.portrait) {
        const capability = requireImageResolver(imageCapability);
        operations.push(
          Promise.resolve(
            capability.applyToTarget(
              nextStyle.portrait.base,
              nextSurface.targets.portraitBase as BubbleAssetTarget,
            ),
          ),
        );
        const blinkFirst = nextStyle.portrait.blink?.frames[0];
        if (blinkFirst !== undefined) {
          operations.push(
            Promise.resolve(
              capability.applyToTarget(
                blinkFirst,
                nextSurface.targets.portraitBlink as BubbleAssetTarget,
              ),
            ),
          );
        }
        const lipSyncFirst = nextStyle.portrait.lipSync?.frames[0];
        if (lipSyncFirst !== undefined) {
          operations.push(
            Promise.resolve(
              capability.applyToTarget(
                lipSyncFirst,
                nextSurface.targets.portraitLipSync as BubbleAssetTarget,
              ),
            ),
          );
        }
      }
      nextSurface.setContinueIndicatorMix?.(0);
      const continueFirst = nextStyle.continueIndicator?.frames[0];
      if (continueFirst !== undefined) {
        const capability = requireImageResolver(imageCapability);
        operations.push(
          Promise.resolve(
            capability.applyToTarget(
              continueFirst,
              nextSurface.targets.continueIndicator as BubbleAssetTarget,
            ),
          ),
        );
      }
      await Promise.all(operations);
    };

    const createStyleLoops = (
      nextStyle: BubbleStyle,
      nextImageResolver: BubbleImageCapability | undefined,
      nextSurface: BubbleSurface,
    ): void => {
      blinkLoop =
        nextStyle.portrait?.blink === undefined
          ? undefined
          : createFrameLoop({
              actorKey: input.actorKey,
              layer: "portraitBlink",
              animation: nextStyle.portrait.blink,
              target: nextSurface.targets.portraitBlink as BubbleAssetTarget,
              imageResolver: requireImageResolver(nextImageResolver),
              scheduler,
              ...(options.onAnimationError === undefined
                ? {}
                : { onError: options.onAnimationError }),
            });
      lipSyncLoop =
        nextStyle.portrait?.lipSync === undefined
          ? undefined
          : createFrameLoop({
              actorKey: input.actorKey,
              layer: "portraitLipSync",
              animation: nextStyle.portrait.lipSync,
              target: nextSurface.targets.portraitLipSync as BubbleAssetTarget,
              imageResolver: requireImageResolver(nextImageResolver),
              scheduler,
              ...(options.onAnimationError === undefined
                ? {}
                : { onError: options.onAnimationError }),
            });
      indicatorLoop =
        nextStyle.continueIndicator === undefined
          ? undefined
          : createFrameLoop({
              actorKey: input.actorKey,
              layer: "continueIndicator",
              animation: nextStyle.continueIndicator,
              ...(nextStyle.continueIndicator.mode === "crossfade" &&
              nextSurface.targets.continueIndicatorNext &&
              nextSurface.setContinueIndicatorMix
                ? {
                    crossfade: {
                      target: nextSurface.targets.continueIndicatorNext,
                      setMix: (progress: number) =>
                        nextSurface.setContinueIndicatorMix!(progress),
                    },
                  }
                : {}),
              target: nextSurface.targets
                .continueIndicator as BubbleAssetTarget,
              imageResolver: requireImageResolver(nextImageResolver),
              scheduler,
              ...(options.onAnimationError === undefined
                ? {}
                : { onError: options.onAnimationError }),
            });
    };

    const previous = active.get(input.actorKey);
    if (previous) await previous.close();

    let surface: BubbleSurface | undefined;
    let textOwned = false;
    let surfaceVisible = false;
    let blinkLoop: FrameLoop | undefined;
    let lipSyncLoop: FrameLoop | undefined;
    let indicatorLoop: FrameLoop | undefined;
    let reveal = activeStyle.reveal;
    let revealChunks: readonly BubbleContent[] = reveal
      ? splitContentForReveal(
          input.content,
          reveal,
          activeStyle.textStyle,
          textCapability,
        )
      : Object.freeze([input.content]);
    let revealedCount = reveal ? Math.min(1, revealChunks.length) : 1;
    let revealTimer: unknown;
    let revealGeneration = 0;
    try {
      surface = validateSurface(
        await options.createSurface(
          Object.freeze({
            actor: input.actor,
            actorKey: input.actorKey,
            kind: input.kind,
            style: activeStyle,
          }),
        ),
        activeStyle,
      );
      const applyRichText = (
        content: BubbleContent,
        nextStyle: BubbleStyle,
        target: BubbleTextTarget,
      ): void => {
        requireRichTextCapability(textCapability)({
          runs: content,
          styleName: nextStyle.textStyle,
          target,
          ...(nextStyle.maxWidth === undefined
            ? {}
            : { maxWidth: nextStyle.maxWidth }),
        });
        textOwned = true;
      };
      /**
       * The whole bubble content, not the currently revealed slice, selects
       * the path. A partially revealed prefix that happens to carry no ruby
       * must not fall back to the plain renderer mid-reveal.
       */
      const usesRichPath = (): boolean => !isPlainBubbleContent(currentContent);
      const textLayoutStyle = (
        content: BubbleContent,
        style: BubbleStyle,
      ): BubbleStyle => {
        const viewportWidth = options.getMaxTextWidth?.(style);
        if (viewportWidth === undefined) return style;
        if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
          throw new BubbleCompositionError(
            "BUBBLE-COMPOSITION-007",
            "Host text width must be positive and finite.",
          );
        }
        // Rich layout providers may reserve maxWidth even when the text is short.
        if (
          style.maxWidth === undefined &&
          usesRichPath() &&
          (textCapability.measureRichText?.({
            runs: content,
            styleName: style.textStyle,
          }) ?? Number.POSITIVE_INFINITY) <= viewportWidth
        )
          return style;
        return {
          ...style,
          maxWidth: Math.min(
            style.maxWidth ?? Number.POSITIVE_INFINITY,
            viewportWidth,
          ),
        };
      };
      const applyPlainText = (rawText: string, style: BubbleStyle): void => {
        if (!surface) return;
        const text = formatBubbleText(rawText, style, textCapability);
        surface.setTextLineCount?.(text.split("\n").length);
        textCapability.setText({
          styleName: style.textStyle,
          target: surface.targets.text,
          text,
        });
        textOwned = true;
      };
      const applySurfaceContent = async (
        content: BubbleContent,
        nextStyle: BubbleStyle = activeStyle,
      ): Promise<void> => {
        nextStyle = textLayoutStyle(content, nextStyle);
        if (usesRichPath()) {
          if (!surface) return;
          if (
            nextStyle.layoutProfile === "scratch-default" &&
            surface.renderScratchText
          ) {
            throw new BubbleCompositionError(
              "BUBBLE-COMPOSITION-007",
              "Bubble ruby content requires a rich text capability; the scratch-default surface renders plain text only.",
            );
          }
          applyRichText(content, nextStyle, surface.targets.text);
          return;
        }
        const rawText = bubbleContentPlainText(content);
        if (
          nextStyle.layoutProfile === "scratch-default" &&
          surface?.renderScratchText
        ) {
          const layout = layoutScratchBubbleText(rawText, (candidate) =>
            typeof textCapability.measureText === "function"
              ? textCapability.measureText({
                  styleName: nextStyle.textStyle,
                  text: candidate,
                })
              : Number.NaN,
          );
          await surface.renderScratchText(layout);
          return;
        }
        applyPlainText(rawText, nextStyle);
      };
      const applyReservedLayout = (
        content: BubbleContent,
        nextStyle: BubbleStyle = activeStyle,
      ): void => {
        if (!surface) return;
        nextStyle = textLayoutStyle(content, nextStyle);
        if (!usesRichPath()) {
          applyPlainText(bubbleContentPlainText(content), nextStyle);
        } else {
          applyRichText(content, nextStyle, surface.targets.text);
        }
        surface.captureTextLayout?.();
      };
      if (reveal?.layout === "RESERVED") applyReservedLayout(input.content);
      await applySurfaceContent(
        reveal
          ? revealedBubbleContent(revealChunks, revealedCount)
          : input.content,
      );

      await primeStyleImages(activeStyle, styleImageResolver, surface);
      createStyleLoops(activeStyle, styleImageResolver, surface);

      let currentAnimationMode: BubbleAnimationMode = "idle";
      let closed = false;
      let transitionTail = Promise.resolve();

      const renderVisibleText = async (): Promise<void> => {
        if (!surface) return;
        const visible = reveal
          ? revealedBubbleContent(revealChunks, revealedCount)
          : currentContent;
        await applySurfaceContent(visible);
        await surface.show();
      };
      const stopRevealTimer = (): void => {
        revealGeneration += 1;
        if (revealTimer !== undefined) scheduler.clearTimeout(revealTimer);
        revealTimer = undefined;
      };
      const advanceReveal = async (): Promise<boolean> => {
        if (!reveal || revealedCount >= revealChunks.length) return false;
        revealedCount += 1;
        await renderVisibleText();
        await playAudio(reveal.sound ?? activeStyle.audio?.reveal);
        if (revealedCount >= revealChunks.length) stopRevealTimer();
        return true;
      };
      const scheduleReveal = (): void => {
        if (
          !reveal ||
          reveal.intervalSeconds <= 0 ||
          revealedCount >= revealChunks.length
        )
          return;
        const expectedGeneration = revealGeneration;
        revealTimer = scheduler.setTimeout(() => {
          revealTimer = undefined;
          if (closed || expectedGeneration !== revealGeneration) return;
          transitionTail = transitionTail
            .then(() => advanceReveal())
            .then(() => scheduleReveal());
        }, reveal.intervalSeconds * 1000);
      };

      const applyAnimationMode = async (
        mode: BubbleAnimationMode,
      ): Promise<void> => {
        if (mode === currentAnimationMode) return;
        if (mode === "talking") {
          await indicatorLoop?.stop();
          await surface?.setLayerVisible("continueIndicator", false);
          await surface?.setLayerVisible(
            "portraitLipSync",
            lipSyncLoop !== undefined,
          );
          await lipSyncLoop?.start({ primed: true });
        } else if (mode === "awaiting-continue") {
          await lipSyncLoop?.stop({ reset: true });
          await surface?.setLayerVisible("portraitLipSync", false);
          await surface?.setLayerVisible(
            "continueIndicator",
            indicatorLoop !== undefined,
          );
          await indicatorLoop?.start({ primed: true });
        } else {
          await Promise.all([
            lipSyncLoop?.stop({ reset: true }),
            indicatorLoop?.stop(),
          ]);
          await Promise.all([
            surface?.setLayerVisible("portraitLipSync", false),
            surface?.setLayerVisible("continueIndicator", false),
          ]);
        }
        currentAnimationMode = mode;
      };

      await Promise.all([
        surface.setLayerVisible(
          "portraitBase",
          activeStyle.portrait !== undefined,
        ),
        surface.setLayerVisible(
          "portraitBlink",
          activeStyle.portrait?.blink !== undefined,
        ),
        surface.setLayerVisible("portraitLipSync", false),
        surface.setLayerVisible("continueIndicator", false),
      ]);
      await surface.show();
      surfaceVisible = true;
      await playAudio(activeStyle.audio?.voice);
      if (reveal !== undefined)
        await playAudio(reveal.sound ?? activeStyle.audio?.reveal);
      await blinkLoop?.start({ primed: true });
      await applyAnimationMode(input.animationMode);

      const handle: BubbleHandle = Object.freeze({
        actorKey: input.actorKey,
        kind: input.kind,
        get animationMode(): BubbleAnimationMode {
          return currentAnimationMode;
        },
        setFigure(figure: BubbleFigureAttachment | undefined): boolean {
          if (closed || !surface?.setFigure) return false;
          if (
            figure &&
            (!figure.url.startsWith("blob:") ||
              !figure.alt.trim() ||
              typeof figure.onOpen !== "function")
          ) {
            throw new TypeError("Invalid bubble figure");
          }
          surface.setFigure(figure);
          return true;
        },
        setText(text: BubbleContentInput): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          let nextContent: BubbleContent;
          try {
            nextContent = normalizeBubbleContent(text);
          } catch (error) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-001",
                error instanceof Error
                  ? error.message
                  : "Bubble text is invalid.",
              ),
            );
          }
          transitionTail = transitionTail.then(async () => {
            if (!surface) return;
            stopRevealTimer();
            currentContent = nextContent;
            if (reveal) {
              revealChunks = splitContentForReveal(
                nextContent,
                reveal,
                activeStyle.textStyle,
                textCapability,
              );
              revealedCount = Math.min(1, revealChunks.length);
              if (reveal.layout === "RESERVED")
                applyReservedLayout(nextContent);
              await renderVisibleText();
              scheduleReveal();
            } else {
              await renderVisibleText();
            }
          });
          return transitionTail;
        },
        updateStyle(styleInput: BubbleStyleInput): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          let nextStyle: NormalizedStyle;
          try {
            nextStyle = normalizeStyle(styleInput);
          } catch (error) {
            return Promise.reject(error);
          }
          transitionTail = transitionTail.then(async () => {
            if (!surface) return;
            validateSurface(surface, nextStyle);
            const nextImageResolver = resolveStyleImageCapability(nextStyle);
            for (const audioAsset of [
              nextStyle.audio?.voice,
              nextStyle.audio?.reveal,
              nextStyle.audio?.finish,
              nextStyle.reveal?.sound,
            ]) {
              if (audioAsset !== undefined)
                requireAudioAsset(audio, audioAsset);
            }
            await Promise.all([
              blinkLoop?.stop(),
              lipSyncLoop?.stop(),
              indicatorLoop?.stop(),
            ]);
            await primeStyleImages(nextStyle, nextImageResolver, surface);
            await surface.updateStyle(nextStyle);
            activeStyle = nextStyle;
            reveal = nextStyle.reveal;
            revealChunks = reveal
              ? splitContentForReveal(
                  currentContent,
                  reveal,
                  nextStyle.textStyle,
                  textCapability,
                )
              : Object.freeze([currentContent]);
            revealedCount = reveal ? Math.min(1, revealChunks.length) : 1;
            stopRevealTimer();
            if (reveal?.layout === "RESERVED")
              applyReservedLayout(currentContent, nextStyle);
            await applySurfaceContent(currentContent, nextStyle);
            createStyleLoops(nextStyle, nextImageResolver, surface);
            await Promise.all([
              surface.setLayerVisible(
                "portraitBase",
                nextStyle.portrait !== undefined,
              ),
              surface.setLayerVisible(
                "portraitBlink",
                nextStyle.portrait?.blink !== undefined,
              ),
              surface.setLayerVisible("portraitLipSync", false),
              surface.setLayerVisible("continueIndicator", false),
            ]);
            const previousMode = currentAnimationMode;
            currentAnimationMode = "idle";
            await blinkLoop?.start({ primed: true });
            await applyAnimationMode(previousMode);
            await renderVisibleText();
            scheduleReveal();
            await playAudio(activeStyle.audio?.voice);
          });
          return transitionTail;
        },
        setAnimationMode(mode: BubbleAnimationMode): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          if (!validAnimationModes.has(mode)) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-001",
                "Bubble animation mode is invalid.",
              ),
            );
          }
          transitionTail = transitionTail.then(() => applyAnimationMode(mode));
          return transitionTail;
        },
        revealNext(): Promise<boolean> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          let advanced = false;
          transitionTail = transitionTail.then(async () => {
            advanced = await advanceReveal();
            if (advanced) scheduleReveal();
          });
          return transitionTail.then(() => advanced);
        },
        revealAll(): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          transitionTail = transitionTail.then(async () => {
            stopRevealTimer();
            if (!reveal) return;
            while (await advanceReveal()) {
              // Advance through every remaining unit so each unit sound is emitted.
            }
          });
          return transitionTail;
        },
        finish(finishInput: BubbleFinishInput = {}): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          const timeoutSeconds = finishInput.timeoutSeconds ?? 0;
          if (!Number.isFinite(timeoutSeconds) || timeoutSeconds < 0) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-001",
                "Bubble finish timeoutSeconds must be zero or greater.",
              ),
            );
          }
          if (
            finishInput.condition !== undefined &&
            typeof finishInput.condition !== "function"
          ) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-001",
                "Bubble finish condition must be a function.",
              ),
            );
          }
          transitionTail = transitionTail.then(async () => {
            stopRevealTimer();
            if (finishInput.unit !== undefined) {
              reveal = normalizeBubbleReveal({
                ...(reveal ?? {}),
                unit: finishInput.unit,
              });
              revealChunks = splitContentForReveal(
                currentContent,
                reveal,
                activeStyle.textStyle,
                textCapability,
              );
              revealedCount = Math.min(1, revealChunks.length);
              if (reveal.layout === "RESERVED" && surface)
                applyReservedLayout(currentContent);
            }
            if (reveal) {
              while (await advanceReveal()) {
                // Finish emits the same per-unit audio cues as automatic reveal.
              }
            }
            const condition = finishInput.condition;
            if (condition === undefined && timeoutSeconds === 0) {
              await playAudio(activeStyle.audio?.finish);
              return;
            }
            await new Promise<void>((resolve, reject) => {
              let settled = false;
              let timeoutHandle: unknown;
              let pollHandle: unknown;
              const settle = (): void => {
                if (settled) return;
                settled = true;
                if (timeoutHandle !== undefined)
                  scheduler.clearTimeout(timeoutHandle);
                if (pollHandle !== undefined)
                  scheduler.clearTimeout(pollHandle);
                void playAudio(activeStyle.audio?.finish).then(resolve, reject);
              };
              if (timeoutSeconds > 0) {
                timeoutHandle = scheduler.setTimeout(
                  settle,
                  timeoutSeconds * 1000,
                );
              }
              if (!condition) return;
              const poll = (): void => {
                let result: boolean | Promise<boolean>;
                try {
                  result = condition();
                } catch (error) {
                  if (!settled) {
                    settled = true;
                    if (timeoutHandle !== undefined)
                      scheduler.clearTimeout(timeoutHandle);
                    if (pollHandle !== undefined)
                      scheduler.clearTimeout(pollHandle);
                    reject(error);
                  }
                  return;
                }
                Promise.resolve(result).then(
                  (done) => {
                    if (done) settle();
                    else if (!settled)
                      pollHandle = scheduler.setTimeout(poll, 16);
                  },
                  (error) => {
                    if (!settled) {
                      settled = true;
                      if (timeoutHandle !== undefined)
                        scheduler.clearTimeout(timeoutHandle);
                      if (pollHandle !== undefined)
                        scheduler.clearTimeout(pollHandle);
                      reject(error);
                    }
                  },
                );
              };
              poll();
            });
          });
          return transitionTail;
        },
        animate(motion: BubbleMotionInput): Promise<void> {
          if (closed) {
            return Promise.reject(
              new BubbleCompositionError(
                "BUBBLE-COMPOSITION-005",
                `Bubble is already closed: ${input.actorKey}`,
              ),
            );
          }
          let normalized: BubbleMotionInput;
          try {
            normalized = normalizeMotion(motion, "Bubble motion");
          } catch (error) {
            return Promise.reject(error);
          }
          transitionTail = transitionTail.then(async () => {
            if (
              normalized.name === "animateBubbleShape" &&
              normalized.visualStyle
            ) {
              const transitionStyle = Object.freeze({
                ...activeStyle,
                layoutProfile: "custom" as const,
              });
              const nextStyle = Object.freeze({
                ...transitionStyle,
                visualStyle: normalized.visualStyle,
              });
              // Keep the current style on the surface while it produces the
              // transition frames. Commit the target style only after the
              // motion has reached its final frame.
              if (activeStyle.layoutProfile === "scratch-default") {
                await surface?.updateStyle(transitionStyle);
                await applySurfaceContent(currentContent, transitionStyle);
                await surface?.show();
              }
              await surface?.animate?.(normalized);
              activeStyle = nextStyle;
              await surface?.updateStyle(activeStyle);
              return;
            }
            await surface?.animate?.(normalized);
          });
          return transitionTail;
        },
        async close(): Promise<void> {
          if (closed) return;
          closed = true;
          const errors: unknown[] = [];
          stopRevealTimer();
          try {
            await transitionTail;
          } catch (error) {
            errors.push(error);
          }
          for (const operation of [
            () =>
              activeStyle.hideAnimation === undefined
                ? undefined
                : surface?.animate?.(activeStyle.hideAnimation),
            () => blinkLoop?.stop(),
            () => lipSyncLoop?.stop(),
            () => indicatorLoop?.stop(),
            async () => {
              if (surfaceVisible) await surface?.hide();
            },
            async () => {
              if (textOwned && surface)
                textCapability.releaseTarget(surface.targets.text);
            },
            async () => surface?.dispose(),
          ]) {
            try {
              await operation();
            } catch (error) {
              errors.push(error);
            }
          }
          if (active.get(input.actorKey) === handle) {
            active.delete(input.actorKey);
          }
          aggregateErrors(errors, `Failed to close bubble: ${input.actorKey}`);
        },
      });
      active.set(input.actorKey, handle);
      scheduleReveal();
      if (activeStyle.showAnimation !== undefined)
        await handle.animate(activeStyle.showAnimation);
      return handle;
    } catch (error) {
      active.delete(input.actorKey);
      const cleanupErrors: unknown[] = [];
      const loopResults = await Promise.allSettled([
        blinkLoop?.stop(),
        lipSyncLoop?.stop(),
        indicatorLoop?.stop(),
      ]);
      cleanupErrors.push(
        ...loopResults.flatMap((result) =>
          result.status === "rejected" ? [result.reason] : [],
        ),
      );
      if (surfaceVisible && surface) {
        try {
          await surface.hide();
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError);
        }
      }
      if (textOwned && surface) {
        try {
          textCapability.releaseTarget(surface.targets.text);
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError);
        }
      }
      if (surface) {
        try {
          await surface.dispose();
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError);
        }
      }
      if (cleanupErrors.length > 0) {
        throw new AggregateError(
          [error, ...cleanupErrors],
          `Failed to show and clean up bubble: ${input.actorKey}`,
          { cause: error },
        );
      }
      throw error;
    }
  };

  return Object.freeze({
    defineStyle(input: BubbleStyleInput): void {
      ensureActive();
      const style = normalizeStyle(input);
      styles.set(style.name, style);
    },
    hasActiveBubble(actorKey: unknown): boolean {
      return active.has(requireName(actorKey, "Bubble actor key"));
    },
    async show(input: ShowBubbleInput): Promise<BubbleHandle> {
      ensureActive();
      const normalized = normalizeShowInput(input);
      return enqueueActor(normalized.actorKey, () => showNow(normalized));
    },
    releaseTarget(actorKey: unknown): Promise<void> {
      ensureActive();
      const normalized = requireName(actorKey, "Bubble actor key");
      return enqueueActor(normalized, async () => {
        await active.get(normalized)?.close();
      });
    },
    async releaseAll(): Promise<void> {
      ensureActive();
      await Promise.allSettled([...actorQueues.values()]);
      const results = await Promise.allSettled(
        [...active.values()].map((handle) => handle.close()),
      );
      aggregateErrors(
        results.flatMap((result) =>
          result.status === "rejected" ? [result.reason] : [],
        ),
        "Failed to release all bubbles",
      );
    },
    async dispose(): Promise<void> {
      if (disposed) return;
      disposed = true;
      await Promise.allSettled([...actorQueues.values()]);
      const results = await Promise.allSettled(
        [...active.values()].map((handle) => handle.close()),
      );
      styles.clear();
      aggregateErrors(
        results.flatMap((result) =>
          result.status === "rejected" ? [result.reason] : [],
        ),
        "Failed to dispose bubble composition",
      );
    },
  });
}
