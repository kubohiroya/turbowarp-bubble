import { createSvgTextLayoutComposition } from "@kubohiroya/turbowarp-svg-text/composition";
import { Window } from "happy-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BLOCK_ICON_URI, BubbleExtension } from "../src/extension.js";
import type {
  BubbleImageCapability,
  BubbleMotionInput,
  BubbleScheduler,
  BubbleTextCapability,
} from "../src/composition.js";
import type {
  TurboWarpBubbleRenderer,
  TurboWarpBubbleRuntime,
  TurboWarpBubbleTarget,
} from "../src/turbowarp-adapter.js";
import { createTurboWarpBubbleComposition } from "../src/turbowarp-adapter.js";

class TestScheduler implements BubbleScheduler {
  private nextId = 1;
  private readonly callbacks = new Map<number, () => void>();

  public setTimeout(callback: () => void): unknown {
    const id = this.nextId;
    this.nextId += 1;
    this.callbacks.set(id, callback);
    return id;
  }

  public clearTimeout(handle: unknown): void {
    this.callbacks.delete(Number(handle));
  }

  public get size(): number {
    return this.callbacks.size;
  }

  public runNewest(): void {
    const id = Math.max(...this.callbacks.keys());
    const callback = this.callbacks.get(id);
    if (!callback) throw new Error("no scheduled callback");
    this.callbacks.delete(id);
    callback();
  }

  public async runAll(): Promise<void> {
    while (this.callbacks.size > 0) {
      this.runNewest();
      await Promise.resolve();
    }
  }
}

function scratch(): ScratchApi {
  return {
    ArgumentType: { NUMBER: "number", STRING: "string" },
    BlockType: { COMMAND: "command", REPORTER: "reporter" },
    Cast: {
      toNumber: (value: unknown) => Number(value),
      toString: (value: unknown) => String(value),
    },
    extensions: { register: () => undefined, unsandboxed: true },
    translate: (value) => (typeof value === "string" ? value : value.default),
  };
}

function createScratchRenderComposition(
  runtime: Parameters<typeof createTurboWarpBubbleComposition>[0],
  options: Parameters<typeof createTurboWarpBubbleComposition>[1] = {},
) {
  return createTurboWarpBubbleComposition(runtime, {
    ...options,
    bubbleRenderBackend: "scratch-render",
  });
}

function createScratchRenderExtension(
  runtime: ConstructorParameters<typeof BubbleExtension>[0],
  options: ConstructorParameters<typeof BubbleExtension>[1] = {},
): BubbleExtension {
  return new BubbleExtension(runtime, {
    ...options,
    bubbleRenderBackend: "scratch-render",
  });
}

function createRuntime(
  options: {
    assetManager?: boolean;
    asyncInput?: boolean;
    runtimeExpression?: boolean;
    svgTextExtension?: boolean;
    svgTextLayoutCapability?: boolean;
  } = {},
) {
  let nextDrawable = 1;
  let nextSvgSkin = 200;
  const drawableSkins = new Map<number, number>();
  const skinSizes = new Map<number, [number, number]>([
    [11, [96, 96]],
    [12, [96, 96]],
    [13, [96, 96]],
    [14, [96, 96]],
    [15, [18, 18]],
    [16, [18, 18]],
    [100, [180, 48]],
  ]);
  const created: number[] = [];
  const destroyed: number[] = [];
  const destroyedSkins: number[] = [];
  const createdSvgSkins: string[] = [];
  const visibility = new Map<number, boolean>();
  const positions = new Map<number, [number, number]>();
  const positionHistory: Array<[number, [number, number]]> = [];
  const scales = new Map<number, [number, number]>();
  const scaleHistory: Array<[number, [number, number]]> = [];
  const ghostHistory: Array<[number, number]> = [];
  const renderer: TurboWarpBubbleRenderer = {
    createSVGSkin: vi.fn((svg) => {
      const skinId = nextSvgSkin;
      nextSvgSkin += 1;
      createdSvgSkins.push(svg);
      const width = Number(svg.match(/\bwidth="([0-9.]+)"/u)?.[1] ?? 1);
      const height = Number(svg.match(/\bheight="([0-9.]+)"/u)?.[1] ?? 1);
      skinSizes.set(skinId, [width, height]);
      return skinId;
    }),
    createDrawable: vi.fn(() => {
      const id = nextDrawable;
      nextDrawable += 1;
      created.push(id);
      return id;
    }),
    destroyDrawable: vi.fn((id) => {
      destroyed.push(id);
    }),
    destroySkin: vi.fn((skinId) => {
      destroyedSkins.push(skinId);
    }),
    getCurrentSkinSize: vi.fn((id) => {
      const skinId = drawableSkins.get(id);
      return skinId === undefined ? [1, 1] : (skinSizes.get(skinId) ?? [1, 1]);
    }),
    getNativeSize: vi.fn(() => [480, 360]),
    updateDrawablePosition: vi.fn((id, position) => {
      const nextPosition: [number, number] = [position[0], position[1]];
      positions.set(id, nextPosition);
      positionHistory.push([id, nextPosition]);
    }),
    updateDrawableScale: vi.fn((id, scale) => {
      const nextScale: [number, number] = [scale[0], scale[1]];
      scales.set(id, nextScale);
      scaleHistory.push([id, nextScale]);
    }),
    updateDrawableSkinId: vi.fn((id, skinId) => {
      drawableSkins.set(id, skinId);
    }),
    updateDrawableVisible: vi.fn((id, visible) => {
      visibility.set(id, visible);
    }),
    updateDrawableEffect: vi.fn((id, effectName, value) => {
      if (effectName === "ghost") ghostHistory.push([id, value]);
    }),
    setDrawableOrder: vi.fn(),
  };
  const assets = new Map<string, { mimeType: string; skinId: number }>([
    ["Face", { mimeType: "image/png", skinId: 11 }],
    ["EyesOpen", { mimeType: "image/png", skinId: 12 }],
    ["EyesClosed", { mimeType: "image/png", skinId: 13 }],
    ["MouthClosed", { mimeType: "image/png", skinId: 13 }],
    ["MouthOpen", { mimeType: "image/png", skinId: 14 }],
    ["Next1", { mimeType: "image/svg+xml", skinId: 15 }],
    ["Next2", { mimeType: "image/svg+xml", skinId: 16 }],
  ]);
  const resolvedDOMImages: string[] = [];
  const releasedDOMImages: string[] = [];
  const domImageCapability = Object.freeze({
    isRegistered(name: unknown): boolean {
      return assets.has(String(name));
    },
    getMimeType(name: unknown): string {
      return assets.get(String(name))?.mimeType ?? "";
    },
    async resolveDOMImageResource(name: unknown) {
      const assetName = String(name);
      const asset = assets.get(assetName);
      if (!asset) throw new Error(`missing ${assetName}`);
      resolvedDOMImages.push(assetName);
      return Object.freeze({
        height: assetName.startsWith("Next") ? 18 : 96,
        mimeType: asset.mimeType,
        url: `blob:asset-manager/${assetName}`,
        width: assetName.startsWith("Next") ? 18 : 96,
        release(): void {
          releasedDOMImages.push(assetName);
        },
      });
    },
  });
  const setText = vi.fn(
    (_args: unknown, util: { target: TurboWarpBubbleTarget }) => {
      renderer.updateDrawableSkinId(Number(util.target.drawableID), 100);
    },
  );
  const releaseTextActor = vi.fn(() => true);
  const svgTextLayouts = createSvgTextLayoutComposition();
  for (const name of ["dialogue", "dialogue-text"]) {
    svgTextLayouts.defineStyle({ name, backgroundColor: "transparent" });
  }
  const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const conditionState = { value: false };
  const runtimeExpression = {
    runtimeCondition: vi.fn(() => conditionState.value),
  };
  const runtime: TurboWarpBubbleRuntime & {
    on(event: string, listener: (...args: unknown[]) => void): void;
    off(event: string, listener: (...args: unknown[]) => void): void;
    ext_kubohiroyaasyncinput?: Record<string, never>;
    ext_kubohiroyaruntimeexpression?: typeof runtimeExpression;
  } = {
    renderer,
    requestRedraw: vi.fn(),
    on(event, listener) {
      const existing = listeners.get(event) ?? [];
      existing.push(listener);
      listeners.set(event, existing);
    },
    off(event, listener) {
      listeners.set(
        event,
        (listeners.get(event) ?? []).filter((item) => item !== listener),
      );
    },
    ...((options.asyncInput ?? true) ? { ext_kubohiroyaasyncinput: {} } : {}),
    ...((options.runtimeExpression ?? true)
      ? { ext_kubohiroyaruntimeexpression: runtimeExpression }
      : {}),
    ...((options.assetManager ?? true)
      ? {
          ext_kubohiroyaassetcache: {
            isLoaded: ({ NAME }: { NAME: unknown }) => assets.has(String(NAME)),
            getAssetMimeType: ({ NAME }: { NAME: unknown }) =>
              assets.get(String(NAME))?.mimeType ?? "",
            getDOMImageCapability: () => domImageCapability,
            async resolveSkin(name: unknown) {
              const asset = assets.get(String(name));
              if (!asset) throw new Error(`missing ${String(name)}`);
              return { skinId: asset.skinId };
            },
          },
        }
      : {}),
    ...((options.svgTextExtension ?? true)
      ? {
          ext_kubohiroyasvgtext: {
            setText,
            releaseTextActor,
            ...((options.svgTextLayoutCapability ?? true)
              ? { getLayoutCapability: () => svgTextLayouts }
              : {}),
          },
        }
      : {}),
  };
  const emit = (event: string, ...args: unknown[]): void => {
    for (const listener of listeners.get(event) ?? []) listener(...args);
  };
  return {
    assets,
    conditionState,
    created,
    createdSvgSkins,
    destroyed,
    destroyedSkins,
    drawableSkins,
    emit,
    positions,
    positionHistory,
    releasedDOMImages,
    resolvedDOMImages,
    scales,
    scaleHistory,
    ghostHistory,
    releaseTextActor,
    renderer,
    runtime,
    runtimeExpression,
    setText,
    svgTextLayouts,
    visibility,
  };
}

