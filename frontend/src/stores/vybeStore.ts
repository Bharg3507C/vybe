import { create } from 'zustand'
import { loadSaved, saveData, addSongToHistory, recordTournament, loadChampions, ChampionStat } from '../utils/persistence'
import { apiUrl } from '../config'
import { playDing, playApplause, playSwoosh, playButtonTap, playReactionPop, playCountdownTick, playCountdownGo, playCelebration, playMicOn, playMicOff, playEnterRoom, playThrow, playStarTap, playBeatDrop } from '../utils/sounds'

export interface Track {
  videoId: string
  title: string
  channel: string
  thumbnail: string
  source?: 'artist' | 'vibe'
}

export interface Participant {
  id: string
  name: string
  color: string
  height: number // Fix #1: varied sizes
  headSize: number
  role: 'singer' | 'audience'
  score: number
  songsPerformed: number
}

export interface Reaction {
  id: string
  emoji: string
  x: number
  timestamp: number
}

export interface QueueEntry {
  id: string
  participantId: string
  participantName: string
  track: Track
  mode: 'solo' | 'duet'
  duetPartnerId?: string
  duetPartnerName?: string
}

interface VybeState {
  avatarUrl: string | null
  showAvatarCreator: boolean
  currentTrack: Track | null
  pendingTrack: Track | null // song chosen, in announcement/countdown before it plays
  queue: Track[]
  queueIndex: number
  isPlaying: boolean
  participants: Participant[]
  myName: string // this user's display name (used in the room + as "You")
  myId: string   // authoritative socket id from the server ('me' when solo/offline)
  isMultiplayer: boolean // true once connected to a real room with 2+ people
  currentSinger: Participant | null
  duetPartner: Participant | null // Fix #7
  karaokeQueue: QueueEntry[] // Fix #5: pre-queue songs
  currentPerformance: QueueEntry | null
  lyrics: string[]
  syncedLyrics: { time: number; text: string }[] | null // time-synced (LRC) lines
  lyricsSynced: boolean // true when we have real time-synced lyrics
  lyricsUnavailable: boolean // true when we tried and found nothing (instrumental)
  lyricOffset: number // seconds to shift synced lyrics (+ = lyrics later, for video intros)
  autoOffsetDone: boolean // whether auto-align has locked in for this song
  syncToast: string | null // dedicated slot for sync messages (won't collide w/ feedback)
  offsetLocked: boolean // user manually set offset — stop auto re-sync
  currentLyricIndex: number
  lyricsLoading: boolean
  // Duet: per-line singer assignment ('A' = lead / current singer, 'B' = duet partner, 'both')
  lineAssignments: ('A' | 'B' | 'both')[] | null
  currentScore: number
  pitchAccuracy: number
  showVoting: boolean
  votes: number[]
  performancePhase: 'idle' | 'performing' | 'voting' | 'bowing' | 'returning' | 'celebrating'
  // Turn order
  turnOrder: string[]
  currentTurnIndex: number
  showTurnSetup: boolean
  // Pre-selected songs per participant
  turnSongs: Record<string, Track | null>
  setupPhase: 'order' | 'songs' | 'ready'
  // Chat
  chatMessages: { id: string; name: string; text: string; time: number }[]
  showChat: boolean
  // Audience dance moves
  audienceDance: string
  // Video player visibility
  videoMode: 'pip' | 'big' | 'hidden'
  // Backing-track volume 0..100 (user-controlled). Auto-ducks further when mic is on.
  musicVolume: number
  restartToken: number // bump to signal the player to restart the current song
  playbackTime: number // latest YouTube playback time in seconds (for auto lyric-align)
  // Countdown before song
  countdown: number | null // 3, 2, 1, null
  // Screen shake
  screenShake: boolean
  // Highlight reel
  sessionBestScore: number
  sessionBestSong: string
  // Showstopper states
  showEncore: boolean
  spotlightColor: string
  showAnnouncement: boolean
  announcementText: string
  showEndStats: boolean
  stageDive: boolean
  goldenMic: boolean // unlocked after 95%+
  standingOvation: boolean
  slowMoReplay: boolean
  beatDropZoom: boolean
  micActive: boolean
  micLevel: number
  // Live Vocals: hear your own processed voice
  vocalFx: 'dry' | 'reverb' | 'echo' | 'arena'
  monitorOn: boolean // whether the singer hears their monitored voice
  singingFeedback: string | null // "Great!" "Fire!" "Nice!" etc.
  micActiveTime: number // seconds mic was active during this performance
  // ===== Honest scoring accumulators (reset each performance) =====
  perfFrames: number // total monitored frames while performing
  singFrames: number // frames with genuine sustained singing
  steadyFrames: number // frames where volume was steady (not choppy) = sustained notes
  currentStreak: number // consecutive singing frames
  bestStreak: number // longest sustained singing run (frames)
  onBeatHits: number // times singing coincided with a REAL vocal lyric line
  lyricOpportunities: number // vocal lyric lines that passed while performing
  pitchFrames: number // frames with a clear detected pitch
  stablePitchFrames: number // frames where pitch stayed steady (in-tune held notes)
  // Per-singer duet accumulators (scored on each singer's assigned lines)
  duetFramesA: number; duetSingA: number; duetPitchA: number
  duetFramesB: number; duetSingB: number; duetPitchB: number
  liveScore: number // 0-100 running score shown live during performance
  // Live sub-score breakdown (0-scaled to their max weights)
  scoreCoverage: number // out of 40
  scorePitch: number    // out of 40 (clear + stable pitch)
  scoreRhythm: number   // out of 20
  paused: boolean // performance paused (freezes scoring clock + lyrics)
  reactions: Reaction[]
  isRecording: boolean
  cameraMode: 'orbit' | 'singer-zoom' | 'audience' | 'cinematic'
  cameraEnergy: number
  searchResults: Track[]
  isSearching: boolean
  showSearch: boolean
  showLeaderboard: boolean
  // Fix #9: Karaoke version toggle
  karaokeMode: boolean
  // Fix #4: Crowd energy
  crowdEnergy: number // 0-100
  // Landing page
  showLanding: boolean
  // Auto-demo mode
  demoMode: boolean
  demoTimer: number | null
  // Beat engine — 0..1 pulse that spikes on detected beats and decays
  beatPulse: number
  // Hue shift 0..360 for dynamic sky/backdrop
  hueShift: number
  // Signature BEAT DROP moment: 'none' | 'charging' | 'drop'
  beatDrop: 'none' | 'charging' | 'drop'
  // Laser Show: player-controlled light show mode driving the 3D rig
  laserMode: 'off' | 'sweep' | 'strobe' | 'rave' | 'chase'
  laserShowActive: boolean
  // Crowd chant text shown during high energy
  crowdChant: string | null
  // ===== COMPETE MODE (head-to-head tournament) =====
  competeActive: boolean
  competeRound: number       // current round (1-based)
  competeTotalRounds: number // total rounds = number of competitors
  competeScores: { id: string; name: string; color: string; score: number; sang: boolean }[]
  competeOrder: string[]     // participant ids in play order
  showCompeteSetup: boolean
  showCompeteResults: boolean // winner ceremony
  champions: ChampionStat[]  // night-long persistent standings (crowns)
  // Shareable performance card
  showPerformanceCard: boolean
  lastPerformance: {
    song: string; artist: string; score: number; singer: string; color: string; vibePoints: number
    coverage: number; pitch: number; rhythm: number; hadLyrics: boolean
    // Per-singer duet result (null for solo)
    duet: { aName: string; aColor: string; aScore: number; bName: string; bColor: string; bScore: number; winner: 'A' | 'B' | 'tie' } | null
  } | null
  // Actions
  enterRoom: () => void
  startDemo: () => void
  stopDemo: () => void
  setAvatarUrl: (url: string) => void
  toggleAvatarCreator: () => void
  search: (query: string) => Promise<void>
  playTrack: (track: Track) => void
  skipIntro: () => void
  _beginPerformance: (track: Track, artist: string, title: string) => void
  skipToTrack: (track: Track) => void
  nextTrack: () => void
  prevTrack: () => void
  togglePlay: () => void
  toggleSearch: () => void
  addToKaraokeQueue: (track: Track, participantId: string, mode?: 'solo' | 'duet', duetPartnerId?: string) => void
  startNextFromQueue: () => void
  endPerformance: () => void
  submitVote: (stars: number) => void
  fetchLyrics: (artist: string, title: string) => Promise<void>
  syncLyricsToTime: (seconds: number) => void
  setLyricOffset: (delta: number) => void
  togglePause: () => void
  toggleMic: () => void
  setMicLevel: (level: number) => void
  sendReaction: (emoji: string) => void
  updateScore: (accuracy: number) => void
  toggleRecording: () => void
  setCameraMode: (mode: VybeState['cameraMode']) => void
  toggleLeaderboard: () => void
  toggleKaraokeMode: () => void // Fix #9
  generateSmartQueue: (artist: string, currentTitle: string) => Promise<void>
  triggerBeatDrop: () => void
  closePerformanceCard: () => void
  handleUnplayableTrack: () => void
  setMyName: (name: string) => void
  setMyId: (id: string) => void
  addLocalPlayer: (name: string) => void
  removeLocalPlayer: (id: string) => void
  applyRoomState: (state: { participants: { id: string; name: string; color: string }[]; currentSingerId: string | null; compete: any }) => void
  setVocalFx: (mode: 'dry' | 'reverb' | 'echo' | 'arena') => void
  toggleMonitor: () => void
  setMusicVolume: (v: number) => void
  restartSong: () => void
  setLaserMode: (mode: 'off' | 'sweep' | 'strobe' | 'rave' | 'chase') => void
  toggleLaserShow: () => void
  startCompetition: (order: string[]) => void
  recordCompeteScore: (score: number) => void
  closeCompeteResults: () => void
}

