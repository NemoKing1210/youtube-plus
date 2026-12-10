import { field } from '../../core/schema.js';
import { videoCardSection } from '../cards/settings.js';
import { feedSection } from '../feed/settings.js';
import { layoutColumnsControl, layoutSection } from '../layout/settings.js';
import { playlistsSection } from '../playlists/settings.js';
import { shortsSection } from '../shorts/settings.js';
import {
  NAV_GROUPS,
  RULES,
  navGroupDescKey,
  navGroupTitleKey,
  ruleId,
  ruleLabelKey,
} from './rules.js';
import { createRulePreview } from './settings-preview.js';

/** Derive the settings fields from the rule list. */
export function interfaceFields(rules = RULES) {
  const groups = {};
  for (const rule of rules) {
    if (!groups[rule.group]) groups[rule.group] = {};
    groups[rule.group][rule.key] = field.bool(rule.on === true);
  }
  // The watch page's column order is not a hiding rule, but it belongs to the
  // same page block and is gated by the same Interface switch.
  if (groups.watch) groups.watch.invertColumns = field.bool(false);

  const fields = { enabled: field.bool(true) };
  for (const [group, groupFields] of Object.entries(groups)) {
    fields[group] = field.record(groupFields);
  }
  fields.quick = field.record({
    enabled: field.bool(false),
    position: field.enum(['actions', 'below'], 'actions'),
  });
  fields.loading = field.record({
    skipComments: field.bool(false),
    skipRelatedPages: field.bool(false),
  });
  fields.custom = field.record({
    enabled: field.bool(false),
    // Storage guard only. Keep over-long lines intact so the sanitizer can
    // reject them (> MAX_SELECTOR_LENGTH) instead of truncating them into a
    // shorter selector that might match unintended elements.
    selectors: field.list(field.string('', { maxLength: 1000 }), { maxItems: 50 }),
  });
  return fields;
}

const showRules = (section) => section.enabled === true;
const showRulesOrColumns = (section, draft) => showRules(section) || draft.layout?.enabled === true;
const showQuickPosition = (section) => showRules(section) && section.quick?.enabled === true;

/** Where the watch-page quick toggles sit relative to the video. */
export const QUICK_POSITIONS = [
  { value: 'actions', labelKey: 'interface.quick.actions' },
  { value: 'below', labelKey: 'interface.quick.below' },
];

/** One switch bound to a rule, with its explicit or experimental hint. */
function ruleSwitch(rule) {
  return {
    type: 'switch',
    path: ruleId(rule),
    labelKey: ruleLabelKey(rule),
    hintKey: rule.hint
      ? `${ruleLabelKey(rule)}Hint`
      : rule.experimental
        ? 'interface.experimentalHint'
        : undefined,
    ruleId: ruleId(rule),
    sampleId: ruleId(rule),
    showIf: showRules,
  };
}

