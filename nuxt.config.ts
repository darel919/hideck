export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL ?? '/',
    head: {
      title: 'HIDeck — Keyboard & Mouse Configurator',
      meta: [
        { name: 'description', content: 'Configure keyboards and mice from your browser via WebHID — no installs, no vendor software. Profiles: Ajazz AK820 Monochrome and growing.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },
  nitro: {
    preset: 'static',
  },
})
