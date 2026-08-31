import { useRef, useMemo, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Html } from '@react-three/drei'
import * as THREE from 'three'
import { useVybeStore } from '../stores/vybeStore'
import { useRoomStore } from '../stores/roomStore'

// ============ MOBILE DETECTION ============
const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent))

// Geometry detail levels
const GEO = {
  sphereHi: isMobile ? [12, 12] as [number, number] : [20, 20] as [number, number],
  sphereMed: isMobile ? [8, 8] as [number, number] : [16, 16] as [number, number],
  sphereLo: isMobile ? [6, 6] as [number, number] : [10, 10] as [number, number],
  capsuleHi: isMobile ? [8, 8] as [number, number] : [16, 16] as [number, number],
  capsuleMed: isMobile ? [6, 6] as [number, number] : [8, 8] as [number, number],
  torusSegs: isMobile ? 16 : 32,
  torusTube: isMobile ? 6 : 8,
  cylinderSegs: isMobile ? 16 : 32,
  ringSegs: isMobile ? 32 : 64,
  particleCount: isMobile ? 4 : 10,
  fogCount: isMobile ? 3 : 8,
}

// ============ CINEMATIC CAMERA ============
function CinematicCamera() {
  const { camera } = useThree()
  const t = useRef(0)
  // Reused vectors to avoid per-frame allocations (GC churn)
  const targetPos = useRef(new THREE.Vector3())
  const lookAt = useRef(new THREE.Vector3())

  useFrame((_, delta) => {
    t.current += delta
    const time = t.current
    // Read live state inside the frame loop (no component re-renders needed)
    const { cameraMode, cameraEnergy, isPlaying, beatDropZoom, beatPulse } = useVybeStore.getState()
    const energy = isPlaying ? cameraEnergy : 0.1

    switch (cameraMode) {
      case 'singer-zoom':
        targetPos.current.set(Math.sin(time * 0.3) * 2, 1.3 + Math.sin(time * 0.2) * 0.2, 3.5)
        lookAt.current.set(0, 1, 0)
        break
      case 'audience':
        targetPos.current.set(Math.sin(time * 0.2) * 1, 1.5, -0.5)
        lookAt.current.set(0, 1, 3)
        break
      default: {
        const r = 4.5 - energy
        const speed = 0.1 + energy * 0.12
        targetPos.current.set(Math.sin(time * speed) * r, 1.4 + Math.sin(time * 0.15) * 0.3, Math.cos(time * speed) * r + 1.5)
        lookAt.current.set(0, 1, 0.5)
      }
    }

    if (beatDropZoom && cameraMode === 'singer-zoom') {
      targetPos.current.set(0, 1.2, 1.5)
    }

    camera.position.lerp(targetPos.current, beatDropZoom ? 0.15 : 0.02)
    // Beat-synced subtle punch toward the stage
    if (isPlaying && beatPulse > 0.05) {
      camera.position.z -= beatPulse * 0.08
      camera.position.y += beatPulse * 0.02
    }
    camera.lookAt(lookAt.current)
    camera.rotation.z = Math.sin(time * 0.3) * energy * 0.03 + beatPulse * 0.008
  })

  return null
}

