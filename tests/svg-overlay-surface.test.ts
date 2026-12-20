import { createSvgTextLayoutComposition } from "@kubohiroya/turbowarp-svg-text/composition";
import { Window } from "happy-dom";
import { describe, expect, it, vi } from "vitest";
import {
  createAssetManagerSvgOverlayImageCapability,
  createSvgTextOverlayTextCapability,
  createTurboWarpBubbleComposition,
  type BubbleRuntimeAdapterError,
  type BubbleSvgOverlayImageCapability,
  type BubbleSvgOverlayTextCapability,
  type TurboWarpBubbleRenderer,
  type TurboWarpBubbleRuntime,
} from "../src/turbowarp-adapter.js";

function createHarness(nativeSize: [number, number] = [480, 360]) {
  const window = new Window();
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
  let currentNativeSize = nativeSize;
  let nextDrawable = 1;
  const renderer: TurboWarpBubbleRenderer & {
    createBitmapSkin: ReturnType<typeof vi.fn>;
  } = {
    createSVGSkin: vi.fn(() => 1),
    createBitmapSkin: vi.fn(() => 2),
    createDrawable: vi.fn(() => nextDrawable++),
    destroyDrawable: vi.fn(),
    destroySkin: vi.fn(),
    getCurrentSkinSize: vi.fn(() => [180, 48]),
    getNativeSize: vi.fn(() => currentNativeSize),
    updateDrawablePosition: vi.fn(),
    updateDrawableScale: vi.fn(),
    updateDrawableSkinId: vi.fn(),
    updateDrawableVisible: vi.fn(),
    addOverlay: vi.fn((element: Element) => {
      window.document.body.appendChild(
        element as unknown as Parameters<
          typeof window.document.body.appendChild
        >[0],
      );
    }),
    removeOverlay: vi.fn((element: Element) => {
      element.remove();
    }),
    on: vi.fn((event: string, listener: (...args: unknown[]) => void) => {
      const eventListeners = listeners.get(event) ?? new Set();
      eventListeners.add(listener);
      listeners.set(event, eventListeners);
    }),
    off: vi.fn((event: string, listener: (...args: unknown[]) => void) => {
      listeners.get(event)?.delete(listener);
    }),
  };
  const runtime: TurboWarpBubbleRuntime = {
    renderer,
    requestRedraw: vi.fn(),
  };
  const textCapability: BubbleSvgOverlayTextCapability = {
    layoutText({ text }) {
      const lines = text.split("\n");
      return {
        alignment: "left",
        fill: "#25283a",
        fontFamily: "Noto Sans JP, sans-serif",
        fontSize: 16,
        height: Math.max(24, lines.length * 22),
        lineHeight: 22,
        lines,
        width: Math.max(20, ...lines.map((line) => line.length * 10)),
      };
    },
    measureText({ text }) {
      return Math.max(1, text.length * 10);
    },
  };
  return {
    emit(event: string): void {
      for (const listener of listeners.get(event) ?? []) listener();
    },
    renderer,
    runtime,
    setNativeSize(size: [number, number]): void {
      currentNativeSize = size;
    },
    textCapability,
    window,
  };
}

function actor(id: string, x = 0, y = 0) {
  return {
    id,
    isStage: false,
    visible: true,
    x,
    y,
    getBoundsForBubble: () => ({
      bottom: y - 20,
      left: x - 20,
      right: x + 20,
      top: y + 20,
    }),
    onTargetVisualChange: null,
  };
}

function firstTextAnchorX(window: Window): number {
  const layer = window.document.querySelector('[data-bubble-layer="text"]')!;
  const [, translateX, scale] = layer
    .getAttribute("transform")!
    .match(/translate\(([-\d.]+) [-\d.]+\) scale\(([-\d.]+)\)/u)!;
  const lineX = Number(layer.querySelector("tspan")!.getAttribute("x"));
  return Number(translateX) + lineX * Number(scale);
}

function speechTailTip(harness: ReturnType<typeof createHarness>) {
  const body = harness.window.document.querySelector(
    '[data-bubble-layer="body"]',
  )!;
  const text = harness.window.document.querySelector(
    '[data-bubble-layer="text"]',
  )!;
  const translate = (element: Element) =>
    element
      .getAttribute("transform")!
      .match(/translate\(([-\d.]+) ([-\d.]+)\)/u)!
      .slice(1)
      .map(Number);
  const [bodyX, bodyY] = translate(body as unknown as Element);
  const [centerX, centerY] = translate(text as unknown as Element);
  const halfWidth =
    (Number(body.getAttribute("data-bubble-body-width")) - 48) / 2;
  const halfHeight =
    (Number(body.getAttribute("data-bubble-body-height")) - 48) / 2;
  const points = [
    ...body
      .querySelector("path")!
      .getAttribute("d")!
      .matchAll(/[ML]\s+([-\d.]+)\s+([-\d.]+)/gu),
  ].map((match) => ({
    x: Number(match[1]) + bodyX!,
    y: Number(match[2]) + bodyY!,
  }));
  const tipIndices = points.flatMap(({ x, y }, index) =>
    Math.abs(x - centerX!) > halfWidth + 0.01 ||
    Math.abs(y - centerY!) > halfHeight + 0.01
      ? [index]
      : [],
  );
  expect(tipIndices).toHaveLength(1);
  const index = tipIndices[0]!;
  const native = harness.renderer.getNativeSize() as [number, number];
  const world = (point: { x: number; y: number }) => ({
    x: point.x - native[0] / 2,
    y: native[1] / 2 - point.y,
  });
  const left = points[(index + points.length - 1) % points.length]!;
  const right = points[(index + 1) % points.length]!;
  return {
    tip: world(points[index]!),
    base: world({ x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }),
  };
}

