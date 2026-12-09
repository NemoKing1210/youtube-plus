import { Codes, logError } from '../../../core/debug.js';
import {
  exportSettings,
  getDefaults,
  importSettings,
  saveSettings,
} from '../../../core/settings.js';
import { t } from '../../../i18n/index.js';
import { iconNode } from '../../../ui/icons.js';
import { showToast } from '../../../ui/toast.js';
import { el } from '../../../utils/dom.js';
import { downloadText } from '../../../utils/download.js';
import { createButton, createButtonRow } from '../controls.js';
import { createSection } from '../renderer.js';
import {
  channelActivityCard,
  channelNotifyCard,
  subscriptionsExportCard,
} from '../../channels/backup-card.js';

/**
 * Backup tab: move the saved settings between browsers as text or a file.
 *
 * The tab is built around the saved settings, never the draft: the summary,
 * the JSON and a download always show what is actually stored, and the hero
 * says so when the panel holds unsaved edits. Importing is review-first — a
 * chosen file and pasted text only fill the box, and nothing is applied until
 * the box validates and the user presses Apply.
 */

/** How long the reset button stays armed for its second click. */
const RESET_ARM_MS = 6000;

let nextStatusId = 0;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const byteLength = (text) => new TextEncoder().encode(text).length;

/** Today as `YYYY-MM-DD`, so successive downloads never overwrite each other. */
function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => deepEqual(a[key], b[key]));
}

/** Section count and how many leaves differ from the defaults. */
function describe(settings) {
  const defaults = getDefaults();
  let changed = 0;
  const walk = (value, fallback) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const key of Object.keys(value)) walk(value[key], fallback?.[key]);
      return;
    }
    if (JSON.stringify(value) !== JSON.stringify(fallback)) changed += 1;
  };
  walk(settings, defaults);
  return { sections: Object.keys(settings).length, changed };
}

