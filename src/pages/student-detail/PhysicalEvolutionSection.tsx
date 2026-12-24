import { useId, useMemo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import type { AnamnesisHistoryItem } from '../../types/anamnesis'
import { formatDateBR } from '../../utils/formatters'
import { classifyBmi } from './constants'
import {
  ALL_EVOLUTION_METRIC_KEYS,
  buildEvolutionSeries,
  computeChartGeometry,
  EVOLUTION_METRIC_KEYS,
  formatMetricDelta,
  formatMetricValue,
  formatShortDateBR,
  PERIMETRY_METRIC_KEYS,
  type EvolutionMetricKey,
} from './evolutionMetrics'

interface PhysicalEvolutionSectionProps {
  history: AnamnesisHistoryItem[]
}

export function PhysicalEvolutionSection({ history }: PhysicalEvolutionSectionProps) {
  const gradientId = useId()
  const seriesByMetric = useMemo(() => buildEvolutionSeries(history), [history])

  const [selectedMetric, setSelectedMetric] = useState<EvolutionMetricKey | null>(null)
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)

  const firstChartableMetric =
    ALL_EVOLUTION_METRIC_KEYS.find((key) => seriesByMetric[key].points.length >= 2) ?? null
  const hasAnyPerimetryPoint = PERIMETRY_METRIC_KEYS.some(
    (key) => seriesByMetric[key].points.length > 0,
  )

  if (!firstChartableMetric) {
    return (
      <section className="space-y-3 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
          <h3 className="font-serif text-lg font-semibold tracking-tight text-black dark:text-mk-ivory">
            Evolução Física
          </h3>
        </div>
          <p className="rounded-[4px] bg-mk-alabaster/70 p-3.5 text-xs leading-relaxed text-mk-stone dark:bg-mk-elevated dark:text-mk-stone-dark">
          Registre ao menos 2 avaliações com métricas físicas ou perimetria para visualizar os
          gráficos de evolução temporal de peso, IMC, % de gordura, massa muscular e medidas.
        </p>
      </section>
    )
  }

  const activeMetric = selectedMetric ?? firstChartableMetric
  const activeSeries = seriesByMetric[activeMetric]
  const activePoint =
    activeSeries.points.find((p) => p.anamnesisId === selectedPointId) ??
    activeSeries.points[activeSeries.points.length - 1] ??
    null

  const geometry = computeChartGeometry(activeSeries.points)

  function shouldShowXAxisLabel(index: number, total: number): boolean {
    if (total <= 6) return true
    if (index === 0 || index === total - 1) return true
    const step = Math.ceil(total / 5)
    return index % step === 0
  }

  return (
    <section className="space-y-4 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
            <h3 className="font-serif text-lg font-semibold tracking-tight text-black dark:text-mk-ivory">
              Evolução Física
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-mk-stone dark:text-mk-stone-dark">
            Acompanhamento temporal ao longo de {history.length} avaliações registradas.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {EVOLUTION_METRIC_KEYS.map((key) => {
          const series = seriesByMetric[key]
          const isActive = activeMetric === key
          const deltaText =
            series.totalDelta !== null ? formatMetricDelta(series.totalDelta, series.unit) : null

          return (
            <button
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setSelectedMetric(key)
                setSelectedPointId(null)
              }}
              className={`rounded-[4px] border p-2.5 text-left transition ${
                isActive
                  ? 'border-mk-gold bg-[#FFFDF7] shadow-2xs dark:border-mk-gold dark:bg-mk-elevated'
                  : 'border-mk-hairline/70 bg-mk-alabaster/50 hover:border-black/30 dark:border-white/10 dark:bg-mk-elevated/40 dark:hover:border-white/25'
              }`}
            >
              <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark">
                {series.shortLabel}
              </span>
              <span className="mt-0.5 block font-serif text-base font-semibold text-black dark:text-mk-ivory">
                {formatMetricValue(series.latestValue, series.unit)}
              </span>
              {deltaText ? (
                <span className="mt-0.5 inline-block rounded-[2px] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-mk-gold-text shadow-2xs dark:bg-black/40 dark:text-mk-gold">
                  {deltaText}
                </span>
              ) : (
                <span className="mt-0.5 block text-[10px] text-mk-stone/80 dark:text-mk-stone-dark/80">
                  {series.points.length === 1 ? '1 ponto' : 'Sem dados'}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {hasAnyPerimetryPoint && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
            Perimetria Corporal (cm)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PERIMETRY_METRIC_KEYS.map((key) => {
              const series = seriesByMetric[key]
              if (series.points.length === 0) return null
              const isActive = activeMetric === key
              const deltaText =
                series.totalDelta !== null
                  ? formatMetricDelta(series.totalDelta, series.unit)
                  : null
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedMetric(key)
                    setSelectedPointId(null)
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                    isActive
                      ? 'border-mk-gold bg-[#FFFDF7] font-medium text-mk-ink dark:border-mk-gold dark:bg-mk-elevated dark:text-mk-gold'
                      : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                  }`}
                >
                  <span>{series.shortLabel}</span>
                  <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                    {formatMetricValue(series.latestValue, series.unit)}
                  </span>
                  {deltaText && (
                    <span className="font-mono text-[10px] text-mk-gold-text dark:text-mk-gold">
                      {deltaText}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {activeSeries.points.length < 2 ? (
        <div className="rounded-[4px] bg-mk-alabaster/70 p-4 text-center text-xs text-mk-stone dark:bg-mk-elevated dark:text-mk-stone-dark">
          Registre {activeSeries.label} em pelo menos 2 avaliações para gerar este gráfico.
        </div>
      ) : (
        <div className="space-y-3 rounded-[4px] border border-mk-hairline/70 bg-mk-alabaster/35 p-3.5 dark:border-white/10 dark:bg-mk-elevated/50">
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] bg-white px-3 py-2 text-xs shadow-2xs dark:bg-mk-charcoal">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-mk-stone dark:text-mk-stone-dark">
                  {formatDateBR(activePoint.date)}
                </span>
                <span className="font-serif text-sm font-semibold text-black dark:text-mk-ivory">
                  {formatMetricValue(activePoint.value, activeSeries.unit)}
                </span>
                {activeMetric === 'bmi' && (
                  <span className="rounded-[2px] bg-mk-alabaster px-1.5 py-0.5 text-[10px] font-medium text-black dark:bg-white/10 dark:text-mk-ivory">
                    {classifyBmi(activePoint.value)}
                  </span>
                )}
              </div>

              <span className="font-mono text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                {activePoint.deltaFromPrevious === null
                  ? 'Registro inicial'
                  : `${formatMetricDelta(activePoint.deltaFromPrevious, activeSeries.unit)} vs anterior`}
              </span>
            </div>
          )}

          <div className="w-full overflow-hidden">
            <svg
              role="img"
              aria-label={`Gráfico de evolução de ${activeSeries.label}`}
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              className="h-auto w-full select-none"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                </linearGradient>
              </defs>

              {geometry.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={geometry.padding.left}
                    y1={tick.y}
                    x2={geometry.width - geometry.padding.right}
                    y2={tick.y}
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    strokeDasharray="4 4"
                    className="text-mk-stone dark:text-white"
                  />
                  <text
                    x={geometry.padding.left - 8}
                    y={tick.y + 3}
                    textAnchor="end"
                    fontSize={10}
                    fill="currentColor"
                    className="fill-mk-stone font-mono dark:fill-mk-stone-dark"
                  >
                    {tick.value.toFixed(1)}
                  </text>
                </g>
              ))}

              <path d={geometry.areaPath} fill={`url(#${gradientId})`} />

              <path
                d={geometry.linePath}
                fill="none"
                stroke="#D4AF37"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {geometry.coords.map(({ x, y, point }, idx) => {
                const isSelected = activePoint?.anamnesisId === point.anamnesisId
                const shortDate = formatShortDateBR(point.date)
                return (
                  <g
                    key={point.anamnesisId}
                    role="button"
                    tabIndex={0}
                    aria-label={`Ponto ${shortDate}: ${formatMetricValue(point.value, activeSeries.unit)}`}
                    onClick={() => setSelectedPointId(point.anamnesisId)}
                    onMouseEnter={() => setSelectedPointId(point.anamnesisId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedPointId(point.anamnesisId)
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle cx={x} cy={y} r={14} fill="transparent" />
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? 5.5 : 4}
                      fill={isSelected ? '#D4AF37' : '#FFFFFF'}
                      stroke="#D4AF37"
                      strokeWidth={2}
                    />
                    {shouldShowXAxisLabel(idx, geometry.coords.length) && (
                      <text
                        x={x}
                        y={geometry.height - 10}
                        textAnchor="middle"
                        fontSize={10}
                        fill="currentColor"
                        className="fill-mk-stone font-mono dark:fill-mk-stone-dark"
                      >
                        {shortDate}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-[3px] bg-white px-2.5 py-1.5 dark:bg-mk-charcoal">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                Inicial
              </span>
              <span className="font-semibold text-black dark:text-mk-ivory">
                {formatMetricValue(activeSeries.firstValue, activeSeries.unit)}
              </span>
            </div>

            <div className="rounded-[3px] bg-white px-2.5 py-1.5 dark:bg-mk-charcoal">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                Atual
              </span>
              <span className="font-semibold text-black dark:text-mk-ivory">
                {formatMetricValue(activeSeries.latestValue, activeSeries.unit)}
              </span>
            </div>

            <div className="rounded-[3px] bg-white px-2.5 py-1.5 dark:bg-mk-charcoal">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                Variação Total
              </span>
              <span className="font-mono font-semibold text-mk-gold-text dark:text-mk-gold">
                {formatMetricDelta(activeSeries.totalDelta, activeSeries.unit)}
              </span>
            </div>

            <div className="rounded-[3px] bg-white px-2.5 py-1.5 dark:bg-mk-charcoal">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                Mín / Máx
              </span>
              <span className="font-semibold text-black dark:text-mk-ivory">
                {activeSeries.minValue !== null && activeSeries.maxValue !== null
                  ? `${activeSeries.minValue.toFixed(1)} / ${activeSeries.maxValue.toFixed(1)}${activeSeries.unit ? ` ${activeSeries.unit}` : ''}`
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