const generateId = () => Math.random().toString(36).substr(2, 9)

// Current room code, published by the socket connection (avoids a circular import)
function getRoomCode(): string | null {
  return (window as any).__vybeRoomCode || null
}

// Assign each synced lyric line to singer A / B / both for a duet.
// Lines are grouped into "phrases" by gaps in timing; each phrase alternates
// A↔B so singers trade verses, and phrases repeated later read as shared (both).
function buildDuetAssignments(lines: { time: number; text: string }[]): ('A' | 'B' | 'both')[] {
  const out: ('A' | 'B' | 'both')[] = []
  let group = 0
  const seen = new Map<string, number>() // normalized text -> times seen (detect chorus)
  for (let i = 0; i < lines.length; i++) {
    // New phrase group when there's a >2.4s gap from the previous line
    if (i > 0 && lines[i].time - lines[i - 1].time > 2.4) group++
    const norm = lines[i].text.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
    const count = (seen.get(norm) || 0) + 1
    seen.set(norm, count)
    // A repeated line (likely a chorus/hook) is sung together
    if (norm.length > 3 && count >= 2) out.push('both')
    else out.push(group % 2 === 0 ? 'A' : 'B')
  }
  return out
}

// ===== PITCH DETECTION (autocorrelation) =====
// Returns fundamental frequency in Hz, or -1 if no clear pitch (unvoiced/silence).
// Classic normalized autocorrelation over a time-domain buffer.
function detectPitch(buf: Float32Array, sampleRate: number): number {
  const SIZE = buf.length
  // RMS gate — ignore near-silence
  let rms = 0
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / SIZE)
  if (rms < 0.01) return -1

  // Trim leading/trailing quiet samples
  let r1 = 0, r2 = SIZE - 1
  const thres = 0.2
  for (let i = 0; i < SIZE / 2; i++) if (Math.abs(buf[i]) < thres) { r1 = i; break }
  for (let i = 1; i < SIZE / 2; i++) if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break }
  const b = buf.subarray(r1, r2)
  const n = b.length
  if (n < 2) return -1

  const c = new Array(n).fill(0)
  for (let lag = 0; lag < n; lag++) {
    let sum = 0
    for (let i = 0; i < n - lag; i++) sum += b[i] * b[i + lag]
    c[lag] = sum
  }
  // Find first dip then the peak after it
  let d = 0
  while (d < n - 1 && c[d] > c[d + 1]) d++
  let maxval = -1, maxpos = -1
  for (let i = d; i < n; i++) {
    if (c[i] > maxval) { maxval = c[i]; maxpos = i }
  }
  let T0 = maxpos
  if (T0 <= 0) return -1
  // Parabolic interpolation for a finer estimate
  const x1 = c[T0 - 1] || 0, x2 = c[T0] || 0, x3 = c[T0 + 1] || 0
  const a = (x1 + x3 - 2 * x2) / 2
  const bb = (x3 - x1) / 2
  if (a) T0 = T0 - bb / (2 * a)

  const freq = sampleRate / T0
  // Human singing range guard (~80Hz–1100Hz)
  if (freq < 75 || freq > 1200) return -1
  return freq
}

// Convert a frequency to a continuous MIDI-ish note number (for pitch-stability math)
function freqToNote(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440)
}

// Apply a vocal-FX preset + monitoring on/off to the live mic chain (if it exists)
type VocalFxMode = 'dry' | 'reverb' | 'echo' | 'arena'
function applyVocalFx(mode: VocalFxMode, monitorOn: boolean) {
  const fx = (window as any).__vybeFx as
    | { dryGain: GainNode; reverbGain: GainNode; echoGain: GainNode; masterOut: GainNode; ctx: AudioContext }
    | undefined
  if (!fx) return
  const t = fx.ctx.currentTime
  const master = monitorOn ? 1 : 0 // monitor off = you don't hear yourself (still scored)
  fx.masterOut.gain.setTargetAtTime(master, t, 0.02)
  const dry = mode === 'dry' ? 1 : mode === 'echo' ? 0.85 : mode === 'arena' ? 0.7 : 0.9
  const rev = mode === 'reverb' ? 0.5 : mode === 'arena' ? 0.85 : mode === 'echo' ? 0.15 : 0
  const echo = mode === 'echo' ? 0.6 : mode === 'arena' ? 0.35 : 0
  fx.dryGain.gain.setTargetAtTime(dry, t, 0.05)
  fx.reverbGain.gain.setTargetAtTime(rev, t, 0.05)
  fx.echoGain.gain.setTargetAtTime(echo, t, 0.05)
}

// ===== Centralized timer registry so playTrack sequences can be cancelled cleanly =====
// Prevents stacked countdowns/intervals when a new song starts before the old one finishes.
const activeTimers = new Set<ReturnType<typeof setTimeout>>()
const activeIntervals = new Set<ReturnType<typeof setInterval>>()

function trackedTimeout(fn: () => void, ms: number) {
  const id = setTimeout(() => { activeTimers.delete(id); fn() }, ms)
  activeTimers.add(id)
  return id
}
function trackedInterval(fn: () => void, ms: number) {
  const id = setInterval(fn, ms)
  activeIntervals.add(id)
  return id
}
function clearAllPerformanceTimers() {
  activeTimers.forEach(clearTimeout)
  activeIntervals.forEach(clearInterval)
  activeTimers.clear()
  activeIntervals.clear()
}

// Solo default — just you. Real people appear as they join your room (no fake names).
const defaultParticipants: Participant[] = [
  { id: 'me', name: 'You', color: '#8b5cf6', height: 1.0, headSize: 1.0, role: 'singer', score: 0, songsPerformed: 0 },
]

const AVATAR_HEIGHTS = [1.0, 1.1, 0.85, 1.15, 0.9, 1.05, 0.95, 1.08]
const AVATAR_HEADS = [1.0, 0.95, 1.05, 0.9, 1.1, 1.0, 0.98, 1.02]
const PARTICIPANT_COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#22d3ee', '#a855f7']

const sampleLyrics = ['♪ ♪ ♪', '🎤 Sing along!', 'Feel the rhythm...', 'Your moment to shine ✨', 'Give it everything!', '♪ ♪ ♪']

