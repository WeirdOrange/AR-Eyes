import { useRef, useState } from "react";
import type { ODMEdits } from "./ImageEditing";

interface ImageSliderProps {
  imageUrl: string;
  edits?: ODMEdits;
}

export default function ImageSlider( { imageUrl, edits }: ImageSliderProps ) {
  const containerRef = useRef(null);
  const [position, setPosition] = useState(50);

  const handleMove = (clientX) => {
    if (!containerRef.current) return;
    const bounds = containerRef.current.getBoundingClientRect();

    const x = clientX - bounds.left;
    let percentage = (x / bounds.width) * 100;

    if (percentage < 0) percentage = 0;
    if (percentage > 100) percentage = 100;

    setPosition(percentage);
  };

  const startDrag = () => {
    const stopDrag = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", stopDrag);
    };

    const onMouseMove = (e) => {
      handleMove(e.clientX);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", stopDrag);
  };

  const startTouch = () => {
    const stopTouch = () => {
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", stopTouch);
    };

    const onTouchMove = (e) => {
      handleMove(e.touches[0].clientX);
    };
    window.addEventListener("touchmove", onTouchMove);
    window.addEventListener("touchend", stopTouch);
  };

  const generatePreviewFilter = () => {
    if (!edits) return "";
    
    const brightness = 100 + (edits.exposure || 0);
    const contrast = 100 + (edits.contrast || 0);
    const saturation = 100 + (edits.saturation || 0);

    const sepia = (edits.temperature || 0) > 0 ? (edits.temperature || 0) * 0.4 : 0;
    const hueRotate = edits.tint || 0;

    return `
      brightness(${brightness}%)
      contrast(${contrast}%)
      saturate(${saturation}%)
      sepia(${sepia}%)
      hue-rotate(${hueRotate}deg)
    `.trim();
  }

  const [currentComparison, setCurrentComparison] = useState<string>('compare');
  const toggleComparison = (selectedToggle:string) => {
    if (selectedToggle === 'compare'){
      setCurrentComparison('compare');

    }else if (selectedToggle === 'raw'){
      setCurrentComparison('raw');

    }else if (selectedToggle === 'edited'){
      setCurrentComparison('edited');

    }
  }

  return (
    <div className="relative w-full h-full flex justify-center items-center">
      <div
        ref={containerRef}
        onClick={(e) => handleMove(e.clientX)}
        className="relative w-full max-w-lg md:max-w-xl aspect-3/2 md:aspect-7/5 bg-dark-gray rounded-sm shadow-2xl overflow-hidden select-none"
      >
        <p>{currentComparison}</p>
        
        <img
          src={imageUrl}
          alt="Edited"
          className="absolute inset-0 w-full h-full object-contain filter pointer-events-none"
          style={{ filter: generatePreviewFilter() }}
        />


        {currentComparison === 'compare' && (
          <>
          <img
            src={imageUrl}
            alt="Edited"
            className="absolute top-0 left-0 w-full h-full object-contain filter pointer-events-none"
            style={{ filter: generatePreviewFilter() }}
          />

          <div
            className="absolute top-0 left-0 w-full h-full overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <img
              src={imageUrl}
              alt=""
              className="absolute w-full h-full object-contain pointer-events-none"
            />
          </div>
          
          <div
            onMouseDown={startDrag}
            onTouchStart={startTouch}
            className="absolute top-0 h-full w-0.5 bg-light-white shadow-lg"
            style={{ left: `${position}%`, transform: "translateX(-50%)" }}
          >
            <div className="absolute top-1/2 left-1/2 w-3 h-10 bg-mooder-blue border-4 border-purple rounded-full -translate-x-1/2 -translate-y-1/2"></div>
          </div>
          </>
        )}
        {currentComparison === 'raw' && (
          <img
            src={imageUrl}
            alt=""
            className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
          />
        )}
        {currentComparison === 'edited' && (
          <img
            src={imageUrl}
            alt="Edited"
            className="absolute inset-0 w-full h-full object-contain filter pointer-events-none"
            style={{ filter: generatePreviewFilter() }}
          />
        )}


        <div className={`absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-lg text-sm backdrop-blur-sm hover:bg-trendy-blue ${currentComparison === 'compare' ? "" : "opacity-60"}`}
        onClick={() => toggleComparison('compare')}
        >
          Compare
        </div>
        <div className={`absolute top-4 left-26 bg-black/50 text-white px-3 py-1 rounded-lg text-sm backdrop-blur-sm hover:bg-trendy-blue ${currentComparison === 'raw' ? "" : "opacity-60"}`}
        onClick={() => toggleComparison('raw')}
        >
          Raw
        </div>
        <div className={`absolute top-4 left-40 bg-black/50 text-white px-3 py-1 rounded-lg text-sm backdrop-blur-sm hover:bg-trendy-blue ${currentComparison === 'edited' ? "" : "opacity-60"}`}
        onClick={() => toggleComparison('edited')}
        >
          Edited
        </div>
      </div>
    </div>
  );
}