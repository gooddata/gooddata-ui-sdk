// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TestIntlProvider } from "../localization/TestIntlProvider.js";
import { TestPermissionsProvider, defaultPermissionsResult } from "../permission/TestPermissionsProvider.js";

import { Table } from "./Table.js";

const wrapper = TestIntlProvider;

describe("Table", () => {
    it("announces the error state as an alert including its message and description", () => {
        render(
            <Table
                status="error"
                items={[]}
                relatedItems={[]}
                relatedItemsStatus="idle"
                totalCount={0}
                next={vi.fn()}
                hasNext={false}
            />,
            { wrapper },
        );

        const alert = screen.getByRole("alert");
        expect(alert).toHaveTextContent("Unknown error");
        expect(alert).toHaveTextContent("We’re not quite sure what went wrong. Please try again later.");
        expect(alert.querySelector(".info-label-icon")).toHaveAttribute("aria-hidden", "true");
    });

    it("describes an openable catalog row with the open hint and opens it on Enter on the Name cell", () => {
        const item = {
            identifier: "item.id",
            title: "My Item",
            description: "",
            tags: [],
            createdBy: "user",
            updatedBy: "user",
            createdAt: null,
            updatedAt: null,
            isLocked: false,
            isEditable: true,
            type: "measure",
        } as unknown as ComponentProps<typeof Table>["items"][number];
        const onItemClick = vi.fn();
        render(
            <TestPermissionsProvider result={defaultPermissionsResult}>
                <Table
                    status="success"
                    items={[item]}
                    relatedItems={[]}
                    relatedItemsStatus="idle"
                    totalCount={1}
                    next={vi.fn()}
                    hasNext={false}
                    onItemClick={onItemClick}
                />
            </TestPermissionsProvider>,
            { wrapper },
        );

        expect(screen.getByRole("row", { name: /My Item/ })).toHaveAccessibleDescription(
            "Press Enter to open details",
        );

        const grid = screen.getByRole("grid");
        act(() => grid.focus());
        fireEvent.keyDown(grid, { key: "ArrowRight", code: "ArrowRight" });
        fireEvent.keyDown(grid, { key: "Enter", code: "Enter" });

        expect(onItemClick).toHaveBeenCalledWith(expect.objectContaining({ identifier: "item.id" }));
    });
});
