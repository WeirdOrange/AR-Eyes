import { useEffect } from "react";
import { startTour, type TourId } from "./Tours";

export function useTour(id: TourId, ready = true) {
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => startTour(id), 600); // let layout settle
    return () => clearTimeout(timer);
  }, [id, ready]);
}