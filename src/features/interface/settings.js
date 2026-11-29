import { field } from '../../core/schema.js';
import { layoutColumnsControl, layoutSection } from '../layout/settings.js';
import { shortsSection } from '../shorts/settings.js';
import { RULES, ruleId, ruleLabelKey } from './rules.js';
import { createRulePreview } from './settings-preview.js';

/** Derive the settings fields from the rule list. */
export function interfaceFields(rules = RULES) {
  const groups = {};
  for (const rule of rules) {
    if (!groups[rule.group]) groups[rule.group] = {};
    groups[rule.group][rule.key] = field.bool(rule.on === true);
  }

  const fields = { enabled: field.bool(true) };
  for (const [group, groupFields] of Object.entries(groups)) {
    fields[group] = field.record(groupFields);
  }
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

/** Group existing settings by where they apply on YouTube. */
export function interfaceTab(rules = RULES) {
  function page(group, { controls = [], groups = [group], showIf = showRules } = {}) {
    const groupRules = rules.filter((rule) => groups.includes(rule.group));
    const hideControls = groupRules.map((rule) => ({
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
    }));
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
    page('nav', {
      showIf: null,
      controls: [{
        type: 'switch',
        featureId: 'general',
        path: 'navButton',
        labelKey: 'general.navButton',
        hintKey: 'general.navButtonHint',
      }],
    }),
    page('feed', {
      showIf: showRulesOrColumns,
      controls: [layoutColumnsControl('home', 'layout.home')],
    }),
    page('watch', { groups: ['watch', 'chrome'] }),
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
    layoutSection(),
    {
      titleKey: 'interface.custom.title',
      descKey: 'interface.custom.desc',
      collapsible: true,
      showIf: showRules,
      controls: [
        { type: 'switch', path: 'custom.enabled', labelKey: 'interface.custom.enabled' },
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
