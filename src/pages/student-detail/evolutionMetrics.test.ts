import { describe, expect, it } from 'vitest'
import type { AnamnesisHistoryItem } from '../../types/anamnesis'
import {
  buildEvolutionSeries,
  computeChartGeometry,
  formatMetricDelta,
  formatMetricValue,
} from './evolutionMetrics'

function makeHistoryEntry(
  id: string,
  createdAt: string,
  assessment: Partial<AnamnesisHistoryItem['physicalAssessment']>,
): AnamnesisHistoryItem {
  return {
    id,
    primaryGoal: 'MUSCLE_HYPERTROPHY',
    primaryGoalOther: null,
    secondaryGoal: null,
    focusBodyArea: null,
    weeklyAvailability: 'Manhãs',
    intendedWeeklyFrequency: 4,
    physicalAssessment: {
      weightKg: null,
      heightCm: null,
      bodyFatPercentage: null,
      muscleMassKg: null,
      bloodPressure: null,
      restingHeartRate: null,
      professionalNotes: null,
      ...assessment,
    },
    hasHealthAlerts: false,
    healthAlertsCount: 0,
    healthAlerts: [],
    termsVersion: 'v1',
    signedAt: '2026-10-01T10:00:00Z',
    createdAt,
    updatedAt: createdAt,
  }
}

describe('evolutionMetrics', () => {
  it('ordena cronologicamente, calcula IMC e deltas para as 4 métricas', () => {
    const historyDescending: AnamnesisHistoryItem[] = [
      makeHistoryEntry('a3', '2026-12-01T12:00:00Z', {
        weightKg: 62.0,
        heightCm: 168,
        bodyFatPercentage: 19.5,
        muscleMassKg: 29.2,
      }),
      makeHistoryEntry('a2', '2026-11-01T12:00:00Z', {
        weightKg: 63.5,
        heightCm: 168,
        bodyFatPercentage: 21.0,
        muscleMassKg: 28.5,
      }),
      makeHistoryEntry('a1', '2026-10-01T12:00:00Z', {
        weightKg: 65.0,
        heightCm: 168,
        bodyFatPercentage: 22.5,
        muscleMassKg: 28.0,
      }),
    ]

    const series = buildEvolutionSeries(historyDescending)

    expect(series.weight.points.map((p) => p.anamnesisId)).toEqual(['a1', 'a2', 'a3'])
    expect(series.weight.points.map((p) => p.value)).toEqual([65.0, 63.5, 62.0])
    expect(series.weight.points.map((p) => p.deltaFromPrevious)).toEqual([null, -1.5, -1.5])
    expect(series.weight.firstValue).toBe(65.0)
    expect(series.weight.latestValue).toBe(62.0)
    expect(series.weight.totalDelta).toBe(-3.0)
    expect(series.weight.minValue).toBe(62.0)
    expect(series.weight.maxValue).toBe(65.0)

    expect(series.bmi.points.map((p) => p.value)).toEqual([23.0, 22.5, 22.0])
    expect(series.bmi.totalDelta).toBe(-1.0)

    expect(series.bodyFat.totalDelta).toBe(-3.0)
    expect(series.muscleMass.totalDelta).toBe(1.2)
  })

  it('ignora registros com valores nulos por métrica sem quebrar outras séries', () => {
    const history: AnamnesisHistoryItem[] = [
      makeHistoryEntry('a2', '2026-11-01T12:00:00Z', {
        weightKg: 63.0,
        heightCm: null,
        bodyFatPercentage: null,
        muscleMassKg: 28.5,
      }),
      makeHistoryEntry('a1', '2026-10-01T12:00:00Z', {
        weightKg: 64.5,
        heightCm: 168,
        bodyFatPercentage: 22.0,
        muscleMassKg: null,
      }),
    ]

    const series = buildEvolutionSeries(history)
    expect(series.weight.points).toHaveLength(2)
    expect(series.bmi.points).toHaveLength(1)
    expect(series.bmi.totalDelta).toBeNull()
    expect(series.bodyFat.points).toHaveLength(1)
    expect(series.muscleMass.points).toHaveLength(1)
  })

  it('gera geometria SVG válida para série variada e para valores constantes', () => {
    const constantPoints = [
      { anamnesisId: '1', date: '2026-10-01T12:00:00Z', value: 70.0, deltaFromPrevious: null },
      { anamnesisId: '2', date: '2026-11-01T12:00:00Z', value: 70.0, deltaFromPrevious: 0 },
    ]
    const constantGeom = computeChartGeometry(constantPoints)
    expect(constantGeom.coords).toHaveLength(2)
    for (const c of constantGeom.coords) {
      expect(Number.isFinite(c.x)).toBe(true)
      expect(Number.isFinite(c.y)).toBe(true)
    }
    expect(constantGeom.coords[0].y).toBe(constantGeom.coords[1].y)
    expect(constantGeom.linePath).toMatch(/^M .+ L .+$/)
    expect(constantGeom.areaPath).toMatch(/Z$/)

    const emptyGeom = computeChartGeometry([])
    expect(emptyGeom.coords).toEqual([])
    expect(emptyGeom.linePath).toBe('')
  })

  it('formata valores e deltas com as unidades corretas', () => {
    expect(formatMetricValue(62.8, 'kg')).toBe('62.8 kg')
    expect(formatMetricValue(22.2, '')).toBe('22.2')
    expect(formatMetricValue(20.5, '%')).toBe('20.5%')
    expect(formatMetricValue(null, 'kg')).toBe('—')

    expect(formatMetricDelta(-1.7, 'kg')).toBe('-1.7 kg')
    expect(formatMetricDelta(0.9, 'kg')).toBe('+0.9 kg')
    expect(formatMetricDelta(-0.6, '')).toBe('-0.6')
    expect(formatMetricDelta(-2.0, '%')).toBe('-2.0%')
    expect(formatMetricDelta(null, 'kg')).toBe('—')
  })

  it('calcula séries temporais e deltas de perimetria corporal (cm)', () => {
    const history: AnamnesisHistoryItem[] = [
      makeHistoryEntry('a2', '2026-12-01T12:00:00Z', {
        perimetry: {
          chestCm: 94,
          waistCm: 70,
          abdomenCm: null,
          hipCm: 98,
          rightArmCm: 32.5,
          leftArmCm: null,
          rightThighCm: 56,
          leftThighCm: null,
          calfCm: null,
        },
      }),
      makeHistoryEntry('a1', '2026-10-01T12:00:00Z', {
        perimetry: {
          chestCm: 92,
          waistCm: 74,
          abdomenCm: null,
          hipCm: 100,
          rightArmCm: 31,
          leftArmCm: null,
          rightThighCm: 55,
          leftThighCm: null,
          calfCm: null,
        },
      }),
    ]

    const series = buildEvolutionSeries(history)
    expect(series.waist.totalDelta).toBe(-4)
    expect(series.hip.totalDelta).toBe(-2)
    expect(series.chest.totalDelta).toBe(2)
    expect(series.rightArm.totalDelta).toBe(1.5)
    expect(series.rightThigh.totalDelta).toBe(1)
  })
})
