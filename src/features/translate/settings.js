import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { confirmDialog } from '../settings/confirm.js';
import {
  createButton,
  createButtonRow,
  createHint,
  createSelect,
  createTextInput,
} from '../settings/controls.js';
import {
  CACHE_HOURS_MAX,
  cacheFillLevel,
  clearCache,
  getCacheUsageStats,
} from './cache.js';
import { providerConfigSchema, PROVIDER_IDS, TRANSLATION_PROVIDERS, getProvider } from './providers/registry.js';
import { TARGET_LANGUAGES, normalizeCode, targetLanguageRow } from './languages.js';
import { createTranslatePreview } from './settings-preview.js';

export const TRANSLATION_MODES = [
  { value: 'manual', labelKey: 'translate.modeManual' },
  { value: 'auto', labelKey: 'translate.modeAuto' },
];

export const DISPLAY_MODES = [
  { value: 'inline', labelKey: 'translate.displayInline' },
  { value: 'replace', labelKey: 'translate.displayReplace' },
];

export function translateFields() {
  return {
    enabled: field.bool(true),
    provider: field.enum(PROVIDER_IDS, 'google'),
    providerConfig: providerConfigSchema(),
    targetLang: field.enum(() => ['auto', ...TARGET_LANGUAGES.map((row) => row.code)], 'auto'),
    translateMode: field.enum(TRANSLATION_MODES.map(({ value }) => value), 'manual'),
    displayMode: field.enum(DISPLAY_MODES.map(({ value }) => value), 'inline'),
    hideErrors: field.bool(false),
    nativeComments: field.bool(true),
    videoDescription: field.bool(true),
    commentKit: field.bool(true),
    cacheHours: field.int(24, { min: 0, max: CACHE_HOURS_MAX }),
    langAllowlist: field.list(field.string('', { maxLength: 24 }), { maxItems: 40 }),
    langBlocklist: field.list(field.string('', { maxLength: 24 }), { maxItems: 40 }),
  };
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function targetLanguageOptions() {
  return [
    { value: 'auto', label: `${t('translate.targetAuto')}` },
    ...TARGET_LANGUAGES.map((row) => ({ value: row.code, label: `${row.flag} ${row.name} — ${row.code}` })),
  ];
}

/** Provider-specific credential fields, rebuilt when the provider select changes. */
function providerFields(ctx) {
  const box = el('div', 'yp-tr-provider');
  let current = null;

  function render() {
    current = ctx.section.provider;
    const provider = getProvider(current);
    const config = ctx.section.providerConfig?.[current] || {};
    const children = [createHint(t(provider.hintKey))];
    for (const spec of provider.fields) {
      const value = config[spec.key] ?? spec.default ?? '';
      const onChange = (next) => ctx.setPath(`providerConfig.${current}.${spec.key}`, next);
      if (spec.type === 'select') {
        children.push(createSelect({
          label: t(spec.labelKey),
          hint: spec.hintKey ? t(spec.hintKey) : undefined,
          value,
          options: spec.options.map((option) => ({ value: option.value, label: t(option.labelKey) })),
          onChange,
        }).row);
      } else {
        children.push(createTextInput({
          label: t(spec.labelKey),
          hint: spec.hintKey ? t(spec.hintKey) : undefined,
          value,
          placeholder: spec.placeholder,
          maxLength: 500,
          type: spec.type === 'password' ? 'password' : 'text',
          onChange,
        }).row);
      }
    }
    box.replaceChildren(...children);
  }

  render();
  ctx.watchDraft(() => {
    if (ctx.section.provider !== current) render();
  });
  return box;
}

/**
 * Chip editor for a language list. The picker offers every target language not
 * already present; each chip has its own remove button.
 */
function languageFilter(ctx, path, titleKey, hintKey) {
  const box = el('div', 'yp-tr-lang');
  box.append(
    el('span', 'yp-row__label', t(titleKey)),
    el('p', 'yp-row__hint', t(hintKey)),
  );

  const chips = el('div', 'yp-tr-lang__chips');
  const controls = el('div', 'yp-tr-lang__controls');
  const select = el('select', 'yp-select__input');
  select.setAttribute('aria-label', t('translate.langPick'));
  const add = createButton({
    label: t('translate.langAdd'),
    variant: 'tonal',
    onClick: () => {
      const value = select.value;
      if (!value) return;
      const list = currentList();
      if (list.length >= 40) return;
      ctx.setPath(path, [...list, value]);
    },
  });
  add.disabled = true;
  select.addEventListener('change', () => {
    add.disabled = !select.value;
  });
  controls.append(select, add);
  box.append(chips, controls);

  let signature = '';

  function currentList() {
    const list = ctx.section[path];
    return Array.isArray(list) ? list : [];
  }

  function fillSelect(list) {
    const previous = select.value;
    select.replaceChildren();
    const placeholder = el('option', '', t('translate.langPick'));
    placeholder.value = '';
    select.append(placeholder);
    const used = new Set(list.map(normalizeCode));
    for (const row of TARGET_LANGUAGES) {
      if (used.has(normalizeCode(row.code))) continue;
      const option = el('option', '', `${row.flag} ${row.name} — ${row.code}`);
      option.value = row.code;
      select.append(option);
    }
    if ([...select.options].some((option) => option.value === previous)) select.value = previous;
    add.disabled = !select.value;
  }

  function paint() {
    const list = currentList();
    const next = list.join('|');
    if (next === signature) return;
    signature = next;
    chips.replaceChildren();
    if (!list.length) {
      chips.append(el('span', 'yp-tr-lang__empty', t('translate.langEmpty')));
    }
    for (const code of list) {
      const row = targetLanguageRow(code);
      const name = row ? `${row.flag} ${row.name}` : code;
      const chip = el('span', 'yp-tr-lang__chip');
      chip.append(el('span', '', name));
      const remove = el('button', 'yp-tr-lang__remove');
      remove.type = 'button';
      remove.title = t('translate.langRemove', { lang: name });
      remove.setAttribute('aria-label', remove.title);
      remove.append(iconNode('close', 13));
      remove.addEventListener('click', () => {
        ctx.setPath(path, currentList().filter((value) => value !== code));
      });
      chip.append(remove);
      chips.append(chip);
    }
    fillSelect(list);
  }

  ctx.watchDraft(paint);
  return box;
}

function cacheMeter(ctx) {
  const box = el('div', 'yp-tr-cache');
  const label = el('p', 'yp-tr-cache__label');
  const track = el('div', 'yp-tr-cache__track');
  const fill = el('span', 'yp-tr-cache__fill');
  track.append(fill);
  track.setAttribute('aria-hidden', 'true');
  const clear = createButton({
    label: t('translate.cacheClear'),
    variant: 'danger',
    onClick: async () => {
      const ok = await confirmDialog({
        title: t('translate.cacheClear'),
        message: t('translate.cacheClearConfirm'),
        confirmLabel: t('translate.cacheClear'),
        danger: true,
      });
      if (!ok) return;
      clearCache();
      ctx.refresh();
    },
  });
  box.append(label, track, createButtonRow(clear));

  function paint() {
    const stats = getCacheUsageStats(ctx.section.cacheHours);
    fill.style.inlineSize = `${stats.pct.toFixed(1)}%`;
    box.dataset.level = cacheFillLevel(stats);
    label.textContent = stats.enabled
      ? t('translate.cacheUsage', {
        used: formatBytes(stats.usedBytes),
        limit: formatBytes(stats.limitBytes),
        count: stats.entryCount,
      })
      : t('translate.cacheOff');
    clear.disabled = stats.entryCount === 0;
  }

  ctx.watchDraft(paint);
  return box;
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

const enabled = (section) => section.enabled === true;

export function translateTab() {
  return {
    id: 'translate',
    titleKey: 'translate.title',
    icon: 'translate',
    sections: [
      {
        titleKey: 'translate.preview',
        descKey: 'translate.previewDesc',
        controls: [{ type: 'custom', render: (ctx) => createTranslatePreview(ctx) }],
      },
      {
        titleKey: 'translate.general',
        descKey: 'translate.generalDesc',
        controls: [
          { type: 'switch', path: 'enabled', labelKey: 'translate.enabled',
            hintKey: 'translate.enabledHint', sampleId: 'enabled' },
          { type: 'select', path: 'targetLang', labelKey: 'translate.targetLang',
            hintKey: 'translate.targetLangHint', sampleId: 'targetLang', options: targetLanguageOptions,
            showIf: enabled },
          { type: 'select', path: 'translateMode', labelKey: 'translate.mode',
            hintKey: 'translate.modeHint', sampleId: 'mode', options: TRANSLATION_MODES, showIf: enabled },
          { type: 'select', path: 'displayMode', labelKey: 'translate.display',
            hintKey: 'translate.displayHint', sampleId: 'display', options: DISPLAY_MODES, showIf: enabled },
          { type: 'switch', path: 'hideErrors', labelKey: 'translate.hideErrors',
            hintKey: 'translate.hideErrorsHint', showIf: enabled },
        ],
      },
      {
        titleKey: 'translate.places',
        descKey: 'translate.placesDesc',
        showIf: enabled,
        controls: [
          { type: 'switch', path: 'nativeComments', labelKey: 'translate.nativeComments',
            hintKey: 'translate.nativeCommentsHint' },
          { type: 'switch', path: 'videoDescription', labelKey: 'translate.videoDescription',
            hintKey: 'translate.videoDescriptionHint' },
          { type: 'switch', path: 'commentKit', labelKey: 'translate.commentKit',
            hintKey: 'translate.commentKitHint' },
        ],
      },
      {
        titleKey: 'translate.languages',
        descKey: 'translate.languagesDesc',
        showIf: enabled,
        controls: [
          { type: 'custom', render: (ctx) => languageFilter(ctx, 'langAllowlist',
            'translate.langAllowlist', 'translate.langAllowlistHint') },
          { type: 'custom', render: (ctx) => languageFilter(ctx, 'langBlocklist',
            'translate.langBlocklist', 'translate.langBlocklistHint') },
        ],
      },
      {
        titleKey: 'translate.provider',
        descKey: 'translate.providerDesc',
        showIf: enabled,
        controls: [
          {
            type: 'select',
            path: 'provider',
            labelKey: 'translate.provider',
            hintKey: 'translate.providerHint',
            options: TRANSLATION_PROVIDERS.map((provider) => ({ value: provider.id, label: provider.name })),
          },
          { type: 'custom', render: (ctx) => providerFields(ctx) },
        ],
      },
    ],
  };
}

export function translateCacheTab() {
  return {
    id: 'translateCache',
    titleKey: 'translate.cache',
    icon: 'clock',
    sections: [
      {
        titleKey: 'translate.cache',
        descKey: 'translate.cacheDesc',
        controls: [
          { type: 'number', path: 'cacheHours', labelKey: 'translate.cacheHours',
            hintKey: 'translate.cacheHoursHint', min: 0, max: CACHE_HOURS_MAX },
          { type: 'custom', render: (ctx) => cacheMeter(ctx) },
        ],
      },
    ],
  };
}

export function translateTabs() {
  return [translateTab(), translateCacheTab()];
}
