import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

export type TourId =
  | "scene-editor"
  | "scene-viewer"
  | "scene-library"
  | "model-library"
  | "model-creation"
  | "model-viewer";

const KEY = (id: TourId) => `areyes-tour-done:${id}`;
const t = (name: string) => `[data-tour="${name}"]`;

const tours: Record<TourId, DriveStep[]> = {
  "model-library": [
    {
      popover: {
        title: "Welcome to the Model Library",
        description: "You will be creating your own models here or discover models made by others",
      },
    },
    { element: t("model-tabs"), popover: { title: "Your Scenes / Explore", description: "Switch between scenes you made and public scenes from the community.", side: "bottom" } },
    { element: t("model-create"), popover: { title: "Create new", description: "Start a blank scene in the builder.", side: "right" } },
    { element: t("upload-card"), popover: { title: "Upload Models", description: "Already have a model? Upload the model here or in the Scene Builder. (Currently we only support .glb files)", side: "bottom" } },
    { element: t("model-card"), popover: { title: "Model card", description: "Click to open. A delete button will be revealed when you hover on your personal model.", side: "bottom" } },
  ],

  "model-creation": [
    {
      popover: {
        title: "Welcome to the Model Creation Page",
        description: "There are two image input options: Camera and Upload images. Photogrammetry requires you to take overlapping images (>60% overlapped) in 360°. Do try and take as many images as possible",
      },
    },
    { element: t("camera-card"), popover: { title: "Capture with camera", description: "Use the guided camera (Normal, Manual, Auto Assist or AR) to photograph your subject.", side: "bottom" } },
    { element: t("upload-card"), popover: { title: "Upload photos", description: "Already have photos? Upload a batch (JPG or PNG, up to 150 images).", side: "bottom" } },
    { element: t("pipeline"), popover: { title: "Photogrammetry pipeline", description: "Capture → Align → Reconstruct → Refine → Optimize → Deploy. This is what happens to your photos. \nModels with reflective material and repetitive patterns often performs worst. Best if the model has many feature points (e.g. wooden log).", side: "top" } },
  ],

  "model-viewer": [
    { element: t("model-toolbar"), popover: { title: "Toolbar", description: "Edit crop and scale (owners only), share the model, or toggle the point cloud.", side: "bottom" } },
    { element: t("model-title"), popover: { title: "Model name", description: "This is the name of your model.", side: "left" } },
    // { element: t("model-share"), popover: { title: "Sharing your model", description: "You can share the models you have created here directly.", side: "left" } },
  ],

  "scene-library": [
    {
      popover: {
        title: "Welcome to the Scene Library",
        description: "You will be handling your own scenes here or discover scenes made by others",
      },
    },
    { element: t("scene-tabs"), popover: { title: "Your Scenes / Explore", description: "Switch between scenes you made and public scenes from the community.", side: "bottom" } },
    { element: t("scene-create"), popover: { title: "Create new", description: "Start a blank scene in the builder.", side: "right" } },
    { element: t("scene-card"), popover: { title: "Scene card", description: "Click to open. A delete button will be revealed when you hover on your personal scene.", side: "bottom" } },
  ],
  
  "scene-editor": [
    {
      popover: {
        title: "Welcome to the Scene Builder",
        description: "You can build your own room or create specialized viewpoints and show in AR mode",
      },
    },
    { element: t("scene-sidebar"), popover: { title: "Layers", description: "Every object in your scene is listed here. Select, rename, hide or reorder them, and upload your own models.", side: "right" } },
    { element: t("scene-tools"), popover: { title: "Toolbar", description: "This is your main toolkit for manipulating the scene.", side: "top" } },
    { element: t("tool-transform"), popover: { title: "Transform Tools", description: "Select, move, rotate, or scale your objects in the 3D space.", side: "top" } },
    { element: t("tool-actions"), popover: { title: "Object Actions", description: "Lock objects to prevent accidental edits, or delete them entirely.", side: "top" } },
    { element: t("tool-add"), popover: { title: "Quick Add", description: "Instantly spawn a basic primitive box into your scene.", side: "top" } },
    
    { element: t("object-properties"), popover: { title: "Properties", description: "Select an object to edit its position, rotation, scale and material.", side: "left" } },
    { element: t("save-status"), popover: { title: "Autosave", description: "Your scene saves automatically. This shows Saving…, Saved or Not saved.", side: "bottom" } },
    { element: t("share-btn"), popover: { title: "Share", description: "Make the scene public, link-only or whitelist specific people. You must be signed in as the owner.", side: "bottom" } },
    { element: t("toggle-2d"), popover: { title: "2D / 3D", description: "Switch to the floor plan editor to draw walls, then back to 3D.", side: "bottom" } },
    { element: t("settings-btn"), popover: { title: "Settings", description: "Scene settings and keyboard shortcuts. Shortcut: Ctrl + ,", side: "bottom" } },
  ],

  "scene-viewer": [
    { element: t("viewer-bar"), popover: { title: "Viewer bar", description: "Scene info and, if you own it, a shortcut back to the editor.", side: "bottom" } },
    { element: t("viewpoint-bar"), popover: { title: "Viewpoints", description: "Jump between camera viewpoints the creator saved.", side: "top" } },
  ],
};

// Skip steps whose element isn't on screen
const present = (steps: DriveStep[]) =>
  steps.filter((s) => !s.element || document.querySelector(s.element as string));

export function startTour(id: TourId, opts: { force?: boolean } = {}) {
  try {
    if (!opts.force && localStorage.getItem(KEY(id))) return;
  } catch { /* storage unavailable, just show it */ }

  const steps = present(tours[id]);
  if (steps.length === 0) return;

  driver({
    steps,
    showProgress: true,
    allowClose: true,
    stagePadding: 6,
    stageRadius: 8,
    overlayOpacity: 0.6,
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Done",
    onDestroyed: () => {
      try { localStorage.setItem(KEY(id), "1"); } catch { /* ignore */ }
    },
  }).drive();
  
}

export function resetTours() {
  (Object.keys(tours) as TourId[]).forEach((id) => localStorage.removeItem(KEY(id)));
}