function actor(): TurboWarpBubbleTarget {
  return {
    id: "hero-id",
    isStage: false,
    visible: true,
    x: 20,
    y: -20,
    getBoundsForBubble: () => ({ bottom: -60, left: -10, right: 50, top: 20 }),
    onTargetVisualChange: null,
  };
}

beforeEach(() => {
  vi.stubGlobal("Scratch", scratch());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TurboWarp composition adapter", () => {
  it("places the scratch-render continue indicator to the right of the last line", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const composition = createScratchRenderComposition(harness.runtime, {
      scheduler,
    });
    composition.defineStyle({
      name: "speech",
      textStyle: "default",
      visualStyle: "NORMAL",
      continueIndicator: {
        frames: ["Next1", "Next2"],
        mode: "blink",
        frameIntervalSeconds: 0.1,
      },
    });
    const content = "一行目の文字。\n右端まで表示します。";
    const handle = await composition.show({
      actor: actor(),
      actorKey: "hero-id",
      kind: "say",
      styleName: "speech",
      text: content,
    });
    try {
      const textId = harness.setText.mock.calls.at(-1)![1].target.drawableID!;
      const indicatorId = [...harness.drawableSkins].find(
        ([, skinId]) => skinId === 15,
      )![0];
      const textPosition = harness.positions.get(textId)!;
      const assertSeparated = () => {
        const [indicatorX, indicatorY] = harness.positions.get(indicatorId)!;
        expect(indicatorY).toBeCloseTo(textPosition[1] - 12);
        expect(indicatorX - 9 - (textPosition[0] + 90)).toBeGreaterThanOrEqual(
          8,
        );
        expect(harness.positions.get(textId)).toEqual(textPosition);
      };
      expect(harness.setText.mock.calls.at(-1)![0]).toMatchObject({
        TEXT: content,
      });
      expect(harness.visibility.get(indicatorId)).toBe(false);
      await handle.setAnimationMode("awaiting-continue");
      expect(harness.visibility.get(indicatorId)).toBe(true);
      assertSeparated();
      scheduler.runNewest();
      await vi.waitFor(() =>
        expect(harness.drawableSkins.get(indicatorId)).toBe(16),
      );
      assertSeparated();
    } finally {
      await handle.close();
    }
  });

  it("automatically wraps custom speech through the scratch-render backend", async () => {
    const harness = createRuntime();
    const composition = createScratchRenderComposition(harness.runtime);
    composition.defineStyle({
      name: "speech",
      textStyle: "default",
      visualStyle: "NORMAL",
    });
    const content =
      "長いセリフでも舞台の幅を超えたら自動的に改行します。".repeat(4);
    const handle = await composition.show({
      actor: actor(),
      actorKey: "hero-id",
      kind: "say",
      styleName: "speech",
      text: content,
    });
    const displayed = (
      harness.setText.mock.calls.at(-1)![0] as { TEXT: string }
    ).TEXT;
    expect(displayed.split("\n").length).toBeGreaterThan(1);
    expect(displayed.replaceAll("\n", "")).toBe(content);
    await handle.close();
  });

  it("aims the scratch-render tail at the upper sprite midpoint with clearance after fencing", async () => {
    const harness = createRuntime();
    let stageWidth = 2000;
    harness.renderer.getNativeSize = () => [stageWidth, 360];
    const composition = createScratchRenderComposition(harness.runtime);
    const target = {
      ...actor(),
      x: 160,
      y: -40,
      getBoundsForBubble: () => ({
        left: 150,
        right: 210,
        bottom: -70,
        top: -10,
      }),
    };
    composition.defineStyle({
      name: "speech",
      textStyle: "default",
      placement: "up-right",
      visualStyle: "NORMAL",
    });
    const handle = await composition.show({
      actor: target,
      actorKey: target.id,
      kind: "say",
      styleName: "speech",
      text: "Long enough to reach the stage edge",
    });
    const tip = () => {
      const svg = harness.createdSvgSkins.at(-1)!;
      const width = Number(svg.match(/data-bubble-body-width="([\d.]+)"/u)![1]);
      const points = [...svg.matchAll(/[ML]\s+([-\d.]+)\s+([-\d.]+)/gu)].map(
        (m) => ({ x: Number(m[1]), y: Number(m[2]) }),
      );
      const height = Number(
        svg.match(/data-bubble-body-height="([\d.]+)"/u)![1],
      );
      const point = points.reduce((a, b) => (a.y > b.y ? a : b));
      const index = points.indexOf(point);
      const left = points[(index + points.length - 1) % points.length]!;
      const right = points[(index + 1) % points.length]!;
      const position = harness.positions.get(harness.created[0]!)!;
      const world = (p: { x: number; y: number }) => ({
        x: position[0] + p.x - width / 2,
        y: position[1] - p.y + height / 2,
      });
      return {
        tip: world(point),
        base: world({ x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }),
      };
    };
    const before = tip();
    stageWidth = 480;
    target.onTargetVisualChange?.(target);
    for (const { tip: end, base } of [before, tip()]) {
      const dx = end.x - base.x;
      const dy = end.y - base.y;
      const tx = target.x - base.x;
      const ty = (target.y + target.getBoundsForBubble().top) / 2 - base.y;
      expect(Math.abs(dx * ty - dy * tx) / Math.hypot(dx, dy)).toBeLessThan(1);
      expect(dx * tx + dy * ty).toBeGreaterThan(0);
      const bounds = target.getBoundsForBubble();
      expect(
        Math.hypot(
          Math.max(bounds.left - end.x, 0, end.x - bounds.right),
          Math.max(bounds.bottom - end.y, 0, end.y - bounds.top),
        ),
      ).toBeCloseTo(14, 3);
    }
    await handle.close();
  });

  it("defers Asset Cache lookup until a media style is shown", () => {
    const harness = createRuntime({ assetManager: false });

    expect(() => createScratchRenderComposition(harness.runtime)).not.toThrow();
  });

  it("resolves Asset Cache registered after composition construction", async () => {
    const source = createRuntime();
    const assetCache = source.runtime.ext_kubohiroyaassetcache;
    if (assetCache === undefined)
      throw new Error("Asset Cache fixture is missing");
    const harness = createRuntime({ assetManager: false });
    const composition = createScratchRenderComposition(harness.runtime);
    Object.assign(harness.runtime, { ext_kubohiroyaassetcache: assetCache });
    composition.defineStyle({
      name: "dialogue",
      textStyle: "dialogue",
      portrait: { base: "Face" },
    });

    const handle = await composition.show({
      actor: actor(),
      actorKey: "Hero",
      kind: "say",
      text: "Hello",
      styleName: "dialogue",
    });

    expect([...harness.drawableSkins.values()]).toContain(11);
    await handle.close();
  });

  it("accepts host-owned Asset Cache and SVG Text compositions", async () => {
    const harness = createRuntime({
      assetManager: false,
      svgTextExtension: false,
    });
    const imageResolver: BubbleImageCapability = {
      isRegistered: () => true,
      getMimeType: () => "image/png",
      applyToTarget: vi.fn(),
    };
    const releaseTarget = vi.fn();
    const textCapability: BubbleTextCapability = {
      setText: vi.fn(({ target }) => {
        harness.renderer.updateDrawableSkinId(Number(target.drawableID), 100);
      }),
      releaseTarget,
    };
    const composition = createScratchRenderComposition(harness.runtime, {
      imageResolver,
      textCapability,
    });
    composition.defineStyle({
      name: "dialogue",
      textStyle: "dialogue",
      portrait: { base: "Face" },
    });

    const handle = await composition.show({
      actor: actor(),
      actorKey: "Hero",
      kind: "say",
      text: "Hello",
      styleName: "dialogue",
    });
    await handle.close();

    expect(textCapability.setText).toHaveBeenCalledOnce();
    expect(imageResolver.applyToTarget).toHaveBeenCalledWith(
      "Face",
      expect.objectContaining({ id: expect.any(String) }),
    );
    expect(releaseTarget).toHaveBeenCalledOnce();
    expect(harness.destroyed).toHaveLength(4);
  });

  it("renders time-based motion frames with easing and shape transitions", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const composition = createScratchRenderComposition(harness.runtime, {
      scheduler,
    });
    composition.defineStyle({
      name: "motion",
      textStyle: "default",
      visualStyle: "NORMAL",
    });
    const handle = await composition.show({
      actor: actor(),
      actorKey: "motion",
      kind: "say",
      text: "motion",
      styleName: "motion",
    });
    const bodyId = harness.created[0]!;
    const initialPosition = harness.positions.get(bodyId);
    expect(initialPosition).toBeDefined();
    const runMotion = async (motion: BubbleMotionInput): Promise<void> => {
      const promise = handle.animate(motion);
      await Promise.resolve();
      await Promise.resolve();
      await scheduler.runAll();
      await promise;
    };

    await runMotion({
      name: "shake",
      direction: 90,
      count: 2,
      durationSeconds: 0.048,
      ease: "linear",
    });
    expect(
      harness.positionHistory.some(
        ([id, position]) =>
          id === bodyId &&
          (position[0] !== initialPosition?.[0] ||
            position[1] !== initialPosition?.[1]),
      ),
    ).toBe(true);
    expect(harness.positions.get(bodyId)).toEqual(initialPosition);

    await runMotion({
      name: "explode",
      relativeScale: 1.2,
      count: 2,
      ease: "easeInOut",
    });
    expect(
      harness.scaleHistory.some(
        ([id, scale]) => id === bodyId && scale[0] > 100,
      ),
    ).toBe(true);
    expect(harness.scales.get(bodyId)).toEqual([100, 100]);

    await runMotion({
      name: "fadeIn",
      durationSeconds: 0.032,
      ease: "easeOut",
    });
    const ghostValues = harness.ghostHistory
      .filter(([id]) => id === bodyId)
      .map(([, value]) => value);
    expect(ghostValues.some((value) => value > 0 && value < 100)).toBe(true);
    expect(ghostValues.at(-1)).toBe(0);

    const positionHistoryBeforeEntry = harness.positionHistory.length;
    await runMotion({
      name: "floatIn",
      durationSeconds: 0.032,
      ease: "easeIn",
    });
    expect(
      harness.positionHistory
        .slice(positionHistoryBeforeEntry)
        .some(
          ([id, position]) =>
            id === bodyId && position[1] !== initialPosition?.[1],
        ),
    ).toBe(true);

    const scaleHistoryBeforeEntry = harness.scaleHistory.length;
    await runMotion({
      name: "zoomIn",
      durationSeconds: 0.032,
      ease: "easeOut",
    });
    expect(
      harness.scaleHistory
        .slice(scaleHistoryBeforeEntry)
        .some(([id, scale]) => id === bodyId && scale[0] < 100),
    ).toBe(true);

    await runMotion({
      name: "riseUp",
      durationSeconds: 0.032,
      ease: "linear",
    });

    await runMotion({
      name: "fadeOut",
      durationSeconds: 0.032,
      ease: "easeIn",
    });
    expect(harness.visibility.get(bodyId)).toBe(false);

    await runMotion({
      name: "floatOut",
      durationSeconds: 0.032,
      ease: "linear",
    });
    await runMotion({
      name: "zoomOut",
      durationSeconds: 0.032,
      ease: "linear",
    });
    await runMotion({
      name: "sink",
      durationSeconds: 0.032,
      ease: "linear",
    });

    await runMotion({
      name: "animateBubbleShape",
      visualStyle: "WAVY",
      speed: 1,
      durationSeconds: 0.032,
      ease: "linear",
    });
    expect(
      harness.createdSvgSkins.some((svg) =>
        svg.includes('data-bubble-shape-transition-to="WAVY"'),
      ),
    ).toBe(true);
    expect(harness.createdSvgSkins.at(-1)).toContain(
      'data-bubble-style="WAVY"',
    );
    await handle.close();
  });
});

