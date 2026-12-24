# Smart E-Waste React Frontend

React 19, TypeScript, Vite, Tailwind CSS, Recharts, and Playwright.

## Development

```powershell
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:8080`.

## Verification

```powershell
npm run build
npm test
npm run e2e
```

The default E2E suite does not require the backend. To run the backend
registration integration test, start the Spring application and set:

```powershell
$env:RUN_BACKEND_E2E = "1"
npm run e2e
```

The model files under `public/model` are copied from the retained
`baseline-v1` model. Model metadata is verified in the browser before
inference.
