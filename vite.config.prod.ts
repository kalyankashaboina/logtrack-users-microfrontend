// vite.config.prod.ts (remote/users_app)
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

    base: '/users/',

    define: {
      __DEV__: false,
      __PROD__: true
    },

    build: {
      target: 'esnext', 
      minify: 'esbuild',
      sourcemap: false,
      cssCodeSplit: true,
      outDir: 'dist',

      // silence TS error on terserOptions
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true
        }
      } as any
    }
  })
)
