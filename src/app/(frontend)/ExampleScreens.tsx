import { useState } from "react";
import { cameraTour, editorTour } from "../Components/Tours/Definitions.ts";
import { useTour } from "../Components/Tours/useTours.tsx";

/* ---------- Tour 1: capture screen ---------- */
export function CaptureScreen() {
  const tour = useTour(cameraTour, { autoStart: true }); // plays once for first-time users

  return (
    <div className="camera-view">
      <span data-tour="c-shots">Shots 24 / 80</span>
      <span data-tour="c-light">Light: even</span>
      <span data-tour="c-bg">Background: Plain</span>
      <div data-tour="c-orbit" className="orbit-guide" />
      <div data-tour="c-overlap" className="overlap-meter">72%</div>
      <button data-tour="c-lock">AE/AF lock</button>

      <button onClick={() => tour.start()}>
        Capture tips{tour.seen ? " ✓" : ""}
      </button>
    </div>
  );
}

/* ---------- Tour 2: editor ---------- */
type Tool = "select" | "import" | "box" | "plan" | "views" | "xr";

/** Which tool the app should show as active while each step is open. */
const STEP_TOOL: Record<string, Tool> = {
  welcome: "select",
  import: "import",
  box: "box",
  plan: "plan",
  extrude: "plan",
  views: "views",
  xr: "xr",
};

export function EditorScreen() {
  const [tool, setTool] = useState<Tool>("select");

  const tour = useTour(editorTour, {
    onStepEnter: (step) => setTool(STEP_TOOL[step.id] ?? "select"),
    onFinish: () => setTool("select"),
  });

  const toolButton = (id: Tool, label: string, target?: string) => (
    <button data-tour={target} aria-pressed={tool === id} onClick={() => setTool(id)}>
      {label}
    </button>
  );

  return (
    <div className="editor">
      <nav>
        {toolButton("import", "Import", "t-import")}
        {toolButton("box", "Box", "t-box")}
        {toolButton("plan", "Plan", "t-plan")}
        {toolButton("views", "Views")}
        {toolButton("xr", "WebXR", "t-xr")}
      </nav>

      <main>Viewport (mode: {tool})</main>

      <footer>
        <div data-tour="e-height">
          Wall height <input type="range" min={1.8} max={4} step={0.1} defaultValue={2.4} />
          <button>Extrude</button>
        </div>
        <div data-tour="v-strip">Viewpoints <button>Entry</button> <button>+</button></div>
        <button onClick={() => tour.start()}>Show tour{tour.seen ? " ✓" : ""}</button>
      </footer>
    </div>
  );
}