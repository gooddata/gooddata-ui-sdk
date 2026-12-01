// (C) 2026 GoodData Corporation

import { render, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UiConfigEditor } from "./UiConfigEditor.js";

// Deliberately NO grammar preload in this file: the test needs the grammar cache (a module singleton)
// cold when the editor mounts. This file runs in the isolated project, so it starts from a cold cache.

describe("UiConfigEditor showing a syntax error while its grammar is still loading", () => {
    it("marks a document that is broken from the start as soon as the grammar arrives", async () => {
        render(
            <UiConfigEditor
                value={'{\n    "title": "Quarterly revenue",\n    "slides": [\n'}
                onChange={() => {}}
                labels={{ syntaxError: "Syntax error" }}
            />,
        );
        expect(document.querySelector(".cm-line span")).toBeNull();

        await waitFor(() => expect(document.querySelector(".cm-line span")).not.toBeNull());

        // Well under the 750 ms lint delay, so the marker cannot come from a scheduled lint.
        await waitFor(() => expect(document.querySelector(".cm-lint-marker-error")).not.toBeNull(), {
            timeout: 300,
        });
    });
});
