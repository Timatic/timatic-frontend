# CLAUDE.md

## No feature flags in the frontend

The frontend is a static SPA (`ssr: false`), so `runtimeConfig` and `NUXT_PUBLIC_*` variables are baked in at build time. Don't use them to switch behaviour per installation. Behaviour that differs per installation comes from the backend: add it to `GET settings` (`ShowSettingsController` in timatic-backend) and read it from `useSettingsStore()`.
