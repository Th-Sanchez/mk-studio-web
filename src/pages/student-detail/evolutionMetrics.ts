import type { AnamnesisHistoryItem } from '../../types/anamnesis'

export type EvolutionMetricKey =
  | 'weight'
  | 'bmi'
  | 'bodyFat'
  | 'muscleMass'
  | 'waist'
  | 'hip'
  | 'chest'
  | 'rightArm'
  | 'rightThigh'

export interface EvolutionPoint {
  anamnesisId: string
  date: string
  value: number
  deltaFromPrevious: number | null
}

export interface EvolutionSeries {
  key: EvolutionMetricKey
  label: string
  shortLabel: string
  unit: string
  points: EvolutionPoint[]
  firstValue: number | null
  latestValue: number | null
  totalDelta: number | null
  minValue: number | null
  maxValue: number | null
}

export interface ChartCoord {
  x: number
  y: number
  point: EvolutionPoint
}

export interface ChartGeometry {
  width: number
  height: number
  padding: { top: number; right: number; bottom: number; left: number }
  coords: ChartCoord[]
  linePath: string
  areaPath: string
  yTicks: Array<{ value: number; y: number }>
}

export const EVOLUTION_METRIC_KEYS: EvolutionMetricKey[] = [
  'weight',
  'bmi',
  'bodyFat',
  'muscleMass',
]

export const PERIMETRY_METRIC_KEYS: EvolutionMetricKey[] = [
  'waist',
  'hip',
  'chest',
  'rightArm',
  'rightThigh',
]

export const ALL_EVOLUTION_METRIC_KEYS: EvolutionMetricKey[] = [
  ...EVOLUTION_METRIC_KEYS,
  ...PERIMETRY_METRIC_KEYS,
]

const METRIC_META: Record<
  EvolutionMetricKey,
  {
    label: string
    shortLabel: string
    unit: string
    extract: (item: AnamnesisHistoryItem) => number | null
  }
> = {
  weight: {
    label: 'Peso',
    shortLabel: 'Peso',
    unit: 'kg',
    extract: (item) => item.physicalAssessment.weightKg,
  },
  bmi: {
    label: 'IMC',
    shortLabel: 'IMC',
    unit: '',
    extract: (item) => {
      const { weightKg, heightCm } = item.physicalAssessment
      if (weightKg === null || heightCm === null || heightCm <= 0) {
        return null
      }
      return Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1))
    },
  },
  bodyFat: {
    label: 'Percentual de Gordura',
    shortLabel: '% Gordura',
    unit: '%',
    extract: (item) => item.physicalAssessment.bodyFatPercentage,
  },
  muscleMass: {
    label: 'Massa Muscular',
    shortLabel: 'Massa Musc.',
    unit: 'kg',
    extract: (item) => item.physicalAssessment.muscleMassKg,
  },
  waist: {
    label: 'Cintura',
    shortLabel: 'Cintura',
    unit: 'cm',
    extract: (item) => item.physicalAssessment.perimetry?.waistCm ?? null,
  },
  hip: {
    label: 'Quadril',
    shortLabel: 'Quadril',
    unit: 'cm',
    extract: (item) => item.physicalAssessment.perimetry?.hipCm ?? null,
  },
  chest: {
    label: 'Tórax',
    shortLabel: 'Tórax',
    unit: 'cm',
    extract: (item) => item.physicalAssessment.perimetry?.chestCm ?? null,
  },
  rightArm: {
    label: 'Braço D',
    shortLabel: 'Braço D',
    unit: 'cm',
    extract: (item) => item.physicalAssessment.perimetry?.rightArmCm ?? null,
  },
  rightThigh: {
    label: 'Coxa D',
    shortLabel: 'Coxa D',
    unit: 'cm',
    extract: (item) => item.physicalAssessment.perimetry?.rightThighCm ?? null,
  },
}