describe("Bubble style colours", () => {
  it("paints each speaker's body with the fill and border of its style", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({
      name: "blue",
      textStyle: "body",
      visualStyle: "NORMAL",
      fillColor: "#dbeeff",
      borderColor: "#3f6d9e",
    });
    composition.defineStyle({
      name: "plain",
      textStyle: "body",
      visualStyle: "NORMAL",
    });
    const blue = await composition.show({
      actor: actor("blue", -100, -40),
      actorKey: "blue",
      kind: "say",
      styleName: "blue",
      text: "Hello",
    });
    const plain = await composition.show({
      actor: actor("plain", 100, -40),
      actorKey: "plain",
      kind: "say",
      styleName: "plain",
      text: "Hi",
    });
    const fills = [
      ...harness.window.document.querySelectorAll(
        '[data-bubble-layer="body"] path',
      ),
    ].map((path) => [path.getAttribute("fill"), path.getAttribute("stroke")]);
    expect(fills).toContainEqual(["#dbeeff", "#3f6d9e"]);
    expect(fills).toContainEqual(["#fff4cc", "#6f5b45"]);
    await blue.close();
    await plain.close();
  });

  it("rejects colours that could escape the SVG attribute", () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    for (const fillColor of ['red" onload="x', "url(#x)", ""]) {
      expect(() =>
        composition.defineStyle({ name: "bad", textStyle: "body", fillColor }),
      ).toThrow(/fillColor must be a CSS colour/);
    }
  });
});

describe("custom Bubble stage bounds", () => {
  it("recomputes the aim and clearance when a fenced speaker moves or changes costume bounds", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    let bounds = { left: 150, right: 210, bottom: -70, top: -10 };
    const target = {
      ...actor("speaker", 160, -40),
      getBoundsForBubble: () => bounds,
    };
    composition.defineStyle({
      name: "speech",
      textStyle: "body",
      visualStyle: "NORMAL",
    });
    const handle = await composition.show({
      actor: target,
      actorKey: "speaker",
      kind: "say",
      styleName: "speech",
      text: "A".repeat(35),
    });
    const initialTip = speechTailTip(harness).tip;
    target.x = 130;
    bounds = { left: 100, right: 190, bottom: -80, top: 0 };
    harness.emit("NativeSizeChanged");
    const next = speechTailTip(harness);
    expect(next.tip).not.toEqual(initialTip);
    expect(
      Math.hypot(
        Math.max(bounds.left - next.tip.x, 0, next.tip.x - bounds.right),
        Math.max(bounds.bottom - next.tip.y, 0, next.tip.y - bounds.top),
      ),
    ).toBeCloseTo(14, 3);
    await handle.close();
  });
  for (const [x, placement] of [
    [160, "up-right"],
    [-160, "up-left"],
  ] as const) {
    it(`aims the tail at the upper sprite midpoint with clearance when ${placement} is fenced`, async () => {
      const harness = createHarness([2000, 360]);
      const composition = createTurboWarpBubbleComposition(harness.runtime, {
        document: harness.window.document as unknown as Document,
        svgOverlayTextCapability: harness.textCapability,
      });
      composition.defineStyle({
        name: "speech",
        textStyle: "body",
        placement,
        visualStyle: "NORMAL",
      });
      const target = {
        ...actor("speaker", x, -40),
        // Deliberately asymmetric artwork: its AABB center is not the sprite center.
        getBoundsForBubble: () => ({
          left: x - 10,
          right: x + 50,
          bottom: -70,
          top: -10,
        }),
      };
      const handle = await composition.show({
        actor: target,
        actorKey: "speaker",
        kind: "say",
        styleName: "speech",
        text: "A".repeat(35),
      });
      const before = speechTailTip(harness);
      harness.setNativeSize([480, 360]);
      harness.emit("NativeSizeChanged");
      const after = speechTailTip(harness);
      for (const { tip, base } of [before, after]) {
        const dx = tip.x - base.x;
        const dy = tip.y - base.y;
        const tx = target.x - base.x;
        const ty = (target.y + target.getBoundsForBubble().top) / 2 - base.y;
        expect(Math.abs(dx * ty - dy * tx) / Math.hypot(dx, dy)).toBeLessThan(
          0.01,
        );
        expect(dx * tx + dy * ty).toBeGreaterThan(0);
      }
      await handle.close();
    });
  }

  for (const maxWidth of [undefined, 900, 90]) {
    it(`wraps overwide speech within the stage with maxWidth=${maxWidth}`, async () => {
      const harness = createHarness();
      const composition = createTurboWarpBubbleComposition(harness.runtime, {
        document: harness.window.document as unknown as Document,
        svgOverlayTextCapability: harness.textCapability,
      });
      composition.defineStyle({
        name: "speech",
        textStyle: "body",
        visualStyle: "NORMAL",
        ...(maxWidth === undefined ? {} : { maxWidth }),
      });
      const content =
        "長いセリフでも話者の方向を維持して画面内で自動的に改行します。".repeat(
          3,
        );
      const handle = await composition.show({
        actor: actor("speaker", 140, -75),
        actorKey: "speaker",
        kind: "say",
        styleName: "speech",
        text: content,
      });
      const lines = [
        ...harness.window.document.querySelectorAll(
          '[data-bubble-layer="text"] tspan',
        ),
      ];
      expect(lines.length).toBeGreaterThan(1);
      expect(lines.map((line) => line.textContent).join("")).toBe(content);
      for (const line of lines)
        expect((line.textContent?.length ?? 0) * 10).toBeLessThanOrEqual(
          maxWidth === 90 ? 90 : 480,
        );
      expect(
        Number(
          harness.window.document
            .querySelector('[data-bubble-layer="body"]')!
            .getAttribute("data-bubble-body-width"),
        ) - 48,
      ).toBeLessThanOrEqual(480);
      await handle.close();
    });
  }
});

