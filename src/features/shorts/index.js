import { Codes, logError } from '../../core/debug.js';
import { registerFeature } from '../../core/features.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { createShortsEngine } from './engine.js';
import { shortsFields } from './settings.js';

const { applyShortsSettings, shortsScan, shortsNavigate } = createShortsEngine((error, action) => {
  logError(Codes.SHORTS_APPLY, 'Shorts auto-scroll failed', { error });
  if (action === 'advance') showToast(t('shorts.error'), { type: 'error' });
  if (action === 'replay') showToast(t('shorts.replayError'), { type: 'error' });
});

registerFeature({
  id: 'shorts',
  order: 35,
  fields: shortsFields(),
  apply: applyShortsSettings,
  scan: shortsScan,
  navigate: shortsNavigate,
});
