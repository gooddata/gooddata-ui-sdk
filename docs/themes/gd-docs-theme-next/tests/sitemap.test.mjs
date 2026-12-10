// (C) 2026 GoodData Corporation

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/*
 * sitemap.xml lists only the current docs (/latest/) and the site root. Older
 * versions (/11.61/, ...) still build, but the cascade in
 * config/_default/config.toml turns their sitemap entry off, so search engines
 * index one copy of each page (WEB-4711). The fixture takes that cascade from
 * the real config, so the test fails if someone drops or retargets it.
 */

const here = dirname(fileURLToPath(import.meta.url));
const THEMES_DIR = resolve(here, "..", "..");
const DOCS_DIR = resolve(THEMES_DIR, "..");
const HUGO = resolve(DOCS_DIR, "node_modules", ".bin", "hugo");
const BASE_URL = "https://example.com/docs/gooddata-ui/";

function write(path, body) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
}

function page(title) {
    return `---\ntitle: ${title}\n---\n\nbody\n`;
}

// Every [[cascade]] block of the real site config, verbatim.
function realCascades() {
    const config = readFileSync(join(DOCS_DIR, "config", "_default", "config.toml"), "utf8");
    const blocks = config.match(/^\[\[cascade\]\][\s\S]*?(?=^\[(?!cascade\.)|(?![\s\S]))/gm) ?? [];
    assert.ok(blocks.length > 0, "config.toml has no [[cascade]] blocks");
    return blocks.join("\n");
}

function buildFixture() {
    const site = mkdtempSync(join(tmpdir(), "sitemap-site-"));
    write(
        join(site, "hugo.toml"),
        `baseURL = "${BASE_URL}"
themesDir = "${THEMES_DIR}"
theme = "gd-docs-theme-next"
disableKinds = ["taxonomy", "term", "rss"]
[params]
homeSlug = "latest"
activeVersions = 1
[[params.versions]]
version = "11.58"
dirpath = "latest"
url = "/latest/"
[[params.versions]]
version = "11.57"
dirpath = "11.57"
url = "/11.57/"

${realCascades()}
`,
    );
    // The chrome that needs Tailwind, esbuild or the network is not under test.
    for (const partial of ["css.html", "scripts.html", "footer.html"]) {
        write(join(site, "layouts", "_partials", partial), "");
    }
    const c = (rel, body) => write(join(site, "content", rel), body);
    c("latest/_index.md", page("Docs"));
    c("latest/guides/_index.md", page("Guides"));
    c("latest/guides/page.md", page("Page"));
    c("11.57/_index.md", page("Docs 11.57"));
    c("11.57/guides/_index.md", page("Guides 11.57"));
    c("11.57/guides/page.md", page("Page 11.57"));

    const out = join(site, "public");
    execFileSync(HUGO, ["--source", site, "--destination", out, "--quiet"], { stdio: "pipe" });
    return out;
}

const out = buildFixture();
const locs = [...readFileSync(join(out, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
);

test("sitemap lists the /latest/ pages", () => {
    for (const path of ["latest/", "latest/guides/", "latest/guides/page/"]) {
        assert.ok(locs.includes(BASE_URL + path), `missing ${path}`);
    }
});

test("sitemap leaves out every older version", () => {
    const versioned = locs.filter((loc) => /\/docs\/gooddata-ui\/[0-9]/.test(loc));
    assert.deepEqual(versioned, []);
});

test("older versions still build", () => {
    readFileSync(join(out, "11.57", "guides", "page", "index.html"), "utf8");
});
