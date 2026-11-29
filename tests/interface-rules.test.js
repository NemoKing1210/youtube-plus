import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, GROUPS, NAV_GROUPS, navGroupDescKey, navGroupTitleKey, ruleId, ruleLabelKey } from '../src/features/interface/rules.js';
import { interfaceTab } from '../src/features/interface/settings.js';
import en from '../src/i18n/locales/en.js';

test('rule ids are unique', () => {
  const ids = RULES.map(ruleId);
  assert.equal(new Set(ids).size, ids.length);
});

test('every rule has a target and a known group', () => {
  for (const rule of RULES) {
    assert.ok(GROUPS.includes(rule.group), `${ruleId(rule)}: unknown group`);
    const hasCss = Array.isArray(rule.css) && rule.css.length > 0;
    const hasFind = typeof rule.find === 'function';
    assert.ok(hasCss || hasFind, `${ruleId(rule)}: no css or find`);
  }
});

test('every rule has an English label and optional hint', () => {
  for (const rule of RULES) {
    assert.ok(en[ruleLabelKey(rule)], `missing ${ruleLabelKey(rule)}`);
    if (rule.hint) assert.ok(en[`${ruleLabelKey(rule)}Hint`], `missing hint for ${ruleId(rule)}`);
  }
});

test('experimental rules are off by default', () => {
  for (const rule of RULES.filter((item) => item.experimental)) {
    assert.notEqual(rule.on, true, `${ruleId(rule)} must default to off`);
  }
});

test('the guide groups cover every nav rule in sidebar order', () => {
  const navRules = RULES.filter((rule) => rule.group === 'nav');
  const byKey = new Map(navRules.map((rule) => [rule.key, rule]));
  const listed = new Set();
  for (const group of NAV_GROUPS) {
    assert.ok(en[navGroupTitleKey(group)], navGroupTitleKey(group));
    assert.ok(en[navGroupDescKey(group)], navGroupDescKey(group));
    for (const key of group.items) {
      assert.ok(byKey.has(key), `missing nav rule ${key}`);
      listed.add(key);
    }
    if (group.section) {
      const sectionRule = byKey.get(group.section);
      assert.equal(sectionRule?.masterOnly, true, `${group.section} must be master-only`);
      listed.add(group.section);
    }
  }
  for (const rule of navRules) {
    assert.ok(listed.has(rule.key), `${ruleId(rule)} is not in any guide group`);
  }
});

test('the Header group covers the masthead from left to right', () => {
  const rules = RULES.filter((rule) => rule.group === 'header');
  assert.deepEqual(
    rules.map((rule) => rule.key),
    ['menu', 'logo', 'country', 'search', 'voice', 'ai', 'create', 'notifications', 'avatar'],
  );

  const section = interfaceTab().sections.find(
    ({ titleKey }) => titleKey === 'interface.group.header',
  );
  assert.ok(section, 'Header section');
  assert.equal(section.collapsible, true);
  assert.equal(section.controls[0].type, 'custom', 'the preview comes first');

  const clusters = section.controls.filter((control) => control.type === 'group');
  assert.deepEqual(
    clusters.map((cluster) => cluster.master.paths),
    [
      ['header.menu', 'header.logo', 'header.country'],
      ['header.search', 'header.voice', 'header.ai'],
      ['header.create', 'header.notifications', 'header.avatar'],
    ],
  );
  for (const cluster of clusters) {
    assert.ok(en[cluster.titleKey], cluster.titleKey);
    assert.ok(en[cluster.descKey], cluster.descKey);
    for (const path of cluster.master.paths) {
      assert.ok(cluster.controls.some((control) => control.ruleId === path), path);
    }
  }
});

test('interfaceTab adds the custom section after the rule groups', () => {
  const tab = interfaceTab();
  const index = tab.sections.findIndex((section) => section.titleKey === 'interface.custom.title');
  assert.ok(index > 0);
  const lastGroup = tab.sections.reduce(
    (last, section, at) => (section.titleKey.startsWith('interface.group.') ? at : last),
    -1,
  );
  assert.ok(index > lastGroup);

  const section = tab.sections[index];
  assert.equal(section.showIf({ enabled: false }), false);
  assert.equal(section.showIf({ enabled: true }), true);

  const toggle = section.controls.find((control) => control.path === 'custom.enabled');
  assert.equal(toggle?.type, 'switch');
  assert.equal(toggle?.labelKey, 'interface.custom.enabled');

  const area = section.controls.find((control) => control.path === 'custom.selectors');
  assert.equal(area?.type, 'textarea');
  assert.equal(area?.labelKey, 'interface.custom.selectors');
  assert.equal(area?.hintKey, 'interface.custom.selectorsHint');
  assert.equal(area?.rows, 5);
  assert.equal(area?.parse, 'list');
  assert.equal(area?.showIf({ custom: { enabled: false } }), false);
  assert.equal(area?.showIf({ custom: { enabled: true } }), true);

  const warning = section.controls.find((control) => control.type === 'hint');
  assert.equal(warning?.textKey, 'interface.custom.warning');
});

test('interfaceTab resolves hints: explicit, experimental fallback, then none', () => {
  const rules = [
    { group: 'watch', key: 'plain', css: ['x'] },
    { group: 'watch', key: 'hinted', hint: true, css: ['x'] },
    { group: 'watch', key: 'experimental', experimental: true, css: ['x'] },
    { group: 'watch', key: 'both', hint: true, experimental: true, css: ['x'] },
  ];
  const hintFor = (id) =>
    interfaceTab(rules)
      .sections.flatMap((section) => section.controls)
      .find((control) => control.ruleId === id).hintKey;

  assert.equal(hintFor('watch.plain'), undefined);
  assert.equal(hintFor('watch.hinted'), 'interface.rule.watch.hintedHint');
  assert.equal(hintFor('watch.experimental'), 'interface.experimentalHint');
  assert.equal(hintFor('watch.both'), 'interface.rule.watch.bothHint');
});
