# PropCRM email editor

The email editor PropCRM opens on **Email → Templates**. It is a static web app that PropCRM embeds in an
iframe: people design an email from blocks (heading, text, button, image, columns and more), and PropCRM
saves the design and the HTML rendered from it. The editor has no login and no backend of its own.

It is built on [EmailBuilder.js](https://github.com/usewaypoint/email-builder-js) by Waypoint (MIT licence,
see `LICENSE`), trimmed and adapted for PropCRM.

## Layout

| Path                              | What it is                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `examples/vite-emailbuilder-mui/` | The editor app (Vite, React, MUI). Setup, hosting and security notes: [`PROPCRM.md`](examples/vite-emailbuilder-mui/PROPCRM.md) |
| `packages/block-*`                | The email blocks: avatar, button, columns, container, divider, heading, image, spacer, text                                     |
| `packages/document-core`          | Block and document schemas shared by the blocks                                                                                 |
| `packages/email-builder`          | Renders a saved design to email HTML (`renderToStaticMarkup`)                                                                   |

## Quick start

```sh
npm ci
npm run build --ws          # packages first, then the editor app
cd examples/vite-emailbuilder-mui
npx vite                    # http://localhost:5174
```

Checks (also run by `.github/workflows/ci.yaml`): `npx eslint .`, `npx prettier . --check`,
`npx tsc --noEmit`, `npm test`.
