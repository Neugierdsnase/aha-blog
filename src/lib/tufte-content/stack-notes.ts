/**
 * Pushes margin notes down so they never overlap.
 *
 * `src/styles/tufte.css` anchors each footnote `<li>` next to its reference
 * with CSS anchor positioning, which knows nothing about sibling notes: two
 * references on neighbouring lines would stack their notes on top of each
 * other. This script measures the anchored notes and shifts each one below
 * its predecessor via the `--note-shift` custom property. Without it (or
 * without anchor-positioning support) the layout still works; notes may just
 * overlap, or stay endnotes.
 */

interface NoteBox {
  top: number;
  height: number;
}

/** Gap between stacked notes, in `rem`. */
const NOTE_GAP_REM = 0.5;

/**
 * For notes in document order, returns how far each must move down so it
 * starts at least `gap` below the bottom of the previous (already shifted)
 * note. Notes that already clear their predecessor get `0`.
 */
export function stackOffsets(boxes: NoteBox[], gap: number): number[] {
  let previousBottom = -Infinity;
  return boxes.map(({ top, height }) => {
    const offset = Math.max(0, previousBottom + gap - top);
    previousBottom = top + offset + height;
    return offset;
  });
}

function stackMarginNotes(container: HTMLElement): void {
  const notes = Array.from(
    container.querySelectorAll<HTMLElement>("section[data-footnotes] li"),
  );
  // Measure the unshifted layout: reset every note first (one write batch),
  // then read every box (one layout), then write the offsets.
  for (const note of notes) note.style.removeProperty("--note-shift");
  if (notes.length === 0 || getComputedStyle(notes[0]).position !== "absolute")
    return;

  const rootFontSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  const offsets = stackOffsets(
    notes.map((note) => note.getBoundingClientRect()),
    NOTE_GAP_REM * rootFontSize,
  );
  notes.forEach((note, i) => {
    if (offsets[i] > 0) note.style.setProperty("--note-shift", `${offsets[i]}px`);
  });
}

/**
 * Keeps the notes in every `.tufte-content` container stacked: on load, once
 * web fonts settle line heights, and whenever the container resizes (which
 * reflows both the text the notes anchor to and the notes themselves).
 */
export function watchMarginNotes(): void {
  const containers = document.querySelectorAll<HTMLElement>(".tufte-content");
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) stackMarginNotes(entry.target as HTMLElement);
  });
  containers.forEach((container) => observer.observe(container));
  void document.fonts.ready.then(() => containers.forEach(stackMarginNotes));
}
