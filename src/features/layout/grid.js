export const MIN_COLUMNS = 1;
export const MAX_COLUMNS = 8;
export const PAGE_SELECTORS = {
  home: 'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
  subscriptions: 'ytd-browse[page-subtype="subscriptions"] ytd-rich-grid-renderer',
  channel: 'ytd-browse[page-subtype="channels"] ytd-rich-grid-renderer',
};

export function columnsFor(containerWidth, targetWidth, gap = 8) {
  const width = Number(containerWidth);
  if (!Number.isFinite(width) || width <= 0) return MIN_COLUMNS;
  const columns = Math.floor((width + gap) / (targetWidth + gap));
  return Math.min(MAX_COLUMNS, Math.max(MIN_COLUMNS, columns));
}

export function resolveColumns(setting, containerWidth, targetWidth, gap = 8) {
  if (setting !== 'auto') {
    const fixed = Number(setting);
    return Number.isFinite(fixed) ? fixed : columnsFor(containerWidth, targetWidth, gap);
  }
  return columnsFor(containerWidth, targetWidth, gap);
}

export function computeColumns(cfg, widths) {
  const { targetWidth, itemGap } = cfg.grid;
  return {
    home: resolveColumns(cfg.grid.home, widths.home, targetWidth, itemGap),
    subscriptions: resolveColumns(cfg.grid.subscriptions, widths.subscriptions, targetWidth, itemGap),
    channel: resolveColumns(cfg.grid.channel, widths.channel, targetWidth, itemGap),
  };
}

/**
 * The grid caps `#contents` at its content max width; pinning that cap to the
 * requested card width is what makes `auto` exact. YouTube then sizes every
 * card as `100% / columns - gap`, which equals `targetWidth` whenever the
 * viewport is wide enough to reach the cap.
 */
export function contentMaxFor(columns, targetWidth, gap = 8) {
  return columns * (targetWidth + gap) - gap;
}

export function buildLayoutCss(cfg, columns) {
  const { grid } = cfg;
  const base = `ytd-rich-grid-renderer{--ytd-rich-grid-item-margin: ${grid.itemGap}px !important;--ytd-rich-grid-gutter-margin: ${grid.gutter}px !important;}`;
  const pages = Object.entries(PAGE_SELECTORS)
    .map(([page, selector]) => {
      const rule = [
        `--ytd-rich-grid-items-per-row: ${columns[page]} !important;`,
      ];
      // Fixed counts fill the row up to YouTube's own card maximum; only an
      // automatic page promises an exact width.
      if (grid[page] === 'auto') {
        const max = contentMaxFor(columns[page], grid.targetWidth, grid.itemGap);
        rule.push(`--ytd-rich-grid-content-max-width: ${max}px !important;`);
      }
      return `${selector}{${rule.join('')}}`;
    })
    .join('\n');
  return [base, pages].join('\n');
}
