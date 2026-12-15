import { vi } from 'vitest'

export function mockFetch(routes) {
  const fake = vi.fn(async (url) => {
    const key = Object.keys(routes).find((fragment) => String(url).includes(fragment))
    if (!key) throw new Error(`Unexpected fetch: ${url}`)
    const response = routes[key]
    if (response instanceof Error) throw response
    const status = response.status ?? 200
    return { ok: status >= 200 && status < 300, status, json: async () => response.body }
  })
  vi.stubGlobal('fetch', fake)
  return fake
}