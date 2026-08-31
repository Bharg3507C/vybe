import { useState } from 'react'
import { motion } from 'framer-motion'
import { useVybeStore } from '../stores/vybeStore'

// Colors that actually drive your on-stage avatar (the 3D scene uses participant.color)
const AVATAR_COLORS = [
  '#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981',
  '#ef4444', '#22d3ee', '#a855f7', '#f97316', '#84cc16',
]

// Vibe badges — a bit of personality shown by your name
const VIBE_BADGES = ['🎤', '🌟', '🔥', '👑', '💎', '🎸', '🦄', '🕺', '💃', '🎧']

export default function AvatarCreator() {
  const toggleAvatarCreator = useVybeStore(s => s.toggleAvatarCreator)
  const myId = useVybeStore(s => s.myId)
  const participants = useVybeStore(s => s.participants)
  const me = participants.find(p => p.id === myId) || participants[0]

  const [color, setColor] = useState(me?.color || AVATAR_COLORS[0])
  const [badge, setBadge] = useState<string>(() => {
    try { return localStorage.getItem('vybe_badge') || '🎤' } catch { return '🎤' }
  })

  const handleConfirm = () => {
    // Apply the color to YOUR avatar — this actually shows on the 3D stage
    const ppl = useVybeStore.getState().participants.map(p => p.id === myId ? { ...p, color } : p)
    const cs = useVybeStore.getState().currentSinger
    useVybeStore.setState({
      participants: ppl,
      currentSinger: cs?.id === myId ? { ...cs, color } : cs,
      showAvatarCreator: false,
    })
    try { localStorage.setItem('vybe_badge', badge); localStorage.setItem('vybe_color', color) } catch {}
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
        className="w-full max-w-md glass-dark rounded-3xl overflow-hidden flex flex-col max-h-[85vh]">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/[0.06] flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">Your Look</h2>
            <p className="text-[11px] text-white/40">Pick a color — it lights up your avatar on stage</p>
          </div>
          <button onClick={toggleAvatarCreator} className="pill-btn w-8 h-8 text-lg">×</button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {/* Live preview — mirrors the on-stage avatar's color */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all"
                style={{ background: `${color}22`, border: `3px solid ${color}`, boxShadow: `0 0 40px ${color}77` }}>
                {badge}
              </div>
            </div>
            <p className="text-sm text-white/70 mt-3 font-semibold">{me?.name || 'You'}</p>
            <p className="text-[10px] text-white/30">This is you on the 3D stage</p>
          </div>

          {/* Color picker */}
          <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">Stage Color</p>
          <div className="grid grid-cols-5 gap-2.5 mb-6">
            {AVATAR_COLORS.map(c => (
              <button key={c} onClick={() => setColor(c)}
                className={`aspect-square rounded-2xl transition-all ${color === c ? 'ring-2 ring-white scale-110' : 'hover:scale-105'}`}
                style={{ background: c, boxShadow: color === c ? `0 0 20px ${c}` : 'none' }} />
            ))}
          </div>

          {/* Vibe badge */}
          <p className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-bold mb-2">Vibe Badge</p>
          <div className="grid grid-cols-5 gap-2.5">
            {VIBE_BADGES.map(b => (
              <button key={b} onClick={() => setBadge(b)}
                className={`aspect-square rounded-2xl text-2xl flex items-center justify-center transition-all ${badge === b ? 'bg-vb-purple/20 border-2 border-vb-purple scale-105' : 'bg-white/[0.04] border-2 border-transparent hover:border-white/[0.15]'}`}>
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* Confirm */}
        <div className="p-5 border-t border-white/[0.06] flex-shrink-0">
          <button onClick={handleConfirm}
            className="w-full py-3.5 rounded-xl text-white font-bold text-sm lift shimmer"
            style={{ background: `linear-gradient(90deg, ${color}, #ec4899)` }}>
            Take the Stage
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
