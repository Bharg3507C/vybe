import { motion } from 'framer-motion'
import { useVybeStore } from '../stores/vybeStore'

export default function MiniPlayer() {
  const currentTrack = useVybeStore(s => s.currentTrack)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const queue = useVybeStore(s => s.queue)
  const queueIndex = useVybeStore(s => s.queueIndex)
  const togglePlay = useVybeStore(s => s.togglePlay)
  const nextTrack = useVybeStore(s => s.nextTrack)
  const prevTrack = useVybeStore(s => s.prevTrack)
  if (!currentTrack) return null

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', damping: 22 }}
      className="absolute bottom-[88px] left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-30 glass-dark rounded-2xl p-3"
    >
      <div className="flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <img src={currentTrack.thumbnail || `https://img.youtube.com/vi/${currentTrack.videoId}/default.jpg`}
            alt="" className="w-12 h-12 rounded-xl object-cover ring-1 ring-white/10" />
          {isPlaying && (
            <div className="absolute -bottom-1 -right-1 flex items-end gap-[1.5px] bg-black/70 rounded-md px-1 py-0.5">
              {[0, 1, 2].map(i => (
                <motion.span key={i} className="w-[2px] bg-vb-pink rounded-full"
                  animate={{ height: ['4px', '9px', '5px'] }} transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }} />
              ))}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] text-white/90 truncate font-semibold">{currentTrack.title}</p>
          <p className="text-[10px] text-white/40 truncate">{currentTrack.channel}</p>
          {currentTrack.source && (
            <span className="text-[8px] text-vb-purple/80 font-medium">{currentTrack.source === 'artist' ? '🎤 Same artist' : '✨ Similar vibe'}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={prevTrack} className="pill-btn w-8 h-8 text-xs">⏮</button>
          <button onClick={togglePlay} className="w-11 h-11 rounded-full bg-gradient-to-br from-vb-purple to-vb-pink flex items-center justify-center lift glow-purple">
            <span className="text-sm text-white">{isPlaying ? '⏸' : '▶'}</span>
          </button>
          <button onClick={nextTrack} className="pill-btn w-8 h-8 text-xs">⏭</button>
        </div>
      </div>

      {/* Queue indicator */}
      {queue.length > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] flex items-center gap-2">
          <span className="text-[9px] text-white/30 uppercase tracking-wider font-semibold">Next</span>
          <span className="text-[10px] text-white/55 truncate flex-1">
            {queue[queueIndex + 1]?.title || queue[0]?.title || 'Loading...'}
          </span>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/[0.05] text-white/40">{queue.length}</span>
        </div>
      )}
    </motion.div>
  )
}
