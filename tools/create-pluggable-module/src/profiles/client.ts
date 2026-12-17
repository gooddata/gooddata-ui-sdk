// (C) 2026 GoodData Corporation

import { existsSync } from "node:fs";
import { join, resolve, sep } from "node:path";

import {
    computeDevPort,
    computeFederationName,
    computeRemoteUrlEnvVar,
    computeRoute,
    getOwnPackageVersion,
} from "../engine/derived.js";
import { ensureTrailingCommaBeforeAnchor } from "../engine/jsonAnchors.js";
import { validateTextValue } from "../engine/prompts.js";
import {
    isWorkspaceMember,
    supportsWorkspaceProtocol,
    workspaceConfigFile,
} from "../engine/repoDetection.js";
import { relativeTo } from "../engine/runProfile.js";
import { installCommand, runCommand } from "../engine/spawn.js";
import type {
    IDerivedValues,
    IProfileContext,
    IRegistrationStep,
    IRepoInfo,
    IScaffoldAnswers,
    IScaffoldProfile,
    TokenReplacements,
} from "../types.js";

const DEST_PATH_KEY = "destPath";

// TypeScript 7 removed the compiler API that @typescript-eslint and eslint-plugin-sonarjs load.
// gdc-ui gives the lint stack its own TypeScript 6 in its pnpmfile; a client repo has no such hook.
// npm `overrides` cannot do it either: npm installs a peer next to its consumer, so the whole
// project gets TypeScript 6, also for tsc.
// Keep this equal to `lintTypescriptVersion` in common/config/subspaces/sdk/.pnpmfile.cjs.
// TODO ATEAM-287: remove the pin when @typescript-eslint/parser and eslint-plugin-sonarjs accept TypeScript 7.
export const CLIENT_TYPESCRIPT_VERSION = "6.0.3";

/**
 * Rewrites `workspace:*` deps to a concrete semver range based on this
 * scaffolder's own version. The scaffolder ships locked to the SDK release
 * train (versionPolicyName: "sdk"), so its version matches the SDK packages
 * the templates depend on.
 *
 * We use a caret range so consumers get patch + minor updates within the SDK
 * release train; alpha versions get exact pin since semver caret behaves
 * surprisingly across prerelease boundaries.
 */
function buildClientDepVersion(): string {
    const ownVersion = getOwnPackageVersion();
    if (ownVersion.includes("-")) {
        // Prerelease (alpha/beta/rc) — pin exactly.
        return ownVersion;
    }
    return `^${ownVersion}`;
}

function rewriteWorkspaceDeps(
    deps: Record<string, string> | undefined,
    version: string,
    siblings: ReadonlyMap<string, string>,
): Record<string, string> | undefined {
    if (!deps) return deps;
    const out: Record<string, string> = {};
    for (const [name, range] of Object.entries(deps)) {
        if (range === "workspace:*") {
            out[name] = siblings.get(name) ?? version;
        } else {
            out[name] = range;
        }
    }
    return out;
}

function usesWorkspaces(ctx: IProfileContext): boolean {
    return supportsWorkspaceProtocol({ repoRoot: ctx.repoRoot, packageManager: ctx.packageManager });
}

function siblingDepSpec(ctx: IProfileContext, dest: string): string {
    if (usesWorkspaces(ctx)) return "workspace:*";
    // pnpm and Yarn copy a `file:` directory at install time, so the harness would not see module edits.
    return ctx.packageManager === "npm" ? `file:../${dest}` : `link:../${dest}`;
}

export function installDirs(ctx: IProfileContext): string[] {
    if (usesWorkspaces(ctx)) {
        return [ctx.repoRoot];
    }
    // The harness links the module by path, so the module gets its own install first.
    return [join(ctx.destRoot, "module"), join(ctx.destRoot, "harness")];
}

