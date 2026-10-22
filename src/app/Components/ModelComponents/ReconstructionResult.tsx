import { LuDownload } from "react-icons/lu";
import PointCloudViewer from "../../(frontend)/testPointCloudViewer.tsx";
import ToolTipButton from "../TooltipButton.tsx";

interface ReconstructionResultProps {
    showPoints: boolean;
    onToggleView: () => void;
    pointCloudUrl: string | null;
    modelUrl: string | null;
    onSave: () => void;
    saving: boolean;
    saveError: string | null;
    downloadUrl: string | null;
    compact?: boolean;
}

export default function ReconstructionResult({
    showPoints, onToggleView, pointCloudUrl, modelUrl, onSave, saving, saveError, downloadUrl, compact = false,
}: ReconstructionResultProps) {
    const title = showPoints ? "Point cloud preview" : "3D preview";
    const assetUrl = showPoints ? pointCloudUrl : modelUrl;

    const toggleLabel = showPoints ? "View 3D model" : "View point cloud";
    const saveLabel = saving ? "Saving…" : "Save and open in viewer";

    const buttonBase =
        "text-light-white text-sm border border-amber-500 bg-moody-blue font-bold disabled:opacity-50 disabled:pointer-events-none";

    return (
        <div className="flex h-full w-full flex-col bg-dark-gray">
            <h3 className="px-4 pt-3 pb-2 text-left font-mono text-base font-bold text-light-white md:text-center md:text-xl md:mt-1">
                {title}
            </h3>

            <div className="min-h-0 flex-1">
                <PointCloudViewer assetUrl={assetUrl} />
            </div>

            {saveError && (
                <p role="alert" className="px-4 pt-2 text-left text-xs text-red-300">{saveError}</p>
            )}

            {compact ? (
                <div className="flex shrink-0 flex-col gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <button type="button" onClick={onSave} disabled={saving} className={`h-11 ${buttonBase}`}>{saveLabel}</button>
                    <div className="flex gap-2">
                        <button type="button" onClick={onToggleView} className={`h-11 flex-1 ${buttonBase}`}>{toggleLabel}</button>
                        {downloadUrl && (
                            <a
                                href={downloadUrl}
                                download
                                aria-label="Download ZIP file"
                                className="grid h-11 w-11 shrink-0 place-content-center rounded bg-trendy-blue text-white hover:bg-text transition"
                            >
                                <LuDownload />
                            </a>
                        )}
                    </div>
                </div>
            ) : (
                <div className="mt-4 mb-3 grid shrink-0 grid-cols-3 items-center gap-4 px-4">
                    <div />
                    <div className="flex justify-center gap-4">
                        <button type="button" onClick={onToggleView} className={`h-8 w-48 ${buttonBase}`}>{toggleLabel}</button>
                        <button type="button" onClick={onSave} disabled={saving} className={`h-8 w-48 text-xs ${buttonBase}`}>{saveLabel}</button>
                    </div>
                    <div className="justify-self-end">
                        {downloadUrl && (
                            <a
                                href={downloadUrl}
                                download
                                className="inline-block rounded bg-trendy-blue px-2 py-1 text-sm text-white transition hover:bg-text"
                            >
                                <ToolTipButton text={"Download ZIP file"} children={<LuDownload />} position={'top'} />
                            </a>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}