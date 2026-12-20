import { type BubblePlacement, type BubblePlacementInput } from "./placement.js";
import { type BubbleOffset, type BubbleOffsetInput } from "./actor-transform.js";
import { type BubbleVisualStyle } from "./bubble-svg.js";
import { type BubbleRevealInput, type BubbleRevealUnit, type NormalizedBubbleReveal } from "./reveal.js";
import { type BubbleContentInput } from "./content-run.js";
import type { BubbleTextCapability, BubbleTextTarget } from "./text-capability.js";
import { type BubblePortraitOffset, type BubblePortraitOffsetInput, type BubblePortraitPlacement } from "./portrait-layout.js";
import { type BubbleLayoutProfile, type ScratchBubbleTextLayout } from "./scratch-default.js";
export type { BubbleTextCapability, BubbleTextTarget, } from "./text-capability.js";
export { UnicodeLineBreakProvider, wrapText, type LineBreakOpportunity, type LineBreakProvider, type TextWidthMeasurer, type WrappedTextLayout, type WrappedTextLine, type WrapTextInput, } from "./text-layout.js";
export { bubbleBackgroundRegions, bubbleDirectionAliases, bubbleDirectionNames, defaultBubblePlacementInput, normalizeBubblePlacement, type BubbleActorPlacement, type BubbleBackgroundPlacement, type BubbleBackgroundRegion, type BubbleDirectionAlias, type BubbleDirectionName, type BubblePlacement, type BubblePlacementInput, } from "./placement.js";
export { actorRelativeBubbleCenter, defaultBubbleDistance, defaultBubbleOffset, defaultBubbleTailLength, normalizeBubbleDistance, normalizeBubbleOffset, normalizeBubbleTailLength, type ActorBounds, type ActorRelativeCenterInput, type BubbleOffset, type BubbleOffsetInput, } from "./actor-transform.js";
export { bubbleBodyCenterOffset, bubbleVisualStyles, renderBubbleSvg, type BubbleBodyCenterOffsetInput, type BubbleShapeTransition, type BubbleVisualStyle, type RenderBubbleSvgInput, } from "./bubble-svg.js";
export { bubbleRevealUnits, normalizeBubbleReveal, revealedBubbleContent, revealedBubbleText, splitBubbleContent, splitBubbleText, type BubbleRevealInput, type BubbleRevealLayout, type BubbleRevealUnit, type NormalizedBubbleReveal, } from "./reveal.js";
export { bubbleContentPlainText, bubbleContentReadingText, isPlainBubbleContent, mergeBubbleContent, normalizeBubbleContent, type BubbleContent, type BubbleContentInput, type BubbleContentRubyRun, type BubbleContentRun, type BubbleContentTextRun, } from "./content-run.js";
export { bubblePortraitPlacements, defaultBubblePortraitCornerRadius, defaultBubblePortraitOffset, defaultBubblePortraitPlacement, normalizeBubblePortraitCornerRadius, normalizeBubblePortraitOffset, normalizeBubblePortraitPlacement, type BubblePortraitOffset, type BubblePortraitOffsetInput, type BubblePortraitPlacement, } from "./portrait-layout.js";
export { bubbleLayoutProfileForStyleInput, formatScratchBubbleArgument, isScratchDefaultBubbleStyleInput, layoutScratchBubbleText, positionScratchBubble, renderScratchBubbleSvg, scratchBubbleMetrics, scratchBubbleCornerRadius, scratchBubbleFontSize, scratchBubbleLineHeight, scratchBubbleMaximumLineWidth, scratchBubbleMinimumTextWidth, scratchBubblePadding, scratchBubbleStrokeWidth, scratchBubbleTailHeight, scratchBubbleTextLimit, type BubbleLayoutProfile, type ScratchBubbleKind, type ScratchBubbleMetrics, type ScratchBubblePosition, type ScratchBubblePositionInput, type ScratchBubbleTextLayout, type ScratchBubbleTextLine, } from "./scratch-default.js";
export type BubbleKind = "say" | "think";
export type BubbleAnimationMode = "idle" | "talking" | "awaiting-continue";
export type BubbleEase = "linear" | "easeIn" | "easeOut" | "easeInOut";
export type BubbleMotionName = "fadeIn" | "fadeOut" | "floatIn" | "floatOut" | "zoomIn" | "zoomOut" | "riseUp" | "sink" | "shake" | "explode" | "animateBubbleShape";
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
export type BubbleLayer = "portraitBase" | "portraitBlink" | "portraitLipSync" | "continueIndicator";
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
    readonly applyToTarget: (name: unknown, target: BubbleAssetTarget) => void | Promise<void>;
    readonly getMimeType: (name: unknown) => string;
    readonly isRegistered: (name: unknown) => boolean;
}
export interface BubbleAudioCapability {
    readonly playSound: (name: unknown, options?: Readonly<{
        untilDone?: boolean;
    }>) => Promise<void>;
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
export type BubbleSurfaceFactory = (input: BubbleSurfaceFactoryInput) => BubbleSurface | Promise<BubbleSurface>;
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
    readonly onAnimationError?: (error: unknown, context: BubbleAnimationErrorContext) => void;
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
export type BubbleCompositionErrorCode = "BUBBLE-COMPOSITION-001" | "BUBBLE-COMPOSITION-002" | "BUBBLE-COMPOSITION-003" | "BUBBLE-COMPOSITION-004" | "BUBBLE-COMPOSITION-005" | "BUBBLE-COMPOSITION-006" | "BUBBLE-COMPOSITION-007";
export declare class BubbleCompositionError extends Error {
    readonly code: BubbleCompositionErrorCode;
    constructor(code: BubbleCompositionErrorCode, message: string);
}
export declare function createBubbleComposition(options: BubbleCompositionOptions): BubbleComposition;