describe("SVG overlay backend", () => {
  it.each([
    "字",
    "一行目の文字。\n右端まで表示します。",
    "最初の行の方が長い。\n短い。",
  ])(
    "aligns the continue indicator to the right of the last line of %j",
    async (content) => {
      const harness = createHarness();
      const composition = createTurboWarpBubbleComposition(harness.runtime, {
        document: harness.window.document as unknown as Document,
        svgOverlayTextCapability: harness.textCapability,
        svgOverlayImageCapability: {
          isRegistered: () => true,
          getMimeType: () => "image/png",
          resolveImage: (name) => ({
            height: name === "wide" ? 9 : 18,
            mimeType: "image/png",
            release: () => {},
            src: `blob:https://example.test/${String(name)}`,
            width: 18,
          }),
        },
      });
      const style = {
        name: "dialog",
        textStyle: "body",
        visualStyle: "NORMAL",
      } as const;
      composition.defineStyle(style);
      const request = {
        actor: actor("speaker"),
        actorKey: "speaker",
        kind: "say",
        styleName: "dialog",
        text: content,
      } as const;
      const document = harness.window.document;
      const bodyHeight = () =>
        Number(
          document
            .querySelector('[data-bubble-layer="body"]')!
            .getAttribute("data-bubble-body-height"),
        );
      const plain = await composition.show(request);
      const plainHeight = bodyHeight();
      await plain.close();
      composition.defineStyle({
        ...style,
        continueIndicator: {
          frames: ["square", "wide"],
          mode: "blink",
          frameIntervalSeconds: 0.1,
        },
      });
      const handle = await composition.show(request);
      vi.useFakeTimers();
      try {
        const text = document.querySelector('[data-bubble-layer="text"]')!;
        const indicator = document.querySelector(
          '[data-bubble-layer="continue-indicator"]',
        )!;
        const textTransform = text.getAttribute("transform");
        const position = (layer: typeof text) =>
          layer
            .getAttribute("transform")!
            .match(/translate\(([^ ]+) ([^)]+)\)/u)!
            .slice(1)
            .map(Number);
        const [textX, textY] = position(text);
        const layout = harness.textCapability.layoutText({
          nativeSize: { width: 480, height: 360 },
          text: content,
          styleName: "body",
        });
        const image = indicator.querySelector("image")!;
        const assertSeparated = () => {
          const [x, y] = position(indicator);
          expect(
            x! + Number(image.getAttribute("x")) - (textX! + layout.width / 2),
          ).toBeGreaterThanOrEqual(8);
          expect(y).toBeCloseTo(
            textY! + ((layout.lines.length - 1) * layout.lineHeight) / 2,
          );
          expect(text.getAttribute("transform")).toBe(textTransform);
        };
        const markedHeight = bodyHeight();
        expect(markedHeight).toBe(plainHeight);
        expect(indicator.getAttribute("visibility")).toBe("hidden");
        expect(
          [...text.querySelectorAll("tspan")]
            .map((line) => line.textContent)
            .join("\n"),
        ).toBe(content);

        await handle.setAnimationMode("awaiting-continue");
        expect(indicator.getAttribute("visibility")).toBe("visible");
        assertSeparated();
        await vi.advanceTimersByTimeAsync(100);
        expect(image.getAttribute("href")).toContain("/wide");
        expect(bodyHeight()).toBe(markedHeight);
        assertSeparated();
      } finally {
        await handle.close();
        vi.useRealTimers();
      }
    },
  );

  it("renders the basic style with Scratch dimensions, tails, and placement", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({ name: "basic", textStyle: "default" });
    const target = actor("sprite-1");

    const say = await composition.show({
      actor: target,
      actorKey: "sprite-1",
      kind: "say",
      styleName: "basic",
      text: "Hi",
    });
    const sayBody = harness.window.document.querySelector(
      '[data-bubble-layer="body"]',
    );
    expect(sayBody?.getAttribute("data-bubble-profile")).toBe(
      "scratch-default",
    );
    expect(sayBody?.getAttribute("data-bubble-kind")).toBe("say");
    expect(sayBody?.getAttribute("data-bubble-body-width")).toBe("74");
    expect(sayBody?.getAttribute("data-bubble-body-height")).toBe("52");
    expect(sayBody?.getAttribute("transform")).toBe("translate(290 148)");
    expect(
      sayBody?.querySelector("path")?.getAttribute("data-tail-base-on-border"),
    ).toBe("true");
    expect(sayBody?.querySelector("circle")).toBeNull();
    expect(sayBody?.querySelector("path")?.getAttribute("paint-order")).toBe(
      "stroke fill",
    );
    expect(sayBody?.querySelector("text")?.getAttribute("font-family")).toBe(
      "Helvetica, sans-serif",
    );
    expect(
      harness.window.document.querySelector('[data-bubble-layer="text"]')
        ?.children,
    ).toHaveLength(0);
    await say.close();

    const think = await composition.show({
      actor: target,
      actorKey: "sprite-1",
      kind: "think",
      styleName: "basic",
      text: "Hi",
    });
    const thinkBody = harness.window.document.querySelector(
      '[data-bubble-layer="body"]',
    );
    expect(thinkBody?.getAttribute("data-bubble-kind")).toBe("think");
    expect(thinkBody?.querySelectorAll("circle")).toHaveLength(2);
    expect(
      [...(thinkBody?.querySelectorAll("path, circle") ?? [])].every(
        (shape) => shape.getAttribute("paint-order") === "stroke fill",
      ),
    ).toBe(true);
    expect(thinkBody?.querySelector("g")?.getAttribute("transform")).toContain(
      "scale(-1 1)",
    );
    await think.close();
  });

  it("flips the basic style and its tail when only the left side fits", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({ name: "basic", textStyle: "default" });
    const target = actor("sprite-1", 200, 0);
    const handle = await composition.show({
      actor: target,
      actorKey: "sprite-1",
      kind: "say",
      styleName: "basic",
      text: "Hi",
    });

    const body = harness.window.document.querySelector(
      '[data-bubble-layer="body"]',
    );
    expect(body?.getAttribute("transform")).toBe("translate(316 148)");
    expect(body?.querySelector("g")?.getAttribute("transform")).not.toContain(
      "scale(-1 1)",
    );
    await handle.close();
  });

  it("defaults to SVG Text 0.8 layout without creating drawables or skins", async () => {
    const harness = createHarness();
    const textLayouts = createSvgTextLayoutComposition();
    textLayouts.defineStyle({ name: "body", backgroundColor: "transparent" });
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });

    const handle = await composition.show({
      actor: actor("sprite-1", 40, -10),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: "Hello\nworld",
    });
    await handle.setText("Updated");
    await handle.animate({ name: "shake", durationSeconds: 0 });
    await handle.animate({
      name: "animateBubbleShape",
      durationSeconds: 0,
      visualStyle: "THINKING",
    });

    expect(harness.renderer.addOverlay).toHaveBeenCalledOnce();
    expect(harness.renderer.addOverlay).toHaveBeenCalledWith(
      expect.anything(),
      "scale",
    );
    expect(harness.renderer.createDrawable).not.toHaveBeenCalled();
    expect(harness.renderer.createSVGSkin).not.toHaveBeenCalled();
    expect(harness.renderer.createBitmapSkin).not.toHaveBeenCalled();
    const root = harness.window.document.querySelector(
      '[data-bubble-render-backend="svg-overlay"]',
    );
    const expected = textLayouts.layoutText({
      nativeSize: [480, 360],
      styleName: "body",
      text: "Updated",
    });
    expect(root?.getAttribute("viewBox")).toBe("0 0 480 360");
    expect(root?.getAttribute("aria-hidden")).toBe("true");
    expect(root?.querySelector("text")?.textContent).toBe("Updated");
    expect(root?.querySelector("text")?.getAttribute("font-size")).toBe(
      String(expected.style.fontSize),
    );
    expect(root?.querySelector("tspan")?.getAttribute("x")).toBe(
      String(expected.lines[0]!.x - expected.width / 2),
    );
    expect(root?.querySelector("path, circle, rect")).not.toBeNull();
    expect(
      root
        ?.querySelector('[data-bubble-layer="body"]')
        ?.getAttribute("data-bubble-body-width"),
    ).toBe("196");
    expect(
      root
        ?.querySelector('[data-bubble-layer="body"]')
        ?.getAttribute("data-bubble-body-height"),
    ).toBe("126");
    expect(root?.querySelector("script, foreignObject")).toBeNull();
    expect(root?.querySelector("[onclick], [onload]")).toBeNull();

    harness.setNativeSize([640, 480]);
    harness.emit("NativeSizeChanged");
    expect(root?.getAttribute("viewBox")).toBe("0 0 640 480");

    await handle.close();
    expect(harness.renderer.removeOverlay).toHaveBeenCalledOnce();
    expect(harness.renderer.off).toHaveBeenCalledWith(
      "NativeSizeChanged",
      expect.any(Function),
    );
    expect(root?.isConnected).toBe(false);
  });

  it("preserves SVG Text line coordinates and background geometry", async () => {
    const harness = createHarness();
    const textLayouts = createSvgTextLayoutComposition();
    textLayouts.defineStyle({
      name: "body",
      alignment: "right",
      backgroundColor: "#f0f0f0",
      font: "Helvetica",
      fontPercent: 100,
      textColor: "#25283a",
    });
    const expected = textLayouts.layoutText({
      nativeSize: [480, 360],
      styleName: "body",
      text: "Hello\nworld",
    });
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: createSvgTextOverlayTextCapability(textLayouts),
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });

    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: "Hello\nworld",
    });

    const text = harness.window.document.querySelector("text");
    const tspans = text?.querySelectorAll("tspan");
    expect(tspans).toHaveLength(2);
    expected.lines.forEach((line, index) => {
      expect(tspans?.[index]?.getAttribute("x")).toBe(
        String(line.x - expected.width / 2),
      );
      expect(tspans?.[index]?.getAttribute("y")).toBe(
        String(line.baseline - expected.height / 2),
      );
    });
    const textBackground = text?.parentElement?.querySelector("rect");
    expect(textBackground?.getAttribute("rx")).toBe(
      String(expected.style.cornerRadius),
    );
    expect(textBackground?.getAttribute("fill")).toBe("#f0f0f0");
    expect(harness.renderer.createSVGSkin).not.toHaveBeenCalled();

    harness.setNativeSize([960, 720]);
    harness.emit("NativeSizeChanged");
    const resizedExpected = textLayouts.layoutText({
      nativeSize: [960, 720],
      styleName: "body",
      text: "Hello\nworld",
    });
    const resizedText = harness.window.document.querySelector("text");
    const resizedTspans = resizedText?.querySelectorAll("tspan");
    expect(resizedText?.getAttribute("font-size")).toBe(
      String(resizedExpected.style.fontSize),
    );
    resizedExpected.lines.forEach((line, index) => {
      expect(resizedTspans?.[index]?.getAttribute("x")).toBe(
        String(line.x - resizedExpected.width / 2),
      );
      expect(resizedTspans?.[index]?.getAttribute("y")).toBe(
        String(line.baseline - resizedExpected.height / 2),
      );
    });
    expect(
      resizedText?.parentElement?.querySelector("rect")?.getAttribute("width"),
    ).toBe(String(resizedExpected.width));

    await handle.close();
  });

  it.each(["left", "center", "right"] as const)(
    "keeps %s alignment while revealing and wrapping reserved text",
    async (alignment) => {
      const harness = createHarness();
      const textLayouts = createSvgTextLayoutComposition();
      textLayouts.defineStyle({ name: "body", alignment });
      const composition = createTurboWarpBubbleComposition(harness.runtime, {
        document: harness.window.document as unknown as Document,
        svgOverlayTextCapability:
          createSvgTextOverlayTextCapability(textLayouts),
      });
      composition.defineStyle({
        name: "reserved",
        placement: "FOOTER_LIKE",
        textStyle: "body",
        reveal: { unit: "CHARACTER", layout: "RESERVED", intervalSeconds: 0 },
      });
      const handle = await composition.show({
        actor: actor("sprite-1"),
        actorKey: "sprite-1",
        kind: "say",
        styleName: "reserved",
        text: "ABC\nA",
      });
      const firstAnchor = firstTextAnchorX(harness.window);
      expect(harness.window.document.querySelector("text")?.textContent).toBe(
        "A",
      );
      while (await handle.revealNext()) {
        expect(firstTextAnchorX(harness.window)).toBeCloseTo(firstAnchor);
      }
      expect(
        harness.window.document.querySelectorAll("text tspan"),
      ).toHaveLength(2);
      await handle.close();
    },
  );

  it("relayouts both reserved full text and currently revealed text", async () => {
    const harness = createHarness();
    const layoutText = vi.fn(
      ({
        nativeSize,
        text,
      }: Parameters<BubbleSvgOverlayTextCapability["layoutText"]>[0]) => {
        const scale = nativeSize.width / 480;
        return {
          alignment: "left" as const,
          backgroundColor: "#ffffff",
          fill: "#25283a",
          fontFamily: "Helvetica",
          fontSize: 14 * scale,
          height: 40 * scale,
          lineHeight: 16 * scale,
          lines: [text],
          width: Math.max(1, text.length * 10 * scale),
        };
      },
    );
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: { layoutText },
    });
    composition.defineStyle({
      name: "reserved",
      textStyle: "body",
      reveal: {
        unit: "CHARACTER",
        layout: "RESERVED",
        intervalSeconds: 0,
      },
    });
    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "reserved",
      text: "ABC",
    });
    expect(harness.window.document.querySelector("text")?.textContent).toBe(
      "A",
    );

    layoutText.mockClear();
    harness.setNativeSize([960, 720]);
    harness.emit("NativeSizeChanged");

    expect(layoutText).toHaveBeenCalledWith(
      expect.objectContaining({
        nativeSize: { width: 960, height: 720 },
        text: "ABC",
      }),
    );
    expect(layoutText).toHaveBeenCalledWith(
      expect.objectContaining({
        nativeSize: { width: 960, height: 720 },
        text: "A",
      }),
    );
    expect(harness.window.document.querySelector("text")?.textContent).toBe(
      "A",
    );
    expect(
      harness.window.document
        .querySelector('[data-bubble-layer="text"] rect')
        ?.getAttribute("width"),
    ).toBe("20");

    await handle.close();
  });

  it("shares one root and removes it after the last Bubble closes", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });
    const first = await composition.show({
      actor: actor("first", -50, 0),
      actorKey: "first",
      kind: "say",
      styleName: "dialog",
      text: "First",
    });
    const second = await composition.show({
      actor: actor("second", 50, 0),
      actorKey: "second",
      kind: "think",
      styleName: "dialog",
      text: "Second",
    });

    expect(harness.renderer.addOverlay).toHaveBeenCalledOnce();
    expect(
      harness.window.document.querySelectorAll("[data-bubble-surface]"),
    ).toHaveLength(2);
    await first.close();
    expect(harness.renderer.removeOverlay).not.toHaveBeenCalled();
    await second.close();
    expect(harness.renderer.removeOverlay).toHaveBeenCalledOnce();
  });

  it("updates the overlay transform only once per zero-duration motion frame", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });
    const handle = await composition.show({
      actor: actor("sprite"),
      actorKey: "sprite",
      kind: "say",
      styleName: "dialog",
      text: "Motion",
    });
    vi.mocked(harness.renderer.getNativeSize).mockClear();

    await handle.animate({ name: "fadeIn", durationSeconds: 0 });

    expect(harness.renderer.getNativeSize).toHaveBeenCalledTimes(3);
    await handle.close();
  });

  it("releases every capability-owned blob URL on close", async () => {
    const harness = createHarness();
    const releases = new Map<string, Array<ReturnType<typeof vi.fn>>>();
    const imageCapability: BubbleSvgOverlayImageCapability = {
      isRegistered: () => true,
      getMimeType: () => "image/png",
      resolveImage(name) {
        const key = String(name);
        const release = vi.fn();
        const resourceReleases = releases.get(key) ?? [];
        resourceReleases.push(release);
        releases.set(key, resourceReleases);
        return {
          height: key === "portrait" ? 80 : 16,
          mimeType: "image/png",
          release,
          src: `blob:https://example.test/${key}`,
          width: key === "portrait" ? 60 : 16,
        };
      },
    };
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayImageCapability: imageCapability,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({
      name: "dialog",
      textStyle: "body",
      portrait: { base: "portrait", cornerRadius: 12 },
      continueIndicator: {
        frameIntervalSeconds: 1,
        frames: ["continue", "continue-2"],
      },
    });
    const handle = await composition.show({
      actor: actor("sprite"),
      actorKey: "sprite",
      kind: "say",
      styleName: "dialog",
      text: "With images",
    });

    const images = harness.window.document.querySelectorAll("image[href]");
    expect(images).toHaveLength(2);
    expect(
      harness.window.document.querySelector('[clip-path^="url(#bubble-"]'),
    ).not.toBeNull();
    await handle.updateStyle({
      name: "dialog",
      textStyle: "body",
      portrait: { base: "portrait-2", cornerRadius: 12 },
      continueIndicator: {
        frameIntervalSeconds: 1,
        frames: ["continue", "continue-2"],
      },
    });
    expect(releases.get("portrait")?.[0]).toHaveBeenCalledOnce();
    expect(releases.get("continue")?.[0]).toHaveBeenCalledOnce();
    await handle.updateStyle({ name: "dialog", textStyle: "body" });
    expect(releases.get("portrait-2")?.[0]).toHaveBeenCalledOnce();
    expect(releases.get("continue")?.[1]).toHaveBeenCalledOnce();
    expect(
      harness.window.document.querySelectorAll("image[href]"),
    ).toHaveLength(0);
    await handle.close();
    expect(releases.get("portrait-2")?.[0]).toHaveBeenCalledOnce();
    expect(releases.get("continue")?.[1]).toHaveBeenCalledOnce();
  });

  it("releases image leases when renderer cleanup reports errors", async () => {
    const harness = createHarness();
    const release = vi.fn();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayImageCapability: {
        isRegistered: () => true,
        getMimeType: () => "image/png",
        resolveImage: () => ({
          height: 80,
          mimeType: "image/png",
          release,
          src: "blob:https://example.test/portrait",
          width: 60,
        }),
      },
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({
      name: "dialog",
      textStyle: "body",
      portrait: { base: "portrait" },
    });
    const handle = await composition.show({
      actor: actor("sprite"),
      actorKey: "sprite",
      kind: "say",
      styleName: "dialog",
      text: "Cleanup",
    });
    harness.renderer.off = vi.fn(() => {
      throw new Error("listener cleanup failed");
    });
    harness.renderer.removeOverlay = vi.fn(() => {
      throw new Error("overlay cleanup failed");
    });

    await expect(handle.close()).rejects.toThrow(
      "Failed to dispose SVG overlay Bubble surface",
    );
    expect(release).toHaveBeenCalledOnce();
    expect(
      harness.window.document.querySelector("[data-bubble-surface]"),
    ).toBeNull();
  });

  it("renders an Asset Manager SVG resource through the Bubble-owned adapter", async () => {
    const harness = createHarness();
    const release = vi.fn();
    const imageCapability = createAssetManagerSvgOverlayImageCapability({
      getMimeType: () => "image/svg+xml",
      isRegistered: () => true,
      async resolveDOMImageResource() {
        return {
          height: 80,
          mimeType: "image/svg+xml",
          release,
          url: "blob:https://example.test/sanitized-portrait",
          width: 60,
        };
      },
    });
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayImageCapability: imageCapability,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({
      name: "dialog",
      textStyle: "body",
      portrait: { base: "portrait" },
    });

    const handle = await composition.show({
      actor: actor("sprite"),
      actorKey: "sprite",
      kind: "say",
      styleName: "dialog",
      text: "Asset Manager portrait",
    });

    expect(
      harness.window.document.querySelector("image")?.getAttribute("href"),
    ).toBe("blob:https://example.test/sanitized-portrait");
    await handle.close();
    expect(release).toHaveBeenCalledOnce();
  });

  it("rejects unsafe image URLs and cleans up the root", async () => {
    const harness = createHarness();
    const release = vi.fn();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      bubbleRenderBackend: "svg-overlay",
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
      svgOverlayImageCapability: {
        isRegistered: () => true,
        getMimeType: () => "image/svg+xml",
        resolveImage: () => ({
          height: 10,
          mimeType: "image/svg+xml",
          release,
          src: 'data:image/svg+xml,<svg onload="alert(1)"/>',
          width: 10,
        }),
      },
    });
    composition.defineStyle({
      name: "unsafe",
      textStyle: "body",
      portrait: { base: "unsafe" },
    });

    await expect(
      composition.show({
        actor: actor("sprite"),
        actorKey: "sprite",
        kind: "say",
        styleName: "unsafe",
        text: "Unsafe",
      }),
    ).rejects.toThrow(/sanitized SVG metadata/u);
    expect(release).toHaveBeenCalledOnce();
    expect(harness.renderer.removeOverlay).toHaveBeenCalledOnce();
    expect(harness.window.document.querySelector("svg")).toBeNull();
  });

  it("uses the default text provider and only falls back when requested", () => {
    const harness = createHarness();
    expect(() =>
      createTurboWarpBubbleComposition(harness.runtime, {
        document: harness.window.document as unknown as Document,
      }),
    ).not.toThrow();

    const {
      addOverlay: unsupportedAddOverlay,
      removeOverlay: unsupportedRemoveOverlay,
      ...rendererWithoutOverlay
    } = harness.renderer;
    void unsupportedAddOverlay;
    void unsupportedRemoveOverlay;
    const unsupportedRuntime: TurboWarpBubbleRuntime = {
      ...harness.runtime,
      renderer: rendererWithoutOverlay,
    };
    expect(() =>
      createTurboWarpBubbleComposition(unsupportedRuntime, {
        document: harness.window.document as unknown as Document,
      }),
    ).toThrowError(
      expect.objectContaining<Partial<BubbleRuntimeAdapterError>>({
        code: "BUBBLE-RUNTIME-004",
      }),
    );

    expect(() =>
      createTurboWarpBubbleComposition(unsupportedRuntime, {
        document: harness.window.document as unknown as Document,
        svgOverlayUnsupportedBehavior: "fallback",
        textCapability: {
          setText: vi.fn(),
          releaseTarget: vi.fn(),
          measureText: ({ text }) => text.length * 10,
        },
      }),
    ).not.toThrow();

    expect(() =>
      createTurboWarpBubbleComposition(harness.runtime, {
        bubbleRenderBackend: "canvas" as never,
      }),
    ).toThrow(/bubbleRenderBackend must be scratch-render or svg-overlay/u);
  });
});

