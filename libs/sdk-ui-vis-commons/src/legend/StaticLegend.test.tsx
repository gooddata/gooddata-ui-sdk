// (C) 2007-2026 GoodData Corporation

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import { type IStaticLegendProps, StaticLegend, getPagingValues } from "./StaticLegend.js";
import { type IPushpinCategoryLegendItem } from "./types.js";

describe("StaticLegend", () => {
    function renderComponent(customProps: Partial<IStaticLegendProps> = {}) {
        const props: IStaticLegendProps = {
            enableBorderRadius: false,
            series: [],
            onItemClick: () => {},
            position: "top",
            containerHeight: 500,
            ...customProps,
        };
        const Wrapped = withIntlForTest(StaticLegend);

        return render(<Wrapped {...props} />);
    }

    it("should render items", () => {
        const series: IPushpinCategoryLegendItem[] = [
            {
                type: "line",
                name: "A",
                color: "#333",
                isVisible: true,
                uri: "/url",
                legendIndex: 0,
            },
            {
                type: "line",
                name: "B",
                color: "#333",
                isVisible: true,
                uri: "/url",
                legendIndex: 0,
            },
            {
                type: "line",
                name: "A",
                color: "#333",
                isVisible: true,
                uri: "/url",
                legendIndex: 0,
            },
        ];

        renderComponent({ series, position: "top" });
        expect(screen.getAllByTestId("legend-item")).toHaveLength(3);

        renderComponent({ series, position: "right" });
        expect(screen.getAllByTestId("legend-item")).toHaveLength(6);
    });

    it("should count option positions and set size across all pages of a paged legend", () => {
        const series: IPushpinCategoryLegendItem[] = Array.from({ length: 20 }, (_, index) => ({
            type: "line",
            name: `Series ${index + 1}`,
            color: "#333",
            isVisible: true,
            uri: "/url",
            legendIndex: index,
        }));

        renderComponent({ series, position: "right", containerHeight: 150 });

        const firstPageOptions = screen.getAllByRole("option");
        expect(firstPageOptions.length).toBeLessThan(series.length);
        firstPageOptions.forEach((option, index) => {
            expect(option).toHaveAttribute("aria-posinset", String(index + 1));
            expect(option).toHaveAttribute("aria-setsize", String(series.length));
        });

        const pagingButtons = within(screen.getByTestId("Paging")).getAllByRole("button");
        fireEvent.click(pagingButtons[pagingButtons.length - 1]);

        const secondPageOptions = screen.getAllByRole("option");
        secondPageOptions.forEach((option, index) => {
            expect(option).toHaveAttribute("aria-posinset", String(firstPageOptions.length + index + 1));
            expect(option).toHaveAttribute("aria-setsize", String(series.length));
        });
    });

    it("should fit whole 24px high items on a page of a column legend", () => {
        const series: IPushpinCategoryLegendItem[] = Array.from({ length: 6 }, (_, index) => ({
            type: "line",
            name: `Series ${index + 1}`,
            color: "#333",
            isVisible: true,
            uri: "/url",
            legendIndex: index,
        }));

        // all items fit: 6 * 24px
        const { unmount } = renderComponent({ series, position: "right", containerHeight: 144 });
        expect(screen.getAllByRole("option")).toHaveLength(6);
        expect(screen.queryByTestId("Paging")).not.toBeInTheDocument();
        unmount();

        // 1px less turns on paging, which takes 44px: floor((143 - 44) / 24)
        renderComponent({ series, position: "right", containerHeight: 143 });
        expect(screen.getAllByRole("option")).toHaveLength(4);
        expect(screen.getByRole("listbox").firstElementChild).toHaveStyle({ height: "96px" });
        expect(screen.getByTestId("Paging")).toBeInTheDocument();
    });
});

describe("getPagingValues", () => {
    const visibleItemsCount = 22;
    const seriesLength = 102;

    it("should return correct start and end values on the first page if custom component is not present", () => {
        const page = 1;
        const hasCustomComponent = false;
        expect(getPagingValues(page, visibleItemsCount, seriesLength, hasCustomComponent)).toEqual([0, 22]);
    });

    it("should return correct start and end values on the second page if custom component is present", () => {
        const page = 2;
        const hasCustomComponent = true;
        expect(getPagingValues(page, visibleItemsCount, seriesLength, hasCustomComponent)).toEqual([0, 22]);
    });

    it("should return correct start and end values on the last page if custom component is not present", () => {
        const page = 5;
        const hasCustomComponent = false;
        expect(getPagingValues(page, visibleItemsCount, seriesLength, hasCustomComponent)).toEqual([88, 102]);
    });

    it("should return correct start and end values on the last page if custom component is present", () => {
        const page = 6;
        const hasCustomComponent = true;
        expect(getPagingValues(page, visibleItemsCount, seriesLength, hasCustomComponent)).toEqual([88, 102]);
    });
});
