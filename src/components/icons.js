// ============================================================
// Icon System — Lucide SVG icons (inline, zero dependencies)
// ============================================================

const ICONS = {
  leaf: 'M11 20A7 7 0 0 1 4 13c0-3.5 2-6.5 6-8.5 4 2 6 5 6 8.5a7 7 0 0 1-5 6.7M12 4v9',
  bug: 'M8 2l1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3 3 0 0 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6ZM6 13H2M22 13h-4M6 17H2M22 17h-4',
  'cloud-sun': 'M12 2v2M4.93 4.93l1.41 1.41M20 12h2M17.66 17.66l1.41 1.41M2 12h2M6.34 6.34 4.93 4.93M17.66 6.34l1.41-1.41M14 12a2 2 0 0 0-4 0M13 7.07A7 7 0 0 1 17 13H7a5 5 0 0 1 6-5.93Z',
  store: 'M2 7l1.5-3h17L22 7M22 7v3a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2 2 2 0 0 1-2 2h0a2 2 0 0 1-2-2 2 2 0 0 1-2 2h0a2 2 0 0 1-2-2 2 2 0 0 1-2 2h0a2 2 0 0 1-2-2 2 2 0 0 1-2 2h0a2 2 0 0 1-2-2V7M4 12v8h16v-8',
  beaker: 'M4.5 3h15M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3M6 14h12',
  'shield-check': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z M9 12l2 2 4-4',
  'arrow-right': 'M5 12h14M12 5l7 7-7 7',
  'arrow-left': 'M19 12H5M12 19l-7-7 7-7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 18l6-6-6-6',
  sprout: 'M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8ZM14.1 6a7 7 0 0 0-1.5 3.5 7 7 0 0 0 5-1c1.5-1 2.2-2.5 2.5-4.5-2.5 0-4.5.5-6 2Z',
  wheat: 'M2 22l10-10M16 8l-2 2M22 2l-6 6M9 7.5l-1 1M13 3.5l-1 1M17 11.5l-1 1M21 7.5l-1 1',
  'bar-chart': 'M12 20V10M18 20V4M6 20v-4',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  'trending-up': 'M22 7l-8.5 8.5-5-5L2 17',
  zap: 'M13 2L3 14h9l-1 8 10-12h-9l1-8Z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z',
  landmark: 'M3 22h18M6 18v-4M10 18v-4M14 18v-4M18 18v-4M12 2l8 6H4l8-6Z',
  'scan-line': 'M2 7V2h5M17 2h5v5M2 17v5h5M17 22h5v-5M7 12h10',
  camera: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3ZM12 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 6v6l4 2',
  'check-circle': 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  search: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM21 21l-4.35-4.35',
  menu: 'M4 6h16M4 12h16M4 18h16',
  x: 'M18 6 6 18M6 6l12 12',
};

/**
 * Render an inline SVG icon.
 * @param {string} name — icon name from ICONS map
 * @param {number} [size=20] — width/height in px
 * @param {string} [cls=''] — optional CSS class
 * @returns {string} SVG markup string
 */
export function icon(name, size = 20, cls = '') {
  const d = ICONS[name];
  if (!d) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''}><path d="${d}" /></svg>`;
}