const rubySentence = Object.freeze([
  Object.freeze({ text: "私は", type: "text" as const }),
  Object.freeze({ base: "中野", reading: "なかの", type: "ruby" as const }),
  Object.freeze({ text: "です", type: "text" as const }),
]);

function rubyTspans(window: Window, part: "base" | "reading") {
  return [
    ...window.document.querySelectorAll(`tspan[data-bubble-ruby="${part}"]`),
  ];
}

function bodyHeight(window: Window): number {
  return Number(
    window.document
      .querySelector('[data-bubble-layer="body"]')
      ?.getAttribute("data-bubble-body-height"),
  );
}

describe("SVG overlay backend ruby content", () => {
  it("automatically wraps long ruby content without dropping readings", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
    });
    composition.defineStyle({
      name: "speech",
      textStyle: "default",
      visualStyle: "NORMAL",
    });
    const content = Array.from({ length: 16 }, () => [...rubySentence]).flat();
    const handle = await composition.show({
      actor: actor("speaker", 140, -75),
      actorKey: "speaker",
      kind: "say",
      styleName: "speech",
      text: content,
    });
    expect(rubyTspans(harness.window, "reading")).toHaveLength(16);
    expect(
      rubyTspans(harness.window, "base")
        .map((t) => t.textContent)
        .join(""),
    ).toBe("中野".repeat(16));
    expect(
      Number(
        harness.window.document
          .querySelector('[data-bubble-layer="body"]')!
          .getAttribute("data-bubble-body-width"),
      ) - 48,
    ).toBeLessThanOrEqual(480);
    await handle.close();
  });

  it("renders the ruby base on the line and its reading above it", async () => {
    const harness = createHarness();
    const textLayouts = createSvgTextLayoutComposition();
    textLayouts.defineStyle({ name: "body", backgroundColor: "transparent" });
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });

    const plain = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: "私は中野です",
    });
    const plainBodyHeight = bodyHeight(harness.window);
    await plain.close();

    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: rubySentence,
    });
    const expected = textLayouts.layoutRichText({
      nativeSize: [480, 360],
      runs: rubySentence,
      styleName: "body",
    });
    const ruby = expected.lines
      .flatMap((line) => line.fragments)
      .find((fragment) => fragment.type === "ruby");
    if (ruby?.type !== "ruby") throw new Error("expected a ruby fragment");

    const [reading] = rubyTspans(harness.window, "reading");
    const [base] = rubyTspans(harness.window, "base");
    expect(reading?.textContent).toBe("なかの");
    expect(base?.textContent).toBe("中野");
    expect(reading?.getAttribute("x")).toBe(
      String(ruby.reading.x - expected.width / 2),
    );
    expect(reading?.getAttribute("y")).toBe(
      String(ruby.reading.baseline - expected.height / 2),
    );
    expect(reading?.getAttribute("font-size")).toBe(
      String(ruby.reading.fontSize),
    );
    expect(base?.getAttribute("y")).toBe(
      String(ruby.base.baseline - expected.height / 2),
    );
    expect(Number(reading?.getAttribute("y"))).toBeLessThan(
      Number(base?.getAttribute("y")),
    );
    const text = harness.window.document.querySelector("text");
    expect(text?.getAttribute("text-anchor")).toBe("start");
    expect(
      [...(text?.querySelectorAll("tspan:not([data-bubble-ruby])") ?? [])]
        .map((tspan) => tspan.textContent)
        .join(""),
    ).toBe("私はです");
    // The reading's vertical room enlarges the bubble.
    expect(bodyHeight(harness.window)).toBeGreaterThan(plainBodyHeight);
    expect(harness.renderer.createSVGSkin).not.toHaveBeenCalled();
    expect(harness.renderer.createDrawable).not.toHaveBeenCalled();

    harness.setNativeSize([960, 720]);
    harness.emit("NativeSizeChanged");
    const resized = textLayouts.layoutRichText({
      nativeSize: [960, 720],
      runs: rubySentence,
      styleName: "body",
    });
    const resizedRuby = resized.lines
      .flatMap((line) => line.fragments)
      .find((fragment) => fragment.type === "ruby");
    if (resizedRuby?.type !== "ruby") throw new Error("expected ruby");
    expect(
      rubyTspans(harness.window, "reading")[0]?.getAttribute("font-size"),
    ).toBe(String(resizedRuby.reading.fontSize));

    await handle.setText("Updated");
    expect(rubyTspans(harness.window, "reading")).toHaveLength(0);
    expect(harness.window.document.querySelector("text")?.textContent).toBe(
      "Updated",
    );
    await handle.close();
  });

  it("never reveals a reading without its whole base", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
    });
    composition.defineStyle({
      name: "reveal",
      textStyle: "body",
      reveal: { unit: "CHARACTER", layout: "RESERVED", intervalSeconds: 0 },
    });
    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "reveal",
      text: rubySentence,
    });
    const reservedHeight = bodyHeight(harness.window);
    const firstAnchor = firstTextAnchorX(harness.window);
    const states: string[] = [];
    const record = (): void => {
      const readings = rubyTspans(harness.window, "reading");
      const bases = rubyTspans(harness.window, "base");
      expect(readings).toHaveLength(bases.length);
      for (const base of bases) expect(base.textContent).toBe("中野");
      // RESERVED keeps the full content's size, reading room included.
      expect(bodyHeight(harness.window)).toBe(reservedHeight);
      expect(firstTextAnchorX(harness.window)).toBeCloseTo(firstAnchor);
      states.push(
        harness.window.document.querySelector("text")?.textContent ?? "",
      );
    };
    record();
    while (await handle.revealNext()) record();

    expect(states).toEqual([
      "私",
      "私は",
      "私はなかの中野",
      "私はなかの中野で",
      "私はなかの中野です",
    ]);
    await handle.close();
  });

  it("keeps ruby-free runs on the plain layout path", async () => {
    const harness = createHarness();
    const layoutRichText = vi.fn();
    const layoutText = vi.fn(harness.textCapability.layoutText);
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: { layoutRichText, layoutText },
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });
    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: [
        { text: "Hello ", type: "text" },
        { text: "world", type: "text" },
      ],
    });
    expect(layoutText).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Hello world" }),
    );
    expect(layoutRichText).not.toHaveBeenCalled();
    expect(harness.window.document.querySelector("text")?.textContent).toBe(
      "Hello world",
    );
    await handle.close();
  });

  it("fails explicitly when the overlay capability has no rich layout", async () => {
    const harness = createHarness();
    const composition = createTurboWarpBubbleComposition(harness.runtime, {
      document: harness.window.document as unknown as Document,
      svgOverlayTextCapability: harness.textCapability,
    });
    composition.defineStyle({ name: "dialog", textStyle: "body" });

    await expect(
      composition.show({
        actor: actor("sprite-1"),
        actorKey: "sprite-1",
        kind: "say",
        styleName: "dialog",
        text: rubySentence,
      }),
    ).rejects.toMatchObject({
      code: "BUBBLE-COMPOSITION-007",
      message: expect.stringContaining("layoutRichText"),
    });
    expect(harness.window.document.body.textContent).not.toContain("中野");
    expect(composition.hasActiveBubble("sprite-1")).toBe(false);

    const handle = await composition.show({
      actor: actor("sprite-1"),
      actorKey: "sprite-1",
      kind: "say",
      styleName: "dialog",
      text: "plain",
    });
    await expect(handle.setText(rubySentence)).rejects.toMatchObject({
      code: "BUBBLE-COMPOSITION-007",
    });
    expect(harness.window.document.body.textContent).not.toContain("なかの");
    // The failed transition is reported again by close, as on every backend.
    await handle.close().catch(() => undefined);
    expect(composition.hasActiveBubble("sprite-1")).toBe(false);
  });
});

