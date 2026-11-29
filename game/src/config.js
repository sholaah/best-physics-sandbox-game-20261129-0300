// Bengkel Rakit Kali Code — shared constants for the whole game.
// One place for the field size, the river, the palette and the part catalogue,
// so every other module reads the same numbers and the screenshots stay stable.
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const GRAVITY = 1500;
export const GROUND_Y = 640;
export const RIVER = { x0: 470, x1: 810, surface: 640, bottom: 796 };
export const GRID = 20;
export const TOOLBAR_Y = 716;

// Warm timber / bamboo / river palette — Yogyakarta riverside workshop.
export const COLORS = {
  skyTop: '#ffe9b8',
  skyBottom: '#bfe3f2',
  sun: '#ffb703',
  riverTop: '#3d9db5',
  riverDeep: '#1d6f8e',
  bank: '#8a6b45',
  bankTop: '#6f9e4f',
  wood: '#a4713b',
  woodDark: '#7c5227',
  woodLight: '#c99a5b',
  bamboo: '#7fae4c',
  bambooDark: '#557a2e',
  rope: '#d9c08a',
  iron: '#5b6470',
  ironDark: '#3a4048',
  tnt: '#c0392b',
  balloon: '#e74c3c',
  sail: '#f5efe0',
  hud: '#2b2118',
  panel: '#fff6e0',
  accent: '#c0392b',
};

// The twelve buildable parts. cost is paid from the level budget.
export const PART_DEFS = [
  { type: 'plank', name: 'Balok Kayu', cost: 1, key: '1', blurb: 'Balok 90px, kokoh' },
  { type: 'beam', name: 'Papan Panjang', cost: 2, key: '2', blurb: 'Papan 150px' },
  { type: 'wheel', name: 'Roda', cost: 2, key: '3', blurb: 'Menggelinding' },
  { type: 'balloon', name: 'Balon', cost: 3, key: '4', blurb: 'Angkat ke atas' },
  { type: 'rocket', name: 'Roket', cost: 4, key: '5', blurb: 'Dorong 3 detik' },
  { type: 'tnt', name: 'TNT', cost: 3, key: '6', blurb: 'Meledak!' },
  { type: 'rope', name: 'Tali', cost: 1, key: '7', blurb: 'Tali lentur' },
  { type: 'anchor', name: 'Jangkar', cost: 1, key: '8', blurb: 'Titik tetap' },
  { type: 'spring', name: 'Pegas', cost: 2, key: '9', blurb: 'Melenting' },
  { type: 'piston', name: 'Piston', cost: 3, key: '0', blurb: 'Memanjang' },
  { type: 'sail', name: 'Layar', cost: 2, key: '-', blurb: 'Tangkap angin' },
  { type: 'weight', name: 'Pemberat', cost: 1, key: '=', blurb: 'Berat 8x' },
];

export function partDef(type) {
  return PART_DEFS.find((d) => d.type === type) || PART_DEFS[0];
}
