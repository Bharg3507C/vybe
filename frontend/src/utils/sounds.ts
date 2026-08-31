// Sound effects using Web Audio API — covers all interactions

let audioCtx: AudioContext | null = null

function getCtx() {
  if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AudioContext()
  if (audioCtx.state === 'suspended') audioCtx.resume()
  return audioCtx
}

// Positive feedback ding (high pitch ascending)
export function playDing() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1)
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    osc.start(); osc.stop(ctx.currentTime + 0.3)
  } catch {}
}

// White noise applause burst
export function playApplause() {
  try {
    const ctx = getCtx()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.max(0, 1 - i / data.length)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'; filter.frequency.value = 3000
    source.connect(filter); filter.connect(gain); gain.connect(ctx.destination)
    source.start()
  } catch {}
}

// Swoosh — panel open/close transitions
export function playSwoosh() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(400, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
    osc.start(); osc.stop(ctx.currentTime + 0.2)
  } catch {}
}

// Star tap — voting stars
export function playStarTap() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(1200, ctx.currentTime)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
    osc.start(); osc.stop(ctx.currentTime + 0.15)
  } catch {}
}

// Button tap — generic button press
export function playButtonTap() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(600, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.08)
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.start(); osc.stop(ctx.currentTime + 0.08)
  } catch {}
}

// Reaction pop — emoji reactions
export function playReactionPop() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(500, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.06)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12)
    osc.start(); osc.stop(ctx.currentTime + 0.12)
  } catch {}
}

// Countdown tick — 3... 2... 1...
export function playCountdownTick() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
    osc.start(); osc.stop(ctx.currentTime + 0.15)
  } catch {}
}

// Countdown GO! — higher pitched triumphant
export function playCountdownGo() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc2.type = 'sine'
    osc.connect(gain); osc2.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.2)
    osc2.frequency.setValueAtTime(1320, ctx.currentTime)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
    osc.start(); osc2.start()
    osc.stop(ctx.currentTime + 0.4); osc2.stop(ctx.currentTime + 0.4)
  } catch {}
}

// Throw sound — item thrown at stage
export function playThrow() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(300, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.25)
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
    osc.start(); osc.stop(ctx.currentTime + 0.25)
  } catch {}
}

// Celebration fanfare — 90%+ score
export function playCelebration() {
  try {
    const ctx = getCtx()
    const notes = [523, 659, 784, 1047] // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12)
      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.12)
      gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.12 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.12 + 0.4)
      osc.start(ctx.currentTime + i * 0.12)
      osc.stop(ctx.currentTime + i * 0.12 + 0.4)
    })
  } catch {}
}

// Mic on — activation sound
export function playMicOn() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(330, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)
    osc.start(); osc.stop(ctx.currentTime + 0.2)
  } catch {}
}

// Mic off — deactivation sound
export function playMicOff() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)
    osc.start(); osc.stop(ctx.currentTime + 0.2)
  } catch {}
}

// Enter room whoosh
export function playEnterRoom() {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.connect(gain); gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(200, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.5)
    gain.gain.setValueAtTime(0.05, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.2)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.start(); osc.stop(ctx.currentTime + 0.6)
  } catch {}
}

// Beat drop — deep sub bass boom with a riser
export function playBeatDrop() {
  try {
    const ctx = getCtx()
    // Riser sweep
    const riser = ctx.createOscillator()
    const riserGain = ctx.createGain()
    riser.type = 'sawtooth'
    riser.connect(riserGain); riserGain.connect(ctx.destination)
    riser.frequency.setValueAtTime(200, ctx.currentTime)
    riser.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.6)
    riserGain.gain.setValueAtTime(0.05, ctx.currentTime)
    riserGain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.55)
    riserGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65)
    riser.start(); riser.stop(ctx.currentTime + 0.65)

    // The DROP — sub bass boom at 0.6s
    const boom = ctx.createOscillator()
    const boomGain = ctx.createGain()
    boom.type = 'sine'
    boom.connect(boomGain); boomGain.connect(ctx.destination)
    boom.frequency.setValueAtTime(120, ctx.currentTime + 0.6)
    boom.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 1.1)
    boomGain.gain.setValueAtTime(0, ctx.currentTime + 0.6)
    boomGain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.62)
    boomGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.4)
    boom.start(ctx.currentTime + 0.6); boom.stop(ctx.currentTime + 1.4)

    // Impact noise crack
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.max(0, 1 - i / data.length)
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.25, ctx.currentTime + 0.6)
    noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.9)
    noise.connect(noiseGain); noiseGain.connect(ctx.destination)
    noise.start(ctx.currentTime + 0.6)
  } catch {}
}

// Dance move blips — reuses the shared AudioContext (no leaks)
export function playDance(dance: string) {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    if (dance === 'clap') { osc.frequency.value = 200; osc.type = 'square' }
    else if (dance === 'jump') { osc.frequency.value = 150; osc.type = 'sawtooth' }
    else if (dance === 'wave') { osc.frequency.value = 600; osc.type = 'sine' }
    else { osc.frequency.value = 400; osc.type = 'triangle' }
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)
    osc.start(); osc.stop(ctx.currentTime + 0.2)
  } catch {}
}
