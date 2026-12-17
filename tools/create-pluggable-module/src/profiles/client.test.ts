// (C) 2026 GoodData Corporation

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import { findUp } from "../engine/repoDetection.js";
import type { IProfileContext, IRepoInfo } from "../types.js";

import { CLIENT_TYPESCRIPT_VERSION, clientProfile, installDirs, runInstalls } from "./client.js";

function mockCtx(overrides: Partial<IProfileContext> = {}): IProfileContext {
    return {
        answers: { appName: "gdc-mock", title: "Mock", scope: "workspace", maintainer: "team@gooddata.com" },
        derived: {
            route: "/mock",
            federationName: "gdc_mock",
            remoteUrlEnvVar: "MOCK_REMOTE_URL",
            devPort: 8500,
            moduleDevPort: 8600,
            menuOrder: 100,
        },
        repoRoot: "/fake/repo",
        destRoot: "/fake/repo/modules/gdc-mock",
        packageManager: "npm",
        ...overrides,
    };
}

describe("clientProfile", () => {
    it("declares the expected templateSubtrees in dep-aware order", () => {
        // harness imports from module → module must build first
        expect(clientProfile.templateSubtrees).toEqual(["module", "harness"]);
    });

    it("maps the host UI kind to the host UI templates under the same destination names", () => {
        expect(clientProfile.templateSubtreesForKind?.("host-ui")).toEqual([
            { source: "host-ui-module", dest: "module" },
            { source: "host-ui-harness", dest: "harness" },
        ]);
    });

    it("maps the headless kind to the headless templates under the same destination names", () => {
        expect(clientProfile.supportedKinds).toEqual(["application", "headless", "host-ui"]);
        expect(clientProfile.templateSubtreesForKind?.("headless")).toEqual([
            { source: "headless-module", dest: "module" },
            { source: "headless-harness", dest: "harness" },
        ]);
    });

    it("does not prefer workspace templates (would leak workspace tsconfig paths to clients)", () => {
        expect(clientProfile.preferWorkspaceTemplate ?? false).toBe(false);
    });

    describe("buildReplacements", () => {
        const replacements = clientProfile.buildReplacements(mockCtx());
        const map = Object.fromEntries(replacements);

        it("substitutes -module and -harness package names BEFORE the bare app name (longer-first ordering)", () => {
            const keys = replacements.map(([k]) => k);
            const idxBare = keys.indexOf("gdc-app-template-name");
            const idxModule = keys.indexOf("gdc-app-template-name-module");
            expect(idxModule).toBeLessThan(idxBare);
        });

        it("provides every template token used in scaffolded files", () => {
            expect(map["gdc-app-template-name"]).toBe("gdc-mock");
            expect(map["gdc-app-template-name-module"]).toBe("gdc-mock-module");
            expect(map["gdc-app-template-name-harness"]).toBe("gdc-mock-harness");
            expect(map["{applicationTemplateTitle}"]).toBe("Mock");
            expect(map["{applicationTemplateScope}"]).toBe("workspace");
            expect(map["{applicationTemplateFederationName}"]).toBe("gdc_mock");
            expect(map["APP_TEMPLATE_REMOTE_URL"]).toBe("MOCK_REMOTE_URL");
            expect(map["/app-template-route"]).toBe("/mock");
            expect(map["{harnessPort}"]).toBe("8500");
            expect(map["{modulePort}"]).toBe("8600");
        });

        it("strips the gdc-ui internal clean-command-state.sh prefix (helper not present in client repos)", () => {
            expect(map["../../../../common/scripts/clean-command-state.sh && "]).toBe("");
        });

        it("does NOT carry the internal workspace-path depth adjustment (only the internal profile owns that)", () => {
            // The 4→3 depth shift only makes sense inside gdc-ui where `common/`
            // exists at the repo root. For clients, no depth shift can rescue
            // the missing helper — strip the call instead (asserted above).
            expect(map["../../../../common/"]).toBeUndefined();
        });
    });

    describe("resolveDestRoot", () => {
        it("uses modules/<appName> when destPath is not overridden", () => {
            const destRoot = clientProfile.resolveDestRoot(
                { appName: "gdc-x", title: "X", scope: "workspace", maintainer: "team@gooddata.com" },
                "/fake/repo",
            );
            expect(destRoot).toBe("/fake/repo/modules/gdc-x");
        });

        it("accepts an in-cwd destPath override", () => {
            const destRoot = clientProfile.resolveDestRoot(
                {
                    appName: "gdc-x",
                    title: "X",
                    scope: "workspace",
                    maintainer: "team@gooddata.com",
                    destPath: "apps/gdc-x",
                },
                "/fake/repo",
            );
            expect(destRoot).toBe("/fake/repo/apps/gdc-x");
        });

        it("rejects path-traversal destPath that resolves outside cwd", () => {
            expect(() =>
                clientProfile.resolveDestRoot(
                    {
                        appName: "gdc-x",
                        title: "X",
                        scope: "workspace",
                        maintainer: "team@gooddata.com",
                        destPath: "../../../etc",
                    },
                    "/fake/repo",
                ),
            ).toThrow(/resolves outside the current directory/);
        });

        it("rejects an absolute destPath outside cwd", () => {
            expect(() =>
                clientProfile.resolveDestRoot(
                    {
                        appName: "gdc-x",
                        title: "X",
                        scope: "workspace",
                        maintainer: "team@gooddata.com",
                        destPath: "/somewhere/else",
                    },
                    "/fake/repo",
                ),
            ).toThrow(/resolves outside the current directory/);
        });

        it("does NOT confuse a cwd-prefix-overlap (e.g. `/fake/repo-other`) as inside cwd", () => {
            expect(() =>
                clientProfile.resolveDestRoot(
                    {
                        appName: "gdc-x",
                        title: "X",
                        scope: "workspace",
                        maintainer: "team@gooddata.com",
                        destPath: "../repo-other/sub",
                    },
                    "/fake/repo",
                ),
            ).toThrow(/resolves outside the current directory/);
        });
    });

    describe("registrations", () => {
        it("registers in rush.json when target repo IS a Rush monorepo", () => {
            const steps = clientProfile.registrations({
                repoRoot: "/tmp",
                packageManager: "rush",
            } satisfies IRepoInfo);
            expect(steps.map((s) => s.file)).toEqual(["rush.json"]);
        });

        it("does NOT register anywhere when target repo is not Rush (purely additive scaffold)", () => {
            const steps = clientProfile.registrations({
                repoRoot: "/tmp",
                packageManager: "npm",
            } satisfies IRepoInfo);
            expect(steps).toEqual([]);
        });
    });

    describe("transformPackageJson", () => {
        it("rewrites workspace:* deps to concrete versions", () => {
            const after = clientProfile.transformPackageJson(
                {
                    dependencies: {
                        "@gooddata/sdk-ui": "workspace:*",
                        lodash: "^4.17.23",
                    },
                },
                mockCtx(),
            );
            const deps = after["dependencies"] as Record<string, string>;
            expect(deps["@gooddata/sdk-ui"]).not.toBe("workspace:*");
            expect(deps.lodash).toBe("^4.17.23"); // non-workspace deps untouched
        });

        it("links the just-scaffolded siblings by path when the repo has no workspaces", () => {
            const after = clientProfile.transformPackageJson(
                {
                    dependencies: {
                        "gdc-mock-module": "workspace:*",
                        "gdc-mock-harness": "workspace:*",
                        "@gooddata/sdk-ui": "workspace:*",
                    },
                },
                mockCtx(),
            );
            const deps = after["dependencies"] as Record<string, string>;
            expect(deps["gdc-mock-module"]).toBe("file:../module");
            expect(deps["gdc-mock-harness"]).toBe("file:../harness");
            expect(deps["@gooddata/sdk-ui"]).not.toBe("workspace:*");
        });

        it.each(["pnpm", "yarn"] as const)(
            "links the siblings live with link: for %s without workspaces",
            (pm) => {
                const after = clientProfile.transformPackageJson(
                    { dependencies: { "gdc-mock-module": "workspace:*" } },
                    mockCtx({ packageManager: pm }),
                );
                expect((after["dependencies"] as Record<string, string>)["gdc-mock-module"]).toBe(
                    "link:../module",
                );
            },
        );

        it("keeps workspace:* for the just-scaffolded siblings in a Rush repo", () => {
            const after = clientProfile.transformPackageJson(
                { dependencies: { "gdc-mock-module": "workspace:*" } },
                mockCtx({ packageManager: "rush" }),
            );
            const deps = after["dependencies"] as Record<string, string>;
            expect(deps["gdc-mock-module"]).toBe("workspace:*");
        });

        it("pins typescript to the version the lint toolchain supports", () => {
            const after = clientProfile.transformPackageJson(
                { devDependencies: { typescript: "7.0.2", vite: "8.3.7" } },
                mockCtx(),
            );
            expect(after["devDependencies"]).toEqual({
                typescript: CLIENT_TYPESCRIPT_VERSION,
                vite: "8.3.7",
            });
        });

        it("pins the same typescript version that gdc-ui gives its lint toolchain", () => {
            const repoRoot = findUp(dirname(fileURLToPath(import.meta.url)), "rush.json");
            expect(repoRoot).toBeDefined();
            // The sync to gooddata-ui-sdk moves the file, because that repo has no Rush subspaces.
            const pnpmfilePath = [
                "common/config/subspaces/sdk/.pnpmfile.cjs", // gdc-ui
                "common/config/rush/.pnpmfile.cjs", // gooddata-ui-sdk
            ]
                .map((path) => join(repoRoot!, path))
                .find((path) => existsSync(path));
            expect(pnpmfilePath).toBeDefined();
            const pnpmfile = readFileSync(pnpmfilePath!, "utf-8");
            expect(pnpmfile).toContain(`const lintTypescriptVersion = "${CLIENT_TYPESCRIPT_VERSION}";`);
        });

        it("type-checks the templates with the pinned typescript version", () => {
            const here = dirname(fileURLToPath(import.meta.url));
            const pkg = JSON.parse(readFileSync(join(here, "../../package.json"), "utf-8")) as {
                devDependencies: Record<string, string>;
            };
            expect(pkg.devDependencies["typescript-6"]).toBe(`npm:typescript@${CLIENT_TYPESCRIPT_VERSION}`);
        });

        it("strips _phase:* scripts (Rush-only, would break in non-Rush repos)", () => {
            const after = clientProfile.transformPackageJson(
                {
                    scripts: {
                        "_phase:build": "npm run build",
                        build: "tsc",
                        test: "vitest",
                    },
                },
                mockCtx(),
            );
            const scripts = after["scripts"] as Record<string, string>;
            expect(scripts["_phase:build"]).toBeUndefined();
            expect(scripts.build).toBe("tsc");
            expect(scripts.test).toBe("vitest");
        });

        it("records the entered maintainer as the package author (so the prompt isn't discarded)", () => {
            const after = clientProfile.transformPackageJson(
                { author: "{applicationTemplateTitle} template author" },
                mockCtx({
                    answers: {
                        appName: "gdc-mock",
                        title: "Mock",
                        scope: "workspace",
                        maintainer: "owner@gooddata.com",
                    },
                }),
            );
            expect(after["author"]).toBe("owner@gooddata.com");
        });
    });

    describe("installDirs", () => {
        it("installs the module and then the harness when the repo has no workspaces", () => {
            expect(installDirs(mockCtx())).toEqual([
                "/fake/repo/modules/gdc-mock/module",
                "/fake/repo/modules/gdc-mock/harness",
            ]);
        });

        it("installs once at the repo root in a Rush repo", () => {
            expect(installDirs(mockCtx({ packageManager: "rush" }))).toEqual(["/fake/repo"]);
        });
    });

    describe("runInstalls", () => {
        it("returns a re-run step for each failed install", () => {
            vi.spyOn(console, "log").mockImplementation(() => {});
            const run = vi.fn(
                (_command: string, _args: readonly string[], cwd: string) => !cwd.endsWith("module"),
            );
            expect(runInstalls(mockCtx(), run)).toEqual(["(cd modules/gdc-mock/module && npm install)"]);
            expect(run).toHaveBeenCalledTimes(2);
            vi.restoreAllMocks();
        });

        it("asks for the workspace glob when the destination is outside the pnpm globs", () => {
            const repoRoot = mkdtempSync(join(tmpdir(), "scaff-install-"));
            try {
                writeFileSync(join(repoRoot, "pnpm-workspace.yaml"), "packages:\n  - libs/*\n");
                const run = vi.fn(() => true);
                const ctx = mockCtx({
                    repoRoot,
                    destRoot: join(repoRoot, "modules", "gdc-mock"),
                    packageManager: "pnpm",
                });
                expect(runInstalls(ctx, run)).toEqual([
                    "# Add modules/gdc-mock/* to the workspace packages in pnpm-workspace.yaml, then:",
                    "pnpm install",
                ]);
                expect(run).not.toHaveBeenCalled();
            } finally {
                rmSync(repoRoot, { recursive: true, force: true });
            }
        });
    });
});
