import { dedupeChannels, MAX_CHANNELS } from './collect.js';

/**
 * The "load all" pass: click YouTube's continuation until it is gone, the list
 * stops growing, the user cancels or the cap is reached. It clicks at most one
 * continuation per round and yields to the page in between, so the tab stays
 * responsive.
 */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function loadAllChannels({
  collect,
  findMore,
  clickMore,
  cap = MAX_CHANNELS,
  stallRounds = 3,
  sleep = wait,
  isCancelled = () => false,
  onProgress = () => {},
}) {
  let channels = dedupeChannels(collect());
  onProgress(channels.length);
  if (!channels.length) {
    return { channels, capped: false, stopped: false, rounds: 0 };
  }

  let rounds = 0;
  let stalled = 0;
  let stopped = false;
  let capped = channels.length >= cap;

  while (!capped) {
    if (isCancelled()) {
      stopped = true;
      break;
    }
    const more = findMore();
    if (!more) break;

    const before = channels.length;
    clickMore(more);
    await sleep(300);
    channels = dedupeChannels([...channels, ...collect()]);
    rounds += 1;
    onProgress(channels.length);

    if (channels.length >= cap) {
      capped = true;
      break;
    }
    if (channels.length === before) {
      stalled += 1;
      if (stalled >= stallRounds) break;
    } else {
      stalled = 0;
    }
  }

  return { channels: channels.slice(0, cap), capped, stopped, rounds };
}
