import { Circle, Group, Layer, Line, Rect, Shape, Stage } from "react-konva";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { v4 as uuidv4 } from "uuid";
import type { Context } from "konva/lib/Context";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Shape as KonvaShape } from "konva/lib/Shape";
import type { SceneManager } from "../WebXRComponents/SceneManager";
import { extrudeFloorPlan } from "./ExtrudeWall";
import {
    DEFAULT_WALL_HEIGHT,
    EMPTY_PLAN,
    MIN_WALL_LENGTH,
    OPENING_DEFAULTS,
    OPENING_MARGIN,
    PX_PER_METER,
    WALL_HEIGHT_LIMITS,
    WALL_THICKNESS,
    distance,
    effectiveHeight,
    firstOpeningProblem,
    projectOnWall,
    validateOpening,
    wallGeometry,
    type Corner,
    type FloorPlan,
    type Opening,
    type OpeningKind,
    type Point,
    type Wall,
} from "./FloorPlanTypes";

// The old module exported these types; keep exporting them so files that import from here keep working.
// (NOTE: coordinates are now metres relative to the plan origin, no longer canvas pixels.)
export type { Point, Corner, Wall, Opening } from "./FloorPlanTypes";

// ---- tunables ------------------------------------------------------------------
const SNAP_CORNER_M = 0.25;  // a new point this close to a corner snaps onto it
const HIT_WALL_M = 0.3;      // how close the pointer must be to a wall to target it
const CLICK_DRAG_PX = 4;     // movement beyond this turns a click into a drag

const COLORS = {
    wall: "#475569",
    wallHover: "#64748b",
    selected: "#6366f1",
    draft: "#6366f1",
    door: "#a16207",
    window: "#0ea5e9",
    ok: "#16a34a",
    bad: "#dc2626",
};

type Tool = "select" | "wall" | "door" | "window";

const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
    { id: "select", label: "Select", key: "1", hint: "Click a wall, door or window to edit it. Delete removes it." },
    { id: "wall", label: "Wall", key: "2", hint: "Drag to draw a wall, or click to start and click again to keep going. Shift locks the angle. Esc or Enter finishes." },
    { id: "door", label: "Door", key: "3", hint: "Move over a wall and click to place a door." },
    { id: "window", label: "Window", key: "4", hint: "Move over a wall and click to place a window." },
];

type Selection = { kind: "wall" | "opening"; id: string } | null;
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

