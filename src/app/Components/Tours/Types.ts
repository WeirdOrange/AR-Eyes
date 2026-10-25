import type { DriveStep } from "driver.js";

type Popover = NonNullable<DriveStep["popover"]>;
export type Side = NonNullable<Popover["side"]>;
export type Align = NonNullable<Popover["align"]>;

export interface TourMedia {
  /** Muted looping clip (MP4 or WebM). Leave undefined to show a placeholder while you shoot footage. */
  src?: string;
  poster?: string;
  /** Caption on the clip; also used as the video's aria-label. */
  label: string;
}

export interface TourStep {
  /** Stable id so your app can react to a step (e.g. switch tool) without relying on its index. */
  id: string;
  /** Value of the target element's data-tour attribute. Omit for a centred card with no highlight. */
  target?: string;
  title: string;
  text: string;
  side?: Side;
  align?: Align;
  media: TourMedia;
}

export interface TourDef {
  id: string;
  steps: TourStep[];
}