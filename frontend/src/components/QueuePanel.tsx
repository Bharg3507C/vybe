import { motion } from 'framer-motion'
import { useVybeStore } from '../stores/vybeStore'

export default function QueuePanel() {
  const { queue, queueIndex, currentTrack } = useVybeStore()

  if (!currentTrack || queue.length === 0) return null

  return (
    <motion.div
      initial={{ x: -200, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
      className="absolute top-20 left-4 z-20 w-64 max-h-[50vh] overflow-y-auto bg-black/60 backdrop-blur-xl border border-white/[0.06] rounded-2xl p-3"
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Queue</p>
      </div>

      <div className="space-y-1">
        {queue.slice(0, 8).map((track, i) => (
          <div key={`${track.videoId}-${i}`}
            onClick={() => useVybeStore.setState({ queueIndex: i, currentTrack: queue[i], isPlaying: true })}
            className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition-all ${
              i === queueIndex ? 'bg-vb-purple/10 border border-vb-purple/20' : 'hover:bg-white/[0.03]'
            }`}>
            <span className="text-[9px] text-white/20 w-4">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-white/70 truncate">{track.title}</p>
              <p className="text-[8px] text-white/30 truncate">{track.channel}</p>
            </div>
            {track.source === 'vibe' && <span className="text-[7px] text-vb-blue">✨</span>}
          </div>
        ))}
      </div>
    </motion.div>
  )
}
