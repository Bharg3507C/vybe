import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useVybeStore } from '../stores/vybeStore'

// Animated canvas backdrop — swirling light orbs + starfield (lightweight, no three.js)
function CosmicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const stars = Array.from({ length: 120 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() * 2 + 0.3,
      tw: Math.random() * Math.PI * 2,
    }))

    const orbs = [
      { x: 0.25, y: 0.35, r: 320, color: [139, 92, 246], phase: 0 },
      { x: 0.75, y: 0.55, r: 280, color: [236, 72, 153], phase: 2 },
      { x: 0.55, y: 0.25, r: 240, color: [6, 182, 212], phase: 4 },
    ]

    const onResize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight }
    window.addEventListener('resize', onResize)

    let t = 0
    const draw = () => {
      t += 0.008
      ctx.clearRect(0, 0, w, h)

      // Soft moving gradient orbs
      orbs.forEach(o => {
        const cx = o.x * w + Math.sin(t + o.phase) * 40
        const cy = o.y * h + Math.cos(t * 0.8 + o.phase) * 40
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, o.r)
        const [r, g, b] = o.color
        grad.addColorStop(0, `rgba(${r},${g},${b},0.22)`)
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      })

      // Twinkling stars
      stars.forEach(s => {
        s.tw += 0.03
        const alpha = 0.3 + Math.sin(s.tw) * 0.3
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.z, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${alpha})`
        ctx.fill()
        s.y -= s.z * 0.15
        if (s.y < 0) { s.y = h; s.x = Math.random() * w }
      })

      raf = requestAnimationFrame(draw)
    }
    draw()

    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize) }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
}

// Equalizer bars — animated
function SoundWave({ bars = 7 }: { bars?: number }) {
  return (
    <div className="flex items-end gap-[3px] h-8 sm:h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div
          key={i}
          className="w-[3px] sm:w-1 rounded-full bg-gradient-to-t from-vb-purple via-vb-pink to-vb-blue"
          animate={{ height: ['25%', '100%', '45%', '85%', '30%'] }}
          transition={{ duration: 1 + (i % 3) * 0.2, delay: i * 0.08, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}

export default function LandingPage() {
  const { enterRoom, startDemo } = useVybeStore()
  const [phase, setPhase] = useState<'logo' | 'content'>('logo')

  useEffect(() => {
    const timer = setTimeout(() => setPhase('content'), 2200)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed inset-0 z-[500] bg-vb-dark flex items-center justify-center overflow-hidden">
      <CosmicBackdrop />

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.7)_100%)]" />

      {/* Scanline shimmer */}
      <motion.div
        className="absolute inset-x-0 h-40 bg-gradient-to-b from-transparent via-vb-purple/[0.06] to-transparent pointer-events-none"
        animate={{ y: ['-20%', '120%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      />

      <AnimatePresence mode="wait">
        {/* === LOGO ENTRANCE === */}
        {phase === 'logo' && (
          <motion.div
            key="logo"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.8, filter: 'blur(24px)' }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="text-center relative z-10"
          >
            <motion.h1
              className="text-8xl sm:text-[11rem] font-black tracking-tight bg-gradient-to-r from-vb-purple via-vb-pink to-vb-blue bg-clip-text text-transparent"
              style={{ backgroundSize: '200% 100%', filter: 'drop-shadow(0 0 60px rgba(139,92,246,0.7))' }}
              animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'], letterSpacing: ['0.15em', '0.02em'] }}
              transition={{ backgroundPosition: { duration: 3, repeat: Infinity }, letterSpacing: { duration: 1.5, ease: 'easeOut' } }}
            >
              VYBE
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: '60%' }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="h-[2px] mx-auto mt-2 bg-gradient-to-r from-transparent via-vb-pink to-transparent"
            />
          </motion.div>
        )}

        {/* === CONTENT === */}
        {phase === 'content' && (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="text-center px-6 max-w-md w-full relative z-10"
          >
            {/* Logo */}
            <motion.div
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="mb-7"
            >
              <h1
                className="text-6xl sm:text-7xl font-black tracking-tight bg-gradient-to-r from-vb-purple via-vb-pink to-vb-blue bg-clip-text text-transparent inline-block"
                style={{ filter: 'drop-shadow(0 0 30px rgba(139,92,246,0.5))' }}
              >
                VYBE
              </h1>
              <div className="flex justify-center mt-3">
                <SoundWave />
              </div>
            </motion.div>

            {/* Tagline */}
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-sm sm:text-base text-white/50 mb-8 leading-relaxed"
            >
              Step onto a living 3D stage.<br />
              <span className="text-white/80 font-medium">Sing. Vibe. Go legendary.</span>
            </motion.p>

            {/* Feature cards (glassmorphic) */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="grid grid-cols-3 gap-2 mb-8"
            >
              {[
                { icon: '🎆', label: 'Laser Show' },
                { icon: '🎤', label: 'Live Vocals' },
                { icon: '🏆', label: 'Compete' },
              ].map((f, i) => (
                <motion.div
                  key={f.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className="rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xl p-3 hover:bg-white/[0.08] hover:border-vb-purple/30 transition-all"
                >
                  <span className="text-2xl block mb-1">{f.icon}</span>
                  <span className="text-[9px] text-white/50">{f.label}</span>
                </motion.div>
              ))}
            </motion.div>

            {/* Enter Room Button */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.5 }}
            >
              <motion.button
                onClick={enterRoom}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-4 sm:py-5 rounded-2xl bg-gradient-to-r from-vb-purple to-vb-pink text-white font-bold text-base sm:text-lg shadow-xl shadow-vb-purple/40 relative overflow-hidden group"
              >
                {/* Shine sweep */}
                <motion.span
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  animate={{ x: ['-120%', '120%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1 }}
                />
                <span className="relative z-10">Enter the Stage 🎤</span>
              </motion.button>
            </motion.div>

            {/* Demo Button */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.85, duration: 0.5 }}
              className="mt-4"
            >
              <button
                onClick={startDemo}
                className="w-full py-3 sm:py-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] text-white/60 font-medium text-sm sm:text-base hover:bg-white/[0.08] hover:text-white/90 hover:border-white/[0.2] active:scale-[0.98] transition-all backdrop-blur-xl"
              >
                ▶ Watch the 30s Demo
              </button>
            </motion.div>

            {/* Footer hint */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.1, duration: 0.8 }}
              className="mt-8 text-white/25 text-[10px]"
            >
              Best with headphones 🎧 · Tap to allow audio
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
