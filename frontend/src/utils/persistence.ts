// P3: localStorage persistence
const STORAGE_KEY = 'vybe_data'

// A player's running tally across the night's tournaments
export interface ChampionStat {
  name: string
  wins: number          // tournaments won (crowns)
  tournaments: number   // tournaments entered
  bestScore: number     // best single-round score
}

export interface PersistedData {
  totalVibePoints: number
  songsPerformed: number
  bestScore: number
  avatarUrl: string | null
  roomTheme: string
  songHistory: { title: string; channel: string; score: number; date: string }[]
  achievements: string[]
  champions: ChampionStat[] // night-long compete standings
}

const defaults: PersistedData = {
  totalVibePoints: 0,
  songsPerformed: 0,
  bestScore: 0,
  avatarUrl: null,
  roomTheme: 'neon-club',
  songHistory: [],
  achievements: [],
  champions: [],
}

export function loadSaved(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    return { ...defaults, ...JSON.parse(raw) }
  } catch { return defaults }
}

export function saveData(data: Partial<PersistedData>) {
  try {
    const current = loadSaved()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...data }))
  } catch {}
}

export function addSongToHistory(title: string, channel: string, score: number) {
  const current = loadSaved()
  current.songHistory = [
    { title, channel, score, date: new Date().toISOString() },
    ...current.songHistory,
  ].slice(0, 50)
  current.songsPerformed++
  current.totalVibePoints += score
  if (score > current.bestScore) current.bestScore = score
  saveData(current)
}

// Record a completed tournament into the night-long champions standings.
// `standings` = every entrant's { name, score } for the round; `winnerName` gets the crown.
export function recordTournament(
  standings: { name: string; score: number }[],
  winnerName: string,
): ChampionStat[] {
  const current = loadSaved()
  const map = new Map<string, ChampionStat>()
  for (const c of current.champions) map.set(c.name, { ...c })

  for (const s of standings) {
    const prev = map.get(s.name) || { name: s.name, wins: 0, tournaments: 0, bestScore: 0 }
    prev.tournaments += 1
    if (s.score > prev.bestScore) prev.bestScore = s.score
    if (s.name === winnerName) prev.wins += 1
    map.set(s.name, prev)
  }

  const champions = Array.from(map.values()).sort(
    (a, b) => b.wins - a.wins || b.bestScore - a.bestScore,
  )
  saveData({ champions })
  return champions
}

export function loadChampions(): ChampionStat[] {
  return loadSaved().champions
}
