// API + WebSocket base URL.
//
// - In local dev: leave VITE_API_URL unset. Requests go to relative "/api" and the
//   Vite dev-server proxy (vite.config.ts) forwards them to the backend on :5003.
// - In production (Vercel): set VITE_API_URL to your deployed backend origin, e.g.
//   https://vybe-backend.onrender.com
//
// The socket connects to API_BASE (or same-origin in local dev).
export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

// Build an API URL. When API_BASE is empty (dev), stays relative so the proxy works.
export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  return API_BASE ? `${API_BASE}${p}` : p
}

// Socket.IO endpoint — the deployed backend origin, or same-origin locally.
export function socketUrl(): string {
  if (API_BASE) return API_BASE
  // Local dev: backend runs on :5003 while Vite serves on :3002/:3003
  return window.location.origin.replace(':3003', ':5003').replace(':3002', ':5003')
}