// ============ STYLIZED AVATAR (performance-optimized) ============
function StylizedAvatar({ position, color, role, index = 0 }: {
  position: [number, number, number]; color: string; role: 'singer' | 'audience'; index?: number
}) {
  const ref = useRef<THREE.Group>(null)
  // Only subscribe to values that gate conditional MESHES (need re-render).
  // High-frequency animation values are read live inside useFrame to avoid re-renders.
  const isPlaying = useVybeStore(s => s.isPlaying)
  const micActive = useVybeStore(s => s.micActive)
  const goldenMic = useVybeStore(s => s.goldenMic)
  const darkerColor = useMemo(() => new THREE.Color(color).multiplyScalar(0.6).getStyle(), [color])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime + index * 1.5
    const { isPlaying, crowdEnergy, audienceDance, standingOvation } = useVybeStore.getState()

    if (role === 'singer' && isPlaying) {
      ref.current.position.y = position[1] + Math.sin(t * 2.5) * 0.04
      ref.current.rotation.y = Math.sin(t * 0.6) * 0.2
      ref.current.rotation.z = Math.sin(t * 1.2) * 0.04
    } else if (role === 'audience' && isPlaying) {
      const intensity = 0.3 + (crowdEnergy / 100) * 0.7
      const isHype = crowdEnergy > 70

      if (audienceDance === 'wave') {
        const wavePhase = (t * 3 - index * 0.8) % (Math.PI * 2)
        ref.current.position.y = position[1] + Math.max(0, Math.sin(wavePhase)) * 0.15
      } else if (audienceDance === 'jump') {
        ref.current.position.y = position[1] + Math.abs(Math.sin(t * 8)) * 0.15
      } else if (audienceDance === 'spin') {
        ref.current.rotation.y += 0.1
      } else if (audienceDance === 'clap') {
        ref.current.rotation.x = Math.sin(t * 10) * 0.08
      } else {
        ref.current.position.y = position[1] + (isHype || standingOvation
          ? Math.abs(Math.sin(t * 4)) * 0.08 + (standingOvation ? 0.2 : 0)
          : Math.sin(t * 2) * 0.02 * intensity)
        ref.current.rotation.z = Math.sin(t * 1.5 + index) * 0.06 * intensity
      }
    } else {
      ref.current.position.y = position[1] + Math.sin(t * 0.8) * 0.01
    }
  })

  const isSinger = role === 'singer'
  const accessories = ['headphones', 'cap', 'glasses', 'mohawk']
  const accessory = isSinger ? 'headphones' : accessories[index % accessories.length]

  return (
    <group ref={ref} position={position}>
      {/* BODY */}
      <mesh position={[0, 0.6, 0]}>
        <capsuleGeometry args={[0.25, 0.4, ...GEO.capsuleHi]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>
      {/* Belt */}
      <mesh position={[0, 0.45, 0]}>
        <torusGeometry args={[0.25, 0.02, GEO.torusTube, GEO.torusSegs]} />
        <meshStandardMaterial color={darkerColor} roughness={0.3} metalness={0.5} />
      </mesh>
      {/* Collar */}
      {!isMobile && (
        <mesh position={[0, 0.82, 0]}>
          <torusGeometry args={[0.18, 0.025, GEO.torusTube, GEO.torusSegs]} />
          <meshStandardMaterial color={darkerColor} roughness={0.3} metalness={0.4} />
        </mesh>
      )}

      {/* HEAD */}
      <mesh position={[0, 1.0, 0]}>
        <sphereGeometry args={[0.22, ...GEO.sphereHi]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>

      {/* VISOR */}
      <mesh position={[0, 1.0, 0.15]}>
        <sphereGeometry args={[0.16, ...GEO.sphereMed, 0, Math.PI, 0, Math.PI / 1.5]} />
        <meshStandardMaterial color="#0a0a1a" roughness={0.05} metalness={0.9} transparent opacity={0.85} />
      </mesh>

      {/* EYES */}
      <mesh position={[-0.055, 1.02, 0.25]}>
        <sphereGeometry args={[0.03, ...GEO.sphereLo]} />
        <meshStandardMaterial color="#fff" emissive={color} emissiveIntensity={2} />
      </mesh>
      <mesh position={[0.055, 1.02, 0.25]}>
        <sphereGeometry args={[0.03, ...GEO.sphereLo]} />
        <meshStandardMaterial color="#fff" emissive={color} emissiveIntensity={2} />
      </mesh>
      {/* Pupils — skip on mobile */}
      {!isMobile && <>
        <mesh position={[-0.055, 1.02, 0.28]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshStandardMaterial color="#000" />
        </mesh>
        <mesh position={[0.055, 1.02, 0.28]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshStandardMaterial color="#000" />
        </mesh>
      </>}

      {/* ARMS */}
      <mesh position={[-0.28, 0.6, 0]} rotation={[0, 0, isSinger ? -0.8 : 0.3 + Math.sin(index) * 0.2]}>
        <capsuleGeometry args={[0.06, 0.18, ...GEO.capsuleMed]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0.28, 0.6, 0]} rotation={[0, 0, isSinger ? 0.8 : -0.3 - Math.sin(index) * 0.2]}>
        <capsuleGeometry args={[0.06, 0.18, ...GEO.capsuleMed]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      {/* Hands */}
      <mesh position={[-0.35, isSinger ? 0.75 : 0.5, isSinger ? 0.1 : 0]}>
        <sphereGeometry args={[0.04, ...GEO.sphereLo]} />
        <meshStandardMaterial color="#f0d0a0" roughness={0.5} />
      </mesh>
      <mesh position={[0.35, isSinger ? 0.75 : 0.5, isSinger ? 0.1 : 0]}>
        <sphereGeometry args={[0.04, ...GEO.sphereLo]} />
        <meshStandardMaterial color="#f0d0a0" roughness={0.5} />
      </mesh>

      {/* LEGS */}
      <mesh position={[-0.1, 0.15, 0]}>
        <capsuleGeometry args={[0.07, 0.12, ...GEO.capsuleMed]} />
        <meshStandardMaterial color={darkerColor} roughness={0.5} />
      </mesh>
      <mesh position={[0.1, 0.15, 0]}>
        <capsuleGeometry args={[0.07, 0.12, ...GEO.capsuleMed]} />
        <meshStandardMaterial color={darkerColor} roughness={0.5} />
      </mesh>
      {/* Shoes */}
      <mesh position={[-0.1, 0.04, 0.04]}>
        <boxGeometry args={[0.09, 0.06, 0.14]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0.1, 0.04, 0.04]}>
        <boxGeometry args={[0.09, 0.06, 0.14]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.4} />
      </mesh>

      {/* ACCESSORIES — simplified on mobile */}
      {accessory === 'headphones' && (
        <group position={[0, 1.15, 0]}>
          <mesh><torusGeometry args={[0.2, 0.02, GEO.torusTube, GEO.torusSegs, Math.PI]} /><meshStandardMaterial color="#222" metalness={0.9} /></mesh>
          <mesh position={[-0.19, -0.05, 0]}><sphereGeometry args={[0.045, ...GEO.sphereLo]} /><meshStandardMaterial color="#333" metalness={0.7} /></mesh>
          <mesh position={[0.19, -0.05, 0]}><sphereGeometry args={[0.045, ...GEO.sphereLo]} /><meshStandardMaterial color="#333" metalness={0.7} /></mesh>
          {!isMobile && <mesh position={[-0.19, -0.05, 0.04]}><sphereGeometry args={[0.015, 6, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} /></mesh>}
        </group>
      )}
      {accessory === 'cap' && (
        <group position={[0, 1.18, 0.05]} rotation={[0.1, 0, 0]}>
          <mesh><cylinderGeometry args={[0.2, 0.2, 0.06, GEO.cylinderSegs]} /><meshStandardMaterial color={darkerColor} /></mesh>
          <mesh position={[0, -0.01, 0.15]}><boxGeometry args={[0.2, 0.02, 0.12]} /><meshStandardMaterial color={darkerColor} /></mesh>
        </group>
      )}
      {accessory === 'glasses' && !isMobile && (
        <group position={[0, 1.02, 0.3]}>
          <mesh position={[-0.06, 0, 0]}><torusGeometry args={[0.035, 0.008, 8, 16]} /><meshStandardMaterial color="#ffd700" metalness={0.9} /></mesh>
          <mesh position={[0.06, 0, 0]}><torusGeometry args={[0.035, 0.008, 8, 16]} /><meshStandardMaterial color="#ffd700" metalness={0.9} /></mesh>
          <mesh position={[0, 0, 0]}><boxGeometry args={[0.03, 0.005, 0.005]} /><meshStandardMaterial color="#ffd700" metalness={0.9} /></mesh>
        </group>
      )}
      {accessory === 'mohawk' && (
        <group position={[0, 1.2, -0.02]}>
          {(isMobile ? [0, 0.14] : [0, 0.07, 0.14, 0.21]).map((y, i) => (
            <mesh key={i} position={[0, y * 0.5, -i * 0.03]}>
              <boxGeometry args={[0.04, 0.08 - i * 0.01, 0.04]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      )}

      {/* SPOTLIGHT (singer only) */}
      {isSinger && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[0.35, 0.5, GEO.ringSegs]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isPlaying ? 2.5 : 0.4} transparent opacity={0.5} />
        </mesh>
      )}

      {/* PHONE FLASHLIGHT — skip on mobile for perf */}
      {!isMobile && !isSinger && isPlaying && (
        <group position={[0.05, 1.3, 0.1]}>
          <mesh>
            <boxGeometry args={[0.04, 0.07, 0.02]} />
            <meshStandardMaterial color="#111" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.5} transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {/* MICROPHONE (singer only) */}
      {isSinger && (
        <group position={[-0.3, 0.85, 0.15]} rotation={[0.3, 0, 0.5]}>
          <mesh><cylinderGeometry args={[0.012, 0.014, 0.16, 8]} /><meshStandardMaterial color={goldenMic ? '#ffd700' : '#1a1a1a'} metalness={0.9} /></mesh>
          <mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.028, ...GEO.sphereLo]} /><meshStandardMaterial color={goldenMic ? '#ffd700' : '#333'} metalness={0.8} roughness={0.2} /></mesh>
          {!isMobile && goldenMic && (
            <Float speed={3} floatIntensity={0.5}>
              <mesh position={[0, 0.15, 0]}><sphereGeometry args={[0.015, 6, 6]} /><meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={5} transparent opacity={0.7} /></mesh>
            </Float>
          )}
          {micActive && <mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.035, ...GEO.sphereLo]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3} transparent opacity={0.4} /></mesh>}
        </group>
      )}

      {/* VOICE-REACTIVE SPOTLIGHT — intensity driven live per-frame */}
      {isSinger && isPlaying && micActive && <VoiceSpotlight />}
    </group>
  )
}

// Voice-reactive spotlight: reads micLevel live per-frame (no re-renders)
function VoiceSpotlight() {
  const light = useRef<THREE.PointLight>(null)
  useFrame(() => {
    if (light.current) light.current.intensity = useVybeStore.getState().micLevel * 8
  })
  return <pointLight ref={light} position={[0, 2, 0.5]} intensity={0} color="#ffffff" />
}

// ============ ROTATING LASER RIG ============
function LaserRig({ colors }: { colors: string[] }) {
  const group = useRef<THREE.Group>(null)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const laserShowActive = useVybeStore(s => s.laserShowActive)
  const beamCount = isMobile ? 4 : 8

  useFrame((state) => {
    if (!group.current) return
    const st = useVybeStore.getState()
    const crowdEnergy = st.crowdEnergy
    const mode = st.laserShowActive ? st.laserMode : 'off'
    const t = state.clock.elapsedTime
    // Base rotation speed scales with energy; show modes override the feel
    let speed = 0.3 + (crowdEnergy / 100) * 1.2
    if (mode === 'rave') speed = 3.5
    else if (mode === 'chase') speed = 1.8
    else if (mode === 'strobe') speed = 0.2
    group.current.rotation.y = t * speed

    group.current.children.forEach((beam, i) => {
      const mesh = beam as THREE.Mesh
      const mat = mesh.material as THREE.MeshBasicMaterial
      if (mode === 'strobe') {
        // Hard on/off flashing
        const on = Math.floor(t * 12) % 2 === 0
        mat.opacity = on ? 0.28 : 0.02
        mesh.rotation.z = 0
      } else if (mode === 'chase') {
        // Sequential beam chase
        const active = Math.floor(t * 6) % beamCount === i
        mat.opacity = active ? 0.35 : 0.05
        mesh.rotation.z = Math.sin(t * 2 + i) * 0.3
      } else if (mode === 'rave') {
        mat.opacity = 0.18 + Math.abs(Math.sin(t * 8 + i)) * 0.15
        mesh.rotation.z = Math.sin(t * 5 + i) * 0.6
      } else {
        // sweep / ambient
        mat.opacity = 0.12
        mesh.rotation.z = Math.sin(t * 2 + i) * 0.3
      }
    })
  })

  // Show the rig while playing OR whenever the player has fired up the laser show
  if (!isPlaying && !laserShowActive) return null

  return (
    <group ref={group} position={[0, 4.5, -1]}>
      {Array.from({ length: beamCount }).map((_, i) => {
        const angle = (i / beamCount) * Math.PI * 2
        const color = colors[i % colors.length]
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3]} rotation={[0, angle, Math.PI / 3.5]}>
            <coneGeometry args={[0.5, 6, 8, 1, true]} />
            <meshBasicMaterial color={color} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        )
      })}
    </group>
  )
}

