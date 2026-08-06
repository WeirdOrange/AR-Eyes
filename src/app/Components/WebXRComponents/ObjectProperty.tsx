// ShowObjectProperty.tsx
"use client";

import { Mesh } from "@babylonjs/core";

type PropertyBoxProps = {
  mesh: Mesh | null;
  onClose: () => void;
};

export default function ShowObjectProperty({ mesh, onClose }: PropertyBoxProps) {
  // If no mesh is selected, don't render the box at all
  if (!mesh) return null;

  return (
    <div className="absolute top-4 right-4 z-50 bg-white p-4 rounded-lg shadow-lg min-w-64 text-black border-2 border-gray-200">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h2 className="text-xl font-bold">Properties</h2>
        <button onClick={onClose} className="text-red-500 hover:text-red-700 font-bold px-2">
          X
        </button>
      </div>
      
      <div className="flex flex-col gap-2 text-sm">
        <p><span className="font-semibold text-gray-600">Name:</span> {mesh.name}</p>
        <p><span className="font-semibold text-gray-600">Pos X:</span> {mesh.position.x.toFixed(2)}</p>
        <p><span className="font-semibold text-gray-600">Pos Y:</span> {mesh.position.y.toFixed(2)}</p>
        <p><span className="font-semibold text-gray-600">Pos Z:</span> {mesh.position.z.toFixed(2)}</p>
      </div>
    </div>
  );
}