import { normalizeHex } from '../../utils/color.js';

/**
 * Local subscription groups: named, coloured lists of channels stored in the
 * settings blob. Everything here is pure — the normalizer is the only way a
 * stored or imported blob becomes groups, so the UI and the feed filter can
 * trust the shape.
 */

export const GROUPS_VERSION = 1;
export const MAX_GROUPS = 100;
export const MAX_ASSIGNMENTS = 5000;
export const NAME_MAX = 40;
export const CHANNEL_NAME_MAX = 100;
export const GROUP_COLORS = [
  '#ff0033', '#ff8a00', '#ffd600', '#00c853',
  '#00b8d4', '#2962ff', '#aa00ff', '#ff4081',
];

/** A stable, human-readable id stem for a group that has none. */
export function slug(name) {
  const base = String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 40);
  return base || 'group';
}

const cleanName = (value, max) =>
  String(value ?? '').replace(/\s+/gu, ' ').trim().slice(0, max);

const cleanHandle = (value) => {
  const raw = String(value ?? '').trim().replace(/^@+/u, '');
  return raw ? `@${raw.slice(0, 99)}` : '';
};

/**
 * The identity a channel is compared by: id, then case-insensitive handle,
 * then case-insensitive name. Empty when the channel has no identity at all.
 */
export function channelKey(channel) {
  if (!channel || typeof channel !== 'object') return '';
  const id = String(channel.id ?? '').trim();
  if (id) return `id:${id}`;
  const handle = String(channel.handle ?? '').trim().replace(/^@+/u, '').toLowerCase();
  if (handle) return `handle:${handle}`;
  const name = cleanName(channel.name, CHANNEL_NAME_MAX).toLowerCase();
  return name ? `name:${name}` : '';
}

function cleanChannel(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const channel = {
    id: String(raw.id ?? '').trim().slice(0, 64),
    handle: cleanHandle(raw.handle),
    name: cleanName(raw.name, CHANNEL_NAME_MAX),
  };
  return channelKey(channel) ? channel : null;
}

/**
 * Whether two channel identities point at the same channel. A shared id beats
 * a shared handle; a name is used only when neither side has anything better.
 */
export function sameChannel(a, b) {
  if (!a || !b) return false;
  const idA = String(a.id ?? '').trim();
  const idB = String(b.id ?? '').trim();
  if (idA && idB) return idA === idB;
  const handleA = String(a.handle ?? '').trim().replace(/^@+/u, '').toLowerCase();
  const handleB = String(b.handle ?? '').trim().replace(/^@+/u, '').toLowerCase();
  if (handleA && handleB) return handleA === handleB;
  const nameA = cleanName(a.name, CHANNEL_NAME_MAX).toLowerCase();
  const nameB = cleanName(b.name, CHANNEL_NAME_MAX).toLowerCase();
  return Boolean(nameA && nameB && nameA === nameB);
}

/** The normalized group list from a settings value. */
export function groupItems(state) {
  return Array.isArray(state?.items) ? state.items : [];
}

export function groupChannelKeys(group) {
  const keys = new Set();
  for (const channel of Array.isArray(group?.channels) ? group.channels : []) {
    const key = channelKey(channel);
    if (key) keys.add(key);
  }
  return keys;
}

/** Every group that contains the channel, so one channel can belong to many. */
export function groupsForChannel(channel, items) {
  return (Array.isArray(items) ? items : []).filter((group) =>
    (group.channels ?? []).some((assigned) => sameChannel(channel, assigned)));
}

/**
 * Validate an imported/stored blob. Unknown shapes fall back to an empty list;
 * names are trimmed and capped, duplicate ids/channels are dropped, and the
 * group and assignment counts are bounded. Always returns a fresh object.
 */
export function normalizeGroups(raw) {
  const source = Array.isArray(raw) ? raw : raw?.items;
  const list = Array.isArray(source) ? source : [];
  const items = [];
  const usedIds = new Set();
  let assignments = 0;

  for (const value of list) {
    if (items.length >= MAX_GROUPS) break;
    if (!value || typeof value !== 'object') continue;
    const name = cleanName(value.name, NAME_MAX);
    if (!name) continue;

    const stem = String(value.id ?? '').trim().slice(0, 64) || slug(name);
    let id = stem;
    for (let n = 2; usedIds.has(id); n += 1) id = `${stem}-${n}`;
    usedIds.add(id);

    const channels = [];
    const keys = new Set();
    for (const candidate of Array.isArray(value.channels) ? value.channels : []) {
      if (assignments >= MAX_ASSIGNMENTS) break;
      const channel = cleanChannel(candidate);
      if (!channel) continue;
      const key = channelKey(channel);
      if (keys.has(key)) continue;
      keys.add(key);
      channels.push(channel);
      assignments += 1;
    }

    items.push({
      id,
      name,
      color: normalizeHex(value.color, GROUP_COLORS[items.length % GROUP_COLORS.length]),
      channels,
    });
  }

  return { version: GROUPS_VERSION, items };
}

/** Add or remove one channel from a group, returning a fresh group. */
export function toggleChannel(group, channel, assigned) {
  const channels = (group?.channels ?? []).filter((entry) => !sameChannel(entry, channel));
  if (assigned) {
    channels.push({
      id: String(channel?.id ?? '').trim().slice(0, 64),
      handle: cleanHandle(channel?.handle),
      name: cleanName(channel?.name, CHANNEL_NAME_MAX),
    });
  }
  return { ...group, channels };
}
