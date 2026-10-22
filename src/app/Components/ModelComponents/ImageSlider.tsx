import { useCallback, useRef, useState } from "react";
import type { ODMEdits } from "./ImageEditing";

interface ImageSliderProps {
  imageUrl: string;
  edits?: ODMEdits;
}

type Mode = "compare" | "raw" | "edited";

const MODES: { id: Mode; label: string }[] = [
  { id: "compare", label: "Compare" },
  { id: "raw", label: "Raw" },
  { id: "edited", label: "Edited" },
];

function previewFilter(edits?: ODMEdits): string | undefined {
  if (!edits) return undefined;
  const pct = (v: number) => Math.max(0, 100 + (v || 0));
  return `brightness(${pct(edits.exposure)}%) contrast(${pct(edits.contrast)}%) saturate(${pct(edits.saturation)}%)`;
}

export default function ImageSlider( { imageUrl, edits }: ImageSliderProps ) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [mode, setMode] = useState<Mode>("compare");

  const moveTo = useCallback((clientX: number) => {
    if (!containerRef.current) return;

    const {left, width} = containerRef.current.getBoundingClientRect();

    // const x = clientX - bounds.left;
    // let percentage = (x / bounds.width) * 100;

    // if (percentage < 0) percentage = 0;
    // if (percentage > 100) percentage = 100;

    if (width === 0) return;
    setPosition(Math.min(100, Math.max(0, ((clientX - left) / width) * 100)));
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(e.clientX);
  };
 
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") setPosition((p) => Math.max(0, p - step));
    else if (e.key === "ArrowRight") setPosition((p) => Math.min(100, p + step));
    else if (e.key === "Home") setPosition(0);
    else if (e.key === "End") setPosition(100);
    else return;
    e.preventDefault();
  };

  const filter = previewFilter(edits);

  // const startDrag = () => {
  //   const stopDrag = () => {
  //     window.removeEventListener("mousemove", onMouseMove);
  //     window.removeEventListener("mouseup", stopDrag);
  //   };

  //   const onMouseMove = (e) => {
  //     handleMove(e.clientX);
  //   };

  //   window.addEventListener("mousemove", onMouseMove);
  //   window.addEventListener("mouseup", stopDrag);
  // };

  // const startTouch = () => {
  //   const stopTouch = () => {
  //     window.removeEventListener("touchmove", onTouchMove);
  //     window.removeEventListener("touchend", stopTouch);
  //   };

  //   const onTouchMove = (e) => {
  //     handleMove(e.touches[0].clientX);
  //   };
  //   window.addEventListener("touchmove", onTouchMove);
  //   window.addEventListener("touchend", stopTouch);
  // };

  // const generatePreviewFilter = () => {
  //   if (!edits) return "";
    
  //   const brightness = 100 + (edits.exposure || 0);
  //   const contrast = 100 + (edits.contrast || 0);
  //   const saturation = 100 + (edits.saturation || 0);

  //   return `
  //     brightness(${brightness}%)
  //     contrast(${contrast}%)
  //     saturate(${saturation}%)
  //   `.trim();
  // }

  // const [currentComparison, setCurrentComparison] = useState<string>('compare');
  // const toggleComparison = (selectedToggle:string) => {
  //   if (selectedToggle === 'compare'){
  //     setCurrentComparison('compare');

  //   }else if (selectedToggle === 'raw'){
  //     setCurrentComparison('raw');

  //   }else if (selectedToggle === 'edited'){
  //     setCurrentComparison('edited');

  //   }
  // }

  return (
    <div className="relative w-full h-full flex justify-center items-center">
      <div
        ref={containerRef}
        className="relative w-full max-w-lg md:max-w-xl aspect-3/2 md:aspect-7/5 bg-dark-gray rounded-sm shadow-2xl overflow-hidden select-none"
      >
        {!imageUrl ? (
          <p className="absolute inset-0 grid place-content-center text-sm text-light-white/70">
            Select an image to preview
          </p>
        ) : (
          <>
            {/* Base layer: the edited image (or the raw one in "Raw" mode). One image, not three stacked copies. */}
            <img
              src={imageUrl}
              alt={mode === "raw" ? "Original" : "Edited preview"}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ filter: mode === "raw" ? undefined : filter }}
              draggable={false}
            />
 
            {mode === "compare" && (
              <>
                {/* Raw image revealed on the left of the divider */}
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
                >
                  <img src={imageUrl} alt="Original" className="absolute inset-0 w-full h-full object-contain" draggable={false} />
                </div>
 
                {/* Drag surface + divider */}
                <div
                  className="absolute inset-0 touch-none cursor-ew-resize"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                >
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Compare original and edited image"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(position)}
                    onKeyDown={onKeyDown}
                    className="absolute top-0 h-full w-0.5 bg-light-white shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-white"
                    style={{ left: `${position}%`, transform: "translateX(-50%)" }}
                  >
                    <div className="absolute top-1/2 left-1/2 w-3 h-10 bg-mooder-blue border-4 border-purple rounded-full -translate-x-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </>
            )}
          </>
        )}
 
        {/* Mode buttons are siblings of the drag surface, so pressing one can no longer move the divider */}
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          {MODES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={`bg-black/50 text-white px-3 py-1 rounded-lg text-sm backdrop-blur-sm hover:bg-trendy-blue ${mode === id ? "" : "opacity-60"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}