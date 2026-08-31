import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { Server } from 'socket.io'
import youtubeRoutes from './routes/youtube.js'

dotenv.config()
const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, { cors: { origin: '*' } })
const PORT = process.env.PORT || 5003

app.use(cors())
app.use(express.json())
app.use('/api/youtube', youtubeRoutes)

// ============ ROOMS (Fix #1, #5) ============
const rooms = new Map() // roomCode -> { participants, queue, history, theme, currentSong }

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

// Create room
app.post('/api/rooms/create', (req, res) => {
  const { hostName, theme } = req.body
  const code = generateRoomCode()
  rooms.set(code, {
    code,
    host: hostName || 'Host',
    theme: theme || 'neon-club',
    participants: [{ id: 'host', name: hostName || 'Host', color: '#8b5cf6', joinedAt: Date.now() }],
    queue: [],
    history: [],
    currentSong: null,
    createdAt: Date.now(),
  })
  res.json({ code, room: rooms.get(code) })
})

// Join room
app.post('/api/rooms/join', (req, res) => {
  const { code, name } = req.body
  const room = rooms.get(code?.toUpperCase())
  if (!room) return res.status(404).json({ error: 'Room not found' })
  const participant = { id: `p-${Date.now()}`, name: name || 'Guest', color: `hsl(${Math.random() * 360}, 70%, 60%)`, joinedAt: Date.now() }
  room.participants.push(participant)
  io.to(code).emit('participant-joined', participant)
  res.json({ room, participantId: participant.id })
})

// Get room
app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(req.params.code?.toUpperCase())
  if (!room) return res.status(404).json({ error: 'Room not found' })
  res.json(room)
})

// Fix #6: Song history
app.get('/api/rooms/:code/history', (req, res) => {
  const room = rooms.get(req.params.code?.toUpperCase())
  if (!room) return res.json({ history: [] })
  res.json({ history: room.history })
})

// ============ LYRICS/CAPTIONS (Fix #2) ============
// Try lyrics.ovh first, then YouTube captions as fallback
// Parse LRC format ("[mm:ss.xx] line") into [{ time: seconds, text }]
function parseLRC(lrc) {
  const out = []
  const lineRe = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g
  for (const raw of lrc.split('\n')) {
    lineRe.lastIndex = 0
    const stamps = []
    let m
    while ((m = lineRe.exec(raw)) !== null) {
      const min = parseInt(m[1], 10)
      const sec = parseInt(m[2], 10)
      const frac = m[3] ? parseInt(m[3].padEnd(3, '0'), 10) / 1000 : 0
      stamps.push(min * 60 + sec + frac)
    }
    const text = raw.replace(lineRe, '').trim()
    if (stamps.length === 0) continue
    for (const t of stamps) {
      if (text.length > 0) out.push({ time: t, text })
    }
  }
  out.sort((a, b) => a.time - b.time)
  return out
}

app.get('/api/lyrics', async (req, res) => {
  const artist = (req.query.artist || '').toString().trim()
  const title = (req.query.title || '').toString().trim()
  const duration = parseInt(req.query.duration) || undefined
  if (!artist || !title) return res.json({ synced: null, lyrics: null })

  // 1) LRCLIB — free, no key, provides time-synced LRC lyrics
  try {
    const params = new URLSearchParams({ artist_name: artist, track_name: title })
    if (duration) params.set('duration', String(duration))
    const resp = await fetch(`https://lrclib.net/api/get?${params}`, {
      headers: { 'User-Agent': 'VYBE Karaoke (https://github.com/vybe)' },
    })
    if (resp.ok) {
      const data = await resp.json()
      if (data.syncedLyrics) {
        const synced = parseLRC(data.syncedLyrics)
        if (synced.length > 0) {
          return res.json({
            synced,
            lyrics: synced.map(s => s.text),
            source: 'lrclib-synced',
          })
        }
      }
      if (data.plainLyrics) {
        const lines = data.plainLyrics.split('\n').filter(l => l.trim().length > 0)
        if (lines.length > 0) return res.json({ synced: null, lyrics: lines, source: 'lrclib-plain' })
      }
    }
  } catch {}

  // 2) LRCLIB search fallback (fuzzy)
  try {
    const resp = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ q: `${artist} ${title}` })}`, {
      headers: { 'User-Agent': 'VYBE Karaoke (https://github.com/vybe)' },
    })
    if (resp.ok) {
      const results = await resp.json()
      const best = Array.isArray(results) ? results.find(r => r.syncedLyrics) || results[0] : null
      if (best?.syncedLyrics) {
        const synced = parseLRC(best.syncedLyrics)
        if (synced.length > 0) return res.json({ synced, lyrics: synced.map(s => s.text), source: 'lrclib-search-synced' })
      }
      if (best?.plainLyrics) {
        const lines = best.plainLyrics.split('\n').filter(l => l.trim().length > 0)
        if (lines.length > 0) return res.json({ synced: null, lyrics: lines, source: 'lrclib-search-plain' })
      }
    }
  } catch {}

  // 3) lyrics.ovh — plain full text
  try {
    const resp = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`)
    if (resp.ok) {
      const data = await resp.json()
      if (data.lyrics) {
        const lines = data.lyrics.split('\n').filter(l => l.trim().length > 0)
        if (lines.length > 0) return res.json({ synced: null, lyrics: lines, source: 'lyrics.ovh' })
      }
    }
  } catch {}

  res.json({ synced: null, lyrics: null })
})

