/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/immutability */
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiBox, FiEdit2, FiGrid, FiShare2 } from "react-icons/fi";
import { ModelSceneManager, DEFAULT_EDIT_STATE, editStatesEqual, normalizeEditState, type ModelEditState } from "../Components/ModelComponents/ModelSceneManager";
import { ModelSidebar } from "../Components/ModelComponents/ModelSidebar";
import ModelEditPanel from "../Components/ModelComponents/ModelEditPanel";
import SharePanel from "../Components/ModelComponents/SharePanel";
import { applyEdits, fetchModel, getCurrentUserId, restoreOriginalModel, setThumbnail, updateModel, type ModelRecord, type Visibility } from "../Components/ModelComponents/ModelApi";
import { canEdit } from "../Components/WebXRComponents/SceneObject";
import { uploadModelThumbnail } from "../../api/ThumbnailHelper";
import type { SceneBuilderPageProps } from "./SceneBuilder";
import { startTour } from "../Components/Tours/Tours.ts";

export interface ModelViewerProps {
    id?: string;
    modelUrl: string;
    pointCloudUrl?: string;
    fresh?: boolean;
}

type Panel = "edit" | "share" | null;

export default function ModelViewer ({ selectedSceneId, mode = "edit" }: SceneBuilderPageProps) {
    const reactCanvas = useRef(null);
    const managerRef = useRef<ModelSceneManager|null>(null);
    // const [isSceneReady, setIsSceneReady] = useState<boolean>(false);

    const { modelId } = useParams<{ modelId: string }>();
    const state = useLocation().state as ModelViewerProps | null;
    const navigate = useNavigate();
    const id = selectedSceneId || modelId || state?.id;

    const [record, setRecord] = useState<ModelRecord | null>(null);
    const [recordError, setRecordError] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
 
    const [name, setName] = useState("");
    const [edit, setEdit] = useState<ModelEditState>(DEFAULT_EDIT_STATE);
    const [savedEdit, setSavedEdit] = useState<ModelEditState>(DEFAULT_EDIT_STATE);
    const editRef = useRef(edit);
    editRef.current = edit;

    const [baseSize, setBaseSize] = useState<{ x: number; y: number; z: number } | null>(null);
    const [sceneLoading, setSceneLoading] = useState(false);
    const [sceneError, setSceneError] = useState<string | null>(null);
    const [isPointCloudVisible, setIsPointCloudVisible] = useState(false);
 
    const [panel, setPanel] = useState<Panel>(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [bakeBusy, setBakeBusy] = useState(false);

    const [thumbBusy, setThumbBusy] = useState(false);
    const [thumbPending, setThumbPending] = useState(false);
    const [thumbMessage, setThumbMessage] = useState<{ text: string; failed: boolean } | null>(null);
    const thumbWanted = useRef(Boolean(state?.fresh));
    const freshView = useRef(Boolean(state?.fresh));

    const modelUrl = id ? record?.r2_model_path ?? "" : state?.modelUrl ?? "";
    const pointCloudUrl = (id ? record?.r2_ply_path : state?.pointCloudUrl) || undefined;
 
    const isOwner = Boolean(record && userId && record.user_id === userId && mode === 'edit');
    const savedName = record?.name ?? "";
    const dirty = !editStatesEqual(edit, savedEdit) || name.trim() !== savedName;

    // Setup Basic Babylon Scene and Engine
    useEffect(() => {
        if (!id) return;

        let cancelled = false;
        setRecord(null);
        setRecordError(null);

        fetchModel(id)
            .then((r) => {
                if (cancelled) return;
                const saved = normalizeEditState(r.edit_state);
                setRecord(r);
                setName(r.name);
                setEdit(saved);
                setSavedEdit(saved);
            })
            .catch((e: Error) => !cancelled && setRecordError(e.message));
        
        startTour("model-viewer");
        return () => { cancelled = true; };
    }, [id])

    useEffect(() => {
        getCurrentUserId().then(setUserId).catch(() => setUserId(null));
    }, [])

    useEffect(() => {
        if (record) console.debug("[viewer] owner check", { id, modelOwner: record.user_id, signedInUser: userId, isOwner });
    }, [record, userId, isOwner, id]);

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

                    if (thumbWanted.current) {
                        thumbWanted.current = false;
                        setThumbPending(true);
                    }
                    if (freshView.current) {
                        freshView.current = false;
                        navigate(location.pathname, { replace: true, state: { ...state, fresh: false } });
                    }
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

    useEffect(() => {
        if (!thumbPending || !isOwner) return; // waits for the sign-in check if it hasn't finished
        setThumbPending(false);
        void saveThumbnail();
    }, [thumbPending, isOwner]);

    useEffect(() => {
        if (!thumbMessage) return;
        const t = setTimeout(() => setThumbMessage(null), 4000);
        return () => clearTimeout(t);
    }, [thumbMessage]);

    const handleEditChange = (next: ModelEditState) => {
        setEdit(next);
        managerRef.current?.applyEditState(next);
    };

    const handleSave = async () => {
        if (!id || !isOwner) return;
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
        if (!id) return;
        const updated = await updateModel(id, { visibility });
        setRecord(updated);
    };

    const saveThumbnail = async () => {
        const manager = managerRef.current;
        if (!id || !isOwner || !manager || thumbBusy) return;

        setThumbBusy(true);
        try {
            const blob = await manager.captureThumbnail();
            setRecord(await setThumbnail(id, blob, record?.r2_thumbnail_path ?? null));
            setThumbMessage({ text: "Thumbnail updated", failed: false });
        } catch (e) {
            setThumbMessage({ text: e instanceof Error ? e.message : "Couldn't update the thumbnail.", failed: true });
        } finally {
            setThumbBusy(false);
        }
    };
 
    // Replace local state with a freshly loaded record. Because the file URL changes, the scene reloads from the new file.
    const adoptRecord = (r: ModelRecord) => {
        const saved = normalizeEditState(r.edit_state);
        setRecord(r);
        setName(r.name);
        setEdit(saved);
        setSavedEdit(saved);
    };

    const handleApplyEdits = async () => {
        const manager = managerRef.current;
        if (!id || !isOwner || !manager) return;

        const crop = manager.getFileSpaceCropBoxes();
        const transform = manager.getFileSpaceTransforms();
        if (!crop && !transform) return;

        // The model and its point cloud must change together, so both have to be loaded
        const modelReady = (!crop || crop.model) && (!transform || transform.model);
        const cloudReady = !pointCloudUrl || ((!crop || crop.pointCloud) && (!transform || transform.pointCloud));
        if (!modelReady || !cloudReady) {
            setSaveError(`The ${modelReady ? "point cloud" : "model"} is still loading. Try again in a moment.`);
            return;
        }

        setBakeBusy(true);
        setSaveError(null);
        try {
            // Save the name first, so it isn't lost when the record reloads
            await updateModel(id, { name: name.trim() || savedName, edit_state: edit });
            adoptRecord(await applyEdits(id, {
                crop: crop && crop.model ? { model: crop.model, pointCloud: crop.pointCloud } : null,
                transform: transform && transform.model ? { model: transform.model, pointCloud: transform.pointCloud } : null,
            }));
            thumbWanted.current = true;
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Couldn't apply the changes.");
        } finally {
            setBakeBusy(false);
        }
    };

    const handleRestoreOriginal = async () => {
        if (!id || !isOwner) return;
        if (!window.confirm("Restore the original files? The edited version will be removed.")) return;

        setBakeBusy(true);
        setSaveError(null);
        try {
            adoptRecord(await restoreOriginalModel(id));
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Couldn't restore the original.");
        } finally {
            setBakeBusy(false);
        }
    };

    const handleSetThumbnail = async () => {
        const manager = managerRef.current;
        if (!manager || !canEdit || thumbPending) return;

        setThumbPending(true);
        setSaveError(null);
        manager.setCropBoxVisible(false); // keep the blue crop-box lines out of the picture
        try {
            const url = await uploadModelThumbnail(id, manager);
            const updated = await updateModel(id, { r2_thumbnail_path: url });
            setRecord(updated);
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Couldn't set the thumbnail.");
        } finally {
            manager.setCropBoxVisible(panel === "edit");
            setThumbPending(false);
        }
    };

    const togglePointCloud = () => {
        if (isPointCloudVisible) managerRef.current?.updatePointCloudToModel();
        else managerRef.current?.updateModelToPointCloud();
        setIsPointCloudVisible(!isPointCloudVisible);
    };

    if (!id && !state?.modelUrl) {
        return (
            <Message>
                <p>No model selected.</p>
                <Link to="/Model-Library" className="underline">Back to the library</Link>
            </Message>
        );
    }
    if (id && recordError) {
        return (
            <Message>
                <p>{recordError}</p>
                <Link to="/Model-Library" className="underline">Back to the library</Link>
            </Message>
        );
    }
    if (id && !record) {
        return <Message><p>Loading 3D viewer…</p></Message>;
    }
 
    const displayName = (isOwner ? name : record?.name) || "Untitled model";

    return (
        <div className="w-screen h-dvh relative bg-linear-to-b from-white to-indigo-200 overflow-hidden">
            <ModelSidebar />
 
            {/* Title */}
            <div data-tour="model-title" className="absolute top-4 left-36 right-4 z-30 pointer-events-none md:right-auto md:max-w-[40vw]">
                <p className="inline-block max-w-full truncate rounded-sm border-[0.4px] border-indigo-300 bg-light-purple px-3 py-2 text-xs font-dm text-dark-gray">
                    {displayName}
                    {dirty && isOwner && <span className="ml-2 text-purple-gray">· unsaved</span>}
                </p>
            </div>
 
            {/* Toolbar: bottom of the screen on phones, top-right on desktop */}
            <div
                className={`absolute z-30 gap-2 ${panel ? "hidden md:flex" : "flex"}
                            bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2
                            md:bottom-auto md:left-auto md:right-4 md:top-4 md:translate-x-0`}
            >
                {isOwner && (
                    <ToolButton icon={FiEdit2} label="Edit" active={panel === "edit"} onClick={() => setPanel(panel === "edit" ? null : "edit")} />
                )}
                {id && (
                    <ToolButton icon={FiShare2} label="Share" active={panel === "share"} onClick={() => setPanel(panel === "share" ? null : "share")} />
                )}
                {pointCloudUrl && (
                    <ToolButton
                        icon={isPointCloudVisible ? FiBox : FiGrid}
                        label={isPointCloudVisible ? "Model" : "Point cloud"}
                        onClick={togglePointCloud}
                    />
                )}
            </div>
 
            {panel === "edit" && isOwner && (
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
                    onApplyEdits={handleApplyEdits}
                    onRestoreOriginal={handleRestoreOriginal}
                    hasOriginal={Boolean(record?.r2_model_original_path)}
                    bakeBusy={bakeBusy} 
                    thumbnailUrl={record?.r2_thumbnail_path || null} 
                    onSetThumbnail={handleSetThumbnail} 
                    thumbBusy={false}
                    />
            )}
 
            {panel === "share" && id && (
                <SharePanel
                    modelId={id}
                    modelName={displayName}
                    visibility={record?.visibility ?? "private"}
                    isOwner={isOwner}
                    onVisibilityChange={handleVisibilityChange}
                    onClose={() => setPanel(null)}
                />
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