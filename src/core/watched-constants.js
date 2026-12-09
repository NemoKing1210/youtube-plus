/**
 * Watched-history constants.
 *
 * Kept apart from `watched.js` so pure consumers (the playlist filters and
 * their tests) can share the threshold and limits without loading storage.
 */

export const WATCHED_KEY = 'yp_watched_v1';
export const MAX_WATCHED = 5000;
/** Entries expire after 180 days, twice the resume-position window. */
export const TTL_MS = 180 * 24 * 60 * 60 * 1000;
/** A video counts as watched from 90% on; `ended` always counts. */
export const WATCHED_AT = 0.9;
