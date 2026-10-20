import { useEffect, useRef } from "react";
import type { SceneManager } from "./SceneManager";
import { isSceneAction, performSceneAction } from "./SceneActions";
import { useSettingsStore } from "./SettingsStore";
import { actionForCombo, eventToCombo } from "./Shortcuts";

interface UseSceneShortcutsOptions {
    manager: SceneManager | null;
    userId: string | null;
    // false while a dialog or the floor plan editor is open: typing there must not trigger scene actions
    enabled: boolean;
    // false until the scene has finished loading
    sceneActionsEnabled: boolean;
    onToggleFloorPlan: () => void;
    onOpenSettings: () => void;
}

// Keys that are fine to hold down; everything else fires once per press (holding Delete shouldn't wipe the scene)
const REPEATABLE = new Set(["undo", "redo"]);

const isTypingTarget = (target: EventTarget | null) => {
    const el = target as HTMLElement | null;
    return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

/** Runs the scene-builder shortcuts from the user's bindings (Settings -> Shortcuts). */
export function useSceneShortcuts({ manager, userId, enabled, sceneActionsEnabled, onToggleFloorPlan, onOpenSettings }: UseSceneShortcutsOptions) {
    const bindings = useSettingsStore((state) => state.shortcuts);

    // The listener is attached once per binding change; it reads everything else from here,
    // so it never has to be re-attached just because a callback changed.
    const latest = useRef({ manager, userId, sceneActionsEnabled, onToggleFloorPlan, onOpenSettings });
    useEffect(() => {
        latest.current = { manager, userId, sceneActionsEnabled, onToggleFloorPlan, onOpenSettings };
    });

    useEffect(() => {
        if (!enabled) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.defaultPrevented || isTypingTarget(e.target)) return;

            const combo = eventToCombo(e);
            if (!combo) return;
            const action = actionForCombo(combo, bindings);
            if (!action) return; // not ours: leave the key alone (the browser and camera still get it)

            const current = latest.current;

            if (action === "openSettings") {
                e.preventDefault();
                current.onOpenSettings();
                return;
            }
            if (action === "toggleFloorPlan") {
                if (!current.sceneActionsEnabled) return;
                e.preventDefault();
                if (!e.repeat) current.onToggleFloorPlan();
                return;
            }

            if (!isSceneAction(action) || !current.sceneActionsEnabled) return;
            if (!current.manager || current.manager.mode !== "edit") return;

            e.preventDefault();
            if (e.repeat && !REPEATABLE.has(action)) return;
            performSceneAction(action, current.manager, current.userId);
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [enabled, bindings]);
}