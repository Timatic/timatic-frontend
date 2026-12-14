# Timatic Frontend

## Build Setup

```bash
# install dependencies
$ npm install

# serve with hot reload at localhost:3000
$ nuxt
```

open http://localhost:3000/

```
herd proxy app.timatic http://localhost:3000 --secure
```

# Test a production build and launch server
```
$ npm run build --fail-on-error
$ docker-compose build
$ docker-compose up
```

open http://localhost:8080/

## End-to-end tests

Playwright drives the app in a browser against a mocked API (`e2e/support/api.js`), so no backend is needed. It starts its own dev server on port 3123.

```bash
# once, to download the browser
$ npx playwright install chromium

$ npm run test:e2e
```

## License

Copyright (c) 2025 Timatic.

You may use this software internally within your organization for any purpose. Selling, sublicensing, or providing the software to third parties for commercial gain is prohibited. See [LICENSE.txt](./LICENSE.txt) for full terms.