// ============ AUDIO-REACTIVE FLOOR GRID ============
function ReactiveFloor({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null)
  const gridSize = isMobile ? 6 : 10
  const spacing = 0.7

  const tiles = useMemo(() => {
    const arr: [number, number, number][] = []
    for (let x = 0; x < gridSize; x++) {
      for (let z = 0; z < gridSize; z++) {
        arr.push([(x - gridSize / 2) * spacing, 0.02, (z - gridSize / 2) * spacing + 1])
      }
    }
    return arr
  }, [gridSize])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const { isPlaying, crowdEnergy, micLevel } = useVybeStore.getState()
    ref.current.children.forEach((tile, i) => {
      const mat = (tile as THREE.Mesh).material as THREE.MeshStandardMaterial
      const wave = Math.sin(t * 2 + i * 0.5) * 0.5 + 0.5
      const energy = isPlaying ? (crowdEnergy / 100) * 0.7 + micLevel * 0.5 : 0.05
      mat.emissiveIntensity = wave * energy * 3
    })
  })

  return (
    <group ref={ref}>
      {tiles.map((pos, i) => (
        <mesh key={i} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[spacing * 0.85, spacing * 0.85]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.1} transparent opacity={0.4} />
        </mesh>
      ))}
    </group>
  )
}

// ============ LED EQUALIZER WALL ============
function EqualizerWall({ colors }: { colors: string[] }) {
  const ref = useRef<THREE.Group>(null)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const barCount = isMobile ? 8 : 16
  const seeds = useMemo(() => Array.from({ length: barCount }, () => Math.random() * Math.PI * 2), [barCount])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const { isPlaying: playing, crowdEnergy, micLevel } = useVybeStore.getState()
    ref.current.children.forEach((bar, i) => {
      const base = playing ? 0.3 + (crowdEnergy / 100) * 0.6 + micLevel * 0.8 : 0.05
      const h = Math.max(0.05, (Math.sin(t * 6 + seeds[i]) * 0.5 + 0.5) * base * 2)
      bar.scale.y = h
      bar.position.y = 1.2 + h / 2
    })
  })

  return (
    <group ref={ref} position={[0, 0, -3.4]}>
      {Array.from({ length: barCount }).map((_, i) => {
        const color = colors[i % colors.length]
        const x = (i - barCount / 2) * 0.28 + 0.14
        return (
          <mesh key={i} position={[x, 1.2, 0]}>
            <boxGeometry args={[0.18, 1, 0.1]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isPlaying ? 2.5 : 0.3} />
          </mesh>
        )
      })}
    </group>
  )
}

