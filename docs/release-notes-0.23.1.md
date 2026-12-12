# Bubble 0.23.1 — 話し手を指すセリフのしっぽ

セリフのしっぽを、スプライトに最も近い吹き出しの輪郭点から、スプライト中心と上端との中点へ向けるように修正しました。先端はスプライトの手前で止め、既定で12の間隔と線幅分の余裕を確保します。

基本のsayとcustom表示、SVGオーバーレイとScratch Renderの両描画方式に適用します。画面端での位置補正、移動・表示範囲の変更、拡大縮小後も計算し直します。本体とスプライトが重なる場合や間隔を確保できない場合はしっぽを省きます。考えごとのtrailの仕様は変更していません。

切り戻す場合はBubble 0.23.0へ依存を戻してください。公開済みの版は差し替えません。

[Issue #143](https://github.com/kubohiroya/turbowarp-bubble/issues/143)・[実装PR #144](https://github.com/kubohiroya/turbowarp-bubble/pull/144)
