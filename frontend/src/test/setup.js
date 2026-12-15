import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

beforeEach(() => {
  const original = console.warn
  vi.spyOn(console, 'warn').mockImplementation((...args) => {
    if (String(args[0]).includes('of chart should be greater than 0')) return
    original(...args)
  })
  const originalError = console.error
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    if (String(args[0]).includes('of chart should be greater than 0')) return
    originalError(...args)
  })
})