// ============ 3D FIREWORKS / PARTICLE BURSTS ============
function Fireworks() {
  const ref = useRef<THREE.Points>(null)
  const performancePhase = useVybeStore(s => s.performancePhase)
  const active = performancePhase === 'celebrating'
  const count = isMobile ? 120 : 300

  const { positions, velocities, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const palette = [
      [0.55, 0.36, 0.96], [0.93, 0.28, 0.6], [0.02, 0.71, 0.83], [0.96, 0.62, 0.04], [1, 0.84, 0],
    ]
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const speed = 0.02 + Math.random() * 0.06
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed
      velocities[i * 3 + 1] = Math.cos(phi) * speed
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed
      const c = palette[Math.floor(Math.random() * palette.length)]
      colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2]
    }
    return { positions, velocities, colors }
  }, [count])

  const life = useRef(0)

  useFrame(() => {
    if (!ref.current) return
    const geo = ref.current.geometry
    const posAttr = geo.attributes.position as THREE.BufferAttribute
    const mat = ref.current.material as THREE.PointsMaterial

    if (active) {
      life.current += 0.016
      if (life.current > 2.2) {
        // reset burst
        for (let i = 0; i < count; i++) { posAttr.setXYZ(i, 0, 2, -1) }
        life.current = 0
      }
      for (let i = 0; i < count; i++) {
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + velocities[i * 3],
          posAttr.getY(i) + velocities[i * 3 + 1] - life.current * 0.008,
          posAttr.getZ(i) + velocities[i * 3 + 2],
        )
      }
      posAttr.needsUpdate = true
      mat.opacity = Math.max(0, 1 - life.current / 2.2)
      ref.current.visible = true
    } else {
      if (ref.current.visible) {
        for (let i = 0; i < count; i++) posAttr.setXYZ(i, 0, 2, -1)
        posAttr.needsUpdate = true
        ref.current.visible = false
      }
      life.current = 0
    }
  })

  return (
    <points ref={ref} position={[0, 2, -1]} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.06} vertexColors transparent opacity={1} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

// ============ DENSE CROWD SILHOUETTES (instanced, cheap) ============
function CrowdSilhouettes() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const rows = isMobile ? 2 : 3
  const perRow = isMobile ? 10 : 18
  const count = rows * perRow

  const transforms = useMemo(() => {
    const arr: { x: number; y: number; z: number; scale: number; phase: number }[] = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < perRow; c++) {
        const spread = 8 + r * 1.5
        arr.push({
          x: (c / (perRow - 1) - 0.5) * spread + (Math.random() - 0.5) * 0.4,
          y: 0.55 + Math.random() * 0.1,
          z: 3.6 + r * 0.9 + Math.random() * 0.2,
          scale: 0.8 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
        })
      }
    }
    return arr
  }, [count])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime
    const { isPlaying, crowdEnergy } = useVybeStore.getState()
    const hype = isPlaying ? 0.15 + (crowdEnergy / 100) * 0.35 : 0.03
    transforms.forEach((tr, i) => {
      const bob = Math.abs(Math.sin(t * 3 + tr.phase)) * hype
      dummy.position.set(tr.x, tr.y + bob, tr.z)
      dummy.scale.set(tr.scale * 0.5, tr.scale, tr.scale * 0.5)
      dummy.rotation.z = Math.sin(t * 1.5 + tr.phase) * 0.05
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <capsuleGeometry args={[0.18, 0.5, 4, 6]} />
      <meshStandardMaterial color="#05010a" roughness={1} metalness={0} />
    </instancedMesh>
  )
}

