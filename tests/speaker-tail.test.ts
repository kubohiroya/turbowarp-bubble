import { describe, expect, it } from "vitest";
import { speakerTailGeometry, speakerTailTarget } from "../src/speaker-tail.js";
import { renderBubbleSvg } from "../src/bubble-svg.js";

const body = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 60 },
  { x: 0, y: 60 },
];

describe("speaker tail", () => {
  it("aims halfway between the sprite origin and top, including asymmetric artwork", () => {
    expect(
      speakerTailTarget(
        { x: 10, y: -20 },
        { left: -5, right: 60, top: 30, bottom: -50 },
        { x: 100, y: 200 },
        12,
      ),
    ).toEqual({
      x: 110,
      y: 195,
      bounds: { left: 95, right: 160, top: 170, bottom: 250 },
      clearance: 12,
    });
    expect(
      speakerTailTarget(
        {},
        { left: -5, right: 15, top: 30, bottom: -50 },
        { x: 0, y: 0 },
        12,
      ),
    ).toMatchObject({ x: 5, y: -10 });
  });

  it("keeps a visible tail when the renderer reports only the top strip of a tall sprite", () => {
    const target = speakerTailTarget(
      { x: 30, y: -75 },
      { left: 40, right: 70, top: 40, bottom: 33 },
      { x: 0, y: 140 },
      12,
    );
    expect(target).toMatchObject({ x: 40, y: 107 });
    const tail = speakerTailGeometry(body, target)!;
    expect(tail.borderPoint).toEqual({ x: 40, y: 60 });
    expect(tail.tip.y).toBeCloseTo(86);
  });

  it("starts at the closest border point, rather than the ray from the body center", () => {
    const target = {
      x: 160,
      y: 15,
      bounds: { left: 140, right: 180, top: 0, bottom: 60 },
      clearance: 12,
    };
    const tail = speakerTailGeometry(body, target)!;
    expect(tail.borderPoint).toEqual({ x: 100, y: 15 });
    expect(tail.tip.x).toBeCloseTo(126, 8);
    expect(tail.tip.y).toBe(15);
  });

  it("uses the closest corner and preserves a diagonal gap", () => {
    const target = {
      x: 160,
      y: 110,
      bounds: { left: 140, right: 180, top: 100, bottom: 140 },
      clearance: 12,
    };
    const tail = speakerTailGeometry(body, target)!;
    expect(tail.borderPoint).toEqual({ x: 100, y: 60 });
    expect(
      Math.hypot(Math.max(0, 140 - tail.tip.x), Math.max(0, 100 - tail.tip.y)),
    ).toBeCloseTo(14, 8);
    expect((tail.tip.x - 100) * 50 - (tail.tip.y - 60) * 60).toBeCloseTo(0, 8);
  });

  it("follows the closest edge for every direction and body scale", () => {
    for (const scale of [0.7, 1, 1.4]) {
      const polygon = body.map((p) => ({
        x: p.x * scale + 25,
        y: p.y * scale - 15,
      }));
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
        const x = 75 + Math.cos(angle) * 300,
          y = 15 + Math.sin(angle) * 300;
        const bounds = {
          left: x - 20,
          right: x + 20,
          top: y - 20,
          bottom: y + 20,
        };
        const target = { x, y: y - 10, bounds, clearance: 12 };
        const tail = speakerTailGeometry(polygon, target)!;
        expect(tail).toBeDefined();
        const gap = (p: { x: number; y: number }) =>
          Math.hypot(
            Math.max(bounds.left - p.x, 0, p.x - bounds.right),
            Math.max(bounds.top - p.y, 0, p.y - bounds.bottom),
          );
        expect(gap(tail.tip)).toBeCloseTo(14, 7);
        const dx = tail.tip.x - tail.borderPoint.x,
          dy = tail.tip.y - tail.borderPoint.y;
        expect(
          dx * (target.y - tail.borderPoint.y) -
            dy * (target.x - tail.borderPoint.x),
        ).toBeCloseTo(0, 6);
        for (let edge = 0; edge < 4; edge++) {
          const a = polygon[edge]!,
            b = polygon[(edge + 1) % 4]!;
          for (let step = 0; step <= 100; step++) {
            const point = {
              x: a.x + ((b.x - a.x) * step) / 100,
              y: a.y + ((b.y - a.y) * step) / 100,
            };
            expect(gap(tail.borderPoint)).toBeLessThanOrEqual(
              gap(point) + 1e-8,
            );
          }
        }
      }
    }
  });

  it("omits the tail when the body overlaps the sprite or no gap fits", () => {
    for (const bounds of [
      { left: 90, right: 130, top: 20, bottom: 80 },
      { left: 10, right: 30, top: 10, bottom: 30 },
      { left: -20, right: 120, top: -20, bottom: 80 },
      { left: 110, right: 150, top: 0, bottom: 40 },
    ]) {
      expect(
        speakerTailGeometry(body, {
          x: (bounds.left + bounds.right) / 2,
          y: (bounds.top + bounds.bottom) / 2,
          bounds,
          clearance: 12,
        }),
      ).toBeUndefined();
    }
  });

  it("uses the new geometry for canonical SVG speech without a tail-length cap", () => {
    const svg = renderBubbleSvg({
      style: "NORMAL",
      lines: [],
      tailDirection: 90,
      tailTarget: {
        x: 400,
        y: 50,
        bounds: { left: 380, right: 420, top: 30, bottom: 110 },
        clearance: 12,
      },
    });
    const points = [...svg.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/gu)].map(
      ([, x, y]) => ({ x: Number(x), y: Number(y) }),
    );
    const tip = points.reduce((a, b) => (a.x > b.x ? a : b));
    expect(tip).toEqual({ x: 366, y: 50 });
  });
});
