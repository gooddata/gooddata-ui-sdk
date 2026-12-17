// (C) 2026 GoodData Corporation

import { existsSync, readFileSync } from "node:fs";
import { join, matchesGlob, relative, resolve, sep } from "node:path";

import type { IRepoInfo, PackageManager } from "../types.js";

/**
 * Walks from `startDir` upward looking for a marker file. Returns the directory
 * containing the marker, or undefined if reached the filesystem root without
 * finding it. Used to locate `rush.json` from any subdir within a Rush monorepo.
 */
export function findUp(startDir: string, marker: string): string | undefined {
    let dir = resolve(startDir);
    while (true) {
        if (existsSync(join(dir, marker))) return dir;
        const parent = resolve(dir, "..");
        if (parent === dir) return undefined;
        dir = parent;
    }
}

/**
 * Detects the repo shape from `cwd`. The result drives:
 * - which postCopy command runs (rush update vs npm install vs ...)
 * - whether profiles register in rush.json
 * - the absolute `repoRoot` that other engine steps anchor against.
 *
 * Precedence: rush.json wins (Rush monorepos always have a lockfile too).
 * Then a lockfile decides, because it shows the package manager the repo really uses.
 * Then `pnpm-workspace.yaml` or `.yarnrc.yml` decides, for a workspace before its first install.
 * Falls back to `npm`.
 */
export function detectRepo(cwd: string): IRepoInfo {
    const rushRoot = findUp(cwd, "rush.json");
    if (rushRoot) {
        return { repoRoot: rushRoot, packageManager: "rush" };
    }

    const repoRoot = resolve(cwd);
    const packageManager = detectPackageManager(repoRoot);
    return { repoRoot, packageManager };
}

function detectPackageManager(repoRoot: string): PackageManager {
    const has = (file: string) => existsSync(join(repoRoot, file));
    if (has("pnpm-lock.yaml")) return "pnpm";
    if (has("yarn.lock")) return "yarn";
    if (has("package-lock.json")) return "npm";
    if (has("pnpm-workspace.yaml")) return "pnpm";
    if (has(".yarnrc.yml")) return "yarn";
    return "npm";
}

/**
 * Whether the repo resolves `workspace:*` dependencies between its own packages. Rush, pnpm workspaces
 * and Yarn 2+ workspaces do. npm, Yarn 1 and a repo without a workspace configuration do not.
 */
export function supportsWorkspaceProtocol(repo: IRepoInfo): boolean {
    switch (repo.packageManager) {
        case "rush":
            return true;
        case "pnpm":
            return existsSync(join(repo.repoRoot, "pnpm-workspace.yaml"));
        case "yarn":
            // Yarn 2+ keeps its configuration in .yarnrc.yml; Yarn 1 uses .yarnrc and rejects `workspace:`.
            return existsSync(join(repo.repoRoot, ".yarnrc.yml")) && hasWorkspacesField(repo.repoRoot);
        case "npm":
            return false;
    }
}

function hasWorkspacesField(repoRoot: string): boolean {
    return readPackageJson(repoRoot)?.workspaces !== undefined;
}

// Rush is always true, because the scaffolder registers the packages in rush.json.
// Unreadable globs also give true, so the check never blocks a valid install.
export function isWorkspaceMember(repo: IRepoInfo, dir: string): boolean {
    if (repo.packageManager === "rush") return true;
    const globs = workspacePackageGlobs(repo);
    if (!globs) return true;
    const path = relative(repo.repoRoot, dir).split(sep).join("/");
    const patterns = globs.map((glob) => glob.replace(/^!?(\.\/)?/, "").replace(/\/+$/, ""));
    const matches = (index: number) => matchesGlob(path, patterns[index]);
    const included = globs.some((glob, i) => !glob.startsWith("!") && matches(i));
    const excluded = globs.some((glob, i) => glob.startsWith("!") && matches(i));
    return included && !excluded;
}

export function workspaceConfigFile(repo: IRepoInfo): string {
    return repo.packageManager === "pnpm" ? "pnpm-workspace.yaml" : "package.json";
}

function workspacePackageGlobs(repo: IRepoInfo): string[] | undefined {
    if (repo.packageManager === "pnpm") {
        const file = join(repo.repoRoot, "pnpm-workspace.yaml");
        return existsSync(file) ? parsePnpmWorkspacePackages(readFileSync(file, "utf-8")) : undefined;
    }
    if (repo.packageManager === "yarn") {
        const workspaces = readPackageJson(repo.repoRoot)?.workspaces;
        const globs = Array.isArray(workspaces)
            ? workspaces
            : (workspaces as { packages?: unknown } | undefined)?.packages;
        return Array.isArray(globs) ? globs.filter((glob) => typeof glob === "string") : undefined;
    }
    return undefined;
}

// Reads only block and flow lists. Any other shape gives undefined, so the caller does not guess.
export function parsePnpmWorkspacePackages(yaml: string): string[] | undefined {
    const lines = yaml.split(/\r?\n/);
    const start = lines.findIndex((line) => /^packages\s*:/.test(line));
    if (start < 0) return undefined;
    const unquote = (value: string) => value.trim().replace(/^(["'])(.*)\1$/, "$2");
    const stripComment = (line: string) => line.replace(/(?:^|\s)#.*$/, "");
    const inline = stripComment(lines[start].replace(/^packages\s*:/, "")).trim();
    if (inline) {
        const flow = /^\[(.*)\]$/.exec(inline);
        if (!flow) return undefined;
        return splitFlowList(flow[1]).map(unquote).filter(Boolean);
    }
    const globs: string[] = [];
    for (const line of lines.slice(start + 1)) {
        const content = stripComment(line).trimEnd();
        if (!content.trim()) continue;
        const item = /^\s*-\s+(\S.*)$/.exec(content);
        if (!item) {
            if (/^\s/.test(content)) return undefined;
            break;
        }
        globs.push(unquote(item[1]));
    }
    return globs;
}

// Splits on commas outside quotes and braces, so `"{a,b}/**"` stays one glob.
function splitFlowList(inner: string): string[] {
    const items: string[] = [];
    let current = "";
    let quote = "";
    let depth = 0;
    for (const char of inner) {
        if (quote) {
            if (char === quote) quote = "";
        } else if (char === '"' || char === "'") {
            quote = char;
        } else if (char === "{") {
            depth++;
        } else if (char === "}") {
            depth--;
        } else if (char === "," && depth === 0) {
            items.push(current);
            current = "";
            continue;
        }
        current += char;
    }
    items.push(current);
    return items;
}

function readPackageJson(repoRoot: string): { workspaces?: unknown } | undefined {
    const packageJsonPath = join(repoRoot, "package.json");
    if (!existsSync(packageJsonPath)) return undefined;
    try {
        return JSON.parse(readFileSync(packageJsonPath, "utf-8")) as { workspaces?: unknown };
    } catch {
        return undefined;
    }
}
