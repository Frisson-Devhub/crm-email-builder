# PropCRM email editor

This example app is PropCRM's email editor. PropCRM embeds it in an iframe on Template Management → Email.
The app is static: it has no login and no backend, and it never calls the PropCRM API. PropCRM sends it what
to edit and asks it for the design when someone saves, over `window.postMessage` (see `src/bridge/`).

Changed from upstream: the sample templates, Share, JSON import/export, the HTML/JSON tabs, the raw Html block
(including its package, `packages/block-html`, and its entry in the renderer), the GitHub Pages workflow and
Waypoint branding are removed. Added: the bridge, the Empty and Default starting points
(`src/getConfiguration/index.tsx`), and a merge-fields panel with copy-to-clipboard.

## Run locally

```sh
# from the repository root, once
npm ci
npm run build --ws                        # builds packages/* that the editor imports (and this app)

# then
cd examples/vite-emailbuilder-mui
npx vite                                  # http://localhost:5174, trusts http://localhost:5173 (.env.development)
```

In the CRM, set `VITE_EMAIL_EDITOR_URL=http://localhost:5174`.

## Build and host

| Setting          | Value                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------ |
| Install          | `npm ci` (repository root)                                                                 |
| Build            | `npm run build --ws` (repository root: packages first, then this app)                      |
| Output           | `examples/vite-emailbuilder-mui/dist` (static files, one page, served from `/`)            |
| Env (build time) | `VITE_ALLOWED_PARENT_ORIGINS=https://<crm domain>`: exact origins, comma separated, no `*` |

Without `VITE_ALLOWED_PARENT_ORIGINS` the editor trusts no parent page and shows "This editor is not set up".

Host it on its **own origin** (for example `https://email-editor.<domain>`), never on the CRM's domain or a
path of it: the iframe runs with `allow-scripts allow-same-origin`, which is only safe cross-origin.

Send this response header so no other site can frame the editor:

```
Content-Security-Policy: frame-ancestors https://<crm domain>
```

`public/email-assets/` holds images the Default template uses (for example `default-hero.jpg`, a 1200×600
crop of the CRM's `project-name/living-room` photo). Templates save their absolute URL, such as
`https://email-editor.<domain>/email-assets/default-hero.jpg`, and sent emails load it from there. Keep these
files at the same paths and on the same domain, and keep them public: renaming or removing one breaks the
image in every template that uses it. Templates created while running locally point at `localhost` and need
the image re-picked before real use.

`.github/workflows/ci.yaml` runs on pushes and pull requests to `main`: install, build, ESLint, Prettier,
TypeScript and the package tests. Nothing in this repository deploys by itself.
