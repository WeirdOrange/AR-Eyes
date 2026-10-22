import { useRef, useEffect, useState } from "react";

interface TerminalProps {
    progress: number;
    imageCount: number;
    statusCode: number | null;
}
type LogEntry = {
    threshold: number;
    time?: string;
    text: string;
    type: 'major' | 'detail';
};

export default function LoadingTerminal ({ progress, imageCount, statusCode }: TerminalProps) {
    // Terminal
    const logsEndRef = useRef<HTMLDivElement>(null);
    const [visibleLogs, setVisibleLogs] = useState<LogEntry[]>([]);
    const [pendingQueue, setPendingQueue] = useState<LogEntry[]>([]);
    const processedThresholds = useRef<Set<number>>(new Set());
    
    const effectiveProgress = statusCode === 45 ? 105 : progress;
    const currentProgress = (progress / 105) * 100;
    const [startTime, setStartTime] = useState<Date | null>(null);
    
    const masterLogs: LogEntry[] = [
        // 0.00% - Task Started / Initializing
        { threshold: 0, text: "IMPORTING IMAGES TO PHOTOGRAMMETRY WORKER", type: "major" },
        { threshold: 1, text: "Initializing photogrammetry pipeline...", type: "detail" },
        { threshold: 2, text: `Loading ${imageCount} images to worker queue`, type: "detail" },
        { threshold: 3, text: `Detected EXIF GPS: 0/${imageCount} images with coordinates`, type: "detail" },
        
        // 4.50% - Feature Detection Phase
        { threshold: 4.50, text: "FEATURE DETECTION", type: "major" },
        { threshold: 6, text: "Running SIFT feature detection on image set...", type: "detail" },
        { threshold: 12, text: `Keypoints detected: ${Math.floor(imageCount * 474.5)} across ${imageCount} images`, type: "detail" },
        { threshold: 18, text: "Building vocabulary tree for descriptor indexing...", type: "detail" },
        
        // 24.75% - Structure from Motion (SfM)
        { threshold: 24.75, text: "STRUCTURE FROM MOTION (SfM)", type: "major" },
        { threshold: 27, text: `Matching image pairs: ${imageCount * 2}/${imageCount * 2} complete`, type: "detail" },
        { threshold: 31, text: "RANSAC filtering: threshold=0.5 px, 94.3% inliers", type: "detail" },
        { threshold: 35, text: "Bundle adjustment iter 5 - reprojection error: 0.97 px", type: "detail" },
        { threshold: 39, text: "Pose estimation converged ✓", type: "detail" },
        
        // 41.63% - Multi-View Stereo (MVS)
        { threshold: 41.63, text: "MULTI-VIEW STEREO (MVS)", type: "major" },
        { threshold: 43, text: "Starting dense MVS depth map computation...", type: "detail" },
        { threshold: 45, text: `Depth map ${Math.floor(imageCount/2)}/${imageCount} - complete (2.5 m alt)`, type: "detail" },
        
        // 46.80% - Dense Cloud Processing
        { threshold: 46.80, text: "POINT CLOUD FILTERING & DENSE RECONSTRUCTION", type: "major" },
        { threshold: 48, text: `Dense cloud fusion: ${Math.floor(imageCount * 7148)} points`, type: "detail" },
        { threshold: 51, text: "Surface coverage estimate: 94.7%", type: "detail" },
        
        // 54.00% - Meshing
        { threshold: 54.00, text: "MESH & TEXTURING", type: "major" },
        { threshold: 56, text: "Running Poisson surface reconstruction (depth=12)...", type: "detail" },
        { threshold: 68, text: `Mesh generated: ${Math.floor(imageCount * 4741)} vertices`, type: "detail" },
        { threshold: 78, text: "Generating texture atlas 4096x4096...", type: "detail" },
        
        // 88.20% - Finalizing Textures
        { threshold: 88.20, text: "TEXTURE PROJECTION & FINALIZING", type: "major" },
        { threshold: 90, text: "UV unwrapping complete - 0 degenerate faces", type: "detail" },
        { threshold: 95, text: `Projecting textures from ${imageCount} source images...`, type: "detail" },
        { threshold: 100, text: "✓ NodeODM base model ready", type: "detail" },
        
        // 105 - Custom Trigger for CloudCompare
        { threshold: 101, text: "MESH OPTIMIZATION", type: "major" },
        { threshold: 102, text: "Translating .laz format to point cloud...", type: "detail" },
        { threshold: 103, text: "Applying 90-degree spatial rotation matrix...", type: "detail" },
        { threshold: 104, text: "Decimating mesh vertices for web optimization...", type: "detail" },
        { threshold: 105, text: "✓ Pipeline Complete!", type: "detail" }
    ];

    useEffect(() => {
        const newLogs = masterLogs.filter(
            log => log.threshold <= effectiveProgress && !processedThresholds.current.has(log.threshold)
        );
        if (newLogs.length > 0) {
            newLogs.forEach(l => processedThresholds.current.add(l.threshold));
            setPendingQueue(prev => [...prev, ...newLogs]);
        }
    }, [effectiveProgress, imageCount])

    useEffect(() => {
        if (pendingQueue.length > 0) {
            const currentStart = startTime || new Date();
            if (!startTime) setStartTime(currentStart);

            const delay = pendingQueue[0].type === 'major' ? 600 : (Math.random() * 250 + 150);

            const timer = setTimeout(() => {
                const timeElapsed = new Date().getTime() - currentStart.getTime();
                const nextLog = { time: new Date(timeElapsed).toISOString().substring(11, 19), ...pendingQueue[0] };
                setVisibleLogs(prev => [...prev, nextLog]);
                setPendingQueue(prev => prev.slice(1));
            }, delay);

            return () => clearTimeout(timer);
        }
    },[pendingQueue]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    },[visibleLogs])

    return (
    <>
    <div className="flex gap-4 bg-light-white border-b h-[16%] p-2 pt-[1%] justify-between cursor-grab active:cursor-grabbing text-dark-black text-xs font-mono text-left items-center">
        <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
            <h2 className="text-xs font-semibold tracking-widest text-gray-600 uppercase">Worker Log</h2>
            <span className="text-xs text-gray-600 font-mono">{visibleLogs.length}/{masterLogs.length}</span>
        </div>
        {startTime &&
                <div>
                    <p>{new Date().getTime() - startTime.getTime()}</p>
                </div>
            }
    </div>

    <div className="flex w-full h-[84%] text-left">        
        <div className="flex-1 overflow-y-auto p-2 space-y-1 font-dm text-[0.55rem] text-text leading-relaxed scrollbar-minimal">
            {visibleLogs.map((log, idx) => {
                if (log.type === 'major') {
                    return (
                        <div key={idx} className="mt-4 mb-2 text-[0.625rem] text-text px-2 py-1 border-l-2 font-dm border-text font-bold uppercase tracking-wider">
                            {log.text}
                        </div>
                    )
                }

                const isHighlight = log.text.includes('✓') || log.text.includes('converged');

                return (
                <div key={idx} className={isHighlight ? "text-black font-bold" : "text-dark-blue"}>
                    <span className="opacity-50 mr-2">{log.time}</span>
                    {log.text}
                </div>
                );
            })}
            {progress < 100 && (
                <div className="animate-pulse w-2 h-3 bg-green-500 inline-block ml-1 mt-1"
                style={{ width: `${currentProgress}%` }}></div>
            )}
            <div ref={logsEndRef} />
        </div>
    
    </div>
    </>
    )
}