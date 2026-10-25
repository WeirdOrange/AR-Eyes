import type { Config } from "driver.js";
import type { TourStep } from "./Types";

type PopoverDOM = Parameters<NonNullable<Config["onPopoverRender"]>>[0];

/**
 * driver.js renders its popover outside React, so the video card is plain DOM.
 * Called on every step: the popover is rebuilt each time, which also discards the previous <video>.
 */
export function mountVideoCard(popover: PopoverDOM, step: TourStep, index: number, total: number): void {
  popover.wrapper.querySelectorAll(":scope > .tour-media").forEach((n) => n.remove());

  const media = document.createElement("div");
  media.className = "tour-media";
  media.style.setProperty("--h", String((index * 53 + 190) % 360)); // placeholder hue per step

  const { src, poster, label } = step.media;
  if (src) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const video = document.createElement("video");
    video.src = src;
    if (poster) video.poster = poster;
    video.muted = true;
    video.setAttribute("muted", ""); // some browsers only honour the attribute for autoplay
    video.loop = true;
    video.playsInline = true;
    video.autoplay = !reduceMotion;
    video.controls = reduceMotion; // let people who prefer reduced motion press play themselves
    video.setAttribute("aria-label", label);
    media.append(video);
    if (!reduceMotion) void video.play().catch(() => {});
  } else {
    const ph = document.createElement("div");
    ph.className = "tour-ph";
    const play = document.createElement("span");
    play.className = "tour-play";
    play.textContent = "▶";
    ph.append(play);
    media.append(ph);
  }

  const caption = document.createElement("span");
  caption.className = "tour-cap";
  caption.textContent = label;

  const segs = document.createElement("div");
  segs.className = "tour-segs";
  for (let k = 0; k < total; k++) {
    const seg = document.createElement("i");
    if (k <= index) seg.className = "on";
    segs.append(seg);
  }

  media.append(caption, segs);
  popover.wrapper.prepend(media);
}