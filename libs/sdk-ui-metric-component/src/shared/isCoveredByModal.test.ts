// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it } from "vitest";

import { isCoveredByModal } from "./isCoveredByModal.js";

describe("isCoveredByModal", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    function addModal(): HTMLDivElement {
        const modal = document.createElement("div");
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        document.body.appendChild(modal);
        return modal;
    }

    function addField(parent: HTMLElement = document.body): HTMLInputElement {
        const field = document.createElement("input");
        parent.appendChild(field);
        return field;
    }

    it("is true for an element under a modal dialog rendered after it", () => {
        const field = addField();
        addModal();

        expect(isCoveredByModal(field)).toBe(true);
    });

    it("is false for an element inside the modal dialog", () => {
        const field = addField(addModal());

        expect(isCoveredByModal(field)).toBe(false);
    });

    it("is false for an element rendered after the modal dialog", () => {
        addModal();
        const field = addField();

        expect(isCoveredByModal(field)).toBe(false);
    });

    it("is false without a modal dialog", () => {
        expect(isCoveredByModal(addField())).toBe(false);
    });

    it("does not throw for a focus handle that is not a DOM node, such as the expression editor's", () => {
        addField();
        addModal();

        expect(isCoveredByModal({ focus: () => {} })).toBe(false);
        expect(isCoveredByModal(null)).toBe(false);
        expect(isCoveredByModal(undefined)).toBe(false);
    });
});
