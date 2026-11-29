import { createFilterTest, createRulesEditor } from './preview.js';
import { RULES, ruleHintKey, ruleLabelKey } from './rules.js';

const ACTIONS = [
  { value: 'hide', labelKey: 'commentFilter.actionHide' },
  { value: 'blur', labelKey: 'commentFilter.actionBlur' },
  { value: 'mark', labelKey: 'commentFilter.actionMark' },
];

const showMaster = (section) => section.enabled !== false;
const showFilter = (section) => section.enabled === true;

function ruleSwitch(rule) {
  return {
    type: 'switch',
    path: `builtin.${rule.key}`,
    labelKey: ruleLabelKey(rule),
    hintKey: ruleHintKey(rule),
  };
}

/**
 * The Comment filter settings tab. The master section and the test box stay
 * visible; the rule groups, custom editor and allowlist open with the filter.
 */
export function commentFilterTab(rules = RULES) {
  return {
    id: 'commentFilter',
    titleKey: 'commentFilter.title',
    icon: 'filter',
    sections: [
      {
        titleKey: 'commentFilter.section',
        descKey: 'commentFilter.sectionDesc',
        controls: [
          {
            type: 'switch',
            path: 'enabled',
            labelKey: 'commentFilter.enabled',
            hintKey: 'commentFilter.enabledHint',
          },
          {
            type: 'select',
            path: 'action',
            labelKey: 'commentFilter.action',
            hintKey: 'commentFilter.actionHint',
            options: ACTIONS,
            showIf: showMaster,
          },
          {
            type: 'number',
            path: 'threshold',
            labelKey: 'commentFilter.threshold',
            hintKey: 'commentFilter.thresholdHint',
            min: 1,
            max: 20,
            showIf: showMaster,
          },
          {
            type: 'switch',
            path: 'native',
            labelKey: 'commentFilter.native',
            hintKey: 'commentFilter.nativeHint',
            showIf: showMaster,
          },
          {
            type: 'switch',
            path: 'panel',
            labelKey: 'commentFilter.panel',
            hintKey: 'commentFilter.panelHint',
            showIf: showMaster,
          },
          {
            type: 'switch',
            path: 'badge',
            labelKey: 'commentFilter.badge',
            hintKey: 'commentFilter.badgeHint',
            showIf: showMaster,
          },
          {
            type: 'switch',
            path: 'exemptPrivileged',
            labelKey: 'commentFilter.exemptPrivileged',
            hintKey: 'commentFilter.exemptPrivilegedHint',
            showIf: showMaster,
          },
        ],
      },
      {
        titleKey: 'commentFilter.test',
        descKey: 'commentFilter.testDesc',
        controls: [
          { type: 'custom', render: (ctx) => createFilterTest(ctx).node },
        ],
      },
      {
        titleKey: 'commentFilter.builtinNickname',
        descKey: 'commentFilter.builtinNicknameDesc',
        collapsible: true,
        showIf: showFilter,
        controls: rules.filter((rule) => rule.field === 'author').map(ruleSwitch),
      },
      {
        titleKey: 'commentFilter.builtinText',
        descKey: 'commentFilter.builtinTextDesc',
        collapsible: true,
        showIf: showFilter,
        controls: rules.filter((rule) => rule.field === 'text').map(ruleSwitch),
      },
      {
        titleKey: 'commentFilter.custom',
        descKey: 'commentFilter.customDesc',
        collapsible: true,
        showIf: showFilter,
        controls: [
          { type: 'custom', render: (ctx) => createRulesEditor(ctx).node },
        ],
      },
      {
        titleKey: 'commentFilter.allow',
        descKey: 'commentFilter.allowDesc',
        collapsible: true,
        showIf: showFilter,
        controls: [
          {
            type: 'textarea',
            path: 'allowAuthors',
            parse: 'list',
            rows: 4,
            labelKey: 'commentFilter.allowAuthors',
            hintKey: 'commentFilter.allowAuthorsHint',
          },
        ],
      },
    ],
  };
}
