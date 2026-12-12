import type { ActorBounds } from "./actor-transform.js";
export interface TailPoint {
    readonly x: number;
    readonly y: number;
}
/** SVG coordinates: top is smaller than bottom. */
export interface TailBounds {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
}
export interface BubbleTailTarget extends TailPoint {
    readonly bounds?: TailBounds;
    readonly clearance?: number;
}
/** Translate Stage coordinates into the body's SVG coordinate system. */
export declare function speakerTailTarget(actor: Readonly<{
    x?: number;
    y?: number;
}>, bounds: ActorBounds, svgOrigin: TailPoint, clearance: number): BubbleTailTarget;
/** Select the nearest border point, then stop the straight tail before the actor. */
export declare function speakerTailGeometry(body: readonly TailPoint[], target: BubbleTailTarget): {
    readonly edgeIndex: number;
    readonly borderPoint: TailPoint;
    readonly tip: TailPoint;
} | undefined;
