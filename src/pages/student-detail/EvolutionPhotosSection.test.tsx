import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as evolutionPhotoService from '../../services/evolutionPhotoService'
import type { EvolutionPhotoItem } from '../../services/evolutionPhotoService'
import { EvolutionPhotosSection } from './EvolutionPhotosSection'

function makePhoto(overrides: Partial<EvolutionPhotoItem> = {}): EvolutionPhotoItem {
  return {
    id: 'photo-1',
    studentId: 'student-1',
    takenDate: '2026-12-23',
    angle: 'FRONT',
    notes: 'Avaliação 30 dias',
    contentType: 'image/png',
    sizeBytes: 24576,
    uploadedByName: 'Personal MK',
    createdAt: '2026-12-23T10:00:00Z',
    signedUrl: '/admin/students/student-1/evolution-photos/photo-1/content?expires=9999999999&sig=ok',
    signedUrlExpiresAt: '2026-12-23T10:05:00Z',
    ...overrides,
  }
}

describe('EvolutionPhotosSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(evolutionPhotoService, 'fetchEvolutionPhotoBlob').mockResolvedValue({
      blob: new Blob(['fake'], { type: 'image/png' }),
      filename: 'foto.png',
    })
  })

  it('carrega galeria privada, permite comparação antes/depois e oculta exclusão para instrutor', async () => {
    const user = userEvent.setup()
    const photos = [
      makePhoto({ id: 'photo-2', takenDate: '2026-12-23', angle: 'FRONT' }),
      makePhoto({ id: 'photo-1', takenDate: '2026-11-23', angle: 'FRONT', notes: 'Inicial' }),
    ]

    render(
      <EvolutionPhotosSection
        studentId="student-1"
        photos={photos}
        allowDelete={false}
        onPhotosChanged={vi.fn()}
        onFeedback={vi.fn()}
        onError={vi.fn()}
      />,
    )

    expect(screen.getByText(/armazenamento privado/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir foto/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /comparar antes\/depois/i }))
    expect(screen.getByLabelText(/selecionar foto antes/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/selecionar foto depois/i)).toBeInTheDocument()
  })

  it('envia nova foto e atualiza a lista', async () => {
    const uploadSpy = vi
      .spyOn(evolutionPhotoService, 'uploadStudentEvolutionPhoto')
      .mockResolvedValue(makePhoto())
    const onPhotosChanged = vi.fn().mockResolvedValue(undefined)
    const onFeedback = vi.fn()
    const user = userEvent.setup()

    render(
      <EvolutionPhotosSection
        studentId="student-1"
        photos={[]}
        onPhotosChanged={onPhotosChanged}
        onFeedback={onFeedback}
        onError={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /adicionar foto/i }))
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'frente.png', {
      type: 'image/png',
    })
    await user.upload(screen.getByLabelText(/arquivo/i), file)
    await user.type(screen.getByLabelText(/observações/i), 'Registro inicial')
    await user.click(screen.getByRole('button', { name: /enviar foto/i }))

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        'student-1',
        expect.objectContaining({
          file,
          angle: 'FRONT',
          notes: 'Registro inicial',
        }),
      )
      expect(onPhotosChanged).toHaveBeenCalledTimes(1)
      expect(onFeedback).toHaveBeenCalledWith('Foto de evolução enviada com segurança.')
    })
  })
})