export const clientProfile: IScaffoldProfile = {
    name: "client",

    extraPrompts: [
        {
            key: DEST_PATH_KEY,
            label: "Destination path (relative to cwd, default ./modules/<name>)",
            optional: true,
            validate: validateTextValue,
        },
    ],

    resolveDestRoot(answers, cwd) {
        const overridden = answers[DEST_PATH_KEY];
        if (overridden) {
            const resolved = resolve(cwd, overridden);
            // Reject path traversal: `..` segments or absolute paths outside cwd.
            // The text-validation regex blocks shell-injection chars but not `..`,
            // so a value like "../../etc" would otherwise resolve outside cwd.
            // `+ sep` prevents prefix-overlap matches (`/proj` vs `/proj-other`).
            if (resolved !== cwd && !resolved.startsWith(cwd + sep)) {
                throw new Error(
                    `destPath "${overridden}" resolves outside the current directory (${resolved}). ` +
                        `Choose a destination inside ${cwd}.`,
                );
            }
            return resolved;
        }
        return join(cwd, "modules", answers.appName);
    },

    templateSubtrees: ["module", "harness"],
    supportedKinds: ["application", "headless", "host-ui"],
    templateSubtreesForKind(kind) {
        const prefix = kind === "application" ? "" : `${kind}-`;
        return [
            { source: `${prefix}module`, dest: "module" },
            { source: `${prefix}harness`, dest: "harness" },
        ];
    },

    derive(answers: IScaffoldAnswers, repo: IRepoInfo): IDerivedValues {
        const devPort = computeDevPort(repo.repoRoot);
        return {
            route: computeRoute(answers.appName),
            federationName: computeFederationName(answers.appName),
            remoteUrlEnvVar: computeRemoteUrlEnvVar(answers.appName),
            devPort,
            moduleDevPort: devPort + 100,
            // No host menu to slot into — keep a stable default so scaffolded apps
            // are still self-consistent and the harness can still read it.
            menuOrder: 100,
        };
    },

    buildReplacements(ctx: IProfileContext): TokenReplacements {
        const { answers, derived } = ctx;
        // Order matters: longer tokens (containing shorter ones as substring)
        // MUST come first. `gdc-app-template-module` before `gdc-app-template`.
        return [
            ["gdc-host-ui-template-name-module", `${answers.appName}-module`],
            ["gdc-host-ui-template-name-harness", `${answers.appName}-harness`],
            ["gdc-host-ui-template-name", answers.appName],
            ["gdc-headless-template-name-module", `${answers.appName}-module`],
            ["gdc-headless-template-name-harness", `${answers.appName}-harness`],
            ["gdc-headless-template-name", answers.appName],
            ["gdc-app-template-name-module", `${answers.appName}-module`],
            ["gdc-app-template-name-harness", `${answers.appName}-harness`],
            ["gdc-app-template-name", answers.appName],
            ["{applicationTemplateTitle}", answers.title],
            ["{applicationTemplateScope}", answers.scope],
            ["{applicationTemplateFederationName}", derived.federationName],
            ["APP_TEMPLATE_REMOTE_URL", derived.remoteUrlEnvVar],
            ["/app-template-route", derived.route],
            ["{harnessPort}", String(derived.devPort)],
            ["{modulePort}", String(derived.moduleDevPort)],
            // The template `clean` script prepends a call to gdc-ui's
            // `common/scripts/clean-command-state.sh` — that helper exists only
            // inside the gdc-ui monorepo. For client scaffolds, strip the helper
            // call entirely; the trailing `rm -rf …` cleans the dirs that matter
            // and is self-contained.
            ["../../../../common/scripts/clean-command-state.sh && ", ""],
        ];
    },

    transformPackageJson(pkg, ctx) {
        const version = buildClientDepVersion();
        // The just-scaffolded siblings have no published version, so they resolve locally.
        const siblings: ReadonlyMap<string, string> = new Map([
            [`${ctx.answers.appName}-module`, siblingDepSpec(ctx, "module")],
            [`${ctx.answers.appName}-harness`, siblingDepSpec(ctx, "harness")],
        ]);
        const out = { ...pkg } as Record<string, unknown>;
        // Record the maintainer the user entered as the package owner. Without this
        // the required maintainer prompt would be collected and silently discarded,
        // leaving the scaffolded client metadata stuck with the template's author.
        out.author = ctx.answers.maintainer;
        out.dependencies = rewriteWorkspaceDeps(
            pkg.dependencies as Record<string, string> | undefined,
            version,
            siblings,
        );
        out.devDependencies = rewriteWorkspaceDeps(
            pkg.devDependencies as Record<string, string> | undefined,
            version,
            siblings,
        );
        out.peerDependencies = rewriteWorkspaceDeps(
            pkg.peerDependencies as Record<string, string> | undefined,
            version,
            siblings,
        );
        const devDependencies = out.devDependencies as Record<string, string> | undefined;
        if (devDependencies?.["typescript"]) {
            devDependencies["typescript"] = CLIENT_TYPESCRIPT_VERSION;
        }
        // Drop _phase:* scripts — those are Rush-specific build phases and would
        // break npm/yarn/pnpm install in a client repo.
        if (out.scripts && typeof out.scripts === "object") {
            const filtered: Record<string, string> = {};
            for (const [k, v] of Object.entries(out.scripts as Record<string, string>)) {
                if (!k.startsWith("_phase:")) filtered[k] = v;
            }
            out.scripts = filtered;
        }
        return out;
    },

    registrations(repo: IRepoInfo): readonly IRegistrationStep[] {
        if (repo.packageManager !== "rush") {
            // Client repos without a Rush workspace have nothing to register;
            // the scaffold is purely additive (new files only).
            return [];
        }
        // Inside a Rush workspace, still register in rush.json so `rush update`
        // picks up the new packages. Doesn't touch the host (none in client repos).
        return [
            {
                file: "rush.json",
                preInsertTransform: ensureTrailingCommaBeforeAnchor,
                emit: (ctx) => emitRushJsonEntries(ctx.answers.appName, "    "),
            },
        ];
    },

    async postCopy(ctx) {
        const pendingSteps = runInstalls(ctx, runCommand);
        if (ctx.answers.kind === "headless") {
            printHeadlessNextSteps(ctx, pendingSteps);
        } else if (ctx.answers.kind === "host-ui") {
            printHostUiNextSteps(ctx, pendingSteps);
        } else {
            printClientNextSteps(ctx, pendingSteps);
        }
    },
};