describe("Bubble extension", () => {
  it("uses stock Asset Cache resources on the skin-free default path", async () => {
    const harness = createRuntime();
    const window = new Window();
    const addOverlay = vi.fn((element: Element) => {
      window.document.body.appendChild(
        element as unknown as Parameters<
          typeof window.document.body.appendChild
        >[0],
      );
    });
    const removeOverlay = vi.fn((element: Element) => element.remove());
    Object.assign(harness.renderer, { addOverlay, removeOverlay });
    const extension = new BubbleExtension(harness.runtime, {
      document: window.document as unknown as Document,
    });
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "dialogue", TEXT_STYLE: "default" });
    extension.setPortraitBase({ STYLE: "dialogue", ASSET: "Face" });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "stock capability", STYLE: "dialogue" },
      { target },
    );

    expect(addOverlay).toHaveBeenCalledOnce();
    expect(harness.created).toHaveLength(0);
    expect(harness.createdSvgSkins).toHaveLength(0);
    expect(harness.setText).not.toHaveBeenCalled();
    expect(window.document.querySelector("text")?.textContent).toBe(
      "stock capability",
    );
    expect(window.document.querySelector("image")?.getAttribute("href")).toBe(
      "blob:asset-manager/Face",
    );
    expect(harness.resolvedDOMImages).toEqual(["Face"]);

    await extension.closeBubble({}, { target });
    expect(harness.releasedDOMImages).toEqual(["Face"]);
    expect(removeOverlay).toHaveBeenCalledOnce();
  });

  it("preserves standalone SVG Text named styles on the default overlay", async () => {
    const harness = createRuntime();
    harness.svgTextLayouts.defineStyle({
      name: "dialogue-text",
      alignment: "right",
      backgroundColor: "transparent",
      font: "Noto Sans JP",
      fontPercent: 150,
      textColor: "#123456",
    });
    const window = new Window();
    Object.assign(harness.renderer, {
      addOverlay: (element: Element) =>
        window.document.body.appendChild(
          element as unknown as Parameters<
            typeof window.document.body.appendChild
          >[0],
        ),
      removeOverlay: (element: Element) => element.remove(),
    });
    const extension = new BubbleExtension(harness.runtime, {
      document: window.document as unknown as Document,
    });
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "existing style", STYLE: "dialogue" },
      { target: actor() },
    );

    const text = window.document.querySelector("text");
    expect(text?.getAttribute("fill")).toBe("#123456");
    expect(text?.getAttribute("font-family")).toBe("Noto Sans JP");
    expect(text?.getAttribute("font-size")).toBe("21");
    expect(text?.getAttribute("text-anchor")).toBe("end");
    expect(harness.created).toHaveLength(0);
    expect(harness.createdSvgSkins).toHaveLength(0);
  });

  it("does not silently replace styles from an older standalone SVG Text", async () => {
    const harness = createRuntime({ svgTextLayoutCapability: false });
    const window = new Window();
    Object.assign(harness.renderer, {
      addOverlay: (element: Element) =>
        window.document.body.appendChild(
          element as unknown as Parameters<
            typeof window.document.body.appendChild
          >[0],
        ),
      removeOverlay: (element: Element) => element.remove(),
    });

    const broken = new BubbleExtension(harness.runtime, {
      document: window.document as unknown as Document,
    });
    broken.defineBubbleStyle({ STYLE: "dialogue", TEXT_STYLE: "default" });
    await expect(
      broken.sayWithBubbleStyle(
        { MESSAGE: "legacy style", STYLE: "dialogue" },
        { target: actor() },
      ),
    ).rejects.toThrow("SVG Text 0.8.1 getLayoutCapability");

    const fallback = new BubbleExtension(harness.runtime, {
      document: window.document as unknown as Document,
      svgOverlayUnsupportedBehavior: "fallback",
    });
    fallback.defineBubbleStyle({ STYLE: "dialogue", TEXT_STYLE: "default" });
    await fallback.sayWithBubbleStyle(
      { MESSAGE: "legacy style", STYLE: "dialogue" },
      { target: actor() },
    );
    expect(harness.created).not.toHaveLength(0);
  });

  it("requires Asset Cache 0.1.0 only when the default overlay uses images", async () => {
    const harness = createRuntime({ assetManager: false });
    const window = new Window();
    Object.assign(harness.renderer, {
      addOverlay: (element: Element) =>
        window.document.body.appendChild(
          element as unknown as Parameters<
            typeof window.document.body.appendChild
          >[0],
        ),
      removeOverlay: (element: Element) => element.remove(),
    });
    const extension = new BubbleExtension(harness.runtime, {
      document: window.document as unknown as Document,
    });
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "dialogue", TEXT_STYLE: "default" });

    await expect(
      extension.sayWithBubbleStyle(
        { MESSAGE: "text only", STYLE: "dialogue" },
        { target },
      ),
    ).resolves.toBeUndefined();

    extension.setPortraitBase({ STYLE: "dialogue", ASSET: "Face" });
    await expect(
      extension.sayWithBubbleStyle(
        { MESSAGE: "portrait", STYLE: "dialogue" },
        { target },
      ),
    ).rejects.toThrow("turbowarp-asset-cache 0.1.0");
  });

  it("publishes the intended blocks and animation mode menu", () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const info = extension.getInfo() as {
      blocks: Array<{
        arguments?: Record<string, { defaultValue: number | string }>;
        hideFromPalette?: boolean;
        opcode: string;
      }>;
      docsURI: string;
      id: string;
      blockIconURI: string;
      color1: string;
      color2: string;
      color3: string;
      menus: Record<string, unknown>;
    };
    expect(info.id).toBe("kubohiroyabubble");
    expect(info.docsURI).toBe("https://kubohiroya.github.io/turbowarp-bubble/");
    expect(info.blockIconURI).toBe(BLOCK_ICON_URI);
    expect([info.color1, info.color2, info.color3]).toEqual([
      "#ff6680",
      "#e64d6a",
      "#b83255",
    ]);
    const iconSvg = decodeURIComponent(
      BLOCK_ICON_URI.slice("data:image/svg+xml,".length),
    );
    expect(iconSvg).toContain('viewBox="0 0 48 48"');
    expect(iconSvg).toContain("M29 23h10a5 5 0 0 1 5 5v5");
    expect(iconSvg).not.toContain("<rect");
    expect(info.blocks.map((block) => block.opcode)).toEqual([
      "defineBubbleStyle",
      "defineBubbleClosePolicy",
      "setBubblePlacement",
      "setPortraitBase",
      "setPortraitLayout",
      "setBubbleDistance",
      "setBubbleVisualStyle",
      "setBubbleTailLength",
      "setBubbleOffset",
      "setBlinkFrames",
      "setLipSyncFrames",
      "setContinueFrames",
      "setContinueAnimation",
      "setBubbleReveal",
      "setBubbleWordDelimiters",
      "setBubbleRevealSound",
      "setBubbleVoice",
      "finishBubbleReveal",
      "setBubbleShowAnimation",
      "setBubbleHideAnimation",
      "animateBubble",
      "shakeBubble",
      "explodeBubble",
      "animateBubbleShape",
      "say",
      "think",
      "showWithBubbleStyle",
      "sayWithBubbleStyle",
      "thinkWithBubbleStyle",
      "setBubbleAnimationMode",
      "waitForBubbleContinue",
      "waitAndCloseBubbleWithPolicy",
      "closeBubble",
      "getVersion",
    ]);
    expect(
      info.blocks.find((block) => block.opcode === "showWithBubbleStyle")
        ?.arguments?.STYLE?.defaultValue,
    ).toBe("say");
    for (const opcode of ["sayWithBubbleStyle", "thinkWithBubbleStyle"])
      expect(
        info.blocks.find((block) => block.opcode === opcode)?.hideFromPalette,
      ).toBe(true);
    expect(info.menus.animationMode).toEqual({
      acceptReporters: true,
      items: ["talking", "awaiting-continue", "idle"],
    });
    expect(info.menus.closePolicyTrigger).toEqual({
      acceptReporters: true,
      items: ["condition", "timeout", "condition-or-timeout"],
    });
    expect(info.menus.portraitPlacement).toEqual({
      acceptReporters: true,
      items: [
        "none",
        "left",
        "right",
        "top-left",
        "top-right",
        "bottom-left",
        "bottom-right",
      ],
    });
    expect(info.menus.placement).toEqual({
      acceptReporters: true,
      items: [
        "up",
        "up-up-right",
        "up-right",
        "right-up-right",
        "right",
        "right-down-right",
        "down-right",
        "down-down-right",
        "down",
        "down-down-left",
        "down-left",
        "left-down-left",
        "left",
        "left-up-left",
        "up-left",
        "up-up-left",
        "HEADER_LIKE",
        "CENTER",
        "FOOTER_LIKE",
      ],
    });
    expect(info.menus.visualStyle).toEqual({
      acceptReporters: true,
      items: [
        "NORMAL",
        "THINKING",
        "DREAMING",
        "YELLING",
        "OFF_PANEL",
        "WAVY",
        "WHISPERING",
        "ANNOUNCEMENT",
        "NARRATION",
        "NO_BUBBLE",
      ],
    });
  });

  it("places actor-relative bubbles by aliases and continuous angles", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    let bounds = { bottom: -60, left: -10, right: 50, top: 20 };
    target.getBoundsForBubble = () => bounds;
    extension.defineBubbleStyle({ STYLE: "placed", TEXT_STYLE: "default" });
    extension.setBubblePlacement({
      STYLE: "placed",
      PLACEMENT: "east",
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "right", STYLE: "placed" },
      { target },
    );
    const drawableId = harness.created.at(-1);
    expect(drawableId).toBeDefined();
    // The body grows until its outline clears the text, so the stage-edge
    // clamp pulls the bubble in further than the bare text width would.
    expect(harness.positions.get(drawableId!)).toEqual([138, -20]);

    bounds = { bottom: -20, left: -50, right: 10, top: 60 };
    target.onTargetVisualChange?.(target);
    expect(harness.positions.get(drawableId!)).toEqual([138, 20]);

    extension.setBubblePlacement({ STYLE: "placed", PLACEMENT: "33.75" });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "angle", STYLE: "placed" },
      { target },
    );
    expect(harness.positions.get(harness.created.at(-1)!)).not.toEqual([
      138, 20,
    ]);
  });

  it("scales text and applies actor distance, tail length, and offset", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "transform", TEXT_STYLE: "default" });
    extension.setBubblePlacement({ STYLE: "transform", PLACEMENT: "right" });
    extension.setBubbleDistance({ STYLE: "transform", DISTANCE: 5 });
    extension.setBubbleTailLength({ STYLE: "transform", LENGTH: 15 });
    extension.setBubbleOffset({
      STYLE: "transform",
      X: -10,
      Y: 8,
      SCALE: 120,
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "scaled", STYLE: "transform" },
      { target },
    );

    const textDrawable = harness.created.at(-1)!;
    expect(harness.renderer.updateDrawableScale).toHaveBeenCalledWith(
      textDrawable,
      [120, 120],
    );
    // The requested x position is 168; stage-edge clamping keeps it visible.
    expect(harness.positions.get(textDrawable)).toEqual([
      expect.closeTo(117.6),
      -12,
    ]);
  });

  it("places, offsets, zooms, and rounds the portrait inside the bubble", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "portrait", TEXT_STYLE: "default" });
    extension.setPortraitBase({ STYLE: "portrait", ASSET: "Face" });
    extension.setPortraitLayout({
      STYLE: "portrait",
      PLACEMENT: "top-right",
      X: 10,
      Y: 5,
      ZOOM: 25,
      RADIUS: 12,
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "portrait", STYLE: "portrait" },
      { target },
    );

    const portraitPosition = harness.positions.get(2);
    const maskPosition = harness.positions.get(3);
    const textPosition = harness.positions.get(4);
    expect(portraitPosition).toBeDefined();
    expect(textPosition).toBeDefined();
    expect(portraitPosition![0] - textPosition![0]).toBe(120);
    expect(portraitPosition![1] - textPosition![1]).toBe(17);
    expect(maskPosition).toEqual(portraitPosition);
    expect(harness.scales.get(2)).toEqual([25, 25]);
    expect(harness.visibility.get(3)).toBe(true);
    expect(
      harness.createdSvgSkins.some((svg) =>
        svg.includes('data-bubble-portrait-corner-radius="12"'),
      ),
    ).toBe(true);

    await extension.closeBubble({}, { target });
    expect(harness.destroyedSkins).toHaveLength(2);
  });

  it("removes the complete portrait through the none layout", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "plain", TEXT_STYLE: "default" });
    extension.setPortraitBase({ STYLE: "plain", ASSET: "Face" });
    extension.setPortraitLayout({
      STYLE: "plain",
      PLACEMENT: "none",
      X: 0,
      Y: 0,
      ZOOM: 100,
      RADIUS: 0,
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "text only", STYLE: "plain" },
      { target },
    );

    expect(harness.created).toHaveLength(2);
    expect(harness.drawableSkins.has(1)).toBe(true);
    expect(harness.drawableSkins.has(2)).toBe(false);
    expect(harness.createdSvgSkins[0]).toContain(
      'data-bubble-profile="scratch-default"',
    );
    await extension.closeBubble({}, { target });
  });

  it("provides built-in say and think styles that match Scratch and clear on an empty message", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();

    await extension.say({ MESSAGE: 1.234 }, { target });

    const say = harness.createdSvgSkins.at(-1)!;
    expect(say).toContain('data-bubble-kind="say"');
    const viewBox = say
      .match(/viewBox="([^"]+)"/u)![1]!
      .split(" ")
      .map(Number);
    const vertices = [...say.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/gu)].map(
      ([, x, y]) => ({ x: Number(x), y: Number(y) }),
    );
    for (const point of vertices) {
      expect(point.x).toBeGreaterThanOrEqual(viewBox[0]!);
      expect(point.x).toBeLessThanOrEqual(viewBox[0]! + viewBox[2]!);
      expect(point.y).toBeGreaterThanOrEqual(viewBox[1]!);
      expect(point.y).toBeLessThanOrEqual(viewBox[1]! + viewBox[3]!);
    }
    const tip = vertices.reduce((a, b) => (a.x < b.x ? a : b));
    const position = harness.positions.get(harness.created[0]!)!;
    const tipX = position[0] + tip.x - 74 / 2;
    expect(tipX - target.getBoundsForBubble!().right).toBeCloseTo(14, 3);
    expect(say).toContain(">1.23</text>");
    expect(say).not.toContain("<circle");
    expect(say).toContain('data-tail-base-on-border="true"');
    expect(say.match(/paint-order="stroke fill"/gu)).toHaveLength(1);
    expect(harness.positions.get(harness.created[0]!)).toEqual([117, -34]);
    expect(harness.visibility.get(harness.created[1]!)).toBe(false);

    await extension.think({ MESSAGE: "Hi" }, { target });
    const think = harness.createdSvgSkins.at(-1)!;
    expect(think).toContain('data-bubble-kind="think"');
    expect(think).toContain("<circle");
    expect(think).toContain("scale(-1 1)");
    expect(think.match(/paint-order="stroke fill"/gu)).toHaveLength(3);

    await extension.say({ MESSAGE: "" }, { target });
    expect(harness.destroyed).toHaveLength(4);
    expect(harness.visibility.get(harness.created.at(-2)!)).toBe(false);
  });

  it("lets the selected Bubble style determine the complete basic shape", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();

    await extension.showWithBubbleStyle(
      { MESSAGE: "Hello", STYLE: "say" },
      { target },
    );
    expect(harness.createdSvgSkins.at(-1)).toContain('data-bubble-kind="say"');
    expect(harness.createdSvgSkins.at(-1)).not.toContain("<circle");

    await extension.showWithBubbleStyle(
      { MESSAGE: "Hmm", STYLE: "think" },
      { target },
    );
    expect(harness.createdSvgSkins.at(-1)).toContain(
      'data-bubble-kind="think"',
    );
    expect(harness.createdSvgSkins.at(-1)).toContain("<circle");
  });

  it("points the Scratch-compatible tail right when the bubble moves left", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target: TurboWarpBubbleTarget = {
      ...actor(),
      x: 200,
      y: 0,
      getBoundsForBubble: () => ({
        bottom: -20,
        left: 180,
        right: 220,
        top: 20,
      }),
    };
    extension.defineBubbleStyle({ STYLE: "basic", TEXT_STYLE: "default" });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "Hi", STYLE: "basic" },
      { target },
    );

    const say = harness.createdSvgSkins.at(-1)!;
    expect(say).toContain('data-bubble-kind="say"');
    expect(say).not.toContain("scale(-1 1)");
    expect(harness.positions.get(harness.created[0]!)).toEqual([113, 6]);
  });

  it("renders the selected SVG body behind actor-relative content", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "body", TEXT_STYLE: "default" });
    extension.setBubbleVisualStyle({
      STYLE: "body",
      VISUAL_STYLE: "YELLING",
    });
    extension.setBubbleTailLength({ STYLE: "body", LENGTH: 28 });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "Editor body", STYLE: "body" },
      { target },
    );

    expect(harness.created).toHaveLength(2);
    const [bodyDrawable, textDrawable] = harness.created;
    expect(bodyDrawable).toBeDefined();
    expect(textDrawable).toBeDefined();
    expect(harness.createdSvgSkins).toHaveLength(1);
    expect(harness.createdSvgSkins[0]).toContain('data-bubble-style="YELLING"');
    expect(harness.createdSvgSkins[0]).toContain(
      'data-boolean-operation="union"',
    );
    expect(harness.visibility.get(bodyDrawable!)).toBe(true);
    expect(harness.renderer.setDrawableOrder).toHaveBeenNthCalledWith(
      1,
      bodyDrawable,
      Infinity,
      "sprite",
    );
    expect(harness.renderer.setDrawableOrder).toHaveBeenNthCalledWith(
      2,
      textDrawable,
      Infinity,
      "sprite",
    );

    await extension.closeBubble({}, { target });
    expect(harness.destroyedSkins).toEqual([200]);
  });

  it("keeps short cloud bodies smooth in the scratch-render rollback backend", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "thought", TEXT_STYLE: "default" });
    extension.setBubbleVisualStyle({
      STYLE: "thought",
      VISUAL_STYLE: "THINKING",
    });

    await extension.showWithBubbleStyle(
      { MESSAGE: "Hi", STYLE: "thought" },
      { target },
    );

    expect(harness.createdSvgSkins).toHaveLength(1);
    const svg = harness.createdSvgSkins[0]!;
    const bodyWidth = Number(
      svg.match(/data-bubble-body-width="([0-9.]+)"/u)?.[1],
    );
    const bodyHeight = Number(
      svg.match(/data-bubble-body-height="([0-9.]+)"/u)?.[1],
    );
    expect(bodyWidth).toBeGreaterThanOrEqual(176);
    expect(bodyHeight).toBeGreaterThanOrEqual(96);
    expect(svg).toContain('data-bubble-style="THINKING"');
  });

  it("places background-relative bubbles independently of actor visibility", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const hiddenActor = { ...actor(), visible: false };
    extension.defineBubbleStyle({
      STYLE: "header",
      TEXT_STYLE: "default",
    });
    extension.setBubblePlacement({
      STYLE: "header",
      PLACEMENT: "HEADER_LIKE",
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "header", STYLE: "header" },
      { target: hiddenActor },
    );
    const drawableId = harness.created.at(-1)!;
    expect(harness.positions.get(drawableId)).toEqual([0, 128]);
    expect(harness.visibility.get(drawableId)).toBe(true);
    expect(hiddenActor.onTargetVisualChange).toBeNull();
    expect(harness.createdSvgSkins.at(-1)).not.toContain(
      'data-boolean-operation="union"',
    );
  });

  it("keeps text visible without creating a visible body for NO_BUBBLE", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "plain", TEXT_STYLE: "default" });
    extension.setBubbleVisualStyle({
      STYLE: "plain",
      VISUAL_STYLE: "NO_BUBBLE",
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "文字だけ", STYLE: "plain" },
      { target },
    );

    const [bodyDrawable, textDrawable] = harness.created;
    expect(harness.visibility.get(bodyDrawable!)).toBe(false);
    expect(harness.visibility.get(textDrawable!)).toBe(true);
  });

  it("allows background placement from Stage and rejects actor placement there", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const stage: TurboWarpBubbleTarget = {
      id: "stage-id",
      isStage: true,
      visible: true,
    };
    extension.defineBubbleStyle({ STYLE: "stage", TEXT_STYLE: "default" });

    await expect(
      extension.sayWithBubbleStyle(
        { MESSAGE: "bad", STYLE: "stage" },
        { target: stage },
      ),
    ).rejects.toThrow(
      "actor-relative bubble placement requires a sprite or clone",
    );

    extension.setBubblePlacement({
      STYLE: "stage",
      PLACEMENT: "FOOTER_LIKE",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "footer", STYLE: "stage" },
      { target: stage },
    );
    expect(harness.positions.get(harness.created.at(-1)!)).toEqual([0, -128]);
    await extension.setBubbleAnimationMode({ MODE: "idle" }, { target: stage });
    await extension.closeBubble({}, { target: stage });
  });

  it("renders layered speech and changes from talk to continue animation", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    extension.setPortraitBase({ STYLE: "dialogue", ASSET: "Face" });
    extension.setBlinkFrames({
      STYLE: "dialogue",
      ASSETS: "EyesOpen,EyesClosed",
      SECONDS: 0.4,
    });
    extension.setLipSyncFrames({
      STYLE: "dialogue",
      ASSETS: "MouthClosed,MouthOpen",
      SECONDS: 0.1,
    });
    extension.setContinueFrames({
      STYLE: "dialogue",
      ASSETS: "Next1,Next2",
      SECONDS: 0.2,
    });

    await extension.sayWithBubbleStyle(
      { MESSAGE: "こんにちは", STYLE: "dialogue" },
      { target },
    );

    expect(harness.created).toHaveLength(8);
    expect(harness.setText).toHaveBeenCalledWith(
      { STYLE: "dialogue-text", TEXT: "こんにちは" },
      { target: expect.objectContaining({ drawableID: expect.any(Number) }) },
    );
    expect(scheduler.size).toBe(2);
    expect([...harness.positions.values()]).not.toHaveLength(0);

    await extension.setBubbleAnimationMode(
      { MODE: "awaiting-continue" },
      { target },
    );
    expect(scheduler.size).toBe(2);

    await extension.closeBubble({}, { target });
    expect(scheduler.size).toBe(0);
    expect(harness.destroyed).toHaveLength(8);
    expect(harness.destroyedSkins).toHaveLength(1);
    expect(harness.releaseTextActor).toHaveBeenCalledOnce();
  });

  it("waits in awaiting-continue mode until the expression becomes true", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    extension.setContinueFrames({
      STYLE: "dialogue",
      ASSETS: "Next1,Next2",
      SECONDS: 0.2,
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "continue?", STYLE: "dialogue" },
      { target },
    );

    const waiting = extension.waitForBubbleContinue(
      { CONDITION: 'input == "pressed"', TIMEOUT: 0 },
      { target },
    );
    await vi.waitFor(() =>
      expect(harness.runtimeExpression.runtimeCondition).toHaveBeenCalled(),
    );
    harness.emit("BEFORE_EXECUTE");
    expect(harness.runtimeExpression.runtimeCondition).toHaveBeenCalledWith({
      EXPRESSION: 'input == "pressed"',
    });

    harness.conditionState.value = true;
    harness.emit("BEFORE_EXECUTE");
    await waiting;
    await extension.closeBubble({}, { target });
    expect(scheduler.size).toBe(0);
  });

  it("reveals units and exposes display animations through extension blocks", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "reveal", TEXT_STYLE: "default" });
    extension.setBubbleReveal({
      STYLE: "reveal",
      UNIT: "CHARACTER",
      SECONDS: 0,
      LAYOUT: "RESERVED",
    });
    extension.setBubbleWordDelimiters({
      STYLE: "reveal",
      DELIMITERS: "/",
      SHOW: "false",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "私の/名前", STYLE: "reveal" },
      { target },
    );
    expect(harness.setText).toHaveBeenLastCalledWith(
      { STYLE: "default", TEXT: "私" },
      { target: expect.objectContaining({ drawableID: expect.any(Number) }) },
    );
    harness.conditionState.value = true;
    await extension.finishBubbleReveal(
      { UNIT: "CHARACTER", CONDITION: "true", TIMEOUT: 0 },
      { target },
    );
    await extension.closeBubble({}, { target });
  });

  it("continues after the Bubble wait timeout", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "continue?", STYLE: "dialogue" },
      { target },
    );

    const waiting = extension.waitForBubbleContinue(
      { CONDITION: "false", TIMEOUT: 2 },
      { target },
    );
    await vi.waitFor(() => expect(scheduler.size).toBeGreaterThan(0));
    scheduler.runNewest();
    await waiting;
    await extension.closeBubble({}, { target });
    expect(scheduler.size).toBe(0);
  });

  it("validates explicit close policy triggers", () => {
    const extension = createScratchRenderExtension(createRuntime().runtime);

    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "condition-policy",
        TRIGGER: "condition",
        CONDITION: "ready",
        TIMEOUT: 0,
      }),
    ).not.toThrow();
    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "timeout-policy",
        TRIGGER: "timeout",
        CONDITION: "",
        TIMEOUT: 3,
      }),
    ).not.toThrow();
    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "first-policy",
        TRIGGER: "condition-or-timeout",
        CONDITION: "ready",
        TIMEOUT: 3,
      }),
    ).not.toThrow();
    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "missing-condition",
        TRIGGER: "condition",
        CONDITION: "",
        TIMEOUT: 0,
      }),
    ).toThrow("condition is empty");
    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "disabled-timeout",
        TRIGGER: "timeout",
        CONDITION: "",
        TIMEOUT: 0,
      }),
    ).toThrow("timeout must be greater than zero");
    expect(() =>
      extension.defineBubbleClosePolicy({
        POLICY: "unknown-trigger",
        TRIGGER: "manual",
        CONDITION: "",
        TIMEOUT: 0,
      }),
    ).toThrow("trigger must be condition, timeout, or condition-or-timeout");
  });

  it("uses a timeout-only close policy without input extensions", async () => {
    const harness = createRuntime({
      asyncInput: false,
      runtimeExpression: false,
    });
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    await extension.say({ MESSAGE: "three seconds" }, { target });
    await expect(
      extension.waitAndCloseBubbleWithPolicy({ POLICY: "missing" }, { target }),
    ).rejects.toThrow("bubble close policy is not defined: missing");
    extension.defineBubbleClosePolicy({
      POLICY: "three-seconds",
      TRIGGER: "timeout",
      CONDITION: "",
      TIMEOUT: 3,
    });

    const closing = extension.waitAndCloseBubbleWithPolicy(
      { POLICY: "three-seconds" },
      { target },
    );
    await vi.waitFor(() => expect(scheduler.size).toBe(1));
    scheduler.runNewest();
    await closing;

    expect(scheduler.size).toBe(0);
    expect(harness.destroyed.length).toBeGreaterThan(0);
  });

  it("snapshots a condition close policy before waiting", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    await extension.say({ MESSAGE: "continue?" }, { target });
    extension.defineBubbleClosePolicy({
      POLICY: "advance",
      TRIGGER: "condition-or-timeout",
      CONDITION: 'input == "pressed"',
      TIMEOUT: 30,
    });

    const closing = extension.waitAndCloseBubbleWithPolicy(
      { POLICY: "advance" },
      { target },
    );
    await vi.waitFor(() =>
      expect(harness.runtimeExpression.runtimeCondition).toHaveBeenCalledWith({
        EXPRESSION: 'input == "pressed"',
      }),
    );
    expect(scheduler.size).toBe(1);
    extension.defineBubbleClosePolicy({
      POLICY: "advance",
      TRIGGER: "timeout",
      CONDITION: "",
      TIMEOUT: 30,
    });
    harness.conditionState.value = true;
    harness.emit("BEFORE_EXECUTE");
    await closing;

    expect(scheduler.size).toBe(0);
    expect(harness.destroyed.length).toBeGreaterThan(0);
  });

  it("cancels a close policy wait when the Bubble is replaced", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    await extension.say({ MESSAGE: "first" }, { target });
    extension.defineBubbleClosePolicy({
      POLICY: "advance",
      TRIGGER: "condition",
      CONDITION: "false",
      TIMEOUT: 0,
    });
    const closing = extension.waitAndCloseBubbleWithPolicy(
      { POLICY: "advance" },
      { target },
    );
    await vi.waitFor(() =>
      expect(harness.runtimeExpression.runtimeCondition).toHaveBeenCalled(),
    );
    const rejection = expect(closing).rejects.toMatchObject({
      name: "AbortError",
    });

    await extension.say({ MESSAGE: "replacement" }, { target });
    await rejection;
    await extension.closeBubble({}, { target });
    expect(scheduler.size).toBe(0);
  });

  it("cancels a pending Bubble wait when the Bubble closes", async () => {
    const harness = createRuntime();
    const scheduler = new TestScheduler();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler,
    });
    const target = actor();
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "continue?", STYLE: "dialogue" },
      { target },
    );

    const waiting = extension.waitForBubbleContinue(
      { CONDITION: "false", TIMEOUT: 10 },
      { target },
    );
    await vi.waitFor(() => expect(scheduler.size).toBeGreaterThan(0));
    const rejection = expect(waiting).rejects.toMatchObject({
      name: "AbortError",
    });
    await extension.closeBubble({}, { target });

    await rejection;
    expect(scheduler.size).toBe(0);
  });

  it.each([
    ["STOP_FOR_TARGET", true],
    ["PROJECT_STOP_ALL", false],
    ["RUNTIME_DISPOSED", false],
  ] as const)(
    "cancels a pending Bubble wait on %s",
    async (event, passesTarget) => {
      const harness = createRuntime();
      const scheduler = new TestScheduler();
      const extension = createScratchRenderExtension(harness.runtime, {
        scheduler,
      });
      const target = actor();
      extension.defineBubbleStyle({
        STYLE: "dialogue",
        TEXT_STYLE: "dialogue-text",
      });
      await extension.sayWithBubbleStyle(
        { MESSAGE: "continue?", STYLE: "dialogue" },
        { target },
      );

      const waiting = extension.waitForBubbleContinue(
        { CONDITION: "false", TIMEOUT: 10 },
        { target },
      );
      await vi.waitFor(() => expect(scheduler.size).toBeGreaterThan(0));
      const rejection = expect(waiting).rejects.toMatchObject({
        name: "AbortError",
      });
      harness.emit(event, ...(passesTarget ? [target] : []));

      await rejection;
      await vi.waitFor(() => expect(scheduler.size).toBe(0));
    },
  );

  it("keeps working for the next project after RUNTIME_DISPOSED and PROJECT_LOADED", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const target = actor();
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "first project", STYLE: "dialogue" },
      { target },
    );
    const firstProjectDrawables = [...harness.created];
    expect(firstProjectDrawables.length).toBeGreaterThan(0);

    // vm.loadProject disposes the runtime but keeps the extension loaded.
    harness.emit("RUNTIME_DISPOSED");
    harness.emit("PROJECT_LOADED");

    await vi.waitFor(() =>
      expect(harness.destroyed).toEqual(
        expect.arrayContaining(firstProjectDrawables),
      ),
    );
    // Styles defined by the previous project do not leak into the next one.
    await expect(
      extension.sayWithBubbleStyle(
        { MESSAGE: "stale", STYLE: "dialogue" },
        { target },
      ),
    ).rejects.toThrow("bubble style is not defined");

    await extension.say({ MESSAGE: "second project" }, { target });
    expect(harness.createdSvgSkins.at(-1)).toContain("second project");
    extension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await extension.sayWithBubbleStyle(
      { MESSAGE: "styled again", STYLE: "dialogue" },
      { target },
    );

    // The runtime listeners are still active for the next project.
    const shown = harness.created.length;
    harness.emit("PROJECT_STOP_ALL");
    await vi.waitFor(() =>
      expect(harness.destroyed).toEqual(
        expect.arrayContaining(harness.created.slice(0, shown)),
      ),
    );

    // Only genuine extension disposal tears the extension down.
    await extension.dispose();
    expect(() =>
      extension.defineBubbleStyle({
        STYLE: "dialogue",
        TEXT_STYLE: "dialogue-text",
      }),
    ).toThrow("disposed");
  });

  it("requires Async Input and Runtime Expression for Bubble waits", async () => {
    const target = actor();
    const noInput = createRuntime({ asyncInput: false });
    const inputExtension = createScratchRenderExtension(noInput.runtime);
    inputExtension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await inputExtension.sayWithBubbleStyle(
      { MESSAGE: "continue?", STYLE: "dialogue" },
      { target },
    );
    await expect(
      inputExtension.waitForBubbleContinue(
        { CONDITION: "true", TIMEOUT: 0 },
        { target },
      ),
    ).rejects.toThrow("requires Async Input");

    const noExpression = createRuntime({ runtimeExpression: false });
    const expressionExtension = createScratchRenderExtension(
      noExpression.runtime,
    );
    expressionExtension.defineBubbleStyle({
      STYLE: "dialogue",
      TEXT_STYLE: "dialogue-text",
    });
    await expressionExtension.sayWithBubbleStyle(
      { MESSAGE: "continue?", STYLE: "dialogue" },
      { target },
    );
    await expect(
      expressionExtension.waitForBubbleContinue(
        { CONDITION: "true", TIMEOUT: 0 },
        { target },
      ),
    ).rejects.toThrow("requires Runtime Expression");
  });

  it("releases a target-owned bubble when TurboWarp stops the target", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime, {
      scheduler: new TestScheduler(),
    });
    const target = actor();
    extension.defineBubbleStyle({ STYLE: "plain", TEXT_STYLE: "default" });
    await extension.thinkWithBubbleStyle(
      { MESSAGE: "hmm", STYLE: "plain" },
      { target },
    );

    harness.emit("STOP_FOR_TARGET", target);
    await vi.waitFor(() => expect(harness.destroyed).toHaveLength(2));
  });

  it("reports missing media dependencies and bundles the rollback text provider", async () => {
    const noAssets = createRuntime({ assetManager: false });
    const first = createScratchRenderExtension(noAssets.runtime);
    first.defineBubbleStyle({ STYLE: "plain", TEXT_STYLE: "default" });
    await expect(
      first.sayWithBubbleStyle(
        { MESSAGE: "hello", STYLE: "plain" },
        { target: actor() },
      ),
    ).resolves.toBeUndefined();
    first.setPortraitBase({ STYLE: "plain", ASSET: "Face" });
    await expect(
      first.sayWithBubbleStyle(
        { MESSAGE: "hello", STYLE: "plain" },
        { target: actor() },
      ),
    ).rejects.toThrow("imageResolver capability");

    const noText = createRuntime({ svgTextExtension: false });
    const second = createScratchRenderExtension(noText.runtime);
    second.defineBubbleStyle({ STYLE: "plain", TEXT_STYLE: "default" });
    await expect(
      second.sayWithBubbleStyle(
        { MESSAGE: "hello", STYLE: "plain" },
        { target: actor() },
      ),
    ).resolves.toBeUndefined();
    expect(noText.createdSvgSkins).not.toHaveLength(0);
  });
});

