import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, type PanInfo } from "motion/react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

import sceneImage from "../assets/TempImages/SceneBuilder.png";

const IDLE_MS = 5_000;
const SLIDE_COUNT = 2;
const SWIPE_DISTANCE = 0.2;
const SWIPE_VELOCITY = 500;

const DOT_ACTIVE = "#B3B7EE";
const DOT_INACTIVE = "#575B99";

const STEPS = [
    { title: "Upload or capture", text: "Add an existing photo set, or use the guided camera to shoot every side." },
    { title: "Edit images", text: "Crop distractions, balance exposure, and remove frames that are soft or repeated." },
    { title: "Reconstruct in 3D", text: "We match feature points across your images and turn them into a textured model." },
    { title: "Import models", text: "Bring in other 3D assets and organize everything together in your library." },
    { title: "Build a scene", text: "Place, rotate, scale, and compose models in a shared spatial canvas." },
    { title: "Draw the floor plan", text: "Trace a 2D layout, then extrude it into accurate, editable walls." },
    { title: "View in AR", text: "Walk through the finished scene at full scale and share it in context." },
];

export default function HeroSlider() {
    const [index, setIndex] = useState(0);
    const reduceMotion = useReducedMotion();
    const timerRef = useRef<number | undefined>(undefined);
    const containerRef = useRef<HTMLElement>(null);
    const isDragging = useRef(false);
    const [width, setWidth] = useState(() => (typeof window !== "undefined" ? document.documentElement.clientWidth: 0));
    const x = useMotionValue(0);

    const measure = () => {
        const el = containerRef.current;
        const w = el?.getBoundingClientRect().width || el?.clientWidth || 0;
        return w > 0 ? w : typeof window !== "undefined" ? document.documentElement.clientWidth : 0;
    };

    // (Re)start the idle countdown. Called on mount, on every slide change,
    // and whenever the visitor interacts with the page.
    const scheduleNext = useCallback(() => {
        window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
            if (isDragging.current) return scheduleNext();
            setIndex((i) => (i + 1) % SLIDE_COUNT);
        }, IDLE_MS);
    }, []);

    // Restart whenever the slide changes (manual click or auto-advance).
    useEffect(() => {
        scheduleNext();
        return () => window.clearTimeout(timerRef.current);
    }, [index, scheduleNext]);

    // Any interaction resets the idle timer.
    useEffect(() => {
        const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
        events.forEach((e) => window.addEventListener(e, scheduleNext, { passive: true }));
        return () => events.forEach((e) => window.removeEventListener(e, scheduleNext));
    }, [scheduleNext]);

    // Keep `width` in sync with the slider's real size.
    useLayoutEffect(() => {
        const update = () => setWidth(measure());
        update();
        const el = containerRef.current;
        const ro = el ? new ResizeObserver(update) : null;
        if (el && ro) ro.observe(el);
        window.addEventListener("resize", update);
        return () => {
            ro?.disconnect();
            window.removeEventListener("resize", update);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
 
    // Slide to the open slide whenever the index (or width) changes.
    useEffect(() => {
        const controls = animate(
            x,
            -index * width,
            reduceMotion ? { duration: 0 } : { duration: 0.8, ease: [0.65, 0, 0.35, 1] }
        );
        return () => controls.stop();
    }, [index, width, reduceMotion, x]);
 
    // Keep the latest values in refs so the drag handler never reads stale ones.
    const indexRef = useRef(index);
    const widthRef = useRef(width);
    indexRef.current = index;
    widthRef.current = width;
 
    const goTo = (target: number) => {
        const w = measure();
        if (target !== indexRef.current) setIndex(target);
        // animate directly (don't wait for the effect) so the release always settles on a slide
        animate(
            x,
            -target * w,
            reduceMotion ? { duration: 0 } : { duration: 0.6, ease: [0.65, 0, 0.35, 1] }
        );
    };
 

    const handleDragEnd = (_: unknown, info: PanInfo) => {
        const w = measure(); 

        if (w > 0) {
            // Decide from where the track actually is, plus a little of the flick velocity.
            const projected = x.get() + info.velocity.x * 0.2; // px
            const nearest = Math.round(-projected / w);
            let target = Math.min(Math.max(nearest, 0), SLIDE_COUNT - 1);
 
            // A clear swipe in one direction always moves exactly one slide.
            const dx = info.offset.x;
            if (target === indexRef.current) {
                if (dx < -w * SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) {
                    target = Math.min(indexRef.current + 1, SLIDE_COUNT - 1);
                } else if (dx > w * SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) {
                    target = Math.max(indexRef.current - 1, 0);
                }
            }
            
            goTo(target);
        }
        // let the click that follows a drag pass before re-enabling links
        window.setTimeout(() => (isDragging.current = false), 50);
    };

    return (
        <section
            className="relative w-full h-[92svh] overflow-hidden"
            aria-roledescription="carousel"
            aria-label="AR-Eyes introduction"
        >
            {/* Sliding track: moves left by 100% per slide */}
            <motion.div
                className="flex items-stretch cursor-grab active:cursor-grabbing select-none touch-pan-y"
                style={{ x }}
                drag="x"
                dragConstraints={{ left: -(SLIDE_COUNT - 1) * width, right: 0 }}
                dragElastic={0.12}
                dragMomentum={false}
                onDragStart={() => (isDragging.current = true)}
                onDragEnd={handleDragEnd}
            >
                {/* ───────── Slide 1: workflow ───────── */}
                <div
                    className="w-full shrink-0 flex flex-col bg-white"
                    role="group"
                    aria-roledescription="slide"
                    aria-label="1 of 2"
                    aria-hidden={index !== 0}
                >
                    <div className="relative overflow-hidden bg-blue-periwinkle px-6 md:px-12 pt-20 md:pt-20 pb-12">
                        {/* soft tilted panels */}
                        <div className="pointer-events-none absolute top-30 left-[16%] h-150 w-100 -rotate-20 rounded-[3rem] bg-white/15" />
                        <div className="pointer-events-none absolute bottom-40 left-[72%] h-104 w-72 rotate-18 rounded-[3rem] bg-white/20" />

                        <div className="relative grid grid-cols-1 md:grid-cols-[1.6fr_1fr] text-left gap-8 md:gap-12 items-end">
                            <div>
                                <p className="mb-5 text-xs tracking-[0.25em] text-trendy-blue font-mono">
                                    ONE CONNECTED WORKFLOW
                                </p>
                                <h1 className="font-serif font-bold w-[90%] text-black text-5xl md:text-6xl lg:text-7xl leading-[1.05] tracking-tight">
                                    From a photo set to a world of your own.
                                </h1>
                            </div>
                            <p className="text-sm md:text-base text-trendy-blue leading-relaxed max-w-sm font-barlow">
                                No guessing where to begin. Follow the path, refine each stage, and preview the result
                                before moving on.
                            </p>
                        </div>
                    </div>

                    {/* 7 steps */}
                    <ol className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-x-6 gap-y-10 px-6 md:px-12 pt-8 pb-12">
                        {STEPS.map((step, i) => (
                            <li key={step.title} className="flex flex-col">
                                <div className="flex items-center mb-6">
                                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-blue-periwinkle text-[10px] font-mono text-trendy-blue">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <span className="ml-3 h-px flex-1 bg-blue-periwinkle/60" />
                                </div>
                                <h3 className="font-barlow font-bold text-text text-base mb-3">{step.title}</h3>
                                <p className="text-xs leading-relaxed text-gray-400 font-barlow">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* ───────── Slide 2: experience ───────── */}
                <div
                    className="relative w-full h-[92svh] shrink-0 overflow-hidden bg-[#2f3050] px-6 md:px-12 pt-16 pb-24 flex items-center"
                    role="group"
                    aria-roledescription="slide"
                    aria-label="2 of 2"
                    aria-hidden={index !== 1}
                >
                    {/* oversized watermark */}
                    <span className="pointer-events-none select-none absolute -bottom-10 right-0 font-barlow font-bold italic leading-none text-white/5 text-[18rem] md:text-[26rem]">
                        AR
                    </span>

                    <div className="relative grid w-full grid-cols-1 md:grid-cols-2 gap-12 items-center">
                        <div className="text-left">
                            <p className="mb-4 text-xs tracking-[0.2em] text-white/60 font-mono">EXPERIENCE</p>
                            <h2 className="font-serif font-bold text-white text-6xl md:text-7xl leading-[1.05] mb-8">
                                Step inside the picture.
                            </h2>
                            <p className="max-w-md text-sm md:text-base leading-relaxed text-white/70 font-barlow mb-10">
                                Preview at true scale, check every sightline, and share an augmented reality scene where
                                it belongs: in the real world.
                            </p>
                            <Link
                                to="/Scene-Builder"
                                tabIndex={index === 1 ? 0 : -1}
                                draggable={false}
                                onClick={(e) => {
                                    if (isDragging.current) e.preventDefault(); // ignore the click that ends a drag
                                }}
                                className="inline-flex items-center gap-4 rounded-full bg-[#A98AE3] py-2 pl-7 pr-2 text-sm font-bold text-white font-barlow transition-colors hover:bg-[#B79CEB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                                Start your own scene
                                <span className="grid h-9 w-9 place-items-center rounded-full bg-trendy-blue">
                                    <FiArrowRight size={16} />
                                </span>
                            </Link>
                        </div>

                        {/* arch-shaped scene preview */}
                        <div className="relative mx-auto w-full max-w-md p-8">
                            <div className="absolute inset-0 translate-x-8 translate-y-4 rounded-t-full rounded-b-2xl bg-trendy-blue/40" />
                            <div className="relative aspect-3/4 -translate-x-8 translate-y-4  overflow-hidden rounded-t-full rounded-b-2xl bg-[#E8E8FA] shadow-2xl">
                                <img
                                    src={sceneImage}
                                    alt="A furnished scene open in the AR-Eyes scene builder"
                                    className="h-full w-full object-cover object-center"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Pagination dots: fixed in place, they do NOT slide with the track */}
            <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3">
                <StaticDot />
                <StaticDot />
                <StaticDot />

                {/* The two dots that react to the open slide */}
                {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
                    <motion.button
                        key={i}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Show slide ${i + 1}`}
                        aria-current={index === i}
                        className="h-5 w-5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                        animate={{ backgroundColor: index === i ? DOT_ACTIVE : DOT_INACTIVE }}
                        transition={{ duration: reduceMotion ? 0 : 0.4 }}
                    />
                ))}

                <StaticDot />
                <StaticDot />
                <StaticDot />
            </div>
        </section>
    );
}

function StaticDot() {
    return <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DOT_INACTIVE }} />;
}