// Returns the install steps that the user must still do.
export function runInstalls(ctx: IProfileContext, run: typeof runCommand): string[] {
    const { command, args } = installCommand(ctx.packageManager);
    const install = `${command} ${args.join(" ")}`;
    if (usesWorkspaces(ctx)) {
        const repo = { repoRoot: ctx.repoRoot, packageManager: ctx.packageManager };
        const outside = ["module", "harness"].some(
            (dest) => !isWorkspaceMember(repo, join(ctx.destRoot, dest)),
        );
        if (outside) {
            const glob = `${relativeTo(ctx.repoRoot, ctx.destRoot)}/*`;
            return [
                `# Add ${glob} to the workspace packages in ${workspaceConfigFile(repo)}, then:`,
                install,
            ];
        }
    }
    const pendingSteps: string[] = [];
    for (const dir of installDirs(ctx)) {
        const where = relativeTo(ctx.repoRoot, dir);
        const location = where ? ` in ${where}` : "";
        console.log(`\n  Running ${install}${location} ...\n`);
        if (!run(command, args, dir)) {
            pendingSteps.push(where ? `(cd ${where} && ${install})` : install);
        }
    }
    return pendingSteps;
}

function emitRushJsonEntries(appName: string, indent: string): string[] {
    return [
        `${indent}{`,
        `${indent}    "packageName": "${appName}-module",`,
        `${indent}    "projectFolder": "modules/${appName}/module"`,
        `${indent}},`,
        `${indent}{`,
        `${indent}    "packageName": "${appName}-harness",`,
        `${indent}    "projectFolder": "modules/${appName}/harness"`,
        `${indent}},`,
    ];
}

