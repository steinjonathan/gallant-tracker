import { useState, useEffect, useRef, useCallback } from 'react'

// Simulation pattern: cycles of (watts, speed km/h, cadence rpm)
// Distance and calories are accumulated cumulatively — not reset on loop
export const SIM_FRAMES = [
  { watts: 130, speed: 22, cadence: 80 },
  { watts: 145, speed: 23, cadence: 82 },
  { watts: 160, speed: 24, cadence: 84 },
  { watts: 185, speed: 26, cadence: 88 },
  { watts: 210, speed: 28, cadence: 90 },
  { watts: 230, speed: 29, cadence: 92 },
  { watts: 250, speed: 30, cadence: 94 },
  { watts: 275, speed: 32, cadence: 96 },  // → hard zone
  { watts: 310, speed: 34, cadence: 98 },
  { watts: 330, speed: 35, cadence: 100 },
  { watts: 315, speed: 34, cadence: 98 },
  { watts: 280, speed: 32, cadence: 95 },
  { watts: 260, speed: 31, cadence: 93 },  // → med zone
  { watts: 220, speed: 29, cadence: 90 },
  { watts: 195, speed: 27, cadence: 87 },
  { watts: 175, speed: 25, cadence: 85 },
  { watts: 155, speed: 24, cadence: 83 },  // → easy zone
  { watts: 140, speed: 23, cadence: 81 },
  { watts: 130, speed: 22, cadence: 80 },
  { watts: 125, speed: 21, cadence: 78 },
]

// Advance one frame every N ms
const FRAME_INTERVAL_MS = 1500

export function useBikeSimulator() {
  const [simActive, setSimActive] = useState(false)
  const [simData, setSimData]     = useState(null)

  const frameIdx  = useRef(0)
  const distRef   = useRef(0)
  const calRef    = useRef(0)
  const intervalRef = useRef(null)

  const stopSim = useCallback(() => {
    clearInterval(intervalRef.current)
    intervalRef.current = null
  }, [])

  const startSim = useCallback(() => {
    // Reset accumulators when starting fresh
    frameIdx.current = 0
    distRef.current  = 0
    calRef.current   = 0

    const tick = () => {
      const frame = SIM_FRAMES[frameIdx.current % SIM_FRAMES.length]
      const dtSec = FRAME_INTERVAL_MS / 1000

      distRef.current += (frame.speed * dtSec) / 3600
      calRef.current  += (frame.watts * dtSec) / 1000 * 0.86

      setSimData({
        speed:    frame.speed,
        cadence:  frame.cadence,
        power:    frame.watts,
        distance: +distRef.current.toFixed(4),
        calories: +calRef.current.toFixed(1),
      })

      frameIdx.current++
    }

    tick() // fire immediately so data appears without waiting
    intervalRef.current = setInterval(tick, FRAME_INTERVAL_MS)
  }, [])

  const toggleSim = useCallback(() => {
    setSimActive((prev) => {
      if (prev) {
        stopSim()
        setSimData(null)
        return false
      } else {
        startSim()
        return true
      }
    })
  }, [startSim, stopSim])

  // Clean up on unmount
  useEffect(() => () => stopSim(), [stopSim])

  return {
    simActive,
    simData,
    simStatus: simActive ? 'connected' : 'disconnected',
    toggleSim,
  }
}
