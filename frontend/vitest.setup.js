import '@testing-library/jest-dom'

// Polyfill / mock browser APIs that jsdom doesn't fully implement in this environment.

// Basic window.alert stub so components can call it without crashing tests.
if (typeof window !== 'undefined' && typeof window.alert === 'undefined') {
  // eslint-disable-next-line no-console
  window.alert = (msg) => console.warn('window.alert called in test:', msg)
}

// Provide a simple in-memory localStorage implementation for tests.
// On Node 22+, a WebStorage-backed localStorage may exist but throws a
// SecurityError unless NODE_LOCALSTORAGE_DIR / --localstorage-file is set.
// We always override with a safe in-memory shim for tests.
if (typeof globalThis !== 'undefined') {
  const store = new Map()

  globalThis.localStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(String(key), String(value))
    },
    removeItem(key) {
      store.delete(String(key))
    },
    clear() {
      store.clear()
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null
    },
    get length() {
      return store.size
    }
  }
}
