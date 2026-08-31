import { lazy, Suspense, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useVybeStore } from './stores/vybeStore'
import { useRoomStore, ROOM_THEMES, THROWABLE_ITEMS } from './stores/roomStore'
import { playButtonTap, playSwoosh, playThrow, playDance } from './utils/sounds'
import MiniPlayer from './components/MiniPlayer'
import YouTubePlayer from './components/YouTubePlayer'
import LandingPage from './components/LandingPage'

const VybeScene = lazy(() => import('./3d/VybeScene'))
const AvatarCreator = lazy(() => import('./components/AvatarCreator'))

// Fix #6: Cascade Reactions
function Reactions() {
  const { reactions } = useVybeStore()
  return (
    <div className="absolute inset-0 z-[25] pointer-events-none overflow-hidden">
      <AnimatePresence>
        {reactions.map(r => (
          <motion.div key={r.id}
            initial={{ y: '100vh', x: `${r.x}%`, opacity: 1, scale: 0.5 }}
            animate={{ y: '-10vh', opacity: 0, scale: 1.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: 'easeOut' }}
            className="absolute text-4xl">
            {r.emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// MC ANNOUNCEMENT — "NOW PERFORMING: You singing [Song]"
function AnnouncementOverlay() {
  const { showAnnouncement, announcementText } = useVybeStore()
  if (!showAnnouncement) return null
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="absolute inset-0 z-[75] flex items-center justify-center pointer-events-none">
      <div className="text-center">
        <motion.p initial={{ letterSpacing: '0.5em', opacity: 0 }} animate={{ letterSpacing: '0.15em', opacity: 1 }} transition={{ duration: 1 }}
          className="text-xs sm:text-sm text-vb-purple uppercase tracking-wider font-semibold mb-2">Now Performing</motion.p>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="text-lg sm:text-2xl font-bold text-white max-w-md mx-auto px-4" style={{ textShadow: '0 0 30px rgba(139,92,246,0.6)' }}>
          {announcementText.replace('NOW PERFORMING: ', '')}
        </motion.p>
      </div>
    </motion.div>
  )
}

// ENCORE CHANT — floating text when 90%+
function EncoreOverlay() {
  const { showEncore } = useVybeStore()
  if (!showEncore) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[72] pointer-events-none flex items-center justify-center">
      {[0, 1, 2, 3, 4].map(i => (
        <motion.p key={i}
          initial={{ opacity: 0, y: 30, x: (i - 2) * 80 }}
          animate={{ opacity: [0, 1, 1, 0], y: [30, 0, -10, -30] }}
          transition={{ duration: 2, delay: i * 0.3, repeat: Infinity }}
          className="absolute text-xl sm:text-2xl font-black text-white/80"
          style={{ textShadow: '0 0 20px rgba(236,72,153,0.8)', left: `${20 + i * 15}%`, top: `${40 + Math.sin(i) * 10}%` }}>
          ENCORE!
        </motion.p>
      ))}
    </motion.div>
  )
}

// STAGE DIVE visual
function StageDiveOverlay() {
  const { stageDive } = useVybeStore()
  if (!stageDive) return null
  return (
    <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 z-[78] pointer-events-none flex items-center justify-center">
      <motion.div animate={{ y: [0, -50, 100], rotate: [0, -15, 30], scale: [1, 1.2, 0.8] }} transition={{ duration: 2 }}>
        <p className="text-6xl">🤸</p>
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        className="absolute bottom-1/3 text-2xl font-black text-white" style={{ textShadow: '0 0 30px rgba(139,92,246,1)' }}>
        STAGE DIVE! 🎤💥
      </motion.p>
    </motion.div>
  )
}

// SLOW-MO visual overlay
function SlowMoOverlay() {
  const { slowMoReplay } = useVybeStore()
  if (!slowMoReplay) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 z-[73] pointer-events-none flex items-end justify-center pb-40">
      <motion.p initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="text-lg font-black text-white/60 uppercase tracking-[0.3em]"
        style={{ textShadow: '0 0 20px rgba(255,255,255,0.3)' }}>
        ✨ YOUR BEST MOMENT ✨
      </motion.p>
    </motion.div>
  )
}

// GOLDEN MIC notification
function GoldenMicNotification() {
  const { goldenMic } = useVybeStore()
  const [show, setShow] = useState(false)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (goldenMic && !shown) {
      setShow(true); setShown(true)
      const t = setTimeout(() => setShow(false), 4000)
      return () => clearTimeout(t)
    }
  }, [goldenMic, shown])

  if (!show) return null
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
      className="absolute top-1/4 left-1/2 -translate-x-1/2 z-[76] pointer-events-none">
      <div className="bg-black/70 backdrop-blur-xl border border-yellow-500/40 rounded-2xl px-6 py-4 text-center">
        <p className="text-3xl mb-1">🎤✨</p>
        <p className="text-base font-black text-yellow-400">GOLDEN MIC UNLOCKED!</p>
        <p className="text-[10px] text-white/40 mt-1">95%+ legendary performance. Your mic is now gold forever.</p>
      </div>
    </motion.div>
  )
}

// END-OF-NIGHT STATS
function EndStatsPanel() {
  const { showEndStats, sessionBestScore, sessionBestSong, participants } = useVybeStore()
  if (!showEndStats) return null
  const me = participants[0]
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={() => useVybeStore.setState({ showEndStats: false })}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-[#0c0c1a] border border-vb-purple/30 rounded-3xl p-7 w-[350px] text-center" onClick={e => e.stopPropagation()}>
        <span className="text-5xl block mb-3">🌙</span>
        <h2 className="text-xl font-bold text-white mb-1">Tonight's Session</h2>
        <p className="text-[11px] text-white/40 mb-5">Here's how it went</p>
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-white/[0.03] rounded-xl p-3"><p className="text-2xl font-black text-vb-purple">{me?.songsPerformed || 0}</p><p className="text-[9px] text-white/40">Songs</p></div>
          <div className="bg-white/[0.03] rounded-xl p-3"><p className="text-2xl font-black text-white">{sessionBestScore}%</p><p className="text-[9px] text-white/40">Best Score</p></div>
          <div className="bg-white/[0.03] rounded-xl p-3"><p className="text-2xl font-black text-vb-pink">{me?.score || 0}</p><p className="text-[9px] text-white/40">Total Points</p></div>
          <div className="bg-white/[0.03] rounded-xl p-3"><p className="text-lg font-bold text-white/70 truncate">{sessionBestSong.split('(')[0]?.trim() || '-'}</p><p className="text-[9px] text-white/40">Best Song</p></div>
        </div>
        <button onClick={() => useVybeStore.setState({ showEndStats: false })} className="w-full py-3 rounded-xl bg-vb-purple text-white font-bold text-sm">Close</button>
      </motion.div>
    </motion.div>
  )
}

// COUNTDOWN Overlay — 3... 2... 1... GO!
function CountdownOverlay() {
  const countdown = useVybeStore(s => s.countdown)
  const pendingTrack = useVybeStore(s => s.pendingTrack)
  const showAnnouncement = useVybeStore(s => s.showAnnouncement)
  const skipIntro = useVybeStore(s => s.skipIntro)

  // Show a tappable skip layer during the whole intro (announcement + countdown)
  const introActive = countdown !== null || (showAnnouncement && !!pendingTrack)
  if (!introActive) return null

  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center pointer-events-none">
      {countdown !== null && (
        <motion.p key={countdown} initial={{ scale: 2, opacity: 0 }} animate={{ scale: [1, 1.3, 1], opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="text-[120px] sm:text-[180px] font-black text-white"
          style={{ textShadow: '0 0 80px rgba(139,92,246,1), 0 0 150px rgba(139,92,246,0.5)' }}>
          {countdown}
        </motion.p>
      )}
      {/* Skip — button only, so you can't fumble it reaching for a reaction */}
      <motion.button
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
        onClick={skipIntro}
        className="absolute bottom-24 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full glass-dark text-xs text-white/80 font-bold lift pointer-events-auto">
        Skip intro ⏭
      </motion.button>
    </div>
  )
}

// HIGHLIGHT REEL — shows after 3+ songs
function HighlightReel() {
  const { sessionBestScore, sessionBestSong, participants } = useVybeStore()
  const [show, setShow] = useState(false)
  const songsPerformed = participants[0]?.songsPerformed || 0

  // Show after every 3rd song
  useEffect(() => {
    if (songsPerformed > 0 && songsPerformed % 3 === 0 && sessionBestScore > 0) {
      setShow(true)
      const t = setTimeout(() => setShow(false), 6000)
      return () => clearTimeout(t)
    }
  }, [songsPerformed, sessionBestScore])

  if (!show) return null

  return (
    <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
      className="absolute bottom-28 left-1/2 -translate-x-1/2 z-[70] pointer-events-none">
      <div className="bg-black/80 backdrop-blur-xl border border-vb-purple/30 rounded-2xl p-5 text-center w-72">
        <p className="text-[9px] text-vb-purple uppercase tracking-wider font-semibold mb-1">✨ Tonight's Highlight</p>
        <p className="text-3xl font-black text-white mb-1">{sessionBestScore}%</p>
        <p className="text-[11px] text-white/50 truncate">{sessionBestSong}</p>
        <p className="text-[9px] text-white/25 mt-2">{songsPerformed} songs performed tonight</p>
      </div>
    </motion.div>
  )
}

// Singing Feedback Words (pop up when mic detects good singing)
function SingingFeedback() {
  const { singingFeedback } = useVybeStore()
  if (!singingFeedback) return null
  return (
    <motion.div key={singingFeedback} initial={{ opacity: 0, scale: 0.5, y: 20 }} animate={{ opacity: 1, scale: 1.2, y: 0 }} exit={{ opacity: 0, scale: 0.8 }}
      className="absolute top-1/3 left-1/2 -translate-x-1/2 z-[65] pointer-events-none">
      <p className="text-4xl sm:text-5xl font-black text-white" style={{ textShadow: '0 0 30px rgba(139,92,246,1), 0 0 60px rgba(236,72,153,0.8)' }}>
        {singingFeedback}
      </p>
    </motion.div>
  )
}

// Help button (re-shows tour)
function HelpButton() {
  return (
    <div className="absolute bottom-20 right-4 z-30 flex flex-col gap-2">
      <button onClick={() => useVybeStore.setState({ showEndStats: true })}
        className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-sm text-white/40 hover:text-white transition-all" title="End Night Stats">
        🌙
      </button>
      <button onClick={() => { sessionStorage.removeItem('vybe_tour_done'); window.location.reload() }}
        className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-sm text-white/40 hover:text-white transition-all" title="Help">
        ?
      </button>
    </div>
  )
}

// Lyrics — real karaoke display with sync-offset control + honest instrumental state + duet turns
function LyricsOverlay() {
  const lyrics = useVybeStore(s => s.lyrics)
  const currentLyricIndex = useVybeStore(s => s.currentLyricIndex)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const currentTrack = useVybeStore(s => s.currentTrack)
  const lyricsSynced = useVybeStore(s => s.lyricsSynced)
  const lyricsUnavailable = useVybeStore(s => s.lyricsUnavailable)
  const lyricsLoading = useVybeStore(s => s.lyricsLoading)
  const lyricOffset = useVybeStore(s => s.lyricOffset)
  const setLyricOffset = useVybeStore(s => s.setLyricOffset)
  const lineAssignments = useVybeStore(s => s.lineAssignments)
  const currentSinger = useVybeStore(s => s.currentSinger)
  const duetPartner = useVybeStore(s => s.duetPartner)
  const syncToast = useVybeStore(s => s.syncToast)
  if (!isPlaying || !currentTrack) return null

  const current = lyrics[currentLyricIndex] || '♪ ♪ ♪'
  const next = lyrics[currentLyricIndex + 1]

  // Duet: whose line is this?
  const isDuet = !!duetPartner && !!lineAssignments
  const turn = isDuet ? (lineAssignments![currentLyricIndex] || 'A') : null
  const nextTurn = isDuet ? (lineAssignments![currentLyricIndex + 1] || 'A') : null
  const singerA = currentSinger
  const singerB = duetPartner
  const turnColor = turn === 'B' ? (singerB?.color || '#ec4899') : turn === 'both' ? '#ffffff' : (singerA?.color || '#8b5cf6')
  const turnName = turn === 'B' ? singerB?.name : turn === 'both' ? 'Together' : singerA?.name
  const lineGlow = isDuet ? turnColor : '#8b5cf6'

  return (
    <div className="absolute bottom-36 left-0 right-0 z-[60] text-center px-4">
      {/* Sync toast — dedicated slot so it doesn't get stomped by feedback words */}
      <AnimatePresence>
        {syncToast && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex justify-center mb-1.5" style={{ pointerEvents: 'none' }}>
            <span className="text-[10px] px-3 py-1 rounded-full bg-green-500/20 text-green-300 border border-green-500/30 font-bold">
              {syncToast}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Status row */}
      <div className="flex justify-center mb-2" style={{ pointerEvents: 'auto' }}>
        {lyricsLoading ? (
          <span className="text-[9px] text-white/30 uppercase tracking-[0.2em]">Loading lyrics…</span>
        ) : lyricsSynced ? (
          // Synced badge + offset nudge (fixes video-intro drift)
          <div className="glass-dark rounded-full px-1.5 py-1 flex items-center gap-1.5">
            <span className="text-[9px] text-green-400 font-bold flex items-center gap-1 pl-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Synced
            </span>
            <span className="w-px h-3 bg-white/15" />
            <button onClick={() => setLyricOffset(-0.5)} title="Lyrics are behind — nudge earlier"
              className="pill-btn w-6 h-6 text-xs">–</button>
            <span className="text-[9px] text-white/60 font-mono w-9 text-center">{lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(1)}s</span>
            <button onClick={() => setLyricOffset(0.5)} title="Lyrics are ahead — nudge later"
              className="pill-btn w-6 h-6 text-xs">+</button>
            <span className="text-[8px] text-white/30 pr-1.5 hidden sm:inline">sync</span>
          </div>
        ) : lyricsUnavailable ? (
          <span className="text-[9px] px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] text-white/45 font-medium">
            🎵 No lyrics found — just vibe to it
          </span>
        ) : null}
      </div>

      {/* Duet turn cue */}
      {isDuet && !lyricsUnavailable && (
        <div className="flex justify-center mb-1.5" style={{ pointerEvents: 'none' }}>
          <motion.span key={turn + '' + currentLyricIndex} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="text-[10px] font-black uppercase tracking-[0.15em] px-3 py-1 rounded-full"
            style={{ color: turnColor, background: `${turnColor}22`, border: `1px solid ${turnColor}55` }}>
            {turn === 'both' ? '🎤🎤 Together' : `🎤 ${turnName}'s line`}
          </motion.span>
        </div>
      )}

      {/* Don't show fake lines when instrumental */}
      {!lyricsUnavailable && (
        <div style={{ pointerEvents: 'none' }}>
          <AnimatePresence mode="wait">
            <motion.div key={currentLyricIndex} initial={{ opacity: 0, y: 24, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.35 }}>
              <p className="text-2xl sm:text-4xl font-black max-w-2xl mx-auto px-4 py-1"
                style={{ color: isDuet ? turnColor : '#ffffff', textShadow: `0 0 40px ${lineGlow}, 0 0 80px ${lineGlow}80, 0 4px 8px rgba(0,0,0,1)` }}>
                {current}
              </p>
            </motion.div>
          </AnimatePresence>
          {lyricsSynced && next && (
            <p className="text-base sm:text-xl font-bold max-w-xl mx-auto mt-1 truncate px-4"
              style={{
                color: isDuet
                  ? `${(nextTurn === 'B' ? (singerB?.color || '#ec4899') : nextTurn === 'both' ? '#ffffff' : (singerA?.color || '#8b5cf6'))}66`
                  : 'rgba(255,255,255,0.35)',
                textShadow: '0 2px 6px rgba(0,0,0,0.9)',
              }}>
              {next}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// Fix #10: Celebration overlay for 90%+
function CelebrationOverlay() {
  const { performancePhase } = useVybeStore()
  if (performancePhase !== 'celebrating') return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] pointer-events-none flex items-center justify-center">
      {/* Confetti particles */}
      {Array.from({ length: 30 }).map((_, i) => (
        <motion.div key={i}
          initial={{ y: -50, x: `${Math.random() * 100}vw`, rotate: 0, opacity: 1 }}
          animate={{ y: '110vh', rotate: 720, opacity: 0 }}
          transition={{ duration: 2 + Math.random() * 2, delay: Math.random() * 0.5, ease: 'easeIn' }}
          className="absolute text-2xl" style={{ left: `${Math.random() * 100}%` }}>
          {['🎉', '✨', '⭐', '🎊', '💫', '🏆'][i % 6]}
        </motion.div>
      ))}
      <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.5, 1] }} transition={{ duration: 0.8 }}>
        <p className="text-8xl">👑</p>
      </motion.div>
    </motion.div>
  )
}

// Vote Result
function VoteResult() {
  const { performancePhase, currentScore, currentSinger } = useVybeStore()
  if (performancePhase !== 'bowing' && performancePhase !== 'celebrating') return null
  const msg = currentScore >= 90 ? '👑 LEGENDARY!' : currentScore >= 70 ? '🔥 Great!' : currentScore >= 50 ? '👍 Solid!' : '😅 Rough one'
  return (
    <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 z-[85] flex items-center justify-center pointer-events-none">
      <div className="text-center">
        <motion.p initial={{ scale: 0.5 }} animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.6 }}
          className="text-7xl sm:text-9xl font-black text-white" style={{ textShadow: '0 0 60px rgba(139,92,246,0.8)' }}>
          {currentScore}%
        </motion.p>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="text-2xl font-bold text-white/80 mt-2">{msg}</motion.p>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-sm text-white/40 mt-1">{currentSinger?.name} takes a bow</motion.p>
      </div>
    </motion.div>
  )
}

