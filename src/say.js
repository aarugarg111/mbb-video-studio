/* Where a spoken line sits inside its shot.
 *
 * A line may be written three ways - a bare string, a list of bare strings,
 * or a mapping with its own "at" - and two places in the studio have to agree
 * about what each one means: the validator, which decides whether a line is
 * sayable and when it starts, and joinRepeats, which folds two shots of one
 * screen together and has to carry the lines across.
 *
 * They did not agree. The joiner assumed a mapping, so a plain string was
 * spread into an object of its own letters and the recipe was refused with
 * "needs words to say, got {"0":"—","1":" ",...}" - a line the author had
 * written exactly as the briefing teaches. One rule, in one place, is the
 * only way two readers of the same line cannot differ.
 */

/* A voice is not a caption: the first line waits a beat after the cut rather
 * than landing on it. */
export const SAY_LEAD = 0.4;

/* The words, whichever way the line was written. Anything else - a number, a
 * mapping with no text - comes back undefined, which is what lets the
 * validator say so in the author's own terms. */
export const sayTextOf = line => (typeof line === 'string' ? line : line?.text);

/* When it starts. A mapping may place itself; everything else is spread
 * evenly through the shot, after the lead-in. */
export function sayAtOf(line, k, count, duration) {
  if (typeof line === 'object' && line !== null && line.at != null) return Number(line.at);
  return SAY_LEAD + k * ((duration - SAY_LEAD) / Math.max(1, count));
}

/* Every line of a shot as a placed mapping. Used when a shot's length is
 * about to change, since an unplaced line would otherwise be re-spread across
 * the new length and drift away from the screen it belongs to.
 *
 * A line with no usable words is handed back UNTOUCHED, so the validator
 * still reports it the way it was written rather than the way this function
 * would have rewritten it. */
export function placedSay(say, duration) {
  const raw = Array.isArray(say) ? say : say == null ? [] : [say];
  return raw.map((line, k) => {
    const text = sayTextOf(line);
    if (typeof text !== 'string' || text.trim() === '') return line;
    return { text, at: Number(sayAtOf(line, k, raw.length, duration).toFixed(3)) };
  });
}
