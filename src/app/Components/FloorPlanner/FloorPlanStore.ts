/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import {
    DEFAULT_WALL_HEIGHT, EMPTY_PLAN, WALL_HEIGHT_LIMITS, ZONE_DEFAULTS, ZONE_HEIGHT_LIMITS, ZONE_MIN,
    type Corner, type FloorPlan, type Opening, type Wall, type Zone,
} from "./FloorPlanTypes";
import { useEditorStore } from "../WebXRComponents/SceneStore";

export interface SavedFloorPlan {
    plan: FloorPlan;
    defaultHeight: number;
    builtIds: string[]; 
    builtSignature: string | null;
}

// Key order is not stable after a round trip through the database, so compare a sorted form.
function stable(v: unknown): string {
    if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
    if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
        return `{${keys.map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(",")}}`;
    }
    return JSON.stringify(v);
}
export const planSignature = (plan: FloorPlan, defaultHeight: number) => stable([plan, defaultHeight]);

const bump = () => useEditorStore.getState().bumpRevision();

interface FloorPlanState extends SavedFloorPlan {
    setPlan: (plan: FloorPlan, defaultHeight: number) => void; // editing: kept, and the scene is marked changed
    setBuilt: (ids: string[], signature: string | null) => void;
    load: (saved: SavedFloorPlan) => void;                     // loading from the database: no save
    reset: () => void;
}

const initial: SavedFloorPlan = { plan: EMPTY_PLAN, defaultHeight: DEFAULT_WALL_HEIGHT, builtIds: [], builtSignature: null };

export const useFloorPlanStore = create<FloorPlanState>((set, get) => ({
    ...initial,
    setPlan: (plan, defaultHeight) => {
        const s = get();
        if (s.plan === plan && s.defaultHeight === defaultHeight) return; // opening the editor must not mark the scene changed
        set({ plan, defaultHeight });
        bump();
    },
    setBuilt: (builtIds, builtSignature) => {
        set({ builtIds: [...builtIds], builtSignature });
        bump();
    },
    load: (saved) => set(saved),
    reset: () => set(initial),
}));

// ---- reading what came out of the database (a hand-edited or old row must not crash the editor) ----
const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isStr = (s: unknown): s is string => typeof s === "string" && s.length > 0;
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

export function readFloorPlan(raw: any): SavedFloorPlan | null {
    const p = raw?.plan;
    if (!p || typeof p !== "object") return null;

    const corners: Corner[] = list(p.corners)
        .filter((c) => isStr(c?.id) && isNum(c.x) && isNum(c.y))
        .map((c) => ({ id: c.id, x: c.x, y: c.y }));
    const cornerIds = new Set(corners.map((c) => c.id));

    const walls: Wall[] = list(p.walls)
        .filter((w) => isStr(w?.id) && cornerIds.has(w.startCornerId) && cornerIds.has(w.endCornerId) && w.startCornerId !== w.endCornerId)
        .map((w): Wall => ({
            id: w.id,
            startCornerId: w.startCornerId,
            endCornerId: w.endCornerId,
            height: isNum(w.height) ? w.height : undefined,
            type: w.type === "occluder" || w.type === "physical" ? w.type : undefined,
            color: typeof w.color === "string" && HEX.test(w.color) ? w.color : undefined,
        }));
    const wallIds = new Set(walls.map((w) => w.id));

    const openings: Opening[] = list(p.openings)
        .filter((o) => isStr(o?.id) && wallIds.has(o.wallId) && isNum(o.offset) && isNum(o.width) && isNum(o.height) && isNum(o.sill))
        .map((o): Opening => ({
            id: o.id, wallId: o.wallId, kind: o.kind === "door" ? "door" : "window",
            offset: o.offset, width: o.width, height: o.height, sill: Math.max(o.sill, 0),
        }));

    const zones: Zone[] = list(p.zones)
        .filter((z) => isStr(z?.id) && isNum(z.x) && isNum(z.y) && isNum(z.width) && isNum(z.depth) && isNum(z.height) && z.width >= ZONE_MIN && z.depth >= ZONE_MIN)
        .map((z): Zone => ({
            id: z.id,
            label: typeof z.label === "string" ? z.label.slice(0, 40) : "",
            x: z.x, y: z.y, width: z.width, depth: z.depth,
            height: clamp(z.height, ZONE_HEIGHT_LIMITS.min, ZONE_HEIGHT_LIMITS.max),
            color: typeof z.color === "string" && HEX.test(z.color) ? z.color : ZONE_DEFAULTS.color,
        }));

    return {
        plan: { corners, walls, openings, zones },
        defaultHeight: isNum(raw.defaultHeight) ? clamp(raw.defaultHeight, WALL_HEIGHT_LIMITS.min, WALL_HEIGHT_LIMITS.max) : DEFAULT_WALL_HEIGHT,
        builtIds: list(raw.builtIds).filter(isStr),
        builtSignature: typeof raw.builtSignature === "string" ? raw.builtSignature : null,
    };
}