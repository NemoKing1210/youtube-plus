export const SPAM_TLDS = [
  'PW', 'TOP', 'XYZ', 'ONLINE', 'SITE', 'CLUB', 'WIN', 'CC', 'ICU', 'VIP', 'CFD', 'SBS',
  'SPACE', 'FUN', 'LIVE', 'MOM', 'CASA', 'MONSTER', 'CYOU', 'BUZZ', 'WORK', 'RUN', 'STREAM', 'CAM',
];

const KNOWN_HANDLES = ['saws.pw', 'tles.top', 'fk59.top'];

const TLD_ALT = SPAM_TLDS.join('|');

const RE = {
  domainLikePrefix: new RegExp(`^@?[A-Z0-9]{2,}\\.(${TLD_ALT})(?:[_-]|$|[^A-Za-z0-9])`, 'i'),
  separatorAfterTld: new RegExp(`\\.(${TLD_ALT})[_-]{1,3}`, 'i'),
  translitSpam: /(tyt[_-]?ha|[_-]caut[_-]|^caut|na[_-]?caut|na[_-]?sait|saite|sayte|perehod|smotri|4ki[_-]?na|shtuki|haxodui|hodui[_-]?caut)/i,
  digitsBeforeTld: new RegExp(`^@?[A-Z0-9]*\\d[A-Z0-9]*\\.(${TLD_ALT})`, 'i'),
  tldThenTranslit: new RegExp(`\\.(${TLD_ALT})_[A-Za-z0-9_]*caut`, 'i'),
  trailingNumber: /[_-]\d{2,3}$/,
  leetspeakWord: /[a-z]\d[a-z]/i,
  capsPrefixDot: /^@?[A-Z]{3,}\.[A-Z]{2,5}/,
  offsiteInviteLink: /(?:t\.me|wa\.me|discord\.gg|vk\.me)\//i,
  spamTldLink: new RegExp(`(?:https?:\\/\\/)?(?:[a-z0-9-]+\\.)+(?:${TLD_ALT})\\b`, 'i'),
};

export const RULES = [
  {
    key: 'domainLikePrefix',
    field: 'author',
    weight: 3,
    on: true,
    hint: true,
    test: (input) => RE.domainLikePrefix.test(input.normalized),
  },
  {
    key: 'separatorAfterTld',
    field: 'author',
    weight: 2,
    on: true,
    hint: true,
    test: (input) => RE.separatorAfterTld.test(input.normalized),
  },
  {
    key: 'translitSpam',
    field: 'author',
    weight: 3,
    on: true,
    hint: true,
    test: (input) => RE.translitSpam.test(input.normalized),
  },
  {
    key: 'digitsBeforeTld',
    field: 'author',
    weight: 2,
    on: true,
    hint: true,
    test: (input) => RE.digitsBeforeTld.test(input.normalized),
  },
  {
    key: 'tldThenTranslit',
    field: 'author',
    weight: 3,
    on: true,
    hint: true,
    test: (input) => RE.tldThenTranslit.test(input.normalized),
  },
  {
    key: 'trailingNumber',
    field: 'author',
    weight: 1,
    on: true,
    hint: true,
    test: (input) => RE.trailingNumber.test(input.normalized),
  },
  {
    key: 'manyUnderscores',
    field: 'author',
    weight: 1,
    on: true,
    hint: true,
    test: (input) => (input.normalized.match(/_/gu) || []).length >= 3,
  },
  {
    key: 'leetspeakWord',
    field: 'author',
    weight: 1,
    on: true,
    hint: true,
    test: (input) => RE.leetspeakWord.test(input.normalized),
  },
  {
    key: 'capsPrefixDot',
    field: 'author',
    weight: 1,
    on: true,
    hint: true,
    test: (input) => RE.capsPrefixDot.test(input.raw),
  },
  {
    key: 'knownHandles',
    field: 'author',
    weight: 100,
    on: true,
    hint: true,
    test: (input) => KNOWN_HANDLES.some((handle) => input.normalized.includes(handle)),
  },
  {
    key: 'offsiteInviteLink',
    field: 'text',
    weight: 4,
    on: false,
    hint: true,
    test: (input) => RE.offsiteInviteLink.test(input.normalized),
  },
  {
    key: 'spamTldLink',
    field: 'text',
    weight: 3,
    on: false,
    hint: true,
    test: (input) => RE.spamTldLink.test(input.normalized),
  },
];

export function ruleLabelKey(rule) {
  return `commentFilter.rule.${rule.key}`;
}

export function ruleHintKey(rule) {
  return `${ruleLabelKey(rule)}Hint`;
}