export const useVybeStore = create<VybeState>((set, get) => ({
  avatarUrl: null, // starts null — geometric fallback shows until user picks
  showAvatarCreator: false,
  currentTrack: null,
  pendingTrack: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  participants: defaultParticipants,
  myName: 'You',
  myId: 'me',
  isMultiplayer: false,
  currentSinger: defaultParticipants[0],
  duetPartner: null,
  karaokeQueue: [],
  currentPerformance: null,
  lyrics: sampleLyrics,
  syncedLyrics: null,
  lyricsSynced: false,
  lyricsUnavailable: false,
  lyricOffset: 0,
  autoOffsetDone: false,
  syncToast: null,
  offsetLocked: false,
  currentLyricIndex: 0,
  lyricsLoading: false,
  lineAssignments: null,
  currentScore: 0,
  pitchAccuracy: 75,
  showVoting: false,
  votes: [],
  performancePhase: 'idle',
  turnOrder: ['me'],
  currentTurnIndex: 0,
  showTurnSetup: false,
  turnSongs: {},
  setupPhase: 'order',
  chatMessages: [],
  showChat: false,
  audienceDance: 'none',
  videoMode: 'pip',
  musicVolume: 100,
  restartToken: 0,
  playbackTime: 0,
  countdown: null,
  screenShake: false,
  sessionBestScore: 0,
  sessionBestSong: '',
  showEncore: false,
  spotlightColor: '#8b5cf6',
  showAnnouncement: false,
  announcementText: '',
  showEndStats: false,
  stageDive: false,
  goldenMic: false,
  standingOvation: false,
  slowMoReplay: false,
  beatDropZoom: false,
  micActive: false,
  micLevel: 0,
  vocalFx: 'reverb',
  monitorOn: false, // OFF by default — avoids speaker feedback without headphones
  singingFeedback: null,
  micActiveTime: 0,
  perfFrames: 0,
  singFrames: 0,
  steadyFrames: 0,
  currentStreak: 0,
  bestStreak: 0,
  onBeatHits: 0,
  lyricOpportunities: 0,
  pitchFrames: 0,
  stablePitchFrames: 0,
  duetFramesA: 0, duetSingA: 0, duetPitchA: 0,
  duetFramesB: 0, duetSingB: 0, duetPitchB: 0,
  liveScore: 0,
  scoreCoverage: 0,
  scorePitch: 0,
  scoreRhythm: 0,
  paused: false,
  reactions: [],
  isRecording: false,
  cameraMode: 'cinematic',
  cameraEnergy: 0.3,
  searchResults: [],
  isSearching: false,
  showSearch: false,
  showLeaderboard: false,
  karaokeMode: false,
  crowdEnergy: 30,
  showLanding: true,
  demoMode: false,
  demoTimer: null,
  beatPulse: 0,
  hueShift: 0,
  beatDrop: 'none',
  laserMode: 'off',
  laserShowActive: false,
  crowdChant: null,
  competeActive: false,
  competeRound: 0,
  competeTotalRounds: 0,
  competeScores: [],
  competeOrder: [],
  showCompeteSetup: false,
  showCompeteResults: false,
  champions: loadChampions(),
  showPerformanceCard: false,
  lastPerformance: null,

  enterRoom: () => {
    playEnterRoom()
    set({ showLanding: false })
  },

  setVocalFx: (mode) => {
    playButtonTap()
    set({ vocalFx: mode })
    applyVocalFx(mode, get().monitorOn)
  },

  toggleMonitor: () => {
    playButtonTap()
    const monitorOn = !get().monitorOn
    set({ monitorOn })
    applyVocalFx(get().vocalFx, monitorOn)
    if (monitorOn) {
      // Honest warning — turning this on without headphones causes feedback
      set({ singingFeedback: '🎧 Monitor on — use headphones to avoid echo/feedback' })
      setTimeout(() => set({ singingFeedback: null }), 2800)
    }
  },

  // ===== LASER SHOW =====
  setLaserMode: (mode) => {
    playButtonTap()
    set({ laserMode: mode, laserShowActive: mode !== 'off' })
  },
  toggleLaserShow: () => {
    const active = !get().laserShowActive
    playSwoosh()
    set({ laserShowActive: active, laserMode: active ? (get().laserMode === 'off' ? 'sweep' : get().laserMode) : 'off' })
  },

  // ===== COMPETE MODE =====
  startCompetition: (order) => {
    const socket = (window as any).__vybeSocket
    const roomCode = getRoomCode()
    playCelebration()
    // MULTIPLAYER: the server owns the tournament — emit and let room-state drive UI
    if (socket && roomCode && get().isMultiplayer) {
      socket.emit('compete-start', { code: roomCode, order })
      set({ showCompeteSetup: false, showCompeteResults: false, duetPartner: null, showSearch: true })
      return
    }
    // SINGLE-DEVICE (pass-the-mic): run the tournament locally
    const ppl = get().participants
    const scores = order.map(id => {
      const p = ppl.find(x => x.id === id)
      return { id, name: p?.name || 'Player', color: p?.color || '#8b5cf6', score: 0, sang: false }
    })
    const first = ppl.find(p => p.id === order[0]) || ppl[0]
    set({
      competeActive: true, competeOrder: order, competeScores: scores,
      competeRound: 1, competeTotalRounds: order.length,
      showCompeteSetup: false, showCompeteResults: false,
      currentSinger: first, duetPartner: null,
      participants: ppl.map(p => ({ ...p, role: p.id === first.id ? 'singer' : 'audience' })),
      showSearch: true,
    })
  },

  // A competing performance ended — report the score. In multiplayer the SERVER
  // advances/decides; single-device advances locally.
  recordCompeteScore: (score) => {
    const { competeActive, competeOrder, competeRound, competeScores, participants, isMultiplayer } = get()
    if (!competeActive) return

    const socket = (window as any).__vybeSocket
    const roomCode = getRoomCode()
    if (socket && roomCode && isMultiplayer) {
      // Only your own device reports your own turn; server validates + broadcasts
      socket.emit('report-score', { code: roomCode, score })
      return
    }

    // SINGLE-DEVICE fallback
    const singerId = competeOrder[competeRound - 1]
    const updated = competeScores.map(s => s.id === singerId ? { ...s, score, sang: true } : s)
    if (competeRound >= competeOrder.length) {
      const ranked = [...updated].sort((a, b) => b.score - a.score)
      const winnerName = ranked[0]?.name || ''
      const champions = recordTournament(updated.map(s => ({ name: s.name, score: s.score })), winnerName)
      set({ competeScores: updated, showCompeteResults: true, champions })
      playCelebration()
    } else {
      const nextRound = competeRound + 1
      const nextId = competeOrder[nextRound - 1]
      const next = participants.find(p => p.id === nextId)
      set({
        competeScores: updated, competeRound: nextRound,
        currentSinger: next || participants[0],
        participants: participants.map(p => ({ ...p, role: p.id === nextId ? 'singer' : 'audience' })),
      })
      trackedTimeout(() => set({ showSearch: true }), 3000)
    }
  },

  closeCompeteResults: () => {
    playButtonTap()
    const socket = (window as any).__vybeSocket
    const roomCode = getRoomCode()
    if (socket && roomCode && get().isMultiplayer) socket.emit('compete-reset', { code: roomCode })
    set({ competeActive: false, showCompeteResults: false, competeRound: 0, competeScores: [], competeOrder: [] })
  },

  setMyName: (name) => {
    const clean = (name || '').trim().slice(0, 20) || 'You'
    const myId = get().myId
    set({
      myName: clean,
      participants: get().participants.map(p => p.id === myId ? { ...p, name: clean } : p),
      currentSinger: get().currentSinger?.id === myId ? { ...get().currentSinger!, name: clean } : get().currentSinger,
    })
    try { localStorage.setItem('vybe_name', clean) } catch {}
  },

  // The server tells THIS socket its own authoritative id (no name-guessing).
  setMyId: (id) => set({ myId: id }),

  // Single-device pass-the-mic: add/remove local guest singers
  addLocalPlayer: (name) => {
    const clean = (name || '').trim().slice(0, 20)
    if (!clean) return
    playButtonTap()
    const ppl = get().participants
    const id = 'local-' + generateId()
    const i = ppl.length
    set({
      participants: [...ppl, {
        id, name: clean, color: PARTICIPANT_COLORS[i % PARTICIPANT_COLORS.length],
        height: AVATAR_HEIGHTS[i % AVATAR_HEIGHTS.length], headSize: AVATAR_HEADS[i % AVATAR_HEADS.length],
        role: 'audience', score: 0, songsPerformed: 0,
      }],
    })
  },
  removeLocalPlayer: (id) => {
    playButtonTap()
    set({ participants: get().participants.filter(p => p.id !== id || p.id === get().myId) })
  },

  // Apply the authoritative room snapshot from the server. Every client renders the
  // SAME participants, current singer, and competition — keyed by stable socket id.
  applyRoomState: (rs) => {
    const state = get()
    const myId = state.myId
    const existing = new Map(state.participants.map(p => [p.id, p]))
    const roster = rs.participants || []

    const participants: Participant[] = roster.map((r, i) => {
      const prev = existing.get(r.id)
      return prev ? { ...prev, name: r.name, color: r.color } : {
        id: r.id,
        name: r.name,
        color: r.color,
        height: AVATAR_HEIGHTS[i % AVATAR_HEIGHTS.length],
        headSize: AVATAR_HEADS[i % AVATAR_HEADS.length],
        role: 'audience' as const,
        score: 0,
        songsPerformed: 0,
      }
    })

    const currentSinger = participants.find(p => p.id === rs.currentSingerId) || participants.find(p => p.id === myId) || participants[0] || state.currentSinger
    const isMultiplayer = roster.length >= 2

    // Mirror the authoritative compete state into the local compete UI fields
    let competePatch: Partial<VybeState> = {}
    if (rs.compete) {
      const c = rs.compete
      const scores = (c.order || []).map((id: string) => {
        const p = participants.find(pp => pp.id === id)
        const sc = c.scores?.[id] || { score: 0, sang: false }
        return { id, name: p?.name || 'Player', color: p?.color || '#8b5cf6', score: sc.score, sang: sc.sang }
      })
      competePatch = {
        competeActive: !!c.active,
        competeRound: c.round || 0,
        competeTotalRounds: (c.order || []).length,
        competeScores: scores,
        competeOrder: c.order || [],
        showCompeteResults: !c.active && !!c.winnerId,
      }
      // If the tournament just finished, persist standings once
      if (!c.active && c.winnerId && !state.showCompeteResults) {
        const winner = participants.find(p => p.id === c.winnerId)
        const champs = recordTournament(scores.map((s: { name: string; score: number }) => ({ name: s.name, score: s.score })), winner?.name || '')
        competePatch.champions = champs
      }
    }

    set({ participants, currentSinger, isMultiplayer, ...competePatch })
  },

  // Signature BEAT DROP: charge (freeze/desaturate) -> boom -> explosion
  triggerBeatDrop: () => {
    if (get().beatDrop !== 'none') return
    playBeatDrop()
    set({ beatDrop: 'charging' })
    // Boom hits at 0.6s (matches sound riser)
    setTimeout(() => {
      set({ beatDrop: 'drop', beatPulse: 1, crowdEnergy: Math.min(100, get().crowdEnergy + 25), screenShake: true })
      // Explosion of reactions
      for (let i = 0; i < 6; i++) {
        setTimeout(() => get().sendReaction(['🔥', '💥', '⚡', '🎆', '✨', '💫'][i]), i * 80)
      }
      setTimeout(() => set({ screenShake: false }), 300)
    }, 600)
    // Reset
    setTimeout(() => set({ beatDrop: 'none' }), 2200)
  },

  closePerformanceCard: () => { playButtonTap(); set({ showPerformanceCard: false }) },

  setMusicVolume: (v) => set({ musicVolume: Math.max(0, Math.min(100, Math.round(v))) }),

  // Restart the current song from the top (keeps the performance going)
  restartSong: () => {
    playButtonTap()
    set({ restartToken: get().restartToken + 1, currentLyricIndex: 0 })
  },

  // Runtime fallback: a track that can't be embedded slipped through. Skip it.
  handleUnplayableTrack: () => {
    const { demoMode } = get()
    // Stop any running performance timers before recovering
    clearAllPerformanceTimers()
    // Remove the bad track from search results + queue so it's never picked again
    const badId = get().currentTrack?.videoId || get().pendingTrack?.videoId
    const remainingQueue = badId ? get().queue.filter(t => t.videoId !== badId) : get().queue
    set({
      searchResults: badId ? get().searchResults.filter(t => t.videoId !== badId) : get().searchResults,
      queue: remainingQueue,
    })

    // Try the next playable queued track, otherwise reset to idle and reopen search
    const nextTrack = remainingQueue.find(t => t.videoId && t.videoId !== badId)
    if (!demoMode && nextTrack) {
      set({ isPlaying: false, currentTrack: null, pendingTrack: null, performancePhase: 'idle', countdown: null, showAnnouncement: false, singingFeedback: '⏭ Song unavailable, skipping...' })
      trackedTimeout(() => set({ singingFeedback: null }), 1800)
      trackedTimeout(() => get().playTrack(nextTrack), 300)
    } else {
      set({
        isPlaying: false, currentTrack: null, pendingTrack: null, performancePhase: 'idle',
        countdown: null, showAnnouncement: false,
        singingFeedback: demoMode ? null : '⚠️ That song can\u2019t be played here',
        showSearch: !demoMode,
      })
      if (!demoMode) trackedTimeout(() => set({ singingFeedback: null }), 2200)
      if (demoMode) get().stopDemo()
    }
  },

  startDemo: () => {
    playEnterRoom()
    set({ showLanding: false, demoMode: true })
    // Simulate a 30-second auto-demo with a popular song
    const demoTrack: Track = {
      videoId: 'dQw4w9WgXcQ',
      title: 'Never Gonna Give You Up',
      channel: 'Rick Astley',
      thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
    }
    setTimeout(() => {
      const state = get()
      if (!state.demoMode) return
      state.playTrack(demoTrack)
    }, 500)
    // Simulate singing and reactions over 30 seconds
    const intervals: number[] = []
    // Simulated mic activity
    intervals.push(window.setInterval(() => {
      const s = get()
      if (!s.demoMode) return
      set({ micActive: true, micLevel: 0.3 + Math.random() * 0.5, micActiveTime: s.micActiveTime + 1 })
    }, 1000))
    // Simulated reactions
    intervals.push(window.setInterval(() => {
      const s = get()
      if (!s.demoMode) return
      const emojis = ['🔥', '👏', '❤️', '🎉', '✨', '💫']
      s.sendReaction(emojis[Math.floor(Math.random() * emojis.length)])
    }, 2500))
    // Simulated crowd energy
    intervals.push(window.setInterval(() => {
      const s = get()
      if (!s.demoMode) return
      set({ crowdEnergy: Math.min(100, s.crowdEnergy + 5) })
    }, 3000))
    // Simulated singing feedback
    intervals.push(window.setInterval(() => {
      const s = get()
      if (!s.demoMode) return
      const words = ['🔥 FIRE!', '⭐ GREAT!', '💥 AMAZING!', '✨ PERFECT!']
      set({ singingFeedback: words[Math.floor(Math.random() * words.length)] })
      playDing()
      setTimeout(() => set({ singingFeedback: null }), 1200)
    }, 5000))
    // End demo after 30 seconds
    const endTimer = window.setTimeout(() => {
      get().stopDemo()
    }, 30000)
    intervals.push(endTimer as unknown as number)
    set({ demoTimer: endTimer as unknown as number })
    // Store interval refs for cleanup
    ;(window as any).__vybeDemo = intervals
  },

  stopDemo: () => {
    const intervals = (window as any).__vybeDemo as number[] | undefined
    if (intervals) intervals.forEach(id => { clearInterval(id); clearTimeout(id) })
    ;(window as any).__vybeDemo = undefined
    clearAllPerformanceTimers()
    set({
      demoMode: false, demoTimer: null, isPlaying: false, currentTrack: null, pendingTrack: null,
      performancePhase: 'idle', micActive: false, micLevel: 0, crowdEnergy: 30,
      countdown: null, showAnnouncement: false, reactions: [], beatPulse: 0, hueShift: 0,
      beatDrop: 'none', crowdChant: null, laserMode: 'off', laserShowActive: false,
    })
  },

  setAvatarUrl: (url) => { set({ avatarUrl: url, showAvatarCreator: false }); saveData({ avatarUrl: url }) },
  toggleAvatarCreator: () => set({ showAvatarCreator: !get().showAvatarCreator }),

  // Fix #9: Search appends "karaoke" when toggle is on
  search: async (query) => {
    set({ isSearching: true })
    const suffix = get().karaokeMode ? ' karaoke instrumental' : ''
    try {
      const res = await fetch(apiUrl(`/api/youtube/search?q=${encodeURIComponent(query + suffix)}&maxResults=10`))
      const data = await res.json()
      set({ searchResults: data.results || [], isSearching: false })
    } catch { set({ searchResults: [], isSearching: false }) }
  },

  playTrack: (track) => {
    if (!track || !track.videoId) return
    // Cancel any in-flight intro/performance timers so we never stack sequences
    clearAllPerformanceTimers()

    const artist = track.channel.replace(/ - Topic$/, '').replace(/VEVO$/i, '').replace(/ Official$/i, '').trim()
    const title = track.title.replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').replace(/\|.*$/g, '').replace(/ft\..*$/i, '').trim()

    // MC ANNOUNCEMENT before countdown — use the actual selected singer
    const singerName = get().currentSinger?.name || 'You'
    const singerLabel = singerName === 'You' ? 'You' : singerName
    const announcementText = `NOW PERFORMING: ${singerLabel} singing "${track.title.split('(')[0].split('|')[0].trim()}"`
    // Mark as "starting" immediately so the "Pick a Song" CTA disappears the moment a song is chosen.
    // Stash the pending track so the intro can be skipped straight to playback.
    set({
      showAnnouncement: true, announcementText, showSearch: false, cameraMode: 'singer-zoom',
      pendingTrack: track, showPerformanceCard: false, showVoting: false,
    })
    ;(window as any).__vybePendingArtist = artist
    ;(window as any).__vybePendingTitle = title

    // Shorter intro: 1.5s announcement + 3s countdown (skippable via skipIntro)
    trackedTimeout(() => set({ showAnnouncement: false }), 1500)
    trackedTimeout(() => { set({ countdown: 3 }); playCountdownTick() }, 1500)
    trackedTimeout(() => { set({ countdown: 2 }); playCountdownTick() }, 2500)
    trackedTimeout(() => { set({ countdown: 1 }); playCountdownTick() }, 3500)
    trackedTimeout(() => {
      get()._beginPerformance(track, artist, title)
    }, 4500)
  },

  // Skip the announcement/countdown and start immediately
  skipIntro: () => {
    const { pendingTrack } = get()
    if (!pendingTrack) return
    clearAllPerformanceTimers()
    const artist = (window as any).__vybePendingArtist || pendingTrack.channel
    const title = (window as any).__vybePendingTitle || pendingTrack.title
    get()._beginPerformance(pendingTrack, artist, title)
  },

  // Internal: actually start the performance (shared by countdown end + skipIntro)
  _beginPerformance: (track: Track, artist: string, title: string) => {
    playCountdownGo()
    set({
      countdown: null, pendingTrack: null, showAnnouncement: false,
      currentTrack: track, isPlaying: true,
      cameraEnergy: 0.6, currentScore: 0, currentLyricIndex: 0,
      performancePhase: 'performing', showVoting: false, votes: [],
      crowdEnergy: 40, micActiveTime: 0,
      perfFrames: 0, singFrames: 0, steadyFrames: 0, currentStreak: 0, bestStreak: 0,
      onBeatHits: 0, lyricOpportunities: 0, pitchFrames: 0, stablePitchFrames: 0, liveScore: 0,
      duetFramesA: 0, duetSingA: 0, duetPitchA: 0, duetFramesB: 0, duetSingB: 0, duetPitchB: 0,
      scoreCoverage: 0, scorePitch: 0, scoreRhythm: 0, paused: false,
      syncedLyrics: null, lyricsSynced: false, lyricsUnavailable: false, lyricOffset: 0,
      autoOffsetDone: false, offsetLocked: false, syncToast: null, lineAssignments: null, lyricsLoading: true,
      lyrics: [`🎤 ${title}`, artist, '♪ ♪ ♪', 'Sing along!', 'Feel the rhythm...', 'Your moment ✨', '🔥 Give it everything!', `🎤 ${title}`, 'The crowd is vibing...', '♪ ♪ ♪'],
    })
    {
      get().fetchLyrics(artist, title)
      // Fallback advance ONLY for plain (non-synced) lyrics. Synced lyrics are
      // driven by real playback time via syncLyricsToTime() from the player.
      trackedInterval(() => {
        const { currentLyricIndex, lyrics, isPlaying, performancePhase: phase, lyricsSynced, paused } = get()
        if (!isPlaying || phase !== 'performing' || paused) return
        if (lyricsSynced || lyrics.length === 0) return // real timing handles it / instrumental
        set({ currentLyricIndex: currentLyricIndex < lyrics.length - 1 ? currentLyricIndex + 1 : 0 })
      }, 3500)
      get().generateSmartQueue(track.channel, track.title)

      // Spotlight color cycling during performance
      const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444']
      let colorIdx = 0
      trackedInterval(() => {
        if (get().performancePhase !== 'performing') return
        colorIdx = (colorIdx + 1) % colors.length
        set({ spotlightColor: colors[colorIdx] })
      }, 2000)

      // Beat drop camera slam every 12 seconds
      trackedInterval(() => {
        if (get().performancePhase !== 'performing') return
        set({ beatDropZoom: true })
        trackedTimeout(() => set({ beatDropZoom: false }), 400)
      }, 12000)

      // Synthetic beat pulse (~120 BPM) so visuals dance even without live mic
      trackedInterval(() => {
        const s = get()
        if (s.performancePhase !== 'performing' && !s.demoMode) return
        if (!s.micActive) {
          set({ beatPulse: 1, hueShift: (s.hueShift + 12) % 360 })
          trackedTimeout(() => set({ beatPulse: 0.15 }), 120)
        }
      }, 500)

      // Crowd chant during high energy
      trackedInterval(() => {
        const s = get()
        if (s.performancePhase !== 'performing' && !s.demoMode) return
        if (s.crowdEnergy > 65 && !s.crowdChant) {
          const chants = ['VYBE! VYBE!', 'GO! GO! GO!', 'ONE MORE!', 'LET\u2019S GO!', 'TURN IT UP!']
          set({ crowdChant: chants[Math.floor(Math.random() * chants.length)] })
          trackedTimeout(() => set({ crowdChant: null }), 2500)
        }
      }, 6000)
    }
  },

  nextTrack: () => {
    const { queue, queueIndex } = get()
    if (queue.length === 0) return
    const next = queueIndex + 1 < queue.length ? queueIndex + 1 : 0
    set({ queueIndex: next })
    get().skipToTrack(queue[next])
  },

  prevTrack: () => {
    const { queue, queueIndex } = get()
    if (queue.length === 0) return
    const prev = queueIndex > 0 ? queueIndex - 1 : queue.length - 1
    set({ queueIndex: prev })
    get().skipToTrack(queue[prev])
  },

  // Instant track change — no announcement/countdown ceremony (for prev/next)
  skipToTrack: (track) => {
    if (!track?.videoId) return
    clearAllPerformanceTimers()
    const artist = track.channel.replace(/ - Topic$/, '').replace(/VEVO$/i, '').replace(/ Official$/i, '').trim()
    const title = track.title.replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').replace(/\|.*$/g, '').replace(/ft\..*$/i, '').trim()
    get()._beginPerformance(track, artist, title)
  },

  togglePlay: () => {
    const willPlay = !get().isPlaying
    set({ isPlaying: willPlay, paused: !willPlay, cameraMode: willPlay ? 'singer-zoom' : 'cinematic' })
  },
  toggleSearch: () => { playSwoosh(); set({ showSearch: !get().showSearch }) },

  // Fix #5: Queue songs during performance
  addToKaraokeQueue: (track, participantId, mode = 'solo', duetPartnerId) => {
    const participant = get().participants.find(p => p.id === participantId)
    const duetPartner = duetPartnerId ? get().participants.find(p => p.id === duetPartnerId) : undefined
    const entry: QueueEntry = {
      id: generateId(),
      participantId,
      participantName: participant?.name || 'Unknown',
      track,
      mode,
      duetPartnerId,
      duetPartnerName: duetPartner?.name,
    }
    set({ karaokeQueue: [...get().karaokeQueue, entry] })
  },

  // Fix #5: Start next song from pre-queue
  startNextFromQueue: () => {
    const { karaokeQueue, participants } = get()
    if (karaokeQueue.length === 0) return
    const next = karaokeQueue[0]
    const singer = participants.find(p => p.id === next.participantId) || participants[0]
    const duet = next.duetPartnerId ? participants.find(p => p.id === next.duetPartnerId) || null : null
    set({
      karaokeQueue: karaokeQueue.slice(1),
      currentSinger: singer,
      duetPartner: duet,
      participants: participants.map(p => ({ ...p, role: p.id === singer.id || p.id === duet?.id ? 'singer' : 'audience' })),
    })
    get().playTrack(next.track)
  },

  endPerformance: () => {
    const { crowdEnergy, currentTrack, performancePhase, liveScore, perfFrames, singFrames } = get()
    // Guard: only end an active performance once (YouTube 'ended' + manual button can both fire)
    if (performancePhase !== 'performing') return
    // Stop the performance intervals/timeouts before starting the outro sequence
    clearAllPerformanceTimers()

    // ===== HONEST SCORING =====
    // Base score comes from actual singing quality (coverage + sustain + rhythm),
    // computed live in the mic monitor. Crowd energy only nudges it slightly (±8).
    let base = liveScore
    // If the performer basically never sang, keep the score honestly low
    const sangEnough = perfFrames > 20 && singFrames / Math.max(1, perfFrames) > 0.08
    if (!sangEnough) base = Math.min(base, 35)
    const crowdBonus = Math.round(((crowdEnergy - 50) / 50) * 8) // -8..+8
    const percentage = Math.max(0, Math.min(100, Math.round(base + crowdBonus)))

    set({ performancePhase: 'bowing', currentScore: percentage, isPlaying: false, cameraMode: 'audience' })

    // Competition: record this round's score and advance/finish
    if (get().competeActive) {
      trackedTimeout(() => get().recordCompeteScore(percentage), 2600)
    }

    // Persist
    if (currentTrack) {
      addSongToHistory(currentTrack.title, currentTrack.channel, percentage)
    }
    playApplause()

    // Capture shareable performance card data
    const singer = get().currentSinger
    if (currentTrack) {
      const cleanTitle = currentTrack.title.split('(')[0].split('|')[0].trim()
      const st = get()
      // Per-singer duet scoring: each singer scored on THEIR assigned lines
      let duet = null as (typeof st.lastPerformance extends null ? never : any)
      if (st.duetPartner) {
        const singerScore = (frames: number, sing: number, pitch: number) => {
          if (frames < 5) return 0
          const cov = Math.min(1, sing / frames) * 55
          const pit = Math.min(1, pitch / Math.max(1, sing)) * 45
          return Math.round(Math.min(100, cov + pit))
        }
        const aScore = singerScore(st.duetFramesA, st.duetSingA, st.duetPitchA)
        const bScore = singerScore(st.duetFramesB, st.duetSingB, st.duetPitchB)
        duet = {
          aName: singer?.name || 'You', aColor: singer?.color || '#8b5cf6', aScore,
          bName: st.duetPartner.name, bColor: st.duetPartner.color, bScore,
          winner: aScore === bScore ? 'tie' : aScore > bScore ? 'A' : 'B',
        }
      }
      set({
        lastPerformance: {
          song: cleanTitle,
          artist: currentTrack.channel.replace(/ - Topic$/, '').replace(/VEVO$/i, '').trim(),
          score: percentage,
          singer: singer?.name || 'You',
          color: singer?.color || '#8b5cf6',
          vibePoints: Math.round(st.singFrames * 2 + percentage * 5),
          coverage: Math.round(st.scoreCoverage),
          pitch: Math.round(st.scorePitch),
          rhythm: Math.round(st.scoreRhythm),
          hadLyrics: st.lyricsSynced,
          duet,
        },
      })
      // Show card after the bow/celebration settles
      trackedTimeout(() => set({ showPerformanceCard: true }), percentage >= 90 ? 5200 : 2800)
    }

    // Track session best for highlight reel
    if (percentage > get().sessionBestScore) {
      set({ sessionBestScore: percentage, sessionBestSong: currentTrack?.title || '' })
    }

    // Celebration for 90%+
    if (percentage >= 90) {
      playCelebration()
      set({ performancePhase: 'celebrating', crowdEnergy: Math.min(100, get().crowdEnergy + 30), showEncore: true, standingOvation: true, slowMoReplay: true })
      // Slow-mo for 2 seconds
      trackedTimeout(() => set({ slowMoReplay: false }), 2000)
      for (let i = 0; i < 6; i++) {
        trackedTimeout(() => get().sendReaction(['🎉', '✨', '🔥', '👑', '💫', '🎊'][i]), i * 150)
      }
      // Golden mic unlock at 95%+
      if (percentage >= 95) {
        set({ goldenMic: true, stageDive: true })
        trackedTimeout(() => set({ stageDive: false }), 4000)
      }
      trackedTimeout(() => set({ performancePhase: 'bowing', showEncore: false, standingOvation: false }), 4000)
    }

    // After bow → back to idle with "sing again" option
    trackedTimeout(() => {
      set({ performancePhase: 'returning' })
      trackedTimeout(() => {
        const { currentSinger, participants, turnOrder, currentTurnIndex, turnSongs } = get()
        const updated = participants.map(p =>
          p.id === currentSinger?.id ? { ...p, score: p.score + percentage, songsPerformed: p.songsPerformed + 1 } : p
        )

        // Advance turn
        const nextIdx = (currentTurnIndex + 1) % turnOrder.length
        const nextSingerId = turnOrder[nextIdx]
        const nextSinger = participants.find(p => p.id === nextSingerId)

        set({
          performancePhase: 'idle', currentPerformance: null, participants: updated,
          cameraMode: 'cinematic', duetPartner: null, currentTurnIndex: nextIdx,
          currentSinger: nextSinger || currentSinger,
        })
        get().sendReaction('👏')

        // Auto-play next pre-selected song if exists
        const nextSong = turnSongs[turnOrder[nextIdx]]
        if (nextSong) {
          trackedTimeout(() => get().playTrack(nextSong), 2500)
        }
      }, 1500)
    }, percentage >= 90 ? 5000 : 2500)
  },

  submitVote: (stars) => {
    playStarTap()
    const { currentSinger, participants, crowdEnergy, currentTrack } = get()
    const percentage = Math.round((stars / 5) * 100)
    set({ votes: [stars], showVoting: false })

    // Persist to localStorage
    if (currentTrack) {
      addSongToHistory(currentTrack.title, currentTrack.channel, percentage)
    }
    playApplause()

    // Fix #10: 90%+ triggers celebration phase
    if (percentage >= 90) {
      set({ performancePhase: 'celebrating', currentScore: percentage, crowdEnergy: Math.min(100, crowdEnergy + 30) })
      // Confetti reactions burst
      for (let i = 0; i < 8; i++) {
        setTimeout(() => get().sendReaction(['🎉', '✨', '🔥', '👑', '💫', '⭐', '🎊', '💥'][i]), i * 150)
      }
      setTimeout(() => set({ performancePhase: 'bowing' }), 3000)
    } else {
      set({ performancePhase: 'bowing', currentScore: percentage, crowdEnergy: Math.max(10, crowdEnergy + (percentage - 50) / 5) })
    }

    // After bowing → return
    trackedTimeout(() => {
      set({ performancePhase: 'returning' })
      trackedTimeout(() => {
        const updated = participants.map(p =>
          p.id === currentSinger?.id ? { ...p, score: p.score + percentage, songsPerformed: p.songsPerformed + 1 } : p
        )
        set({ performancePhase: 'idle', currentPerformance: null, participants: updated, cameraMode: 'cinematic', duetPartner: null })
        get().sendReaction('👏')
      }, 1500)
    }, percentage >= 90 ? 5000 : 2500)
  },

  fetchLyrics: async (artist, title) => {
    set({ lyricsLoading: true })
    try {
      const res = await fetch(apiUrl(`/api/lyrics?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(title)}`))
      const data = await res.json()
      if (Array.isArray(data.synced) && data.synced.length > 0) {
        // Build duet line assignments if a partner is present
        const assignments = get().duetPartner
          ? buildDuetAssignments(data.synced as { time: number; text: string }[])
          : null
        set({
          syncedLyrics: data.synced,
          lyrics: data.synced.map((s: any) => s.text),
          lyricsSynced: true,
          lyricsUnavailable: false,
          lyricOffset: 0,
          autoOffsetDone: false,
          offsetLocked: false,
          syncToast: null,
          lineAssignments: assignments,
          currentLyricIndex: 0,
          lyricsLoading: false,
        })
      } else if (data.lyrics?.length > 0) {
        // Plain lyrics — no timing, we advance on a gentle timer
        set({ lyrics: data.lyrics, syncedLyrics: null, lyricsSynced: false, lyricsUnavailable: false, lyricsLoading: false, currentLyricIndex: 0 })
      } else {
        // Honest: nothing found — show an instrumental state, not fake lines
        set({ lyricsSynced: false, syncedLyrics: null, lyricsUnavailable: true, lyricsLoading: false, lyrics: [] })
      }
    } catch { set({ lyricsLoading: false, lyricsSynced: false, syncedLyrics: null, lyricsUnavailable: true }) }
  },

  setLyricOffset: (delta) => {
    // Manual nudge — clamp to ±15s and lock out auto-align so it won't fight the user
    const next = Math.max(-15, Math.min(15, +(get().lyricOffset + delta).toFixed(1)))
    set({ lyricOffset: next, autoOffsetDone: true, offsetLocked: true })
  },

  // Advance the highlighted lyric based on real playback time (seconds)
  syncLyricsToTime: (seconds) => {
    const s = get()
    const { syncedLyrics, currentLyricIndex, lyricOffset } = s
    if (!syncedLyrics || syncedLyrics.length === 0) return
    // Apply the user's offset: positive offset means "lyrics come later"
    const t = seconds - lyricOffset
    let idx = 0
    for (let i = 0; i < syncedLyrics.length; i++) {
      if (syncedLyrics[i].time <= t) idx = i
      else break
    }
    if (idx !== currentLyricIndex) {
      // Only count REAL vocal lines as rhythm opportunities. Skip lines that are
      // just musical markers (♪, instrumental, blank) so solos/held notes aren't punished.
      const lineText = (syncedLyrics[idx]?.text || '').trim()
      const isVocalLine = lineText.length > 1 && !/^[♪♫∮…\-–—]+$/.test(lineText) && !/^\(?instrumental\)?$/i.test(lineText)
      const singingNow = s.micActive && s.micLevel > 0.14
      const performing = s.performancePhase === 'performing' && !s.paused
      set({
        currentLyricIndex: idx,
        lyricOpportunities: performing && isVocalLine ? s.lyricOpportunities + 1 : s.lyricOpportunities,
        onBeatHits: performing && isVocalLine && singingNow ? s.onBeatHits + 1 : s.onBeatHits,
      })
    }
  },

  togglePause: () => {
    const paused = !get().paused
    playButtonTap()
    set({ paused, isPlaying: !paused })
  },

  toggleMic: () => {
    const active = !get().micActive
    set({ micActive: active })
    if (active) {
      playMicOn()
      // Prime the user on what the mic is for (esp. first time)
      const firstTime = !sessionStorage.getItem('vybe_mic_primed')
      set({ singingFeedback: firstTime ? '🎤 Allow mic so your voice leads the song' : '🎤 Listening — sing!' })
      sessionStorage.setItem('vybe_mic_primed', '1')
      setTimeout(() => set({ singingFeedback: null }), firstTime ? 2600 : 1600)

      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        // Guard: user may have toggled mic off before permission resolved
        if (!get().micActive) { stream.getTracks().forEach(t => t.stop()); return }
        // Clean up any previous audio context/stream to avoid duplicates
        const prevCtx = (window as any).__vybeAudioCtx as AudioContext | undefined
        const prevStream = (window as any).__vybeStream as MediaStream | undefined
        if (prevStream) prevStream.getTracks().forEach(t => t.stop())
        if (prevCtx && prevCtx.state !== 'closed') { try { prevCtx.close() } catch {} }

        const audioCtx = new AudioContext()
        const source = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 2048 // larger window: enough samples for autocorrelation pitch
        source.connect(analyser)

        // ===== LIVE VOCAL MONITORING CHAIN =====
        // Singers hear their own processed voice (dry + reverb + echo), so they can
        // actually perform confidently instead of singing tentatively under the track.
        const inputGain = audioCtx.createGain()
        inputGain.gain.value = 1.4
        source.connect(inputGain)

        // Dry voice
        const dryGain = audioCtx.createGain()
        dryGain.gain.value = 1
        inputGain.connect(dryGain)

        // Reverb (synthesized impulse response — decaying noise)
        const convolver = audioCtx.createConvolver()
        const irLen = Math.floor(audioCtx.sampleRate * 2.2)
        const ir = audioCtx.createBuffer(2, irLen, audioCtx.sampleRate)
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch)
          for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.5)
        }
        convolver.buffer = ir
        const reverbGain = audioCtx.createGain()
        reverbGain.gain.value = 0 // controlled by vocalFx
        inputGain.connect(convolver); convolver.connect(reverbGain)

        // Echo / delay
        const delay = audioCtx.createDelay(1.0)
        delay.delayTime.value = 0.26
        const feedback = audioCtx.createGain()
        feedback.gain.value = 0.32
        const echoGain = audioCtx.createGain()
        echoGain.gain.value = 0 // controlled by vocalFx
        inputGain.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(echoGain)

        const masterOut = audioCtx.createGain()
        masterOut.gain.value = 1
        dryGain.connect(masterOut); reverbGain.connect(masterOut); echoGain.connect(masterOut)
        masterOut.connect(audioCtx.destination)

        // Expose FX nodes so setVocalFx / toggleMonitor can adjust them live
        ;(window as any).__vybeFx = { dryGain, reverbGain, echoGain, masterOut, ctx: audioCtx }
        // Apply the current vocal FX + monitor settings immediately
        applyVocalFx(get().vocalFx, get().monitorOn)

        ;(window as any).__vybeAudioCtx = audioCtx
        ;(window as any).__vybeStream = stream
        ;(window as any).__vybeAnalyser = analyser
        const dataArray = new Uint8Array(analyser.frequencyBinCount)
        const timeBuf = new Float32Array(analyser.fftSize)
        const sr = audioCtx.sampleRate
        let bassAvg = 0 // rolling average of bass energy for beat detection
        let lastBeat = 0
        let prevLevel = 0 // for detecting steady (sustained) vs choppy singing
        let prevNote = -1 // last detected note (for pitch stability)
        let pitchFrames = 0 // frames with a clear pitch
        let stablePitchFrames = 0 // frames where pitch stayed close to previous (in-tune sustain)
        let lastResyncCheck = 0 // timestamp of last drift re-sync check
        // Voice band: roughly 300Hz–3.4kHz. With 256 fft @48kHz, ~ bins 2..18.
        const SING_MIN = 0.16       // genuine singing threshold (above room noise)
        const STEADY_DELTA = 0.08   // frame-to-frame change under this = a held note
        // Frequency per FFT bin = sampleRate / fftSize
        const hzPerBin = sr / analyser.fftSize
        const binOf = (hz: number) => Math.max(0, Math.min(dataArray.length - 1, Math.round(hz / hzPerBin)))
        const monitor = () => {
          if (!get().micActive) return
          analyser.getByteFrequencyData(dataArray)

          // Overall level
          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length
          const level = Math.min(1, avg / 128)

          // Voice-band energy (~180Hz–3kHz) — ignore rumble/handling noise
          const vs = binOf(180), ve = binOf(3000)
          let voice = 0
          for (let i = vs; i < ve; i++) voice += dataArray[i]
          voice = Math.min(1, voice / Math.max(1, ve - vs) / 140)

          set({ micLevel: level })

          // ===== BEAT DETECTION (bass band spike vs rolling average) =====
          const bassEnd = binOf(160)
          let bass = 0
          for (let i = 0; i < bassEnd; i++) bass += dataArray[i]
          bass /= Math.max(1, bassEnd)
          bassAvg = bassAvg * 0.92 + bass * 0.08
          const now = performance.now()
          if (bass > bassAvg * 1.35 && bass > 40 && now - lastBeat > 220) {
            lastBeat = now
            set({ beatPulse: 1, hueShift: (get().hueShift + 24) % 360 })
          } else {
            const p = get().beatPulse
            if (p > 0.01) set({ beatPulse: p * 0.82 })
          }

          const s = get()
          // Freeze the scoring clock while paused so coverage isn't penalized
          const performing = s.performancePhase === 'performing' && !s.paused
          const isSinging = voice > SING_MIN && level > SING_MIN

          // ===== AUTO LYRIC-ALIGN =====
          // On the FIRST real sung note, align the lyrics so the current line
          // matches when the singer actually started (fixes video-intro drift).
          if (performing && isSinging && s.lyricsSynced && !s.autoOffsetDone && !s.offsetLocked && s.syncedLyrics && s.lyricOffset === 0) {
            const firstVocal = s.syncedLyrics.find(l => {
              const t = l.text.trim()
              return t.length > 1 && !/^[♪♫∮…\-–—]+$/.test(t)
            })
            const firstVocalTime = firstVocal ? firstVocal.time : 0
            const detected = s.playbackTime - firstVocalTime
            if (Math.abs(detected) > 1.5 && Math.abs(detected) < 15) {
              set({ lyricOffset: +detected.toFixed(1), autoOffsetDone: true, syncToast: '🎯 Lyrics auto-synced' })
              setTimeout(() => set({ syncToast: null }), 1600)
            } else {
              set({ autoOffsetDone: true })
            }
          }
          // CONTINUOUS DRIFT RE-SYNC: every ~10s of singing, re-check whether the
          // singer's onset lines up with the highlighted line; nudge if it drifted.
          if (performing && isSinging && s.lyricsSynced && s.autoOffsetDone && !s.offsetLocked && s.syncedLyrics) {
            if (now - lastResyncCheck > 10000) {
              lastResyncCheck = now
              const line = s.syncedLyrics[s.currentLyricIndex]
              if (line) {
                const expected = line.time + s.lyricOffset
                const drift = s.playbackTime - expected
                // If a full line has slipped (>2s) while actively singing, correct partly
                if (Math.abs(drift) > 2 && Math.abs(drift) < 8) {
                  const corrected = +(s.lyricOffset + drift * 0.6).toFixed(1)
                  set({ lyricOffset: Math.max(-15, Math.min(15, corrected)), syncToast: '🎯 Re-synced' })
                  setTimeout(() => set({ syncToast: null }), 1400)
                }
              }
            }
          }

          // Coverage clock starts at the FIRST real sung note, so a long instrumental
          // intro doesn't count against you. Until then, perfFrames stays 0.
          if (performing && isSinging && s.perfFrames === 0 && s.singFrames === 0) {
            // first sung frame — clock begins now (this frame counts)
          }

          if (performing && (isSinging || s.singFrames > 0)) {
            // Count frames only once singing has begun (denominator for coverage)
            const perfFrames = s.perfFrames + 1
            let singFrames = s.singFrames
            let steadyFrames = s.steadyFrames
            let currentStreak = s.currentStreak
            let bestStreak = s.bestStreak

            if (isSinging) {
              singFrames += 1
              currentStreak += 1
              if (currentStreak > bestStreak) bestStreak = currentStreak
              if (Math.abs(voice - prevLevel) < STEADY_DELTA) steadyFrames += 1

              // ===== PITCH DETECTION =====
              analyser.getFloatTimeDomainData(timeBuf)
              const freq = detectPitch(timeBuf, sr)
              if (freq > 0) {
                pitchFrames += 1
                const note = freqToNote(freq)
                if (prevNote > 0) {
                  // In-tune sustain: note held within ~1.2 semitones of the last note
                  // (rewards steady, controlled pitch — not a monotone drone, since
                  // pure noise / flat rumble won't produce a clear pitch at all)
                  if (Math.abs(note - prevNote) < 1.2) stablePitchFrames += 1
                }
                prevNote = note
              } else {
                prevNote = -1 // unpitched frame (breath, noise) breaks the stability chain
              }
            } else {
              currentStreak = 0
              prevNote = -1
            }
            prevLevel = voice

            // ===== LIVE SCORE (pitch-aware, honest) =====
            // Coverage (0..40): how much of the time you actually sang
            const coverage = Math.min(1, singFrames / Math.max(1, perfFrames)) * 40
            // Pitch (0..40): of sung frames, how many carried a clear + stable pitch.
            // Humming a flat drone scores low here (no clear pitched tone); actually
            // singing notes scores high. This is the real "are you singing?" signal.
            const pitched = pitchFrames / Math.max(1, singFrames || 1)         // has tone
            const inTune = stablePitchFrames / Math.max(1, pitchFrames || 1)   // holds notes
            const pitch = Math.min(1, pitched * 0.5 + inTune * 0.5) * 40
            // Rhythm (0..20): on the lyric lines when synced, else reward streaks
            let rhythm
            if (s.lyricsSynced && s.lyricOpportunities > 0) {
              rhythm = Math.min(1, s.onBeatHits / s.lyricOpportunities) * 20
            } else {
              rhythm = Math.min(1, bestStreak / 100) * 20
            }
            const liveScore = Math.round(Math.min(100, coverage + pitch + rhythm))

            // ===== PER-SINGER DUET ATTRIBUTION =====
            // Credit the frame to whoever's line is active. 'both' credits both.
            let duetFramesA = s.duetFramesA, duetSingA = s.duetSingA, duetPitchA = s.duetPitchA
            let duetFramesB = s.duetFramesB, duetSingB = s.duetSingB, duetPitchB = s.duetPitchB
            if (s.duetPartner && s.lineAssignments) {
              const turn = s.lineAssignments[s.currentLyricIndex] || 'A'
              const hasPitch = prevNote > 0
              if (turn === 'A' || turn === 'both') {
                duetFramesA += 1
                if (isSinging) duetSingA += 1
                if (hasPitch) duetPitchA += 1
              }
              if (turn === 'B' || turn === 'both') {
                duetFramesB += 1
                if (isSinging) duetSingB += 1
                if (hasPitch) duetPitchB += 1
              }
            }

            set({
              perfFrames, singFrames, steadyFrames, currentStreak, bestStreak,
              pitchFrames, stablePitchFrames,
              duetFramesA, duetSingA, duetPitchA, duetFramesB, duetSingB, duetPitchB,
              liveScore,
              scoreCoverage: coverage, scorePitch: pitch, scoreRhythm: rhythm,
              micActiveTime: isSinging ? s.micActiveTime + 0.05 : s.micActiveTime,
            })
          }

          // Feedback + juice (only when genuinely singing)
          if (isSinging) {
            get().updateScore(50 + voice * 50)
            if (voice > 0.75) {
              set({ screenShake: true })
              setTimeout(() => set({ screenShake: false }), 200)
            }
            // Reward SUSTAINED singing with praise, not just loudness
            const streakSec = s.currentStreak * 0.05
            if (streakSec > 2 && voice > 0.5 && Math.random() > 0.9) {
              const words = ['🔥 ON FIRE!', '⭐ HELD IT!', '💥 SMOOTH!', '✨ PERFECT!', '👑 LEGENDARY!']
              set({ singingFeedback: words[Math.floor(Math.random() * words.length)] })
              playDing()
              setTimeout(() => set({ singingFeedback: null }), 1200)
            } else if (voice > 0.35 && Math.random() > 0.95) {
              set({ singingFeedback: '👍 Nice!' })
              setTimeout(() => set({ singingFeedback: null }), 1000)
            }
          } else {
            prevLevel = voice
          }
          requestAnimationFrame(monitor)
        }
        monitor()
      }).catch(() => {
        // Fail gracefully — no jarring browser alert. Show a soft hint instead.
        set({ micActive: false, singingFeedback: '🎤 Enable mic access to sing along' })
        setTimeout(() => set({ singingFeedback: null }), 2600)
      })
    } else {
      playMicOff()
      const stream = (window as any).__vybeStream as MediaStream | undefined
      const ctx = (window as any).__vybeAudioCtx as AudioContext | undefined
      if (stream) stream.getTracks().forEach(t => t.stop())
      if (ctx && ctx.state !== 'closed') { try { ctx.close() } catch {} }
      ;(window as any).__vybeStream = undefined
      ;(window as any).__vybeAudioCtx = undefined
      ;(window as any).__vybeFx = undefined
      set({ micLevel: 0, beatPulse: 0 })
    }
  },

  setMicLevel: (level) => set({ micLevel: level }),

  // Fix #6: Cascade reactions — one tap = crowd wave
  sendReaction: (emoji) => {
    playReactionPop()
    // Send 4-6 reactions at staggered times to feel like a crowd
    const count = 3 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const reaction: Reaction = { id: generateId(), emoji, x: 15 + Math.random() * 70, timestamp: Date.now() }
        set({ reactions: [...get().reactions, reaction] })
        setTimeout(() => { set({ reactions: get().reactions.filter(r => r.id !== reaction.id) }) }, 3000)
      }, i * 200)
    }
    // Fix #4: Boost crowd energy on reactions
    set({ crowdEnergy: Math.min(100, get().crowdEnergy + 5) })
  },

  updateScore: (accuracy) => {
    set({ currentScore: get().currentScore + Math.floor(accuracy / 10), pitchAccuracy: Math.floor(accuracy) })
  },

  toggleRecording: () => { playButtonTap(); set({ isRecording: !get().isRecording }) },
  setCameraMode: (mode) => set({ cameraMode: mode }),
  toggleLeaderboard: () => { playSwoosh(); set({ showLeaderboard: !get().showLeaderboard }) },
  toggleKaraokeMode: () => { playButtonTap(); set({ karaokeMode: !get().karaokeMode }) },

  generateSmartQueue: async (artist, currentTitle) => {
    try {
      const res = await fetch(apiUrl(`/api/youtube/smart-queue?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(currentTitle)}`))
      const data = await res.json()
      if (data.queue?.length) set({ queue: data.queue, queueIndex: -1 })
    } catch {}
  },
}))
