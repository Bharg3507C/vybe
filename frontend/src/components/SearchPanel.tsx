import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useVybeStore, Track } from '../stores/vybeStore'

export default function SearchPanel() {
  const { searchResults, isSearching, search, playTrack, toggleSearch } = useVybeStore()
  const [input, setInput] = useState('')

  const handleSearch = () => { if (input.trim()) search(input.trim()) }

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      transition={{ type: 'spring', damping: 25 }}
      className="absolute top-0 right-0 bottom-0 w-full sm:w-96 z-40 bg-black/90 backdrop-blur-2xl border-l border-white/[0.06] overflow-y-auto"
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-white/80">Search Music</h2>
          <button onClick={toggleSearch} className="text-white/40 hover:text-white text-lg">×</button>
        </div>

        {/* Search input */}
        <div className="flex gap-2 mb-4">
          <input type="text" value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Any artist or song..."
            className="flex-1 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder-white/25 focus:border-vb-purple/50 focus:outline-none"
            autoFocus />
          <button onClick={handleSearch} className="px-4 py-3 rounded-xl bg-vb-purple/80 text-sm font-semibold hover:bg-vb-purple transition-all">
            Go
          </button>
        </div>

        {/* Quick picks */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {['Sai Abhyankar', 'Anirudh', 'AP Dhillon', 'The Weeknd', 'Arijit Singh', 'Prateek Kuhad', 'Pritam', 'Diljit Dosanjh'].map(a => (
            <button key={a} onClick={() => { setInput(a); search(a) }}
              className="px-2.5 py-1.5 rounded-full text-[10px] border border-white/[0.06] text-white/40 hover:text-white/80 hover:border-vb-purple/30 transition-all">
              {a}
            </button>
          ))}
        </div>

        {/* Loading */}
        {isSearching && (
          <div className="flex justify-center py-8">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-8 h-8 rounded-full border-2 border-vb-purple/20 border-t-vb-purple" />
          </div>
        )}

        {/* Results */}
        {!isSearching && searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map((track, i) => (
              <motion.div key={`${track.videoId}-${i}`}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                onClick={() => playTrack(track)}
                className="flex gap-3 p-2 rounded-xl cursor-pointer hover:bg-white/[0.04] transition-all group">
                <img src={track.thumbnail || `https://img.youtube.com/vi/${track.videoId}/default.jpg`}
                  alt="" className="w-16 h-11 rounded-lg object-cover" />
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <p className="text-[12px] text-white/80 truncate group-hover:text-white">{track.title}</p>
                  <p className="text-[10px] text-white/35 truncate">{track.channel}</p>
                </div>
                <div className="self-center opacity-0 group-hover:opacity-100 transition-all">
                  <span className="text-vb-purple text-lg">▶</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}
