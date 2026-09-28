import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, CheckSquare, ArrowUpRight } from 'lucide-react';

// --- Types ---
export interface ProcessedImage {
  id: string;
  url: string;
  lat: number;
  lng: number;
  alt: number;
  isActive?: boolean;
}

interface ProcessingPageProps {
  initialImages?: ProcessedImage[]; // Passed from your previous "Create Model" page
}

// --- Mock Data Fallbacks ---
const MOCK_IMAGES: ProcessedImage[] = [
  { id: '1', url: '/api/placeholder/40/40', lat: 37.77493, lng: -122.41920, alt: 1.4 },
  { id: '2', url: '/api/placeholder/40/40', lat: 37.77503, lng: -122.41936, alt: 4.2 },
  { id: '3', url: '/api/placeholder/40/40', lat: 37.77508, lng: -122.41950, alt: 2.6 },
  { id: '4', url: '/api/placeholder/40/40', lat: 37.77477, lng: -122.41933, alt: 2.6 },
  { id: '5', url: '/api/placeholder/40/40', lat: 37.77493, lng: -122.41963, alt: 1.2, isActive: true },
  { id: '6', url: '/api/placeholder/40/40', lat: 37.77483, lng: -122.41948, alt: 3.9 },
];

const PIPELINE_STEPS = [
  { id: 'det', title: 'Feature Detection', details: '2,847 keypoints · 6 images', time: '2.2s' },
  { id: 'mat', title: 'Feature Matching', details: '15 pairs · 94.3% inlier ratio', time: '1.8s' },
  { id: 'pose', title: 'Pose Estimation', details: '6/6 cameras · reprojection 0.84 px', time: '2.4s' },
  { id: 'dense', title: 'Dense Reconstruction', details: '42,893 pts · 94.7% surface coverage', time: '3.6s' },
  { id: 'mesh', title: 'Mesh & Texture', details: '28,447 verts · 56,891 faces · 4096 px', time: '2.8s' },
];

const LOG_OUTPUT = [
  "[00:00.0] Initializing photogrammetry pipeline...",
  "[00:00.2] Loaded 6 images from worker queue",
  "[00:00.5] Detected EXIF GPS: 6/6 images with coordinates",
  "[00:01.1] Running SIFT feature detection on image set...",
  "[00:02.1] Keypoints detected: 2,847 across 6 images",
  "[00:02.4] Building vocabulary tree for descriptor indexing...",
  "[00:03.0] Matching image pairs: 15/15 complete",
  "[00:03.5] RANSAC filtering: threshold=0.5 px, 94.3% inliers",
  "[00:03.9] Camera pose estimation started...",
  "[00:04.8] Bundle adjustment iter 1 - reprojection error: 2.14 px",
  "[00:05.2] Bundle adjustment iter 5 - reprojection error: 0.97 px",
  "[00:05.7] Bundle adjustment iter 9 - reprojection error: 0.84 px",
  "[00:06.2] Pose estimation converged ✓",
  "[00:06.4] Starting dense MVS depth map computation...",
  "[00:07.1] Depth map 1/6 - complete (1.2 m alt)",
  "[00:07.5] Depth map 2/6 - complete (1.2 m alt)",
  "[00:07.9] Depth map 3/6 - complete (2.5 m alt)",
  "[00:08.3] Depth map 4/6 - complete (2.5 m alt)",
  "[00:08.7] Depth map 5/6 - complete (4.0 m alt)",
  "[00:09.0] Depth map 6/6 - complete (4.0 m alt)",
  "[00:09.2] Dense cloud fusion: 42,893 points",
  "[00:09.5] Surface coverage estimate: 94.7%",
  "[00:09.8] Running Poisson surface reconstruction (depth=9)...",
  "[00:11.1] Mesh generated: 28,447 vertices 56,891 faces",
  "[00:11.5] Generating texture atlas 4096x4096...",
  "[00:12.3] UV unwrapping complete - 0 degenerate faces",
  "[00:12.9] Projecting textures from 6 source images...",
  "[00:13.2] ✓ Model ready for review"
];

