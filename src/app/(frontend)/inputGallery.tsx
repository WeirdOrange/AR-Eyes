import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Rnd } from "react-rnd";
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";
import { FiFileText, FiImage, FiSliders } from "react-icons/fi";
import { ArrowLeftIcon } from "@heroicons/react/20/solid";

import ShortNavBar from "../Components/ShortNavBar.tsx";
import TabSelect from "../Components/SelectorTabs.tsx";
import ImageSlider from "../Components/ModelComponents/ImageSlider.tsx";
import ImportedGallery from "../Components/ModelComponents/ImportedGallery.tsx";
import LoadingTerminal from "../Components/ModelComponents/LoadingTerminal.tsx";
import ImageEditing, { DEFAULT_EDITS, ImageEditControls, type DatasetImage } from "../Components/ModelComponents/ImageEditing.tsx";
import ReconstructionResult from "../Components/ModelComponents/ReconstructionResult.tsx";
import { useImageStore } from "../Components/ModelComponents/ModelStore.ts";
import { useReconstruction, type ReconstructionVisibility } from "../Components/ModelComponents/UseReconstruction.ts";
import { useMediaQuery } from "../Components/ModelComponents/UseMediaQuery.ts";
import { useTour } from "../Components/Tours/useTours.tsx";
import { startTour } from "../Components/Tours/Tours.ts";

const MAX_IMAGES = 150;

const fileTypes = [
    { id: "OBJ", name: "OBJ" },
    { id: "GLB", name: "GLB" },
];

type MobileTab = "photos" | "edit" | "details";

const idOf = (file: File) => `${file.name}-${file.lastModified}`;
const toDatasetImage = (file: File): DatasetImage => ({
    id: idOf(file),
    file,
    url: URL.createObjectURL(file),
    edits: { ...DEFAULT_EDITS },
});

