import { Circle, Group, Layer, Line, Rect, Shape, Stage } from "react-konva";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { v4 as uuidv4 } from "uuid";
import type { Context } from "konva/lib/Context";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Shape as KonvaShape } from "konva/lib/Shape";
import type { SceneManager } from "../WebXRComponents/SceneManager";
import { extrudeFloorPlan } from "./ExtrudeWall";
import {
    DEFAULT_WALL_HEIGHT, EMPTY_PLAN, MIN_WALL_LENGTH,
    OPENING_DEFAULTS, OPENING_MARGIN, PX_PER_METER, WALL_HEIGHT_LIMITS,
    WALL_THICKNESS, ZONE_DEFAULTS, ZONE_HEIGHT_LIMITS, ZONE_MIN, distance, effectiveHeight, firstOpeningProblem,
    projectOnWall, validateOpening, wallGeometry,
    type Corner, type FloorPlan, type Opening,
    type OpeningKind, type Point, type Wall,
    type Zone,
} from "./FloorPlanTypes";
import { DEFAULT_WALL_COLOR, type WallType } from "./WallBuilder";
import { ColorField } from "../WebXRComponents/ObjectProperty/ColorField";
import { planSignature, useFloorPlanStore } from "./FloorPlanStore";

const CLICK_DRAG_PX = 4;     // movement beyond this turns a click into a drag
const SNAP_CORNER_PX = 12;  // snap radius is now in pixels, so it feels the same at every zoom
const HIT_WALL_PX = 15;

interface View { zoom: number; cx: number; cy: number } // cx, cy = plan point (metres) at the middle of the canvas
const DEFAULT_VIEW: View = { zoom: 1, cx: 0, cy: 0 };
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 6;
const ZOOM_STEP = 1.25;
const PAN_LIMIT_M = 200;

const clampZoom = (z: number) => Math.min(Math.max(z, ZOOM_MIN), ZOOM_MAX);
const clampCentre = (n: number) => Math.min(Math.max(n, -PAN_LIMIT_M), PAN_LIMIT_M);

// Zoom so the plan point under `anchor` (canvas pixels) stays under it.
function zoomAround(v: View, area: { w: number; h: number }, anchor: Point, nextZoom: number): View {
    const zoom = clampZoom(nextZoom);
    if (zoom === v.zoom) return v;
    const s0 = PX_PER_METER * v.zoom;
    const s1 = PX_PER_METER * zoom;
    const dx = anchor.x - area.w / 2;
    const dy = anchor.y - area.h / 2;
    return { zoom, cx: clampCentre(v.cx + dx / s0 - dx / s1), cy: clampCentre(v.cy + dy / s0 - dy / s1) };
}

function panBy(v: View, dxPx: number, dyPx: number): View {
    const s = PX_PER_METER * v.zoom;
    return { ...v, cx: clampCentre(v.cx - dxPx / s), cy: clampCentre(v.cy - dyPx / s) };
}

// Metres between minor grid lines: 0.5 m at 100%, coarser when zoomed out, finer when zoomed in.
function gridStep(scale: number): number {
    let step = 0.5;
    while (step * scale < 12) step *= 2;
    while (step * scale > 80) step /= 2;
    return step;
}

const COLORS = {
    wall: "#475569",
    wallHover: "#64748b",
    selected: "#6366f1",
    draft: "#6366f1",
    door: "#a16207",
    window: "#0ea5e9",
    occluder: "#0891b2",
    ok: "#16a34a",
    bad: "#dc2626",
};

type Tool = "select" | "wall" | "door" | "window" | "zone";
 
const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
    { id: "select", label: "Select", key: "1", hint: "Click a wall, door or window to edit it. Delete removes it." },
    { id: "wall", label: "Wall", key: "2", hint: "Drag to draw a wall, or click to start and click again to keep going. Shift locks the angle. Esc or Enter finishes." },
    { id: "zone", label: "Furniture", key: "3", hint: "Drag to draw a box for a piece of furniture or a section, then name it in the panel. It becomes a 3D box when you build." },
    { id: "door", label: "Door", key: "4", hint: "Move over a wall and click to place a door." },
    { id: "window", label: "Window", key: "5", hint: "Move over a wall and click to place a window." },
];
 
type Selection = { kind: "wall" | "opening" | "zone"; id: string } | null;
interface ZoneDraft { start: Point; current: Point }

interface DraftPoint extends Point { cornerId?: string }

interface Draft {
    start: DraftPoint;
    current: DraftPoint;
    mode: "drag" | "click"; // drag = press-drag-release, click = click to place each point
    moved: boolean;
    downPx: Point;
}

interface OpeningGhost {
    wallId: string;
    kind: OpeningKind;
    offset: number;
    dims: { width: number; height: number; sill: number };
    valid: boolean;
    message: string | null;
    sFromCorner: number; // metres between the opening's nearest edge and the nearest corner
}

const round = (v: number, step: number) => (step > 0 ? Math.round(v / step) * step : v);
const fmt = (m: number) => `${m.toFixed(2)} m`;
const isTypingTarget = (t: EventTarget | null) => {
    const el = t as HTMLElement | null;
    return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

function makeGridDrawer(w: number, h: number, major: boolean, scale: number, ox: number, oy: number) {
    const step = gridStep(scale) * scale;
    return (ctx: Context, shape: KonvaShape) => {
        ctx.beginPath();
        for (let k = -Math.ceil(ox / step); k <= Math.ceil((w - ox) / step); k++) {
            if ((Math.abs(k) % 2 === 0) !== major) continue;
            const x = ox + k * step;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
        }
        for (let k = -Math.ceil(oy / step); k <= Math.ceil((h - oy) / step); k++) {
            if ((Math.abs(k) % 2 === 0) !== major) continue;
            const y = oy + k * step;
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
        }
        ctx.strokeShape(shape);
    };
}

function Tip({ x, y, area, tone = "default", children }: {
    x: number; y: number; area: { w: number; h: number }; tone?: "default" | "bad" | "ok"; children: ReactNode;
}) {
    const left = Math.min(Math.max(x + 14, 4), Math.max(area.w - 200, 4));
    const top = Math.min(Math.max(y - 38, 4), Math.max(area.h - 44, 4));
    const color = tone === "bad" ? "border-red-300 text-red-700" : tone === "ok" ? "border-green-300 text-green-800" : "border-gray-300 text-dark-gray";
    return (
        <div
            className={`pointer-events-none absolute z-20 max-w-48 rounded-md border bg-white/95 px-2 py-1 text-[11px] leading-tight shadow ${color}`}
            style={{ left, top }}
        >
            {children}
        </div>
    );
}

function NumberField({ label, value, min, max, step = 0.05, unit = "m", inline = false, disabled, onCommit }: {
    label: string; value: number; min?: number; max?: number; step?: number; unit?: string;
    inline?: boolean; disabled?: boolean; onCommit: (v: number) => string | null;
}) {
    const [text, setText] = useState(value.toFixed(2));
    const [error, setError] = useState<string | null>(null);
 
    useEffect(() => {
        setText(value.toFixed(2));
        setError(null);
    }, [value]);
 
    const commit = () => {
        const v = parseFloat(text);
        if (!Number.isFinite(v)) { setText(value.toFixed(2)); return; }
        if (v.toFixed(2) === value.toFixed(2)) { setError(null); return; } // untouched
        const err = onCommit(v);
        if (err) { setError(err); setText(value.toFixed(2)); } else { setError(null); }
    };
 
    return (
        <label className={inline ? "flex items-center gap-1" : "mt-2 block"}>
            <span className={inline ? "" : "block text-xs font-medium"}>{label}</span>
            <span className="flex items-center gap-1">
                <input
                    type="number"
                    inputMode="decimal"
                    step={step}
                    min={min}
                    max={max}
                    value={text}
                    disabled={disabled}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={commit}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                        if (e.key === "Escape") { setText(value.toFixed(2)); e.currentTarget.blur(); }
                    }}
                    className={`rounded-md border border-gray-300 bg-white px-2 py-1 text-xs disabled:opacity-50 ${inline ? "w-16" : "w-full"}`}
                />
                <span className="text-xs opacity-70">{unit}</span>
            </span>
            {error && <span role="alert" className="mt-1 block text-[11px] text-red-700">{error}</span>}
        </label>
    );
}

