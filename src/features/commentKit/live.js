const LIVE_CHAT = 'ytd-live-chat-frame#chat';
const LIVE_ATTRS = ['live-chat-present', 'live-chat-present-and-expanded'];
const LIVE_PLAYER_CLASS = 'ytp-live';

/**
 * True on a watch page that plays a live stream.
 *
 * Live streams discuss in YouTube's chat instead of the comment list, so the
 * Comments panel has no list to read. The chat frame is the earliest
 * page-level signal: YouTube stamps it for a live broadcast, a premiere or a
 * chat replay and removes it again when the SPA moves to a regular video. The
 * player's own live marker and an endless media duration cover a broadcast
 * whose chat is disabled or has not loaded yet.
 */
export function isLiveStream({ page, player, video } = {}) {
  if (page?.querySelector?.(LIVE_CHAT) || LIVE_ATTRS.some((name) => page?.hasAttribute?.(name))) return true;
  if (player?.classList?.contains(LIVE_PLAYER_CLASS)) return true;
  return video?.duration === Infinity;
}
