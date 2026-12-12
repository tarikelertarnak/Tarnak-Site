import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LoginRequiredGate } from './login-required-gate'

const replaceMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
}))

function jsonResponse(body: unknown) {
  return Promise.resolve({ json: () => Promise.resolve(body) } as Response)
}

function mockSession(body: unknown) {
  vi.stubGlobal('fetch', vi.fn(() => jsonResponse(body)))
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('/chat giriş kapısı', () => {
  it('yükleme iskeleti kalan ekranın tamamını kaplar', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(
      <LoginRequiredGate next="/chat">
        <p>sohbet içeriği</p>
      </LoginRequiredGate>,
    )
    const main = screen.getByRole('main')
    expect(main.className).toContain('h-full')
    expect(main.className).toContain('min-h-[calc(100dvh-var(--header-height))]')
    expect(main.className).toContain('bg-[var(--tsurface-0)]')
  })

  it('oturum yoksa /login?next=%2Fchat adresine yönlendirir', async () => {
    mockSession({ success: true, user: null })

    render(
      <LoginRequiredGate next="/chat">
        <p>sohbet içeriği</p>
      </LoginRequiredGate>,
    )

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/login?next=%2Fchat'))
    expect(screen.queryByText('sohbet içeriği')).toBeNull()
  })

  it('oturum varsa çocukları render eder, yönlendirme yapmaz', async () => {
    mockSession({ success: true, user: { id: 'user-1', role: 'user' } })

    render(
      <LoginRequiredGate next="/chat">
        <p>sohbet içeriği</p>
      </LoginRequiredGate>,
    )

    expect(await screen.findByText('sohbet içeriği')).toBeTruthy()
    expect(replaceMock).not.toHaveBeenCalled()
  })
})