export default function InputGallery() {
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const navigate = useNavigate();

    /* ---------------- photos ---------------- */

    const imageFiles = useImageStore((state) => state.imageFiles);
    const setImageFiles = useImageStore((state) => state.setImages);
    const addImageFiles = useImageStore((state) => state.addImages);

    const [datasetImages, setDatasetImages] = useState<DatasetImage[]>(() => imageFiles.map(toDatasetImage));
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const activeImage = datasetImages.find((img) => selectedIds.has(img.id)) ?? datasetImages[0];

    // Photos added elsewhere (upload dialog, camera) arrive through the store
    useEffect(() => {
        if (imageFiles.length === 0) return;
        setDatasetImages((prev) => {
            const existing = new Set(prev.map((img) => img.id));
            const added = imageFiles.filter((f) => !existing.has(idOf(f))).map(toDatasetImage);
            return added.length ? [...prev, ...added] : prev;
        });
    }, [imageFiles]);

    const [notice, setNotice] = useState<string | null>(null);
    useEffect(() => {
        if (!notice) return;
        const t = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(t);
    }, [notice]);

    const handleAddFiles = (files: File[]) => {
        const known = new Set(imageFiles.map(idOf));
        const fresh: File[] = [];
        for (const f of files) {
            if (!known.has(idOf(f))) {
                known.add(idOf(f));
                fresh.push(f);
            }
        }
        const room = Math.max(MAX_IMAGES - imageFiles.length, 0);

        if (fresh.length > room) setNotice(`The limit is ${MAX_IMAGES} photos, so only the first ${room} were added.`);
        else if (fresh.length < files.length) setNotice("Skipped photos that were already added.");

        if (room > 0 && fresh.length > 0) addImageFiles(fresh.slice(0, room));
    };

    const handleDeleteImages = (idsToRemove: string[]) => {
        datasetImages.filter((img) => idsToRemove.includes(img.id)).forEach((img) => URL.revokeObjectURL(img.url));
        const remaining = datasetImages.filter((img) => !idsToRemove.includes(img.id));

        setDatasetImages(remaining);
        setImageFiles(remaining.map((img) => img.file));
        setSelectedIds((prev) => {
            const next = new Set(prev);
            idsToRemove.forEach((id) => next.delete(id));
            return next;
        });
    };

    /* ---------------- model details ---------------- */

    const [modelName, setModelName] = useState("");
    const [nameError, setNameError] = useState<string | null>(null);
    const [modelDescription, setModelDescription] = useState("");
    const [visibility, setVisibility] = useState<ReconstructionVisibility>("private");
    const [fileData, setFileData] = useState(0); // OBJ / GLB choice; not sent to the server yet (same as before)

    /* ---------------- pipeline ---------------- */

    const previewRef = useRef<HTMLDivElement | null>(null);
    const rec = useReconstruction({
        datasetImages,
        name: modelName,
        description: modelDescription,
        visibility,
        getPreviewCanvas: () => previewRef.current?.querySelector("canvas") ?? null,
    });
    const [showPoints, setShowPoints] = useState(false);

    /* ---------------- desktop-only layout state (drawers + resizable gallery) ---------------- */

    const imageRndrRef = useRef<Rnd | null>(null);
    const [rndHeight, setRndHeight] = useState(window.innerHeight * 0.4);
    const [elementHeight, setEleHeight] = useState(window.innerHeight * 0.6);
    const [startY, setStartY] = useState(0);
    const [isEditOpen, setIsEditOpen] = useState(true);
    const [isPropOpen, setIsPropOpen] = useState(true);

    useEffect(() => {
        const screenHeight = window.innerHeight;
        setStartY(screenHeight * 0.6);
        if (!imageRndrRef.current) return;
        setEleHeight(screenHeight * 1.01 - rndHeight);
    }, [imageFiles]);

    // When the model is ready, shrink the gallery to a strip, as before
    useEffect(() => {
        if (!rec.statusCode) return;
        imageRndrRef.current?.updateSize({ width: "50vw", height: "30vh" });
        imageRndrRef.current?.updatePosition({ x: 0, y: window.innerHeight * 0.7 });
        setRndHeight(window.innerHeight * 0.3);
        setEleHeight(window.innerHeight * 0.7);
    }, [rec.statusCode]);

    /* ---------------- mobile-only layout state ---------------- */

    const [mobileTab, setMobileTab] = useState<MobileTab>("photos");

    /* ---------------- actions ---------------- */

    const handleStart = () => {
        if (!modelName.trim()) {
            setNameError("Give your model a name.");
            setMobileTab("details");
            setIsPropOpen(true);
            return;
        }
        if (datasetImages.length === 0) {
            setNotice("Add some photos first.");
            setMobileTab("photos");
            return;
        }
        setNameError(null);
        setIsEditOpen(false);
        setIsPropOpen(false);
        imageRndrRef.current?.updateSize({ width: "50vw", height: "40vh" });
        void rec.start();
    };

    const handleStop = async () => {
        await rec.stop();
        setShowPoints(true);
        setIsEditOpen(true);
        setIsPropOpen(true);
        imageRndrRef.current?.updateSize({ width: "100vw", height: "40vh" });
    };

    const result = (compact: boolean) => (
        <ReconstructionResult
            compact={compact}
            showPoints={showPoints}
            onToggleView={() => setShowPoints((v) => !v)}
            pointCloudUrl={rec.compressedModelUrl}
            modelUrl={rec.completeModelUrl}
            onSave={rec.saveAndView}
            saving={rec.saving}
            saveError={rec.saveError}
            downloadUrl={rec.downloadUrl}
        />
    );

    const processingCard = (className: string) => (
        <ProcessingCard
            className={className}
            status={rec.status}
            statusCode={rec.statusCode}
            progress={rec.progress}
            upload={rec.upload}
            onStop={handleStop}
        />
    );

    const form = (
        <PropertiesForm
            name={modelName}
            onName={(v) => { setModelName(v); if (v.trim()) setNameError(null); }}
            nameError={nameError}
            description={modelDescription}
            onDescription={setModelDescription}
            onFileType={(i) => setFileData(parseInt(String(i)))}
            onVisibility={setVisibility}
            imageCount={datasetImages.length}
        />
    );

    const noticeBanner = notice && (
        <div role="status" className="fixed left-1/2 top-3 z-[70] max-w-[90vw] -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-center text-xs text-white shadow-lg">
            {notice}
        </div>
    );

    useEffect(() => {
        startTour("model-processing");
    })

    /* ================================================================== */
    /* Phones                                                              */
    /* ================================================================== */

    if (!isDesktop) {
        const tabs: { id: MobileTab; label: string; icon: typeof FiImage }[] = [
            { id: "photos", label: "Photos", icon: FiImage },
            { id: "edit", label: "Edit", icon: FiSliders },
            { id: "details", label: "Details", icon: FiFileText },
        ];

        const preview = (
            <div className="shrink-0 px-2 pt-2">
                <ImageSlider imageUrl={activeImage?.url || ""} edits={activeImage?.edits || DEFAULT_EDITS} />
            </div>
        );

        return (
            <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-steel-gray">
                <ShortNavBar />
                {noticeBanner}

                <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
                    <button type="button" onClick={() => navigate(-1)} className="flex min-h-10 items-center font-dm text-xs text-normal-gray">
                        <ArrowLeftIcon className="mr-2 w-4" />
                        Return
                    </button>
                    <button
                        type="button"
                        onClick={handleStart}
                        className="h-10 rounded bg-blue-periwinkle px-4 text-xs font-semibold text-black hover:bg-light-gray"
                    >
                        Create model
                    </button>
                </div>

                <main className="min-h-0 flex-1 overflow-hidden">
                    {mobileTab === "photos" && (
                        <div className="flex h-full flex-col">
                            {preview}
                            <div className="mt-2 min-h-0 flex-1 bg-light-white border-t border-neutral-300">
                                <ImportedGallery
                                    datasetImages={datasetImages}
                                    onDataSubmit={handleAddFiles}
                                    selectedIds={selectedIds}
                                    setSelectedIds={setSelectedIds}
                                    isAddImageValid={!rec.isSubmitted}
                                    onDeleteImages={handleDeleteImages}
                                    isDesktop={isDesktop}
                                    onOpenCamera={() => navigate("/camera")}
                                />
                            </div>
                        </div>
                    )}

                    {mobileTab === "edit" && (
                        <div className="flex h-full flex-col overflow-y-auto">
                            {preview}
                            <div className="mt-2 flex-1 bg-trendy-blue p-4 text-light-white">
                                <ImageEditControls selectedIds={selectedIds} activeImage={activeImage} setDatasetImages={setDatasetImages} />
                            </div>
                        </div>
                    )}

                    {mobileTab === "details" && (
                        <div className="h-full overflow-y-auto bg-trendy-blue p-4 text-white">
                            {form}
                            <button
                                type="button"
                                onClick={handleStart}
                                className="mt-6 h-12 w-full bg-blue-periwinkle text-sm font-semibold tracking-wide text-black hover:bg-light-gray"
                            >
                                Create model
                            </button>
                        </div>
                    )}
                </main>

                <nav className="grid shrink-0 grid-cols-3 border-t border-white/10 bg-trendy-blue pb-[env(safe-area-inset-bottom)]">
                    {tabs.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-current={mobileTab === id ? "page" : undefined}
                            onClick={() => setMobileTab(id)}
                            className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-dm transition-colors ${
                                mobileTab === id ? "bg-blue-lavender text-light-white" : "text-purple-gray hover:text-light-white"
                            }`}
                        >
                            <Icon className="text-lg" />
                            {label}
                            {id === "photos" && datasetImages.length > 0 && <span className="sr-only">, {datasetImages.length} photos</span>}
                        </button>
                    ))}
                </nav>

                {rec.isSubmitted && (
                    <div className="fixed inset-0 z-50 flex flex-col bg-dark-gray pt-[env(safe-area-inset-top)] justify-end text-light-white">
                        {rec.statusCode !== null && rec.statusCode < 50 && (
                            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                                {processingCard("w-full")}
                                <div className="h-56 shrink-0 overflow-hidden rounded-xl bg-light-white">
                                    <LoadingTerminal progress={rec.progress} imageCount={rec.submittedImageCount} statusCode={rec.statusCode} />
                                </div>
                            </div>
                        )}

                        {rec.statusCode === 50 && (
                            <>
                                <button type="button" onClick={handleStop} className="flex min-h-11 shrink-0 items-center px-3 font-dm text-xs text-normal-gray">
                                    <ArrowLeftIcon className="mr-2 w-4" />
                                    Back to editing
                                </button>
                                <div ref={previewRef} className="min-h-0 flex-1 z-10">
                                    {result(true)}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }

    /* ================================================================== */
    /* Desktop                                                            */
    /* ================================================================== */

    return (
        <div className="relative h-screen w-full items-center justify-center overflow-hidden bg-steel-gray">
            <ShortNavBar />
            {noticeBanner}

            <div className={`absolute top-[1%] z-50 ${isEditOpen ? "left-[2%]" : "left-[5%]"}`}>
                <button
                    type="button"
                    className="-ml-2 flex px-2 py-2 font-dm text-xs text-normal-gray"
                    onClick={rec.isSubmitted ? handleStop : () => navigate(-1)}
                >
                    <ArrowLeftIcon className="mr-2 w-4" style={rec.isSubmitted ? { strokeWidth: "20" } : {}} />
                    <p className={rec.isSubmitted ? "font-bold" : "font-normal"}>Return</p>
                </button>
            </div>

            <div className="Main-Image-Viewer pt-8">
                <ImageSlider imageUrl={activeImage?.url || ""} edits={activeImage?.edits || DEFAULT_EDITS} />
            </div>

            <div className="Editing">
                <ImageEditing
                    elementHeight={elementHeight}
                    isEditOpen={isEditOpen}
                    toggleEditDrawer={() => setIsEditOpen(!isEditOpen)}
                    selectedIds={selectedIds}
                    activeImage={activeImage}
                    datasetImages={datasetImages}
                    setDatasetImages={setDatasetImages}
                />
            </div>

            <div className="Properties">
                <button
                    data-tour="img-submit"
                    type="button"
                    onClick={() => setIsPropOpen(!isPropOpen)}
                    className="fixed top-0 bottom-0 -right-20 bg-blue-lavender text-light-white transition-colors hover:right-0 hover:bg-mooder-blue"
                    style={{ height: elementHeight }}
                >
                    <div className="flex items-center pr-2">
                        <MdKeyboardDoubleArrowLeft className="h-8 w-8" />
                        Properties
                    </div>
                </button>

                <div
                    className={`fixed top-0 w-[23vw] bg-trendy-blue transition-transform ${isPropOpen ? "right-0 translate-x-0" : "-right-8 translate-x-full"}`}
                    style={{ height: elementHeight }}
                >
                    <button
                        type="button"
                        onClick={() => setIsPropOpen(!isPropOpen)}
                        aria-label="Close properties"
                        className="fixed -left-8 bg-mooder-blue text-light-white transition-colors hover:bg-anastasia"
                        style={{ height: elementHeight }}
                    >
                        <MdKeyboardDoubleArrowRight className="h-8 w-8" />
                    </button>

                    <div className="flex h-full w-full flex-col space-y-4">
                        <div className="p-2 text-center font-dm text-xs font-bold text-light-white">Properties</div>

                        <div className="scrollbar-minimal flex h-full w-full flex-col overflow-y-auto overflow-x-hidden pl-6 pr-6 text-left text-white">
                            {form}
                        </div>

                        <div className="mt-auto h-[20%]">
                            <button
                                type="button"
                                onClick={handleStart}
                                className="h-[60%] w-[90%] bg-blue-periwinkle py-3 text-sm font-semibold tracking-widest text-black transition-colors hover:bg-light-gray"
                            >
                                Create Model Now
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {rec.isSubmitted && (
                <>
                    <div className="absolute left-0 top-0 z-55 w-full content-center bg-shadow-semi-transparent text-light-white" style={{ height: elementHeight }}>
                        {rec.statusCode !== null && rec.statusCode < 50 && processingCard("h-auto w-[50%] justify-self-center")}

                        {rec.statusCode === 50 && (
                            <div ref={previewRef} className="z-100 h-full w-full content-center place-items-center">
                                <div className="h-[90%] w-[80%]">{result(false)}</div>
                            </div>
                        )}
                    </div>

                    <div className="absolute bottom-0 right-0 z-6 w-[50vw] bg-light-white" style={{ height: rndHeight }}>
                        <LoadingTerminal progress={rec.progress} imageCount={rec.submittedImageCount} statusCode={rec.statusCode} />
                    </div>
                </>
            )}

            {startY !== 0 && (
                <Rnd
                    ref={imageRndrRef}
                    default={{ x: 0, y: startY, width: "100vw", height: "40vh" }}
                    bounds="parent"
                    dragHandleClassName="window-drag-handle"
                    className="relative z-7 mt-auto flex-col overflow-hidden border border-neutral-300"
                    onResizeStop={(_e, _direction, ref) => setRndHeight(ref.offsetHeight)}
                    enableResizing={{
                        top: true,
                        right: false, bottom: false, left: false,
                        topRight: false, bottomRight: false, bottomLeft: false, topLeft: false,
                    }}
                >
                    <ImportedGallery
                        datasetImages={datasetImages}
                        onDataSubmit={handleAddFiles}
                        selectedIds={selectedIds}
                        setSelectedIds={setSelectedIds}
                        isAddImageValid={!rec.isSubmitted}
                        onDeleteImages={handleDeleteImages}
                        isDesktop={isDesktop}
                        onOpenCamera={() => navigate("/camera")}
                    />
                </Rnd>
            )}
        </div>
    );
}

/* ---------------------------------------------------------------------- */
/* Local pieces shared by both layouts                                     */
/* ---------------------------------------------------------------------- */

interface PropertiesFormProps {
    name: string;
    onName: (value: string) => void;
    nameError: string | null;
    description: string;
    onDescription: (value: string) => void;
    onFileType: (index: number) => void;
    onVisibility: (value: ReconstructionVisibility) => void;
    imageCount: number;
}

function PropertiesForm({ name, onName, nameError, description, onDescription, onFileType, onVisibility, imageCount }: PropertiesFormProps) {
    // text-base on phones: iOS Safari zooms the page when focusing an input below 16px
    const field = "w-full bg-[#e6e6e6] p-2 text-base text-black outline-none md:text-xs";

    return (
        <div className="flex flex-col gap-4 text-left">
            <div>
                <label htmlFor="model-name" className="mb-1 block font-mono text-xs">Name:</label>
                <input
                    id="model-name"
                    type="text"
                    value={name}
                    required
                    maxLength={80}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? "model-name-error" : undefined}
                    onChange={(e) => onName(e.target.value)}
                    className={field}
                />
                {nameError && <p id="model-name-error" role="alert" className="mt-1 text-xs text-red-300">{nameError}</p>}
            </div>

            <div>
                <label htmlFor="model-description" className="mb-1 block font-mono text-xs">Description:</label>
                <textarea
                    id="model-description"
                    value={description}
                    onChange={(e) => onDescription(e.target.value)}
                    className={`${field} h-20 resize-none`}
                />
            </div>

            <div>
                <span className="mb-1 block font-mono text-xs">File Type:</span>
                <TabSelect items={fileTypes} selectedItem={onFileType} text_color="text-light-white" selected_text_color="text-light-white" />
            </div>

            <div className="flex w-full items-center justify-between">
                <span className="font-mono text-xs">Number of Images:</span>
                <p className="font-mono text-sm">{imageCount}/{MAX_IMAGES}</p>
            </div>

            <div className="flex w-full items-center justify-between gap-3">
                <span className="font-mono text-xs">Visibility:</span>
                <TabSelect
                    items={[{ id: "private", name: "Private" }, { id: "public", name: "Public" }]}
                    selectedItem={(i: number) => onVisibility(Number(i) === 1 ? "public" : "private")}
                    text_color="text-light-white"
                    selected_text_color="text-light-white"
                />
            </div>
        </div>
    );
}

interface ProcessingCardProps {
    className?: string;
    status: string;
    statusCode: number | null;
    progress: number;
    upload: { done: number; total: number };
    onStop: () => void;
}

function ProcessingCard({ className = "", status, statusCode, progress, upload, onStop }: ProcessingCardProps) {
    const failed = statusCode === 30;
    const uploading = statusCode === 0 && upload.total > 0;
    const processing = statusCode === 20;

    const pct = uploading ? (upload.done / upload.total) * 100 : progress;

    return (
        <div className={`rounded-xl bg-light-white p-4 text-left ${className}`}>
            <p className="mt-2 text-xl font-bold text-text md:text-2xl">{failed ? "Reconstruction stopped" : "Starting 3D reconstruction"}</p>

            <div role="status" className="mt-4 rounded bg-gray-50 p-2 font-mono text-sm text-gray-700 break-words">
                Status: {status}
            </div>

            {(uploading || processing) && (
                <div className="mt-4">
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(pct)}
                        aria-label={uploading ? "Upload progress" : "Processing progress"}
                        className="h-2.5 w-full rounded-full bg-gray-200"
                    >
                        <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    {uploading && <p className="mt-1 text-xs tabular-nums text-gray-600">{upload.done} of {upload.total} photos uploaded</p>}
                </div>
            )}

            <button
                type="button"
                onClick={onStop}
                className="mt-4 h-10 w-full border border-amber-500 bg-moody-blue text-sm font-bold text-light-white md:h-8 md:w-48"
            >
                {failed ? "Back to editing" : "Stop reconstruction"}
            </button>
        </div>
    );
}