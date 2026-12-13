import { describe, expect, it } from "vitest";
import {
  bubbleBodyCenterOffset,
  bubbleBodyMinimumSize,
  bubbleBodySizeForContent,
  bubbleVisualStyles,
  renderBubbleSvg,
} from "../src/bubble-svg.js";

describe("renderBubbleSvg", () => {
  it("aims from the border chord midpoint to the speaker center after offset and scale", () => {
    for (const offset of [
      [0, 0, 100],
      [30, -15, 140],
      [-25, 10, 70],
    ] as const) {
      for (let direction = 0; direction < 360; direction += 22.5) {
        const bodyOffset = bubbleBodyCenterOffset({
          style: "NORMAL",
          width: 220,
          height: 112,
          tailDirection: 225,
          offset,
        });
        const radians = (direction * Math.PI) / 180;
        const ray = { x: Math.sin(radians), y: -Math.cos(radians) };
        const target = {
          x: 110 + bodyOffset.x + ray.x * 1000,
          y: 56 + bodyOffset.y + ray.y * 1000,
        };
        const svg = renderBubbleSvg({
          style: "NORMAL",
          lines: [],
          width: 220,
          height: 112,
          tailDirection: 225,
          tailTarget: target,
          offset,
        });
        const points = [...svg.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/gu)].map(
          ([, x, y]) => ({ x: Number(x), y: Number(y) }),
        );
        const scale = offset[2] / 100;
        const tips = points.filter(
          (p) =>
            Math.abs(p.x - (110 + bodyOffset.x)) > 86 * scale + 0.001 ||
            Math.abs(p.y - (56 + bodyOffset.y)) > 32 * scale + 0.001,
        );
        expect(tips).toHaveLength(1);
        const tip = tips[0]!;
        const index = points.indexOf(tip);
        const left = points[(index + points.length - 1) % points.length]!;
        const right = points[(index + 1) % points.length]!;
        const base = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
        const dx = tip.x - base.x;
        const dy = tip.y - base.y;
        const tx = target.x - base.x;
        const ty = target.y - base.y;
        // Measure perpendicular distance, not merely a matching left/right sign.
        expect(
          Math.abs(dx * ty - dy * tx) / Math.hypot(tx, ty),
          JSON.stringify({ direction, offset, base, tip, target }),
        ).toBeLessThan(0.001);
        expect(dx * tx + dy * ty).toBeGreaterThan(0);
      }
    }
  });

  it("omits an outward tail when the body covers the sprite center", () => {
    const svg = renderBubbleSvg({
      style: "NORMAL",
      lines: [],
      tailTarget: { x: 110, y: 56 },
    });
    expect(svg).not.toContain('data-boolean-operation="union"');
    expect(() =>
      renderBubbleSvg({
        style: "NORMAL",
        lines: [],
        tailTarget: { x: NaN, y: 0 },
      }),
    ).toThrow("tailTarget coordinates must be finite");
    // Targeted rendering does not depend on the legacy placement-derived tip.
    expect(() =>
      renderBubbleSvg({
        style: "NORMAL",
        lines: [],
        tailDirection: 0,
        offset: [0, 50, 100],
        tailTarget: { x: 500, y: 0 },
      }),
    ).not.toThrow();
  });

  it.each(bubbleVisualStyles)("renders the canonical %s SVG", (style) => {
    const svg = renderBubbleSvg({
      style,
      lines: ["表示例"],
      tailDirection: 225,
    });

    expect(svg).toContain('data-bubble-renderer="canonical"');
    expect(svg).toContain(`data-bubble-style="${style}"`);
    expect(svg).toContain("表示例");
  });

  it("uses Scratch direction semantics for the tail", () => {
    const up = renderBubbleSvg({
      style: "NORMAL",
      lines: ["上"],
      tailDirection: 0,
    });
    const right = renderBubbleSvg({
      style: "NORMAL",
      lines: ["右"],
      tailDirection: 90,
    });

    expect(up).not.toEqual(right);
    expect(up).toContain("L 101.0000 24.0000 L 110.0000 6.0000 Z");
    expect(right).toContain("L 214.0000 56.0000");
  });

  it("unions the body and border-anchored tail at all 16 directions", () => {
    for (let direction = 0; direction < 360; direction += 22.5) {
      const svg = renderBubbleSvg({
        style: "NORMAL",
        lines: ["連続した輪郭"],
        tailDirection: direction,
      });

      expect(svg).toContain('data-boolean-operation="union"');
      expect(svg).toContain('data-tail-base-on-border="true"');
      expect(svg).not.toContain("<polygon");
      expect(svg.match(/<path\b/gu)).toHaveLength(1);
    }
  });

  it("keeps thought trails separate from polygon union", () => {
    for (const style of ["THINKING", "DREAMING"] as const) {
      const svg = renderBubbleSvg({
        style,
        lines: ["思考"],
        tailDirection: 225,
      });

      expect(svg).not.toContain('data-boolean-operation="union"');
      expect(svg).toContain("<circle");
    }
  });

  it("keeps short cloud bodies above the non-intersecting minimum", () => {
    expect(bubbleBodyMinimumSize("NORMAL", "THINKING")).toEqual({
      height: 96,
      width: 176,
    });
    const svg = renderBubbleSvg({
      style: "THINKING",
      lines: ["Hi"],
      width: 125,
      height: 88,
      tailDirection: 225,
    });

    expect(svg).toContain('width="176" height="96"');
    expect(svg).toContain('data-bubble-body-width="176"');
    expect(svg).toContain('data-bubble-body-height="96"');
  });

  it("moves and scales the ANNOUNCEMENT inner frame with the body", () => {
    const width = 220;
    const height = 112;
    const svg = renderBubbleSvg({
      style: "ANNOUNCEMENT",
      lines: ["告知"],
      width,
      height,
      tailDirection: 90,
      offset: [10, -10, 120],
    });
    const frame = svg.match(
      /<path d="([^"]+)"[^>]*data-bubble-inner-frame="true"/u,
    );
    expect(frame).not.toBeNull();
    const points = [...frame![1]!.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/gu)].map(
      ([, x, y]) => ({ x: Number(x), y: Number(y) }),
    );
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const text = svg.match(/<text x="([-\d.]+)" y="[-\d.]+"/u)!;

    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(
      (width - 60) * 1.2,
      1,
    );
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(
      (height - 60) * 1.2,
      1,
    );
    // The frame stays centered on the body, which is also the text center.
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(
      Number(text[1]),
      1,
    );
  });

  it("applies tail length, body offset, scale, and scaled text", () => {
    const baseline = renderBubbleSvg({
      style: "NORMAL",
      lines: ["拡大"],
      tailDirection: 90,
    });
    const transformed = renderBubbleSvg({
      style: "NORMAL",
      lines: ["拡大"],
      tailDirection: 90,
      tailLength: 30,
      offset: [10, -10, 120],
      fontSize: 15,
    });

    expect(transformed).not.toEqual(baseline);
    expect(transformed).toContain('font-size="18"');
    expect(transformed).toContain('data-boolean-operation="union"');
  });

  it("renders a continuous body-shape transition without duplicating text", () => {
    const svg = renderBubbleSvg({
      style: "NORMAL",
      lines: ["shape"],
      tailDirection: 90,
      shapeTransition: {
        from: "NORMAL",
        to: "WAVY",
        progress: 0.5,
      },
    });

    expect(svg).toContain('data-bubble-shape-transition-from="NORMAL"');
    expect(svg).toContain('data-bubble-shape-transition-to="WAVY"');
    expect(svg).toContain('data-bubble-shape-transition-progress="0.5000"');
    expect(svg.match(/>shape</gu)).toHaveLength(1);
  });

  it("reports the body-center shift used to align runtime content", () => {
    const shift = bubbleBodyCenterOffset({
      style: "NORMAL",
      width: 220,
      height: 112,
      tailDirection: 270,
      tailLength: 18,
      offset: [10, -10, 120],
    });

    expect(shift.x).toBeCloseTo(27.2);
    expect(shift.y).toBeCloseTo(10);
  });

  it("escapes text and rejects invalid dimensions", () => {
    expect(
      renderBubbleSvg({ style: "NO_BUBBLE", lines: ["<次へ>"] }),
    ).toContain("&lt;次へ&gt;");
    expect(() =>
      renderBubbleSvg({ style: "NORMAL", lines: [], width: 0 }),
    ).toThrow("dimensions must be positive");
  });
});