it("configures indicator crossfade and blink through blocks on Scratch Render", async () => {
  vi.useFakeTimers();
  const h = createRuntime();
  const extension = createScratchRenderExtension(h.runtime);
  const target = actor();
  try {
    extension.defineBubbleStyle({ STYLE: "dialog", TEXT_STYLE: "default" });
    extension.setContinueFrames({
      STYLE: "dialog",
      ASSETS: "Next1,Next2",
      SECONDS: 1,
    });
    extension.setContinueAnimation({
      STYLE: "dialog",
      MODE: "crossfade",
      SECONDS: 2,
    });
    await extension.sayWithBubbleStyle(
      { STYLE: "dialog", MESSAGE: "本文" },
      { target },
    );
    await extension.setBubbleAnimationMode(
      { MODE: "awaiting-continue" },
      { target },
    );
    const first = [...h.drawableSkins].find(([, skin]) => skin === 15)![0];
    const next = [...h.drawableSkins].find(([, skin]) => skin === 16)![0];
    const ghost = (id: number) =>
      h.ghostHistory.filter(([key]) => key === id).at(-1)![1];
    await vi.advanceTimersByTimeAsync(500);
    expect(ghost(first)).toBeCloseTo(49.6);
    expect(ghost(next)).toBeCloseTo(50.4);
    await vi.advanceTimersByTimeAsync(500);
    expect(ghost(first)).toBe(100);
    expect(ghost(next)).toBe(0);
    await extension.closeBubble({}, { target });
    expect(vi.getTimerCount()).toBe(0);
    extension.setContinueAnimation({
      STYLE: "dialog",
      MODE: "blink",
      SECONDS: 4,
    });
    await extension.sayWithBubbleStyle(
      { STYLE: "dialog", MESSAGE: "本文" },
      { target },
    );
    await extension.setBubbleAnimationMode(
      { MODE: "awaiting-continue" },
      { target },
    );
    const indicator = [...h.drawableSkins]
      .filter(([id, skin]) => skin === 15 && !h.destroyed.includes(id))
      .at(-1)![0];
    await vi.advanceTimersByTimeAsync(1999);
    expect(h.drawableSkins.get(indicator)).toBe(15);
    await vi.advanceTimersByTimeAsync(1);
    expect(h.drawableSkins.get(indicator)).toBe(16);
    await extension.closeBubble({}, { target });
  } finally {
    await extension.closeBubble({}, { target });
    vi.useRealTimers();
  }
});

