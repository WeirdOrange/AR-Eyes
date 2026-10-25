import type { Config } from "driver.js";

type PopoverDOM = Parameters<NonNullable<Config["onPopoverRender"]>>[0];

export interface CardOptions {
  /** Clip URL. Leave undefined for a card with no video area. */
  src?: string;
  /** Aria label for the clip (the step title). */
  label: string;
  /** If the clip is missing or fails to load: show a labelled placeholder (true) or drop the video area (false). */
  placeholders: boolean;
  /** Optional highlighted callout shown under the description. */
  notice?: string;
  index: number;
  total: number;
  hue: number;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * driver.js builds its popover outside React/your framework, so the video card is plain DOM.
 * Runs on every step; the popover is rebuilt each time, which also discards the previous <video>.
 */
export function decoratePopover(p: PopoverDOM, o: CardOptions): void {
  p.wrapper
    .querySelectorAll(":scope > .tour-media, :scope > .tour-segs, :scope > .tour-notice")
    .forEach((n) => n.remove());

  const segs = el("div", "tour-segs");
  for (let k = 0; k < o.total; k++) segs.append(el("i", k <= o.index ? "on" : ""));

  const soloSegs = () => {
    segs.classList.add("solo");
    p.wrapper.prepend(segs);
  };

  if (o.src) {
    const media = el("div", "tour-media");
    media.style.setProperty("--h", String(o.hue));

    const fallback = () => {
      if (!o.placeholders) {
        media.remove();
        soloSegs();
        return;
      }
      const ph = el("div", "tour-ph");
      ph.append(el("span", "tour-play", "▶"), el("span", "tour-path", o.src!.replace(/^\//, "")));
      media.replaceChildren(ph, segs);
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const video = document.createElement("video");
    video.muted = true;
    video.setAttribute("muted", ""); // some browsers only honour the attribute for autoplay
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.autoplay = !reduceMotion;
    video.controls = reduceMotion; // people who prefer reduced motion press play themselves
    video.setAttribute("aria-label", o.label);
    video.addEventListener("error", fallback, { once: true }); // 404 or undecodable file
    video.src = o.src;

    media.append(video, segs);
    p.wrapper.prepend(media);
    if (!reduceMotion) void video.play().catch(() => {});
  } else {
    soloSegs();
  }

  if (o.notice) {
    const notice = el("div", "tour-notice");
    notice.setAttribute("role", "note");
    notice.append(el("span", "tour-notice-icon", "!"), el("span", "", o.notice));
    p.description.after(notice);
  }
}