interface Vertex {
  readonly x: number;
  readonly y: number;
}

/**
 * Reads the outline vertices of a tail-less body. For the cloud, the arc end
 * points are the valleys between outward-bulging puffs, so the polygon through
 * them is the cloud's inner envelope. ANNOUNCEMENT also draws an inner frame.
 */
function outlinePolygons(svg: string): Vertex[][] {
  const polygons: Vertex[][] = [];
  for (const [, d] of svg.matchAll(/<path d="([^"]+)"/gu)) {
    const vertices: Vertex[] = [];
    for (const command of d!.matchAll(/([MLA])([^MLAZ]+)/gu)) {
      const numbers = command[2]!.trim().split(/\s+/u).map(Number);
      vertices.push({ x: numbers.at(-2)!, y: numbers.at(-1)! });
    }
    polygons.push(vertices);
  }
  return polygons;
}

function inside(point: Vertex, polygon: readonly Vertex[]): boolean {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      result = !result;
    }
  }
  return result;
}

describe("bubbleBodySizeForContent", () => {
  const contentSizes = [
    [24, 20],
    [100, 20],
    [180, 48],
    [320, 61],
    [200, 120],
  ] as const;

  it.each(bubbleVisualStyles.filter((style) => style !== "NO_BUBBLE"))(
    "keeps content clear of the %s outline",
    (style) => {
      for (const [contentWidth, contentHeight] of contentSizes) {
        const { width, height } = bubbleBodySizeForContent({
          contentWidth,
          contentHeight,
          styles: [style],
        });
        const svg = renderBubbleSvg({
          style,
          lines: [],
          width,
          height,
          tailDirection: null,
        });
        // Half the 3px stroke must stay outside the content box.
        const halfWidth = contentWidth / 2 + 1.5;
        const halfHeight = contentHeight / 2 + 1.5;
        const box = {
          left: width / 2 - halfWidth,
          right: width / 2 + halfWidth,
          top: height / 2 - halfHeight,
          bottom: height / 2 + halfHeight,
        };
        const samples: Vertex[] = [];
        for (let t = 0; t <= 1; t += 1 / 32) {
          const x = box.left + (box.right - box.left) * t;
          const y = box.top + (box.bottom - box.top) * t;
          samples.push(
            { x, y: box.top },
            { x, y: box.bottom },
            { x: box.left, y },
            { x: box.right, y },
          );
        }
        const polygons = outlinePolygons(svg);
        expect(polygons.length).toBeGreaterThan(0);
        for (const polygon of polygons) {
          for (const sample of samples) {
            expect(
              inside(sample, polygon),
              `${style} ${contentWidth}x${contentHeight}`,
            ).toBe(true);
          }
          for (const vertex of polygon) {
            const intrudes =
              vertex.x > box.left &&
              vertex.x < box.right &&
              vertex.y > box.top &&
              vertex.y < box.bottom;
            expect(intrudes, `${style} ${contentWidth}x${contentHeight}`).toBe(
              false,
            );
          }
        }
      }
    },
  );

  it.each(["THINKING", "DREAMING"] as const)(
    "keeps multiline %s padding compact without scaling its content",
    (style) => {
      for (const [contentWidth, contentHeight] of [
        [280, 64],
        [312, 72],
        [220, 80],
      ] as const) {
        const size = bubbleBodySizeForContent({
          contentWidth,
          contentHeight,
          styles: [style],
        });
        expect(size.width).toBeLessThanOrEqual(contentWidth + 110);
        expect(size.height).toBeLessThanOrEqual(contentHeight + 110);
      }
    },
  );

  it("fits every style of a shape transition", () => {
    const content = { contentWidth: 150, contentHeight: 20 };
    const normal = bubbleBodySizeForContent({ ...content, styles: ["NORMAL"] });
    const cloud = bubbleBodySizeForContent({
      ...content,
      styles: ["THINKING"],
    });
    const both = bubbleBodySizeForContent({
      ...content,
      styles: ["NORMAL", "THINKING"],
    });

    expect(both.width).toBeGreaterThanOrEqual(
      Math.max(normal.width, cloud.width) - 4,
    );
    expect(both.height).toBeGreaterThanOrEqual(
      Math.max(normal.height, cloud.height) - 4,
    );
  });

  it("keeps the cloud minimum for short thoughts", () => {
    expect(
      bubbleBodySizeForContent({
        contentWidth: 0,
        contentHeight: 0,
        styles: ["THINKING"],
      }),
    ).toEqual(bubbleBodyMinimumSize("THINKING"));
  });
});
