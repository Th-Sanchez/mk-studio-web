import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PixChargeModal } from './PixChargeModal'

describe('PixChargeModal', () => {
  it('exibe QR Code Pix pela chave do estúdio, copia Copia e Cola e atualiza QR Code', async () => {
    const onRenew = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(
      <PixChargeModal
        title="Mensalidade 12/2026"
        subtitle="Maria Silva"
        amountCents={45000}
        pixCopyPaste="000201BRCODEPIX"
        pixQrCodeDataUrl="data:image/svg+xml;base64,PHN2Zy8+"
        onRenew={onRenew}
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('dialog', { name: /cobrança pix/i })).toBeInTheDocument()
    expect(screen.getByAltText(/qr code pix de mensalidade 12\/2026/i)).toBeInTheDocument()
    expect(screen.queryByText(/cartão/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /copiar pix copia e cola/i }))
    expect(await screen.findByText(/pix copia e cola copiado/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /atualizar qr code/i }))
    await waitFor(() => expect(onRenew).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: /^fechar$/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
