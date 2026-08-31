import { Router } from 'express'
const router = Router()
const YT_API = 'https://www.googleapis.com/youtube/v3'

// The region we care about for playability checks (embeds are geo-checked).
// Set YOUTUBE_REGION in env (e.g. 'US', 'IN') to match your audience.
const REGION = (process.env.YOUTUBE_REGION || 'US').toUpperCase()

/**
 * Given a list of video IDs, return the subset that is actually playable in an
 * external embed: public, embeddable, processed, and not region-blocked.
 * Returns a Set of allowed videoIds.
 */
async function filterPlayableIds(videoIds, key) {
  const ids = videoIds.filter(Boolean)
  if (ids.length === 0) return new Set()

  const allowed = new Set()
  // videos endpoint accepts up to 50 ids per call
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50)
    const params = new URLSearchParams({
      part: 'status,contentDetails',
      id: batch.join(','),
      key,
    })
    const resp = await fetch(`${YT_API}/videos?${params}`)
    if (!resp.ok) {
      // If the check fails, be permissive rather than dropping everything.
      batch.forEach(id => allowed.add(id))
      continue
    }
    const data = await resp.json()
    for (const item of data.items || []) {
      const status = item.status || {}
      const embeddable = status.embeddable === true
      const isPublic = status.privacyStatus === 'public'
      const processed = status.uploadStatus ? status.uploadStatus === 'processed' : true

      // Region restriction check
      const rr = item.contentDetails?.regionRestriction
      let regionOk = true
      if (rr?.blocked && rr.blocked.includes(REGION)) regionOk = false
      if (rr?.allowed && !rr.allowed.includes(REGION)) regionOk = false

      if (embeddable && isPublic && processed && regionOk) {
        allowed.add(item.id)
      }
    }
  }
  return allowed
}

function mapItems(items) {
  return (items || []).map(item => ({
    videoId: item.id?.videoId || '',
    title: item.snippet?.title || '',
    channel: item.snippet?.channelTitle || '',
    thumbnail: item.snippet?.thumbnails?.medium?.url || '',
  }))
}

// Search YouTube
router.get('/search', async (req, res) => {
  try {
    const q = (req.query.q || '').toString().trim().slice(0, 200)
    if (!q) return res.status(400).json({ error: 'Query required' })

    // Fetch extra results because some will be filtered out as non-embeddable
    const wanted = Math.min(parseInt(req.query.maxResults) || 10, 20)
    const fetchCount = Math.min(wanted * 2, 40)
    const key = process.env.YOUTUBE_API_KEY

    const params = new URLSearchParams({
      part: 'snippet', q, maxResults: String(fetchCount),
      type: 'video', key, videoCategoryId: '10', safeSearch: 'moderate',
      // Ask YouTube to only return videos that are syndicated/embeddable up front
      videoEmbeddable: 'true', videoSyndicated: 'true',
    })

    const resp = await fetch(`${YT_API}/search?${params}`)
    if (!resp.ok) return res.status(resp.status).json({ error: 'YouTube API error' })

    const data = await resp.json()
    const mapped = mapItems(data.items)

    // Double-check embeddability + region playability via the videos endpoint
    const allowed = await filterPlayableIds(mapped.map(t => t.videoId), key)
    const results = mapped.filter(t => allowed.has(t.videoId)).slice(0, wanted)

    res.json({ results })
  } catch (e) {
    res.status(500).json({ error: 'Search failed' })
  }
})

// Smart queue: given current song's artist, find more from same artist + similar vibe
router.get('/smart-queue', async (req, res) => {
  try {
    const artist = (req.query.artist || '').toString().trim()
    const currentTitle = (req.query.title || '').toString().trim()
    if (!artist) return res.status(400).json({ error: 'Artist required' })

    const key = process.env.YOUTUBE_API_KEY

    // 70% same artist songs — request extra to survive filtering
    const artistParams = new URLSearchParams({
      part: 'snippet', q: `${artist} songs`, maxResults: '12',
      type: 'video', key, videoCategoryId: '10',
      videoEmbeddable: 'true', videoSyndicated: 'true',
    })

    // 30% similar vibe (same artist type / similar feel)
    const vibeParams = new URLSearchParams({
      part: 'snippet', q: `${artist} type beat vibe similar artists`, maxResults: '8',
      type: 'video', key, videoCategoryId: '10',
      videoEmbeddable: 'true', videoSyndicated: 'true',
    })

    const [artistResp, vibeResp] = await Promise.all([
      fetch(`${YT_API}/search?${artistParams}`),
      fetch(`${YT_API}/search?${vibeParams}`),
    ])

    const artistData = artistResp.ok ? await artistResp.json() : { items: [] }
    const vibeData = vibeResp.ok ? await vibeResp.json() : { items: [] }

    const cleanCurrent = currentTitle.toLowerCase()
    const artistSongs = mapItems(artistData.items).filter(t => t.title.toLowerCase() !== cleanCurrent)
    const vibeSongs = mapItems(vibeData.items).filter(t => t.title.toLowerCase() !== cleanCurrent)

    // Verify playability across both sets in one batch
    const allowed = await filterPlayableIds(
      [...artistSongs, ...vibeSongs].map(t => t.videoId),
      key,
    )
    const playableArtist = artistSongs.filter(t => allowed.has(t.videoId))
    const playableVibe = vibeSongs.filter(t => allowed.has(t.videoId))

    // Interleave: 2 artist songs, then 1 vibe song
    const queue = []
    let ai = 0, vi = 0
    while (queue.length < 10 && (ai < playableArtist.length || vi < playableVibe.length)) {
      if (ai < playableArtist.length) queue.push({ ...playableArtist[ai++], source: 'artist' })
      if (ai < playableArtist.length) queue.push({ ...playableArtist[ai++], source: 'artist' })
      if (vi < playableVibe.length) queue.push({ ...playableVibe[vi++], source: 'vibe' })
    }

    res.json({ queue, artist })
  } catch (e) {
    res.status(500).json({ error: 'Queue generation failed' })
  }
})

export default router
