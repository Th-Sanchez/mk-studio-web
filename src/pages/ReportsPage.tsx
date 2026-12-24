import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Users,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import { clearLocalSession } from '../services/authService'
import { formatCurrencyBRL } from '../services/billingService'
import {
  exportManagerialReportCsv,
  exportManagerialReportPdf,
  fetchManagerialReport,
  type ManagerialReport,
  type OccupancyCell,
  type ReportPeriodParams,
} from '../services/reportService'

type PeriodMode = '6' | '12' | 'custom'

const HOURS = Array.from({ length: 16 }, (_, idx) => 6 + idx)
const DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-')
  if (!y || !m) return ym
  const labels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const monthIdx = Number(m) - 1
  return `${labels[monthIdx] ?? m}/${y.slice(2)}`
}

function heatCellClass(intensityPercent: number, sessionCount: number): string {
  if (sessionCount === 0) {
    return 'bg-mk-surface/50 text-mk-muted/40 dark:bg-mk-dark-elevated/40 dark:text-mk-dark-muted/30'
  }
  if (intensityPercent >= 75) {
    return 'bg-mk-gold text-mk-ink font-semibold dark:bg-mk-gold dark:text-mk-ink'
  }
  if (intensityPercent >= 50) {
    return 'bg-amber-300/80 text-mk-ink dark:bg-amber-500/55 dark:text-mk-ivory'
  }
  if (intensityPercent >= 25) {
    return 'bg-amber-200/65 text-mk-ink dark:bg-amber-700/40 dark:text-mk-ivory'
  }
  return 'bg-amber-100/70 text-mk-ink/80 dark:bg-amber-900/35 dark:text-amber-100'
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function ReportsPage() {
  const navigate = useNavigate()
  const [periodMode, setPeriodMode] = useState<PeriodMode>('6')
  const [customFromInput, setCustomFromInput] = useState('')
  const [customToInput, setCustomToInput] = useState('')
  const [appliedParams, setAppliedParams] = useState<ReportPeriodParams>({ months: 6 })

  const [report, setReport] = useState<ManagerialReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        if (!active) return null
        setLoading(true)
        setError(null)
        return fetchManagerialReport(appliedParams)
      })
      .then((data) => {
        if (!active || !data) return
        setReport(data)
        setSelectedMonth((curr) =>
          curr && data.monthlySeries.some((m) => m.month === curr)
            ? curr
            : (data.monthlySeries[data.monthlySeries.length - 1]?.month ?? null),
        )
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar os relatórios gerenciais.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [appliedParams, navigate])

  function handleSelectPreset(mode: '6' | '12') {
    setPeriodMode(mode)
    setError(null)
    setAppliedParams({ months: Number(mode) })
  }

  function handleApplyCustom() {
    if (!customFromInput || !customToInput) {
      setError('Informe o mês inicial e o mês final para aplicar o filtro personalizado.')
      return
    }
    if (customToInput < customFromInput) {
      setError('O mês final deve ser igual ou posterior ao mês inicial.')
      return
    }
    setError(null)
    setAppliedParams({ fromMonth: customFromInput, toMonth: customToInput })
  }

  async function handleExport(format: 'csv' | 'pdf') {
    setExporting(format)
    setError(null)
    try {
      const result =
        format === 'csv'
          ? await exportManagerialReportCsv(appliedParams)
          : await exportManagerialReportPdf(appliedParams)
      const fallbackName = `relatorio-gerencial.${format}`
      triggerBlobDownload(result.blob, result.filename || fallbackName)
      setFeedback(`Relatório ${format.toUpperCase()} exportado com sucesso.`)
      window.setTimeout(() => setFeedback(null), 3500)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Não foi possível exportar o relatório em ${format.toUpperCase()}.`,
      )
    } finally {
      setExporting(null)
    }
  }

  const maxRevenueCents = useMemo(() => {
    if (!report) return 0
    return report.monthlySeries.reduce(
      (max, point) => Math.max(max, point.expectedCents, point.receivedCents),
      0,
    )
  }, [report])

  const selectedPoint = useMemo(() => {
    if (!report || !selectedMonth) return null
    return report.monthlySeries.find((m) => m.month === selectedMonth) ?? null
  }, [report, selectedMonth])

  const heatmapByKey = useMemo(() => {
    const map = new Map<string, OccupancyCell>()
    if (!report) return map
    for (const cell of report.occupancyHeatmap) {
      map.set(`${cell.dayOfWeek}-${cell.hour}`, cell)
    }
    return map
  }, [report])

  const retentionPolyline = useMemo(() => {
    if (!report || report.monthlySeries.length === 0) return ''
    const width = 320
    const height = 120
    const padX = 16
    const padY = 14
    const innerW = width - padX * 2
    const innerH = height - padY * 2
    const len = report.monthlySeries.length
    return report.monthlySeries
      .map((point, idx) => {
        const x = len === 1 ? width / 2 : padX + (idx / (len - 1)) * innerW
        const y = padY + (1 - Math.max(0, Math.min(100, point.retentionRatePercent)) / 100) * innerH
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [report])

  return (
    <AppShell
      breadcrumb="Gestão › Relatórios"
      title="Relatórios"
      titleMuted="gerenciais."
      subtitle="Receita prevista vs. recebida, inadimplência, retenção e ocupação da agenda."
      headerActions={
        <>
          <button
            type="button"
            disabled={exporting !== null || loading}
            onClick={() => void handleExport('csv')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
          >
            {exporting === 'csv' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-mk-gold" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 text-mk-muted dark:text-mk-gold" aria-hidden="true" />
            )}
            <span>CSV</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null || loading}
            onClick={() => void handleExport('pdf')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
          >
            {exporting === 'pdf' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-mk-gold" aria-hidden="true" />
            ) : (
              <FileDown className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            )}
            <span>PDF</span>
          </button>
        </>
      }
    >
      {feedback && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center gap-2 rounded-lg border border-mk-rule bg-mk-ink px-4 py-3 text-xs font-medium text-white lg:bottom-6 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Filter bar */}
        <section
          aria-label="Filtro de período"
          className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-4 sm:flex-row sm:items-end sm:justify-between dark:border-mk-dark-rule dark:bg-mk-dark-surface"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={periodMode === '6'}
              onClick={() => handleSelectPreset('6')}
              className={`h-9 rounded-lg border px-3 text-xs font-medium transition ${
                periodMode === '6'
                  ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold dark:text-mk-ink'
                  : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
              }`}
            >
              6 meses
            </button>
            <button
              type="button"
              aria-pressed={periodMode === '12'}
              onClick={() => handleSelectPreset('12')}
              className={`h-9 rounded-lg border px-3 text-xs font-medium transition ${
                periodMode === '12'
                  ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold dark:text-mk-ink'
                  : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
              }`}
            >
              12 meses
            </button>
            <button
              type="button"
              aria-pressed={periodMode === 'custom'}
              onClick={() => {
                setPeriodMode('custom')
                if (!customFromInput && report) setCustomFromInput(report.fromMonth)
                if (!customToInput && report) setCustomToInput(report.toMonth)
              }}
              className={`h-9 rounded-lg border px-3 text-xs font-medium transition ${
                periodMode === 'custom'
                  ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold dark:text-mk-ink'
                  : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
              }`}
            >
              Personalizado
            </button>
          </div>

          {periodMode === 'custom' ? (
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label
                  htmlFor="report-from-month"
                  className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                >
                  De
                </label>
                <input
                  id="report-from-month"
                  type="month"
                  value={customFromInput}
                  onChange={(e) => setCustomFromInput(e.target.value)}
                  className="h-9 rounded-lg border border-mk-input bg-white px-2.5 font-mono text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                />
              </div>
              <div>
                <label
                  htmlFor="report-to-month"
                  className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                >
                  Até
                </label>
                <input
                  id="report-to-month"
                  type="month"
                  value={customToInput}
                  onChange={(e) => setCustomToInput(e.target.value)}
                  className="h-9 rounded-lg border border-mk-input bg-white px-2.5 font-mono text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCustom}
                className="h-9 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink"
              >
                Aplicar
              </button>
            </div>
          ) : (
            report && (
              <p className="font-mono text-xs tabular-nums text-mk-muted dark:text-mk-dark-muted">
                {formatMonthShort(report.fromMonth)} — {formatMonthShort(report.toMonth)} (
                {report.monthsCount} meses)
              </p>
            )
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-mk-rule bg-white py-16 text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted">
            <Loader2 className="h-5 w-5 animate-spin text-mk-gold" aria-hidden="true" />
            <p className="mt-2 text-xs">Consolidando indicadores...</p>
          </div>
        ) : !report ? null : (
          <>
            {/* KPI Bento Row */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex items-center justify-between text-xs text-mk-muted dark:text-mk-dark-muted">
                  <span>Receita recebida</span>
                  <CircleDollarSign className="h-4 w-4 text-mk-emerald" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
                  {formatCurrencyBRL(report.summary.totalReceivedCents)}
                </p>
                <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-rule">
                  <div
                    className="h-full rounded-full bg-mk-emerald"
                    style={{ width: `${Math.min(100, report.summary.collectionRatePercent)}%` }}
                  />
                </div>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-mk-muted dark:text-mk-dark-muted">
                  Previsto: {formatCurrencyBRL(report.summary.totalExpectedCents)} (
                  {report.summary.collectionRatePercent.toFixed(1)}%)
                </p>
              </article>

              <article className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex items-center justify-between text-xs text-mk-muted dark:text-mk-dark-muted">
                  <span>Inadimplência</span>
                  <AlertTriangle className="h-4 w-4 text-mk-crimson" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
                  {report.summary.delinquencyRatePercent.toFixed(1)}%
                </p>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-mk-crimson dark:text-rose-300">
                  {formatCurrencyBRL(report.summary.totalOverdueCents)} em atraso
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-mk-muted dark:text-mk-dark-muted">
                  Pendente total: {formatCurrencyBRL(report.summary.totalPendingCents)}
                </p>
              </article>

              <article className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex items-center justify-between text-xs text-mk-muted dark:text-mk-dark-muted">
                  <span>Retenção média</span>
                  <Users className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
                  {report.summary.averageRetentionRatePercent.toFixed(1)}%
                </p>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-mk-muted dark:text-mk-dark-muted">
                  {report.summary.activeStudentsNow} ativos · +{report.summary.newStudentsInPeriod}{' '}
                  novos · -{report.summary.churnedStudentsInPeriod} churn
                </p>
              </article>

              <article className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex items-center justify-between text-xs text-mk-muted dark:text-mk-dark-muted">
                  <span>Frequência &amp; pico</span>
                  <Activity className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
                  {report.summary.attendanceRatePercent.toFixed(1)}%
                </p>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-mk-muted dark:text-mk-dark-muted">
                  {report.summary.completedSessionsInPeriod}/{report.summary.totalSessionsInPeriod}{' '}
                  sessões concluídas
                </p>
                <p className="mt-0.5 text-[11px] text-mk-gold-text dark:text-mk-gold">
                  {report.summary.peakDayLabel
                    ? `Pico: ${report.summary.peakDayLabel} · ${report.summary.peakHourSlot}`
                    : 'Sem sessões no período'}
                </p>
              </article>
            </section>

            {/* Charts Row */}
            <section className="grid gap-4 lg:grid-cols-12">
              {/* Revenue Chart */}
              <article className="rounded-xl border border-mk-rule bg-white p-5 lg:col-span-7 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                      <BarChart3 className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                      Receita prevista vs. recebida
                    </h2>
                    <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      Clique em um mês para inspecionar os valores.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-mk-rule dark:bg-mk-dark-rule" />
                      Prevista
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-mk-emerald" />
                      Recebida
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid h-44 items-end gap-2" style={{ gridTemplateColumns: `repeat(${report.monthlySeries.length}, minmax(0, 1fr))` }}>
                  {report.monthlySeries.map((point) => {
                    const expectedPct =
                      maxRevenueCents > 0 ? Math.round((point.expectedCents / maxRevenueCents) * 100) : 0
                    const receivedPct =
                      maxRevenueCents > 0 ? Math.round((point.receivedCents / maxRevenueCents) * 100) : 0
                    const active = selectedMonth === point.month

                    return (
                      <button
                        key={point.month}
                        type="button"
                        onClick={() => setSelectedMonth(point.month)}
                        aria-label={`Selecionar ${formatMonthShort(point.month)}`}
                        className={`flex h-full flex-col items-center justify-end gap-2 rounded-lg px-1 pt-2 pb-1 transition ${
                          active
                            ? 'bg-mk-surface/80 dark:bg-mk-dark-elevated'
                            : 'hover:bg-mk-surface/40 dark:hover:bg-mk-dark-elevated/50'
                        }`}
                      >
                        <div className="flex h-32 w-full items-end justify-center gap-1">
                          <div
                            className="w-2.5 rounded-t bg-mk-rule transition-all dark:bg-mk-dark-rule"
                            style={{ height: `${Math.max(point.expectedCents > 0 ? 4 : 0, expectedPct)}%` }}
                            title={`Previsto: ${formatCurrencyBRL(point.expectedCents)}`}
                          />
                          <div
                            className="w-2.5 rounded-t bg-mk-emerald transition-all"
                            style={{ height: `${Math.max(point.receivedCents > 0 ? 4 : 0, receivedPct)}%` }}
                            title={`Recebido: ${formatCurrencyBRL(point.receivedCents)}`}
                          />
                        </div>
                        <span className="font-mono text-[10px] tabular-nums text-mk-muted dark:text-mk-dark-muted">
                          {formatMonthShort(point.month)}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {selectedPoint && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mk-rule pt-3 font-mono text-xs tabular-nums dark:border-mk-dark-rule">
                    <span className="font-medium text-mk-ink dark:text-mk-ivory">
                      {formatMonthShort(selectedPoint.month)}
                    </span>
                    <span className="text-mk-muted dark:text-mk-dark-muted">
                      Previsto {formatCurrencyBRL(selectedPoint.expectedCents)} · Recebido{' '}
                      <strong className="font-medium text-mk-emerald dark:text-emerald-300">
                        {formatCurrencyBRL(selectedPoint.receivedCents)}
                      </strong>{' '}
                      · Inadimpl. {selectedPoint.delinquencyRatePercent.toFixed(1)}%
                    </span>
                  </div>
                )}
              </article>

              {/* Retention & Churn Chart */}
              <article className="rounded-xl border border-mk-rule bg-white p-5 lg:col-span-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Retenção &amp; churn mensal
                </h2>
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                  Taxa de retenção estimada (%) e entradas/saídas.
                </p>

                <div className="mt-4 rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60">
                  <svg
                    viewBox="0 0 320 120"
                    className="h-32 w-full overflow-visible"
                    role="img"
                    aria-label="Gráfico de linha de retenção mensal"
                  >
                    {[25, 50, 75, 100].map((tick) => {
                      const y = 14 + (1 - tick / 100) * 92
                      return (
                        <line
                          key={tick}
                          x1="16"
                          x2="304"
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          strokeDasharray="3 3"
                          className="text-mk-rule dark:text-mk-dark-rule"
                        />
                      )
                    })}
                    {retentionPolyline && (
                      <polyline
                        fill="none"
                        stroke="#C59B27"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={retentionPolyline}
                      />
                    )}
                    {report.monthlySeries.map((point, idx) => {
                      const len = report.monthlySeries.length
                      const x = len === 1 ? 160 : 16 + (idx / (len - 1)) * 288
                      const y =
                        14 +
                        (1 - Math.max(0, Math.min(100, point.retentionRatePercent)) / 100) * 92
                      return (
                        <circle
                          key={point.month}
                          cx={x}
                          cy={y}
                          r={selectedMonth === point.month ? 4.5 : 3}
                          fill="#C59B27"
                        />
                      )
                    })}
                  </svg>
                </div>

                {selectedPoint && (
                  <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                    <div className="rounded-lg bg-mk-surface/60 p-2 text-center dark:bg-mk-dark-elevated">
                      <p className="text-[10px] text-mk-muted dark:text-mk-dark-muted">Retenção</p>
                      <p className="font-medium text-mk-ink dark:text-mk-ivory">
                        {selectedPoint.retentionRatePercent.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-lg bg-mk-surface/60 p-2 text-center dark:bg-mk-dark-elevated">
                      <p className="text-[10px] text-mk-muted dark:text-mk-dark-muted">Novos</p>
                      <p className="font-medium text-mk-emerald dark:text-emerald-300">
                        +{selectedPoint.newStudentsCount}
                      </p>
                    </div>
                    <div className="rounded-lg bg-mk-surface/60 p-2 text-center dark:bg-mk-dark-elevated">
                      <p className="text-[10px] text-mk-muted dark:text-mk-dark-muted">Churn</p>
                      <p className="font-medium text-mk-crimson dark:text-rose-300">
                        -{selectedPoint.churnedStudentsCount}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            </section>

            {/* Occupancy Heatmap */}
            <section
              aria-label="Mapa de ocupação da agenda"
              className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                    Mapa de ocupação da agenda
                  </h2>
                  <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    Sessões ativas e concluídas distribuídas por dia da semana e faixa horária
                    (06h–21h).
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-mk-muted dark:text-mk-dark-muted">
                  <span>Menor</span>
                  <span className="h-3 w-3 rounded bg-mk-surface/70 dark:bg-mk-dark-elevated" />
                  <span className="h-3 w-3 rounded bg-amber-100 dark:bg-amber-900/35" />
                  <span className="h-3 w-3 rounded bg-amber-300/80 dark:bg-amber-500/55" />
                  <span className="h-3 w-3 rounded bg-mk-gold" />
                  <span>Maior</span>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-separate border-spacing-1 text-center font-mono text-[10px] tabular-nums">
                  <thead>
                    <tr>
                      <th className="w-12 text-left text-mk-muted dark:text-mk-dark-muted">Dia</th>
                      {HOURS.map((hour) => (
                        <th key={hour} className="font-normal text-mk-muted dark:text-mk-dark-muted">
                          {String(hour).padStart(2, '0')}h
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAY_LABELS.map((dayLabel, dayIdx) => {
                      const dayOfWeek = dayIdx + 1
                      return (
                        <tr key={dayLabel}>
                          <td className="pr-1 text-left font-sans text-[11px] font-medium text-mk-ink dark:text-mk-ivory">
                            {dayLabel}
                          </td>
                          {HOURS.map((hour) => {
                            const cell = heatmapByKey.get(`${dayOfWeek}-${hour}`)
                            const count = cell?.sessionCount ?? 0
                            const intensity = cell?.intensityPercent ?? 0
                            return (
                              <td
                                key={hour}
                                aria-label={`${dayLabel} ${String(hour).padStart(2, '0')}h: ${count} sessões`}
                                title={`${dayLabel} ${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00 — ${count} sessão(ões)`}
                                className={`h-7 rounded ${heatCellClass(intensity, count)}`}
                              >
                                {count > 0 ? count : ''}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Consolidated Monthly Table */}
            <section className="rounded-xl border border-mk-rule bg-white dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <div className="border-b border-mk-rule px-5 py-3.5 dark:border-mk-dark-rule">
                <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Consolidado mensal
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-xs">
                  <thead className="border-b border-mk-rule bg-mk-paper text-[11px] text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">Mês</th>
                      <th className="px-3 py-2.5 text-right font-medium">Previsto</th>
                      <th className="px-3 py-2.5 text-right font-medium">Recebido</th>
                      <th className="px-3 py-2.5 text-right font-medium">Em atraso</th>
                      <th className="px-3 py-2.5 text-right font-medium">Inadimpl.</th>
                      <th className="px-3 py-2.5 text-center font-medium">Novos</th>
                      <th className="px-3 py-2.5 text-center font-medium">Churn</th>
                      <th className="px-3 py-2.5 text-right font-medium">Retenção</th>
                      <th className="px-4 py-2.5 text-right font-medium">Concluídas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mk-rule font-mono tabular-nums dark:divide-mk-dark-rule">
                    {report.monthlySeries.map((point) => (
                      <tr key={point.month} className="hover:bg-mk-surface/40 dark:hover:bg-mk-dark-elevated/40">
                        <td className="px-4 py-2.5 font-sans font-medium text-mk-ink dark:text-mk-ivory">
                          {formatMonthShort(point.month)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-mk-muted dark:text-mk-dark-muted">
                          {formatCurrencyBRL(point.expectedCents)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-mk-emerald dark:text-emerald-300">
                          {formatCurrencyBRL(point.receivedCents)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-mk-crimson dark:text-rose-300">
                          {formatCurrencyBRL(point.overdueCents)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-mk-ink dark:text-mk-ivory">
                          {point.delinquencyRatePercent.toFixed(1)}%
                        </td>
                        <td className="px-3 py-2.5 text-center text-mk-emerald dark:text-emerald-300">
                          +{point.newStudentsCount}
                        </td>
                        <td className="px-3 py-2.5 text-center text-mk-crimson dark:text-rose-300">
                          -{point.churnedStudentsCount}
                        </td>
                        <td className="px-3 py-2.5 text-right text-mk-ink dark:text-mk-ivory">
                          {point.retentionRatePercent.toFixed(1)}%
                        </td>
                        <td className="px-4 py-2.5 text-right text-mk-ink dark:text-mk-ivory">
                          {point.completedSessionsCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  )
}
