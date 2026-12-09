# CLAUDE.md

## No feature flags in the frontend

The frontend is a static SPA (`ssr: false`), so `runtimeConfig` and `NUXT_PUBLIC_*` variables are baked in at build time. Don't use them to switch behaviour per installation. Behaviour that differs per installation comes from the backend: add it to `GET settings` (`ShowSettingsController` in timatic-backend) and read it from `useSettingsStore()`.

## Features outside the public source → a layer, in a separate build

A feature that is not part of the public source, such as billing for hosted installations, lives in its own Nuxt layer in a private repository. This repository only offers the hooks in `app/utils/extensions.js` (Admin menu items, notices under the app bar, API error handlers); the layer brings its own pages, components, stores and translations and registers them from a plugin.

There is one hosted build for all hosted installations: the same source built with `TIMATIC_LAYERS=<layer package>`, which `nuxt.config.ts` passes to `extends`. That variable only decides which layers are in a build. It never switches a feature that is in this repository, and per-installation behaviour inside a layer still comes from `GET settings`.
