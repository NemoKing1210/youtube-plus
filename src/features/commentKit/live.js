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
  if (page?.querySelector?.('ytd-live-chat-frame#chat')
      || page?.hasAttribute?.('live-chat-present')
      || page?.hasAttribute?.('live-chat-present-and-expanded')) return true;
  if (player?.classList?.contains('ytp-live')) return true;
  return video?.duration === Infinity;
}
