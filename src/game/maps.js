// Predefined maps with segment targets (watts / speed / cadence)

export const MAPS = [
  {
    id: 'paulista',
    name: 'Avenida Paulista',
    location: 'São Paulo · SP',
    distance: 5.2,
    difficulty: 'easy',
    elevGain: 35,
    duration: 14,
    accent: '#2BD37A',
    icon: '🌆',
    description: 'Plano e rápido. Ótimo para aquecer ou treinos de cadência.',
    segments: [
      { id: 's1', dist: 0.8, elev: 0,   type: 'warmup',   label: 'Aquecimento',  watts: 130, speed: 24, cadence: 80 },
      { id: 's2', dist: 1.5, elev: +12, type: 'flat',     label: 'Reta da MASP', watts: 180, speed: 28, cadence: 88 },
      { id: 's3', dist: 1.2, elev: +18, type: 'sprint',   label: 'Sprint',       watts: 280, speed: 34, cadence: 95 },
      { id: 's4', dist: 1.2, elev: -10, type: 'recovery', label: 'Recuperação',  watts: 140, speed: 26, cadence: 75 },
      { id: 's5', dist: 0.5, elev: +15, type: 'sprint',   label: 'Final',        watts: 260, speed: 30, cadence: 92 },
    ],
  },
  {
    id: 'cantareira',
    name: 'Serra da Cantareira',
    location: 'São Paulo · SP',
    distance: 12.5,
    difficulty: 'medium',
    elevGain: 420,
    duration: 38,
    accent: '#FFC533',
    icon: '🌲',
    description: 'Subidas técnicas alternadas com descidas. Treino completo.',
    segments: [
      { id: 's1', dist: 1.5, elev: +20,  type: 'warmup',   label: 'Aproximação',  watts: 150, speed: 22, cadence: 78 },
      { id: 's2', dist: 2.2, elev: +180, type: 'climb',    label: 'Subida 1',     watts: 240, speed: 14, cadence: 68 },
      { id: 's3', dist: 1.3, elev: -90,  type: 'descent',  label: 'Descida',      watts: 100, speed: 42, cadence: 60 },
      { id: 's4', dist: 2.5, elev: +220, type: 'climb',    label: 'Subida 2',     watts: 280, speed: 12, cadence: 65 },
      { id: 's5', dist: 1.8, elev: -180, type: 'descent',  label: 'Descida téc.', watts: 110, speed: 38, cadence: 65 },
      { id: 's6', dist: 1.8, elev: +90,  type: 'flat',     label: 'Falso plano',  watts: 200, speed: 22, cadence: 82 },
      { id: 's7', dist: 1.4, elev: -120, type: 'recovery', label: 'Volta',        watts: 140, speed: 28, cadence: 75 },
    ],
  },
  {
    id: 'graciosa',
    name: 'Estrada da Graciosa',
    location: 'Paraná · PR',
    distance: 20.8,
    difficulty: 'hard',
    elevGain: 980,
    duration: 72,
    accent: '#FF3B5C',
    icon: '🏔️',
    description: 'Épico. Subidas longas e brutais. Para atletas avançados.',
    segments: [
      { id: 's1', dist: 2.0, elev: +50,  type: 'warmup',   label: 'Aquecimento',   watts: 160, speed: 22, cadence: 80 },
      { id: 's2', dist: 4.5, elev: +380, type: 'climb',    label: 'Rampa Inicial', watts: 270, speed: 13, cadence: 65 },
      { id: 's3', dist: 1.8, elev: +0,   type: 'flat',     label: 'Patamar',       watts: 200, speed: 24, cadence: 85 },
      { id: 's4', dist: 5.2, elev: +550, type: 'climb',    label: 'Subida Mestra', watts: 320, speed: 11, cadence: 62 },
      { id: 's5', dist: 2.3, elev: -180, type: 'descent',  label: 'Mirante',       watts: 120, speed: 45, cadence: 60 },
      { id: 's6', dist: 3.5, elev: -420, type: 'descent',  label: 'Descida Longa', watts: 90,  speed: 50, cadence: 55 },
      { id: 's7', dist: 1.5, elev: -380, type: 'sprint',   label: 'Sprint Final',  watts: 290, speed: 38, cadence: 95 },
    ],
  },
]

// Compute cumulative distance + elevation points for SVG charting
export function profileFor(map) {
  let d = 0, e = 0
  const points = [{ d: 0, e: 0 }]
  map.segments.forEach((s) => {
    d += s.dist
    e += s.elev
    points.push({ d, e })
  })
  const maxE = Math.max(...points.map((p) => p.e))
  const minE = Math.min(...points.map((p) => p.e))
  return { points, maxE, minE, totalD: d }
}

// Find which segment the rider is currently in
export function segmentAtDistance(map, distance) {
  let acc = 0
  for (let i = 0; i < map.segments.length; i++) {
    const s = map.segments[i]
    if (distance >= acc && distance < acc + s.dist) {
      return { segment: s, index: i, startDist: acc, progress: (distance - acc) / s.dist }
    }
    acc += s.dist
  }
  const last = map.segments.length - 1
  return {
    segment: map.segments[last],
    index: last,
    startDist: acc - map.segments[last].dist,
    progress: 1,
  }
}

export function segmentColor(type) {
  return {
    warmup:   '#9AD6FF',
    flat:     '#2BD37A',
    sprint:   '#FF3B5C',
    climb:    '#FF8A3D',
    descent:  '#7CE0FF',
    recovery: '#A8E6CF',
  }[type] || '#9AD6FF'
}

export function segmentIcon(type) {
  return {
    warmup:   '🟢',
    flat:     '→',
    sprint:   '⚡',
    climb:    '⛰',
    descent:  '↘',
    recovery: '🌿',
  }[type] || '→'
}

export function segmentLabel(type) {
  return {
    warmup:   'AQUECIMENTO',
    flat:     'PLANO',
    sprint:   'SPRINT',
    climb:    'SUBIDA',
    descent:  'DESCIDA',
    recovery: 'RECUPERAÇÃO',
  }[type] || 'TRECHO'
}