// ---- small helpers -------------------------------------------------------------
const round = (v: number, step: number) => (step > 0 ? Math.round(v / step) * step : v);
const fmt = (m: number) => `${m.toFixed(2)} m`;
const isTypingTarget = (t: EventTarget | null) => {
    const el = t as HTMLElement | null;
    return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

// One Konva Shape draws every grid line of a kind (minor = every 0.5 m, major = every 1 m).
// Memoised by size so it is not redrawn on every pointer move.
function makeGridDrawer(w: number, h: number, major: boolean) {
    const step = PX_PER_METER / 2;
    const ox = w / 2;
    const oy = h / 2;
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

// ---- tooltip + number field ----------------------------------------------------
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

// Shows a value in metres; commits on blur / Enter; Esc reverts. `onCommit` returns an error message to reject the change.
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

// ---- the editor ----------------------------------------------------------------
interface FloorPlanEditorProps {
    manager: SceneManager | null;
    onClose: () => void;
    userId?: string | null;
}

export default function FloorPlanEditor({ manager, onClose, userId }: FloorPlanEditorProps) {
    const [plan, setPlan] = useState<FloorPlan>(EMPTY_PLAN);
    const [past, setPast] = useState<FloorPlan[]>([]);
    const [future, setFuture] = useState<FloorPlan[]>([]);
    const [tool, setTool] = useState<Tool>("wall");
    const [defaultHeight, setDefaultHeight] = useState(DEFAULT_WALL_HEIGHT);
    const [snapStep, setSnapStep] = useState(0.1);
    const [selection, setSelection] = useState<Selection>(null);
    const [draft, setDraftState] = useState<Draft | null>(null);
    const [cursor, setCursor] = useState<{ px: Point; snap: DraftPoint } | null>(null);
    const [ghost, setGhost] = useState<OpeningGhost | null>(null);
    const [hoverWallId, setHoverWallId] = useState<string | null>(null);
    const [size, setSize] = useState({ w: 800, h: 500 });
    const [notice, setNotice] = useState<string | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const draftRef = useRef<Draft | null>(null);
    const lastPointer = useRef<Point | null>(null);

    // The draft lives in a ref too, so pointer handlers always read the latest value.
    const setDraft = (d: Draft | null) => {
        draftRef.current = d;
        setDraftState(d);
    };

    // The stage follows its container (it used to be a fixed 70% of the window, measured once).
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) => {
            setSize({ w: Math.max(Math.floor(entry.contentRect.width), 200), h: Math.max(Math.floor(entry.contentRect.height), 200) });
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Plan origin = middle of the canvas.
    const ox = size.w / 2;
    const oy = size.h / 2;
    const toPx = (p: Point): Point => ({ x: ox + p.x * PX_PER_METER, y: oy + p.y * PX_PER_METER });
    const toPlan = (px: Point): Point => ({ x: (px.x - ox) / PX_PER_METER, y: (px.y - oy) / PX_PER_METER });

    const minorGrid = useMemo(() => makeGridDrawer(size.w, size.h, false), [size.w, size.h]);
    const majorGrid = useMemo(() => makeGridDrawer(size.w, size.h, true), [size.w, size.h]);

    // ---- history (undo / redo of plan edits) ----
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

    // ---- snapping ----
    const nearestCorner = (p: Point): Corner | null => {
        let best: Corner | null = null;
        let bestDist = SNAP_CORNER_M;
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

    // `constrain` (Shift) locks the direction to 15° steps and snaps the LENGTH instead of x / y.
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

    // ---- editing operations ----
    // Adds a wall between two points (creating or reusing corners). Returns the end point so a chain can continue from it.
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
        if (selection.kind === "opening") {
            commit({ ...plan, openings: plan.openings.filter((o) => o.id !== selection.id) });
        } else {
            const walls = plan.walls.filter((w) => w.id !== selection.id);
            const used = new Set(walls.flatMap((w) => [w.startCornerId, w.endCornerId]));
            commit({
                corners: plan.corners.filter((c) => used.has(c.id)), // drop corners nothing uses any more
                walls,
                openings: plan.openings.filter((o) => o.wallId !== selection.id),
            });
        }
        setSelection(null);
    };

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

    // ---- hit testing (done by hand, so touch behaves exactly like the mouse) ----
    const hitTest = (p: Point): Selection => {
        for (const o of plan.openings) {
            const wall = plan.walls.find((w) => w.id === o.wallId);
            const geo = wall ? wallGeometry(plan, wall) : null;
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (Math.abs(pr.s - o.offset) <= o.width / 2 + 0.05 && pr.dist <= WALL_THICKNESS / 2 + 0.15) {
                return { kind: "opening", id: o.id };
            }
        }
        let best: { id: string; dist: number } | null = null;
        for (const w of plan.walls) {
            const geo = wallGeometry(plan, w);
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (pr.dist <= HIT_WALL_M && (!best || pr.dist < best.dist)) best = { id: w.id, dist: pr.dist };
        }
        return best ? { kind: "wall", id: best.id } : null;
    };

    // A door / window sliding along the nearest wall, snapped to 5 cm, always kept inside the wall when it can fit.
    const previewOpening = (kind: OpeningKind, p: Point): OpeningGhost | null => {
        let best: { wall: Wall; length: number; s: number; dist: number } | null = null;
        for (const wall of plan.walls) {
            const geo = wallGeometry(plan, wall);
            if (!geo) continue;
            const pr = projectOnWall(p, geo);
            if (pr.dist < HIT_WALL_M && (!best || pr.dist < best.dist)) best = { wall, length: geo.length, s: pr.s, dist: pr.dist };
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

    // ---- pointer handling ----
    const pointerInfo = (e: KonvaEventObject<PointerEvent>) => {
        const pos = e.target.getStage()?.getPointerPosition() ?? lastPointer.current;
        if (!pos) return null;
        lastPointer.current = pos;
        return { px: pos, p: toPlan(pos), shift: e.evt.shiftKey };
    };

    const cancelDraft = () => setDraft(null);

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

    // Releasing the button: a drag finishes the wall; a click without movement switches to click-to-place.
    const finishDrag = () => {
        const d = draftRef.current;
        if (!d || d.mode !== "drag") return;
        if (d.moved) {
            addWall(d.start, d.current);
            setDraft(null);
        } else {
            setDraft({ ...d, mode: "click" });
        }
    };
    // Listening on window also catches a release outside the canvas. Safe to run twice: the draft is
    // consumed by the first call, so a second one finds nothing to do.
    const finishDragRef = useRef(finishDrag);
    useEffect(() => { finishDragRef.current = finishDrag; });
    useEffect(() => {
        const up = () => finishDragRef.current();
        window.addEventListener("pointerup", up);
        return () => window.removeEventListener("pointerup", up);
    }, []);

    // ---- keyboard (fixed keys; the scene-builder shortcuts are paused while this editor is open) ----
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (isTypingTarget(e.target)) return;
            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();

            if (mod && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
            if (mod && key === "y") { e.preventDefault(); redo(); return; }
            if (mod || e.altKey) return;

            if (key === "escape") { if (draftRef.current) cancelDraft(); else setSelection(null); return; }
            if (key === "enter") { cancelDraft(); return; } // finish a chain of walls
            if ((key === "delete" || key === "backspace") && selection) { e.preventDefault(); deleteSelection(); return; }
            const picked = TOOLS.find((t) => t.key === key);
            if (picked) chooseTool(picked.id);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    // ---- build / close ----
    const handleBuild = () => {
        const count = extrudeFloorPlan(manager, plan, defaultHeight, userId);
        if (count === 0) { setNotice("Draw at least one wall first."); return; }
        onClose();
    };

    const requestClose = () => {
        if (plan.walls.length > 0 && !window.confirm("Discard this floor plan? Its walls haven't been built yet.")) return;
        onClose();
    };

    const clearAll = () => {
        if (plan.walls.length === 0) return;
        if (!window.confirm("Remove everything from this floor plan?")) return;
        commit(EMPTY_PLAN);
        setSelection(null);
        setDraft(null);
    };

    // ---- derived values for drawing ----
    const wallThicknessPx = WALL_THICKNESS * PX_PER_METER;
    const totalLength = plan.walls.reduce((sum, w) => sum + (wallGeometry(plan, w)?.length ?? 0), 0);
    const hint = TOOLS.find((t) => t.id === tool)?.hint ?? "";
    const draftLength = draft ? distance(draft.start, draft.current) : 0;
    const draftAngle = draft
        ? Math.round((((-Math.atan2(draft.current.y - draft.start.y, draft.current.x - draft.start.x) * 180) / Math.PI) + 360) % 360)
        : 0;

    // A door / window as Konva shapes, in the wall's own coordinates (x runs along the wall from its start).
    const openingShapes = (
        o: { id: string; wallId: string; kind: OpeningKind; offset: number; width: number },
        style: { selected?: boolean; ghost?: boolean; ok?: boolean }
    ) => {
        const wall = plan.walls.find((w) => w.id === o.wallId);
        const geo = wall ? wallGeometry(plan, wall) : null;
        if (!geo) return null;

        const a = toPx(geo.a);
        const t = wallThicknessPx;
        const x0 = (o.offset - o.width / 2) * PX_PER_METER;
        const w = o.width * PX_PER_METER;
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

    // ---- inspector (right panel / bottom sheet) ----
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

    // ---- render ----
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
            <div className="flex flex-wrap items-center gap-2 overflow-x-auto border-b border-gray-300 bg-white px-3 py-2 text-xs">
                <button type="button" onClick={requestClose} className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-100">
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

                <div className="ml-auto" />
                <button
                    type="button"
                    onClick={handleBuild}
                    disabled={plan.walls.length === 0 || !manager}
                    className="rounded-md bg-dark-gray px-4 py-1.5 font-bold text-light-white disabled:opacity-40"
                >
                    Build walls
                </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                {/* Canvas */}
                <div
                    ref={containerRef}
                    className="relative min-h-0 flex-1 select-none overflow-hidden bg-white"
                    style={{ touchAction: "none", cursor: tool === "select" ? "default" : "crosshair" }}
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
                            {plan.walls.map((w) => {
                                const geo = wallGeometry(plan, w);
                                if (!geo) return null;
                                const a = toPx(geo.a);
                                const b = toPx(geo.b);
                                const selected = selection?.kind === "wall" && selection.id === w.id;
                                return (
                                    <Line
                                        key={w.id}
                                        points={[a.x, a.y, b.x, b.y]}
                                        stroke={selected ? COLORS.selected : hoverWallId === w.id ? COLORS.wallHover : COLORS.wall}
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