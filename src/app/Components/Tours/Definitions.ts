import type { TourDef, TourMedia } from "./Types";

const RECORDED = new Set<string>([
  "photogrammetry_vid.mp4",
  "videoPlaceholder.mp4",
]);

const clip = (file: string, label: string): TourMedia => ({
  label,
  src: RECORDED.has(file) ? `/tour-clips/${file}` : undefined,
  poster: RECORDED.has(file) ? `/tour-clips/${file.replace(/\.\w+$/, ".jpg")}` : undefined,
});

/** Tour 1: capture screen (camera input) */
export const cameraTour: TourDef = {
  id: "camera",
  steps: [
    {
      id: "intro",
      title: "Shoot for 3D, not for Instagram",
      text: "Photogrammetry rebuilds a model by matching points across overlapping photos. Six habits separate a clean mesh from a failed solve.",
      media: clip("photogrammetry_vid.mp4", "Capture overview"),
    },
    {
      id: "light",
      target: "c-light",
      side: "bottom",
      align: "end",
      title: "Use soft, even light",
      text: "Overcast skies or diffuse indoor light work best. Hard shadows move as you walk around and confuse matching.",
      media: clip("photogrammetry_vid.mp4", "Soft light"),
    },
    {
      id: "background",
      target: "c-bg",
      side: "top",
      title: "Model Backgrounds",
      text: "Having a plain background help makes better models. Avoid messy, reflective, and noisy backgrounds. If unavoidable, use multiple plain white papers as its backdrop",
      media: clip("photogrammetry_vid.mp4", "BG Plain"),
    },
    {
      id: "lock",
      target: "c-lock",
      side: "top",
      title: "Lock exposure and focus",
      text: "Auto exposure shifts between frames and breaks colour consistency. Press and hold to lock, and don’t zoom mid-scan.",
      media: clip("photogrammetry_vid.mp4", "AE/AF lock"),
    },
    {
      id: "orbit",
      target: "c-orbit",
      side: "top",
      title: "Orbit in three rings",
      text: "Walk a full circle at a low, a middle and a high angle. Keep the subject filling roughly 60–80% of the frame.",
      media: clip("photogrammetry_vid.mp4", "Three orbit rings"),
    },
    {
      id: "overlap",
      target: "c-overlap",
      side: "left",
      title: "Keep 70% overlap or more",
      text: "Each shot should share most of its view with the one before. Step about 10–15° around the subject between photos.",
      media: clip("photogrammetry_vid.mp4", "Overlap meter"),
    },
    {
      id: "count",
      target: "c-shots",
      side: "bottom",
      align: "start",
      title: "Count sharp frames only",
      text: "Aim for 30–100 sharp photos for a tabletop object. Shiny, transparent or moving surfaces rarely reconstruct, so dull them with matte spray or leave them out.",
      media: clip("photogrammetry_vid.mp4", "Shot counter"),
    },
  ],
};

/** Tour 2: editor (import, boxes, floor plan, viewpoints, WebXR) */
export const editorTour: TourDef = {
  id: "editor",
  steps: [
    {
      id: "welcome",
      title: "Build a space in five moves",
      text: "Import a model, block it out with boxes, draw walls from a floor plan, save viewpoints, then step inside with WebXR.",
      media: clip("videoPlaceholder.mp4", "Editor overview"),
    },
    {
      id: "import",
      target: "t-import",
      side: "right",
      align: "start",
      title: "Import a model",
      text: "Drop a .glb or .gltf file into the viewport, or tap Import. Check the scale straight away so one unit equals one metre.",
      media: clip("videoPlaceholder.mp4", "Importing a model"),
    },
    {
      id: "box",
      target: "t-box",
      side: "right",
      align: "start",
      title: "Add boxes",
      text: "Tap Add box, click in the scene to place it, then drag the handles to resize. Use boxes as stand-ins for furniture.",
      media: clip("videoPlaceholder.mp4", "Placing a box"),
    },
    {
      id: "plan",
      target: "t-plan",
      side: "right",
      align: "start",
      title: "Draw a 2D floor plan",
      text: "Switch to plan view and click to drop wall corners. Click the first corner again to close the room.",
      media: clip("videoPlaceholder.mp4", "Drawing walls"),
    },
    {
      id: "extrude",
      target: "e-height",
      side: "top",
      title: "Extrude walls",
      text: "Set the wall height, then press Extrude. Walls grow straight up from your floor plan outline.",
      media: clip("videoPlaceholder.mp4", "Extruding walls"),
    },
    {
      id: "views",
      target: "v-strip",
      side: "top",
      title: "Save viewpoints",
      text: "Frame the camera, press +, and name the view. Viewpoints become jump points for guided walkthroughs.",
      media: clip("videoPlaceholder.mp4", "Saving a viewpoint"),
    },
    {
      id: "xr",
      target: "t-xr",
      side: "right",
      align: "end",
      title: "Step inside with WebXR",
      text: "Open the page over HTTPS on a WebXR-capable headset or phone, then press WebXR and allow access. Your first viewpoint is where you start.",
      media: clip("videoPlaceholder.mp4", "Entering WebXR"),
    },
  ],
};