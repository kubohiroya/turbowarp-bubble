export interface BubbleInlineAppearance {
    readonly color?: string;
    readonly fontWeight?: "normal" | "bold";
}
export declare function normalizeInlineAppearance(value: unknown): BubbleInlineAppearance | undefined;
