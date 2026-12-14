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
export function speakerTailTarget(
  actor: Readonly<{ x?: number; y?: number }>,
  bounds: ActorBounds,
  svgOrigin: TailPoint,
  clearance: number,
): BubbleTailTarget {
  const x = Number.isFinite(actor.x)
    ? Number(actor.x)
    : (bounds.left + bounds.right) / 2;
  const y = Number.isFinite(actor.y)
    ? Number(actor.y)
    : (bounds.bottom + bounds.top) / 2;
  return {
    // Scratch can return only the top eight pixels of the costume. Keep the
    // ray endpoint inside that strip even when the sprite origin is far below.
    x: svgOrigin.x + Math.max(bounds.left, Math.min(bounds.right, x)),
    y:
      svgOrigin.y -
      Math.max(bounds.bottom, Math.min(bounds.top, (y + bounds.top) / 2)),
    bounds: {
      left: svgOrigin.x + bounds.left,
      right: svgOrigin.x + bounds.right,
      top: svgOrigin.y - bounds.top,
      bottom: svgOrigin.y - bounds.bottom,
    },
    clearance,
  };
}

const squaredDistance = (a: TailPoint, b: TailPoint): number =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function project(point: TailPoint, a: TailPoint, b: TailPoint): TailPoint {
  const length = squaredDistance(a, b);
  const ratio =
    length === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) /
              length,
          ),
        );
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
}

function insidePolygon(point: TailPoint, body: readonly TailPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = body.length - 1; i < body.length; j = i++) {
    const a = body[i]!,
      b = body[j]!;
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

/** Select the nearest border point, then stop the straight tail before the actor. */
export function speakerTailGeometry(
  body: readonly TailPoint[],
  target: BubbleTailTarget,
):
  | {
      readonly edgeIndex: number;
      readonly borderPoint: TailPoint;
      readonly tip: TailPoint;
    }
  | undefined {
  const bounds = target.bounds;
  if (!bounds) return undefined;
  if (
    ![
      target.x,
      target.y,
      bounds.left,
      bounds.right,
      bounds.top,
      bounds.bottom,
      target.clearance ?? 12,
    ].every(Number.isFinite) ||
    bounds.left > bounds.right ||
    bounds.top > bounds.bottom ||
    (target.clearance ?? 12) < 0
  ) {
    throw new TypeError(
      "Speaker tail target requires finite coordinates, ordered bounds and nonnegative clearance.",
    );
  }
  if (body.length < 3 || insidePolygon(target, body)) return undefined;
  const clampToActor = (p: TailPoint): TailPoint => ({
    x: Math.max(bounds.left, Math.min(bounds.right, p.x)),
    y: Math.max(bounds.top, Math.min(bounds.bottom, p.y)),
  });
  const corners = [
    { x: bounds.left, y: bounds.top },
    { x: bounds.right, y: bounds.top },
    { x: bounds.right, y: bounds.bottom },
    { x: bounds.left, y: bounds.bottom },
  ];
  let selected:
    | {
        edgeIndex: number;
        point: TailPoint;
        distance: number;
        aimDistance: number;
      }
    | undefined;
  for (let i = 0; i < body.length; i++) {
    const a = body[i]!,
      b = body[(i + 1) % body.length]!;
    // Endpoints, rectangle corners and the aim point cover separated segment/AABB minima.
    const candidates = [
      a,
      b,
      ...corners.map((p) => project(p, a, b)),
      project(target, a, b),
    ];
    // Include crossings so overlapping borders never produce an inward tail.
    for (const x of [bounds.left, bounds.right]) {
      const t = (x - a.x) / (b.x - a.x);
      if (t >= 0 && t <= 1) candidates.push({ x, y: a.y + t * (b.y - a.y) });
    }
    for (const y of [bounds.top, bounds.bottom]) {
      const t = (y - a.y) / (b.y - a.y);
      if (t >= 0 && t <= 1) candidates.push({ x: a.x + t * (b.x - a.x), y });
    }
    for (const point of candidates) {
      const distance = squaredDistance(point, clampToActor(point));
      if (distance < 1e-12) return undefined;
      const aimDistance = squaredDistance(point, target);
      if (
        !selected ||
        distance < selected.distance - 1e-9 ||
        (Math.abs(distance - selected.distance) < 1e-9 &&
          aimDistance < selected.aimDistance)
      ) {
        selected = { edgeIndex: i, point, distance, aimDistance };
      }
    }
  }
  if (!selected) return undefined;
  const start = selected.point;
  const length = Math.hypot(target.x - start.x, target.y - start.y);
  if (length < 1e-9) return undefined;
  const direction = {
    x: (target.x - start.x) / length,
    y: (target.y - start.y) / length,
  };
  // Intersect a rounded expansion of the AABB by binary search along the ray.
  // This maintains an actual Euclidean gap even for diagonal approaches.
  const clearance = (target.clearance ?? 12) + 2;
  if (Math.sqrt(selected.distance) <= clearance) return undefined;
  let outside = 0,
    inside = length;
  if (Math.sqrt(squaredDistance(target, clampToActor(target))) > clearance)
    return undefined;
  for (let iteration = 0; iteration < 48; iteration++) {
    const t = (outside + inside) / 2;
    const p = { x: start.x + direction.x * t, y: start.y + direction.y * t };
    if (Math.sqrt(squaredDistance(p, clampToActor(p))) > clearance) outside = t;
    else inside = t;
  }
  return {
    edgeIndex: selected.edgeIndex,
    borderPoint: start,
    tip: {
      x: start.x + direction.x * outside,
      y: start.y + direction.y * outside,
    },
  };
}
