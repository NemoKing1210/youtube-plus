import assert from 'node:assert/strict';
import test from 'node:test';
import { dislikesTab } from '../src/features/dislikes/settings.js';
import { generalTab } from '../src/features/general/settings.js';
import { interfaceTab } from '../src/features/interface/settings.js';
import { playerTab } from '../src/features/player/settings.js';
import { shortsSection } from '../src/features/shorts/settings.js';

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

const byPath = (sections, path) =>
  sections.flatMap((section) => flatten(section.controls)).find((control) => control.path === path);

const pathControls = (sections) =>
  sections.flatMap((section) => flatten(section.controls)).filter((control) => control.path);

function assertPreviewBoard(sections, titleKey) {
  const preview = sections[0];
  assert.equal(preview.titleKey, titleKey);
  assert.ok(preview.descKey, `${titleKey} needs a description`);
  assert.equal(preview.controls.length, 1);
  assert.equal(preview.controls[0].type, 'custom');
  assert.equal(typeof preview.controls[0].render, 'function');
}

test('the General tab opens with a described live preview', () => {
  const sections = generalTab().sections;
  assertPreviewBoard(sections, 'general.preview');
  for (const section of sections.slice(1)) {
    assert.ok(section.descKey, `${section.titleKey} needs a card description`);
  }
  for (const control of pathControls(sections)) {
    assert.ok(control.hintKey, `${control.path} needs a hint`);
    assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
  }
});

test('the Player tab opens with a described live preview', () => {
  const sections = playerTab().sections;
  assertPreviewBoard(sections, 'player.preview');
  for (const section of sections.slice(1)) {
    assert.ok(section.descKey, `${section.titleKey} needs a card description`);
  }
  for (const control of pathControls(sections)) {
    // Shortcut rows share one section-level explanation instead of repeating
    // the same hint eighteen times.
    if (control.type !== 'shortcut') {
      assert.ok(control.hintKey, `${control.path} needs a hint`);
    }
    assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
  }
  assert.equal(byPath(sections, 'rememberVolume').hintKey, 'player.rememberVolumeHint');
});

test('the Dislikes tab opens with a described live preview', () => {
  const sections = dislikesTab().sections;
  assertPreviewBoard(sections, 'dislikes.preview');
  for (const control of pathControls(sections)) {
    assert.ok(control.hintKey, `${control.path} needs a hint`);
    assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
  }
  for (const titleKey of ['dislikes.section.service', 'dislikes.section.appearance']) {
    const section = sections.find((item) => item.titleKey === titleKey);
    assert.ok(section?.descKey, `${titleKey} needs a card description`);
  }
});

test('every Interface rule group starts with its own preview board', () => {
  const tab = interfaceTab();
  const groups = tab.sections.filter((section) => section.titleKey.startsWith('interface.group.'));
  assert.ok(groups.length >= 6);
  for (const group of groups) {
    assert.equal(group.controls[0]?.type, 'custom', `${group.titleKey} needs a preview first`);
    assert.equal(typeof group.controls[0].render, 'function');
    assert.ok(group.descKey, `${group.titleKey} needs a card description`);
    const rules = flatten(group.controls).filter((control) => control.ruleId);
    assert.ok(rules.length, `${group.titleKey} needs rule switches`);
    for (const control of rules) {
      assert.equal(control.sampleId, control.ruleId, `${control.path} needs a preview sample`);
    }
  }

  const master = tab.sections[0].controls.find((control) => control.path === 'enabled');
  assert.equal(master.hintKey, 'interface.enabledHint');
});

test('the Video card block starts with its miniature and previews every switch', () => {
  const section = interfaceTab().sections.find(({ titleKey }) => titleKey === 'cards.title');
  assert.ok(section, 'the Interface tab needs a Video card block');
  assert.equal(section.controls[0].type, 'custom', 'the miniature comes first');
  assert.equal(typeof section.controls[0].render, 'function');
  assert.ok(section.descKey, 'the block needs a card description');

  const controls = flatten(section.controls).filter((control) => control.path);
  assert.ok(controls.length >= 7);
  for (const control of controls) {
    assert.ok(control.hintKey, `${control.path} needs a hint`);
    assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
    assert.equal(control.featureId, 'cards', `${control.path} belongs to cards`);
  }

  const watched = section.controls.find((control) => control.type === 'group');
  assert.equal(watched.titleKey, 'cards.watched.title');
  assert.ok(watched.descKey, 'the watched group needs a description');
  assert.ok(flatten(watched.controls).some((control) => control.path === 'watched.style'));
});

test('the Shorts duration limit explains itself', () => {
  const limit = shortsSection().controls.find((control) => control.path === 'maxDuration');
  assert.equal(limit.hintKey, 'shorts.maxDurationHint');
});
