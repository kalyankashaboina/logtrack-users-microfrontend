// vite.config.base.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json'

// Federation shared object (cast to any for plugin TS compatibility)
export const federationShared = (({
  react: { singleton: true, requiredVersion: pkg.dependencies.react },
  'react-dom': { singleton: true, requiredVersion: pkg.dependencies['react-dom'] }
}) as unknown) as any

export default defineConfig({
  plugins: [react()],

  define: {
    __DEV__: false,
    __PROD__: false
  },

  build: {
    target: 'esnext'
  }
})
