import { defineConfig } from 'vite'
import { geaPlugin } from '@geajs/vite-plugin'
export default defineConfig({
  plugins: [geaPlugin()],
  build: {
    lib: { entry: 'src/main.js', name: 'app', formats: ['iife'], fileName: () => 'main.js' },
  },
})
