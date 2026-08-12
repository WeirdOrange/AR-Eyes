import { create } from "zustand"

// Features that will be used
interface EditorState {
    selectedMeshId: string | null;
    setSelectedMeshId: (id:string | null) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
    selectedMeshId: null,
    setSelectedMeshId: (id) => set({ selectedMeshId: id }),
}))