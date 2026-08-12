import type { AbstractMesh } from "@babylonjs/core";
import { create } from "zustand"

// Features that will be used
interface EditorState {
    selectedMesh: AbstractMesh | null;
    setSelectedMesh: (mesh: AbstractMesh | null) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
    selectedMesh: null,
    setSelectedMesh: (mesh) => set({ selectedMesh: mesh }),
}))