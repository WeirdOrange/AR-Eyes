import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiBox, FiEdit2, FiGrid, FiShare2 } from "react-icons/fi";
import { ModelSceneManager, DEFAULT_EDIT_STATE, editStatesEqual, normalizeEditState, type ModelEditState } from "../Components/ModelComponents/ModelSceneManager";
import { ModelSidebar } from "../Components/ModelComponents/ModelSidebar";
import ModelEditPanel from "../Components/ModelComponents/ModelEditPanel";
import SharePanel from "../Components/ModelComponents/SharePanel";
import {
    fetchModel,
    fetchSharedModel,
    getCurrentUserId,
    updateModel,
    type ModelRecord,
    type Visibility,
} from "../Components/ModelComponents/ModelApi";
import { resolveModelUrl } from "../Components/WebXRComponents/LoadModeltoScene";
import { useTour } from "../Components/Tours/useTours";

export type ModelViewMode = "edit" | "view";

export interface ModelViewerProps {
    id: string;
    mode?: ModelViewMode;
}

type Panel = "edit" | "share" | null;

interface Notice {
    text: string;
    signIn?: boolean;
}

export default function ModelViewer({ id, mode = "edit" }: ModelViewerProps) {
    const reactCanvas = useRef<HTMLCanvasElement>(null);
    const managerRef = useRef<ModelSceneManager | null>(null);
    const location = useLocation();
    useTour("model-viewer");

    const [record, setRecord] = useState<ModelRecord | null>(null);
    const [loadError, setLoadError] = useState<Notice | null>(null);
    const [userId, setUserId] = useState<string | null>(null);

    const [name, setName] = useState("");
    const [edit, setEdit] = useState<ModelEditState>(DEFAULT_EDIT_STATE);
    const [savedEdit, setSavedEdit] = useState<ModelEditState>(DEFAULT_EDIT_STATE);
    const editRef = useRef(edit);
    useEffect(() => {
        editRef.current = edit;
    });

    const [baseSize, setBaseSize] = useState<{ x: number; y: number; z: number } | null>(null);
    const [sceneLoading, setSceneLoading] = useState(false);
    const [sceneError, setSceneError] = useState<string | null>(null);
    const [isPointCloudVisible, setIsPointCloudVisible] = useState(false);

    const [panel, setPanel] = useState<Panel>(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const modelUrl = record?.r2_model_path ? resolveModelUrl(record.r2_model_path) : "";
    const pointCloudUrl = record?.r2_ply_path ? resolveModelUrl(record.r2_ply_path) : undefined;

    const isOwner = Boolean(record && userId && record.user_id === userId);
    const canEdit = mode === "edit" && isOwner; // the view route never shows edit tools
    const savedName = record?.name ?? "";
    const dirty = !editStatesEqual(edit, savedEdit) || name.trim() !== savedName;

    console.log("record: ", record)
    console.log("userId: ", userId)

    // Load the record for the id in the URL (same shape as SceneBuilder's load)
    useEffect(() => {
        let cancelled = false;
        setRecord(null);
        setLoadError(null);
        setPanel(null);

        const load = async () => {
            const [who, found] = await Promise.allSettled([
                getCurrentUserId(),
                mode === "edit" ? fetchModel(id) : fetchSharedModel(id),
            ]);
            if (cancelled) return;

            const uid = who.status === "fulfilled" ? who.value : null;
            setUserId(uid);

            if (found.status === "rejected") {
                console.error("Failed to load model: ", found.reason);
                setLoadError({
                    text: uid
                        ? "This model isn't available. It may have been deleted, or it isn't shared with your account."
                        : "This model isn't available. If it was shared with you, sign in with the email it was shared to.",
                    signIn: !uid,
                });
                return;
            }

            const r = found.value;
            const saved = normalizeEditState(r.edit_state);
            setRecord(r);
            setName(r.name);
            setEdit(saved);
            setSavedEdit(saved);
        };

        void load();
        return () => { cancelled = true; };
    }, [id, mode]);

    // Build the Babylon scene once the record (and so the model URL) is known
    useEffect(() => {
        if (!reactCanvas.current || !modelUrl) return;

        setSceneLoading(true);
        setSceneError(null);
        setBaseSize(null);
        setIsPointCloudVisible(false);

        const manager = new ModelSceneManager(
            reactCanvas.current,
            modelUrl,
            pointCloudUrl,
            {
                onModelLoaded: () => {
                    setSceneLoading(false);
                    setBaseSize(manager.getBaseSize());
                },
                onError: (message) => {
                    setSceneLoading(false);
                    setSceneError(message);
                },
            },
            editRef.current,
        );
        managerRef.current = manager;

        return () => {
            manager.dispose();
            if (managerRef.current === manager) managerRef.current = null;
        };
    }, [modelUrl, pointCloudUrl]);

    useEffect(() => {
        managerRef.current?.setCropBoxVisible(panel === "edit");
    }, [panel]);

    useEffect(() => {
        if (!panel) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [panel]);

    const handleEditChange = (next: ModelEditState) => {
        setEdit(next);
        managerRef.current?.applyEditState(next);
    };

    const handleSave = async () => {
        if (!canEdit) return;
        setSaving(true);
        setSaveError(null);
        try {
            const updated = await updateModel(id, { name: name.trim(), edit_state: edit });
            setRecord(updated);
            setName(updated.name);
            setSavedEdit(edit);
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Couldn't save your changes.");
        } finally {
            setSaving(false);
        }
    };

    const handleVisibilityChange = async (visibility: Visibility) => {
        const updated = await updateModel(id, { visibility });
        setRecord(updated);
    };

    const togglePointCloud = () => {
        if (isPointCloudVisible) managerRef.current?.updatePointCloudToModel();
        else managerRef.current?.updateModelToPointCloud();
        setIsPointCloudVisible(!isPointCloudVisible);
    };

    if (loadError) {
        return (
            <Message>
                <p>{loadError.text}</p>
                {loadError.signIn && (
                    <Link to="/auth" state={{ from: location }} className="font-bold underline">Sign in</Link>
                )}
                <Link to="/Model-Library" className="underline">Back to the library</Link>
            </Message>
        );
    }
    if (!record) {
        return <Message><p>Loading 3D viewer…</p></Message>;
    }

    const displayName = (canEdit ? name : record.name) || "Untitled model";

    return (
        <div className="w-screen h-dvh relative bg-linear-to-b from-white to-indigo-200 overflow-hidden">
            <ModelSidebar />

            {/* Title */}
            <div className="absolute top-4 left-36 right-4 z-30 pointer-events-none md:right-auto md:max-w-[40vw]">
                <p className="inline-block max-w-full truncate rounded-sm border-[0.4px] border-indigo-300 bg-light-purple px-3 py-2 text-xs font-dm text-dark-gray">
                    {displayName}
                    {dirty && canEdit && <span className="ml-2 text-purple-gray">· unsaved</span>}
                </p>
            </div>

            {/* Toolbar: bottom of the screen on phones, top-right on desktop */}
            <div data-tour="model-toolbar"
                className={`absolute z-30 gap-2 ${panel ? "hidden md:flex" : "flex"}
                            bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2
                            md:bottom-auto md:left-auto md:right-4 md:top-4 md:translate-x-0`}
            >
                {canEdit && (
                    <ToolButton icon={FiEdit2} label="Edit" active={panel === "edit"} onClick={() => setPanel(panel === "edit" ? null : "edit")} />
                )}
                <ToolButton icon={FiShare2} label="Share" active={panel === "share"} onClick={() => setPanel(panel === "share" ? null : "share")} />
                {pointCloudUrl && (
                    <ToolButton
                        icon={isPointCloudVisible ? FiBox : FiGrid}
                        label={isPointCloudVisible ? "Model" : "Point cloud"}
                        onClick={togglePointCloud}
                    />
                )}
            </div>

            {panel === "edit" && canEdit && (
                <div>
                    <ModelEditPanel
                        name={name}
                        onNameChange={setName}
                        edit={edit}
                        onEditChange={handleEditChange}
                        baseSize={baseSize}
                        onFitToView={() => managerRef.current?.fitToView()}
                        onSave={handleSave}
                        onClose={() => setPanel(null)}
                        canSave={dirty && name.trim().length > 0}
                        saving={saving}
                        error={saveError}
                    />
                </div>
                
            )}

            {panel === "share" && (
                <div data-tour="model-share">
                    <SharePanel
                        modelId={id}
                        modelName={displayName}
                        visibility={record.visibility ?? "private"}
                        isOwner={isOwner}
                        onVisibilityChange={handleVisibilityChange}
                        onClose={() => setPanel(null)}
                    />
                </div>
                
            )}

            {sceneLoading && !sceneError && (
                <div className="pointer-events-none absolute inset-0 z-10 grid place-content-center">
                    <p className="rounded-full bg-white/80 px-4 py-2 text-xs font-dm text-dark-gray shadow">Loading 3D model…</p>
                </div>
            )}
            {sceneError && (
                <div className="absolute inset-0 z-10 grid place-content-center p-6 text-center">
                    <p role="alert" className="rounded-lg bg-white/90 px-4 py-3 text-sm font-barlow text-red-700 shadow">{sceneError}</p>
                </div>
            )}

            <div className="absolute inset-0 z-0">
                <canvas ref={reactCanvas} className="block h-full w-full touch-none outline-none" />
            </div>
        </div>
    );
}

function Message({ children }: { children: ReactNode }) {
    return (
        <div className="flex h-dvh w-screen flex-col items-center justify-center gap-2 bg-indigo-200 px-6 text-center font-barlow text-dark-black">
            {children}
        </div>
    );
}

interface ToolButtonProps {
    icon: ComponentType<{ className?: string }>;
    label: string;
    onClick: () => void;
    active?: boolean;
}

function ToolButton({ icon: Icon, label, onClick, active }: ToolButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`flex h-11 items-center gap-2 rounded-md border-[0.4px] border-indigo-300 px-4 text-xs font-dm text-dark-gray shadow-sm transition-colors z-100
                        ${active ? "bg-blue-periwinkle" : "bg-light-purple hover:bg-blue-periwinkle"}`}
        >
            <Icon className="shrink-0" />
            {label}
        </button>
    );
}