export function buildEvolutionSeries(
  history: AnamnesisHistoryItem[],
): Record<EvolutionMetricKey, EvolutionSeries> {
  const chronological = [...history].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )

  const result = {} as Record<EvolutionMetricKey, EvolutionSeries>

  for (const key of ALL_EVOLUTION_METRIC_KEYS) {
    const meta = METRIC_META[key]
    const points: EvolutionPoint[] = []

    for (const item of chronological) {
      const val = meta.extract(item)
      if (val === null || !Number.isFinite(val)) continue
      const prev = points.length > 0 ? points[points.length - 1].value : null
      const deltaFromPrevious = prev !== null ? Number((val - prev).toFixed(1)) : null
      points.push({
        anamnesisId: item.id,
        date: item.createdAt,
        value: Number(val.toFixed(1)),
        deltaFromPrevious,
      })
    }

    const firstValue = points.length > 0 ? points[0].value : null
    const latestValue = points.length > 0 ? points[points.length - 1].value : null
    const totalDelta =
      points.length >= 2 && firstValue !== null && latestValue !== null
        ? Number((latestValue - firstValue).toFixed(1))
        : null
    const minValue = points.length > 0 ? Math.min(...points.map((p) => p.value)) : null
    const maxValue = points.length > 0 ? Math.max(...points.map((p) => p.value)) : null

    result[key] = {
      key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      unit: meta.unit,
      points,
      firstValue,
      latestValue,
      totalDelta,
      minValue,
      maxValue,
    }
  }

  return result
}

export function computeChartGeometry(
  points: EvolutionPoint[],
  width = 560,
  height = 210,
): ChartGeometry {
  const padding = { top: 20, right: 20, bottom: 32, left: 48 }
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const baseY = height - padding.bottom

  if (points.length === 0) {
    return {
      width,
      height,
      padding,
      coords: [],
      linePath: '',
      areaPath: '',
      yTicks: [],
    }
  }

  const values = points.map((p) => p.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)

  let minY: number
  let maxY: number
  if (rawMax === rawMin) {
    minY = rawMin - 1
    maxY = rawMax + 1
  } else {
    const pad = (rawMax - rawMin) * 0.15
    minY = rawMin - pad
    maxY = rawMax + pad
  }

  const yRange = maxY - minY
  const toY = (value: number): number =>
    Number((padding.top + ((maxY - value) / yRange) * innerHeight).toFixed(2))

  const coords: ChartCoord[] = points.map((point, index) => {
    const x =
      points.length === 1
        ? padding.left + innerWidth / 2
        : padding.left + (index / (points.length - 1)) * innerWidth
    return {
      x: Number(x.toFixed(2)),
      y: toY(point.value),
      point,
    }
  })

  const linePath = coords
    .map((coord, idx) => `${idx === 0 ? 'M' : 'L'} ${coord.x} ${coord.y}`)
    .join(' ')

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`
      : ''

  const midValue = (maxY + minY) / 2
  const yTicks = [
    { value: Number(maxY.toFixed(1)), y: toY(maxY) },
    { value: Number(midValue.toFixed(1)), y: toY(midValue) },
    { value: Number(minY.toFixed(1)), y: toY(minY) },
  ]

  return {
    width,
    height,
    padding,
    coords,
    linePath,
    areaPath,
    yTicks,
  }
}

export function formatMetricValue(value: number | null, unit: string): string {
  if (value === null) return '—'
  const formatted = value.toFixed(1)
  if (!unit) return formatted
  return unit === '%' ? `${formatted}%` : `${formatted} ${unit}`
}

export function formatMetricDelta(delta: number | null, unit: string): string {
  if (delta === null) return '—'
  const prefix = delta > 0 ? '+' : ''
  const formatted = `${prefix}${delta.toFixed(1)}`
  if (!unit) return formatted
  return unit === '%' ? `${formatted}%` : `${formatted} ${unit}`
}

export function formatShortDateBR(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
}
