import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Camera,
  Columns2,
  Loader2,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  EVOLUTION_PHOTO_ANGLE_LABELS,
  deleteStudentEvolutionPhoto,
  fetchEvolutionPhotoBlob,
  uploadStudentEvolutionPhoto,
  type EvolutionPhotoAngle,
  type EvolutionPhotoItem,
} from '../../services/evolutionPhotoService'
import { formatDateBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface EvolutionPhotosSectionProps {
  studentId: string
  photos: EvolutionPhotoItem[]
  allowDelete?: boolean
  onPhotosChanged: () => Promise<void>
  onFeedback: (message: string) => void
  onError: (message: string) => void
}

const ANGLES: EvolutionPhotoAngle[] = ['FRONT', 'SIDE', 'BACK', 'OTHER']
const MAX_SIZE_BYTES = 5 * 1024 * 1024

function getTodayIso(): string {
  return new Date().toLocaleDateString('sv-SE')
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function EvolutionPhotosSection({
  studentId,
  photos,
  allowDelete = true,
  onPhotosChanged,
  onFeedback,
  onError,
}: EvolutionPhotosSectionProps) {
  const [angleFilter, setAngleFilter] = useState<EvolutionPhotoAngle | 'ALL'>('ALL')
  const [showUploadForm, setShowUploadForm] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [takenDate, setTakenDate] = useState(getTodayIso)
  const [angle, setAngle] = useState<EvolutionPhotoAngle>('FRONT')
  const [notes, setNotes] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Before / after comparison
  const [compareMode, setCompareMode] = useState(false)
  const [beforePhotoId, setBeforePhotoId] = useState<string>('')
  const [afterPhotoId, setAfterPhotoId] = useState<string>('')

  // Authenticated blob URLs (never permanent public links)
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({})

  const filteredPhotos = useMemo(
    () =>
      angleFilter === 'ALL'
        ? photos
        : photos.filter((photo) => photo.angle === angleFilter),
    [photos, angleFilter],
  )

  useEffect(() => {
    if (photos.length === 0) {
      return
    }
    let cancelled = false
    const createdUrls: string[] = []

    Promise.all(
      photos.map(async (photo) => {
        try {
          const { blob } = await fetchEvolutionPhotoBlob(photo.signedUrl)
          if (typeof URL.createObjectURL !== 'function') {
            return null
          }
          const objectUrl = URL.createObjectURL(blob)
          createdUrls.push(objectUrl)
          return [photo.id, objectUrl] as const
        } catch {
          return null
        }
      }),
    ).then((entries) => {
      if (cancelled) {
        for (const url of createdUrls) {
          URL.revokeObjectURL?.(url)
        }
        return
      }
      const next: Record<string, string> = {}
      for (const entry of entries) {
        if (entry) {
          next[entry[0]] = entry[1]
        }
      }
      setBlobUrls(next)
    })

    return () => {
      cancelled = true
      for (const url of createdUrls) {
        URL.revokeObjectURL?.(url)
      }
    }
  }, [photos])

  const effectiveBeforePhoto =
    filteredPhotos.find((p) => p.id === beforePhotoId) ??
    (filteredPhotos.length >= 2 ? filteredPhotos[filteredPhotos.length - 1] : null)
  const effectiveAfterPhoto =
    filteredPhotos.find((p) => p.id === afterPhotoId) ??
    (filteredPhotos.length >= 1 ? filteredPhotos[0] : null)

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_SIZE_BYTES) {
      onError('A imagem selecionada excede o limite máximo de 5 MB.')
      e.target.value = ''
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault()
    if (!selectedFile) {
      onError('Selecione uma foto (JPEG, PNG ou WebP).')
      return
    }
    if (!takenDate) {
      onError('Informe a data do registro fotográfico.')
      return
    }

    setUploading(true)
    try {
      await uploadStudentEvolutionPhoto(studentId, {
        file: selectedFile,
        takenDate,
        angle,
        notes: notes.trim() || null,
      })
      setSelectedFile(null)
      setNotes('')
      setShowUploadForm(false)
      await onPhotosChanged()
      onFeedback('Foto de evolução enviada com segurança.')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao enviar foto de evolução.')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(photoId: string) {
    setDeletingId(photoId)
    try {
      await deleteStudentEvolutionPhoto(studentId, photoId)
      await onPhotosChanged()
      onFeedback('Foto de evolução excluída.')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao excluir foto de evolução.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section
      aria-label="Fotos de evolução física"
      className="space-y-4 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-mk-rule bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <Camera className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
              Fotos de Evolução Física
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-mk-muted dark:text-mk-dark-muted">
              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                Armazenamento privado com acesso autenticado temporário e exclusão automática no
                expurgo LGPD.
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {filteredPhotos.length >= 2 && (
            <button
              type="button"
              aria-pressed={compareMode}
              onClick={() => setCompareMode((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                compareMode
                  ? 'border-mk-gold bg-mk-gold/15 text-mk-ink dark:text-mk-gold'
                  : 'border-mk-rule bg-white text-mk-ink hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Comparar antes/depois</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowUploadForm((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            <Upload className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            <span>{showUploadForm ? 'Fechar' : 'Adicionar foto'}</span>
          </button>
        </div>
      </div>

      {showUploadForm && (
        <form
          onSubmit={(e) => void handleUpload(e)}
          className="grid gap-3 rounded-xl border border-mk-rule bg-mk-surface/50 p-4 sm:grid-cols-12 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40"
        >
          <div className="sm:col-span-5">
            <label htmlFor="evolution-photo-file" className={LABEL_CLASS}>
              Arquivo (JPEG, PNG ou WebP · máx. 5 MB)
            </label>
            <input
              id="evolution-photo-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="w-full rounded-lg border border-mk-input bg-white px-3 py-1.5 text-xs text-mk-ink file:mr-3 file:rounded file:border-0 file:bg-mk-surface file:px-2 file:py-1 file:text-xs file:font-medium dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="evolution-photo-date" className={LABEL_CLASS}>
              Data do registro
            </label>
            <input
              id="evolution-photo-date"
              type="date"
              value={takenDate}
              onChange={(e) => setTakenDate(e.target.value)}
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="evolution-photo-angle" className={LABEL_CLASS}>
              Ângulo
            </label>
            <select
              id="evolution-photo-angle"
              value={angle}
              onChange={(e) => setAngle(e.target.value as EvolutionPhotoAngle)}
              className={INPUT_CLASS}
            >
              {ANGLES.map((a) => (
                <option key={a} value={a}>
                  {EVOLUTION_PHOTO_ANGLE_LABELS[a]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-9">
            <label htmlFor="evolution-photo-notes" className={LABEL_CLASS}>
              Observações (opcional)
            </label>
            <input
              id="evolution-photo-notes"
              type="text"
              maxLength={500}
              placeholder="Ex.: Mesma iluminação, avaliação 30 dias"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex items-end justify-end sm:col-span-3">
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
            >
              {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Enviar foto</span>
            </button>
          </div>
        </form>
      )}

      {/* Angle filter */}
      {photos.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar fotos por ângulo">
          <button
            type="button"
            aria-pressed={angleFilter === 'ALL'}
            onClick={() => setAngleFilter('ALL')}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
              angleFilter === 'ALL'
                ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold/15 dark:text-mk-gold'
                : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
            }`}
          >
            Todos ({photos.length})
          </button>
          {ANGLES.map((a) => {
            const count = photos.filter((p) => p.angle === a).length
            if (count === 0) return null
            return (
              <button
                key={a}
                type="button"
                aria-pressed={angleFilter === a}
                onClick={() => setAngleFilter(a)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  angleFilter === a
                    ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold/15 dark:text-mk-gold'
                    : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                }`}
              >
                {EVOLUTION_PHOTO_ANGLE_LABELS[a]} ({count})
              </button>
            )
          })}
        </div>
      )}

      {/* Before / After side-by-side comparison */}
      {compareMode && effectiveBeforePhoto && effectiveAfterPhoto && (
        <div className="grid gap-3 rounded-xl border border-mk-gold/50 bg-mk-surface/40 p-4 sm:grid-cols-2 dark:border-mk-gold/40 dark:bg-mk-dark-elevated/40">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-mk-muted dark:text-mk-dark-muted">
                Antes
              </span>
              <select
                aria-label="Selecionar foto Antes"
                value={effectiveBeforePhoto.id}
                onChange={(e) => setBeforePhotoId(e.target.value)}
                className="h-8 rounded border border-mk-input bg-white px-2 text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
              >
                {filteredPhotos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDateBR(p.takenDate)} · {EVOLUTION_PHOTO_ANGLE_LABELS[p.angle]}
                  </option>
                ))}
              </select>
            </div>
            <div className="aspect-[3/4] overflow-hidden rounded-lg border border-mk-rule bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              {blobUrls[effectiveBeforePhoto.id] ? (
                <img
                  src={blobUrls[effectiveBeforePhoto.id]}
                  alt={`Antes — ${formatDateBR(effectiveBeforePhoto.takenDate)}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-mk-muted">
                  Carregando imagem...
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-mk-gold-text dark:text-mk-gold">
                Depois
              </span>
              <select
                aria-label="Selecionar foto Depois"
                value={effectiveAfterPhoto.id}
                onChange={(e) => setAfterPhotoId(e.target.value)}
                className="h-8 rounded border border-mk-input bg-white px-2 text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
              >
                {filteredPhotos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDateBR(p.takenDate)} · {EVOLUTION_PHOTO_ANGLE_LABELS[p.angle]}
                  </option>
                ))}
              </select>
            </div>
            <div className="aspect-[3/4] overflow-hidden rounded-lg border border-mk-rule bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              {blobUrls[effectiveAfterPhoto.id] ? (
                <img
                  src={blobUrls[effectiveAfterPhoto.id]}
                  alt={`Depois — ${formatDateBR(effectiveAfterPhoto.takenDate)}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-mk-muted">
                  Carregando imagem...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Gallery grid */}
      {filteredPhotos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-mk-rule px-4 py-8 text-center dark:border-mk-dark-rule">
          <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
            Nenhuma foto de evolução registrada.
          </p>
          <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
            Envie registros de frente, lateral ou costas para acompanhar visualmente a evolução.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {filteredPhotos.map((photo) => (
            <article
              key={photo.id}
              className="overflow-hidden rounded-xl border border-mk-rule bg-mk-surface/30 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/30"
            >
              <div className="aspect-[4/5] bg-mk-surface dark:bg-mk-dark-elevated">
                {blobUrls[photo.id] ? (
                  <img
                    src={blobUrls[photo.id]}
                    alt={`Evolução ${EVOLUTION_PHOTO_ANGLE_LABELS[photo.angle]} em ${formatDateBR(photo.takenDate)}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-mk-muted dark:text-mk-dark-muted">
                    Carregando...
                  </div>
                )}
              </div>
              <div className="space-y-1 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-mk-ink dark:text-mk-ivory">
                    {formatDateBR(photo.takenDate)}
                  </span>
                  <span className="rounded border border-mk-rule bg-white px-1.5 py-0.5 text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted">
                    {EVOLUTION_PHOTO_ANGLE_LABELS[photo.angle]}
                  </span>
                </div>
                {photo.notes && (
                  <p className="text-xs text-mk-muted dark:text-mk-dark-muted">{photo.notes}</p>
                )}
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-[10px] text-mk-muted dark:text-mk-dark-muted">
                    {formatFileSize(photo.sizeBytes)}
                  </span>
                  {allowDelete && (
                    <button
                      type="button"
                      disabled={deletingId === photo.id}
                      aria-label={`Excluir foto de ${formatDateBR(photo.takenDate)}`}
                      onClick={() => void handleDelete(photo.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline disabled:opacity-40 dark:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