function printClientNextSteps(ctx: IProfileContext, pendingSteps: readonly string[]): void {
    const { answers, derived, destRoot } = ctx;
    const relativeDest = relativeTo(ctx.repoRoot, destRoot);

    const harnessDir = `${relativeDest}/harness`;
    const moduleDir = `${relativeDest}/module`;
    const installOk = pendingSteps.length === 0;
    const nextSteps: string[] = [...pendingSteps];
    nextSteps.push(`cd ${harnessDir}`);
    nextSteps.push("# Local harness dev loop (imports module source directly — no federation):");
    nextSteps.push("cp .env.template .env   # and fill in TIGER_API_TOKEN");
    nextSteps.push("npm run dev");
    nextSteps.push(
        `# Run the module as a federation remote (rebuild on change + preview at :${derived.moduleDevPort}):`,
    );
    nextSteps.push(`cd ${moduleDir} && npm run dev`);

    const numbered = nextSteps.map((step, i) => `    ${i + 1}. ${step}`).join("\n");
    const header = installOk
        ? "Done! Your new application has been scaffolded and dependencies installed."
        : "Your new application has been scaffolded, but its dependencies are not installed. Do the first steps below before continuing.";

    console.log(`
  ${header}

  Next steps:
${numbered}

  Summary:
    - ID:              ${answers.appName}
    - Route:           ${derived.route}
    - Federation name: ${derived.federationName}
    - Remote URL env:  ${derived.remoteUrlEnvVar} (set in harness .env to point at a federation preview)
    - Dev default:     https://localhost:${derived.moduleDevPort}/remoteEntry.js
`);

    // Sanity check — print a warning if .env.template doesn't exist where we expect.
    if (!existsSync(join(destRoot, "harness", ".env.template"))) {
        console.warn(
            `  Warning: ${harnessDir}/.env.template not found. Expected one from the template subtree.`,
        );
    }
}

function printHeadlessNextSteps(ctx: IProfileContext, pendingSteps: readonly string[]): void {
    const { answers, derived, destRoot } = ctx;
    const relativeDest = relativeTo(ctx.repoRoot, destRoot);

    const installOk = pendingSteps.length === 0;
    const nextSteps: string[] = [...pendingSteps];
    nextSteps.push(`cd ${relativeDest}/harness`);
    nextSteps.push("# Harness without a backend: mounts the module and sends it sample telemetry:");
    nextSteps.push("cp .env.template .env   # and set HEADLESS_MODULE_CONFIG");
    nextSteps.push("npm run dev");
    nextSteps.push(`# Build for deployment (see ${relativeDest}/module/README.md for the registry entry):`);
    nextSteps.push("cd ../module && cp .env.template .env && npm run dist");

    const numbered = nextSteps.map((step, i) => `    ${i + 1}. ${step}`).join("\n");
    const header = installOk
        ? "Done! Your new headless module has been scaffolded and dependencies installed."
        : "Your new headless module has been scaffolded, but its dependencies are not installed. Do the first steps below before continuing.";

    console.log(`
  ${header}

  Next steps:
${numbered}

  Summary:
    - ID:              ${answers.appName}
    - Federation name: ${derived.federationName}
    - Exposed module:  ./headlessModule
    - Dev default:     https://localhost:${derived.moduleDevPort}/remoteEntry.js
`);
}

function printHostUiNextSteps(ctx: IProfileContext, pendingSteps: readonly string[]): void {
    const { answers, derived, destRoot } = ctx;
    const relativeDest = relativeTo(ctx.repoRoot, destRoot);

    const installOk = pendingSteps.length === 0;
    const nextSteps: string[] = [...pendingSteps];
    nextSteps.push(`cd ${relativeDest}/harness`);
    nextSteps.push("# Harness: the real host runtime with your UI module in place of the default chrome:");
    nextSteps.push("cp .env.template .env   # and set BACKEND_URL and TIGER_API_TOKEN");
    nextSteps.push("npm run dev");
    nextSteps.push(`# Build for deployment (see ${relativeDest}/module/README.md for the registry entry):`);
    nextSteps.push("cd ../module && cp .env.template .env && npm run dist");

    const numbered = nextSteps.map((step, i) => `    ${i + 1}. ${step}`).join("\n");
    const header = installOk
        ? "Done! Your new host UI module has been scaffolded and dependencies installed."
        : "Your new host UI module has been scaffolded, but its dependencies are not installed. Do the first steps below before continuing.";

    console.log(`
  ${header}

  Next steps:
${numbered}

  Summary:
    - ID:              ${answers.appName}
    - Federation name: ${derived.federationName}
    - Exposed module:  ./hostUiModule
    - Registry key:    uiModule
    - Dev default:     https://localhost:${derived.moduleDevPort}/remoteEntry.js
`);
}
