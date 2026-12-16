// (C) 2026 GoodData Corporation

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { JSDOM, VirtualConsole } from "jsdom";

/*
 * search.html extends the category gooddata.ai's hosted quicksearch plugin
 * sets, so the header autocomplete searches one docs version (INTEGRATION.md,
 * "Search"). These tests cover the category the page hands over to
 * search-dialog.js. The hosted scripts and the AddSearch index are stubbed, so
 * what a reader ends up seeing is outside their reach.
 */

const here = dirname(fileURLToPath(import.meta.url));
const THEMES_DIR = resolve(here, "..", "..");
const HUGO = resolve(here, "..", "..", "..", "node_modules", ".bin", "hugo");

// The category quicksearch-plugin-v2.js sets for a tab: the site's URL path.
const UI_DOCS_CATEGORY = "0xwww.gooddata.ai/1xdocs/2xgooddata-ui";
// A site one level shallower, to show the depth is not assumed.
const HANDBOOK_CATEGORY = "0xexample.com/1xhandbook";

function write(path, body) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
}

function buildFixture({ homeSlug = "latest", customFieldVersion = "" } = {}) {
    const site = mkdtempSync(join(tmpdir(), "search-scope-site-"));
    write(
        join(site, "hugo.toml"),
        `baseURL = "https://example.com/docs/gooddata-ui/"
title = "Fixture docs"
themesDir = "${THEMES_DIR}"
theme = "gd-docs-theme-next"
disableKinds = ["taxonomy", "term", "rss", "sitemap"]
[params]
homeSlug = "${homeSlug}"
activeVersions = 1
addSearchTab = "gd-ui-doc"
[params.search]
provider = "addsearch"
addSearchKey = "fixture-key"
customFieldVersion = "${customFieldVersion}"
[[params.versions]]
version = "11.58"
dirpath = "${homeSlug}"
url = "/${homeSlug}/"
[[params.versions]]
version = "11.57"
dirpath = "11.57"
url = "/11.57/"
`,
    );
    // The chrome that needs Tailwind, esbuild or the network is not under test.
    for (const partial of ["css.html", "scripts.html", "footer.html"]) {
        write(join(site, "layouts", "_partials", partial), "");
    }
    write(join(site, "content", homeSlug, "_index.md"), "---\ntitle: Docs\n---\n\nbody\n");
    write(join(site, "content", "11.57", "_index.md"), "---\ntitle: Docs 11.57\n---\n\nbody\n");

    const out = join(site, "public");
    execFileSync(HUGO, ["--source", site, "--destination", out, "--quiet"], { stdio: "pipe" });
    return out;
}

// Loads a built page with the plugin stubbed in and returns what the page has
// left for search-dialog.js once its own init has run.
async function handover(out, rel, { tabCategory = UI_DOCS_CATEGORY } = {}) {
    const html = readFileSync(join(out, rel, "index.html"), "utf8");
    const calls = [];
    const dom = new JSDOM(html, {
        runScripts: "dangerously",
        virtualConsole: new VirtualConsole(),
        beforeParse(window) {
            const jQuery = () => ({
                gdQuickSearch(options) {
                    calls.push(options);
                    window.autocompleteFilterCategory = tabCategory;
                    if (options.version) window.autocompleteFilterVersion = options.version;
                },
            });
            jQuery.fn = { gdQuickSearch() {} };
            window.jQuery = jQuery;
        },
    });
    await new Promise((done) => dom.window.addEventListener("load", done));
    assert.equal(calls.length, 1, `${rel}: the search box is initialised once`);
    return {
        options: calls[0],
        category: dom.window.autocompleteFilterCategory,
        version: dom.window.autocompleteFilterVersion,
    };
}

const unversioned = buildFixture();
const versioned = buildFixture({ customFieldVersion: "11.58" });
const guides = buildFixture({ homeSlug: "guides" });

test("with no version field, the category handed over ends in the home section", async () => {
    const state = await handover(unversioned, "latest");
    assert.equal(state.category, `${UI_DOCS_CATEGORY}/3xlatest`);
    assert.equal(state.version, undefined);
});

test("the home section is homeSlug, one level below whatever category the tab has", async () => {
    const state = await handover(guides, "guides", { tabCategory: HANDBOOK_CATEGORY });
    assert.equal(state.category, `${HANDBOOK_CATEGORY}/2xguides`);
});

test("an archived version's page hands over the home section too, not its own version", async () => {
    const state = await handover(unversioned, "11.57");
    assert.equal(state.category, `${UI_DOCS_CATEGORY}/3xlatest`);
});

test("a configured version goes to the plugin and the category is left alone", async () => {
    const state = await handover(versioned, "latest");
    assert.deepEqual({ ...state.options }, { tab: "gd-ui-doc", version: "11.58" });
    assert.equal(state.category, UI_DOCS_CATEGORY);
    assert.equal(state.version, "11.58");
});
