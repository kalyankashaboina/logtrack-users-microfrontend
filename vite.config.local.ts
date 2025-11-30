// vite.config.local.ts (remote/users_app)
import { mergeConfig, defineConfig } from 'vite'
import base from './vite.config.base'
import federation from '@originjs/vite-plugin-federation'
import { federationShared } from './vite.config.base'

export default mergeConfig(
  base,
  defineConfig({
    plugins: [
      federation({
        name: 'users_app',
        filename: 'remoteEntry.js',
        exposes: {
          './UsersWidget': './src/UsersWidget.tsx'
        },
        shared: federationShared
      })
    ],

    server: {
      port: 3001,
      open: true,
      strictPort: true,
      host: 'localhost'
    },

    define: {
      __DEV__: true,
      __PROD__: false
    },

    build: {
      sourcemap: true
    }
  })
)
