/**
 * Geometry of the docked settings panel, kept away from the DOM so it can be
 * unit-tested. The panel always docks: the page is pushed aside by the panel
 * width and is never covered, whatever the window size.
 */

/** Panel width bounds and the width used when nothing is remembered yet. */
export const DOCK_MIN = 340;
export const DOCK_MAX = 800;
export const DOCK_DEFAULT = 640;
/** Below this width the tab rail drops its labels so the controls stay usable. */
export const DOCK_COMPACT = 400;
/** Free strip the page keeps between its content and the panel's left edge. */
export const DOCK_GAP = 16;
/** The page always keeps at least this much room next to the panel and the gap. */
export const DOCK_PAGE_MIN = 800;
/**
 * Below this window width the rail stops being a dock and fills the window:
 * a phone has no room for a page next to it, and the shrunk page under the
 * rail would only be a sliver. The rail's remembered width is kept, not
 * overwritten, and comes back when the window grows again.
 */
export const DOCK_FULL = 720;

/** Keep the panel within its bounds, inside the window and off the content. */
export function clampDockWidth(width, viewport) {
  const windowWidth = Number(viewport) > 0 ? Number(viewport) : 1920;
  const max = Math.max(
    DOCK_MIN,
    Math.min(
      DOCK_MAX,
      Math.round(windowWidth * 0.6),
      Math.max(DOCK_MIN, windowWidth - DOCK_PAGE_MIN - DOCK_GAP),
    ),
  );
  const value = width === null || width === undefined || width === '' ? NaN : Number(width);
  const wanted = Number.isFinite(value) ? value : DOCK_DEFAULT;
  return Math.round(Math.min(max, Math.max(DOCK_MIN, wanted)));
}

/**
 * How far the page is pushed: the panel width plus the gap, but never more
 * than the layout viewport itself. Below that width the rail already fills the
 * window; a larger padding would overflow the page horizontally. A full rail
 * (below `DOCK_FULL`) pushes nothing: the page is already behind it, and
 * shifting it would only cost a relayout.
 */
export function dockOffset(width, viewport) {
  const windowWidth = Number(viewport) > 0 ? Number(viewport) : 0;
  if (windowWidth > 0 && windowWidth < DOCK_FULL) return 0;
  const offset = (Number(width) || 0) + DOCK_GAP;
  return windowWidth > 0 ? Math.min(offset, windowWidth) : offset;
}

/** A phone-width window: the rail fills it instead of docking beside it. */
export function isFullDock(viewport) {
  return Number(viewport) > 0 && Number(viewport) < DOCK_FULL;
}