interface FloorPlanEditorProps {
    manager: SceneManager | null;
    onClose: () => void;
    userId?: string | null;
}

export default function FloorPlanEditor ({ manager, onClose, userId }: FloorPlanEditorProps) {
    const [plan, setPlan] = useState<FloorPlan>(() => useFloorPlanStore.getState().plan);
    const [past, setPast] = useState<FloorPlan[]>([]);
    const [future, setFuture] = useState<FloorPlan[]>([]);

    const [tool, setTool] = useState<Tool>("wall");
    const [defaultHeight, setDefaultHeight] = useState(() => useFloorPlanStore.getState().defaultHeight);
    const [snapStep, setSnapStep] = useState(0.1);

    const [selection, setSelection] = useState<Selection>(null);
    const [draft, setDraftState] = useState<Draft | null>(null);
    const [cursor, setCursor] = useState<{ px: Point; snap: DraftPoint } | null>(null);
    
    const [ghost, setGhost] = useState<OpeningGhost | null>(null);
    const [hoverWallId, setHoverWallId] = useState<string | null>(null);
    const measured = useRef(false);
    measured.current = true;
    const [size, setSize] = useState({ w: 800, h: 500 });
    const [notice, setNotice] = useState<string | null>(null);

    const [zoneDraft, setZoneDraftState] = useState<ZoneDraft | null>(null);
    const [newZoneId, setNewZoneId] = useState<string | null>(null);
    const zoneDraftRef = useRef<ZoneDraft | null>(null);
    const setZoneDraft = (d: ZoneDraft | null) => { zoneDraftRef.current = d; setZoneDraftState(d); };
    const hasContent = plan.walls.length + plan.zones.length > 0;
 
    const containerRef = useRef<HTMLDivElement>(null);
    const draftRef = useRef<Draft | null>(null);
    const lastPointer = useRef<Point | null>(null);

    const setDraft = (d: Draft | null) => {
        draftRef.current = d;
        setDraftState(d);
    };
    useEffect(() => {
        useFloorPlanStore.getState().setPlan(plan, defaultHeight);
    }, [plan, defaultHeight]);

    const builtIds = useFloorPlanStore((s) => s.builtIds);
    const builtSignature = useFloorPlanStore((s) => s.builtSignature);
    const signature = useMemo(() => planSignature(plan, defaultHeight), [plan, defaultHeight]);
    const unbuilt = (hasContent || builtIds.length > 0) && signature !== builtSignature;

    const fitted = useRef(false);
    useEffect(() => {
        if (fitted.current || !measured.current) return;
        fitted.current = true;
        if (hasContent) fitToContent();
    }, [size]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) => {
            setSize({ w: Math.max(Math.floor(entry.contentRect.width), 200), h: Math.max(Math.floor(entry.contentRect.height), 200) });
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const [view, setView] = useState<View>(DEFAULT_VIEW);
    const viewRef = useRef(view);
    const sizeRef = useRef(size);
    useEffect(() => { viewRef.current = view; sizeRef.current = size; });
    // Updates the ref immediately so several wheel events in one frame don't overwrite each other.
    const commitView = useCallback((v: View) => { viewRef.current = v; setView(v); }, []);

    const scale = PX_PER_METER * view.zoom; // pixels per metre
    const hitWallM = Math.max(WALL_THICKNESS / 2, HIT_WALL_PX / scale);

    const toPx = (p: Point): Point => ({ x: size.w / 2 + (p.x - view.cx) * scale, y: size.h / 2 + (p.y - view.cy) * scale });
    const toPlan = (px: Point): Point => ({ x: view.cx + (px.x - size.w / 2) / scale, y: view.cy + (px.y - size.h / 2) / scale });
    const { x: ox, y: oy } = toPx({ x: 0, y: 0 }); // where the plan's origin sits on screen (the origin cross uses these)

    const minorGrid = useMemo(() => makeGridDrawer(size.w, size.h, false, scale, ox, oy), [size.w, size.h, scale, ox, oy]);
    const majorGrid = useMemo(() => makeGridDrawer(size.w, size.h, true, scale, ox, oy), [size.w, size.h, scale, ox, oy]);

    const zoomBy = (factor: number) => {
        const s = sizeRef.current;
        commitView(zoomAround(viewRef.current, s, { x: s.w / 2, y: s.h / 2 }, viewRef.current.zoom * factor));
    };

    const fitToContent = () => {
        const pts: Point[] = [
            ...plan.corners,
            ...plan.zones.flatMap((z) => [{ x: z.x, y: z.y }, { x: z.x + z.width, y: z.y + z.depth }]),
        ];
        if (pts.length === 0) { commitView(DEFAULT_VIEW); return; }
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        const minY = Math.min(...ys), maxY = Math.max(...ys);
        const pad = 80; // px of breathing room
        const zoom = clampZoom(Math.min(
            (size.w - pad) / (Math.max(maxX - minX, 1) * PX_PER_METER),
            (size.h - pad) / (Math.max(maxY - minY, 1) * PX_PER_METER),
        ));
        commitView({ zoom, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 });
    };

    const commit = (next: FloorPlan) => {
        setPast((p) => [...p.slice(-49), plan]);
        setFuture([]);
        setPlan(next);
    };
    const undo = () => {
        if (past.length === 0) return;
        setFuture((f) => [plan, ...f]);
        setPlan(past[past.length - 1]);
        setPast((p) => p.slice(0, -1));
        setSelection(null);
        setDraft(null);
    };
    const redo = () => {
        if (future.length === 0) return;
        setPast((p) => [...p, plan]);
        setPlan(future[0]);
        setFuture((f) => f.slice(1));
        setSelection(null);
        setDraft(null);
    };

    const nearestCorner = (p: Point): Corner | null => {
        let best: Corner | null = null;
        let bestDist = SNAP_CORNER_PX / scale;
        for (const c of plan.corners) {
            const d = distance(c, p);
            if (d < bestDist) { best = c; bestDist = d; }
        }
        return best;
    };
 
    const snapStart = (p: Point): DraftPoint => {
        const c = nearestCorner(p);
        if (c) return { x: c.x, y: c.y, cornerId: c.id };
        return { x: round(p.x, snapStep), y: round(p.y, snapStep) };
    };

    const snapEnd = (start: DraftPoint, p: Point, constrain: boolean): DraftPoint => {
        const c = nearestCorner(p);
        if (c && c.id !== start.cornerId) return { x: c.x, y: c.y, cornerId: c.id };
        if (constrain) {
            const step = Math.PI / 12;
            const angle = Math.round(Math.atan2(p.y - start.y, p.x - start.x) / step) * step;
            const len = round(distance(start, p), snapStep);
            return { x: start.x + Math.cos(angle) * len, y: start.y + Math.sin(angle) * len };
        }
        return { x: round(p.x, snapStep), y: round(p.y, snapStep) };
    };

    const addWall = (a: DraftPoint, b: DraftPoint): DraftPoint | null => {
        if (distance(a, b) < MIN_WALL_LENGTH) return null;
 
        let corners = plan.corners;
        const ensure = (pt: DraftPoint): string => {
            if (pt.cornerId && corners.some((c) => c.id === pt.cornerId)) return pt.cornerId;
            const existing = corners.find((c) => distance(c, pt) < 1e-6);
            if (existing) return existing.id;
            const id = uuidv4();
            corners = [...corners, { id, x: pt.x, y: pt.y }];
            return id;
        };
        const startId = ensure(a);
        const endId = ensure(b);
        if (startId === endId) return null;
 
        const end: DraftPoint = { x: b.x, y: b.y, cornerId: endId };
        const duplicate = plan.walls.some(
            (w) => (w.startCornerId === startId && w.endCornerId === endId) || (w.startCornerId === endId && w.endCornerId === startId)
        );
        if (!duplicate) {
            commit({ ...plan, corners, walls: [...plan.walls, { id: uuidv4(), startCornerId: startId, endCornerId: endId }] });
        }
        return end;
    };
 
    const deleteSelection = () => {
        if (!selection) return;
        if (selection.kind === "zone") {
            commit({ ...plan, zones: plan.zones.filter((z) => z.id !== selection.id) });
        } else if (selection.kind === "opening") {
            commit({ ...plan, openings: plan.openings.filter((o) => o.id !== selection.id) });
        } else {
            const walls = plan.walls.filter((w) => w.id !== selection.id);
            const used = new Set(walls.flatMap((w) => [w.startCornerId, w.endCornerId]));
            commit({
                corners: plan.corners.filter((c) => used.has(c.id)),
                walls,
                openings: plan.openings.filter((o) => o.wallId !== selection.id),
                zones: plan.zones,
            });
        }
        setSelection(null);
    };

    const snapPoint = (p: Point): Point => ({ x: round(p.x, snapStep), y: round(p.y, snapStep) });

    const addZone = (a: Point, b: Point): boolean => {
        const width = Math.abs(a.x - b.x);
        const depth = Math.abs(a.y - b.y);
        if (width < ZONE_MIN || depth < ZONE_MIN) return false;
        const zone: Zone = {
            id: uuidv4(),
            label: `Furniture ${plan.zones.length + 1}`,
            x: Math.min(a.x, b.x),
            y: Math.min(a.y, b.y),
            width,
            depth,
            ...ZONE_DEFAULTS,
        };
        commit({ ...plan, zones: [...plan.zones, zone] });
        setSelection({ kind: "zone", id: zone.id });
        setNewZoneId(zone.id); // focus its label field so the user can type right away
        return true;
    };

    const updateZone = (id: string, patch: Partial<Omit<Zone, "id">>): string | null => {
        const z = plan.zones.find((x) => x.id === id);
        if (!z) return null;
        const next = { ...z, ...patch };
        if (next.width < ZONE_MIN || next.depth < ZONE_MIN) return `At least ${ZONE_MIN} m.`;
        if (next.height < ZONE_HEIGHT_LIMITS.min || next.height > ZONE_HEIGHT_LIMITS.max) {
            return `Between ${ZONE_HEIGHT_LIMITS.min} and ${ZONE_HEIGHT_LIMITS.max} m.`;
        }
        commit({ ...plan, zones: plan.zones.map((x) => (x.id === id ? { ...next, label: next.label.trim().slice(0, 40) } : x)) });
        return null;
    };

    const setWallProps = (id: string, patch: { type?: WallType; color?: string }) =>
        commit({ ...plan, walls: plan.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)) });
 
    const setWallHeight = (id: string, height: number | undefined): string | null => {
        if (height !== undefined && (height < WALL_HEIGHT_LIMITS.min || height > WALL_HEIGHT_LIMITS.max)) {
            return `Between ${WALL_HEIGHT_LIMITS.min} and ${WALL_HEIGHT_LIMITS.max} m.`;
        }
        const next: FloorPlan = { ...plan, walls: plan.walls.map((w) => (w.id === id ? { ...w, height } : w)) };
        if (firstOpeningProblem(next, defaultHeight)) return "A door or window on this wall is taller than that.";
        commit(next);
        return null;
    };
 
    const changeDefaultHeight = (height: number): string | null => {
        if (height < WALL_HEIGHT_LIMITS.min || height > WALL_HEIGHT_LIMITS.max) {
            return `Between ${WALL_HEIGHT_LIMITS.min} and ${WALL_HEIGHT_LIMITS.max} m.`;
        }
        if (firstOpeningProblem(plan, height)) return "Some doors or windows are taller than that.";
        setDefaultHeight(height);
        return null;
    };
 
    // Moves the wall's END corner along the wall, so connected walls follow.
    const setWallLength = (id: string, length: number): string | null => {
        const wall = plan.walls.find((w) => w.id === id);
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!wall || !geo) return null;
        if (length < MIN_WALL_LENGTH) return `At least ${MIN_WALL_LENGTH} m.`;
        if (geo.length < 1e-9) return "This wall has no direction.";
 
        const nx = Math.round((geo.a.x + ((geo.b.x - geo.a.x) / geo.length) * length) * 10000) / 10000;
        const ny = Math.round((geo.a.y + ((geo.b.y - geo.a.y) / geo.length) * length) * 10000) / 10000;
        const next: FloorPlan = { ...plan, corners: plan.corners.map((c) => (c.id === geo.b.id ? { ...c, x: nx, y: ny } : c)) };
 
        if (next.walls.some((w) => { const g = wallGeometry(next, w); return !!g && g.length < MIN_WALL_LENGTH; })) {
            return "A connected wall would become too short.";
        }
        const problem = firstOpeningProblem(next, defaultHeight);
        if (problem) return `A door or window wouldn't fit. ${problem}`;
        commit(next);
        return null;
    };
 
    const updateOpening = (id: string, patch: Partial<Pick<Opening, "width" | "height" | "sill" | "offset">>): string | null => {
        const opening = plan.openings.find((o) => o.id === id);
        const wall = opening ? plan.walls.find((w) => w.id === opening.wallId) : undefined;
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!opening || !wall || !geo) return null;
 
        const candidate = { ...opening, ...patch };
        const problem = validateOpening(candidate, {
            length: geo.length,
            wallHeight: effectiveHeight(wall, defaultHeight),
            others: plan.openings.filter((o) => o.wallId === opening.wallId && o.id !== id),
        });
        if (problem) return problem;
        commit({ ...plan, openings: plan.openings.map((o) => (o.id === id ? candidate : o)) });
        return null;
    };

    const hitTest = (p: Point): Selection => {
        for (const o of plan.openings) {
            const wall = plan.walls.find((w) => w.id === o.wallId);
            const geo = wall ? wallGeometry(plan, wall) : null;
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (Math.abs(pr.s - o.offset) <= o.width / 2 + 0.05 && pr.dist <= hitWallM) {
                return { kind: "opening", id: o.id };
            }
        }
        let best: { id: string; dist: number } | null = null;
        for (const w of plan.walls) {
            const geo = wallGeometry(plan, w);
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (pr.dist <= hitWallM && (!best || pr.dist < best.dist)) best = { id: w.id, dist: pr.dist };
        }

        if (best) return { kind: "wall", id: best.id };
        for (const z of [...plan.zones].reverse()) {
            if (p.x >= z.x && p.x <= z.x + z.width && p.y >= z.y && p.y <= z.y + z.depth) return { kind: "zone", id: z.id };
        }
        return null;
    };
 
    // A door / window sliding along the nearest wall, snapped to 5 cm, always kept inside the wall when it can fit.
    const previewOpening = (kind: OpeningKind, p: Point): OpeningGhost | null => {
        let best: { wall: Wall; length: number; s: number; dist: number } | null = null;
        for (const wall of plan.walls) {
            const geo = wallGeometry(plan, wall);
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (pr.dist <= hitWallM && (!best || pr.dist < best.dist)) best = { wall, length: geo.length, s: pr.s, dist: pr.dist };
        }
        if (!best) return null;
 
        const dims = OPENING_DEFAULTS[kind];
        const half = dims.width / 2 + OPENING_MARGIN;
        if (best.length < 2 * half) {
            return { wallId: best.wall.id, kind, offset: best.length / 2, dims, valid: false, message: "This wall is too short for it.", sFromCorner: 0 };
        }
        const offset = Math.min(Math.max(round(best.s, 0.05), half), best.length - half);
        const message = validateOpening({ offset, ...dims }, {
            length: best.length,
            wallHeight: effectiveHeight(best.wall, defaultHeight),
            others: plan.openings.filter((o) => o.wallId === best.wall.id),
        });
        const sFromCorner = Math.min(offset - dims.width / 2, best.length - offset - dims.width / 2);
        return { wallId: best.wall.id, kind, offset, dims, valid: !message, message, sFromCorner };
    };
 
    const placeOpening = (g: OpeningGhost) => {
        if (!g.valid) { setNotice(g.message); return; }
        const opening: Opening = { id: uuidv4(), wallId: g.wallId, kind: g.kind, offset: g.offset, ...g.dims };
        commit({ ...plan, openings: [...plan.openings, opening] });
        setSelection({ kind: "opening", id: opening.id });
    };

    const pointerInfo = (e: KonvaEventObject<PointerEvent>) => {
        const pos = e.target.getStage()?.getPointerPosition() ?? lastPointer.current;
        if (!pos) return null;
        lastPointer.current = pos;
        return { px: pos, p: toPlan(pos), shift: e.evt.shiftKey };
    };
 
    const cancelDraft = () => { setDraft(null); setZoneDraft(null); };
    const cancelDraftRef = useRef(cancelDraft);
    useEffect(() => { cancelDraftRef.current = cancelDraft; });

    const spaceRef = useRef(false);
    const [spaceHeld, setSpaceHeld] = useState(false);

    useEffect(() => {
        const set = (v: boolean) => { spaceRef.current = v; setSpaceHeld(v); };
        const down = (e: KeyboardEvent) => {
            if (e.code !== "Space" || isTypingTarget(e.target) || (e.target as HTMLElement | null)?.tagName === "BUTTON") return;
            e.preventDefault();
            set(true);
        };
        const up = (e: KeyboardEvent) => { if (e.code === "Space") set(false); };
        const blur = () => set(false);
        window.addEventListener("keydown", down);
        window.addEventListener("keyup", up);
        window.addEventListener("blur", blur);
        return () => {
            window.removeEventListener("keydown", down);
            window.removeEventListener("keyup", up);
            window.removeEventListener("blur", blur);
        };
    }, []);

    // Wheel zoom, middle-mouse / Space pan, two-finger pinch + pan.
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const pointers = new Map<number, Point>();
        let pinch: { dist: number; mid: Point } | null = null;
        let pan: { id: number; last: Point } | null = null;

        const local = (e: MouseEvent): Point => {
            const r = el.getBoundingClientRect();
            return { x: e.clientX - r.left, y: e.clientY - r.top };
        };
        const twoFingers = () => {
            const [a, b] = [...pointers.values()];
            return { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        };

        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
            const k = e.ctrlKey ? 0.01 : 0.0015; // trackpad pinch arrives as ctrl+wheel with small deltas
            const v = viewRef.current;
            commitView(zoomAround(v, sizeRef.current, local(e), v.zoom * Math.exp(-dy * k)));
        };

        const onDown = (e: PointerEvent) => {
            if ((e.target as Element).closest("[data-zoom-ui]")) return;
            pointers.set(e.pointerId, local(e));

            if (pointers.size >= 2) {
                e.stopPropagation();      // an extra finger must not start drawing
                cancelDraftRef.current(); // and whatever the first finger began is dropped
                pan = null;
                pinch = pointers.size === 2 ? twoFingers() : null;
                return;
            }
            if (e.button === 1 || (e.button === 0 && spaceRef.current)) {
                e.preventDefault();
                e.stopPropagation();
                pan = { id: e.pointerId, last: local(e) };
            }
        };

        const onMove = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return; // plain mouse hover isn't tracked
            const p = local(e);
            pointers.set(e.pointerId, p);

            if (pointers.size >= 2) {
                e.stopPropagation();
                if (!pinch || pinch.dist < 1) return;
                const now = twoFingers();
                let v = zoomAround(viewRef.current, sizeRef.current, pinch.mid, viewRef.current.zoom * (Math.max(now.dist, 1) / pinch.dist));
                v = panBy(v, now.mid.x - pinch.mid.x, now.mid.y - pinch.mid.y);
                pinch = now;
                commitView(v);
                return;
            }
            if (pan && pan.id === e.pointerId) {
                e.stopPropagation();
                commitView(panBy(viewRef.current, p.x - pan.last.x, p.y - pan.last.y));
                pan = { id: pan.id, last: p };
            }
        };

        const onUp = (e: PointerEvent) => {
            pointers.delete(e.pointerId);
            pinch = pointers.size === 2 ? twoFingers() : null;
            if (pan && pan.id === e.pointerId) pan = null;
        };

        el.addEventListener("wheel", onWheel, { passive: false });
        el.addEventListener("pointerdown", onDown, true);
        el.addEventListener("pointermove", onMove, true);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        return () => {
            el.removeEventListener("wheel", onWheel);
            el.removeEventListener("pointerdown", onDown, true);
            el.removeEventListener("pointermove", onMove, true);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
        };
    }, [commitView]);
 
    const chooseTool = (next: Tool) => {
        setTool(next);
        cancelDraft();
        setGhost(null);
        setNotice(null);
    };
 
    const handlePointerDown = (e: KonvaEventObject<PointerEvent>) => {
        if (e.evt.button === 2) { cancelDraft(); return; } // right click cancels
        const info = pointerInfo(e);
        if (!info) return;
        setNotice(null);
 
        if (tool === "select") { setSelection(hitTest(info.p)); return; }
 
        if (tool === "zone") {
            const s = snapPoint(info.p);
            setZoneDraft({ start: s, current: s });
            return;
        }

        if (tool === "door" || tool === "window") {
            const g = previewOpening(tool, info.p); // recomputed here: touch has no hover before the tap
            if (g) placeOpening(g); else setNotice("Place it on a wall.");
            return;
        }
 
        // Wall tool
        const d = draftRef.current;
        if (d && d.mode === "click") {
            // Second click: finish this wall and carry on from its end.
            const placed = addWall(d.start, snapEnd(d.start, info.p, info.shift));
            if (placed) setDraft({ start: placed, current: placed, mode: "click", moved: false, downPx: info.px });
            return;
        }
        const start = snapStart(info.p);
        setDraft({ start, current: start, mode: "drag", moved: false, downPx: info.px });
    };
 
    const handlePointerMove = (e: KonvaEventObject<PointerEvent>) => {
        const info = pointerInfo(e);
        if (!info) return;
        const d = draftRef.current;
 
        if (tool === "wall") {
            if (d) {
                const current = snapEnd(d.start, info.p, info.shift);
                const moved = d.moved || distance(info.px, d.downPx) > CLICK_DRAG_PX;
                setDraft({ ...d, current, moved });
                setCursor({ px: info.px, snap: current });
            } else {
                setCursor({ px: info.px, snap: snapStart(info.p) });
            }

        } else if (tool === "zone") {
            const zd = zoneDraftRef.current;
            if (zd) setZoneDraft({ ...zd, current: snapPoint(info.p) });
            setCursor({ px: info.px, snap: info.p });

        } else if (tool === "door" || tool === "window") {
            setGhost(previewOpening(tool, info.p));
            setCursor({ px: info.px, snap: info.p });

        } else {
            const hit = hitTest(info.p);
            setHoverWallId(hit?.kind === "wall" ? hit.id : null);
            setCursor({ px: info.px, snap: info.p });
        }
    };
 
    const handlePointerLeave = () => {
        setCursor(null);
        setGhost(null);
        setHoverWallId(null);
    };

    const finishDrag = () => {
        const zd = zoneDraftRef.current;
        if (zd) {
            setZoneDraft(null);
            if (!addZone(zd.start, zd.current)) {
                const hit = hitTest(zd.start);
                if (hit) setSelection(hit);
            }
            return;
        }

        const d = draftRef.current;
        if (!d || d.mode !== "drag") return;
        if (d.moved) {
            addWall(d.start, d.current);
            setDraft(null);
        } else {
            setDraft({ ...d, mode: "click" });
        }
    };

    const finishDragRef = useRef(finishDrag);
    useEffect(() => { finishDragRef.current = finishDrag; });
    useEffect(() => {
        const up = () => finishDragRef.current();
        window.addEventListener("pointerup", up);
        return () => window.removeEventListener("pointerup", up);
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (isTypingTarget(e.target)) return;
            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();
 
            if (mod && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
            if (mod && key === "y") { e.preventDefault(); redo(); return; }
            if (mod || e.altKey) return;
 
            if (key === "escape") { if (draftRef.current || zoneDraftRef.current) cancelDraft(); else setSelection(null); return; }
            if (key === "enter") { cancelDraft(); return; } // finish a chain of walls
            if ((key === "delete" || key === "backspace") && selection) { e.preventDefault(); deleteSelection(); return; }
            if (mod && (key === "+" || key === "=")) { e.preventDefault(); zoomBy(ZOOM_STEP); return; }
            if (mod && (key === "-" || key === "_")) { e.preventDefault(); zoomBy(1 / ZOOM_STEP); return; }
            if (key === "0") { e.preventDefault(); fitToContent(); return; }
            const picked = TOOLS.find((t) => t.key === key);
            if (picked) chooseTool(picked.id);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    
    const handleBuild = () => {
        if (!manager) return;
        if (!hasContent && builtIds.length === 0) { setNotice("Draw a wall or a furniture box first."); return; }

        const live = builtIds.filter((id) => manager.getObject(id)?.isEnabled());
        if (live.length > 0 && !window.confirm(
            "This replaces the walls and furniture boxes built from this plan. " +
            "Changes you made to them in 3D (moving a box, recolouring a wall) will be lost. Continue?"
        )) return;

        extrudeFloorPlan(manager, plan, defaultHeight, userId);
        onClose();
    };
 
    const requestClose = () => {
        if (plan.walls.length > 0 && !window.confirm("Discard this floor plan? Its walls haven't been built yet.")) return;
        onClose();
    };

    const clearAll = () => {
        if (!hasContent) return;
        if (!window.confirm("Remove everything from this floor plan? What's already built in 3D stays until you rebuild.")) return;
        commit(EMPTY_PLAN);
        setSelection(null);
        setDraft(null);
    };

    const wallThicknessPx = WALL_THICKNESS * scale;
    const totalLength = plan.walls.reduce((sum, w) => sum + (wallGeometry(plan, w)?.length ?? 0), 0);
    const hint = TOOLS.find((t) => t.id === tool)?.hint ?? "";
    const draftLength = draft ? distance(draft.start, draft.current) : 0;
    const draftAngle = draft
        ? Math.round((((-Math.atan2(draft.current.y - draft.start.y, draft.current.x - draft.start.x) * 180) / Math.PI) + 360) % 360)
        : 0;

    const openingShapes = (
        o: { id: string; wallId: string; kind: OpeningKind; offset: number; width: number },
        style: { selected?: boolean; ghost?: boolean; ok?: boolean }
    ) => {
        const wall = plan.walls.find((w) => w.id === o.wallId);
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!geo) return null;
 
        const a = toPx(geo.a);
        const t = wallThicknessPx;
        const x0 = (o.offset - o.width / 2) * scale;
        const w = o.width * scale;
        const tint = style.ghost ? (style.ok ? COLORS.ok : COLORS.bad) : o.kind === "door" ? COLORS.door : COLORS.window;
 
        const swing: number[] = [];
        if (o.kind === "door") {
            for (let i = 0; i <= 12; i++) {
                const ang = ((-90 + (90 * i) / 12) * Math.PI) / 180;
                swing.push(x0 + w * Math.cos(ang), w * Math.sin(ang));
            }
        }
 
        return (
            <Group key={`${style.ghost ? "ghost" : "o"}-${o.id}`} x={a.x} y={a.y} rotation={(geo.angle * 180) / Math.PI} listening={false}>
                {style.ghost ? (
                    <Rect x={x0} y={-t / 2 - 2} width={w} height={t + 4} fill={tint} opacity={0.35} />
                ) : (
                    // cut the gap out of the wall drawn below (this layer only), so the grid shows through
                    <Rect x={x0} y={-t / 2 - 1} width={w} height={t + 2} fill="#000" globalCompositeOperation="destination-out" />
                )}
                {o.kind === "window" ? (
                    <>
                        <Line points={[x0, -t / 4, x0 + w, -t / 4]} stroke={tint} strokeWidth={1.5} />
                        <Line points={[x0, t / 4, x0 + w, t / 4]} stroke={tint} strokeWidth={1.5} />
                        <Line points={[x0, 0, x0 + w, 0]} stroke={tint} strokeWidth={3} opacity={0.5} />
                    </>
                ) : (
                    <>
                        <Line points={[x0, 0, x0, -w]} stroke={tint} strokeWidth={2} />
                        <Line points={swing} stroke={tint} strokeWidth={1} dash={[4, 3]} />
                    </>
                )}
                {style.selected && (
                    <Rect x={x0 - 2} y={-t / 2 - 3} width={w + 4} height={t + 6} stroke={COLORS.selected} strokeWidth={2} />
                )}
            </Group>
        );
    };

    // Inspector
    const renderInspector = () => {
        if (selection?.kind === "wall") {
            const wall = plan.walls.find((w) => w.id === selection.id);
            const geo = wall ? wallGeometry(plan, wall) : null;
            if (wall && geo) {
                const openings = plan.openings.filter((o) => o.wallId === wall.id);
                return (
                    <>
                        <h3 className="text-sm font-bold">Wall</h3>
                        <NumberField label="Length" value={geo.length} min={MIN_WALL_LENGTH} onCommit={(v) => setWallLength(wall.id, v)} />
                        <NumberField
                            label="Height"
                            value={effectiveHeight(wall, defaultHeight)}
                            min={WALL_HEIGHT_LIMITS.min}
                            max={WALL_HEIGHT_LIMITS.max}
                            onCommit={(v) => setWallHeight(wall.id, v)}
                        />
                        {wall.height !== undefined && (
                            <button type="button" className="mt-1 text-xs underline" onClick={() => setWallHeight(wall.id, undefined)}>
                                Use the default height ({fmt(defaultHeight)})
                            </button>
                        )}
                        <label className="mt-2 block">
                            <span className="block text-xs font-medium">Type</span>
                            <select
                                value={wall.type ?? "physical"}
                                onChange={(e) => setWallProps(wall.id, { type: e.target.value as WallType })}
                                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            >
                                <option value="physical">Physical wall</option>
                                <option value="occluder">Occlusion only</option>
                            </select>
                        </label>
                        {wall.type === "occluder" ? (
                            <p className="mt-1 text-xs opacity-70">Invisible in AR, but hides virtual objects behind it. Use it for walls that already exist in the room.</p>
                        ) : (
                            <ColorField label="Colour" value={wall.color ?? DEFAULT_WALL_COLOR} onCommit={(hex) => setWallProps(wall.id, { color: hex })} />
                        )}

                        <p className="mt-2 text-xs opacity-70">
                            {openings.length === 0 ? "No doors or windows." : `${openings.length} door${openings.length === 1 ? "" : "s"} / window${openings.length === 1 ? "" : "s"}.`}
                        </p>
                        <button type="button" onClick={deleteSelection} className="mt-3 rounded-md border border-red-300 px-3 py-1 text-xs text-red-700 hover:bg-red-50">
                            Delete wall
                        </button>
                    </>
                );
            }
        }

        if (selection?.kind === "zone") {
            const z = plan.zones.find((x) => x.id === selection.id);
            if (z) {
                return (
                    <>
                        <h3 className="text-sm font-bold">Furniture box</h3>
                        <label className="mt-2 block">
                            <span className="block text-xs font-medium">Label</span>
                            <input
                                key={`${z.id}-${z.label}`}
                                defaultValue={z.label}
                                maxLength={40}
                                placeholder="e.g. Sofa, dining table"
                                autoFocus={newZoneId === z.id}
                                onFocus={(e) => e.currentTarget.select()}
                                onBlur={(e) => {
                                    setNewZoneId(null);
                                    if (e.currentTarget.value.trim() !== z.label) updateZone(z.id, { label: e.currentTarget.value });
                                }}
                                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            />
                        </label>
                        <ColorField label="Colour" value={z.color} onCommit={(hex) => updateZone(z.id, { color: hex })} />
                        <NumberField label="Width" value={z.width} min={ZONE_MIN} onCommit={(v) => updateZone(z.id, { width: v })} />
                        <NumberField label="Depth" value={z.depth} min={ZONE_MIN} onCommit={(v) => updateZone(z.id, { depth: v })} />
                        <NumberField label="Height" value={z.height} min={ZONE_HEIGHT_LIMITS.min} max={ZONE_HEIGHT_LIMITS.max} onCommit={(v) => updateZone(z.id, { height: v })} />
                        <NumberField label="Left edge (x)" value={z.x} onCommit={(v) => updateZone(z.id, { x: v })} />
                        <NumberField label="Top edge (y)" value={z.y} onCommit={(v) => updateZone(z.id, { y: v })} />
                        <button type="button" onClick={deleteSelection} className="mt-3 rounded-md border border-red-300 px-3 py-1 text-xs text-red-700 hover:bg-red-50">
                            Delete box
                        </button>
                    </>
                );
            }
        }
 
        if (selection?.kind === "opening") {
            const o = plan.openings.find((x) => x.id === selection.id);
            if (o) {
                return (
                    <>
                        <h3 className="text-sm font-bold">{o.kind === "door" ? "Door" : "Window"}</h3>
                        <NumberField label="Width" value={o.width} min={0.3} onCommit={(v) => updateOpening(o.id, { width: v })} />
                        <NumberField label="Height" value={o.height} min={0.3} onCommit={(v) => updateOpening(o.id, { height: v })} />
                        <NumberField label="Bottom, above the floor" value={o.sill} min={0} onCommit={(v) => updateOpening(o.id, { sill: v })} />
                        <NumberField label="Centre, from the wall's start" value={o.offset} min={0} onCommit={(v) => updateOpening(o.id, { offset: v })} />
                        <button type="button" onClick={deleteSelection} className="mt-3 rounded-md border border-red-300 px-3 py-1 text-xs text-red-700 hover:bg-red-50">
                            Delete {o.kind}
                        </button>
                    </>
                );
            }
        }
 
        const doors = plan.openings.filter((o) => o.kind === "door").length;
        const windows = plan.openings.length - doors;
        return (
            <>
                <h3 className="text-sm font-bold">Floor plan</h3>
                <p className="mt-1 text-xs opacity-80">
                    {plan.walls.length} wall{plan.walls.length === 1 ? "" : "s"} · {fmt(totalLength)} in total
                    {doors > 0 && ` · ${doors} door${doors === 1 ? "" : "s"}`}
                    {windows > 0 && ` · ${windows} window${windows === 1 ? "" : "s"}`}
                </p>
                <p className="mt-3 text-xs opacity-70">
                    The middle of the grid is the centre of the 3D scene. Each grid square is 0.5 m. Choose <b>Select</b> and click a wall to change its length or height.
                </p>
            </>
        );
    };

    // render 
    const ghostPxMid = ghost ? (() => {
        const wall = plan.walls.find((w) => w.id === ghost.wallId);
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!geo) return null;
        return toPx({ x: geo.a.x + Math.cos(geo.angle) * ghost.offset, y: geo.a.y + Math.sin(geo.angle) * ghost.offset });
    })() : null;
 
    const hoveredWall = hoverWallId ? plan.walls.find((w) => w.id === hoverWallId) : undefined;
    const hoveredGeo = hoveredWall ? wallGeometry(plan, hoveredWall) : null;
 
    return (
        <div role="dialog" aria-modal="true" aria-label="Floor plan editor" className="fixed inset-0 z-110 flex flex-col bg-light-white font-dm text-dark-gray">
            {/* Toolbar */}
            <div className="flex-col flex-wrap items-center gap-2 overflow-x-auto border-b border-gray-300 bg-white px-3 py-2 text-xs">
                <div>
                    <button type="button" onClick={onClose} className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-100">
                        ← Back to 3D
                    </button>
    
                    <div role="group" aria-label="Tools" className="flex gap-1">
                        {TOOLS.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                aria-pressed={tool === t.id}
                                title={`${t.label} (${t.key})`}
                                onClick={() => chooseTool(t.id)}
                                className={`rounded-md border px-3 py-1 ${tool === t.id ? "border-dark-gray bg-dark-gray text-light-white" : "border-gray-300 hover:bg-gray-100"}`}
                            >
                                {t.label} <span className="opacity-60">{t.key}</span>
                            </button>
                        ))}
                    </div>
    
                    <div className="flex gap-1">
                        <button type="button" onClick={undo} disabled={past.length === 0} title="Undo (Ctrl+Z)" className="rounded-md border border-gray-300 px-2 py-1 hover:bg-gray-100 disabled:opacity-40">↶</button>
                        <button type="button" onClick={redo} disabled={future.length === 0} title="Redo (Ctrl+Shift+Z)" className="rounded-md border border-gray-300 px-2 py-1 hover:bg-gray-100 disabled:opacity-40">↷</button>
                    </div>
    
                    <label className="flex items-center gap-1">
                        Snap
                        <select
                            value={String(snapStep)}
                            onChange={(e) => setSnapStep(parseFloat(e.target.value))}
                            className="rounded-md border border-gray-300 bg-white px-1 py-1"
                        >
                            <option value="0.5">0.5 m</option>
                            <option value="0.25">0.25 m</option>
                            <option value="0.1">0.1 m</option>
                            <option value="0">Off</option>
                        </select>
                    </label>
    
                    <NumberField inline label="Wall height" value={defaultHeight} min={WALL_HEIGHT_LIMITS.min} max={WALL_HEIGHT_LIMITS.max} onCommit={changeDefaultHeight} />
    
                    <button type="button" onClick={clearAll} disabled={plan.walls.length === 0} className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-100 disabled:opacity-40">
                        Clear
                    </button>
                </div>
                
                <div>
                    {unbuilt && (
                        <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-amber-900">Changes not in 3D yet</span>
                    )}
                    <button
                        type="button"
                        onClick={handleBuild}
                        disabled={(!hasContent && builtIds.length === 0) || !manager}
                        className="rounded-md bg-dark-gray px-4 py-1.5 font-bold text-light-white disabled:opacity-40"
                    >
                        {builtIds.length > 0 ? "Update 3D" : "Build walls"}
                    </button>

                    <button
                        type="button"
                        onClick={handleBuild}
                        disabled={plan.walls.length === 0 || !manager}
                        className="rounded-md bg-dark-gray px-4 py-1.5 font-bold text-light-white disabled:opacity-40"
                    >
                        Build walls
                    </button>
                </div>
            </div>
 
            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                {/* Canvas */}
                <div
                    ref={containerRef}
                    className="relative min-h-0 flex-1 select-none overflow-hidden bg-white"
                    style={{ touchAction: "none", cursor: spaceHeld ? "grab" : tool === "select" ? "default" : "crosshair" }}
                >
                    <Stage
                        width={size.w}
                        height={size.h}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerLeave={handlePointerLeave}
                        onContextMenu={(e) => e.evt.preventDefault()}
                    >
                        <Layer listening={false}>
                            <Shape sceneFunc={minorGrid} stroke="#ececf0" strokeWidth={1} />
                            <Shape sceneFunc={majorGrid} stroke="#d4d4dc" strokeWidth={1} />
                            <Line points={[ox - 8, oy, ox + 8, oy]} stroke="#94a3b8" strokeWidth={1.5} />
                            <Line points={[ox, oy - 8, ox, oy + 8]} stroke="#94a3b8" strokeWidth={1.5} />
                        </Layer>
 
                        <Layer listening={false}>
                            {plan.zones.map((z) => {
                                const p = toPx({ x: z.x, y: z.y });
                                const selected = selection?.kind === "zone" && selection.id === z.id;
                                return (
                                    <Rect
                                        key={z.id}
                                        x={p.x}
                                        y={p.y}
                                        width={z.width * scale}
                                        height={z.depth * scale}
                                        fill={z.color}
                                        opacity={0.35}
                                        stroke={selected ? COLORS.selected : z.color}
                                        strokeWidth={selected ? 2.5 : 1.5}
                                        dash={[6, 4]}
                                    />
                                );
                            })}

                            {plan.walls.map((w) => {
                                const geo = wallGeometry(plan, w);
                                if (!geo) return null;
                                const a = toPx(geo.a);
                                const b = toPx(geo.b);
                                const occluder = w.type === "occluder";
                                const selected = selection?.kind === "wall" && selection.id === w.id;
                                return (
                                    <Line
                                        key={w.id}
                                        points={[a.x, a.y, b.x, b.y]}
                                        stroke={selected ? COLORS.selected : hoverWallId === w.id ? COLORS.wallHover : occluder ? COLORS.occluder : (w.color ?? COLORS.wall)}
                                        dash={occluder ? [10, 6] : undefined}
                                        strokeWidth={wallThicknessPx}
                                        lineCap="square"
                                    />
                                );
                            })}
                            {plan.openings.map((o) =>
                                openingShapes(o, { selected: selection?.kind === "opening" && selection.id === o.id })
                            )}
                            {plan.corners.map((c) => {
                                const p = toPx(c);
                                return <Circle key={c.id} x={p.x} y={p.y} radius={3} fill="#1e293b" />;
                            })}
                        </Layer>
 
                        <Layer listening={false}>
                            {zoneDraft && (() => {
                                const a = toPx(zoneDraft.start);
                                const b = toPx(zoneDraft.current);
                                return (
                                    <Rect
                                        x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)}
                                        width={Math.abs(a.x - b.x)} height={Math.abs(a.y - b.y)}
                                        fill={ZONE_DEFAULTS.color} opacity={0.3}
                                        stroke={COLORS.draft} strokeWidth={1.5} dash={[6, 4]}
                                    />
                                );
                            })()}
                            {draft && distance(draft.start, draft.current) > 1e-6 && (() => {
                                const a = toPx(draft.start);
                                const b = toPx(draft.current);
                                return <Line points={[a.x, a.y, b.x, b.y]} stroke={COLORS.draft} strokeWidth={wallThicknessPx} opacity={0.45} lineCap="square" />;
                            })()}
                            {tool === "wall" && cursor && (() => {
                                const p = toPx(cursor.snap);
                                return (
                                    <Circle
                                        x={p.x}
                                        y={p.y}
                                        radius={cursor.snap.cornerId ? 8 : 5}
                                        stroke={COLORS.draft}
                                        strokeWidth={2}
                                        fill={cursor.snap.cornerId ? COLORS.draft : undefined}
                                        opacity={0.8}
                                    />
                                );
                            })()}
                            {ghost && openingShapes({ id: "ghost", wallId: ghost.wallId, kind: ghost.kind, offset: ghost.offset, width: ghost.dims.width }, { ghost: true, ok: ghost.valid })}
                        </Layer>
                    </Stage>
 
                    {/* Length labels on every wall (HTML, so text stays crisp and can be styled) */}
                    {plan.walls.map((w) => {
                        const geo = wallGeometry(plan, w);
                        if (!geo || geo.length * PX_PER_METER < 36) return null;
                        const mid = toPx({ x: (geo.a.x + geo.b.x) / 2, y: (geo.a.y + geo.b.y) / 2 });
                        const nx = -Math.sin(geo.angle);
                        const ny = Math.cos(geo.angle);
                        const side = ny > 0 ? -1 : 1; // put the label on the upper side of the wall
                        const off = wallThicknessPx / 2 + 11;
                        let deg = (geo.angle * 180) / Math.PI;
                        if (deg > 90 || deg <= -90) deg += 180; // keep the text upright
                        const emphasised = (selection?.kind === "wall" && selection.id === w.id) || hoverWallId === w.id;
                        if (!geo || geo.length * scale < 36) return null;
                        return (
                            <div
                                key={`label-${w.id}`}
                                className={`pointer-events-none absolute whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] leading-none shadow-sm ${emphasised ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-gray-200 bg-white/90 text-gray-700"}`}
                                style={{ left: mid.x + nx * side * off, top: mid.y + ny * side * off, transform: `translate(-50%, -50%) rotate(${deg}deg)` }}
                            >
                                {fmt(geo.length)}
                            </div>
                        );
                    })}

                    {plan.zones.map((z) => {
                        const c = toPx({ x: z.x + z.width / 2, y: z.y + z.depth / 2 });
                        return (
                            <div
                                key={`zone-label-${z.id}`}
                                className="pointer-events-none absolute truncate rounded bg-white/80 px-1.5 py-0.5 text-center text-[11px] leading-none text-gray-800"
                                style={{ left: c.x, top: c.y, transform: "translate(-50%, -50%)", maxWidth: Math.max(z.width * scale - 4, 24) }}
                            >
                                {z.label || "Furniture"}
                            </div>
                        );
                    })}

                    {zoneDraft && (() => {
                        const w = Math.abs(zoneDraft.start.x - zoneDraft.current.x);
                        const d = Math.abs(zoneDraft.start.y - zoneDraft.current.y);
                        if (w < 0.01 && d < 0.01) return null;
                        const p = toPx(zoneDraft.current);
                        return <Tip x={p.x} y={p.y} area={size}><b>{fmt(w)}</b> × <b>{fmt(d)}</b></Tip>;
                    })()}
 
                    {/* Live measurement while drawing */}
                    {draft && draftLength >= 0.01 && (() => {
                        const p = toPx(draft.current);
                        return (
                            <Tip x={p.x} y={p.y} area={size}>
                                <b>{fmt(draftLength)}</b> · {draftAngle}°
                                {draft.current.cornerId && <span className="ml-1 opacity-60">corner</span>}
                            </Tip>
                        );
                    })()}
 
                    {/* Door / window placement */}
                    {ghost && cursor && ghostPxMid && (
                        <Tip x={ghostPxMid.x} y={ghostPxMid.y} area={size} tone={ghost.valid ? "ok" : "bad"}>
                            {ghost.valid ? (
                                <>
                                    <b>{ghost.kind === "door" ? "Door" : "Window"}</b> · {fmt(ghost.dims.width)} × {fmt(ghost.dims.height)}
                                    <br />
                                    {fmt(ghost.sFromCorner)} from the nearest corner
                                </>
                            ) : (
                                ghost.message
                            )}
                        </Tip>
                    )}
 
                    {/* Wall details on hover (Select tool) */}
                    {tool === "select" && hoveredWall && hoveredGeo && cursor && (
                        <Tip x={cursor.px.x} y={cursor.px.y} area={size}>
                            <b>{fmt(hoveredGeo.length)}</b> long · {fmt(effectiveHeight(hoveredWall, defaultHeight))} high
                        </Tip>
                    )}

                    <div data-zoom-ui className="absolute right-2 top-2 z-20 flex items-center overflow-hidden rounded-md border border-gray-300 bg-white/95 text-xs shadow">
                        <button
                            type="button"
                            aria-label="Zoom out"
                            title="Zoom out (-)"
                            onClick={() => zoomBy(1 / ZOOM_STEP)}
                            disabled={view.zoom <= ZOOM_MIN + 1e-6}
                            className="px-2.5 py-1.5 hover:bg-gray-100 disabled:opacity-40"
                        >
                            −
                        </button>
                        <button
                            type="button"
                            title="Fit the plan to the screen (0)"
                            onClick={fitToContent}
                            className="min-w-12 border-x border-gray-300 px-2 py-1.5 tabular-nums hover:bg-gray-100"
                        >
                            {Math.round(view.zoom * 100)}%
                        </button>
                        <button
                            type="button"
                            aria-label="Zoom in"
                            title="Zoom in (+)"
                            onClick={() => zoomBy(ZOOM_STEP)}
                            disabled={view.zoom >= ZOOM_MAX - 1e-6}
                            className="px-2.5 py-1.5 hover:bg-gray-100 disabled:opacity-40"
                        >
                            +
                        </button>
                    </div>
 
                    {notice && (
                        <div role="status" className="absolute left-1/2 top-2 z-30 max-w-[90%] -translate-x-1/2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 shadow">
                            {notice}
                        </div>
                    )}
 
                    <p className="pointer-events-none absolute bottom-2 left-2 right-2 rounded bg-white/85 px-2 py-1 text-[11px] text-gray-600">
                        {hint}
                    </p>
                </div>
 
                {/* Inspector: side panel on wide screens, bottom sheet on phones */}
                <aside className="max-h-[40%] w-full shrink-0 overflow-y-auto border-t border-gray-300 bg-gray-50 p-3 text-sm md:max-h-none md:w-72 md:border-l md:border-t-0">
                    {renderInspector()}
                </aside>
            </div>
        </div>
    );
}