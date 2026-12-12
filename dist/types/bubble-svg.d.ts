import type { BubbleOffsetInput } from "./actor-transform.js";
import { type BubbleTailTarget } from "./speaker-tail.js";
export declare const bubbleVisualStyles: readonly ["NORMAL", "THINKING", "DREAMING", "YELLING", "OFF_PANEL", "WAVY", "WHISPERING", "ANNOUNCEMENT", "NARRATION", "NO_BUBBLE"];
export type BubbleVisualStyle = (typeof bubbleVisualStyles)[number];
export declare function bubbleBodyMinimumSize(...styles: readonly BubbleVisualStyle[]): Readonly<{
    height: number;
    width: number;
}>;
/** Gap kept between the content box and the inside of the outline stroke. */
export declare const bubbleContentClearance = 6;
/**
 * Computes the Bubble SVG size whose visible outline encloses a content box of
 * the given size with {@link bubbleContentClearance} to spare, for every listed
 * style (all styles of a shape transition must fit the same content).
 */
export declare function bubbleBodySizeForContent(input: {
    readonly contentWidth: number;
    readonly contentHeight: number;
    readonly styles: readonly BubbleVisualStyle[];
}): Readonly<{
    height: number;
    width: number;
}>;
export interface RenderBubbleSvgInput {
    readonly style: BubbleVisualStyle;
    readonly lines: readonly string[];
    readonly width?: number;
    readonly height?: number;
    /** Scratch direction: 0 is up, 90 is right. */
    readonly tailDirection?: number | null;
    /** Speaker aim point and optional bounds in this SVG's coordinate system. */
    readonly tailTarget?: BubbleTailTarget;
    readonly tailLength?: number;
    readonly offset?: BubbleOffsetInput;
    readonly fillColor?: string;
    readonly borderColor?: string;
    readonly textColor?: string;
    readonly fontFamily?: string;
    readonly fontSize?: number;
    readonly title?: string;
    /**
     * Cross-fades two Bubble body geometries while keeping the text layer
     * stable. This is used by the runtime adapter for animateBubbleShape.
     */
    readonly shapeTransition?: BubbleShapeTransition;
}
export interface BubbleShapeTransition {
    readonly from: BubbleVisualStyle;
    readonly to: BubbleVisualStyle;
    readonly progress: number;
}
export interface BubbleBodyCenterOffsetInput {
    readonly style: BubbleVisualStyle;
    readonly width: number;
    readonly height: number;
    readonly tailDirection: number;
    readonly tailLength?: number;
    readonly offset: BubbleOffsetInput;
}
interface Point {
    readonly x: number;
    readonly y: number;
}
export declare function roundedRectanglePoints(width: number, height: number, radius?: number, inset?: number): Point[];
export declare function unionBodyAndTail(body: readonly Point[], bodyCenter: Point, tip: Point, fill: string, border: string, extra?: string, target?: BubbleTailTarget, tailLength?: number): string;
export declare function bubbleBodyCenterOffset(input: BubbleBodyCenterOffsetInput): Readonly<{
    x: number;
    y: number;
}>;
/**
 * Renders the canonical Bubble body preview as a standalone SVG document.
 * The function is pure so documentation and runtime adapters can share it.
 */
export declare function renderBubbleSvg(input: RenderBubbleSvgInput): string;
export {};
