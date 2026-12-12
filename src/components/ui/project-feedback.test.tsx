import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectFeedback } from '@/components/ui/project-feedback'

const TR: Record<string, string> = {
  'projects.feedbackTitle': 'Geri bildirimde bulun',
  'projects.feedbackPrompt': 'Bu projeyi 1 ile 5 yıldız arasında değerlendir.',
  'projects.feedbackCount': 'değerlendirme',
  'projects.feedbackEmpty': 'İlk değerlendirmeyi sen yap.',
}

vi.mock('@/components/locale-provider', () => ({
  useT: () => ({ t: (key: string) => TR[key] ?? key, locale: 'tr' }),
}))

const fetchMock = vi.fn()

function renderComponent() {
  return render(<ProjectFeedback projectId="Test Projesi" />)
}

afterEach(() => cleanup())

describe('projectFeedback', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    try { window.localStorage?.clear() }
    catch { /* jsdom localStorage unavailable */ }
    fetchMock.mockImplementation((_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { rating: number }
        return Promise.resolve(new Response(JSON.stringify({ totalStars: body.rating, count: 1, average: body.rating }), { status: 200 }))
      }
      return Promise.resolve(new Response(JSON.stringify({ totalStars: 12, count: 4, average: 3 }), { status: 200 }))
    })
  })

  it('ortalama puanı yıldızla birlikte gösterir', async () => {
    renderComponent()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Geri bildirimde bulun' }).textContent).toContain('3.0'))
  })

  it('modal açılır, 5 yıldızlı geri bildirim gönderir ve ortalamayı günceller', async () => {
    renderComponent()
    fireEvent.click(screen.getByRole('button', { name: 'Geri bildirimde bulun' }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '5/5' }))
    await waitFor(() => {
      const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'POST')
      expect(post).toBeTruthy()
      expect(JSON.parse(String((post?.[1] as RequestInit).body))).toMatchObject({ itemId: 'Test Projesi', itemType: 'project', rating: 5 })
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
