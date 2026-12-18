import type { WeatherType, UpgradeId } from '../core/types';

// Inline paths keep silhouettes and alignment identical across system fonts.
function icon(body: string, stroke = '#182634') {
  return `<svg class="forest-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
const cloud = '<path fill="#fffbe5" d="M6 13a4 4 0 0 1 0-8a6 6 0 0 1 11 1a3.6 3.6 0 0 1 1 7Z"/>';
const bolt = '<path d="M12 10l-4 7h4l-1 5l6-8h-4l2-4Z" fill="#ffcb45" stroke-width="1.5"/>';
const flake =
  '<path d="M12 2v20M9 4l3 3l3-3M9 20l3-3l3 3M3 7l18 10M3 17L21 7M3 11l4-2l-1-4M18 19l-1-4l4-2M18 5l-1 4l4 2M3 13l4 2l-1 4"/>';
export const weatherIcons: Record<WeatherType, string> = {
  sunny: icon(
    '<circle cx="12" cy="12" r="5.3" fill="#fff8c6"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',
  ),
  rain: icon(cloud + '<path d="M7 16l-2 4M13 16l-2 5M19 16l-2 4"/>'),
  wind: icon('<path d="M3 8h10a3 3 0 1 0-3-4M2 12h17a3 3 0 0 0-1-6M5 16h10a3 3 0 1 1-3 4"/>'),
  snow: icon(flake),
  thunder: icon(cloud + bolt),
  thunderstorm: icon(cloud + bolt + '<path d="M6 16l-2 4M20 16l-2 4"/>'),
  blizzard: icon(
    `<g transform="translate(6,-1) scale(.73)">${flake}</g><path d="M2 9h4M1 13h6M3 17h10a2.5 2.5 0 1 1-2 4"/>`,
  ),
};
const bark =
  '<path fill="#ca7739" d="M6 21Q1 18 2 10L17 4L21 16Z"/><path stroke="#ffcf73" d="M5 12l8-3M7 17l7-3"/>';
export const resourceIcons: Record<string, string> = {
  logs: icon(
    bark +
      '<ellipse cx="17" cy="10.5" rx="5.2" ry="6.6" fill="#ffe197"/><ellipse cx="17" cy="10.5" rx="2" ry="3" stroke="#aa5429"/>',
    '#452538',
  ),
  ringLogs: icon(
    '<circle cx="12" cy="12" r="10" fill="#ffbc4f"/><path d="M19 12a7 7 0 1 1-7-7a5 5 0 1 1-5 5a3 3 0 0 1 6 0" stroke="#8e4023"/>',
    '#452538',
  ),
  eggLogs: icon(
    '<path d="M12 1Q13 10 23 12Q13 14 12 23Q10 14 1 12Q10 10 12 1Z" fill="#ffe061"/><circle cx="12" cy="12" r="2.5" fill="white" stroke="none"/>',
    '#713333',
  ),
  crystals: icon(
    '<path d="M12 1l8 9l-8 13l-8-13Z" fill="#72edff"/><path d="M12 3v17L7 10Z" stroke="none" fill="white"/><path d="M14 6v11l4-7Z" fill="#3d83c8" stroke="none"/>',
  ),
};
export const upgradeIcons: Record<UpgradeId, string> = {
  roof: icon(
    '<path fill="#ffc567" d="M5 12h14v9H5Z"/><path fill="#ee744d" d="M1 12Q2 5 12 2Q22 5 23 12Z"/><path d="M10 21v-6h4v6"/><circle cx="9" cy="8" r="2" fill="#ffebae" stroke="none"/>',
  ),
  lamp: icon(
    '<path fill="#ed9c4c" d="M9 7V5a3 3 0 1 1 6 0v2M6 10h12v11H6Z"/><path d="M3 10l5-5h8l5 5ZM4 21h16" fill="#ffe99b"/><path d="M12 11l-3 5l3 3l3-3Z" stroke="none" fill="#ffffcc"/>',
  ),
  trap: icon(
    '<path fill="#fcaa5f" d="M4 18L1 6l7 7l4-11l4 11l7-7l-3 12Z"/><path d="M3 18h18v3H3Z" fill="#ffe184"/>',
  ),
  workbench: icon(
    '<path d="M4 21L15 7" stroke="#ffb439" stroke-width="4"/><path d="M8 6Q13 -2 22 8l-4 5Z" fill="#e4faf6"/><path d="M12 16h10v5H12Z" fill="#e07c39"/>',
  ),
  totem: icon(
    '<path d="M8 13h8l2 9H6Z" fill="#ffa74e"/><path d="M12 1l10 8l-10 8L2 9Z" fill="#ffe991"/><circle cx="12" cy="9" r="3.3" fill="#5ddfea"/>',
  ),
};
