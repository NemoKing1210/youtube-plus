import { field } from '../../core/schema.js';
import { RULES } from './rules.js';

export const DEFAULT_CUSTOM_WEIGHT = 10;
export const CUSTOM_FIELDS = ['author', 'text', 'both'];
export const CUSTOM_MATCHES = ['contains', 'word', 'exact', 'regex'];

/** Settings schema derived from the built-in rules. */
export function commentFilterFields(rules = RULES) {
  return {
    enabled: field.bool(false),
    native: field.bool(true),
    panel: field.bool(true),
    action: field.enum(['hide', 'blur', 'mark'], 'hide'),
    threshold: field.int(4, { min: 1, max: 20 }),
    badge: field.bool(false),
    exemptPrivileged: field.bool(true),
    builtin: field.record(Object.fromEntries(
      rules.map((rule) => [rule.key, field.bool(rule.on === true)]),
    )),
    custom: field.list(field.record({
      on: field.bool(true),
      label: field.string('', { maxLength: 60 }),
      field: field.enum(CUSTOM_FIELDS, 'author'),
      match: field.enum(CUSTOM_MATCHES, 'contains'),
      pattern: field.string('', { maxLength: 200 }),
      weight: field.int(DEFAULT_CUSTOM_WEIGHT, { min: 1, max: 100 }),
    }), { maxItems: 50 }),
    allowAuthors: field.list(field.string('', { maxLength: 100 }), { maxItems: 200 }),
  };
}
