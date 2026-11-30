/**
 * The extra player buttons described once. The settings tab builds one switch
 * per entry and `extra-buttons.js` mounts one control per entry, so a button
 * cannot exist without its switch (or the other way round).
 *
 * This module stays free of runtime imports: the settings spec is loaded by
 * tests and the i18n check without a userscript manager.
 */

export const EXTRA_BUTTONS = [
  {
    id: 'seekBack',
    field: 'btnSeekBack',
    className: 'yp-btn-seek-back',
    icon: 'rewind',
    labelKey: 'player.btn.seekBack',
    hintKey: 'player.btn.seekBackHint',
  },
  {
    id: 'seekForward',
    field: 'btnSeekForward',
    className: 'yp-btn-seek-forward',
    icon: 'forward',
    labelKey: 'player.btn.seekForward',
    hintKey: 'player.btn.seekForwardHint',
  },
  {
    id: 'speedDown',
    field: 'btnSpeedDown',
    className: 'yp-btn-speed-down',
    icon: 'minus',
    labelKey: 'player.btn.speedDown',
    hintKey: 'player.btn.speedDownHint',
  },
  {
    id: 'speedUp',
    field: 'btnSpeedUp',
    className: 'yp-btn-speed-up',
    icon: 'plus',
    labelKey: 'player.btn.speedUp',
    hintKey: 'player.btn.speedUpHint',
  },
  {
    id: 'copyUrl',
    field: 'btnCopyUrl',
    className: 'yp-btn-copy-url',
    icon: 'link',
    labelKey: 'player.btn.copyUrl',
    hintKey: 'player.btn.copyUrlHint',
  },
  {
    id: 'copyId',
    field: 'btnCopyId',
    className: 'yp-btn-copy-id',
    icon: 'hash',
    labelKey: 'player.btn.copyId',
    hintKey: 'player.btn.copyIdHint',
  },
  {
    id: 'transcript',
    field: 'btnTranscript',
    className: 'yp-btn-transcript',
    icon: 'transcript',
    labelKey: 'player.btn.transcript',
    hintKey: 'player.btn.transcriptHint',
  },
  {
    id: 'stats',
    field: 'btnStats',
    className: 'yp-btn-stats',
    icon: 'stats',
    labelKey: 'player.btn.stats',
    hintKey: 'player.btn.statsHint',
  },
];