// Voting Popup
function VotingPopup() {
  const { showVoting, submitVote, currentTrack } = useVybeStore()
  if (!showVoting) return null
  return (
    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
      className="absolute inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md">
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} className="bg-[#0c0c18] border border-vb-purple/30 rounded-3xl p-8 w-[340px] text-center">
        <span className="text-4xl block mb-3">🎤</span>
        <h2 className="text-xl font-bold text-white mb-2">Rate the Vibe</h2>
        <p className="text-[11px] text-white/40 mb-6 truncate">{currentTrack?.title}</p>
        <div className="flex justify-center gap-3 mb-4">
          {[1, 2, 3, 4, 5].map(star => (
            <button key={star} onClick={() => { playButtonTap(); submitVote(star) }}
              className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-3xl hover:bg-yellow-500/10 hover:border-yellow-500/40 hover:scale-125 transition-all active:scale-90">
              ⭐
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Fix #4: Crowd Energy Meter
function CrowdEnergyMeter() {
  const { crowdEnergy, isPlaying } = useVybeStore()
  if (!isPlaying) return null
  const color = crowdEnergy > 70 ? '#f59e0b' : crowdEnergy > 40 ? '#8b5cf6' : '#475569'
  const hot = crowdEnergy > 70
  return (
    <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="absolute top-24 left-4 z-30">
      <div className="glass rounded-2xl p-2.5 w-10 flex flex-col items-center">
        <motion.span animate={hot ? { scale: [1, 1.25, 1] } : {}} transition={{ duration: 0.6, repeat: Infinity }} className="text-[11px] mb-1.5">🔥</motion.span>
        <div className="w-2.5 h-24 rounded-full bg-white/[0.06] relative overflow-hidden">
          <motion.div animate={{ height: `${crowdEnergy}%` }} transition={{ duration: 0.5, ease: 'easeOut' }}
            className="absolute bottom-0 left-0 right-0 rounded-full"
            style={{ background: `linear-gradient(to top, ${color}, ${hot ? '#ef4444' : '#ec4899'})`, boxShadow: `0 0 12px ${color}` }} />
        </div>
        <p className="text-[9px] font-bold text-white/60 mt-1.5">{crowdEnergy}</p>
      </div>
    </motion.div>
  )
}

// Live Score HUD — reflects the honest singing score (coverage + sustain + rhythm)
function ScoreHUD() {
  const isPlaying = useVybeStore(s => s.isPlaying)
  const micActive = useVybeStore(s => s.micActive)
  const performancePhase = useVybeStore(s => s.performancePhase)
  const liveScore = useVybeStore(s => s.liveScore)
  const bestStreak = useVybeStore(s => s.bestStreak)

  if (!isPlaying && performancePhase !== 'performing') return null

  const streakSec = (bestStreak * 0.05).toFixed(0)
  const scoreColor = liveScore >= 80 ? '#10b981' : liveScore >= 55 ? '#8b5cf6' : liveScore >= 30 ? '#f59e0b' : '#64748b'

  return (
    <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="absolute top-24 right-4 z-30">
      <div className="glass rounded-2xl px-4 py-3 text-right min-w-[92px]">
        <p className="text-[8px] uppercase tracking-[0.15em] font-bold" style={{ color: scoreColor }}>🎯 Score</p>
        <motion.p key={liveScore} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="text-3xl font-black leading-none mt-0.5" style={{ color: '#fff' }}>
          {liveScore}<span className="text-base text-white/40">%</span>
        </motion.p>
        {micActive ? (
          <p className="text-[8px] text-green-400 mt-1 font-bold flex items-center justify-end gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> {streakSec}s streak
          </p>
        ) : (
          <p className="text-[8px] text-white/35 mt-1 font-medium">tap 🎤 to score</p>
        )}
      </div>
    </motion.div>
  )
}

// Fix #2: Song Queue Display
function SongQueueDisplay() {
  const { karaokeQueue } = useVybeStore()
  const participants = useVybeStore(s => s.participants)
  if (karaokeQueue.length === 0) return null
  return (
    <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="absolute top-[188px] left-4 z-20 w-56 hidden sm:block">
      <div className="glass rounded-2xl p-3">
        <p className="text-[8px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2 px-1">Up Next</p>
        <div className="space-y-0.5">
          {karaokeQueue.slice(0, 4).map((entry, i) => (
            <motion.div key={entry.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2 px-1.5 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors">
              <span className="text-[9px] text-white/25 font-bold w-3">{i + 1}</span>
              <div className="w-2.5 h-2.5 rounded-full ring-1 ring-white/20" style={{ backgroundColor: participants.find(p => p.id === entry.participantId)?.color || '#666' }} />
              <p className="text-[10px] text-white/55 truncate flex-1">{entry.track.title}</p>
              {entry.mode === 'duet' && <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-vb-pink/15 text-vb-pink border border-vb-pink/25 font-bold">duet</span>}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// Fix #3: Search as bottom sheet + Fix #5: Queue during performance + Fix #8: Preview + Fix #9: Karaoke toggle
function SearchBottomSheet() {
  const { searchResults, isSearching, showSearch, toggleSearch, search, karaokeMode, toggleKaraokeMode, participants, performancePhase } = useVybeStore()
  const [input, setInput] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)

  if (!showSearch) return null

  const handleSearch = () => { if (input.trim()) search(input.trim()) }

  // Fix #5: Queue a song (don't interrupt current performance)
  const handleSelect = (track: any) => {
    if (performancePhase === 'performing') {
      // Queue it instead of playing immediately
      useVybeStore.getState().addToKaraokeQueue(track, 'me')
    } else {
      useVybeStore.getState().playTrack(track)
    }
    setPreviewId(null)
  }

  return (
    <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}
      className="absolute bottom-0 left-0 right-0 z-[50] max-h-[72vh] sm:max-h-[48vh] glass-dark rounded-t-[28px] overflow-hidden flex flex-col shadow-[0_-20px_60px_rgba(0,0,0,0.6)]">
      {/* Top glow accent */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-1 rounded-full bg-gradient-to-r from-transparent via-vb-purple to-transparent" />

      {/* Handle + Header */}
      <div className="p-4 pb-3 border-b border-white/[0.06] flex-shrink-0">
        <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-4" />
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span className="text-gradient text-base">Find your song</span>
          </h3>
          <button onClick={toggleSearch} className="pill-btn w-7 h-7 text-sm">✕</button>
        </div>
        <div className="flex gap-2 items-center">
          {/* Gradient search field */}
          <div className="gradient-ring flex-1 rounded-xl">
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04]">
              <span className="text-white/30 text-sm">🔍</span>
              <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Search any song or artist..." className="flex-1 bg-transparent text-white text-sm placeholder-white/25 focus:outline-none" autoFocus />
            </div>
          </div>
          {/* Karaoke toggle */}
          <button onClick={toggleKaraokeMode}
            className={`px-3 py-2.5 rounded-xl text-[10px] font-bold transition-all lift ${karaokeMode ? 'bg-green-500/15 border border-green-500/40 text-green-400 glow-purple' : 'bg-white/[0.04] border border-white/[0.08] text-white/40'}`}
            title={karaokeMode ? 'Karaoke mode ON (instrumental)' : 'Karaoke mode OFF (original)'}>
            {karaokeMode ? '🎤 KTV' : '🎵 Orig'}
          </button>
          <button onClick={handleSearch} className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-vb-purple to-vb-pink text-sm font-bold text-white lift shimmer glow-purple">Go</button>
        </div>
        {/* Quick artists */}
        <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none">
          {['Taylor Swift', 'Ariana Grande', 'Justin Bieber', 'AP Dhillon', 'The Weeknd', 'Bruno Mars'].map(a => (
            <button key={a} onClick={() => { setInput(a); search(a) }}
              className="px-3 py-1.5 rounded-full text-[10px] bg-white/[0.03] border border-white/[0.07] text-white/45 hover:text-white hover:border-vb-purple/40 hover:bg-white/[0.06] whitespace-nowrap flex-shrink-0 transition-all">{a}</button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {isSearching && (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="w-8 h-8 border-2 border-vb-purple/20 border-t-vb-purple rounded-full animate-spin" />
            <p className="text-[11px] text-white/30">Finding tracks...</p>
          </div>
        )}
        {!isSearching && searchResults.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
            <motion.span animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }} className="text-4xl">🎶</motion.span>
            <p className="text-sm text-white/50 font-medium">Search for a song to begin</p>
            <p className="text-[11px] text-white/25">Try a favorite artist or tap a suggestion above</p>
          </div>
        )}
        {!isSearching && searchResults.map((track, i) => (
          <motion.div key={`${track.videoId}-${i}`}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}
            className="flex items-center gap-3 p-2 rounded-2xl hover:bg-white/[0.05] cursor-pointer group transition-colors">
            {/* Preview on hover */}
            <div className="relative w-16 h-11 rounded-xl overflow-hidden flex-shrink-0 bg-white/[0.03] ring-1 ring-white/[0.06] group-hover:ring-vb-purple/40 transition-all"
              onMouseEnter={() => setPreviewId(track.videoId)} onMouseLeave={() => setPreviewId(null)}>
              <img src={track.thumbnail || `https://img.youtube.com/vi/${track.videoId}/default.jpg`} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all">
                <span className="opacity-0 group-hover:opacity-100 text-white text-lg transition-all">▶</span>
              </div>
              {previewId === track.videoId && (
                <iframe src={`https://www.youtube.com/embed/${track.videoId}?autoplay=1&start=30&end=35&controls=0&mute=0`}
                  className="absolute inset-0 w-full h-full" allow="autoplay" />
              )}
            </div>
            <div className="flex-1 min-w-0" onClick={() => handleSelect(track)}>
              <p className="text-[12px] text-white/85 truncate font-medium">{track.title}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="text-[10px] text-white/35 truncate">{track.channel}</p>
                {/karaoke|instrumental/i.test(track.title) && <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 font-bold">KTV</span>}
                {/official/i.test(track.title) && <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/20 font-bold">Official</span>}
                {/cover/i.test(track.title) && <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/20 font-bold">Cover</span>}
                {/live/i.test(track.title) && <span className="text-[7px] px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/20 font-bold">Live</span>}
              </div>
            </div>
            <button onClick={() => handleSelect(track)}
              className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-gradient-to-r from-vb-purple to-vb-pink text-white opacity-0 group-hover:opacity-100 transition-all lift flex-shrink-0">
              {performancePhase === 'performing' ? '+ Queue' : '▶ Play'}
            </button>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// Who's Next — pick the next singer AND their song in one flow
function VoteNextSinger() {
  const { participants, performancePhase, currentSinger, karaokeQueue } = useVybeStore()
  const searchResults = useVybeStore(s => s.searchResults)
  const isSearching = useVybeStore(s => s.isSearching)
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [picked, setPicked] = useState<any | null>(null)  // chosen singer
  const [duet, setDuet] = useState(false)
  const [input, setInput] = useState('')

  useEffect(() => {
    if (performancePhase === 'idle' && currentSinger && karaokeQueue.length === 0) {
      setDismissed(false); setVisible(true); setPicked(null); setDuet(false); setInput('')
      // Longer window since you now pick a song here too
      const timer = setTimeout(() => setVisible(false), 20000)
      return () => clearTimeout(timer)
    } else { setVisible(false) }
  }, [performancePhase, currentSinger, karaokeQueue.length])

  if (!visible || dismissed) return null
  const others = participants.filter(p => p.id !== currentSinger?.id)

  const choosePerson = (p: any, asDuet = false) => {
    playButtonTap()
    setPicked(p); setDuet(asDuet)
    // Set the singer now so the stage + announcement reflect them
    useVybeStore.setState({
      currentSinger: p,
      duetPartner: asDuet ? currentSinger : null,
      participants: useVybeStore.getState().participants.map(x => ({ ...x, role: x.id === p.id ? 'singer' : 'audience' })),
    })
  }

  const runSearch = () => { if (input.trim()) useVybeStore.getState().search(input.trim()) }
  const startWithSong = (track: any) => {
    setVisible(false)
    useVybeStore.getState().playTrack(track)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
      className="absolute bottom-24 left-1/2 -translate-x-1/2 z-[70] w-[340px] max-w-[92vw]">
      <div className="glass-dark rounded-2xl p-4 relative">
        <button onClick={() => setDismissed(true)} className="absolute top-2.5 right-3 text-white/30 hover:text-white text-sm">✕</button>

        {!picked ? (
          <>
            <p className="text-xs text-transparent bg-clip-text bg-gradient-to-r from-vb-purple to-vb-pink font-bold uppercase tracking-wider mb-3 text-center">🎤 Who's Next?</p>
            <div className="space-y-1.5">
              {others.map(p => (
                <div key={p.id} className="flex items-center gap-2">
                  <button onClick={() => choosePerson(p)}
                    className="flex-1 flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-vb-purple/40 transition-all lift">
                    <div className="w-6 h-6 rounded-full ring-1 ring-white/20" style={{ backgroundColor: p.color }} />
                    <span className="text-sm text-white/80 flex-1 text-left">{p.name}</span>
                    <span className="text-[9px] text-white/30">{p.score}pts</span>
                  </button>
                  <button onClick={() => choosePerson(p, true)}
                    className="px-2.5 py-2.5 rounded-xl bg-vb-pink/10 border border-vb-pink/30 text-[9px] text-vb-pink hover:bg-vb-pink/20 transition-all" title="Duet with current singer">
                    👥
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <button onClick={() => setPicked(null)} className="pill-btn w-6 h-6 text-xs">‹</button>
              <div className="w-5 h-5 rounded-full ring-1 ring-white/20" style={{ backgroundColor: picked.color }} />
              <p className="text-sm font-bold text-white flex-1">
                {duet ? `${picked.name} + ${currentSinger?.name}` : picked.name}<span className="text-white/40 font-normal">'s song</span>
              </p>
            </div>
            <div className="flex gap-2 mb-2">
              <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && runSearch()}
                placeholder={`Search a song for ${picked.name}...`} autoFocus
                className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:outline-none focus:border-vb-purple/50" />
              <button onClick={runSearch} className="px-3 py-2 rounded-xl bg-gradient-to-r from-vb-purple to-vb-pink text-sm font-bold text-white lift">Go</button>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1">
              {isSearching && <div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-vb-purple/20 border-t-vb-purple rounded-full animate-spin" /></div>}
              {!isSearching && searchResults.slice(0, 8).map((track, i) => (
                <button key={`${track.videoId}-${i}`} onClick={() => startWithSong(track)}
                  className="w-full flex items-center gap-2 p-1.5 rounded-xl hover:bg-white/[0.05] text-left transition-colors">
                  <img src={track.thumbnail || `https://img.youtube.com/vi/${track.videoId}/default.jpg`} alt="" className="w-11 h-8 rounded object-cover" />
                  <p className="text-[11px] text-white/75 truncate flex-1">{track.title}</p>
                  <span className="text-[9px] text-vb-purple">▶</span>
                </button>
              ))}
              {!isSearching && searchResults.length === 0 && (
                <p className="text-[10px] text-white/30 text-center py-3">Search a song to start {picked.name}'s turn</p>
              )}
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}

// Control Bar + Throwables
function ControlBar() {
  const { micActive, toggleMic, sendReaction, isPlaying, isRecording, toggleRecording, toggleLeaderboard, triggerBeatDrop, beatDrop } = useVybeStore()
  const { throwItem, showThrowables, toggleThrowables } = useRoomStore()

  return (
    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, type: 'spring', damping: 20 }}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 glass-dark rounded-full pl-2 pr-3 py-2 flex items-center gap-1.5 sm:gap-2 max-w-[96vw]">
      {/* HERO MIC */}
      <motion.button onClick={toggleMic} title={micActive ? 'Singing!' : 'Tap to sing!'}
        whileTap={{ scale: 0.9 }}
        className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-all flex-shrink-0 lift ${
          micActive
            ? 'bg-gradient-to-br from-red-500 to-pink-600 glow-red'
            : 'bg-gradient-to-br from-vb-purple to-vb-pink glow-purple'
        }`}>
        {micActive && (
          <motion.span className="absolute inset-0 rounded-full border-2 border-red-400"
            animate={{ scale: [1, 1.4], opacity: [0.7, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />
        )}
        <span className="text-xl sm:text-2xl relative z-10">{micActive ? '🎤' : '🎙️'}</span>
      </motion.button>

      {isPlaying && (
        <div className="flex gap-1 flex-shrink-0">
          {['🔥', '👏', '❤️', '😂', '💀', '🎉'].map((emoji, i) => (
            <motion.button key={emoji} onClick={() => sendReaction(emoji)} whileTap={{ scale: 0.85 }} whileHover={{ scale: 1.2, y: -2 }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/[0.05] border border-white/[0.08] items-center justify-center flex-shrink-0 transition-colors hover:bg-white/[0.1] ${i >= 4 ? 'hidden sm:flex' : 'flex'}`}>
              <span className="text-xs sm:text-sm">{emoji}</span>
            </motion.button>
          ))}
        </div>
      )}

      {isPlaying && <span className="w-px h-7 bg-white/10 mx-0.5 flex-shrink-0" />}

      {/* Throw items */}
      {isPlaying && (
        <motion.button onClick={() => { playButtonTap(); toggleThrowables() }} whileTap={{ scale: 0.9 }}
          className="pill-btn w-8 h-8 sm:w-9 sm:h-9 text-sm flex-shrink-0" title="Throw items">
          🌹
        </motion.button>
      )}
      {/* BEAT DROP trigger */}
      {isPlaying && (
        <motion.button onClick={triggerBeatDrop} disabled={beatDrop !== 'none'} whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }}
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-vb-purple to-vb-pink flex items-center justify-center flex-shrink-0 glow-purple disabled:opacity-40 disabled:scale-100 shimmer"
          title="Trigger the beat drop!">
          <span className="text-sm sm:text-base">💥</span>
        </motion.button>
      )}
      {/* Record + Leaderboard — desktop only (accessible via top bar / stats on mobile) */}
      <motion.button onClick={toggleRecording} whileTap={{ scale: 0.9 }}
        className={`w-8 h-8 rounded-full items-center justify-center flex-shrink-0 transition-all hidden sm:flex ${isRecording ? 'bg-red-500/20 border border-red-500/50 text-red-400' : 'pill-btn'}`} title="Record">
        <span className="text-xs sm:text-sm">{isRecording ? '⏹' : '⏺'}</span>
      </motion.button>
      <motion.button onClick={toggleLeaderboard} whileTap={{ scale: 0.9 }} className="pill-btn w-8 h-8 text-sm flex-shrink-0 hidden sm:flex" title="Leaderboard">🏆</motion.button>

      {/* Throwables popup */}
      {showThrowables && (
        <motion.div initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          className="absolute bottom-[68px] left-1/2 -translate-x-1/2 glass-dark rounded-2xl p-2.5 flex gap-2">
          {THROWABLE_ITEMS.map(item => (
            <motion.button key={item.type} whileHover={{ scale: 1.2, y: -3 }} whileTap={{ scale: 0.85 }}
              onClick={() => { playThrow(); throwItem(item.type as any, 'You'); toggleThrowables() }}
              className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-xl transition-colors hover:bg-white/[0.1]" title={item.label}>
              {item.emoji}
            </motion.button>
          ))}
        </motion.div>
      )}
    </motion.div>
  )
}

// Leaderboard
function Leaderboard() {
  const { participants, showLeaderboard, toggleLeaderboard } = useVybeStore()
  const champions = useVybeStore(s => s.champions)
  if (!showLeaderboard) return null
  const sorted = [...participants].sort((a, b) => b.score - a.score)
  const crownsOf = (name: string) => champions.find(c => c.name === name)?.wins || 0
  const topChampions = [...champions].filter(c => c.wins > 0 || c.tournaments > 0).slice(0, 6)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4" onClick={toggleLeaderboard}>
      <motion.div initial={{ y: 20, scale: 0.95 }} animate={{ y: 0, scale: 1 }} className="glass-dark rounded-3xl p-5 w-full max-w-sm max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-white mb-4 text-center">🏆 Leaderboard</h2>

        {/* Session points */}
        <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">Session Points</p>
        <div className="space-y-2">
          {sorted.map((p, i) => {
            const crowns = crownsOf(p.name)
            return (
              <div key={p.id} className={`flex items-center gap-3 p-3 rounded-xl ${i === 0 ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-white/[0.03] border border-white/[0.05]'}`}>
                <span className="text-lg w-6 text-center">{['👑', '🥈', '🥉'][i] || `${i + 1}`}</span>
                <div className="w-6 h-6 rounded-full ring-1 ring-white/15" style={{ backgroundColor: p.color }} />
                <div className="flex-1">
                  <p className="text-sm text-white/80">{p.name}{p.id === 'me' && <span className="text-white/30"> (you)</span>}</p>
                  <p className="text-[9px] text-white/30">{p.songsPerformed} songs{crowns > 0 && ` · 👑 ${crowns}`}</p>
                </div>
                <p className="text-sm font-bold text-white">{p.score}</p>
              </div>
            )
          })}
        </div>

        {/* Tonight's champions — persistent tournament wins */}
        {topChampions.length > 0 && (
          <>
            <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mt-5 mb-2">🏆 Tonight's Champions</p>
            <div className="space-y-1.5">
              {topChampions.map((c) => (
                <div key={c.name} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                  <span className="text-sm w-6 text-center">{c.wins > 0 ? '👑' : '🎤'}</span>
                  <span className="text-sm text-white/80 flex-1">{c.name}</span>
                  <span className="text-[10px] text-white/40">best {c.bestScore}%</span>
                  <span className="text-xs font-black text-yellow-400 w-10 text-right">{c.wins} win{c.wins === 1 ? '' : 's'}</span>
                </div>
              ))}
            </div>
            <p className="text-[9px] text-white/25 mt-2 text-center">Crowns earned across tonight's tournaments</p>
          </>
        )}

        <button onClick={toggleLeaderboard} className="w-full mt-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs text-white/50 lift">Close</button>
      </motion.div>
    </motion.div>
  )
}

// Turn Order Setup — set order THEN pick songs for each person
function TurnOrderSetup() {
  const { showTurnSetup, participants, setupPhase, turnSongs, searchResults, isSearching } = useVybeStore()
  const [order, setOrder] = useState<string[]>([])
  const [currentPicker, setCurrentPicker] = useState(0) // which person is picking their song
  const [searchInput, setSearchInput] = useState('')

  // When the setup opens, seed the order from the REAL people currently present
  useEffect(() => {
    if (showTurnSetup && setupPhase === 'order') {
      setOrder(useVybeStore.getState().participants.map(p => p.id))
      setCurrentPicker(0)
    }
  }, [showTurnSetup, setupPhase])

  if (!showTurnSetup) return null

  const moveUp = (idx: number) => {
    if (idx === 0) return
    const n = [...order]; [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; setOrder(n)
  }
  const moveDown = (idx: number) => {
    if (idx === order.length - 1) return
    const n = [...order]; [n[idx], n[idx + 1]] = [n[idx + 1], n[idx]]; setOrder(n)
  }
  const shuffle = () => setOrder([...order].sort(() => Math.random() - 0.5))

  const confirmOrder = () => {
    useVybeStore.setState({ turnOrder: order, setupPhase: 'songs' })
  }

  const handleSearch = () => {
    if (searchInput.trim()) useVybeStore.getState().search(searchInput.trim())
  }

  const pickSong = (track: any) => {
    const id = order[currentPicker]
    const newSongs = { ...turnSongs, [id]: track }
    useVybeStore.setState({ turnSongs: newSongs })
    // Move to next person or finish
    if (currentPicker < order.length - 1) {
      setCurrentPicker(currentPicker + 1)
      setSearchInput('')
      useVybeStore.setState({ searchResults: [] })
    } else {
      // All picked — ready to start
      useVybeStore.setState({ setupPhase: 'ready' })
    }
  }

  const startKaraoke = () => {
    const firstSinger = participants.find(p => p.id === order[0])
    const firstSong = turnSongs[order[0]]
    useVybeStore.setState({
      turnOrder: order, currentTurnIndex: 0, showTurnSetup: false,
      currentSinger: firstSinger || participants[0],
    })
    if (firstSong) useVybeStore.getState().playTrack(firstSong)
  }

  const currentPickerParticipant = participants.find(p => p.id === order[currentPicker])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
        className="bg-[#0c0c1a] border border-vb-purple/30 rounded-3xl p-6 w-[400px] max-h-[85vh] overflow-y-auto shadow-2xl">

        {/* === PHASE 1: Set Order === */}
        {setupPhase === 'order' && <>
          <div className="text-center mb-5">
            <span className="text-4xl block mb-2">🎤</span>
            <h2 className="text-xl font-bold text-white">Set Turn Order</h2>
            <p className="text-[11px] text-white/40 mt-1">Who sings first?</p>
          </div>
          <div className="space-y-2 mb-5">
            {order.map((id, idx) => {
              const p = participants.find(x => x.id === id)
              if (!p) return null
              return (
                <div key={id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                  <span className="w-7 h-7 rounded-full bg-vb-purple/20 border border-vb-purple/30 flex items-center justify-center text-sm font-bold text-vb-purple">{idx + 1}</span>
                  <div className="w-5 h-5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="flex-1 text-sm text-white/80">{p.name}</span>
                  <button onClick={() => moveUp(idx)} disabled={idx === 0} className="w-6 h-6 rounded bg-white/[0.05] text-white/40 text-xs disabled:opacity-20">▲</button>
                  <button onClick={() => moveDown(idx)} disabled={idx === order.length - 1} className="w-6 h-6 rounded bg-white/[0.05] text-white/40 text-xs disabled:opacity-20">▼</button>
                </div>
              )
            })}
          </div>
          <div className="flex gap-3">
            <button onClick={shuffle} className="flex-1 py-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-sm text-white/60">🎲 Shuffle</button>
            <button onClick={confirmOrder} className="flex-1 py-3 rounded-xl bg-vb-purple text-white font-bold text-sm">Next: Pick Songs →</button>
          </div>
        </>}

        {/* === PHASE 2: Pick Songs === */}
        {setupPhase === 'songs' && <>
          <div className="text-center mb-4">
            <span className="text-3xl block mb-2">🎵</span>
            <h2 className="text-lg font-bold text-white">Pick Songs</h2>
            <p className="text-[11px] text-white/40">
              <span className="text-vb-purple font-semibold">{currentPickerParticipant?.name}</span>'s turn to pick ({currentPicker + 1}/{order.length})
            </p>
          </div>

          {/* Search */}
          <div className="flex gap-2 mb-3">
            <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder={`Search a song for ${currentPickerParticipant?.name}...`}
              className="flex-1 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:outline-none" />
            <button onClick={handleSearch} className="px-4 py-2.5 rounded-xl bg-vb-purple/80 text-sm font-semibold">Go</button>
          </div>

          {/* Results */}
          {isSearching && <div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-vb-purple/20 border-t-vb-purple rounded-full animate-spin" /></div>}
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {searchResults.map((track, i) => (
              <button key={`${track.videoId}-${i}`} onClick={() => pickSong(track)}
                className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-vb-purple/10 text-left transition-all">
                <img src={track.thumbnail || `https://img.youtube.com/vi/${track.videoId}/default.jpg`} alt="" className="w-12 h-9 rounded object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white/80 truncate">{track.title}</p>
                  <p className="text-[9px] text-white/30 truncate">{track.channel}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Already picked */}
          {Object.keys(turnSongs).length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/[0.06]">
              <p className="text-[9px] text-white/30 mb-1.5">Lineup so far:</p>
              {order.slice(0, currentPicker).map(id => {
                const p = participants.find(x => x.id === id)
                const song = turnSongs[id]
                return song ? (
                  <div key={id} className="flex items-center gap-2 text-[10px] py-0.5">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p?.color }} />
                    <span className="text-white/50">{p?.name}:</span>
                    <span className="text-white/70 truncate flex-1">{song.title}</span>
                  </div>
                ) : null
              })}
            </div>
          )}
        </>}

        {/* === PHASE 3: Ready === */}
        {setupPhase === 'ready' && <>
          <div className="text-center mb-5">
            <span className="text-5xl block mb-3">🎶</span>
            <h2 className="text-xl font-bold text-white">All Set!</h2>
            <p className="text-[11px] text-white/40 mt-1">Everyone has their song. Let's go!</p>
          </div>
          <div className="space-y-1.5 mb-5">
            {order.map((id, idx) => {
              const p = participants.find(x => x.id === id)
              const song = turnSongs[id]
              return (
                <div key={id} className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03]">
                  <span className="text-sm font-bold text-vb-purple w-5">{idx + 1}</span>
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p?.color }} />
                  <span className="text-[11px] text-white/70 w-16">{p?.name}</span>
                  <span className="text-[10px] text-white/40 truncate flex-1">{song?.title || 'No song'}</span>
                </div>
              )
            })}
          </div>
          <button onClick={startKaraoke}
            className="w-full py-4 rounded-xl bg-vb-purple text-white font-bold text-base hover:bg-vb-purple/90 transition-all active:scale-[0.97]">
            🎤 Start Karaoke!
          </button>
        </>}
      </motion.div>
    </motion.div>
  )
}

// Live Chat Panel
function ChatPanel() {
  const { chatMessages, showChat } = useVybeStore()
  const [msg, setMsg] = useState('')

  if (!showChat) return null

  const send = () => {
    if (!msg.trim()) return
    const newMsg = { id: Math.random().toString(36).substr(2, 6), name: 'You', text: msg.trim(), time: Date.now() }
    useVybeStore.setState({ chatMessages: [...chatMessages, newMsg] })
    setMsg('')
    // Simulate audience response (references current song)
    setTimeout(() => {
      const songTitle = useVybeStore.getState().currentTrack?.title?.split('(')[0]?.split('|')[0]?.trim() || 'this'
      const responses = [
        '🔥🔥🔥', 'Slayyy!', `Omg ${songTitle} is so good!`, 'Lol 😂', 'Go go go!',
        `This part of ${songTitle} hits different`, '👏👏', 'Encore!!',
        'Your voice tho 🎤', `${songTitle} was a great pick!`, 'Vibing so hard rn',
        'Main character energy fr', '🤩🤩', 'No wayyy that was so good',
      ]
      const name = ['Arun', 'Priya', 'Dev', 'Meera'][Math.floor(Math.random() * 4)]
      const reply = { id: Math.random().toString(36).substr(2, 6), name: `🤖 ${name}`, text: responses[Math.floor(Math.random() * responses.length)], time: Date.now() }
      useVybeStore.setState({ chatMessages: [...useVybeStore.getState().chatMessages, reply] })
    }, 1000 + Math.random() * 2000)
  }

  return (
    <motion.div initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
      className="absolute top-14 left-3 bottom-20 w-64 z-30 bg-black/70 backdrop-blur-xl border border-white/[0.08] rounded-2xl hidden sm:flex flex-col overflow-hidden">
      <div className="p-3 border-b border-white/[0.06] flex items-center justify-between">
        <span className="text-[11px] font-semibold text-white/70">💬 Chat</span>
        <button onClick={() => useVybeStore.setState({ showChat: false })} className="text-white/30 text-sm">×</button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {chatMessages.slice(-20).map(m => (
          <div key={m.id} className="text-[10px]">
            <span className="text-vb-purple font-semibold">{m.name}: </span>
            <span className="text-white/70">{m.text}</span>
          </div>
        ))}
      </div>
      <div className="p-2 border-t border-white/[0.06] flex gap-1.5">
        <input type="text" value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Say something..." className="flex-1 px-2 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-white text-[10px] placeholder-white/20 focus:outline-none" />
        <button onClick={send} className="px-2 py-1.5 rounded-lg bg-vb-purple/60 text-[9px] font-semibold">Send</button>
      </div>
    </motion.div>
  )
}

// Dance Buttons — audience can trigger dance moves
function DanceButtons() {
  const { isPlaying } = useVybeStore()
  if (!isPlaying) return null

  const dances = [
    { id: 'wave', emoji: '👋', label: 'Wave' },
    { id: 'jump', emoji: '🦘', label: 'Jump' },
    { id: 'clap', emoji: '👏', label: 'Clap' },
    { id: 'spin', emoji: '💫', label: 'Spin' },
  ]

  const triggerDance = (dance: string) => {
    useVybeStore.setState({ audienceDance: dance })
    playDance(dance)
    setTimeout(() => {
      // Only clear if this dance is still the active one (avoid clobbering a newer dance)
      if (useVybeStore.getState().audienceDance === dance) useVybeStore.setState({ audienceDance: 'none' })
    }, 2000)
  }

  return (
    <div className="absolute top-1/2 -translate-y-1/2 right-3 z-30 hidden sm:flex flex-col gap-2">
      {dances.map(d => (
        <button key={d.id} onClick={() => triggerDance(d.id)}
          className="w-10 h-10 rounded-xl bg-black/50 backdrop-blur border border-white/[0.1] flex items-center justify-center text-lg hover:scale-110 hover:border-vb-purple/40 transition-all active:scale-90"
          title={d.label}>
          {d.emoji}
        </button>
      ))}
    </div>
  )
}

// Guided Tour — walks users through features on first visit
function GuidedTour() {
  const [step, setStep] = useState(0)
  const [show, setShow] = useState(() => !sessionStorage.getItem('vybe_tour_done'))

  if (!show) return null

  const steps = [
    { icon: '🔍', title: 'Search Songs', desc: 'Click the search button to find any song. Toggle 🎤 KTV for karaoke versions without vocals.', position: 'top-right' },
    { icon: '🎙️', title: 'Sing Along', desc: 'Hit the big mic button to sing! Your voice plays over the music and your avatar lip-syncs to your voice.', position: 'bottom-center' },
    { icon: '🌹', title: 'Throw Items', desc: 'Tap the rose button to throw roses, crowns, or tomatoes at the singer on stage!', position: 'bottom-center' },
    { icon: '🎨', title: 'Room Themes', desc: 'Change the entire room vibe — Beach Bonfire, Space Station, Rooftop, Arcade, or Neon Club.', position: 'top-right' },
    { icon: '🚪', title: 'Invite Friends', desc: 'Create a room, get a code, share it. Friends join and you take turns singing together!', position: 'top-right' },
    { icon: '🎬', title: 'End & Vote', desc: 'When a performance ends, rate it 1-5 stars. 90%+ triggers confetti! Then pick who sings next.', position: 'top-left' },
    { icon: '🏆', title: 'Leaderboard', desc: 'See who has the highest score across all performances tonight.', position: 'bottom-center' },
    { icon: '📜', title: 'Song History', desc: "View tonight's setlist and add any song to your Spotify with one tap.", position: 'top-right' },
  ]

  const current = steps[step]

  const handleNext = () => {
    if (step < steps.length - 1) setStep(step + 1)
    else { setShow(false); sessionStorage.setItem('vybe_tour_done', 'true') }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div key={step} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        className="bg-[#0c0c1a] border border-vb-purple/30 rounded-3xl p-7 w-[360px] text-center shadow-2xl shadow-vb-purple/20">
        {/* Progress */}
        <div className="flex justify-center gap-1.5 mb-5">
          {steps.map((_, i) => (
            <div key={i} className={`w-2.5 h-2.5 rounded-full transition-all ${i === step ? 'bg-vb-purple scale-125' : i < step ? 'bg-vb-purple/40' : 'bg-white/10'}`} />
          ))}
        </div>

        <span className="text-5xl block mb-4">{current.icon}</span>
        <h3 className="text-xl font-bold text-white mb-2">{current.title}</h3>
        <p className="text-sm text-white/50 leading-relaxed mb-6">{current.desc}</p>

        <div className="flex gap-3">
          <button onClick={() => { setShow(false); sessionStorage.setItem('vybe_tour_done', 'true') }}
            className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/40 text-sm hover:text-white/60 transition-all">
            Skip
          </button>
          <button onClick={handleNext}
            className="flex-1 py-2.5 rounded-xl bg-vb-purple/80 text-white text-sm font-semibold hover:bg-vb-purple transition-all">
            {step < steps.length - 1 ? `Next (${step + 1}/${steps.length})` : "Let's go!"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Cinematic DOM overlays — bloom pulses, energy vignette, beat flash, film grain
function CinematicOverlays() {
  const { isPlaying, crowdEnergy, beatDropZoom, micLevel, micActive, performancePhase } = useVybeStore()

  return (
    <div className="absolute inset-0 z-[15] pointer-events-none overflow-hidden">
      {/* Energy-reactive vignette — deepens as crowd heats up */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: isPlaying ? 0.4 + (crowdEnergy / 100) * 0.4 : 0.3,
          background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)',
        }}
      />

      {/* Color-wash tint that pulses with crowd energy */}
      {isPlaying && (
        <motion.div
          className="absolute inset-0 mix-blend-screen"
          animate={{ opacity: [0.02, 0.08 + (crowdEnergy / 100) * 0.1, 0.02] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ background: 'radial-gradient(circle at 50% 70%, rgba(139,92,246,0.4), transparent 60%)' }}
        />
      )}

      {/* Beat-drop white flash */}
      <AnimatePresence>
        {beatDropZoom && (
          <motion.div
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 bg-white mix-blend-overlay"
          />
        )}
      </AnimatePresence>

      {/* Mic-reactive lens flare / bloom at bottom-center (singer spot) */}
      {isPlaying && micActive && (
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] mix-blend-screen transition-transform duration-100"
          style={{
            transform: `translateX(-50%) scale(${0.6 + micLevel * 0.8})`,
            background: 'radial-gradient(circle at 50% 100%, rgba(236,72,153,0.35), rgba(139,92,246,0.15) 40%, transparent 70%)',
            opacity: 0.3 + micLevel * 0.6,
          }}
        />
      )}

      {/* Celebration golden wash */}
      {performancePhase === 'celebrating' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.35, 0.15] }}
          transition={{ duration: 1 }}
          className="absolute inset-0 mix-blend-screen"
          style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,215,0,0.5), transparent 60%)' }}
        />
      )}

      {/* Subtle film grain */}
      <div
        className="absolute inset-0 opacity-[0.04] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}

// BEAT DROP overlay — freeze/desaturate charge then shockwave explosion
function BeatDropOverlay() {
  const beatDrop = useVybeStore(s => s.beatDrop)
  if (beatDrop === 'none') return null

  return (
    <div className="absolute inset-0 z-[90] pointer-events-none flex items-center justify-center overflow-hidden">
      {beatDrop === 'charging' && (
        <>
          {/* Desaturate + darken build-up */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/40 backdrop-grayscale backdrop-brightness-75"
            style={{ backdropFilter: 'grayscale(0.8) brightness(0.7)' }}
          />
          {/* Charging text */}
          <motion.p
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.5, 1.1, 1], opacity: 1, letterSpacing: ['0em', '0.5em'] }}
            transition={{ duration: 0.6 }}
            className="relative text-2xl sm:text-4xl font-black text-white/80 uppercase tracking-[0.4em]"
          >
            Drop incoming
          </motion.p>
        </>
      )}

      {beatDrop === 'drop' && (
        <>
          {/* Shockwave rings */}
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              initial={{ scale: 0, opacity: 0.8 }}
              animate={{ scale: 4, opacity: 0 }}
              transition={{ duration: 1, delay: i * 0.12, ease: 'easeOut' }}
              className="absolute w-40 h-40 rounded-full border-4 border-vb-purple"
            />
          ))}
          {/* Flash */}
          <motion.div
            initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-white"
          />
          {/* DROP text */}
          <motion.p
            initial={{ scale: 3, opacity: 0 }}
            animate={{ scale: [3, 1, 1.1], opacity: [0, 1, 1] }}
            transition={{ duration: 0.5 }}
            className="relative text-6xl sm:text-9xl font-black text-white"
            style={{ textShadow: '0 0 60px rgba(139,92,246,1), 0 0 120px rgba(236,72,153,0.8)' }}
          >
            🔥 DROP 🔥
          </motion.p>
        </>
      )}
    </div>
  )
}

