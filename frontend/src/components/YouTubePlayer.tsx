import { useEffect, useRef } from 'react'
import { useVybeStore } from '../stores/vybeStore'

/**
 * YouTube player as a REAL HTML element (not inside 3D). Always audible.
 * Uses the YouTube IFrame API for song-end detection and error handling.
 */
export default function YouTubePlayer() {
  // Selectors — only re-render on values this component actually renders with
  const currentTrack = useVybeStore(s => s.currentTrack)
  const micActive = useVybeStore(s => s.micActive)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const videoMode = useVybeStore(s => s.videoMode)

  const musicVolume = useVybeStore(s => s.musicVolume)
  const restartToken = useVybeStore(s => s.restartToken)
  const playerRef = useRef<any>(null)
  const readyRef = useRef(false)
  // Always points at the latest requested videoId so async API-ready uses the right one
  const pendingVideoId = useRef<string | null>(null)

  // Load YouTube IFrame API once
  useEffect(() => {
    if ((window as any).YT?.Player) { readyRef.current = true; return }
    if (!document.getElementById('yt-iframe-api')) {
      const tag = document.createElement('script')
      tag.id = 'yt-iframe-api'
      tag.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(tag)
    }
  }, [])

  // Create/update player when the track changes
  useEffect(() => {
    if (!currentTrack?.videoId) return
    pendingVideoId.current = currentTrack.videoId

    const loadOrCreate = () => {
      const YT = (window as any).YT
      if (!YT?.Player) return
      const targetId = pendingVideoId.current
      if (!targetId) return

      if (playerRef.current?.loadVideoById) {
        playerRef.current.loadVideoById(targetId)
        return
      }
      // Guard: element must exist
      if (!document.getElementById('yt-player-frame')) return

      playerRef.current = new YT.Player('yt-player-frame', {
        videoId: targetId,
        playerVars: { autoplay: 1, controls: 1, modestbranding: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: (e: any) => {
            readyRef.current = true
            const st = useVybeStore.getState()
            const vol = st.micActive ? Math.round(st.musicVolume * 0.4) : st.musicVolume
            try { e.target.setVolume(vol) } catch {}
          },
          onStateChange: (event: any) => {
            if (event.data === 0) { // ENDED
              const store = useVybeStore.getState()
              if (store.performancePhase === 'performing') store.endPerformance()
            }
          },
          onError: (event: any) => {
            const code = event?.data
            if (code === 101 || code === 150 || code === 100 || code === 2) {
              useVybeStore.getState().handleUnplayableTrack?.()
            }
          },
        },
      })
    }

    if ((window as any).YT?.Player) {
      loadOrCreate()
    } else {
      // Chain (don't clobber) the global ready callback
      const prev = (window as any).onYouTubeIframeAPIReady
      ;(window as any).onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') { try { prev() } catch {} }
        loadOrCreate()
      }
    }
  }, [currentTrack?.videoId])

  // Drive synced lyrics from real playback time (4x/sec)
  useEffect(() => {
    const id = setInterval(() => {
      const p = playerRef.current
      const st = useVybeStore.getState()
      if (!p?.getCurrentTime) return
      let t = 0
      try { t = p.getCurrentTime() || 0 } catch {}
      // Always publish playback time (used for auto lyric-align)
      if (t) useVybeStore.setState({ playbackTime: t })
      if (st.lyricsSynced && !st.paused) {
        try { st.syncLyricsToTime(t) } catch {}
      }
    }, 250)
    return () => clearInterval(id)
  }, [])

  // Volume: user music level, auto-ducked to ~40% while mic is active
  useEffect(() => {
    const p = playerRef.current
    if (!p?.setVolume) return
    const vol = micActive ? Math.round(musicVolume * 0.4) : musicVolume
    try { p.setVolume(vol) } catch {}
  }, [micActive, musicVolume])

  // Restart the current song when the restart token bumps
  useEffect(() => {
    if (restartToken === 0) return
    const p = playerRef.current
    if (p?.seekTo) { try { p.seekTo(0, true); p.playVideo?.() } catch {} }
  }, [restartToken])

  // Pause/play sync
  useEffect(() => {
    const p = playerRef.current
    if (!p) return
    try {
      if (isPlaying && p.playVideo) p.playVideo()
      else if (!isPlaying && p.pauseVideo) p.pauseVideo()
    } catch {}
  }, [isPlaying])

  // When there's no track, the frame unmounts — destroy the dead player so the
  // next song builds a fresh one against a new DOM node.
  useEffect(() => {
    if (!currentTrack) {
      try { playerRef.current?.destroy?.() } catch {}
      playerRef.current = null
      readyRef.current = false
      pendingVideoId.current = null
    }
  }, [currentTrack])

  // Destroy the player on unmount to free resources
  useEffect(() => {
    return () => {
      try { playerRef.current?.destroy?.() } catch {}
      playerRef.current = null
    }
  }, [])

  if (!currentTrack) return null

  const mode = videoMode || 'pip'
  const sizeClasses: Record<string, string> = {
    pip: 'w-[200px] sm:w-[280px] md:w-[320px]',
    big: 'w-[85vw] max-w-[700px] left-1/2 -translate-x-1/2 right-auto',
    hidden: 'w-1 h-1 opacity-0 pointer-events-none',
  }

  return (
    <div className={`absolute top-14 right-3 z-[35] rounded-2xl overflow-hidden border border-white/[0.12] shadow-2xl shadow-black/50 bg-black transition-all duration-300 ${sizeClasses[mode]}`}>
      <div id="yt-player-frame" className="w-full aspect-video" />
      {micActive && mode !== 'hidden' && (
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-red-500/80 text-[7px] sm:text-[8px] text-white font-bold animate-pulse">
          🎤 SINGING
        </div>
      )}
    </div>
  )
}
