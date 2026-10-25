import { driver, type DriveStep, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import "./tour.css";
import { decoratePopover } from "./TourCard";

export type TourId =
  | "onboarding"
  | "model-library"
  | "model-creation"
  | "camera-capture"
  | "image-editing"
  | "model-processing"
  | "model-viewer"
  | "model-editor"
  | "scene-library"
  | "scene-editor"
  | "floor-plan"
  | "scene-viewer";

export type TourStep = DriveStep & { notice?: string; clip?: false | string };

const CLIP_ROOT = "/tour-clips";
/** Set to false to hide the video area entirely on cards whose clip isn't recorded yet. */
const SHOW_PLACEHOLDERS = true;

const KEY = (id: TourId) => `areyes-tour-done:${id}`;
const t = (name: string) => `[data-tour="${name}"]`;

const PIPELINE = "Capture → Align → Reconstruct → Refine → Optimize → Deploy.";
const STAY = "Please stay on this page until processing finishes.";

const tours: Record<TourId, TourStep[]> = {
  /* ---------------- Onboarding ----------------
   * Steps 1-5 are centred overview cards (no element), so this tour also works when replayed
   * from any page. Steps 6-8 point at the onboarding form and are skipped everywhere else. */
  onboarding: [
    { popover: { title: "Welcome to AR-EYES", description: "Turn photos into 3D models, arrange them into scenes, and view them in AR. Here’s a quick look at how it works." } },
    { popover: { title: "Photograph your subject", description: "Walk around an object and take overlapping photos with the guided camera, or upload photos you already have." } },
    { notice: STAY, popover: { title: "We build the 3D model", description: "Our servers turn your photos into a model. It can take a while, and you’ll see its progress on the processing page." } },
    { popover: { title: "Compose a scene", description: "Place your models in a scene, draw a floor plan to build rooms, and save viewpoints to show off the best angles." } },
    { notice: "AR and VR need a WebXR-capable device and browser, plus an HTTPS connection.", popover: { title: "Share it, view it in AR", description: "Share a link or choose who can see your scene, then open it in AR or VR." } },
    { element: t("onboarding-name"), clip: false, popover: { title: "Pick a display name", description: "This is how you’ll appear to other creators.", side: "right" } },
    { element: t("onboarding-bio"), clip: false, popover: { title: "Add a short bio", description: "Optional. Tell people what you like to create.", side: "right" } },
    { element: t("onboarding-submit"), clip: false, popover: { title: "Start creating", description: "Save your profile to open the Model Library.", side: "right" } },
  ],

  /* ---------------- Models ---------------- */
  "model-library": [
    { popover: { title: "Welcome to the Model Library", description: "Create your own models here, or discover models made by others." } },
    { element: t("model-tabs"), popover: { title: "Your Models / Explore", description: "Switch between models you made and public models from the community.", side: "bottom" } },
    { element: t("model-create"), popover: { title: "Create new", description: "Turn a set of photos into a 3D model.", side: "right" } },
    { element: t("upload-card"), popover: { title: "Upload models", description: "Already have a model? Upload it here or in the Scene Builder. Currently only .glb files are supported.", side: "bottom" } },
    { element: t("model-card"), popover: { title: "Model card", description: "Click to open. A delete button appears when you hover over one of your own models.", side: "bottom" } },
  ],

  "model-creation": [
    { popover: { title: "Welcome to Model Creation", description: "There are two ways to add photos: the camera or an upload. Photogrammetry needs overlapping photos (more than 60% overlap) taken all the way around the subject. Take as many as you can." } },
    { element: t("camera-card"), popover: { title: "Capture with camera", description: "Use the guided camera (Normal, Manual, Auto Assist or AR) to photograph your subject.", side: "bottom" } },
    { element: t("upload-card"), popover: { title: "Upload photos", description: "Already have photos? Upload a batch (JPG or PNG, up to 150 images).", side: "bottom" } },
    {
      element: t("pipeline"),
      notice: "Reflective surfaces and repetitive patterns often perform worst. Subjects with lots of distinct detail, like a wooden log, work best.",
      popover: { title: "Photogrammetry pipeline", description: `${PIPELINE} This is what happens to your photos.`, side: "top" },
    },
  ],

  "camera-capture": [
    { popover: { title: "Capture for 3D", description: "Photogrammetry matches points across overlapping photos. A few habits make the difference between a clean model and a failed one." } },
    { element: t("cam-modes"), popover: { title: "Pick a camera mode", description: "Choose how you want to shoot: Normal, Manual, Auto Assist or AR.", side: "bottom" } },
    { element: t("cam-viewfinder"), popover: { title: "Fill the frame", description: "Keep the subject sharp and filling roughly 60–80% of the view. Soft, even light works best, so skip the flash and harsh sun.", side: "top" } },
    { element: t("cam-exposure"), popover: { title: "Lock exposure and focus", description: "Brightness that changes between shots makes colours inconsistent. Lock exposure and focus where your mode allows it, and don’t zoom while scanning.", side: "left" } },
    { element: t("cam-shutter"), popover: { title: "Walk three rings", description: "Circle the subject at a low, a middle and a high angle. Move about 10–15° between shots so each photo overlaps the last by 70% or more.", side: "top" } },
    { element: t("cam-counter"), popover: { title: "Count sharp shots", description: "Aim for 60–150 sharp photos for a tabletop object. Retake any that came out blurry.", side: "bottom" } },
    { element: t("cam-done"), popover: { title: "Finish and review", description: "When you’ve gone all the way around, finish here to review and edit your photos.", side: "top" } },
  ],

  "image-editing": [
    { element: t("img-grid"), notice: "A smaller set of sharp photos beats a large set of soft ones.", popover: { title: "Review every photo", description: "Zoom in and remove anything blurry, dark or off-subject.", side: "top" } },
    { element: t("img-tools"), popover: { title: "Edit before you submit", description: "Use the editing tools to fix photos that need it, and keep edits consistent across the set.", side: "left" } },
    { element: t("img-submit"), popover: { title: "Start building", description: "When you’re happy with the set, submit it. Our servers take over from here.", side: "top" } },
  ],

  "model-processing": [
    { notice: STAY, popover: { title: "Your model is being built", description: "Photogrammetry runs on our servers and can take a while." } },
    { element: t("process-stages"), popover: { title: "Six stages", description: `${PIPELINE} Each one is ticked off as it completes.`, side: "bottom" } },
    { element: t("process-status"), notice: STAY, popover: { title: "Live status", description: "Progress and any messages appear here. When it’s done, you can open your model in the viewer.", side: "top" } },
  ],

  "model-viewer": [
    { element: t("model-toolbar"), popover: { title: "Toolbar", description: "Edit crop and scale (owners only), share the model, or toggle the point cloud.", side: "bottom" } },
    { element: t("model-title"), popover: { title: "Model name", description: "This is the name of your model.", side: "left" } },
  ],

  "model-editor": [
    { element: t("model-crop"), popover: { title: "Crop away the background", description: "Trim stray points and surroundings so only your subject remains. Owners only.", side: "right" } },
    { element: t("model-scale"), popover: { title: "Set the real-world scale", description: "Scale the model to its true size so measurements and AR placement match.", side: "right" } },
    { element: t("model-save"), popover: { title: "Save your edits", description: "Save to keep your changes. Everyone who opens this model sees the cropped, scaled version.", side: "bottom" } },
  ],

  /* ---------------- Scenes ---------------- */
  "scene-library": [
    { popover: { title: "Welcome to the Scene Library", description: "Manage your own scenes here, or discover scenes made by others." } },
    { element: t("scene-tabs"), popover: { title: "Your Scenes / Explore", description: "Switch between scenes you made and public scenes from the community.", side: "bottom" } },
    { element: t("scene-create"), popover: { title: "Create new", description: "Start a blank scene in the builder.", side: "right" } },
    { element: t("scene-card"), popover: { title: "Scene card", description: "Click to open. A delete button appears when you hover over one of your own scenes.", side: "bottom" } },
  ],

  "scene-editor": [
    { popover: { title: "Welcome to the Scene Builder", description: "Build your own room, or create specialized viewpoints and show them in AR mode." } },
    { element: t("scene-sidebar"), popover: { title: "Layers", description: "Every object in your scene is listed here. Select, rename, hide or reorder them, and upload your own models.", side: "right" } },
    { element: t("scene-tools"), popover: { title: "Toolbar", description: "This is your main toolkit for working with the scene.", side: "top" } },
    { element: t("tool-transform"), popover: { title: "Transform tools", description: "Select, move, rotate or scale objects in 3D space.", side: "top" } },
    { element: t("tool-actions"), popover: { title: "Object actions", description: "Lock objects to prevent accidental edits, or delete them.", side: "top" } },
    { element: t("tool-add"), popover: { title: "Quick add", description: "Instantly add a basic box to your scene.", side: "top" } },
    { element: t("viewpoint-panel"), popover: { title: "Viewpoints", description: "Save camera angles around your scene. Visitors can jump between them in the viewer.", side: "top" } },
    { element: t("object-properties"), popover: { title: "Properties", description: "Select an object to edit its position, rotation, scale and material.", side: "left" } },
    { element: t("save-status"), popover: { title: "Autosave", description: "Your scene saves automatically. This shows Saving…, Saved or Not saved.", side: "bottom" } },
    { element: t("share-btn"), popover: { title: "Share", description: "Make the scene public, link-only, or whitelist specific people. You must be signed in as the owner.", side: "bottom" } },
    { element: t("toggle-2d"), popover: { title: "2D / 3D", description: "Switch to the floor plan editor to draw walls, then back to 3D.", side: "bottom" } },
    { element: t("settings-btn"), popover: { title: "Settings", description: "Scene settings and keyboard shortcuts. Shortcut: Ctrl + ,", side: "bottom" } },
  ],

  "floor-plan": [
    { element: t("plan-canvas"), popover: { title: "Draw your floor plan", description: "Click to drop wall corners, then click the first corner again to close the room.", side: "right" } },
    { element: t("plan-tools"), popover: { title: "Drawing tools", description: "Switch between drawing, selecting and deleting walls.", side: "right" } },
    { element: t("plan-wall-settings"), popover: { title: "Wall settings", description: "Set wall thickness and height before you build.", side: "left" } },
    { element: t("plan-extrude"), popover: { title: "Build the 3D room", description: "Extrude your outline into walls. You can edit the plan and extrude again at any time.", side: "left" } },
    { element: t("toggle-2d"), popover: { title: "Back to 3D", description: "Switch back to the 3D view to place models inside your new room.", side: "bottom" } },
  ],

  "scene-viewer": [
    { element: t("viewer-bar"), popover: { title: "Viewer bar", description: "Scene info and, if you own it, a shortcut back to the editor.", side: "bottom" } },
    { element: t("viewpoint-bar"), popover: { title: "Viewpoints", description: "Jump between the camera viewpoints the creator saved.", side: "top" } },
    { element: t("xr-btn"), notice: "Needs a WebXR-capable device and browser, plus an HTTPS connection.", popover: { title: "View in AR / VR", description: "Enter immersive mode to walk through the scene or place it in your space.", side: "bottom" } },
  ],
};

let active: Driver | null = null;
let replacing = false;

export function hasSeenTour(id: TourId): boolean {
  try {
    return !!localStorage.getItem(KEY(id));
  } catch {
    return false;
  }
}

export function startTour(id: TourId, opts: { force?: boolean } = {}) {
  if (!opts.force && hasSeenTour(id)) return;

  // Skip steps whose element isn't on screen, but remember each step's authored position
  // so clip filenames stay stable (01.mp4 is always the first step in the list above).
  const authored = tours[id]
    .map((step, n) => ({ step, n }))
    .filter(({ step }) => !step.element || document.querySelector(step.element as string));
  if (authored.length === 0) return;

  if (active) {
    replacing = true; // swapping tours is not "finishing" the old one
    active.destroy();
    replacing = false;
  }

  active = driver({
    steps: authored.map((a) => a.step),
    popoverClass: "tour-card",
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    allowClose: true,
    stagePadding: 6,
    stageRadius: 8,
    popoverOffset: 14,
    overlayOpacity: 0.62,
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Done",
    onPopoverRender: (popover, { state }) => {
      const i = state.activeIndex ?? 0;
      const { step, n } = authored[i];
      decoratePopover(popover, {
        src: step.clip === false ? undefined : (step.clip ?? `${CLIP_ROOT}/${id}/${String(n + 1).padStart(2, "0")}.mp4`),
        label: step.popover?.title ?? "Tour clip",
        placeholders: SHOW_PLACEHOLDERS,
        notice: step.notice,
        index: i,
        total: authored.length,
        hue: (n * 53 + 190) % 360,
      });
    },
    onDestroyed: () => {
      if (replacing) return;
      active = null;
      try {
        localStorage.setItem(KEY(id), "1");
      } catch {
        /* ignore */
      }
    },
  });
  active.drive();
}

/** Close any running tour without marking it as seen. Call from a page's cleanup when it unmounts. */
export function stopTour() {
  if (!active) return;
  replacing = true; // leaving the page is not "finishing" the tour
  active.destroy();
  replacing = false;
  active = null;
}

export function resetTours() {
  (Object.keys(tours) as TourId[]).forEach((id) => {
    try {
      localStorage.removeItem(KEY(id));
    } catch {
      /* ignore */
    }
  });
}