it("crossfades both SVG indicator layers without moving the text", async () => {
  vi.useFakeTimers();
  const h = createHarness();
  const released = vi.fn();
  const composition = createTurboWarpBubbleComposition(h.runtime, {
    bubbleRenderBackend: "svg-overlay",
    document: h.window.document as unknown as Document,
    svgOverlayTextCapability: h.textCapability,
    svgOverlayImageCapability: {
      isRegistered: () => true,
      getMimeType: () => "image/png",
      resolveImage: (name) => ({
        width: 18,
        height: 18,
        mimeType: "image/png",
        src: `blob:https://example.test/${String(name)}`,
        release: released,
      }),
    },
  });
  composition.defineStyle({
    name: "indicator",
    textStyle: "default",
    continueIndicator: { frames: ["filled", "outline"] },
  });
  try {
    const handle = await composition.show({
      actor: actor("hero"),
      actorKey: "hero",
      kind: "say",
      styleName: "indicator",
      text: "本文",
    });
    await handle.setAnimationMode("awaiting-continue");
    const doc = h.window.document;
    const first = doc.querySelector(
      '[data-bubble-layer="continue-indicator"]',
    )!;
    const next = doc.querySelector(
      '[data-bubble-layer="continue-indicator-next"]',
    )!;
    const text = doc.querySelector('[data-bubble-layer="text"]')!;
    const position = text.getAttribute("transform");
    await vi.advanceTimersByTimeAsync(500);
    expect(Number(first.getAttribute("opacity"))).toBeCloseTo(0.5, 1);
    expect(Number(next.getAttribute("opacity"))).toBeCloseTo(0.5, 1);
    expect(next.getAttribute("visibility")).toBe("visible");
    expect(next.getAttribute("transform")).toBe(
      first.getAttribute("transform"),
    );
    expect(text.getAttribute("transform")).toBe(position);
    await vi.advanceTimersByTimeAsync(500);
    expect(first.getAttribute("opacity")).toBe("0");
    expect(next.getAttribute("opacity")).toBe("1");
    await handle.setAnimationMode("idle");
    expect(first.getAttribute("visibility")).toBe("hidden");
    expect(next.getAttribute("visibility")).toBe("hidden");
    expect(vi.getTimerCount()).toBe(0);
    await handle.close();
    expect(released).toHaveBeenCalledTimes(3);
  } finally {
    await composition.dispose();
    vi.useRealTimers();
  }
});

