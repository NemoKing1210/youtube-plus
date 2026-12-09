import test from 'node:test';
import assert from 'node:assert/strict';
import { runRemovals, selectFinished } from '../src/features/playlists/remove-watched.js';
import { isQueueLabel, isRemoveLabel } from '../src/features/playlists/native-remove.js';

const sync = { delayMs: 0 };
const targets = [{ id: 1 }, { id: 2 }, { id: 3 }];

test('the native remove label is recognized across locales', () => {
  for (const label of [
    'Remove from playlist',
    'Remove from Watch Later',
    'Remove from Liked videos',
    'Удалить из плейлиста',
    'Удалить из списка «Посмотреть позже»',
    'Удалить из видео, которые понравились',
    '从播放列表中移除',
    '从稍后观看中移除',
    'Quitar de la lista',
    'Quitar de Ver más tarde',
    'Remover da lista',
    'Remover de Assistir mais tarde',
    'Aus der Playlist entfernen',
    'Aus der Wiedergabeliste entfernen',
    'Aus „Später ansehen“ entfernen',
    'Retirer de la playlist',
    'Retirer de Regarder plus tard',
    'プレイリストから削除',
    '後で見るから削除',
  ]) {
    assert.equal(isRemoveLabel(label), true, label);
  }
  for (const label of ['Save to playlist', 'Share', 'Открыть в новом окне', 'Subscribe', '', null]) {
    assert.equal(isRemoveLabel(label), false, String(label));
  }
});

test('the native add-to-queue label is recognized across locales', () => {
  for (const label of [
    'Add to queue',
    'Добавить в очередь',
    '添加到队列',
    'Añadir a la cola',
    'Adicionar à fila',
    'Zur Warteschlange hinzufügen',
    'Ajouter à la file d’attente',
    'キューに追加',
  ]) {
    assert.equal(isQueueLabel(label), true, label);
  }
  for (const label of ['Remove from playlist', 'Share', 'Сохранить в плейлист', '', null]) {
    assert.equal(isQueueLabel(label), false, String(label));
  }
});

test('only finished items are selected', () => {
  const items = [
    { key: 'a', watched: true },
    { key: 'b', watched: false },
    { key: 'c' },
  ];
  assert.deepEqual(selectFinished(items).map((item) => item.key), ['a']);
  assert.deepEqual(selectFinished(null), []);
});

test('nothing is removed without a confirmation', async () => {
  let confirmed = 0;
  const result = await runRemovals(targets, {
    ...sync,
    confirm: (count) => {
      confirmed = count;
      return false;
    },
    removeOne: () => assert.fail('must not remove without confirmation'),
  });
  assert.equal(confirmed, 3);
  assert.deepEqual(result, { confirmed: false, removed: 0, total: 3, stopped: false });
});

test('an empty selection never asks for confirmation', async () => {
  const result = await runRemovals([], {
    ...sync,
    confirm: () => assert.fail('must not confirm an empty run'),
    removeOne: () => assert.fail('must not remove'),
  });
  assert.deepEqual(result, { confirmed: false, removed: 0, total: 0, stopped: false });
});

test('a confirmed run removes every selected item', async () => {
  const removed = [];
  const result = await runRemovals(targets, {
    ...sync,
    confirm: () => true,
    removeOne: (target) => removed.push(target.id),
  });
  assert.deepEqual(removed, [1, 2, 3]);
  assert.deepEqual(result, { confirmed: true, removed: 3, total: 3, stopped: false });
});

test('a failure stops the run and reports the partial count', async () => {
  const result = await runRemovals(targets, {
    ...sync,
    confirm: () => true,
    removeOne: (target) => {
      if (target.id === 2) throw new Error('menu missing');
    },
  });
  assert.deepEqual(result, { confirmed: true, removed: 1, total: 3, stopped: true });
});

test('cancellation stops the run before the next removal', async () => {
  let removed = 0;
  let running = true;
  const result = await runRemovals(targets, {
    ...sync,
    confirm: () => true,
    removeOne: () => {
      removed += 1;
      if (removed === 1) running = false;
    },
    isCancelled: () => !running,
  });
  assert.deepEqual(result, { confirmed: true, removed: 1, total: 3, stopped: true });
});
