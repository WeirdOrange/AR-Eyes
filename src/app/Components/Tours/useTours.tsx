import { useCallback, useEffect, useRef, useState } from "react";
import { driver, type Config, type DriveStep, type Driver } from "driver.js";
import { mountVideoCard } from "./mountVideoCard";
import type { TourDef, TourStep } from "./types";

const seenKey = (id: string) => `tour:${id}:seen`;

export function hasSeen(id: string): boolean {
  try {
    return localStorage.getItem(seenKey(id)) === "1";
  } catch {
    return false;
  }
}

function markSeen(id: string): void {
  try {
    localStorage.setItem(seenKey(id), "1");
  } catch {
    /* storage unavailable (private mode): the tour just replays next time */
  }
}

const baseConfig: Config = {
  popoverClass: "tour-card",
  showProgress: true,
  progressText: "{{current}} of {{total}}",
  nextBtnText: "Next",
  prevBtnText: "Back",
  doneBtnText: "Got it",
  overlayOpacity: 0.72,
  stagePadding: 8,
  stageRadius: 10,
  popoverOffset: 14,
  smoothScroll: true,
};

const toDriveStep = (s: TourStep): DriveStep => ({
  // Targets must already be in the DOM when the step opens.
  element: s.target ? `[data-tour="${s.target}"]` : undefined,
  popover: {
    title: s.title,
    description: s.text,
    side: s.side ?? "bottom",
    align: s.align ?? "center",
  },
});

export interface UseTourOptions {
  /** Start once, shortly after mount, if the person hasn’t finished or closed this tour before. */
  autoStart?: boolean;
  /** Fires as each step opens: switch tools, open panels, move the camera. */
  onStepEnter?: (step: TourStep, index: number) => void;
  /** Fires when the tour ends, whether finished or closed early. */
  onFinish?: () => void;
}

export function useTour(def: TourDef, options: UseTourOptions = {}) {
  const [seen, setSeen] = useState(() => hasSeen(def.id));
  const driverRef = useRef<Driver | null>(null);
  const silentRef = useRef(false);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options; // always call the latest callbacks without rebuilding the tour
  });

  /** Programmatic stop: does not mark the tour as seen and does not fire onFinish. */
  const stop = useCallback(() => {
    silentRef.current = true;
    driverRef.current?.destroy();
    driverRef.current = null;
    silentRef.current = false;
  }, []);

  const start = useCallback(
    (fromStep = 0) => {
      stop();
      const instance = driver({
        ...baseConfig,
        steps: def.steps.map(toDriveStep),
        onHighlightStarted: (_el, _step, { state }) => {
          const i = state.activeIndex ?? 0;
          optionsRef.current.onStepEnter?.(def.steps[i], i);
        },
        onPopoverRender: (popover, { state }) => {
          const i = state.activeIndex ?? 0;
          mountVideoCard(popover, def.steps[i], i, def.steps.length);
        },
        onDestroyed: () => {
          if (silentRef.current) return;
          driverRef.current = null;
          markSeen(def.id);
          setSeen(true);
          optionsRef.current.onFinish?.();
        },
      });
      driverRef.current = instance;
      instance.drive(fromStep);
    },
    [def, stop],
  );

  useEffect(() => {
    if (!options.autoStart || hasSeen(def.id)) return;
    const t = window.setTimeout(() => start(), 400);
    return () => window.clearTimeout(t);
  }, [def.id, options.autoStart, start]);

  useEffect(() => stop, [stop]); // clean up on unmount

  return { start, stop, seen };
}