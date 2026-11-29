// Bengkel Rakit Kali Code — feats (achievements).
// Each feat names a small, checkable moment: a first bridge, a perfect
// collapse, a long flight, a saved egg. The game unlocks them live and
// shows a toast; they persist in the browser's local storage.
import { LEVELS } from './levels.js';

export const FEATS = [
  { id: 'jembatan-pertama', name: 'Jembatan Pertama', desc: 'Selesaikan level Jembatan Code', test: (g) => g.wonLevels.has('jembatan-code') },
  { id: 'runtuh-sempurna', name: 'Runtuh Sempurna', desc: 'Robohkan menara dengan ≤ 2 TNT', test: (g) => g.wonLevels.has('runtuh-sempurna') },
  { id: 'terbang-100m', name: 'Terbang 100 m', desc: 'Rakit melayang melewati 1120 px', test: (g) => g.world.stats.maxDistance > 1120 },
  { id: 'tanpa-tnt', name: 'Tanpa TNT', desc: 'Menangkan satu level tanpa meledakkan apa pun', test: (g) => g.wonLevels.size > 0 && g.world.stats.exploded === 0 },
  { id: 'telur-selamat', name: 'Telur Selamat', desc: 'Selesaikan Lindungi Telur', test: (g) => g.wonLevels.has('lindungi-telur') },
  { id: 'menara-400', name: 'Menara 400', desc: 'Bangun setinggi 400 px', test: (g) => g.world.stats.maxHeight >= 400 },
  { id: 'kincir-berputar', name: 'Kincir Berputar', desc: 'Selesaikan Kincir Kali', test: (g) => g.wonLevels.has('kincir-kali') },
  { id: 'peluncur-jitu', name: 'Peluncur Jitu', desc: 'Masukkan bola ke keranjang', test: (g) => g.wonLevels.has('peluncur-raka') },
  { id: 'benteng-kokoh', name: 'Benteng Kokoh', desc: 'Lindungi warung jamu 12 detik', test: (g) => g.wonLevels.has('benteng-sari') },
  { id: 'pelaut-kali', name: 'Pelaut Kali', desc: 'Selesaikan Perahu Layar', test: (g) => g.wonLevels.has('perahu-layar') },
  { id: 'arsitek-bambu', name: 'Arsitek Bambu', desc: 'Selesaikan Istana Bambu', test: (g) => g.wonLevels.has('istana-bambu') },
  { id: 'hemat-kayu', name: 'Hemat Kayu', desc: 'Menang dengan sisa budget ≥ 5', test: (g) => g.world.mode === 'won' && (g.world.level.budget - g.world.budgetUsed) >= 5 },
  { id: 'tukang-cepat', name: 'Tukang Cepat', desc: 'Menang dalam 30 detik', test: (g) => g.world.mode === 'won' && g.world.time < 30 },
  { id: 'chaos-master', name: 'Chaos Master', desc: '100 sambungan kayu patah dalam satu sesi', test: (g) => g.totalBroken >= 100 },
  { id: 'tukang-sejati', name: 'Tukang Sejati', desc: 'Selesaikan 6 level', test: (g) => g.wonLevels.size >= 6 },
  { id: 'master-kali-code', name: 'Master Kali Code', desc: 'Selesaikan semua 12 level', test: (g) => g.wonLevels.size >= LEVELS.length },
  { id: 'penghancur', name: 'Penghancur', desc: 'Ledakkan 5 TNT dalam satu sesi', test: (g) => g.totalExploded >= 5 },
  { id: 'penjaga-telur', name: 'Penjaga Telur', desc: 'Telur selamat 3 kali', test: (g) => (g.eggSaves || 0) >= 3 },
];

const STORE_KEY = 'bengkel-rakit-kali-code-feats-v1';

export function loadUnlocked() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function saveUnlocked(set) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...set]));
  } catch {
    // Storage unavailable (private mode, hosted sandbox) — feats stay in memory.
  }
}

// Check every feat against the live game state; return the newly unlocked ones.
export function checkFeats(game) {
  const fresh = [];
  for (const feat of FEATS) {
    if (game.unlockedFeats.has(feat.id)) continue;
    let ok = false;
    try { ok = feat.test(game); } catch { ok = false; }
    if (ok) {
      game.unlockedFeats.add(feat.id);
      fresh.push(feat);
    }
  }
  if (fresh.length > 0) saveUnlocked(game.unlockedFeats);
  return fresh;
}
