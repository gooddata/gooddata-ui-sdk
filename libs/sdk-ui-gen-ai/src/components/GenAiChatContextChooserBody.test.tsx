// (C) 2026 GoodData Corporation

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "../localization/translations.js";
import { type IGenAIContextObject } from "../types.js";

import { type ContextChooserItemData, GenAiChatContextChooserBody } from "./GenAiChatContextChooserBody.js";

const SEARCH_FIELD_VISIBILITY_THRESHOLD = 7;
const SEARCH_DEBOUNCE_MS = 300;
const ANNOUNCEMENT_DEBOUNCE_MS = 1000;
const LOADING_SKELETON_ITEMS_COUNT = 7;

const messages = {
    ...DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
    "gd.gen-ai.context.add_context": "Add context",
    "gd.gen-ai.context.close": "Close add context",
    "gd.gen-ai.context.list.ariaLabel": "Available context items",
    "gd.gen-ai.context.search.placeholder": "Search...",
    "gd.gen-ai.context.search.ariaLabel": "Search context items",
    "gd.gen-ai.context.noMatchingData": "No matching items",
    "gd.gen-ai.context.noDataAvailable": "No items available",
    "uiKit.submenuHeader.tooltip.ariaLabel": "More information",
};

function createItem(
    id: string,
    title: string,
    type: IGenAIContextObject["type"] = "widget",
): IGenAIContextObject {
    return {
        id,
        ref: { identifier: id, type: "insight" },
        title,
        nesting: type === "dashboard" ? 0 : 1,
        type,
        where: type === "dashboard" ? "view.dashboard" : "referencedObjects",
    };
}

function getSkeletonItems() {
    const listbox = screen.getByRole("listbox", { name: "Available context items" });

    return Array.from(listbox.querySelectorAll(".gd-ui-kit-paged-virtual-list__item")).filter((row) =>
        row.querySelector(".gd-ui-kit-skeleton"),
    );
}

function renderBody(
    inputItems: ContextChooserItemData[],
    onSelect = vi.fn(),
    {
        isLoading = false,
        hasNextPage = false,
        loadNextPage = vi.fn(),
        search = "",
        onSearchChange = vi.fn(),
    }: {
        isLoading?: boolean;
        hasNextPage?: boolean;
        loadNextPage?: () => void;
        search?: string;
        onSearchChange?: (search: string) => void;
    } = {},
) {
    const closeDropdown = vi.fn();

    render(
        <IntlProvider locale="en" messages={messages}>
            <GenAiChatContextChooserBody
                inputItems={inputItems}
                title="Add context"
                titleId="context-chooser-title"
                search={search}
                onSearchChange={onSearchChange}
                isLoading={isLoading}
                hasNextPage={hasNextPage}
                loadNextPage={loadNextPage}
                ariaAttributes={{ id: "context-chooser-dialog", role: "dialog" }}
                onSelect={onSelect}
                closeDropdown={closeDropdown}
            />
        </IntlProvider>,
    );

    return { onSelect, closeDropdown, loadNextPage, onSearchChange };
}

