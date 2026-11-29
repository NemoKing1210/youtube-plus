/**
 * Popularity accent for like counts. Kept free of DOM imports so it can be
 * unit-tested in Node.
 */

/**
 * Relative popularity of a like count against the most-liked loaded comment,
 * as a 0–1 number. Likes are heavy-tailed, so a log scale keeps counts that
 * are small but notable on the current video visible instead of flattening
 * everything except the top comment. Zero likes never accent.
 */
export function likeAccentLevel(likeCount, maxLikes) {
  const count = Number(likeCount);
  const top = Number(maxLikes);
  if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(top) || top <= 0) return 0;
  if (count >= top) return 1;
  const ratio = Math.log1p(count) / Math.log1p(top);
  // Squaring keeps ordinary counts subtle and reserves the strong accent for
  // the comments that actually dominate their section.
  return ratio * ratio;
}

/** The highest like count among the loaded comments, or 0 when none has likes. */
export function maxLikeCount(comments) {
  let max = 0;
  for (const comment of comments || []) {
    const count = Number(comment?.likeCount);
    if (Number.isFinite(count) && count > max) max = count;
  }
  return max;
}