// ============ SOCKET.IO (real multiplayer) ============
// ============ SERVER-AUTHORITATIVE ROOM STATE ============
// The server is the single source of truth: it owns the roster (each socket has its
// own stable id), the current singer, and the live competition. Clients render this
// state and only REPORT their own mic score for their own turn.
const liveRooms = new Map() // code -> { members: Map<id,{id,name,color}>, currentSingerId, compete }
const PARTICIPANT_COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#22d3ee', '#a855f7']

function getRoom(code) {
  if (!liveRooms.has(code)) {
    liveRooms.set(code, { members: new Map(), currentSingerId: null, compete: null })
  }
  return liveRooms.get(code)
}

// Authoritative snapshot every client renders identically
function stateOf(code) {
  const r = liveRooms.get(code)
  if (!r) return { participants: [], currentSingerId: null, compete: null }
  return {
    participants: Array.from(r.members.values()),
    currentSingerId: r.currentSingerId,
    compete: r.compete, // { active, round, order:[id], scores:{id:{score,sang}}, winnerId }
  }
}
function broadcastState(code) {
  io.to(code).emit('room-state', stateOf(code))
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`)

  socket.on('join-room', ({ code, name }) => {
    if (!code) return
    socket.join(code)
    socket.data.room = code
    socket.data.name = name || 'Guest'
    const room = getRoom(code)
    const color = PARTICIPANT_COLORS[room.members.size % PARTICIPANT_COLORS.length]
    room.members.set(socket.id, { id: socket.id, name: socket.data.name, color })
    // First person in becomes the default singer
    if (!room.currentSingerId) room.currentSingerId = socket.id
    // Tell THIS socket its own authoritative id, then broadcast full state
    socket.emit('self', { id: socket.id })
    broadcastState(code)
  })

  socket.on('request-state', ({ code }) => {
    if (code) socket.emit('room-state', stateOf(code))
  })

  // Host/anyone sets who's up next (authoritative)
  socket.on('set-singer', ({ code, singerId }) => {
    const room = liveRooms.get(code)
    if (room && room.members.has(singerId)) { room.currentSingerId = singerId; broadcastState(code) }
  })

  // Play state — server records + relays the authoritative "now playing"
  socket.on('play-song', ({ code, track }) => {
    const rest = rooms.get(code)
    if (rest) { rest.currentSong = track; rest.history.push({ track, singer: socket.data.name, playedAt: Date.now(), score: 0 }) }
    io.to(code).emit('song-playing', { track, singerId: socket.id, singer: socket.data.name })
  })

  socket.on('reaction', ({ code, emoji }) => {
    socket.to(code).emit('reaction', { emoji, from: socket.data.name })
  })
  socket.on('throw-item', ({ code, item }) => {
    io.to(code).emit('item-thrown', { item, from: socket.data.name })
  })

  // ===== SERVER-AUTHORITATIVE COMPETITION =====
  socket.on('compete-start', ({ code, order }) => {
    const room = liveRooms.get(code)
    if (!room || !Array.isArray(order) || order.length < 2) return
    const valid = order.filter(id => room.members.has(id))
    if (valid.length < 2) return
    room.compete = {
      active: true, round: 1, order: valid,
      scores: Object.fromEntries(valid.map(id => [id, { score: 0, sang: false }])),
      winnerId: null,
    }
    room.currentSingerId = valid[0]
    broadcastState(code)
  })

  // Each device reports the score for the singer it was responsible for.
  // Server validates the reporter IS the current singer (their own mic, their own turn).
  socket.on('report-score', ({ code, score }) => {
    const room = liveRooms.get(code)
    const c = room?.compete
    if (!room || !c?.active) return
    const singerId = c.order[c.round - 1]
    if (socket.id !== singerId) return // only the active singer's device may report
    c.scores[singerId] = { score: Math.max(0, Math.min(100, Math.round(score))), sang: true }
    if (c.round >= c.order.length) {
      // Server declares the winner authoritatively
      let winnerId = c.order[0], best = -1
      for (const id of c.order) { const s = c.scores[id]?.score || 0; if (s > best) { best = s; winnerId = id } }
      c.winnerId = winnerId
      c.active = false
    } else {
      c.round += 1
      room.currentSingerId = c.order[c.round - 1]
    }
    broadcastState(code)
  })

  socket.on('compete-reset', ({ code }) => {
    const room = liveRooms.get(code)
    if (room) { room.compete = null; broadcastState(code) }
  })

  socket.on('disconnect', () => {
    const code = socket.data.room
    const room = code && liveRooms.get(code)
    if (room) {
      room.members.delete(socket.id)
      if (room.currentSingerId === socket.id) {
        room.currentSingerId = room.members.size ? Array.from(room.members.keys())[0] : null
      }
      if (room.members.size === 0) liveRooms.delete(code)
      else broadcastState(code)
    }
  })
})

// ============ HEALTH ============
app.get('/api/health', (_, res) => res.json({ status: 'ok', rooms: rooms.size }))

httpServer.listen(PORT, () => console.log(`⚡ VYBE API + WebSocket on port ${PORT}`))
