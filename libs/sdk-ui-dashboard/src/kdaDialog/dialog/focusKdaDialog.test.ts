// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it } from "vitest";

import { focusKdaDialog } from "./focusKdaDialog.js";

function setup(html: string) {
    document.body.innerHTML = html;
}

describe("focusKdaDialog", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("focuses the first enabled control of the dialog", () => {
        setup(
            `<div role="dialog"><p id="t">Title</p><button id="a" aria-disabled="true">A</button><button id="b">B</button></div>`,
        );
        focusKdaDialog("t");
        expect(document.getElementById("b")).toHaveFocus();
    });

    it("does nothing when focus is already inside the dialog", () => {
        setup(
            `<div role="dialog"><p id="t">Title</p><button id="a">A</button><button id="b">B</button></div>`,
        );
        document.getElementById("b")!.focus();
        focusKdaDialog("t");
        expect(document.getElementById("b")).toHaveFocus();
    });

    it("does nothing when the title element is missing", () => {
        setup(`<button id="x">X</button>`);
        document.getElementById("x")!.focus();
        focusKdaDialog("unknown");
        expect(document.getElementById("x")).toHaveFocus();
    });

    it("does nothing when the title is not inside a dialog", () => {
        setup(`<p id="t">Title</p><button id="x">X</button>`);
        document.getElementById("x")!.focus();
        focusKdaDialog("t");
        expect(document.getElementById("x")).toHaveFocus();
    });
});
