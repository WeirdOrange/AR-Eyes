import type { WallType } from "./WallBuilder";
export type { WallType };

export interface Point {
    x: number;
    y: number;
}

export interface Corner {
    id: string;
    x: number; // metres
    y: number; // metres
}

export interface Wall {
    id: string;
    startCornerId: string;
    endCornerId: string;
    height?: number;
    type?: WallType;  // undefined = physical
    color?: string;   // "#rrggbb"; undefined = default wall colour
}

export type OpeningKind = "door" | "window";

export interface Opening {
    id: string;
    wallId: string;
    kind: OpeningKind;
    offset: number; // metres from the wall's START corner to the CENTRE of the opening
    width: number;
    height: number;
    sill: number;   // metres from the floor to the bottom of the opening
}

export interface Zone {
    id: string;
    label: string;
    x: number;      // metres, left edge (plan space)
    y: number;      // metres, top edge (plan space, y down)
    width: number;  // metres along x
    depth: number;  // metres along plan y
    height: number; // metres, built height
    color: string;
}

export interface FloorPlan {
    corners: Corner[];
    walls: Wall[];
    openings: Opening[];
    zones: Zone[];
}

export const EMPTY_PLAN: FloorPlan = { corners: [], walls: [], openings: [], zones: [] };

export const ZONE_MIN = 0.2;
export const ZONE_HEIGHT_LIMITS = { min: 0.05, max: 10 };
export const ZONE_DEFAULTS = { height: 0.8, color: "#a78bfa" };

export const PX_PER_METER = 50;       // drawing scale
export const WALL_THICKNESS = 0.2;    // metres
export const DEFAULT_WALL_HEIGHT = 2.7;
export const MIN_WALL_LENGTH = 0.1;
export const WALL_HEIGHT_LIMITS = { min: 0.5, max: 10 };

export const OPENING_MARGIN = 0.1;    // solid wall that must remain between an opening and a corner
export const OPENING_GAP = 0.05;      // ... and between two openings
export const OPENING_MIN = 0.3;       // smallest width / height
export const OPENING_DEFAULTS: Record<OpeningKind, { width: number; height: number; sill: number }> = {
    door: { width: 0.9, height: 2.1, sill: 0 },
    window: { width: 1.2, height: 1.2, sill: 0.9 },
};

export interface WallGeometry {
    a: Corner;
    b: Corner;
    length: number; // metres
    angle: number;  // radians, direction a -> b in plan space (y down)
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function wallGeometry(plan: FloorPlan, wall: Wall): WallGeometry | null {
    const a = plan.corners.find((c) => c.id === wall.startCornerId);
    const b = plan.corners.find((c) => c.id === wall.endCornerId);
    if (!a || !b) return null;
    return { a, b, length: distance(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

/** Where a point lands on a wall: `s` = metres from the start (clamped to the wall), `dist` = metres away from it. */
export function projectOnWall(p: Point, g: WallGeometry): { s: number; dist: number } {
    if (g.length < 1e-9) return { s: 0, dist: distance(p, g.a) };
    const ux = (g.b.x - g.a.x) / g.length;
    const uy = (g.b.y - g.a.y) / g.length;
    const raw = (p.x - g.a.x) * ux + (p.y - g.a.y) * uy;
    const s = Math.min(Math.max(raw, 0), g.length);
    return { s, dist: distance(p, { x: g.a.x + ux * s, y: g.a.y + uy * s }) };
}

export const effectiveHeight = (wall: Wall, defaultHeight: number) => wall.height ?? defaultHeight;
export interface OpeningShape {
    offset: number;
    width: number;
    height: number;
    sill: number;
}

export function validateOpening(
    o: OpeningShape,
    ctx: { length: number; wallHeight: number; others: Opening[] }
): string | null {
    if (o.width < OPENING_MIN) return `It must be at least ${OPENING_MIN} m wide.`;
    if (o.height < OPENING_MIN) return `It must be at least ${OPENING_MIN} m tall.`;
    if (o.sill < 0) return "The bottom can't be below the floor.";
    if (o.sill + o.height > ctx.wallHeight + 1e-9) return "It is taller than the wall.";

    const left = o.offset - o.width / 2;
    const right = o.offset + o.width / 2;
    if (left < OPENING_MARGIN - 1e-9 || right > ctx.length - OPENING_MARGIN + 1e-9) {
        return "It doesn't fit: leave a little solid wall next to the corner.";
    }
    for (const other of ctx.others) {
        const gap = Math.abs(o.offset - other.offset) - (o.width + other.width) / 2;
        if (gap < OPENING_GAP - 1e-9) return "It overlaps another door or window.";
    }
    return null;
}

export function firstOpeningProblem(plan: FloorPlan, defaultHeight: number): string | null {
    for (const opening of plan.openings) {
        const wall = plan.walls.find((w) => w.id === opening.wallId);
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!wall || !geo) continue;
        const problem = validateOpening(opening, {
            length: geo.length,
            wallHeight: effectiveHeight(wall, defaultHeight),
            others: plan.openings.filter((o) => o.wallId === wall.id && o.id !== opening.id),
        });
        if (problem) return problem;
    }
    return null;
}