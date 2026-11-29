import { t } from '../../i18n/index.js';

const QUALITY_LABELS = { 4320: '4320p (8K)', 2160: '2160p (4K)' };

/** Human label for a quality preference, shared by the select and the demo. */
export function qualityLabel(value) {
  return value === 'auto' ? t('player.qualityAuto') : (QUALITY_LABELS[value] ?? `${value}p`);
}