it("renders named-host appearance on ordinary bubble fragments through reveal and wrapping", async () => {
  const harness = createHarness();
  const composition = createTurboWarpBubbleComposition(harness.runtime, {
    document: harness.window.document as unknown as Document,
  });
  composition.defineStyle({
    name: "speech",
    textStyle: "default",
    visualStyle: "NORMAL",
  });
  const handle = await composition.show({
    actor: actor("speaker", 140, -75),
    actorKey: "speaker",
    kind: "say",
    styleName: "speech",
    reveal: { unit: "CHARACTER", intervalSeconds: 0 },
    text: [
      {
        type: "text",
        text: "保存",
        appearance: { color: "#1d4ed8", fontWeight: "bold" },
      },
      { type: "text", text: "と" },
      { type: "ruby", base: "履歴", reading: "りれき" },
    ],
  });
  const styled = () =>
    [
      ...harness.window.document.querySelectorAll(
        'tspan[fill="#1d4ed8"][font-weight="bold"]',
      ),
    ]
      .map((node) => node.textContent)
      .join("");
  expect(styled()).toBe("保");
  await handle.revealAll();
  expect(styled()).toBe("保存");
  expect(rubyTspans(harness.window, "reading")).toHaveLength(1);
  await handle.close();
});

it("places an interactive figure inside the ordinary speech body without consuming stage taps", async () => {
  const harness = createHarness();
  const composition = createTurboWarpBubbleComposition(harness.runtime, {
    document: harness.window.document as unknown as Document,
  });
  composition.defineStyle({
    name: "speech",
    textStyle: "default",
    visualStyle: "NORMAL",
  });
  const handle = await composition.show({
    actor: actor("speaker", 100, -30),
    actorKey: "speaker",
    kind: "say",
    styleName: "speech",
    text: "図を見てね",
  });
  const doc = harness.window.document;
  const body = doc.querySelector('[data-bubble-layer="body"]')!;
  const before = Number(body.getAttribute("data-bubble-body-height"));
  let opened = 0,
    propagated = 0;
  doc.addEventListener("click", () => propagated++);
  expect(
    handle.setFigure?.({
      url: "blob:figure-test",
      alt: "図版",
      onOpen: () => opened++,
    }),
  ).toBe(true);
  const figure = doc.querySelector('[data-bubble-layer="figure"]')!;
  expect(figure.getAttribute("visibility")).toBe("visible");
  expect(figure.querySelector("image")?.getAttribute("href")).toBe(
    "blob:figure-test",
  );
  expect(Number(body.getAttribute("data-bubble-body-height"))).toBeGreaterThan(
    before,
  );
  figure.dispatchEvent(
    new harness.window.Event("click", { bubbles: true, cancelable: true }),
  );
  expect(opened).toBe(1);
  expect(propagated).toBe(0);
  await handle.close();
  expect(doc.querySelector('[data-bubble-layer="figure"]')).toBeNull();
});
