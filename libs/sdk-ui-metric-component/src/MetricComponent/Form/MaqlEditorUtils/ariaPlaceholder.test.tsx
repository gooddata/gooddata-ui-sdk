// (C) 2026 GoodData Corporation

import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { shimMaqlEditor } from "../../../MaqlEditor/mock/editor-shim.js";

import { ariaPlaceholderExtension, useAriaPlaceholder } from "./ariaPlaceholder.js";

shimMaqlEditor();

const HINT = "Start by typing SELECT or open code completion (CTRL+space or CTRL+I) ...";
const HINT_ID = "maql-editor-hint";

describe("ariaPlaceholderExtension", () => {
    let view: EditorView | null = null;

    afterEach(() => {
        view?.destroy();
        view = null;
    });

    const create = (doc: string) => {
        view = new EditorView({
            state: EditorState.create({
                doc,
                extensions: [ariaPlaceholderExtension({ text: HINT, descriptionId: HINT_ID })],
            }),
            parent: document.body,
        });
        return view;
    };

    const expectHint = (editor: EditorView) => {
        expect(editor.contentDOM.getAttribute("aria-describedby")).toBe(HINT_ID);
        expect(editor.contentDOM.getAttribute("aria-placeholder")).toBe(HINT);
    };

    const expectNoHint = (editor: EditorView) => {
        expect(editor.contentDOM.hasAttribute("aria-describedby")).toBe(false);
        expect(editor.contentDOM.hasAttribute("aria-placeholder")).toBe(false);
    };

    it("describes the textbox of the empty editor by the hint", () => {
        expectHint(create(""));
    });

    it("does not expose the hint when the editor has content", () => {
        expectNoHint(create("SELECT 1;"));
    });

    it("removes the hint when text is typed and exposes it again when the text is deleted", () => {
        const editor = create("");

        editor.dispatch({ changes: { from: 0, insert: "SELECT 1;" } });
        expectNoHint(editor);

        editor.dispatch({ changes: { from: 0, to: editor.state.doc.length } });
        expectHint(editor);
    });

    it("keeps the attributes of the textbox", () => {
        view = new EditorView({
            state: EditorState.create({
                doc: "",
                extensions: [
                    EditorView.contentAttributes.of({ "aria-label": "Metric definition" }),
                    ariaPlaceholderExtension({ text: HINT, descriptionId: HINT_ID }),
                ],
            }),
            parent: document.body,
        });

        expect(view.contentDOM.getAttribute("aria-label")).toBe("Metric definition");
        expect(view.contentDOM.getAttribute("role")).toBe("textbox");
        expect(view.contentDOM.getAttribute("aria-multiline")).toBe("true");
    });
});

describe("useAriaPlaceholder", () => {
    it("adds the hint to the mounted editor and updates it", () => {
        const view = new EditorView({ state: EditorState.create({ doc: "" }), parent: document.body });
        const { result, rerender } = renderHook(({ text }) => useAriaPlaceholder(text, HINT_ID), {
            initialProps: { text: HINT },
        });

        result.current(view);
        expect(view.contentDOM.getAttribute("aria-placeholder")).toBe(HINT);
        expect(view.contentDOM.getAttribute("aria-describedby")).toBe(HINT_ID);

        rerender({ text: "This MAQL expression is empty" });
        expect(view.contentDOM.getAttribute("aria-placeholder")).toBe("This MAQL expression is empty");
        expect(view.contentDOM.getAttribute("aria-describedby")).toBe(HINT_ID);

        view.destroy();
    });
});
