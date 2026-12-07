import { field } from '../../core/schema.js';

/** Literal keys, so the i18n checker sees every level label. */
export const LEVEL_LABELS = {
  off: 'logging.level.off',
  error: 'logging.level.error',
  warn: 'logging.level.warn',
  info: 'logging.level.info',
  debug: 'logging.level.debug',
};

export const loggingFields = {
  level: field.enum(['off', 'error', 'warn', 'info', 'debug'], 'warn'),
  console: field.bool(true),
  limit: field.int(1000, { min: 100, max: 5000 }),
};
