import { create } from 'zustand'

// Fix #7: Room themes
export type RoomTheme = 'neon-club' | 'beach-bonfire' | 'rooftop-sunset' | 'space-station' | 'retro-arcade'

export const ROOM_THEMES: { id: RoomTheme; name: string; icon: string; description: string }[] = [
  { id: 'neon-club', name: 'Neon Club', icon: '🎤', description: 'Classic karaoke vibes' },
  { id: 'beach-bonfire', name: 'Beach Bonfire', icon: '🏖️', description: 'Chill seaside jam' },
  { id: 'rooftop-sunset', name: 'Rooftop Sunset', icon: '🌆', description: 'Golden hour vibes' },
  { id: 'space-station', name: 'Space Station', icon: '🚀', description: 'Cosmic karaoke' },
  { id: 'retro-arcade', name: 'Retro Arcade', icon: '🕹️', description: '80s neon nostalgia' },
]

// Fix #8: Dance styles
export type DanceStyle = 'headbob' | 'bounce' | 'sway' | 'arms-up' | 'shoulder-shimmy' | 'clap'

// Fix #10: Throwable items
export interface ThrownItem {
  id: string
  type: 'rose' | 'tomato' | 'lighter' | 'crown' | 'teddy' | 'money'
  fromName: string
  x: number // target x position on stage
  timestamp: number
}

export const THROWABLE_ITEMS = [
  { type: 'rose', emoji: '🌹', label: 'Rose', positive: true },
  { type: 'lighter', emoji: '🔥', label: 'Lighter', positive: true },
  { type: 'crown', emoji: '👑', label: 'Crown', positive: true },
  { type: 'teddy', emoji: '🧸', label: 'Teddy', positive: true },
  { type: 'money', emoji: '💸', label: 'Money', positive: true },
  { type: 'tomato', emoji: '🍅', label: 'Tomato', positive: false },
]

// Fix #6: Song history entry
export interface HistoryEntry {
  track: { videoId: string; title: string; channel: string }
  singer: string
  playedAt: number
  score: number
}

interface RoomState {
  // Room
  roomCode: string | null
  roomTheme: RoomTheme
  isHost: boolean
  isConnected: boolean
  // Thrown items on stage
  thrownItems: ThrownItem[]
  // Song history
  songHistory: HistoryEntry[]
  // Show panels
  showThemeSelector: boolean
  showHistory: boolean
  showRoomPanel: boolean
  showThrowables: boolean
  // Actions
  setRoomTheme: (theme: RoomTheme) => void
  createRoom: (hostName: string) => Promise<string>
  joinRoom: (code: string, name: string) => Promise<boolean>
  throwItem: (type: ThrownItem['type'], fromName: string) => void
  addToHistory: (entry: HistoryEntry) => void
  toggleThemeSelector: () => void
  toggleHistory: () => void
  toggleRoomPanel: () => void
  toggleThrowables: () => void
}

const generateId = () => Math.random().toString(36).substr(2, 9)

export const useRoomStore = create<RoomState>((set, get) => ({
  roomCode: null,
  roomTheme: 'neon-club',
  isHost: false,
  isConnected: false,
  thrownItems: [],
  songHistory: [
    { track: { videoId: 'demo1', title: 'Tum Hi Ho', channel: 'Arijit Singh' }, singer: 'Arun', playedAt: Date.now() - 600000, score: 85 },
    { track: { videoId: 'demo2', title: 'Blinding Lights', channel: 'The Weeknd' }, singer: 'Priya', playedAt: Date.now() - 300000, score: 72 },
  ],
  showThemeSelector: false,
  showHistory: false,
  showRoomPanel: false,
  showThrowables: false,

  setRoomTheme: (theme) => set({ roomTheme: theme }),

  createRoom: async (hostName) => {
    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostName, theme: get().roomTheme }),
      })
      const data = await res.json()
      set({ roomCode: data.code, isHost: true, isConnected: true })
      return data.code
    } catch {
      // Offline fallback — generate local code
      const code = Math.random().toString(36).substring(2, 8).toUpperCase()
      set({ roomCode: code, isHost: true, isConnected: false })
      return code
    }
  },

  joinRoom: async (code, name) => {
    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, name }),
      })
      if (!res.ok) return false
      set({ roomCode: code, isHost: false, isConnected: true })
      return true
    } catch {
      return false
    }
  },

  throwItem: (type, fromName) => {
    const item: ThrownItem = {
      id: generateId(),
      type,
      fromName,
      x: 30 + Math.random() * 40,
      timestamp: Date.now(),
    }
    set({ thrownItems: [...get().thrownItems, item] })
    // Remove after 4 seconds
    setTimeout(() => {
      set({ thrownItems: get().thrownItems.filter(i => i.id !== item.id) })
    }, 4000)
  },

  addToHistory: (entry) => {
    set({ songHistory: [...get().songHistory, entry] })
  },

  toggleThemeSelector: () => set({ showThemeSelector: !get().showThemeSelector }),
  toggleHistory: () => set({ showHistory: !get().showHistory }),
  toggleRoomPanel: () => set({ showRoomPanel: !get().showRoomPanel }),
  toggleThrowables: () => set({ showThrowables: !get().showThrowables }),
}))
