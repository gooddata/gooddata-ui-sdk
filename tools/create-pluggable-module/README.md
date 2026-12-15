# @gooddata/create-pluggable-module

Scaffolder for GoodData pluggable applications. Generates a `module/` (the federated app) and `harness/` (a thin host for running it standalone) under your repo's `modules/` directory, with all the wiring required to build, run, and federate the result.

## Usage

```sh
npm init @gooddata/pluggable-module
```

`npm init` resolves this package and runs its CLI. You'll be prompted for:

- **App name** — must start with `gdc-` (e.g. `gdc-revenue-tracker`)
- **Title** — the en-US display name shown in the host menu
- **Module kind** — type its number: `1` for `application` (a pluggable app with a route and a menu item), `2` for `headless` (a module without UI that the host mounts once per page, for example a telemetry provider) or `3` for `host-ui` (a host UI module that replaces the default header, navigation and layout of the host)
- **Scope** — `workspace` (per-workspace app) or `organization` (org-wide app). Asked only for an application.
- **Maintainer** — the owner of the new module, preferably an email. It becomes the `author` of both packages.
- **Destination path** _(optional)_ — defaults to `./modules/<app-name>/`

The scaffolder detects your package manager (`npm`, `yarn`, `pnpm`) from the repo's lockfile. Without a lockfile, `pnpm-workspace.yaml` or `.yarnrc.yml` decides. It installs the dependencies once the files are in place:

- **Rush repo** (`rush.json`): the harness depends on the module through `workspace:*`. The scaffolder registers the new packages in `rush.json` and runs one install at the repo root.
- **pnpm workspace** (`pnpm-workspace.yaml`): the harness depends on the module through `workspace:*`, and one install runs at the repo root.
- **Yarn 2+ workspace** (`.yarnrc.yml` and `workspaces` in the root `package.json`): the harness depends on the module through `workspace:*`, and one install runs at the repo root.
- **Any other repo**: the harness depends on the module through `file:../module` with npm, or `link:../module` with pnpm and Yarn (their `file:` copies the folder, so the harness would miss module edits). The install runs in `module/` and then in `harness/`.

In a pnpm or Yarn 2+ workspace, the workspace package globs must include the new `module/` and `harness/` folders. If they do not, the scaffolder skips the install and tells you which glob to add.

The scaffolded projects use TypeScript 6, also for `tsc`, because the ESLint toolchain (`@typescript-eslint`, `eslint-plugin-sonarjs`) does not support TypeScript 7. npm cannot give the ESLint toolchain a different TypeScript than the project. Projects scaffolded inside gdc-ui stay on TypeScript 7, because the gdc-ui pnpm hook gives the ESLint toolchain its own TypeScript 6.

## What you get

```
modules/<app-name>/
├── module/      # The federated pluggable app — Module Federation remote, built with Vite.
└── harness/     # Standalone host that imports the module directly for fast local dev.
```

For a host UI module, `module/` exposes `./hostUiModule`, which you register as `uiModule` of the registry, and `harness/` runs the real host runtime against your backend with the module in place of the default chrome. `module/README.md` explains the mount contract, the build and the registry entry.

For a headless module, `module/` exposes `./headlessModule` and `harness/` is a page without a backend that mounts the module and sends it sample telemetry. `module/README.md` explains the build, the deployment, the registry entry and the CSP hosts, and has provider recipes for Amplitude, Mixpanel, PostHog and Pendo.

Each side ships its own `package.json`, `tsconfig.json`, `vite.config.ts`, eslint config, and starter source files. SDK dependencies are stamped at the matching `@gooddata/sdk-*` release version (see _Version coupling_ below).

Once scaffolded:

```sh
cd modules/<app-name>/harness
cp .env.template .env   # then fill in TIGER_API_TOKEN
npm run dev             # fast local dev loop — harness imports module source directly
```

To run the module as a federation remote against the harness (the production-shape dev loop):

```sh
cd modules/<app-name>/module
npm run dev             # serves remoteEntry.js at https://localhost:<modulePort>/
```

## Version coupling

This package ships on the same release train as the rest of the GoodData SDK (`versionPolicyName: "sdk"`). Scaffolded `module/package.json` and `harness/package.json` get their `@gooddata/sdk-*` deps stamped with this scaffolder's version, so the templates always align with the SDK release they were generated against. Upgrading a scaffolded app means bumping all `@gooddata/sdk-*` deps in lockstep.

## Programmatic API

The CLI is a thin wrapper over an exported engine. Consumers building their own scaffolders can import the engine directly:

```ts
import { runProfile, type IScaffoldProfile } from "@gooddata/create-pluggable-module";

await runProfile(myCustomProfile);
```

See `src/types.ts` for the `IScaffoldProfile` contract.
