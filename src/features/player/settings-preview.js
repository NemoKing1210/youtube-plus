import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { formatChord } from '../../utils/keys.js';
import { filterCss } from './filters.js';
import { ACTIONS } from './keymap.js';
import { qualityLabel } from './labels.js';

/**
 * A miniature player that shows what the Player settings change.
 *
 * Decorative (`aria-hidden`) and built from spans only. It follows the draft
 * through `ctx.watchDraft` and highlights the part a hovered or focused
 * control affects through `ctx.watchSample`, so the numbers on screen are the
 * values the user is choosing.
 */
export function createPlayerPreview(ctx) {
  const board = el('div', 'yp-player-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  const frame = el('div', 'yp-player-demo__frame');
  const screen = el('div', 'yp-player-demo__screen');
  frame.append(screen);

  const speedBadge = el('span', 'yp-player-demo__badge');
  speedBadge.title = t('player.speed');
  const qualityBadge = el('span', 'yp-player-demo__badge');
  qualityBadge.title = t('player.quality');
  const badges = el('div', 'yp-player-demo__badges');
  badges.append(speedBadge, qualityBadge);
  frame.append(badges);

  const resumeChip = el('span', 'yp-player-demo__resume');
  resumeChip.append(iconNode('clock', 11), el('span', '', `${t('player.resume')} · 4:12`));
  frame.append(resumeChip);

  const off = el('span', 'yp-player-demo__off', t('player.previewOff'));
  frame.append(off);

  const controls = el('div', 'yp-player-demo__controls');
  const play = el('span', 'yp-player-demo__play');
  play.append(iconNode('play', 12));
  const clock = el('span', 'yp-player-demo__time', '4:12 / 12:08');
  const track = el('span', 'yp-player-demo__track');
  const fill = el('span', 'yp-player-demo__fill');
  fill.style.inlineSize = '34%';
  const knob = el('span', 'yp-player-demo__knob');
  knob.style.insetInlineStart = '34%';
  track.append(fill, knob);

  const loopIcon = el('span', 'yp-player-demo__icon');
  loopIcon.title = t('player.loop');
  loopIcon.append(iconNode('refresh', 13));

  const volume = el('span', 'yp-player-demo__volume');
  const volumeTrack = el('span', 'yp-player-demo__volume-track');
  const volumeFill = el('span', 'yp-player-demo__volume-fill');
  const volumeValue = el('span', 'yp-player-demo__volume-value');
  volumeTrack.append(volumeFill);
  const rememberIcon = el('span', 'yp-player-demo__icon');
  rememberIcon.title = t('player.rememberVolume');
  rememberIcon.append(iconNode('refresh', 13));
  volume.append(volumeTrack, volumeValue, rememberIcon);

  const filterIcon = el('span', 'yp-player-demo__icon');
  filterIcon.title = t('player.filtersEnabled');
  filterIcon.append(iconNode('filter', 13));

  const shotIcon = el('span', 'yp-player-demo__icon');
  shotIcon.title = t('player.screenshot');
  shotIcon.append(iconNode('camera', 13));

  const pipIcon = el('span', 'yp-player-demo__icon');
  pipIcon.title = t('player.pip');
  pipIcon.append(iconNode('pip', 13));

  const fitIcon = el('span', 'yp-player-demo__icon');
  fitIcon.title = t('player.fitToWindow');
  fitIcon.append(iconNode('expand', 13));

  controls.append(play, clock, track, loopIcon, volume, filterIcon, shotIcon, fitIcon, pipIcon);
  frame.append(controls);
  board.append(frame);

  const keys = el('div', 'yp-player-demo__keys');
  const keyPair = (...labels) => {
    const group = el('span', 'yp-player-demo__keygroup');
    for (const label of labels) group.append(el('kbd', 'yp-player-demo__key', label));
    return group;
  };
  const chordParts = (chord) => {
    const text = formatChord(chord);
    return text ? text.split('+') : ['—'];
  };
  const renderKeys = (settings) => {
    const bindings = settings.hotkeys || {};
    keys.replaceChildren(
      keyPair(...chordParts(bindings.pip)),
      el('span', 'yp-player-demo__keys-label', t('player.pip')),
      keyPair(...chordParts(bindings.speedDown)),
      keyPair(...chordParts(bindings.speedUp)),
      el('span', 'yp-player-demo__keys-label', t('player.speed')),
    );
    keys.classList.toggle('is-dim', settings.hotkeysEnabled !== true);
  };
  board.append(keys);

  /* State ------------------------------------------------------------- */

  function render(settings) {
    board.classList.toggle('is-off', settings.enabled !== true);

    const speed = String(settings.speed ?? '1');
    speedBadge.textContent = `${speed}×`;
    speedBadge.classList.toggle('is-accent', speed !== '1');
    qualityBadge.textContent = qualityLabel(settings.quality ?? 'auto');

    const level = Math.min(100, Math.max(0, Number(settings.volume) || 0));
    volumeFill.style.inlineSize = `${level}%`;
    volumeValue.textContent = `${level}%`;

    volume.classList.toggle('is-dim', settings.volumeEnabled !== true);
    rememberIcon.classList.toggle('is-dim', !(settings.volumeEnabled === true && settings.rememberVolume === true));
    loopIcon.classList.toggle('is-dim', settings.loop !== true);
    resumeChip.classList.toggle('is-dim', settings.resume !== true);
    pipIcon.classList.toggle('is-dim', settings.pip !== true);
    shotIcon.classList.toggle('is-dim', settings.screenshot !== true);
    filterIcon.classList.toggle('is-dim', settings.filtersEnabled !== true);
    fitIcon.classList.toggle('is-dim', settings.fitToWindow !== true);
    // The miniature wears the same filter the sheet puts on the real video.
    screen.style.filter = filterCss(settings);
    renderKeys(settings);
  }

  /* Hover samples ----------------------------------------------------- */

  const targets = {
    enabled: [frame],
    speed: [speedBadge],
    quality: [qualityBadge],
    volumeEnabled: [volume],
    volume: [volumeTrack],
    rememberVolume: [rememberIcon],
    loop: [loopIcon],
    resume: [resumeChip],
    pip: [pipIcon],
    screenshot: [shotIcon],
    screenshotSaveAs: [shotIcon],
    filtersEnabled: [screen],
    filterPreset: [screen],
    brightness: [screen],
    contrast: [screen],
    saturation: [screen],
    hue: [screen],
    theater: [screen],
    cinema: [screen],
    cinemaAuto: [screen],
    fitToWindow: [fitIcon],
    hotkeysEnabled: [keys],
    ...Object.fromEntries(ACTIONS.map((action) => [`hotkeys.${action.id}`, [keys]])),
  };

  function sample(id) {
    for (const nodes of Object.values(targets)) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) return;
    for (const node of targets[id] || []) node.classList.add('is-sample');
  }

  ctx.watchDraft((draft) => render(draft[ctx.featureId] ?? {}));
  ctx.watchSample(sample);

  return { node: board, render, sample };
}
