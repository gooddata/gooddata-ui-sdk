// (C) 2007-2026 GoodData Corporation

import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OverTimeComparisonTypes } from "@gooddata/sdk-ui";

import { getIntlOptions, withIntl } from "../../../../utils/with_intl.js";

import {
    type ITypesDropdownItemProps,
    TimeComparisonTypesDropdownItem,
} from "./TimeComparisonTypesDropdownItem.js";

const customTranslations = {
    "filter.compare.type.dropdown.same_period_previous_year": "1",
    "filter.compare.type.dropdown.nothing": "2",
};

describe("TypesDropdownItem", () => {
    const defaultProps = {
        selected: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
        item: OverTimeComparisonTypes.NOTHING,
        isPoPAvailable: true,
    };

    function renderComponent(props: Partial<ITypesDropdownItemProps> = {}) {
        const Wrapped = withIntl(TimeComparisonTypesDropdownItem, getIntlOptions(customTranslations));

        return render(<Wrapped {...defaultProps} {...props} />);
    }

    describe("same period previous year", () => {
        it("should not have class 'is-disabled' when week granularity is selected in view by date", () => {
            const { container } = renderComponent({
                item: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            });

            expect(container.querySelectorAll("div.is-disabled")).toHaveLength(0);
        });

        it("should have class 'is-disabled' when date filter is set to all time", () => {
            const { container } = renderComponent({
                uncomparableDateFilter: "allTime",
                item: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            });

            expect(container.querySelectorAll("div.is-disabled")).toHaveLength(1);
            expect(container.querySelector(".gd-bubble-trigger")).toBeTruthy();
        });

        it("should has class 'is-selected' when item is same as selected item", () => {
            const { container } = renderComponent({
                item: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                selected: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            });

            expect(container.querySelectorAll("div.is-selected")).toHaveLength(1);
        });
    });

    describe("previous period", () => {
        it("should not have class 'is-disabled' when week granularity is selected in view by date", () => {
            const { container } = renderComponent({
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });

            expect(container.querySelectorAll("div.is-disabled")).toHaveLength(0);
        });

        it("should have class 'is-disabled' when date filter is set to all time", () => {
            const { container } = renderComponent({
                uncomparableDateFilter: "allTime",
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });

            expect(container.querySelectorAll("div.is-disabled")).toHaveLength(1);
            expect(container.querySelector(".gd-bubble-trigger")).toBeTruthy();
        });

        it("should has class 'is-selected' when item is same as selected item", () => {
            const { container } = renderComponent({
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                selected: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });

            expect(container.querySelectorAll("div.is-selected")).toHaveLength(1);
        });
    });

    describe("with a date range parameter", () => {
        const bubbleText = async (container: HTMLElement) => {
            fireEvent.mouseEnter(container.querySelector(".gd-bubble-trigger"));
            let text: string;
            await waitFor(() => {
                text = document.querySelector(".gd-bubble .content").textContent;
            });
            return text;
        };

        it.each([OverTimeComparisonTypes.PREVIOUS_PERIOD, OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR])(
            "disables %s and says the parameter is unavailable",
            async (item) => {
                const onClick = vi.fn();
                const { container } = renderComponent({
                    uncomparableDateFilter: "unavailablePeriod",
                    item,
                    onClick,
                });

                fireEvent.click(container.querySelector(".s-list-item"));

                expect(container.querySelector(".s-list-item")).toHaveClass("is-disabled");
                expect(onClick).not.toHaveBeenCalled();
                expect(await bubbleText(container)).toBe(
                    "This option is disabled for an unavailable date range parameter",
                );
            },
        );

        it("disables the previous period and says the parameter has no start or no end", async () => {
            const onClick = vi.fn();
            const { container } = renderComponent({
                uncomparableDateFilter: "openEndedPeriod",
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                onClick,
            });

            fireEvent.click(container.querySelector(".s-list-item"));

            expect(container.querySelector(".s-list-item")).toHaveClass("is-disabled");
            expect(onClick).not.toHaveBeenCalled();
            expect(await bubbleText(container)).toBe(
                "This option is disabled for a date range parameter without a start or an end",
            );
        });

        it("says the date dimension is the reason when it does not allow the comparison either", async () => {
            const { container } = renderComponent({
                uncomparableDateFilter: "openEndedPeriod",
                isPoPAvailable: false,
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });

            expect(await bubbleText(container)).toMatch(
                /^This option is disabled for the selected date dimension/,
            );
        });
    });

    describe("calling 'onClick'", () => {
        it("should be called", () => {
            const onClick = vi.fn();
            const { container } = renderComponent({ onClick });

            fireEvent.click(container.querySelector(".s-list-item"));

            expect(onClick).toBeCalled();
        });

        it("should be called when isPoPAvailable is set to false", () => {
            const onClick = vi.fn();
            const { container } = renderComponent({ onClick, isPoPAvailable: false });

            fireEvent.click(container.querySelector(".s-list-item"));

            expect(onClick).toBeCalled();
        });

        it("should not be called when isPoPAvailable is set to false and item is not set to NOTHING", () => {
            const onClick = vi.fn();
            const { container } = renderComponent({
                onClick,
                isPoPAvailable: false,
                item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });

            fireEvent.click(container.querySelector(".s-list-item"));

            expect(onClick).not.toBeCalled();
        });

        describe("same period previous year", () => {
            it("should be called", () => {
                const onClick = vi.fn();
                const { container } = renderComponent({
                    item: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                    onClick,
                });
                fireEvent.click(container.querySelector(".s-list-item"));

                expect(onClick).toBeCalled();
            });
        });

        describe("previous period", () => {
            it("should be called", () => {
                const onClick = vi.fn();
                const { container } = renderComponent({
                    item: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                    onClick,
                });
                fireEvent.click(container.querySelector(".s-list-item"));

                expect(onClick).toBeCalled();
            });
        });
    });
});