// ============ SPINNING DISCO BALL ============
function DiscoBall() {
  const ball = useRef<THREE.Mesh>(null)
  const dots = useRef<THREE.Points>(null)
  const isPlaying = useVybeStore(s => s.isPlaying)

  const dotGeo = useMemo(() => {
    const n = isMobile ? 60 : 140
    const positions = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 0.35
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    return positions
  }, [])

  useFrame((state) => {
    const spin = state.clock.elapsedTime * 0.6
    if (ball.current) ball.current.rotation.y = spin
    if (dots.current) {
      const { isPlaying: playing, beatPulse } = useVybeStore.getState()
      dots.current.rotation.y = spin
      const mat = dots.current.material as THREE.PointsMaterial
      mat.opacity = playing ? 0.5 + beatPulse * 0.5 : 0.2
      mat.size = 0.03 + beatPulse * 0.03
    }
  })

  if (isMobile && !isPlaying) return null

  return (
    <group position={[0, 3.6, 0]}>
      <mesh ref={ball}>
        <sphereGeometry args={[0.34, isMobile ? 10 : 16, isMobile ? 10 : 16]} />
        <meshStandardMaterial color="#cfd8ff" metalness={1} roughness={0.15} emissive="#8b5cf6" emissiveIntensity={isPlaying ? 0.4 : 0.1} />
      </mesh>
      <points ref={dots}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={dotGeo.length / 3} array={dotGeo} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.04} color="#ffffff" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {/* Mount rod */}
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.01, 0.01, 1, 6]} /><meshStandardMaterial color="#222" /></mesh>
    </group>
  )
}

// ============ HOLOGRAPHIC SINGER AURA ============
function SingerAura({ color }: { color: string }) {
  const g = useRef<THREE.Group>(null)
  const isPlaying = useVybeStore(s => s.isPlaying)

  useFrame((state) => {
    if (!g.current) return
    const t = state.clock.elapsedTime
    const { beatPulse, micLevel } = useVybeStore.getState()
    g.current.rotation.y = t * 0.5
    const s = 1 + beatPulse * 0.25 + micLevel * 0.3
    g.current.scale.setScalar(s)
    g.current.children.forEach((ring, i) => {
      ring.rotation.z = t * (0.3 + i * 0.2)
    })
  })

  if (!isPlaying) return null

  return (
    <group ref={g} position={[0, 0.7, -1]}>
      {[0.55, 0.7, 0.85].map((r, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.012, 8, 48]} />
          <meshBasicMaterial color={color} transparent opacity={0.4 - i * 0.1} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* Rising energy column */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.5, 0.7, 2.5, 24, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.06} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ============ CONFETTI CANNONS (stage edges) ============
function ConfettiCannons() {
  const ref = useRef<THREE.Points>(null)
  const performancePhase = useVybeStore(s => s.performancePhase)
  const active = performancePhase === 'celebrating'
  const count = isMobile ? 80 : 200

  const { positions, velocities, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const palette = [[0.55, 0.36, 0.96], [0.93, 0.28, 0.6], [0.02, 0.71, 0.83], [1, 0.84, 0], [0.06, 0.72, 0.5]]
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0
      positions[i * 3] = fromLeft ? -2.2 : 2.2
      positions[i * 3 + 1] = 0.2
      positions[i * 3 + 2] = -1
      const dir = fromLeft ? 1 : -1
      velocities[i * 3] = dir * (0.03 + Math.random() * 0.05)
      velocities[i * 3 + 1] = 0.06 + Math.random() * 0.05
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.03
      const c = palette[Math.floor(Math.random() * palette.length)]
      colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2]
    }
    return { positions, velocities, colors }
  }, [count])

  const life = useRef(0)

  useFrame(() => {
    if (!ref.current) return
    const posAttr = ref.current.geometry.attributes.position as THREE.BufferAttribute
    const mat = ref.current.material as THREE.PointsMaterial
    if (active) {
      life.current += 0.016
      if (life.current > 3) {
        for (let i = 0; i < count; i++) posAttr.setXYZ(i, i % 2 === 0 ? -2.2 : 2.2, 0.2, -1)
        life.current = 0
      }
      for (let i = 0; i < count; i++) {
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + velocities[i * 3],
          posAttr.getY(i) + velocities[i * 3 + 1] - life.current * 0.006,
          posAttr.getZ(i) + velocities[i * 3 + 2],
        )
      }
      posAttr.needsUpdate = true
      mat.opacity = Math.max(0, 1 - life.current / 3)
      ref.current.visible = true
    } else if (ref.current.visible) {
      for (let i = 0; i < count; i++) posAttr.setXYZ(i, i % 2 === 0 ? -2.2 : 2.2, 0.2, -1)
      posAttr.needsUpdate = true
      ref.current.visible = false
      life.current = 0
    }
  })

  return (
    <points ref={ref} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.07} vertexColors transparent opacity={1} depthWrite={false} />
    </points>
  )
}

// ============ PYRO FLAME JETS (stage edges) ============
function PyroJets() {
  const beatDrop = useVybeStore(s => s.beatDrop)
  const performancePhase = useVybeStore(s => s.performancePhase)
  const active = beatDrop === 'drop' || performancePhase === 'celebrating'

  // Four jet positions across the front of the stage
  const jetX = [-1.6, -0.6, 0.6, 1.6]

  return (
    <>
      {jetX.map((x, i) => (
        <PyroJet key={i} x={x} active={active} seed={i} />
      ))}
    </>
  )
}

function PyroJet({ x, active, seed }: { x: number; active: boolean; seed: number }) {
  const ref = useRef<THREE.Points>(null)
  const count = isMobile ? 20 : 40
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.15
      positions[i * 3 + 1] = Math.random() * 0.2
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.15
      speeds[i] = 0.03 + Math.random() * 0.05
    }
    return { positions, speeds }
  }, [count])

  useFrame(() => {
    if (!ref.current) return
    const posAttr = ref.current.geometry.attributes.position as THREE.BufferAttribute
    const mat = ref.current.material as THREE.PointsMaterial
    if (active) {
      for (let i = 0; i < count; i++) {
        let y = posAttr.getY(i) + speeds[i]
        if (y > 2.2) y = 0
        posAttr.setXYZ(i, (Math.random() - 0.5) * 0.15, y, (Math.random() - 0.5) * 0.15)
      }
      posAttr.needsUpdate = true
      mat.opacity = 0.85
      ref.current.visible = true
    } else if (ref.current.visible) {
      ref.current.visible = false
    }
  })

  return (
    <points ref={ref} position={[x, 0.15, -0.2]} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.18} color={seed % 2 === 0 ? '#ff7b00' : '#ffd000'} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  )
}

