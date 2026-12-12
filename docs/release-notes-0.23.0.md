# Bubble 0.23.0 — 続きマークの周期と切り替え方式

続きマークの1周期（▼→▽→▼）を秒単位で指定できるようにしました。既定は2秒です。切り替え方式はクロスフェード（既定）とブリンクから選べます。SVGオーバーレイとScratch Renderの両方に適用されます。

TurboWarpでは新しい続きマークのアニメーション設定ブロックを使います。Composition APIでは `continueIndicator.periodSeconds` と `continueIndicator.mode`（`crossfade` / `blink`）で指定します。既存の `frameIntervalSeconds` は引き続き1フレームの表示時間として解釈し、`periodSeconds` がある場合はそちらを優先します。

切り戻す場合はBubble 0.22.4へ依存を戻し、新しい設定を取り除いてください。

[Issue #140](https://github.com/kubohiroya/turbowarp-bubble/issues/140)・[実装PR #141](https://github.com/kubohiroya/turbowarp-bubble/pull/141)