/** Classify the text in the import box without applying anything. */
function parseBackup(text) {
  const trimmed = text.trim();
  if (!trimmed) return { state: 'empty' };
  let data;
  try {
    data = JSON.parse(trimmed);
  } catch {
    return { state: 'json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { state: 'shape' };
  return {
    state: 'valid',
    sections: Object.keys(data).length,
    size: formatBytes(byteLength(trimmed)),
  };
}

function statChip(icon, label) {
  const chip = el('span', 'yp-backup__stat');
  chip.append(iconNode(icon, 14), el('span', '', label));
  return chip;
}

/** Identity and a live summary of what a download would contain. */
function summary(savedText, draft) {
  const hero = el('section', 'yp-backup__hero');

  const mark = el('div', 'yp-backup__mark');
  mark.append(iconNode('download', 26));

  const text = el('div', 'yp-backup__text');
  const stats = el('div', 'yp-backup__stats');
  const saved = JSON.parse(savedText);
  const info = describe(saved);
  stats.append(
    statChip('grid', t('backup.stats.sections', { count: info.sections })),
    statChip('sparkles', t('backup.stats.changed', { count: info.changed })),
    statChip('download', t('backup.stats.size', { size: formatBytes(byteLength(savedText)) })),
  );
  text.append(
    el('h4', 'yp-backup__title', t('backup.hero.title')),
    el('p', 'yp-backup__desc', t('backup.hero.hint')),
    stats,
  );
  hero.append(mark, text);

  // The download carries the saved view; a draft on screen must not look
  // included.
  if (!deepEqual(draft, saved)) {
    const notice = el('p', 'yp-backup__draft');
    notice.append(iconNode('warning', 14), el('span', '', t('backup.draftNotice')));
    hero.append(notice);
  }
  return hero;
}

function exportCard(savedText) {
  const card = createSection(t('backup.exportTitle'));
  card.append(el('p', 'yp-card__desc', t('backup.exportHint')));

  const exported = el('textarea', 'yp-textarea yp-textarea--nowrap');
  exported.readOnly = true;
  exported.spellcheck = false;
  // The backup is a long JSON document. Soft-wrapping it makes the browser
  // lay out every line of the whole file when the pane first opens; without
  // wrapping it only shapes what is on screen.
  exported.wrap = 'off';
  exported.value = savedText;
  exported.rows = 8;
  exported.setAttribute('aria-label', t('backup.exportTitle'));

  const anchor = el('a');
  anchor.hidden = true;

  const download = createButton({
    label: t('backup.download'),
    variant: 'primary',
    onClick: () => {
      try {
        downloadText(
          anchor,
          `youtube-plus-settings-${today()}.json`,
          exportSettings(),
          'application/json',
        );
      } catch (error) {
        logError(Codes.SETTINGS_EXPORT, 'could not start settings backup download', { error });
        showToast(t('backup.downloadFailed'), { type: 'error', force: true });
      }
    },
  });
  const copy = createButton({
    label: t('backup.copy'),
    variant: 'tonal',
    onClick: async () => {
      try {
        await navigator.clipboard.writeText(exportSettings());
        showToast(t('backup.copied'), { type: 'success' });
      } catch {
        exported.select();
        showToast(t('backup.copyFailed'), { type: 'warning' });
      }
    },
  });

  const row = el('div', 'yp-row yp-row--textarea');
  row.append(exported);
  card.append(createButtonRow(download, copy), row, anchor);
  return card;
}

function importCard(ctx, root) {
  const card = createSection(t('backup.importTitle'));
  card.append(el('p', 'yp-card__desc', t('backup.importHint')));

  const drop = el('div', 'yp-backup__drop');
  drop.tabIndex = 0;
  drop.setAttribute('role', 'button');
  drop.setAttribute('aria-label', t('backup.importFile'));
  const dropIcon = el('span', 'yp-backup__drop-icon');
  dropIcon.append(iconNode('download', 22));
  const dropText = el('div', 'yp-backup__drop-text');
  dropText.append(
    el('span', 'yp-backup__drop-title', t('backup.drop')),
    el('span', 'yp-backup__drop-sub', t('backup.importFile')),
  );
  drop.append(dropIcon, dropText);

  const fileChip = el('p', 'yp-backup__file');
  fileChip.hidden = true;
  fileChip.setAttribute('aria-live', 'polite');
  const fileIcon = el('span', 'yp-backup__file-icon');
  fileIcon.append(iconNode('check', 14));
  const fileName = el('span', 'yp-backup__file-name');
  fileChip.append(fileIcon, fileName);

  const label = el('p', 'yp-backup__label', t('backup.pasteLabel'));
  const incoming = el('textarea', 'yp-textarea');
  incoming.spellcheck = false;
  incoming.placeholder = '{\n  "general": { … }\n}';
  incoming.rows = 7;
  incoming.setAttribute('aria-label', t('backup.importTitle'));
  const status = el('p', 'yp-backup__status');
  status.id = `yp-backup-status-${++nextStatusId}`;
  status.hidden = true;
  status.setAttribute('aria-live', 'polite');
  incoming.setAttribute('aria-describedby', status.id);

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;

  let apply = null;
  let importRevision = 0;

  const canApply = (revision) =>
    revision === importRevision && root.isConnected && ctx.isDialogOpen();

  function setStatus(parsed) {
    status.hidden = parsed.state === 'empty';
    status.className = `yp-backup__status is-${parsed.state}`;
    status.textContent = '';
    if (!status.hidden) {
      const glyph = el('span', 'yp-backup__status-icon');
      let message = t('backup.invalid');
      if (parsed.state === 'valid') {
        glyph.append(iconNode('check', 14));
        message = t('backup.status.valid', { sections: parsed.sections, size: parsed.size });
      } else {
        glyph.append(iconNode('warning', 14));
        if (parsed.state === 'json') message = t('backup.status.json');
      }
      status.append(glyph, el('span', '', message));
    }
    if (apply) apply.disabled = parsed.state !== 'valid';
  }

  const validate = () => setStatus(parseBackup(incoming.value));
  incoming.addEventListener('input', validate);

  function loadFile(file) {
    const revision = ++importRevision;
    file.text().then(
      (text) => {
        if (!canApply(revision)) return;
        incoming.value = text;
        fileName.textContent = t('backup.fileChosen', { name: file.name });
        fileChip.hidden = false;
        validate();
        incoming.focus();
      },
      (error) => {
        if (!canApply(revision)) return;
        logError(Codes.SETTINGS_IMPORT, 'could not read settings backup file', { error });
        showToast(t('backup.readFailed'), { type: 'error', force: true });
      },
    );
  }

  const choose = () => fileInput.click();
  drop.addEventListener('click', choose);
  drop.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose();
    }
  });
  const dragOver = (event) => {
    event.preventDefault();
    drop.classList.add('is-over');
  };
  drop.addEventListener('dragenter', dragOver);
  drop.addEventListener('dragover', dragOver);
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.classList.remove('is-over');
    const file = event.dataTransfer?.files?.[0];
    if (file) loadFile(file);
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) loadFile(file);
  });

  apply = createButton({
    label: t('backup.importButton'),
    variant: 'primary',
    onClick: () => {
      try {
        importSettings(incoming.value);
      } catch {
        showToast(t('backup.invalid'), { type: 'error', force: true });
        validate();
        return;
      }
      importRevision += 1;
      incoming.value = '';
      fileChip.hidden = true;
      validate();
      ctx.reloadDraft?.();
      showToast(t('backup.imported'), { type: 'success' });
    },
  });
  apply.disabled = true;

  const clear = createButton({
    label: t('backup.clear'),
    variant: 'text',
    onClick: () => {
      importRevision += 1;
      incoming.value = '';
      fileChip.hidden = true;
      validate();
      incoming.focus();
    },
  });

  const row = el('div', 'yp-row yp-row--textarea');
  row.append(incoming);
  card.append(
    drop,
    fileChip,
    label,
    row,
    status,
    createButtonRow(apply, clear),
    fileInput,
  );
  return card;
}