// ============ DYNAMIC SKY (hue-shifting backdrop dome) ============
function DynamicSky({ base }: { base: string }) {
  const ref = useRef<THREE.Mesh>(null)
  const colorA = useMemo(() => new THREE.Color(base), [base])
  const scratch = useRef(new THREE.Color())

  useFrame(() => {
    if (!ref.current) return
    const { isPlaying, hueShift, beatPulse } = useVybeStore.getState()
    const mat = ref.current.material as THREE.MeshBasicMaterial
    if (isPlaying) {
      scratch.current.setHSL((hueShift / 360), 0.5, 0.08 + beatPulse * 0.05)
      mat.color.lerp(scratch.current, 0.05)
    } else {
      mat.color.lerp(colorA, 0.05)
    }
  })

  return (
    <mesh ref={ref} scale={[-1, 1, 1]}>
      <sphereGeometry args={[30, 16, 16]} />
      <meshBasicMaterial color={base} side={THREE.BackSide} />
    </mesh>
  )
}

// ============ MOVING HEAD SPOTLIGHTS ============
function MovingSpotlights({ colors }: { colors: string[] }) {
  const l1 = useRef<THREE.SpotLight>(null)
  const l2 = useRef<THREE.SpotLight>(null)
  const isPlaying = useVybeStore(s => s.isPlaying)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (l1.current) { l1.current.position.x = Math.sin(t * 0.8) * 2; l1.current.target.position.set(Math.sin(t) * 1.5, 0, -1); l1.current.target.updateMatrixWorld() }
    if (l2.current) { l2.current.position.x = Math.cos(t * 0.6) * 2; l2.current.target.position.set(Math.cos(t * 1.2) * 1.5, 0, -1); l2.current.target.updateMatrixWorld() }
  })

  if (isMobile) return null

  return (
    <>
      <spotLight ref={l1} position={[-2, 5, 1]} angle={0.25} penumbra={0.6} intensity={isPlaying ? 5 : 0.5} color={colors[0]} distance={12} />
      <spotLight ref={l2} position={[2, 5, 1]} angle={0.25} penumbra={0.6} intensity={isPlaying ? 5 : 0.5} color={colors[1]} distance={12} />
    </>
  )
}

// Space-station starfield with stable (memoized) positions so stars don't jitter on re-render
function StarField() {
  const stars = useMemo(() =>
    Array.from({ length: 12 }, () => [
      (Math.random() - 0.5) * 8,
      2 + Math.random() * 2,
      -2.9,
    ] as [number, number, number]),
  [])
  return (
    <>
      {stars.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.02, 4, 4]} />
          <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={3} />
        </mesh>
      ))}
    </>
  )
}