describe("GenAiChatContextChooserBody", () => {
    it("renders header with close button and available items", () => {
        const { closeDropdown } = renderBody([
            createItem("dashboard-1", "Revenue Dashboard", "dashboard"),
            createItem("widget-1", "Sales Chart"),
        ]);

        expect(screen.getByRole("heading", { name: "Add context" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Close add context" })).toBeInTheDocument();
        expect(screen.getByText("Revenue Dashboard")).toBeInTheDocument();
        expect(screen.getByText("Sales Chart")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Close add context" }));
        expect(closeDropdown).toHaveBeenCalled();
    });

    it("explains the chooser in the header tooltip", async () => {
        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAiChatContextChooserBody
                    inputItems={[createItem("widget-1", "Sales Chart")]}
                    title="Focus on"
                    titleId="context-chooser-title"
                    titleTooltip="Context helps focus AI responses."
                    search=""
                    onSearchChange={vi.fn()}
                    ariaAttributes={{ id: "context-chooser-dialog", role: "dialog" }}
                    onSelect={vi.fn()}
                    closeDropdown={vi.fn()}
                />
            </IntlProvider>,
        );

        act(() => screen.getByRole("img", { name: "More information" }).focus());

        expect(await screen.findByRole("tooltip")).toHaveTextContent("Context helps focus AI responses.");
    });

    it("uses listbox with option roles", () => {
        renderBody([createItem("widget-1", "Sales Chart")]);

        const listbox = screen.getByRole("listbox", { name: "Available context items" });
        expect(listbox).toBeInTheDocument();
        expect(within(listbox).getAllByRole("option")).toHaveLength(1);
    });

    it("does not render search when item count is at or below the threshold", () => {
        renderBody(
            Array.from({ length: SEARCH_FIELD_VISIBILITY_THRESHOLD }, (_, index) =>
                createItem(`item-${index}`, `Item ${index}`),
            ),
        );

        expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    });

    it("renders search when item count exceeds the threshold", () => {
        renderBody(
            Array.from({ length: SEARCH_FIELD_VISIBILITY_THRESHOLD + 1 }, (_, index) =>
                createItem(`item-${index}`, `Item ${index}`),
            ),
        );

        const searchbox = screen.getByRole("searchbox", { name: "Search context items" });
        expect(searchbox).toBeInTheDocument();
        expect(searchbox).toHaveAttribute("aria-controls");
        expect(searchbox).toHaveAttribute("placeholder", "Search...");
    });

    it("keeps search rendered while a follow-up page is loading", () => {
        renderBody(
            Array.from({ length: SEARCH_FIELD_VISIBILITY_THRESHOLD + 1 }, (_, index) =>
                createItem(`item-${index}`, `Item ${index}`),
            ),
            vi.fn(),
            { isLoading: true },
        );

        expect(screen.getByRole("searchbox", { name: "Search context items" })).toBeInTheDocument();
        expect(screen.getByRole("listbox", { name: "Available context items" })).toBeInTheDocument();
    });

    it("does not render search while the initial load has produced no items yet", () => {
        renderBody([], vi.fn(), { isLoading: true });

        expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
        const skeletonItems = getSkeletonItems();
        expect(skeletonItems).toHaveLength(LOADING_SKELETON_ITEMS_COUNT);
        skeletonItems.forEach((row) => {
            expect(row).toHaveAttribute("aria-hidden", "true");
            expect(row).not.toHaveAttribute("role");
        });
        expect(screen.queryAllByRole("option")).toHaveLength(0);
    });

    it("hands the typed title over once the typing pauses", () => {
        vi.useFakeTimers();

        try {
            const { onSearchChange } = renderBody(
                Array.from({ length: SEARCH_FIELD_VISIBILITY_THRESHOLD + 1 }, (_, index) =>
                    createItem(`item-${index}`, `Item ${index}`),
                ),
            );

            fireEvent.change(screen.getByRole("searchbox"), { target: { value: " unique " } });
            expect(onSearchChange).not.toHaveBeenCalled();

            act(() => {
                vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
            });

            expect(onSearchChange).toHaveBeenCalledWith("unique");
        } finally {
            vi.useRealTimers();
        }
    });

    it("does not filter the items it was handed - the backend already did", () => {
        renderBody([createItem("target", "Unique Target Widget")], vi.fn(), { search: "nothing alike" });

        expect(screen.getByText("Unique Target Widget")).toBeInTheDocument();
    });

    it("keeps the search field once something is typed, however little comes back", () => {
        renderBody([createItem("target", "Unique Target Widget")], vi.fn(), { search: "unique" });

        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "unique" } });

        expect(screen.getByRole("searchbox", { name: "Search context items" })).toBeInTheDocument();
    });

    it("keeps paging while a search is on", () => {
        const { loadNextPage } = renderBody([createItem("target", "Unique Target Widget")], vi.fn(), {
            search: "unique",
            hasNextPage: true,
        });

        expect(loadNextPage).toHaveBeenCalled();
    });

    it("offers the search field while more objects are waiting on the next page", () => {
        renderBody([createItem("widget-1", "Sales Chart")], vi.fn(), { hasNextPage: true });

        expect(screen.getByRole("searchbox", { name: "Search context items" })).toBeInTheDocument();
    });

    it("selects an item on click", () => {
        const item = createItem("widget-1", "Sales Chart");
        const onSelect = vi.fn();

        renderBody([item], onSelect);

        fireEvent.click(screen.getByText("Sales Chart"));

        expect(onSelect).toHaveBeenCalledWith(item);
    });

    it("does not select a disabled item", () => {
        const item = { ...createItem("page-1", "Hidden page", "page"), isDisabled: true };
        const onSelect = vi.fn();

        const { closeDropdown } = renderBody([item], onSelect);

        expect(screen.getByRole("option", { name: "Hidden page" })).toHaveAttribute("aria-disabled", "true");

        fireEvent.click(screen.getByText("Hidden page"));

        expect(onSelect).not.toHaveBeenCalled();
        expect(closeDropdown).not.toHaveBeenCalled();
    });

    it("keeps the paged list mounted when the current page has no selectable items but another page is available", () => {
        renderBody([], vi.fn(), { hasNextPage: true });

        expect(screen.queryByText("No items available")).not.toBeInTheDocument();
        expect(getSkeletonItems()).toHaveLength(LOADING_SKELETON_ITEMS_COUNT);
    });

    it("announces the search outcome as a sentence, not as a message id", () => {
        vi.useFakeTimers();

        try {
            renderBody([], vi.fn(), { search: "qqqq-nonexistent" });

            act(() => {
                vi.advanceTimersByTime(ANNOUNCEMENT_DEBOUNCE_MS);
            });

            expect(screen.getByRole("status")).toHaveTextContent("No results match.");
        } finally {
            vi.useRealTimers();
        }
    });

    it("shows no-data when there are no items and no further pages", () => {
        renderBody([], vi.fn(), { hasNextPage: false });

        expect(screen.getByText("No items available")).toBeInTheDocument();
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });
});