export default function ProcessingPage({ initialImages }: ProcessingPageProps) {
  // Use passed images or fall back to mock data for demonstration
  const [images] = useState<ProcessedImage[]>(initialImages || MOCK_IMAGES);
  
  // Ref to keep logs scrolled to bottom if you implement real-time streaming
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0b10] text-gray-400 font-sans p-6 flex flex-col selection:bg-blue-500/30">
      
      {/* Top Navigation / Header */}
      <header className="flex justify-between items-center mb-6 px-2">
        <div className="flex items-center space-x-4">
          <span className="text-gray-500 tracking-widest text-xs font-semibold uppercase">Processing</span>
          <h1 className="text-gray-200 text-sm font-medium tracking-wide">Quick Point Cloud</h1>
        </div>
        
        {/* Progress Bar */}
        <div className="flex items-center space-x-3 w-48">
          <div className="h-[2px] w-full bg-gray-800">
            <div className="h-full bg-indigo-500 w-full"></div>
          </div>
          <span className="text-xs text-gray-500 font-mono">100%</span>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 grid grid-cols-[280px_1fr_320px] gap-6 overflow-hidden">
        
        {/* Left Column: Worker Pipeline */}
        <div className="bg-[#0f111a] border border-gray-800/50 rounded-lg flex flex-col p-5">
          <h2 className="text-xs font-semibold tracking-widest text-gray-600 mb-6 uppercase">Worker Pipeline</h2>
          
          <div className="flex-1 space-y-6">
            {PIPELINE_STEPS.map((step) => (
              <div key={step.id} className="flex items-start">
                <CheckCircle2 className="w-5 h-5 text-indigo-400 mr-4 flex-shrink-0 bg-white rounded-full" />
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-gray-200 text-sm font-medium">{step.title}</span>
                    <span className="text-xs font-mono text-gray-500">{step.time}</span>
                  </div>
                  <p className="text-xs text-gray-500 font-mono leading-relaxed">{step.details}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-4 mt-auto border-t border-gray-800/50 text-xs">
            <span className="text-gray-500">{images.length} images queued</span>
            <span className="text-gray-300 font-medium">Complete</span>
          </div>
        </div>

        {/* Center Column: Worker Log */}
        <div className="bg-[#0f111a] border border-gray-800/50 rounded-lg flex flex-col">
          <div className="flex justify-between items-center p-4 border-b border-gray-800/50">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
              <h2 className="text-xs font-semibold tracking-widest text-gray-600 uppercase">Worker Log</h2>
            </div>
            <span className="text-xs text-gray-600 font-mono">{LOG_OUTPUT.length}/28</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs text-gray-400/80 leading-relaxed scrollbar-minimal">
            {LOG_OUTPUT.map((log, idx) => {
              // Highlight specific success lines like the image
              const isHighlight = log.includes('✓') || log.includes('converged');
              return (
                <div key={idx} className={isHighlight ? "text-gray-200" : ""}>
                  {log}
                </div>
              );
            })}
            <div ref={logsEndRef} />
          </div>
        </div>

        {/* Right Column: Image List */}
        <div className="bg-transparent flex flex-col">
          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {images.map((img) => (
              <div key={img.id} className="flex items-center group">
                <CheckSquare className="w-4 h-4 text-indigo-500 mr-4 opacity-80" />
                
                <div className="w-10 h-10 bg-gray-800 rounded mr-3 overflow-hidden border border-gray-700/50">
                  <img src={img.url} alt={`Coord ${img.lat}`} className="w-full h-full object-cover" />
                </div>
                
                <div className="flex-1 flex flex-col justify-center">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono text-gray-400">
                      {img.lat}° {img.lng}°
                    </span>
                    {img.isActive && (
                      <span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] rounded font-medium">
                        Active
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-gray-500 mt-0.5">{img.alt} m</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>

      {/* Bottom Action Bar */}
      <footer className="mt-8 flex justify-center">
        <button className="flex items-center space-x-2 px-8 py-3 bg-[#161822] border border-gray-700/50 hover:bg-[#1c1f2b] transition-colors rounded text-sm text-gray-300 font-medium tracking-wide">
          <span>VIEW POINT CLOUD</span>
          <ArrowUpRight className="w-4 h-4 text-indigo-400" />
        </button>
      </footer>
      
    </div>
  );
}