// ============ KARAOKE ROOM (theme-aware, performance-optimized) ============
function KaraokeRoom() {
  const isPlaying = useVybeStore(s => s.isPlaying)
  const spotlightColor = useVybeStore(s => s.spotlightColor)
  const currentTrackTitle = useVybeStore(s => s.currentTrack?.title)
  const { roomTheme } = useRoomStore()

  const themeColors: Record<string, { floor: string; spot1: string; spot2: string }> = {
    'neon-club': { floor: '#12081a', spot1: '#ec4899', spot2: '#06b6d4' },
    'beach-bonfire': { floor: '#3d2b1a', spot1: '#f59e0b', spot2: '#ef4444' },
    'rooftop-sunset': { floor: '#2a2530', spot1: '#f97316', spot2: '#ec4899' },
    'space-station': { floor: '#050515', spot1: '#06b6d4', spot2: '#8b5cf6' },
    'retro-arcade': { floor: '#0a0a14', spot1: '#10b981', spot2: '#f59e0b' },
  }
  const tc = themeColors[roomTheme] || themeColors['neon-club']

  // Memoize random positions for particles to avoid re-randomizing each render
  const fogPositions = useMemo(() =>
    Array.from({ length: GEO.fogCount }, () => [
      (Math.random() - 0.5) * 3,
      0.15 + Math.random() * 0.1,
      -1 + (Math.random() - 0.5) * 2,
      0.15 + Math.random() * 0.2,
    ] as [number, number, number, number]),
  [])

  const particlePositions = useMemo(() =>
    Array.from({ length: GEO.particleCount }, () => [
      (Math.random() - 0.5) * 5,
      1.5 + Math.random() * 2,
      (Math.random() - 0.5) * 4,
    ] as [number, number, number]),
  [])

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color={tc.floor} roughness={0.6} />
      </mesh>

      {/* Stage */}
      <mesh position={[0, 0.06, -1]}>
        <cylinderGeometry args={[1.5, 1.7, 0.12, GEO.cylinderSegs]} />
        <meshStandardMaterial color="#1a0a2e" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, -1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, GEO.ringSegs]} />
        <meshStandardMaterial color={tc.spot1} emissive={tc.spot1} emissiveIntensity={isPlaying ? 2 : 0.4} transparent opacity={0.6} />
      </mesh>

      {/* TV Screen */}
      <mesh position={[0, 2.2, -3]}>
        <boxGeometry args={[2.8, 1.6, 0.06]} />
        <meshStandardMaterial color="#000" metalness={0.9} />
      </mesh>
      <TVScreen />

      {/* Theme decorations — skip complex ones on mobile */}
      {roomTheme === 'neon-club' && <>
        {[-1.2, 0, 1.2].map((x, i) => (
          <mesh key={i} position={[x, 1.5, -2.9]}>
            <boxGeometry args={[0.03, 2.5, 0.03]} />
            <meshStandardMaterial color={['#ec4899', '#8b5cf6', '#06b6d4'][i]} emissive={['#ec4899', '#8b5cf6', '#06b6d4'][i]} emissiveIntensity={isPlaying ? 3 : 1} />
          </mesh>
        ))}
      </>}
      {roomTheme === 'beach-bonfire' && (
        <mesh position={[0, 0.4, -1]}><coneGeometry args={[0.2, 0.6, 8]} /><meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2} transparent opacity={0.7} /></mesh>
      )}
      {!isMobile && roomTheme === 'space-station' && (
        <StarField />
      )}
      {roomTheme === 'rooftop-sunset' && (
        <mesh position={[1.5, 3, -2.9]}><sphereGeometry args={[0.8, ...GEO.sphereMed]} /><meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.5} transparent opacity={0.3} /></mesh>
      )}

      {/* Seating */}
      <mesh position={[0, 0.2, 2.5]}><boxGeometry args={[3.5, 0.2, 0.6]} /><meshStandardMaterial color="#12091a" /></mesh>

      {/* Lighting */}
      <spotLight position={[0, 5, 0]} angle={0.3} penumbra={0.4} intensity={isPlaying ? 6 : 2} color={spotlightColor || '#8b5cf6'} />
      <pointLight position={[-2, 2.5, 0]} intensity={isPlaying ? 1 : 0.3} color={tc.spot1} />
      {!isMobile && <pointLight position={[2, 2.5, 0]} intensity={isPlaying ? 1 : 0.3} color={tc.spot2} />}

      {/* NEON SONG TITLE — skip on mobile for perf */}
      {!isMobile && isPlaying && currentTrackTitle && (
        <Html position={[0, 3.2, -2]} center transform scale={0.12}
          style={{ pointerEvents: 'none', width: '600px', textAlign: 'center' }}>
          <p style={{
            fontSize: '24px', fontWeight: 900, color: '#fff', fontFamily: 'Inter',
            textShadow: `0 0 20px ${spotlightColor}, 0 0 60px ${spotlightColor}40`,
            opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '600px',
          }}>
            {currentTrackTitle?.split('(')[0]?.split('|')[0]?.trim()}
          </p>
        </Html>
      )}

      {/* STAGE FOG — reduced on mobile */}
      {isPlaying && fogPositions.map((pos, i) => (
        <Float key={`fog-${i}`} speed={0.3 + i * 0.05} floatIntensity={0.1}>
          <mesh position={[pos[0], pos[1], pos[2]]}>
            <sphereGeometry args={[pos[3], 6, 6]} />
            <meshStandardMaterial color="#8b5cf6" transparent opacity={0.03} />
          </mesh>
        </Float>
      ))}

      {/* Particles — reduced on mobile */}
      {isPlaying && particlePositions.map((pos, i) => (
        <Float key={`p-${i}`} speed={0.5 + i * 0.1} floatIntensity={0.4}>
          <mesh position={pos}>
            <sphereGeometry args={[0.012, 4, 4]} />
            <meshStandardMaterial color={[tc.spot1, tc.spot2][i % 2]} emissive={[tc.spot1, tc.spot2][i % 2]} emissiveIntensity={3} transparent opacity={0.6} />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

// TV Screen
function TVScreen() {
  const currentTrack = useVybeStore(s => s.currentTrack)
  const isPlaying = useVybeStore(s => s.isPlaying)
  return (
    <group position={[0, 2.2, -2.96]}>
      <mesh>
        <planeGeometry args={[2.6, 1.45]} />
        <meshStandardMaterial
          color={isPlaying ? '#8b5cf6' : '#111'}
          emissive={isPlaying ? '#8b5cf6' : '#111'}
          emissiveIntensity={isPlaying ? 0.3 : 0.02}
          transparent opacity={isPlaying ? 0.4 : 0.8}
        />
      </mesh>
      {currentTrack && isPlaying && (
        <Html position={[0, 0, 0.01]} center transform scale={0.15}
          style={{ width: '400px', textAlign: 'center', pointerEvents: 'none' }}>
          <div style={{ color: 'white', fontFamily: 'Inter' }}>
            <p style={{ fontSize: '14px', opacity: 0.8 }}>♪ NOW PLAYING ♪</p>
            <p style={{ fontSize: '10px', opacity: 0.4, marginTop: '6px' }}>{currentTrack.title}</p>
          </div>
        </Html>
      )}
    </group>
  )
}

// Thrown items
function ThrownItems3D() {
  const { thrownItems } = useRoomStore()
  return (
    <>
      {thrownItems.map((item) => (
        <Float key={item.id} speed={2} floatIntensity={0.5}>
          <Html position={[(item.x - 50) / 25, 0.5, -1]} center>
            <span style={{ fontSize: '28px' }}>{
              item.type === 'rose' ? '🌹' : item.type === 'tomato' ? '🍅' : item.type === 'lighter' ? '🔥' :
              item.type === 'crown' ? '👑' : item.type === 'teddy' ? '🧸' : '💸'
            }</span>
          </Html>
        </Float>
      ))}
    </>
  )
}

// ============ MAIN SCENE ============
function SingerPosition() {
  const currentSinger = useVybeStore(s => s.currentSinger)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const stageDive = useVybeStore(s => s.stageDive)
  const countdown = useVybeStore(s => s.countdown)
  const isDuet = useVybeStore(s => s.duetPartner != null)
  const groupRef = useRef<THREE.Group>(null)

  // In a duet the lead singer shifts left to make room for the partner
  const centerX = isDuet ? -0.5 : 0
  const target: [number, number, number] = stageDive
    ? [centerX, 0.5, 1.5]
    : countdown !== null
    ? [centerX - 0.3, 0.18, -0.7]   // stepping up onto stage during countdown
    : isPlaying
    ? [centerX, 0.18, -1]           // center, on the raised platform
    : [-1.5, 0.12, -0.4]            // waiting off to the side on the floor

  // Smoothly move the singer toward the target so picking a person "walks them up"
  useFrame(() => {
    if (!groupRef.current) return
    const [tx, ty, tz] = target
    groupRef.current.position.x += (tx - groupRef.current.position.x) * 0.08
    groupRef.current.position.y += (ty - groupRef.current.position.y) * 0.08
    groupRef.current.position.z += (tz - groupRef.current.position.z) * 0.08
    // Face the crowd when performing, face stage otherwise
    const targetRotY = isPlaying || countdown !== null ? 0 : 0.3
    groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.06
  })

  return (
    <group ref={groupRef} position={[-1.5, 0.12, -0.4]}>
      <StylizedAvatar
        position={[0, 0, 0]}
        color={currentSinger?.color || '#8b5cf6'}
        role="singer"
      />
      {isDuet && <TurnRing whose="A" color={currentSinger?.color || '#8b5cf6'} />}
    </group>
  )
}

// Glowing ground ring that brightens when it's this singer's line in a duet
function TurnRing({ whose, color }: { whose: 'A' | 'B'; color: string }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!ref.current) return
    const st = useVybeStore.getState()
    const turn = st.lineAssignments?.[st.currentLyricIndex] || 'A'
    const active = st.isPlaying && (turn === whose || turn === 'both')
    const mat = ref.current.material as THREE.MeshStandardMaterial
    const pulse = active ? 2.5 + Math.sin(state.clock.elapsedTime * 6) * 0.8 : 0.3
    mat.emissiveIntensity += (pulse - mat.emissiveIntensity) * 0.2
    mat.opacity += ((active ? 0.7 : 0.15) - mat.opacity) * 0.2
    const targetScale = active ? 1 : 0.85
    ref.current.scale.x += (targetScale - ref.current.scale.x) * 0.15
    ref.current.scale.y += (targetScale - ref.current.scale.y) * 0.15
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <ringGeometry args={[0.4, 0.55, GEO.ringSegs]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} transparent opacity={0.2} />
    </mesh>
  )
}

// Second singer on stage during a duet
function DuetPartnerAvatar() {
  const duetPartner = useVybeStore(s => s.duetPartner)
  const isPlaying = useVybeStore(s => s.isPlaying)
  const countdown = useVybeStore(s => s.countdown)
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!groupRef.current) return
    const active = isPlaying || countdown !== null
    const tx = 0.6, ty = active ? 0.18 : 0.12, tz = active ? -1 : -0.4
    groupRef.current.position.x += (tx - groupRef.current.position.x) * 0.08
    groupRef.current.position.y += (ty - groupRef.current.position.y) * 0.08
    groupRef.current.position.z += (tz - groupRef.current.position.z) * 0.08
  })

  if (!duetPartner) return null
  return (
    <group ref={groupRef} position={[1.6, 0.12, -0.4]}>
      <StylizedAvatar position={[0, 0, 0]} color={duetPartner.color} role="singer" index={1} />
      <TurnRing whose="B" color={duetPartner.color} />
    </group>
  )
}

