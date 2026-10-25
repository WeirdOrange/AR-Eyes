import { useMemo } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import { ChangeColorCommand } from "../Command";
import { canEdit, getMeta } from "../SceneObject";
import { getPrimitiveColor } from "../ObjectColor";
import { ColorField } from "./ColorField";

export const ColorProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((s) => s.selectedMeshId);
    const revision = useEditorStore((s) => s.revision);
    const node = useMemo(
        () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
        [manager, selectedMeshId, revision]
    );

    if (!manager || !node || getMeta(node)?.kind !== "primitive") return null;

    return (
        <div className="property-content-2 grid grid-cols-3">
            <div className="col-span-3 relative flex items-center pl-2 pr-2 mt-2 -mb-1">
                <div className="grow border-t text-text"></div>
                <span className="shrink mx-4 text-text font-afacad">Colour</span>
                <div className="grow border-t text-text"></div>
            </div>
            <ColorField
                label="Colour"
                value={getPrimitiveColor(node) ?? "#ffffff"}
                disabled={!canEdit(manager.mode, node)}
                onCommit={(hex) => UseHistoryStore.getState().executeCommand(new ChangeColorCommand(node.id, hex), manager)}
            />
        </div>
    );
};