/** Group existing settings by where they apply on YouTube. */
export function interfaceTab(rules = RULES) {
  const byKey = (group, key) => rules.find((rule) => rule.group === group && rule.key === key);

  /** The Sidebar block mirrors the real guide: one group per guide section. */
  function sidebarSection() {
    const navRules = rules.filter((rule) => rule.group === 'nav');
    const groups = NAV_GROUPS.map((group) => {
      const items = group.items.map((key) => byKey('nav', key)).filter(Boolean);
      const paths = items.map(ruleId);
      const sectionRule = group.section ? byKey('nav', group.section) : null;
      if (sectionRule) paths.push(ruleId(sectionRule));
      return {
        type: 'group',
        titleKey: navGroupTitleKey(group),
        descKey: navGroupDescKey(group),
        master: items.length > 1 ? { paths } : undefined,
        controls: items.map(ruleSwitch),
        showIf: showRules,
      };
    });

    return {
      titleKey: 'interface.group.nav',
      descKey: 'interface.group.navDesc',
      collapsible: true,
      open: true,
      // The guide is always shown: the preview explains itself, and the
      // YouTube Plus row (owned by General) is independent of hiding.
      showIf: null,
      controls: [
        { type: 'custom', render: (ctx) => createRulePreview(ctx, navRules).node },
        {
          type: 'switch',
          featureId: 'general',
          path: 'navButton',
          labelKey: 'general.navButton',
          hintKey: 'general.navButtonHint',
        },
        ...groups,
      ],
    };
  }

  /** The masthead is global; its switches mirror the three header regions. */
  function headerSection() {
    const headerRules = rules.filter((rule) => rule.group === 'header');
    if (!headerRules.length) return null;
    const cluster = (titleKey, descKey, keys) => {
      const items = keys.map((key) => byKey('header', key)).filter(Boolean);
      return {
        type: 'group',
        titleKey,
        descKey,
        master: items.length > 1 ? { paths: items.map(ruleId) } : undefined,
        controls: items.map(ruleSwitch),
      };
    };

    return {
      titleKey: 'interface.group.header',
      descKey: 'interface.group.headerDesc',
      collapsible: true,
      showIf: showRules,
      controls: [
        { type: 'custom', render: (ctx) => createRulePreview(ctx, headerRules).node },
        cluster('interface.header.left', 'interface.header.leftDesc', ['menu', 'logo', 'country']),
        cluster('interface.header.center', 'interface.header.centerDesc', ['search', 'voice', 'ai']),
        cluster('interface.header.right', 'interface.header.rightDesc', ['create', 'notifications', 'avatar']),
      ],
    };
  }

  function page(group, { controls = [], groups = [group], showIf = showRules } = {}) {
    const groupRules = rules.filter(
      (rule) => groups.includes(rule.group) && !rule.masterOnly,
    );
    const hideControls = groupRules.map(ruleSwitch);
    if (!hideControls.length && !controls.length) return null;
    return {
      titleKey: `interface.group.${group}`,
      descKey: `interface.group.${group}Desc`,
      collapsible: true,
      showIf,
      controls: [
        { type: 'custom', render: (ctx) => createRulePreview(ctx, groupRules).node },
        ...controls,
        ...hideControls,
      ],
    };
  }

  const sections = [
    {
      titleKey: 'interface.section',
      descKey: 'interface.sectionDesc',
      controls: [
        { type: 'switch', path: 'enabled', labelKey: 'interface.enabled', hintKey: 'interface.enabledHint' },
        { type: 'hint', textKey: 'interface.hint' },
      ],
    },
    headerSection(),
    sidebarSection(),
    page('feed', {
      showIf: showRulesOrColumns,
      controls: [layoutColumnsControl('home', 'layout.home')],
    }),
    feedSection(),
    playlistsSection(),
    page('watch', {
      groups: ['watch', 'chrome'],
      controls: [
        {
          type: 'switch',
          path: 'quick.enabled',
          labelKey: 'interface.quick.enabled',
          hintKey: 'interface.quick.enabledHint',
        },
        {
          type: 'select',
          path: 'quick.position',
          labelKey: 'interface.quick.position',
          hintKey: 'interface.quick.positionHint',
          options: () => QUICK_POSITIONS,
          showIf: showQuickPosition,
        },
        {
          type: 'switch',
          path: 'watch.invertColumns',
          labelKey: 'interface.watch.invertColumns',
          hintKey: 'interface.watch.invertColumnsHint',
        },
        {
          type: 'switch',
          path: 'loading.skipComments',
          labelKey: 'interface.loading.skipComments',
          hintKey: 'interface.loading.skipCommentsHint',
        },
        {
          type: 'switch',
          path: 'loading.skipRelatedPages',
          labelKey: 'interface.loading.skipRelatedPages',
          hintKey: 'interface.loading.skipRelatedPagesHint',
        },
      ],
    }),
    shortsSection(),
    page('channel', {
      showIf: showRulesOrColumns,
      controls: [layoutColumnsControl('channel', 'layout.channel')],
    }),
    page('subscriptions', {
      showIf: showRulesOrColumns,
      controls: [layoutColumnsControl('subscriptions', 'layout.subscriptions')],
    }),
    page('search'),
    videoCardSection(),
    layoutSection(),
    {
      titleKey: 'interface.custom.title',
      descKey: 'interface.custom.desc',
      collapsible: true,
      showIf: showRules,
      controls: [
        {
          type: 'switch',
          path: 'custom.enabled',
          labelKey: 'interface.custom.enabled',
          hintKey: 'interface.custom.enabledHint',
        },
        {
          type: 'textarea',
          path: 'custom.selectors',
          labelKey: 'interface.custom.selectors',
          hintKey: 'interface.custom.selectorsHint',
          rows: 5,
          parse: 'list',
          showIf: (section) => section.custom?.enabled === true,
        },
        { type: 'hint', textKey: 'interface.custom.warning' },
      ],
    },
  ].filter(Boolean);

  return { id: 'interface', titleKey: 'interface.title', icon: 'eyeOff', sections };
}