export default function VybeScene() {
  const { roomTheme } = useRoomStore()
  const participants = useVybeStore(s => s.participants)
  const currentSinger = useVybeStore(s => s.currentSinger)
  const isPlaying = useVybeStore(s => s.isPlaying)

  const skyColors: Record<string, string> = {
    'neon-club': '#06030f', 'beach-bonfire': '#1a0f08', 'rooftop-sunset': '#1a0818',
    'space-station': '#000008', 'retro-arcade': '#050510',
  }

  // Per-theme FX color palette for lasers, EQ wall, floor grid
  const fxColorsByTheme: Record<string, string[]> = {
    'neon-club': ['#ec4899', '#8b5cf6', '#06b6d4'],
    'beach-bonfire': ['#f59e0b', '#ef4444', '#f97316'],
    'rooftop-sunset': ['#f97316', '#ec4899', '#8b5cf6'],
    'space-station': ['#06b6d4', '#8b5cf6', '#22d3ee'],
    'retro-arcade': ['#10b981', '#f59e0b', '#ec4899'],
  }
  const fxColors = fxColorsByTheme[roomTheme] || fxColorsByTheme['neon-club']

  const audience = participants.filter(p => p.id !== currentSinger?.id)
  const audiencePositions: [number, number, number][] = [
    [-1, 0, 2.5], [-0.3, 0, 2.6], [0.3, 0, 2.6], [1, 0, 2.5],
  ]

  // On mobile: show fewer audience members
  const audienceCount = isMobile ? 2 : 4

  return (
    <Canvas
      camera={{ position: [0, 1.5, 5], fov: 50 }}
      gl={{ antialias: !isMobile, powerPreference: isMobile ? 'low-power' : 'high-performance' }}
      dpr={isMobile ? [1, 1] : [1, 1.5]}
      style={{ background: skyColors[roomTheme] || '#06030f' }}
    >
      <CinematicCamera />
      <color attach="background" args={[skyColors[roomTheme] || '#06030f']} />
      <ambientLight intensity={isPlaying ? 0.4 : 0.15} />
      <directionalLight position={[0, 4, 3]} intensity={isPlaying ? 1.2 : 0.4} color="#ffffff" />
      <fog attach="fog" args={[skyColors[roomTheme] || '#06030f', isMobile ? 6 : 8, isMobile ? 12 : 16]} />

      <Suspense fallback={null}>
        <KaraokeRoom />
        <SingerPosition />
        <DuetPartnerAvatar />

        {/* AUDIENCE — fewer on mobile */}
        {audience.slice(0, audienceCount).map((p, i) => (
          <StylizedAvatar
            key={p.id}
            position={audiencePositions[i]}
            color={p.color}
            role="audience"
            index={i}
          />
        ))}

        <ThrownItems3D />

        {/* === EXTRAORDINARY FX === */}
        <DynamicSky base={skyColors[roomTheme] || '#06030f'} />
        <CrowdSilhouettes />
        <DiscoBall />
        <SingerAura color={currentSinger?.color || fxColors[1]} />
        <MovingSpotlights colors={fxColors} />
        <LaserRig colors={fxColors} />
        <EqualizerWall colors={fxColors} />
        <ReactiveFloor color={fxColors[0]} />
        <Fireworks />
        <ConfettiCannons />
        <PyroJets />
      </Suspense>
    </Canvas>
  )
}