// CROWD CHANT subtitles — bouncing text during high energy
function CrowdChant() {
  const chant = useVybeStore(s => s.crowdChant)
  if (!chant) return null
  return (
    <motion.div
      key={chant}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="absolute bottom-52 left-1/2 -translate-x-1/2 z-[62] pointer-events-none"
    >
      <motion.p
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="text-xl sm:text-3xl font-black text-white/90 uppercase tracking-widest"
        style={{ textShadow: '0 0 24px rgba(236,72,153,0.8), 0 2px 6px rgba(0,0,0,0.9)' }}
      >
        {chant}
      </motion.p>
    </motion.div>
  )
}

// SHAREABLE PERFORMANCE CARD — post-song modal with copy/share
function PerformanceCard() {
  const { showPerformanceCard, lastPerformance, closePerformanceCard } = useVybeStore()
  const [copied, setCopied] = useState(false)
  if (!showPerformanceCard || !lastPerformance) return null

  const { song, artist, score, singer, color, vibePoints, coverage, pitch, rhythm, hadLyrics, duet } = lastPerformance
  const grade = score >= 95 ? 'LEGENDARY 👑' : score >= 90 ? 'ICONIC 🔥' : score >= 70 ? 'GREAT 🌟' : score >= 50 ? 'SOLID 👍' : 'BRAVE 😅'

  const breakdown = [
    { label: 'Coverage', desc: 'How much you sang', val: coverage, max: 40 },
    { label: 'Tonality', desc: 'Clear, steady pitch', val: pitch, max: 40 },
    { label: hadLyrics ? 'Rhythm' : 'Streak', desc: hadLyrics ? 'On the lyric lines' : 'Longest run', val: rhythm, max: 20 },
  ]

  const shareText = `🎤 I just scored ${score}% singing "${song}" on VYBE!\n${grade} · ${vibePoints} vibe points\nCome sing with me 🎶`

  const handleCopy = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My VYBE Performance', text: shareText })
      } else {
        await navigator.clipboard.writeText(shareText)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      try { await navigator.clipboard.writeText(shareText); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[130] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
      onClick={closePerformanceCard}>
      <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }}
        className="relative w-[330px] rounded-3xl overflow-hidden border border-white/[0.12] shadow-2xl"
        style={{ background: `linear-gradient(160deg, ${color}22, #0a0a14 55%)` }}
        onClick={e => e.stopPropagation()}>

        {/* Glow header */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-[70px]" style={{ background: color, opacity: 0.5 }} />

        <div className="relative p-7 text-center">
          <p className="text-[10px] text-white/40 uppercase tracking-[0.3em] mb-4">VYBE · Performance</p>

          {/* Avatar orb */}
          <div className="w-20 h-20 mx-auto rounded-full mb-4 flex items-center justify-center text-3xl border-2"
            style={{ background: `${color}22`, borderColor: `${color}88`, boxShadow: `0 0 40px ${color}66` }}>
            🎤
          </div>

          <p className="text-lg font-bold text-white truncate">{song}</p>
          <p className="text-[11px] text-white/40 mb-5 truncate">{artist}</p>

          {/* Big score */}
          <p className="text-7xl font-black text-white leading-none" style={{ textShadow: `0 0 40px ${color}` }}>{score}<span className="text-2xl">%</span></p>
          <p className="text-sm font-bold mt-2 mb-4" style={{ color }}>{grade}</p>

          {/* Score breakdown — why you got this score */}
          <div className="space-y-2 mb-5 text-left">
            {breakdown.map(b => {
              const pct = Math.round((b.val / b.max) * 100)
              return (
                <div key={b.label}>
                  <div className="flex items-baseline justify-between mb-0.5">
                    <span className="text-[10px] text-white/70 font-semibold">{b.label} <span className="text-white/30 font-normal">· {b.desc}</span></span>
                    <span className="text-[10px] text-white/50 font-mono">{Math.round(b.val)}/{b.max}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, delay: 0.2 }}
                      className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${color}, #ec4899)` }} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Duet showdown — per-singer scores */}
          {duet && (
            <div className="mb-4">
              <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">🎤 Duet Showdown</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: duet.aName, c: duet.aColor, sc: duet.aScore, win: duet.winner === 'A' },
                  { name: duet.bName, c: duet.bColor, sc: duet.bScore, win: duet.winner === 'B' },
                ].map((p, i) => (
                  <div key={i} className="rounded-xl p-3 border relative overflow-hidden"
                    style={{ background: `${p.c}18`, borderColor: p.win ? p.c : 'rgba(255,255,255,0.08)' }}>
                    {p.win && <span className="absolute top-1 right-1.5 text-xs">👑</span>}
                    <div className="w-5 h-5 rounded-full mx-auto mb-1 ring-1 ring-white/20" style={{ backgroundColor: p.c }} />
                    <p className="text-[10px] text-white/70 truncate text-center">{p.name}</p>
                    <p className="text-2xl font-black text-center" style={{ color: p.c }}>{p.sc}<span className="text-xs">%</span></p>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-center text-white/50 mt-2">
                {duet.winner === 'tie' ? "It's a tie — you both crushed it!" : `${duet.winner === 'A' ? duet.aName : duet.bName} takes the crown 👑`}
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] p-3">
              <p className="text-xl font-black text-white">{vibePoints}</p>
              <p className="text-[8px] text-white/40 uppercase tracking-wider">Vibe Points</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] p-3">
              <p className="text-xl font-black text-white truncate">{singer}</p>
              <p className="text-[8px] text-white/40 uppercase tracking-wider">Performer</p>
            </div>
          </div>

          {/* Actions */}
          <button onClick={handleCopy}
            className="w-full mt-5 py-3 rounded-xl text-white font-bold text-sm active:scale-[0.97] transition-all"
            style={{ background: `linear-gradient(90deg, ${color}, #ec4899)` }}>
            {copied ? '✓ Copied!' : '📤 Share My Score'}
          </button>
          <button onClick={closePerformanceCard} className="w-full mt-2 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white/50">
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Music controls — restart song + backing-track volume (during a performance)
function MusicControls() {
  const currentTrack = useVybeStore(s => s.currentTrack)
  const performancePhase = useVybeStore(s => s.performancePhase)
  const musicVolume = useVybeStore(s => s.musicVolume)
  const micActive = useVybeStore(s => s.micActive)
  const setMusicVolume = useVybeStore(s => s.setMusicVolume)
  const restartSong = useVybeStore(s => s.restartSong)
  const vocalFx = useVybeStore(s => s.vocalFx)
  const monitorOn = useVybeStore(s => s.monitorOn)
  const setVocalFx = useVybeStore(s => s.setVocalFx)
  const toggleMonitor = useVybeStore(s => s.toggleMonitor)
  const laserMode = useVybeStore(s => s.laserMode)
  const laserShowActive = useVybeStore(s => s.laserShowActive)
  const setLaserMode = useVybeStore(s => s.setLaserMode)
  const toggleLaserShow = useVybeStore(s => s.toggleLaserShow)
  const [open, setOpen] = useState<'none' | 'music' | 'vocal' | 'laser'>('none')
  const [confirmRestart, setConfirmRestart] = useState(false)

  useEffect(() => {
    if (!confirmRestart) return
    const t = setTimeout(() => setConfirmRestart(false), 2500)
    return () => clearTimeout(t)
  }, [confirmRestart])

  if (!currentTrack || performancePhase !== 'performing') return null

  const handleRestart = () => {
    if (confirmRestart) { restartSong(); setConfirmRestart(false) }
    else { playButtonTap(); setConfirmRestart(true) }
  }
  const toggle = (p: 'music' | 'vocal' | 'laser') => { playButtonTap(); setOpen(o => o === p ? 'none' : p) }

  const fxModes: { id: 'dry' | 'reverb' | 'echo' | 'arena'; label: string }[] = [
    { id: 'dry', label: 'Dry' }, { id: 'reverb', label: 'Reverb' }, { id: 'echo', label: 'Echo' }, { id: 'arena', label: 'Arena' },
  ]
  const laserModes: { id: 'sweep' | 'strobe' | 'rave' | 'chase'; label: string; icon: string }[] = [
    { id: 'sweep', label: 'Sweep', icon: '🌈' }, { id: 'strobe', label: 'Strobe', icon: '⚡' },
    { id: 'rave', label: 'Rave', icon: '🔥' }, { id: 'chase', label: 'Chase', icon: '✨' },
  ]

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2">
      <div className="glass-dark rounded-full px-2 py-1.5 flex items-center gap-1">
        <button onClick={handleRestart} title="Restart song"
          className={`rounded-full h-8 flex items-center justify-center text-xs font-semibold transition-all ${confirmRestart ? 'px-3 bg-red-500/20 border border-red-500/40 text-red-300' : 'pill-btn w-8 text-sm'}`}>
          {confirmRestart ? 'Restart?' : '↺'}
        </button>
        <button onClick={() => toggle('music')} title="Music volume"
          className={`w-8 h-8 rounded-full text-sm transition-all ${open === 'music' ? 'bg-vb-purple/25 border border-vb-purple/40' : 'pill-btn'}`}>{musicVolume === 0 ? '🔇' : '🔊'}</button>
        <button onClick={() => toggle('vocal')} title="Vocal FX (Live Vocals)"
          className={`w-8 h-8 rounded-full text-sm transition-all ${open === 'vocal' ? 'bg-vb-pink/25 border border-vb-pink/40' : 'pill-btn'}`}>🎙️</button>
        <button onClick={() => toggle('laser')} title="Laser Show"
          className={`w-8 h-8 rounded-full text-sm transition-all ${laserShowActive ? 'bg-gradient-to-br from-vb-purple to-vb-pink glow-purple' : open === 'laser' ? 'bg-white/10' : 'pill-btn'}`}>🎆</button>
      </div>

      <AnimatePresence mode="wait">
        {open === 'music' && (
          <motion.div key="music" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass-dark rounded-2xl px-4 py-3 w-60">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-white/60 font-semibold">🎵 Backing track</span>
              <span className="text-[10px] text-white/40 font-mono">{musicVolume}%</span>
            </div>
            <input type="range" min={0} max={100} value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))} className="w-full accent-vb-purple cursor-pointer" />
            {micActive && <p className="text-[8px] text-green-400 mt-1.5 flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-green-400 animate-pulse" /> Auto-lowered so your voice leads</p>}
          </motion.div>
        )}

        {open === 'vocal' && (
          <motion.div key="vocal" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass-dark rounded-2xl px-4 py-3 w-64">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-white/60 font-semibold">🎙️ Live Vocals</span>
              <button onClick={toggleMonitor}
                className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${monitorOn ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-white/[0.06] text-white/40 border border-white/[0.1]'}`}>
                {monitorOn ? '🔊 Hearing you' : '🔇 Monitor off'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {fxModes.map(f => (
                <button key={f.id} onClick={() => setVocalFx(f.id)}
                  className={`py-2 rounded-lg text-[10px] font-semibold transition-all ${vocalFx === f.id ? 'bg-vb-pink/20 border border-vb-pink/40 text-vb-pink' : 'bg-white/[0.04] border border-white/[0.08] text-white/50'}`}>
                  {f.label}
                </button>
              ))}
            </div>
            {!micActive && <p className="text-[8px] text-white/35 mt-2">Tap the 🎤 mic to hear your processed voice</p>}
          </motion.div>
        )}

        {open === 'laser' && (
          <motion.div key="laser" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass-dark rounded-2xl px-4 py-3 w-64">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-white/60 font-semibold">🎆 Laser Show</span>
              <button onClick={toggleLaserShow}
                className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${laserShowActive ? 'bg-vb-purple/20 text-vb-purple border border-vb-purple/40' : 'bg-white/[0.06] text-white/40 border border-white/[0.1]'}`}>
                {laserShowActive ? '● Live' : '○ Off'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {laserModes.map(m => (
                <button key={m.id} onClick={() => setLaserMode(m.id)}
                  className={`py-2 rounded-lg text-center transition-all ${laserShowActive && laserMode === m.id ? 'bg-vb-purple/20 border border-vb-purple/40' : 'bg-white/[0.04] border border-white/[0.08]'}`}>
                  <span className="text-sm block">{m.icon}</span>
                  <span className="text-[8px] text-white/50">{m.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ===== COMPETE: setup panel — pick the lineup, start the tournament =====
function CompeteSetup() {
  const showCompeteSetup = useVybeStore(s => s.showCompeteSetup)
  const participants = useVybeStore(s => s.participants)
  const isMultiplayer = useVybeStore(s => s.isMultiplayer)
  const startCompetition = useVybeStore(s => s.startCompetition)
  const addLocalPlayer = useVybeStore(s => s.addLocalPlayer)
  const [order, setOrder] = useState<string[]>([])
  const [newPlayer, setNewPlayer] = useState('')

  useEffect(() => {
    if (showCompeteSetup) setOrder(useVybeStore.getState().participants.map(p => p.id))
  }, [showCompeteSetup])

  if (!showCompeteSetup) return null

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= order.length) return
    const n = [...order]; [n[i], n[j]] = [n[j], n[i]]; setOrder(n)
  }
  const shuffle = () => setOrder([...order].sort(() => Math.random() - 0.5))

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={() => useVybeStore.setState({ showCompeteSetup: false })}>
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="glass-dark rounded-3xl p-6 w-[360px]" onClick={e => e.stopPropagation()}>
        <div className="text-center mb-3">
          <span className="text-4xl block mb-2">🏆</span>
          <h2 className="text-xl font-bold text-white">Compete</h2>
          <p className="text-[11px] text-white/40 mt-1">Everyone sings a round. Highest score wins the crown.</p>
        </div>

        {/* Honest mode badge — synced across devices vs single-device pass-the-mic */}
        <div className="flex justify-center mb-4">
          {isMultiplayer ? (
            <span className="text-[9px] px-2.5 py-1 rounded-full bg-green-500/15 text-green-400 border border-green-500/25 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Synced · each device scores its own singer
            </span>
          ) : (
            <span className="text-[9px] px-2.5 py-1 rounded-full bg-white/[0.06] text-white/50 border border-white/[0.1] font-medium">
              🎤 Single device · pass the mic each round
            </span>
          )}
        </div>

        {/* Single-device: let the host add local pass-the-mic players */}
        {!isMultiplayer && (
          <div className="flex gap-2 mb-3">
            <input value={newPlayer} onChange={e => setNewPlayer(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { addLocalPlayer(newPlayer); setNewPlayer('') } }}
              placeholder="Add a singer's name…" maxLength={20}
              className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:outline-none focus:border-vb-purple/50" />
            <button onClick={() => { addLocalPlayer(newPlayer); setNewPlayer('') }}
              className="px-4 py-2 rounded-xl bg-white/[0.06] border border-white/[0.1] text-sm text-white/80 font-semibold lift">+ Add</button>
          </div>
        )}

        {participants.length < 2 ? (
          <div className="text-center py-4">
            <p className="text-sm text-white/60 mb-1">Add at least one more singer.</p>
            <p className="text-[11px] text-white/35">{isMultiplayer ? 'Wait for a friend to join with the room code.' : 'Type a name above to add a pass-the-mic player.'}</p>
          </div>
        ) : (
          <>
            <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">Order</p>
            <div className="space-y-1.5 mb-4">
              {order.map((id, i) => {
                const p = participants.find(x => x.id === id)
                if (!p) return null
                return (
                  <div key={id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                    <span className="w-6 h-6 rounded-full bg-vb-purple/20 border border-vb-purple/30 flex items-center justify-center text-xs font-bold text-vb-purple">{i + 1}</span>
                    <div className="w-5 h-5 rounded-full ring-1 ring-white/15" style={{ backgroundColor: p.color }} />
                    <span className="text-sm text-white/85 flex-1">{p.name}{p.id === 'me' && <span className="text-white/30"> (you)</span>}</span>
                    <button onClick={() => move(i, -1)} disabled={i === 0} className="pill-btn w-6 h-6 text-xs disabled:opacity-20">▲</button>
                    <button onClick={() => move(i, 1)} disabled={i === order.length - 1} className="pill-btn w-6 h-6 text-xs disabled:opacity-20">▼</button>
                  </div>
                )
              })}
            </div>
            <div className="flex gap-2">
              <button onClick={shuffle} className="flex-1 py-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-sm text-white/60 lift">🎲 Shuffle</button>
              <button onClick={() => startCompetition(order)} className="flex-[2] py-3 rounded-xl bg-gradient-to-r from-vb-purple to-vb-pink text-white font-bold text-sm lift shimmer glow-purple">Start Tournament 🏆</button>
            </div>
          </>
        )}
        <button onClick={() => useVybeStore.setState({ showCompeteSetup: false })} className="w-full mt-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-white/40">Cancel</button>
      </motion.div>
    </motion.div>
  )
}

// ===== COMPETE: live scoreboard shown during the tournament =====
function CompeteScoreboard() {
  const competeActive = useVybeStore(s => s.competeActive)
  const competeRound = useVybeStore(s => s.competeRound)
  const competeTotalRounds = useVybeStore(s => s.competeTotalRounds)
  const competeScores = useVybeStore(s => s.competeScores)
  const showResults = useVybeStore(s => s.showCompeteResults)
  if (!competeActive || showResults) return null

  const nowSingingId = useVybeStore.getState().competeOrder[competeRound - 1]

  return (
    <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
      className="absolute top-40 right-4 z-30 w-44">
      <div className="glass rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] text-transparent bg-clip-text bg-gradient-to-r from-vb-purple to-vb-pink uppercase tracking-wider font-bold">🏆 Compete</span>
          <span className="text-[9px] text-white/40 font-mono">R{competeRound}/{competeTotalRounds}</span>
        </div>
        <div className="space-y-1">
          {[...competeScores].sort((a, b) => b.score - a.score).map(s => (
            <div key={s.id} className={`flex items-center gap-2 px-1.5 py-1 rounded-lg ${s.id === nowSingingId ? 'bg-vb-purple/15 border border-vb-purple/30' : ''}`}>
              <div className="w-3 h-3 rounded-full ring-1 ring-white/15 flex-shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-[10px] text-white/70 flex-1 truncate">{s.name}</span>
              {s.id === nowSingingId && useVybeStore.getState().performancePhase === 'performing'
                ? <span className="text-[8px] text-vb-purple animate-pulse">singing…</span>
                : <span className="text-[11px] font-black text-white">{s.sang ? `${s.score}%` : '—'}</span>}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ===== COMPETE: winner ceremony =====
function CompeteResults() {
  const showCompeteResults = useVybeStore(s => s.showCompeteResults)
  const competeScores = useVybeStore(s => s.competeScores)
  const champions = useVybeStore(s => s.champions)
  const closeCompeteResults = useVybeStore(s => s.closeCompeteResults)
  if (!showCompeteResults) return null

  const ranked = [...competeScores].sort((a, b) => b.score - a.score)
  const winner = ranked[0]
  const medals = ['🥇', '🥈', '🥉']
  const crownsOf = (name: string) => champions.find(c => c.name === name)?.wins || 0

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="absolute inset-0 z-[140] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      {/* Confetti */}
      {Array.from({ length: 24 }).map((_, i) => (
        <motion.div key={i} initial={{ y: -40, x: `${Math.random() * 100}vw`, opacity: 1 }}
          animate={{ y: '110vh', rotate: 720, opacity: 0 }}
          transition={{ duration: 2 + Math.random() * 2, delay: Math.random(), repeat: Infinity }}
          className="absolute text-lg pointer-events-none" style={{ left: `${Math.random() * 100}%` }}>
          {['🎉', '✨', '🏆', '👑', '🎊'][i % 5]}
        </motion.div>
      ))}
      <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }}
        className="relative glass-dark rounded-3xl p-7 w-[340px] text-center"
        style={{ background: `linear-gradient(160deg, ${winner?.color}22, #0a0a14 55%)` }}>
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-[70px]" style={{ background: winner?.color, opacity: 0.5 }} />
        <div className="relative">
          <p className="text-[10px] text-white/40 uppercase tracking-[0.3em] mb-2">Champion</p>
          <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.8, repeat: Infinity }} className="text-6xl block mb-2">👑</motion.span>
          <p className="text-2xl font-black text-white">{winner?.name}</p>
          <p className="text-5xl font-black mt-1" style={{ color: winner?.color, textShadow: `0 0 40px ${winner?.color}` }}>{winner?.score}%</p>

          <div className="space-y-1.5 mt-5 text-left">
            {ranked.map((s, i) => {
              const crowns = crownsOf(s.name)
              return (
                <div key={s.id} className={`flex items-center gap-2.5 p-2 rounded-xl ${i === 0 ? 'bg-white/[0.06]' : 'bg-white/[0.03]'}`}>
                  <span className="text-base w-6 text-center">{medals[i] || i + 1}</span>
                  <div className="w-4 h-4 rounded-full ring-1 ring-white/15" style={{ backgroundColor: s.color }} />
                  <span className="text-sm text-white/80 flex-1">{s.name}</span>
                  {crowns > 0 && <span className="text-[10px] text-yellow-400 font-bold">👑{crowns}</span>}
                  <span className="text-sm font-black text-white">{s.sang ? `${s.score}%` : '—'}</span>
                </div>
              )
            })}
          </div>

          <p className="text-[10px] text-white/40 mt-3">👑 = tournaments won tonight</p>

          <button onClick={closeCompeteResults} className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-vb-purple to-vb-pink text-white font-bold text-sm lift">
            🎤 Back to the Stage
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// P1: Solo mode CTA — shows whenever no track is playing
function FirstLoadCTA() {
  const { currentTrack, pendingTrack, showSearch, showAnnouncement, performancePhase, countdown } = useVybeStore()
  const mySongsPerformed = useVybeStore(s => s.participants[0]?.songsPerformed || 0)
  // Hide the moment a song is chosen (pending/announcement/countdown) or anything is playing
  if (currentTrack || pendingTrack || showAnnouncement || showSearch || countdown !== null ||
      performancePhase === 'bowing' || performancePhase === 'celebrating' ||
      performancePhase === 'returning' || performancePhase === 'performing') return null

  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}
      className="absolute inset-0 z-[40] flex items-center justify-center pointer-events-none px-4">
      <div className="text-center pointer-events-auto w-full max-w-md">
        <motion.p animate={{ y: [0, -5, 0] }} transition={{ duration: 2, repeat: Infinity }}
          className="text-6xl mb-3">🎤</motion.p>
        <h2 className="text-2xl sm:text-3xl font-black text-white mb-1">
          {performancePhase === 'idle' && mySongsPerformed > 0 ? 'Sing another?' : 'Ready to sing?'}
        </h2>
        <p className="text-sm text-white/45 mb-6">Solo spotlight or a full party lineup — your call.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* SOLO */}
          <button onClick={() => { playButtonTap(); useVybeStore.getState().toggleSearch() }}
            className="gradient-ring rounded-2xl p-[1px] lift">
            <div className="rounded-2xl glass-dark px-4 py-5 h-full flex flex-col items-center gap-2">
              <span className="text-3xl">🔍</span>
              <span className="text-base font-bold text-white">Pick a Song</span>
              <span className="text-[10px] text-white/40 leading-tight">Jump in solo. Search anything and go.</span>
            </div>
          </button>

          {/* PARTY */}
          <button onClick={() => { playButtonTap(); useVybeStore.setState({ showTurnSetup: true, setupPhase: 'order' }) }}
            className="rounded-2xl p-[1px] lift bg-gradient-to-br from-vb-pink to-vb-purple">
            <div className="rounded-2xl glass-dark px-4 py-5 h-full flex flex-col items-center gap-2">
              <span className="text-3xl">🎉</span>
              <span className="text-base font-bold text-white">Party Mode</span>
              <span className="text-[10px] text-white/40 leading-tight">Set the lineup &amp; everyone's songs. Take turns.</span>
            </div>
          </button>
        </div>

        {/* COMPETE — full-width, the third promise made real */}
        <button onClick={() => { playButtonTap(); useVybeStore.setState({ showCompeteSetup: true }) }}
          className="mt-3 w-full rounded-2xl p-[1px] lift bg-gradient-to-r from-yellow-500/60 via-vb-pink to-vb-purple">
          <div className="rounded-2xl glass-dark px-4 py-4 flex items-center justify-center gap-3">
            <span className="text-2xl">🏆</span>
            <div className="text-left">
              <span className="text-base font-bold text-white block leading-tight">Compete</span>
              <span className="text-[10px] text-white/40">Head-to-head rounds · highest score wins the crown</span>
            </div>
          </div>
        </button>
      </div>
    </motion.div>
  )
}

// P2: Socket.IO connection (connects on mount if room exists)
function useSocketConnection() {
  const roomCode = useRoomStore(s => s.roomCode)

  useEffect(() => {
    if (!roomCode) return
    let cancelled = false
    let activeSocket: any = null

    import('socket.io-client').then(({ io }) => {
      // Effect was cleaned up before the dynamic import resolved
      if (cancelled) return
      const socket = io(window.location.origin.replace(':3003', ':5003').replace(':3002', ':5003'))
      activeSocket = socket
      const myName = useVybeStore.getState().myName || 'You'
      ;(window as any).__vybeRoomCode = roomCode
      socket.emit('join-room', { code: roomCode, name: myName })

      // The server tells us our own authoritative id
      socket.on('self', ({ id }: { id: string }) => {
        useVybeStore.getState().setMyId(id)
      })
      // Authoritative room snapshot — everyone renders the SAME state
      socket.on('room-state', (rs: any) => {
        useVybeStore.getState().applyRoomState(rs)
      })
      socket.on('reaction', ({ emoji }: { emoji: string }) => {
        useVybeStore.getState().sendReaction(emoji)
      })
      socket.on('item-thrown', ({ item }: { item: any }) => {
        useRoomStore.getState().throwItem(item, 'Friend')
      })
      socket.on('song-playing', ({ track }: { track: any }) => {
        useVybeStore.getState().playTrack(track)
      })

      ;(window as any).__vybeSocket = socket
    }).catch(() => {})

    // Real effect cleanup — runs on unmount or when roomCode changes
    return () => {
      cancelled = true
      ;(window as any).__vybeRoomCode = undefined
      useVybeStore.setState({ isMultiplayer: false })
      if (activeSocket) {
        try { activeSocket.disconnect() } catch {}
        if ((window as any).__vybeSocket === activeSocket) (window as any).__vybeSocket = undefined
      }
    }
  }, [roomCode])
}

// Fix #7: Room Theme Selector
function ThemeSelector() {
  const { showThemeSelector, toggleThemeSelector, setRoomTheme, roomTheme } = useRoomStore()
  if (!showThemeSelector) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={toggleThemeSelector}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-[#0a0a14] border border-white/[0.1] rounded-2xl p-5 w-80" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-bold text-white mb-3 text-center">🎨 Room Theme</h2>
        <div className="space-y-2">
          {ROOM_THEMES.map(t => (
            <button key={t.id} onClick={() => { setRoomTheme(t.id); toggleThemeSelector() }}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${roomTheme === t.id ? 'bg-vb-purple/10 border border-vb-purple/30' : 'bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.15]'}`}>
              <span className="text-2xl">{t.icon}</span>
              <div className="text-left"><p className="text-sm text-white/80">{t.name}</p><p className="text-[9px] text-white/30">{t.description}</p></div>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Fix #5: Room Panel (create/join)
function RoomPanel() {
  const { showRoomPanel, toggleRoomPanel, createRoom, joinRoom, roomCode, isConnected } = useRoomStore()
  const myName = useVybeStore(s => s.myName)
  const participants = useVybeStore(s => s.participants)
  const setMyName = useVybeStore(s => s.setMyName)
  const [joinCode, setJoinCode] = useState('')
  const [name, setName] = useState(myName === 'You' ? '' : myName)

  if (!showRoomPanel) return null

  const handleCreate = () => { const n = name.trim() || 'Host'; setMyName(n); createRoom(n) }
  const handleJoin = () => { const n = name.trim() || 'Guest'; setMyName(n); joinRoom(joinCode, n) }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-md p-4" onClick={toggleRoomPanel}>
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="glass-dark rounded-3xl p-6 w-[340px]" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-bold text-white mb-4 text-center">🚪 Room</h2>
        {roomCode ? (
          <div className="text-center">
            <p className="text-[11px] text-white/50 mb-1">Room code — share it with friends</p>
            <p className="text-4xl font-mono font-black text-gradient mb-1 tracking-widest">{roomCode}</p>
            <p className="text-[9px] mb-4 flex items-center justify-center gap-1.5" style={{ color: isConnected ? '#10b981' : '#94a3b8' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: isConnected ? '#10b981' : '#64748b' }} />
              {isConnected ? 'Connected' : 'Offline mode'}
            </p>

            {/* Live roster — the ACTUAL people in the room */}
            <div className="text-left">
              <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">
                In the room · {participants.length}
              </p>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {participants.map(p => (
                  <div key={p.id} className="flex items-center gap-2.5 p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                    <div className="w-7 h-7 rounded-full ring-1 ring-white/15 flex-shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="text-sm text-white/85 flex-1">{p.name}{p.id === 'me' && <span className="text-white/30"> (you)</span>}</span>
                    {p.role === 'singer' && <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-vb-purple/20 text-vb-purple border border-vb-purple/30 font-bold">🎤 up</span>}
                  </div>
                ))}
              </div>
              {participants.length === 1 && (
                <p className="text-[10px] text-white/30 text-center mt-3">Waiting for friends to join with the code…</p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">Your name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="What should we call you?" maxLength={20}
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:outline-none focus:border-vb-purple/50" />
            </div>
            <button onClick={handleCreate} className="w-full py-3 rounded-xl bg-gradient-to-r from-vb-purple to-vb-pink text-sm font-bold text-white lift shimmer glow-purple">Create a Room</button>
            <div className="flex items-center gap-2 text-[10px] text-white/25"><span className="flex-1 h-px bg-white/10" />or join<span className="flex-1 h-px bg-white/10" /></div>
            <div className="flex gap-2">
              <input type="text" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="Room code"
                className="flex-1 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:outline-none font-mono tracking-widest" maxLength={6} />
              <button onClick={handleJoin} className="px-5 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-sm text-white/80 font-semibold lift">Join</button>
            </div>
          </div>
        )}
        <button onClick={toggleRoomPanel} className="w-full mt-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-white/40">Close</button>
      </motion.div>
    </motion.div>
  )
}

// Fix #6: Song History
function HistoryPanel() {
  const { showHistory, toggleHistory, songHistory } = useRoomStore()
  const { currentTrack } = useVybeStore()

  if (!showHistory) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={toggleHistory}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-[#0a0a14] border border-white/[0.1] rounded-2xl p-5 w-96 max-h-[70vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-bold text-white mb-4 text-center">📜 Tonight's Setlist</h2>
        <div className="space-y-2">
          {songHistory.map((entry, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-xl bg-white/[0.03]">
              <span className="text-[10px] text-white/20 w-5">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-white/70 truncate">{entry.track.title}</p>
                <p className="text-[9px] text-white/30">{entry.singer}</p>
              </div>
              <span className="text-[11px] font-bold text-white/60">{entry.score}%</span>
              {/* Fix #9: Spotify link */}
              <a href={`https://open.spotify.com/search/${encodeURIComponent(entry.track.title + ' ' + entry.track.channel)}`}
                target="_blank" rel="noopener noreferrer"
                className="text-[9px] px-2 py-1 rounded bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all">
                🎧
              </a>
            </div>
          ))}
        </div>
        {songHistory.length === 0 && <p className="text-[11px] text-white/30 text-center py-6">No songs performed yet</p>}
        <button onClick={toggleHistory} className="w-full mt-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-white/40">Close</button>
      </motion.div>
    </motion.div>
  )
}

// Fix #9: Spotify link on mini player
function SpotifyLink() {
  const { currentTrack, isPlaying } = useVybeStore()
  if (!currentTrack || !isPlaying) return null
  return (
    <a href={`https://open.spotify.com/search/${encodeURIComponent(currentTrack.title + ' ' + currentTrack.channel)}`}
      target="_blank" rel="noopener noreferrer"
      className="absolute bottom-[72px] right-4 z-30 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20 text-[9px] text-green-400 hover:bg-green-500/20 transition-all flex items-center gap-1.5">
      <span>🎧</span> Add to Spotify
    </a>
  )
}

export default function App() {
  const { showAvatarCreator, showSearch, currentTrack, isPlaying, showLeaderboard, performancePhase, showLanding, demoMode, stopDemo, showChat, videoMode } = useVybeStore()
  const roomCode = useRoomStore(s => s.roomCode)
  const isConnected = useRoomStore(s => s.isConnected)
  const mySongsPerformed = useVybeStore(s => s.participants[0]?.songsPerformed || 0)
  const queue = useVybeStore(s => s.queue)
  const queueIndex = useVybeStore(s => s.queueIndex)

  // P2: Connect socket when room exists
  useSocketConnection()

  const screenShake = useVybeStore(state => state.screenShake)
  const slowMoReplay = useVybeStore(state => state.slowMoReplay)
  const beatDropZoom = useVybeStore(state => state.beatDropZoom)

  // Show landing page
  if (showLanding && !demoMode) {
    return <LandingPage />
  }

  return (
    <div className={`h-screen w-screen relative overflow-hidden bg-vb-dark transition-all duration-100 ${screenShake ? 'translate-x-[2px] translate-y-[-2px]' : ''} ${slowMoReplay ? 'scale-105' : ''} ${beatDropZoom ? 'scale-[1.03]' : ''}`}
      style={{ transition: slowMoReplay ? 'all 2s ease-out' : beatDropZoom ? 'all 0.15s ease-in' : 'all 0.1s' }}>

      {/* Demo mode overlay — stop button */}
      {demoMode && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3">
          <div className="px-4 py-2 rounded-full bg-black/70 backdrop-blur-xl border border-vb-purple/30 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs text-white/70 font-medium">Auto Demo</span>
            <button onClick={stopDemo}
              className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] text-white/80 hover:bg-white/20 transition-all">
              Stop & Enter
            </button>
          </div>
        </motion.div>
      )}

      {/* 3D Scene */}
      <div className="absolute inset-0 z-0 bg-vb-dark">
        <Suspense fallback={
          <div className="h-full w-full flex flex-col items-center justify-center bg-vb-dark gap-4">
            <div className="w-12 h-12 border-2 border-vb-purple/20 border-t-vb-purple rounded-full animate-spin" />
            <p className="text-[11px] text-white/30 tracking-[0.3em] uppercase">Building the stage</p>
          </div>
        }>
          <VybeScene />
        </Suspense>
      </div>

      {/* Gradients */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black/80 to-transparent" />
        <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/60 to-transparent" />
      </div>

      {/* Cinematic DOM FX overlays */}
      <CinematicOverlays />

      {/* Beat drop moment + crowd chant + performance card */}
      <BeatDropOverlay />
      <CrowdChant />
      <PerformanceCard />

      {/* Compete mode */}
      <CompeteSetup />
      <CompeteScoreboard />
      <CompeteResults />

      {/* P0: YouTube Player — OUTSIDE 3D, always plays audio */}
      <YouTubePlayer />

      {/* P1: First-load CTA */}
      <FirstLoadCTA />

      {/* Top bar — floating glass command bar */}
      <div className="absolute top-0 left-0 right-0 z-30 p-3 flex items-center justify-between gap-2">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
          className="glass-dark rounded-2xl px-3 py-2 flex items-center gap-2.5">
          <h1 className="text-lg font-black tracking-tight text-gradient">VYBE</h1>
          {isPlaying && (
            <span className="flex items-center gap-1 text-[8px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 uppercase font-bold tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live
            </span>
          )}
          {roomCode && (
            <span className="text-[9px] px-2 py-0.5 rounded-lg bg-white/[0.06] border border-white/[0.08] text-white/50 font-mono tracking-wider">
              {roomCode}
            </span>
          )}
        </motion.div>

        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}
          className="glass-dark rounded-2xl p-1.5 flex items-center gap-1">
          {[
            { icon: '🏆', title: 'Leaderboard', fn: () => useVybeStore.getState().toggleLeaderboard() },
            { icon: '🎨', title: 'Themes', fn: () => useRoomStore.getState().toggleThemeSelector() },
            { icon: '📜', title: 'History', fn: () => useRoomStore.getState().toggleHistory() },
            { icon: '🚪', title: 'Room', fn: () => useRoomStore.getState().toggleRoomPanel() },
            { icon: '🔍', title: 'Search', fn: () => useVybeStore.getState().toggleSearch() },
            { icon: '👤', title: 'Avatar', fn: () => useVybeStore.getState().toggleAvatarCreator() },
          ].map(b => (
            <button key={b.title} onClick={() => { playButtonTap(); b.fn() }} title={b.title}
              className="pill-btn w-8 h-8 text-[12px]">
              {b.icon}
            </button>
          ))}
        </motion.div>
      </div>

      {/* Fix #4: Crowd Energy */}
      <CrowdEnergyMeter />

      {/* Fix #2: Song Queue */}
      <SongQueueDisplay />

      {/* Vibe Points */}
      <ScoreHUD />

      {/* Lyrics */}
      <LyricsOverlay />

      {/* Countdown */}
      <CountdownOverlay />

      {/* MC Announcement */}
      <AnnouncementOverlay />

      {/* Encore Chant */}
      <EncoreOverlay />

      {/* Stage Dive */}
      <StageDiveOverlay />

      {/* Slow-Mo */}
      <SlowMoOverlay />

      {/* Golden Mic Notification */}
      <GoldenMicNotification />

      {/* End Stats */}
      <EndStatsPanel />

      {/* Highlight Reel */}
      <HighlightReel />

      {/* Singing Feedback Words */}
      <SingingFeedback />

      {/* Help Button */}
      <HelpButton />

      {/* Reactions */}
      <Reactions />

      {/* Chat Panel */}
      <AnimatePresence>
        {showChat && <ChatPanel />}
      </AnimatePresence>

      {/* Dance Buttons */}
      <DanceButtons />

      {/* Fix #10: Celebration */}
      <CelebrationOverlay />

      {/* Vote Result */}
      <VoteResult />

      {/* Music controls (restart + volume) */}
      <MusicControls />

      {/* Controls */}
      <ControlBar />

      {/* End Song + Skip + Replay buttons */}
      {currentTrack && performancePhase === 'performing' && (
        <div className="absolute top-16 left-12 z-40 flex gap-2">
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            onClick={() => useVybeStore.getState().endPerformance()}
            className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400 hover:bg-red-500/20 transition-all font-semibold">
            🎬 End & Vote
          </motion.button>
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.1 } }}
            onClick={() => { useVybeStore.setState({ performancePhase: 'idle', isPlaying: false, currentTrack: null }); useVybeStore.getState().nextTrack() }}
            className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/[0.1] text-sm text-white/50 hover:text-white/80 transition-all">
            ⏭ Skip
          </motion.button>
        </div>
      )}
      {/* Replay button — shows after performance ends in idle, only if there's a song to replay */}
      {!currentTrack && performancePhase === 'idle' && mySongsPerformed > 0 && queue.length > 0 && (
        <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          onClick={() => { const last = queue[queueIndex] || queue[0]; if (last) useVybeStore.getState().playTrack(last) }}
          className="absolute top-16 left-12 z-40 px-3 py-2 rounded-xl bg-vb-purple/10 border border-vb-purple/30 text-sm text-vb-purple hover:bg-vb-purple/20 transition-all">
          🔄 Replay Last Song
        </motion.button>
      )}

      {/* Video Mode Toggle */}
      {currentTrack && (
        <button onClick={() => {
          playButtonTap()
          const modes: Array<'pip' | 'big' | 'hidden'> = ['pip', 'big', 'hidden']
          const current = videoMode || 'pip'
          const next = modes[(modes.indexOf(current) + 1) % modes.length]
          useVybeStore.setState({ videoMode: next })
        }}
          className="absolute top-16 right-3 z-[36] px-2 py-1.5 rounded-lg bg-black/50 border border-white/[0.1] text-[9px] text-white/50 hover:text-white transition-all">
          {videoMode === 'pip' ? '🖼 PIP' : videoMode === 'big' ? '📺 Big' : '🔇 Hidden'}
        </button>
      )}

      {/* Voting */}
      <VotingPopup />

      {/* Next Singer */}
      <VoteNextSinger />

      {/* Fix #3: Search as bottom sheet */}
      <AnimatePresence>
        {showSearch && <SearchBottomSheet />}
      </AnimatePresence>

      {/* Mini Player */}
      {currentTrack && !showSearch && <MiniPlayer />}

      {/* Leaderboard */}
      <AnimatePresence>{showLeaderboard && <Leaderboard />}</AnimatePresence>

      {/* Turn Order Setup — shows first before anything */}
      <TurnOrderSetup />

      {/* Guided Tour */}
      <GuidedTour />

      {/* Theme Selector */}
      <ThemeSelector />

      {/* Room Panel */}
      <RoomPanel />

      {/* History Panel */}
      <HistoryPanel />

      {/* Spotify Link */}
      <SpotifyLink />

      {/* Avatar Creator */}
      <AnimatePresence>{showAvatarCreator && <Suspense fallback={null}><AvatarCreator /></Suspense>}</AnimatePresence>
    </div>
  )
}
