// Progression: XP, levels, achievements and lifetime stats, kept in localStorage.
// The progress screen and the cover HUD both read from here, so the numbers a
// screenshot shows are the numbers the game actually tracks.

const STORAGE_KEY = 'lexchain-progress-v3';

export const ACHIEVEMENTS = [
  { id: 'first-blood', name: 'First Blood', desc: 'Win your first duel', icon: '⚔' },
  { id: 'chain-5', name: 'Chain x5', desc: 'Reach a x5 chain multiplier', icon: '⛓' },
  { id: 'chain-10', name: 'Chain x10', desc: 'Max the chain meter at x10', icon: '🔥' },
  { id: 'wordsmith', name: 'Wordsmith', desc: 'Play a word of 9+ letters', icon: '✒' },
  { id: 'gold-rush', name: 'Gold Rush', desc: 'Land 5 gold-tile words', icon: '★' },
  { id: 'wild-card', name: 'Wild Card', desc: 'Win a turn with a WILD tile', icon: '✦' },
  { id: 'duelist', name: 'Duelist', desc: 'Win 5 duels against VEX', icon: '♞' },
  { id: 'blitz-1000', name: 'Blitz 1000', desc: 'Score 1,000+ in one Blitz', icon: '⚡' },
  { id: 'daily-3', name: 'Daily Habit', desc: 'Finish 3 daily chains', icon: '☀' },
  { id: 'daily-7', name: 'Week of Words', desc: 'Finish 7 daily chains', icon: '✿' },
  { id: 'collector-100', name: 'Collector 100', desc: 'Play 100 different words', icon: '❖' },
  { id: 'collector-500', name: 'Collector 500', desc: 'Play 500 different words', icon: '♛' },
];

function freshProgress() {
  return {
    xp: 0,
    wins: 0,
    losses: 0,
    bestChain: 0,
    goldWords: 0,
    wildWins: 0,
    bestBlitz: 0,
    dailyDone: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    playedWords: [],
    unlocked: [],
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshProgress();
    return { ...freshProgress(), ...JSON.parse(raw) };
  } catch {
    return freshProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable (private mode); the game still plays.
  }
}

export function levelForXp(xp) {
  return Math.floor(Math.sqrt(xp / 120)) + 1;
}

export function xpIntoLevel(xp) {
  const level = levelForXp(xp);
  const floor = 120 * (level - 1) * (level - 1);
  const ceil = 120 * level * level;
  return { level, into: xp - floor, span: ceil - floor, pct: Math.round(((xp - floor) / (ceil - floor)) * 100) };
}

// Apply one finished game to the profile; returns newly unlocked achievements.
export function recordGame(progress, result) {
  const before = new Set(progress.unlocked);
  progress.xp += result.xp;
  if (result.mode === 'duel') {
    if (result.won) progress.wins += 1;
    else progress.losses += 1;
  }
  progress.bestChain = Math.max(progress.bestChain, result.bestChain);
  progress.goldWords += result.goldWords;
  if (result.wildWin) progress.wildWins += 1;
  if (result.mode === 'blitz') progress.bestBlitz = Math.max(progress.bestBlitz, result.score);
  if (result.mode === 'daily' && result.won) {
    progress.dailyDone += 1;
    progress.dailyStreak = result.dailyStreak;
    progress.lastDailyDate = result.dateKey;
  }
  const played = new Set(progress.playedWords);
  for (const w of result.words) played.add(w);
  progress.playedWords = [...played];

  const checks = {
    'first-blood': progress.wins >= 1,
    'chain-5': progress.bestChain >= 5,
    'chain-10': progress.bestChain >= 10,
    wordsmith: result.words.some((w) => w.length >= 9),
    'gold-rush': progress.goldWords >= 5,
    'wild-card': progress.wildWins >= 1,
    duelist: progress.wins >= 5,
    'blitz-1000': progress.bestBlitz >= 1000,
    'daily-3': progress.dailyDone >= 3,
    'daily-7': progress.dailyDone >= 7,
    'collector-100': progress.playedWords.length >= 100,
    'collector-500': progress.playedWords.length >= 500,
  };
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (checks[a.id] && !before.has(a.id)) {
      progress.unlocked.push(a.id);
      newly.push(a);
    }
  }
  saveProgress(progress);
  return newly;
}
