import { create } from "zustand"
import type { InputCommand } from "./Command";
import type { SceneManager } from "./SceneManager";

// Features that will be used
interface EditorState {
    selectedMeshId: string | null;
    setSelectedMeshId: (id: string | null) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
    selectedMeshId: null,
    setSelectedMeshId: (id) => set({ selectedMeshId: id }),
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
interface WallCountStore {
    wallCount: number;
    setWallCount: (wallCount: number) => void;
}

export const useWallCountStore = create<WallCountStore>((set) => ({
    wallCount: 0,
    setWallCount: (tool) => set({ wallCount: tool }),
}));

// History State
interface HistoryState {
    prev: InputCommand[];
    next: InputCommand[];
    scenetool: string;

    executeCommand: (command: InputCommand, manager: SceneManager) => void;
    undo: (manager: SceneManager) => void;
    redo: (manager: SceneManager) => void;
}

export const UseHistoryStore = create<HistoryState>((set, get) => ({
    prev: [],
    next: [],
    scenetool: "",

    executeCommand: (command, manager) => {
        command.execute(manager);

        set((state) => ({
            prev: [...state.prev, command],
            next: [],
        }));
    },

    undo: (manager) => {
        const {prev, next} = get();
        if ( prev.length === 0 ) return;

        const prevCommand = prev[prev.length-1];
        prevCommand.undo(manager);

        set({
            prev: prev.slice(0,-1),
            next: [prevCommand, ...next],
        });
    },

    redo: (manager) => {
        const {prev, next} = get();
        if ( next.length === 0 ) return console.log("Nothing to redo here");

        const nextCommand = next[0];
        nextCommand.execute(manager);

        set({
            prev: [...prev, nextCommand],
            next: next.slice(1),
        });
    },
}));