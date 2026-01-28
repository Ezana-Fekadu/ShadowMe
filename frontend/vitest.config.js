const path = require('path')

module.exports = {
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.resolve(__dirname, 'vitest.setup.js')],
    coverage: {
      provider: 'c8',
      reporter: ['lcov', 'text']
    },
    exclude: [
      'cypress/**',
      'node_modules/**',
      '**/node_modules/**'
    ],
    include: [
      'src/**/*.{test,spec}.{js,jsx,ts,tsx}',
      'src/__tests__/**/*.{js,jsx,ts,tsx}'
    ]
  }
}