describe("stage speech snapshots", () => {
  const key = Symbol.for("@kubohiroya/turbowarp-bubble/speech/v1");
  it("renders a detached named style, wraps and escapes text, and resets with the project", async () => {
    const harness = createRuntime();
    const extension = createScratchRenderExtension(harness.runtime);
    const port = Reflect.get(harness.runtime, key);
    expect(
      Object.getOwnPropertyDescriptor(harness.runtime, key)?.enumerable,
    ).toBe(false);
    expect(port.get("missing")).toBeUndefined();
    extension.defineBubbleStyle({ STYLE: "hint", TEXT_STYLE: "default" });
    extension.setBubbleVisualStyle({ STYLE: "hint", VISUAL_STYLE: "WAVY" });
    const render = port.get("hint");
    extension.setBubbleVisualStyle({ STYLE: "hint", VISUAL_STYLE: "NORMAL" });
    const text = "鍵を拾おう。<script>";
    const measure = (s: string) => [...s].length * 12;
    const frame = render(text, 140, measure);
    expect(frame.svg).toContain('data-bubble-style="WAVY"');
    expect(frame.svg).not.toContain("<script>");
    expect(frame.svg).toContain("&lt;");
    expect(frame.svg.match(/<text /g).length).toBeGreaterThan(1);
    expect(frame.svg).toContain(
      `width="${frame.width}" height="${frame.height}"`,
    );
    expect(port.get("hint")("A", 140, measure).svg).toContain(
      'data-bubble-style="NORMAL"',
    );
    expect(harness.created).toHaveLength(0);
    harness.emit("RUNTIME_DISPOSED");
    expect(port.get("hint")).toBeUndefined();
    expect(port.get("think")("A", 240, measure).svg).toContain(
      'data-bubble-style="THINKING"',
    );
    await extension.dispose();
    expect(Reflect.has(harness.runtime, key)).toBe(false);
  });
  it("keeps the current instance installed when a replaced extension exits", async () => {
    const harness = createRuntime();
    const first = createScratchRenderExtension(harness.runtime);
    const second = createScratchRenderExtension(harness.runtime);
    const current = Reflect.get(harness.runtime, key);
    await first.dispose();
    expect(Reflect.get(harness.runtime, key)).toBe(current);
    await second.dispose();
  });
});
