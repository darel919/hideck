export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL ?? '/',
    head: {
      title: 'AK820 Monochrome — Web Configurator',
      meta: [
        { name: 'description', content: 'Configure the Ajazz AK820 Monochrome (wired white-light) keyboard lighting from your browser via WebHID. No installs.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },
  nitro: {
    preset: 'static',
  },
})
