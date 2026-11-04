import type { Config } from "driver.js";

type PopoverDOM = Parameters<NonNullable<Config["onPopoverRender"]>>[0];

export interface CardOptions {
  src?: string;
  label: string;
  placeholders: boolean;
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

const IMAGE = /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i;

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
    
    if (IMAGE.test(o.src)) {
      const img = document.createElement("img");
      img.alt = o.label;
      img.decoding = "async";
      img.addEventListener("error", fallback, { once: true });
      img.src = o.src;
      media.append(img, segs);
      p.wrapper.prepend(media);
    } else {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const video = document.createElement("video");
      video.muted = true;
      video.setAttribute("muted", "");
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.autoplay = !reduceMotion;
      video.controls = reduceMotion;
      video.setAttribute("aria-label", o.label);
      video.addEventListener("error", fallback, { once: true });
      video.src = o.src;
      media.append(video, segs);
      p.wrapper.prepend(media);
      if (!reduceMotion) void video.play().catch(() => {});
    }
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