function resetCard(ctx) {
  const card = el('section', 'yp-card yp-backup__danger');

  const head = el('div', 'yp-backup__danger-head');
  const icon = el('span', 'yp-backup__danger-icon');
  icon.append(iconNode('warning', 18));
  const text = el('div', 'yp-backup__danger-text');
  text.append(
    el('h4', 'yp-backup__danger-title', t('backup.resetTitle')),
    el('p', 'yp-backup__danger-desc', t('backup.resetHint')),
  );
  head.append(icon, text);

  let timer = 0;
  const button = createButton({
    label: t('backup.resetButton'),
    variant: 'danger',
    onClick: () => {
      if (!button.classList.contains('is-armed')) {
        button.classList.add('is-armed');
        button.textContent = t('backup.resetConfirm');
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.classList.remove('is-armed');
          button.textContent = t('backup.resetButton');
        }, RESET_ARM_MS);
        return;
      }
      clearTimeout(timer);
      button.classList.remove('is-armed');
      button.textContent = t('backup.resetButton');
      saveSettings(getDefaults());
      ctx.reloadDraft?.();
      showToast(t('backup.resetDone'), { type: 'success' });
    },
  });

  card.append(head, createButtonRow(button));
  return card;
}

export const backupTab = {
  id: 'backup',
  titleKey: 'backup.title',
  icon: 'download',
  render(ctx) {
    const root = el('div', 'yp-tab yp-backup-tab');
    const saved = exportSettings();
    root.append(
      summary(saved, ctx.draft),
      exportCard(saved),
      subscriptionsExportCard(),
      channelActivityCard(),
      channelNotifyCard(),
      importCard(ctx, root),
      resetCard(ctx),
    );
    return root;
  },
};
