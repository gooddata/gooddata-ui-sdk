// (C) 2026 GoodData Corporation

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
    detectRepo,
    findUp,
    isWorkspaceMember,
    parsePnpmWorkspacePackages,
    supportsWorkspaceProtocol,
} from "./repoDetection.js";

describe("findUp", () => {
    let root: string;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), "scaff-findup-"));
    });

    afterEach(() => {
        rmSync(root, { recursive: true, force: true });
    });

    it("returns the directory containing the marker when present at cwd", () => {
        writeFileSync(join(root, "marker.txt"), "");
        expect(findUp(root, "marker.txt")).toBe(root);
    });

    it("walks upward and finds the marker in an ancestor", () => {
        writeFileSync(join(root, "marker.txt"), "");
        mkdirSync(join(root, "a", "b"), { recursive: true });
        expect(findUp(join(root, "a", "b"), "marker.txt")).toBe(root);
    });

    it("returns undefined when no ancestor has the marker", () => {
        // unlikely but possible: tmpdir's parents won't have our marker
        expect(findUp(root, "definitely-not-here-marker.json")).toBeUndefined();
    });
});

describe("detectRepo", () => {
    let root: string;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), "scaff-detect-"));
    });

    afterEach(() => {
        rmSync(root, { recursive: true, force: true });
    });

    it("reports rush when rush.json is present", () => {
        writeFileSync(join(root, "rush.json"), "{}");
        const repo = detectRepo(root);
        expect(repo.packageManager).toBe("rush");
        expect(repo.repoRoot).toBe(root);
    });

    it("detects pnpm via pnpm-lock.yaml", () => {
        writeFileSync(join(root, "pnpm-lock.yaml"), "");
        const repo = detectRepo(root);
        expect(repo.packageManager).toBe("pnpm");
    });

    it("detects yarn via yarn.lock", () => {
        writeFileSync(join(root, "yarn.lock"), "");
        const repo = detectRepo(root);
        expect(repo.packageManager).toBe("yarn");
    });

    it("detects pnpm via pnpm-workspace.yaml before the first install", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
        expect(detectRepo(root).packageManager).toBe("pnpm");
    });

    it("detects yarn via .yarnrc.yml before the first install", () => {
        writeFileSync(join(root, ".yarnrc.yml"), "nodeLinker: node-modules\n");
        expect(detectRepo(root).packageManager).toBe("yarn");
    });

    it("prefers yarn.lock over pnpm-workspace.yaml", () => {
        writeFileSync(join(root, "yarn.lock"), "");
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
        expect(detectRepo(root).packageManager).toBe("yarn");
    });

    it("prefers package-lock.json over .yarnrc.yml", () => {
        writeFileSync(join(root, "package-lock.json"), "{}");
        writeFileSync(join(root, ".yarnrc.yml"), "nodeLinker: node-modules\n");
        expect(detectRepo(root).packageManager).toBe("npm");
    });

    it("falls back to npm when no lockfile is present", () => {
        const repo = detectRepo(root);
        expect(repo.packageManager).toBe("npm");
    });

    it("prefers rush over other lockfiles", () => {
        writeFileSync(join(root, "rush.json"), "{}");
        writeFileSync(join(root, "pnpm-lock.yaml"), "");
        const repo = detectRepo(root);
        expect(repo.packageManager).toBe("rush");
    });
});

describe("supportsWorkspaceProtocol", () => {
    let root: string;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), "scaff-workspaces-"));
    });

    afterEach(() => {
        rmSync(root, { recursive: true, force: true });
    });

    it("is true for Rush", () => {
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "rush" })).toBe(true);
    });

    it("is true for a pnpm workspace", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "pnpm" })).toBe(true);
    });

    it("is false for pnpm without pnpm-workspace.yaml", () => {
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "pnpm" })).toBe(false);
    });

    it("is true for a Yarn 2+ workspace", () => {
        writeFileSync(join(root, ".yarnrc.yml"), "nodeLinker: node-modules\n");
        writeFileSync(join(root, "package.json"), JSON.stringify({ workspaces: ["modules/*/*"] }));
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "yarn" })).toBe(true);
    });

    it("is false for Yarn 1 workspaces", () => {
        writeFileSync(join(root, "package.json"), JSON.stringify({ workspaces: ["modules/*/*"] }));
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "yarn" })).toBe(false);
    });

    it("is false for Yarn 2+ without workspaces", () => {
        writeFileSync(join(root, ".yarnrc.yml"), "nodeLinker: node-modules\n");
        writeFileSync(join(root, "package.json"), JSON.stringify({ name: "repo" }));
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "yarn" })).toBe(false);
    });

    it("is false for npm", () => {
        writeFileSync(join(root, "package.json"), JSON.stringify({ workspaces: ["modules/*/*"] }));
        expect(supportsWorkspaceProtocol({ repoRoot: root, packageManager: "npm" })).toBe(false);
    });
});

