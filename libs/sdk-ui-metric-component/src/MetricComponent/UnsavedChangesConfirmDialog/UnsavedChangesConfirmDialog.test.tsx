// (C) 2026 GoodData Corporation

import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { mountWithIntlComponent } from "../../tests/render.test.utils.js";
import { emptyMetric } from "../metric/emptyMetric.js";

import { UnsavedChangesConfirmDialog } from "./UnsavedChangesConfirmDialog.js";

describe("UnsavedChangesConfirmDialog", () => {
    it("goes back to the editor on Escape and does not discard the changes", () => {
        const onClose = vi.fn();
        const onCancel = vi.fn();
        const onSubmit = vi.fn();

        mountWithIntlComponent(
            <UnsavedChangesConfirmDialog
                metrics={[{ metric: { ...emptyMetric, title: "Changed metric" }, changed: true }]}
                onClose={onClose}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />,
        );
        // the overlay stays visibility: hidden until it is aligned, which jsdom never does
        fireEvent.keyDown(screen.getByRole("dialog", { hidden: true }), { key: "Escape" });

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
