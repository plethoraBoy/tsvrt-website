export type Chapter = {
  /** Section id without the leading `#`. The footer uses `footer`. */
  id: string;
  index: string;
  /** Time of the evening, 24h, in the restaurant's own timezone. */
  time: string;
  label: string;
};

/**
 * One evening at SkyView, from first light on the rooftop to last call.
 * Shared by the chapter rail, section headings, navbar, gallery and command
 * palette so every surface tells the same time.
 */
export const chapters: Chapter[] = [
  { id: "home", index: "00", time: "18:30", label: "Arrival" },
  { id: "about-us", index: "01", time: "19:00", label: "The story" },
  { id: "menu", index: "02", time: "20:00", label: "The menu" },
  { id: "why-us", index: "03", time: "21:00", label: "The view" },
  { id: "explore", index: "04", time: "21:30", label: "3D rooftop" },
  { id: "banquet", index: "05", time: "22:00", label: "Celebrations" },
  { id: "events", index: "06", time: "23:00", label: "Occasions" },
  { id: "gallery", index: "07", time: "23:30", label: "Frames" },
  { id: "book", index: "08", time: "00:00", label: "Your table" },
  { id: "contact-us", index: "09", time: "01:00", label: "Find us" },
  { id: "footer", index: "10", time: "02:00", label: "Last call" },
];

export const chapterByIndex = new Map(chapters.map((chapter) => [chapter.index, chapter]));
export const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));

/** Resolve an in-page href such as `#menu` to its chapter, if it has one. */
export function chapterForHref(href: string): Chapter | undefined {
  return chapterById.get(href.replace(/^#/, ""));
}