describe("parsePnpmWorkspacePackages", () => {
    it("reads a block list with quotes and comments", () => {
        const yaml =
            "packages:\n  # apps\n  - 'libs/*'\n  - \"modules/**\" # all modules\n  - '!**/test/**'\ncatalog:\n  - x\n";
        expect(parsePnpmWorkspacePackages(yaml)).toEqual(["libs/*", "modules/**", "!**/test/**"]);
    });

    it("reads an unindented block list", () => {
        expect(
            parsePnpmWorkspacePackages(
                'packages:\n- "modules/**"\n- libs/*\nonlyBuiltDependencies:\n- esbuild\n',
            ),
        ).toEqual(["modules/**", "libs/*"]);
    });

    it("reads a flow list", () => {
        expect(parsePnpmWorkspacePackages('packages: ["libs/*", modules/*/*]\n')).toEqual([
            "libs/*",
            "modules/*/*",
        ]);
    });

    it("keeps commas inside braces and quotes in a flow list", () => {
        expect(
            parsePnpmWorkspacePackages(`packages: ["{modules,packages}/**", 'a,b', libs/{x,y}]\n`),
        ).toEqual(["{modules,packages}/**", "a,b", "libs/{x,y}"]);
    });

    it("returns undefined for a flow list on the line below the key", () => {
        expect(parsePnpmWorkspacePackages('packages:\n  ["modules/**"]\n')).toBeUndefined();
    });

    it("returns undefined without a packages key", () => {
        expect(parsePnpmWorkspacePackages("catalog:\n  react: 19.1.1\n")).toBeUndefined();
    });
});

describe("isWorkspaceMember", () => {
    let root: string;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), "scaff-member-"));
    });

    afterEach(() => {
        rmSync(root, { recursive: true, force: true });
    });

    const pnpm = () => ({ repoRoot: root, packageManager: "pnpm" as const });

    it("is false when no pnpm glob matches the directory", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - libs/*\n");
        expect(isWorkspaceMember(pnpm(), join(root, "modules/gdc-x/module"))).toBe(false);
    });

    it("is true when a pnpm glob matches the directory", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - libs/*\n  - ./modules/**\n");
        expect(isWorkspaceMember(pnpm(), join(root, "modules/gdc-x/module"))).toBe(true);
    });

    it("is true when a brace glob in a flow list matches the directory", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), 'packages: ["{modules,packages}/**"]\n');
        expect(isWorkspaceMember(pnpm(), join(root, "modules/gdc-x/module"))).toBe(true);
    });

    it("is false when a negated glob excludes the directory", () => {
        writeFileSync(
            join(root, "pnpm-workspace.yaml"),
            "packages:\n  - modules/**\n  - '!modules/gdc-x/**'\n",
        );
        expect(isWorkspaceMember(pnpm(), join(root, "modules/gdc-x/module"))).toBe(false);
    });

    it("reads Yarn globs from the workspaces object form", () => {
        writeFileSync(join(root, "package.json"), JSON.stringify({ workspaces: { packages: ["libs/*"] } }));
        const yarn = { repoRoot: root, packageManager: "yarn" as const };
        expect(isWorkspaceMember(yarn, join(root, "modules/gdc-x/module"))).toBe(false);
        expect(isWorkspaceMember(yarn, join(root, "libs/a"))).toBe(true);
    });

    it("is true when the globs cannot be read", () => {
        writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: !!custom\n");
        expect(isWorkspaceMember(pnpm(), join(root, "modules/gdc-x/module"))).toBe(true);
    });

    it("is true for Rush", () => {
        expect(isWorkspaceMember({ repoRoot: root, packageManager: "rush" }, join(root, "anywhere"))).toBe(
            true,
        );
    });
});
