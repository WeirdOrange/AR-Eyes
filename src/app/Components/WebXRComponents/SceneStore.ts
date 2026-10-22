import { create } from "zustand"
import type { InputCommand } from "./Command";
import type { SceneManager } from "./SceneManager";

// Features that will be used

export interface Viewpoint {
    id: string;
    name: string;
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
}

interface ViewpointState {
    viewpoints: Viewpoint[];
    startId: string | null;
    setAll: (viewpoints: Viewpoint[], startId: string | null) => void; // loading: no save
    add: (vp: Viewpoint) => void;
    update: (id: string, patch: Partial<Omit<Viewpoint, "id">>) => void;
    remove: (id: string) => void;
    setStart: (id: string | null) => void;
    reset: () => void;
}

const bump = () => useEditorStore.getState().bumpRevision();

export const useViewPointStore = create<ViewpointState>((set) => ({
    viewpoints: [],
    startId: null,

    setAll: (viewpoints, startId) => set({ viewpoints, startId }),
    add: (vp) => {
        set((s) => ({ viewpoints: [...s.viewpoints, vp], startId: s.startId ?? vp.id }));
        bump();
    },
    update: (id, patch) => {
        set((s) => ({ viewpoints: s.viewpoints.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
        bump();
    },
    remove: (id) => {
        set((s) => ({
            viewpoints: s.viewpoints.filter((v) => v.id !== id),
            startId: s.startId === id ? null : s.startId,
        }));
        bump();
    },
    setStart: (id) => {
        set({ startId: id });
        bump();
    },
    reset: () => set({ viewpoints: [], startId: null }),
}))

interface EditorState {
    selectedMeshId: string | null;
    setSelectedMeshId: (id: string | null) => void;

    revision: number;
    bumpRevision: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
    selectedMeshId: null,
    setSelectedMeshId: (id) => set({ selectedMeshId: id }),

    revision: 0,
    bumpRevision: () => set((state) => ({revision: state.revision + 1})),
}))

// Scene Tools
interface SceneStore {
    sceneTool: 'rotate' | 'position' | 'scale' | 'none';
    setSelectedTool: (tool: 'rotate' | 'position' | 'scale' | 'none') => void;
}

export const useSceneStore = create<SceneStore>((set) => ({
    sceneTool: "none",
    setSelectedTool: (tool) => set({ sceneTool: tool }),
}))

// Mesh Count Store
interface MeshCountStore {
    meshCount: number;
    setMeshCount: (meshCount: number) => void;
}

export const useMeshCountStore = create<MeshCountStore>((set) => ({
    meshCount: 0,
    setMeshCount: (tool) => set({ meshCount: tool }),
}));

// History State
interface HistoryState {
    prev: InputCommand[];
    next: InputCommand[];
    scenetool: string;

    executeCommand: (command: InputCommand, manager: SceneManager) => void;
    undo: (manager: SceneManager) => void;
    redo: (manager: SceneManager) => void;
    clearHistory: () => void;
}

export const UseHistoryStore = create<HistoryState>((set, get) => ({
    prev: [],
    next: [],
    scenetool: "",

    executeCommand: (command, manager) => {
        if (manager.mode !== "edit") return;
        command.execute(manager);

        set((state) => ({
            prev: [...state.prev, command],
            next: [],
        }));
        useEditorStore.getState().bumpRevision();
    },

    undo: (manager) => {
        if (manager.mode !== "edit") return;
        const {prev, next} = get();
        if ( prev.length === 0 ) return;

        const prevCommand = prev[prev.length-1];
        prevCommand.undo(manager);

        set({
            prev: prev.slice(0,-1),
            next: [prevCommand, ...next],
        });
        useEditorStore.getState().bumpRevision();
    },

    redo: (manager) => {
        if (manager.mode !== "edit") return;
        const {prev, next} = get();
        if ( next.length === 0 ) return console.log("Nothing to redo here");

        const nextCommand = next[0];
        nextCommand.execute(manager);

        set({
            prev: [...prev, nextCommand],
            next: next.slice(1),
        });
        useEditorStore.getState().bumpRevision();
    },

    clearHistory: () => set({prev: [], next: []}),
}));

export type Visibility = "private" | "whitelist" | "link" | "public";
export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface OwnerProfile {
    name: string;
    avatarUrl: string | null;
}

interface SceneMetaData {
    title: string;
    description: string;
    visibility: Visibility;
    ownerId: string | null;
    owner: OwnerProfile | null;
    canSave: boolean;
    saveStatus: SaveStatus;
    lastSavedAt: number | null;
}

interface SceneMetaState extends SceneMetaData {
    setMeta: (patch: Partial<SceneMetaData>) => void;
    reset: () => void;
}

const initialMeta: SceneMetaData = {
    title: "Untitled Scene",
    description: "",
    visibility: "private",
    ownerId: null,
    owner: null,
    canSave: false,
    saveStatus: "idle",
    lastSavedAt: null,
}

export const useSceneMetaStore = create<SceneMetaState>((set) => ({
    ...initialMeta,
    setMeta: (patch) => set(patch),
    reset: () => set(initialMeta),
}))