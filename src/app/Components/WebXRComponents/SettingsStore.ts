import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ACTIONS, DEFAULT_SHORTCUTS, type SceneActionId } from "./Shortcuts";

export interface CameraSettings {
    lookSensitivity: number; // how fast the view turns (mouse and touch)
    moveSpeed: number;       // how fast the camera moves
}

export const CAMERA_LIMITS = {
    lookSensitivity: { min: 0.25, max: 3, step: 0.05 },
    moveSpeed: { min: 0.25, max: 4, step: 0.05 },
};

export const DEFAULT_CAMERA: CameraSettings = { lookSensitivity: 1, moveSpeed: 1 };

const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(Math.max(v, lo), hi) : fallback;

interface SettingsState {
    camera: CameraSettings;
    shortcuts: Record<SceneActionId, string>; // "" = not assigned

    setCamera: (patch: Partial<CameraSettings>) => void;
    /** Binds a combo to an action. If another action had it, that one is unassigned and returned. */
    setShortcut: (id: SceneActionId, combo: string) => SceneActionId | null;
    resetCamera: () => void;
    resetShortcuts: () => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set, get) => ({
            camera: DEFAULT_CAMERA,
            shortcuts: DEFAULT_SHORTCUTS,

            setCamera: (patch) =>
                set((state) => ({
                    camera: {
                        lookSensitivity: clamp(patch.lookSensitivity ?? state.camera.lookSensitivity, CAMERA_LIMITS.lookSensitivity.min, CAMERA_LIMITS.lookSensitivity.max, 1),
                        moveSpeed: clamp(patch.moveSpeed ?? state.camera.moveSpeed, CAMERA_LIMITS.moveSpeed.min, CAMERA_LIMITS.moveSpeed.max, 1),
                    },
                })),

            setShortcut: (id, combo) => {
                const current = get().shortcuts;
                const displaced = combo
                    ? (ACTIONS.find((a) => a.id !== id && current[a.id] === combo)?.id ?? null)
                    : null;

                set({
                    shortcuts: {
                        ...current,
                        ...(displaced ? { [displaced]: "" } : {}),
                        [id]: combo,
                    },
                });
                return displaced;
            },

            resetCamera: () => set({ camera: DEFAULT_CAMERA }),
            resetShortcuts: () => set({ shortcuts: DEFAULT_SHORTCUTS }),
        }),
        {
            name: "areyes-settings",
            version: 1,
            // Only data is stored, never the functions
            partialize: (state) => ({ camera: state.camera, shortcuts: state.shortcuts }),
            // Saved data can be old (before a shortcut existed) or edited by hand: fill gaps with defaults, clamp numbers.
            merge: (persisted, current) => {
                const saved = (persisted ?? {}) as Partial<Pick<SettingsState, "camera" | "shortcuts">>;
                const shortcuts = { ...current.shortcuts };
                for (const action of ACTIONS) {
                    const value = saved.shortcuts?.[action.id];
                    if (typeof value === "string") shortcuts[action.id] = value;
                }
                return {
                    ...current,
                    shortcuts,
                    camera: {
                        lookSensitivity: clamp(saved.camera?.lookSensitivity, CAMERA_LIMITS.lookSensitivity.min, CAMERA_LIMITS.lookSensitivity.max, 1),
                        moveSpeed: clamp(saved.camera?.moveSpeed, CAMERA_LIMITS.moveSpeed.min, CAMERA_LIMITS.moveSpeed.max, 1),
                    },
                };
            },
        }
    )
);