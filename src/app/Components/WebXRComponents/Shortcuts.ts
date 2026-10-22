// "mod" means Ctrl (Windows/Linux) or Cmd (Mac). 

export type SceneActionId =
    | "undo" | "redo"
    | "select" | "move" | "rotate" | "scale"
    | "lock" | "delete" | "addBox"
    | "toggleFloorPlan" | "openSettings";

export interface ActionDef {
    id: SceneActionId;
    label: string;
    group: "History" | "Tools" | "Objects" | "Editor";
    default: string;
}

export const ACTIONS: ActionDef[] = [
    { id: "undo", label: "Undo", group: "History", default: "mod+z" },
    { id: "redo", label: "Redo", group: "History", default: "mod+shift+z" },
    // Number keys on purpose: W A S D already walk the camera, so letters like S (scale) or W would clash.
    { id: "select", label: "Select", group: "Tools", default: "1" },
    { id: "move", label: "Move", group: "Tools", default: "2" },
    { id: "rotate", label: "Rotate", group: "Tools", default: "3" },
    { id: "scale", label: "Resize", group: "Tools", default: "4" },
    { id: "lock", label: "Lock / unlock selection", group: "Objects", default: "l" },
    { id: "delete", label: "Delete selection", group: "Objects", default: "delete" },
    { id: "addBox", label: "Add a box", group: "Objects", default: "b" },
    { id: "toggleFloorPlan", label: "Open the floor plan editor", group: "Editor", default: "f" },
    { id: "openSettings", label: "Open settings", group: "Editor", default: "mod+," },
];

export const DEFAULT_SHORTCUTS = Object.fromEntries(ACTIONS.map((a) => [a.id, a.default])) as Record<SceneActionId, string>;

/**
 * Extra keys that work even though they aren't shown in the settings: Ctrl+Y also redoes and
 * Backspace also deletes. They only apply while the user has not bound that combo to something else.
 */
export const FIXED_ALIASES: Record<string, SceneActionId> = {
    "mod+y": "redo",
    "backspace": "delete",
};

// Keys the free camera uses to walk around. If your BBLCamera uses other keys, change this list.
const CAMERA_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);

// Combos the browser keeps for itself (some can't even be intercepted), so offering them would be a lie.
const BROWSER_RESERVED = new Set([
    "mod+r", "mod+w", "mod+t", "mod+n", "mod+l", "mod+q", "mod+tab", "mod+shift+i", "mod+shift+n",
    "f5", "f11", "f12", "tab", "escape",
]);

const MODIFIER_KEYS = new Set(["control", "shift", "alt", "meta", "altgraph", "os"]);

const KEY_NAMES: Record<string, string> = {
    " ": "space",
    "+": "plus",
    "esc": "escape",
};

/** Turns a key press into a combo string, or null for a lone modifier (Ctrl, Shift...) still being held. */
export function eventToCombo(e: KeyboardEvent): string | null {
    const raw = e.key;
    if (!raw || MODIFIER_KEYS.has(raw.toLowerCase())) return null;

    const key = KEY_NAMES[raw] ?? raw.toLowerCase();
    const parts: string[] = [];
    if (e.ctrlKey || e.metaKey) parts.push("mod");
    if (e.altKey) parts.push("alt");

    // Shift matters for letters and named keys (Shift+Z, Shift+Delete). For symbols the key already
    // carries it ("?" is Shift+/ on a US keyboard), so adding "shift" would make it layout-dependent.
    const isLetterOrNamed = key.length > 1 || key.toLowerCase() !== key.toUpperCase();
    if (e.shiftKey && isLetterOrNamed) parts.push("shift");

    parts.push(key);
    return parts.join("+");
}

const isMac = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

const DISPLAY: Record<string, string> = {
    space: "Space", plus: "+", escape: "Esc", delete: "Del", backspace: "Backspace", enter: "Enter",
    arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→",
};

/** "mod+shift+z" -> "Ctrl+Shift+Z" (or "⌘⇧Z" on a Mac). Empty = "Not set". */
export function formatCombo(combo: string): string {
    if (!combo) return "Not set";
    const tokens = combo.split("+").filter(Boolean);
    // "mod++" would split into ["mod"], so a trailing "+" key arrives as the token "plus" (see KEY_NAMES)
    const shown = tokens.map((t) => {
        if (t === "mod") return isMac ? "⌘" : "Ctrl";
        if (t === "alt") return isMac ? "⌥" : "Alt";
        if (t === "shift") return isMac ? "⇧" : "Shift";
        return DISPLAY[t] ?? (t.length === 1 ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1));
    });
    return shown.join(isMac ? "" : "+");
}

/** A reason this combo can't be used, or null if it's fine. */
export function validateCombo(combo: string): string | null {
    if (!combo) return null;
    const tokens = combo.split("+");
    const key = tokens[tokens.length - 1];
    const hasModifier = tokens.length > 1;

    if (BROWSER_RESERVED.has(combo)) return `${formatCombo(combo)} is used by the browser.`;
    if (!hasModifier && CAMERA_KEYS.has(key)) return `${formatCombo(combo)} moves the camera. Pick another key.`;
    return null;
}

/** Which action (if any) a pressed combo triggers. The user's own bindings win over the built-in aliases. */
export function actionForCombo(combo: string, bindings: Record<SceneActionId, string>): SceneActionId | null {
    for (const action of ACTIONS) {
        if (bindings[action.id] && bindings[action.id] === combo) return action.id;
    }
    return FIXED_ALIASES[combo] ?? null;
}