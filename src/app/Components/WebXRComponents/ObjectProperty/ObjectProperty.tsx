import { useMemo } from "react";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import type { SceneManager } from "../SceneManager";
import { LockMeshCommand, RemoveMeshObjCommand } from "../Command";
import { getMeta } from "../SceneObject";

import { Mesh1LayoutProperty } from "./Mesh1Layout";
import { Mesh2AppearanceProperty } from "./Mesh2Size";
import { ObjectInfoSheet } from "../ObjectInfoSheet";
import { WallProperty } from "../../FloorPlanner/WallProperty";
import { ColorProperty } from "./ColorProperty";

export type SceneComponentProp = {
  manager: SceneManager | null;
};

export default function ShowObjectProperty({ manager }: SceneComponentProp) {
  const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
  const revision = useEditorStore((state) => state.revision);
  const executeCommand = UseHistoryStore((state) => state.executeCommand);

  const node = useMemo(
    () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
    [manager, selectedMeshId, revision]
  );

  if (!manager || !selectedMeshId || !node) return null;

  if (manager.mode === "view") {
    return <ObjectInfoSheet manager={manager} nodeId={selectedMeshId} />;
  }

  const meta = getMeta(node);
  const locked = !!meta?.locked;
  const isWall = meta?.shape === "wall";

  const handleToggleLock = () => {
    executeCommand(new LockMeshCommand(selectedMeshId, !locked), manager);
  };

  const handleDeleteMesh = () => {
    if (locked) return;
    executeCommand(new RemoveMeshObjCommand(selectedMeshId), manager);
  };

  return (
    <div className="absolute flex flex-col z-100 w-1/3 md:w-1/5 max-h-[96%] right-4 top-16 bg-light-white overflow-hidden rounded-xl text-dark-gray">
      <h2 className="pt-3 font-afacad">Properties</h2>
      <div className="flex flex-col gap-2 text-sm overflow-y-auto overflow-x-hidden
        [&::-webkit-scrollbar]:w-1
        [&::-webkit-scrollbar-track]:rounded-full
        [&::-webkit-scrollbar-track]:bg-transparent
        [&::-webkit-scrollbar-thumb]:rounded-full
        [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb">

        <h3 className="text-sm -mb-1 text-dark-gray font-afacad text-right pr-4 truncate">
          {meta?.name ?? selectedMeshId}
        </h3>

        <div className="w-auto mb-4 text-dark-gray">
          <Mesh1LayoutProperty manager={manager} />
          <Mesh2AppearanceProperty manager={manager} />
          {isWall ? <WallProperty manager={manager} /> : <ColorProperty manager={manager} />}

          <div className="w-full pl-4 pr-4 mt-4 flex flex-col gap-1">
            <button
              onClick={handleToggleLock}
              className="font-afacad text-sm rounded-md py-2 border border-dark-gray hover:bg-black/10"
            >
              {locked ? "Unlock object" : "Lock object"}
            </button>
            {locked && (
              <p className="font-afacad text-xs opacity-80">
                Locked: unlock it to move, resize or delete.
              </p>
            )}
          </div>
        </div>
      </div>

      <button
        onClick={handleDeleteMesh}
        disabled={locked}
        className="bg-red-400 h-12 hover:bg-red-800 w-[80%] rounded-xl self-center mb-3
          disabled:opacity-40 disabled:hover:bg-red-400"
      >
        Delete Mesh
      </button>
    </div>
  );
}