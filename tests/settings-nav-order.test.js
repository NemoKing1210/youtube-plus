import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { NAV_ORDER, orderTabs } from '../src/features/settings/nav-order.js';

register('./stubs/gm-loader.mjs', import.meta.url);

const { appearanceTab } = await import('../src/features/appearance/settings.js');
const { cacheTab } = await import('../src/features/cache/settings.js');
const { commentFilterTab } = await import('../src/features/commentFilter/settings.js');
const { commentKitTab } = await import('../src/features/commentKit/settings.js');
const { dislikesTab } = await import('../src/features/dislikes/settings.js');
const { generalTab } = await import('../src/features/general/settings.js');
const { interfaceTab } = await import('../src/features/interface/settings.js');
const { loggingTab } = await import('../src/features/logging/tab.js');
const { organizeTab } = await import('../src/features/organize/tab.js');
const { playerTab } = await import('../src/features/player/settings.js');
const { backupTab } = await import('../src/features/settings/tabs/backup.js');
const { updatesTab } = await import('../src/features/settings/tabs/updates.js');
const { aboutTab } = await import('../src/features/settings/tabs/about.js');
const { translateTabs } = await import('../src/features/translate/settings.js');

test('the rail ranks everyday tabs before maintenance ones', () => {
  const shuffled = ['about', 'cache', 'general', 'logging', 'backup', 'translate']
    .map((id) => ({ id }));
  assert.deepEqual(orderTabs(shuffled).map((tab) => tab.id), [
    'general', 'translate', 'backup', 'logging', 'cache', 'about',
  ]);
});

test('tabs missing from the ranking keep their registration order at the end', () => {
  const tabs = [{ id: 'futureB' }, { id: 'general' }, { id: 'futureA' }];
  assert.deepEqual(orderTabs(tabs).map((tab) => tab.id), ['general', 'futureB', 'futureA']);
});

test('every registered settings tab is ranked', () => {
  const tabs = [
    generalTab(),
    appearanceTab(),
    interfaceTab(),
    dislikesTab(),
    playerTab(),
    organizeTab(),
    commentKitTab(),
    commentFilterTab(),
    ...translateTabs(),
    backupTab,
    updatesTab,
    loggingTab,
    cacheTab(),
    aboutTab,
  ];
  const ranked = new Set(NAV_ORDER);
  for (const tab of tabs) assert.ok(ranked.has(tab.id), `${tab.id} is missing from NAV_ORDER`);
  assert.equal(new Set(tabs.map((tab) => tab.id)).size, NAV_ORDER.length);
});
