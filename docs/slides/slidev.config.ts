import { defineConfig } from 'slidev'

export default defineConfig({
  title: 'QE Studio Overview',
  theme: 'default',
  remoteAssets: true,
  fonts: {
    sans: 'Inter',
    mono: 'Fira Code',
  },
  slides: 'slides.md',
})
