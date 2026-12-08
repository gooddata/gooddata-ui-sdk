// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { idRef, newRelativeDashboardDateFilter } from "@gooddata/sdk-model";

import { type IDashboardDateFilterOfAnyTypeProps } from "../../filterBar/dateFilter/types.js";

import { DraggableDateFilter } from "./DraggableDateFilter.js";

vi.mock("../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: () => false,
}));

vi.mock("../useDashboardDrag.js", () => ({
    useDashboardDrag: () => [{ isDragging: false }, () => undefined],
}));

const captured = vi.hoisted(() => ({
    props: undefined as IDashboardDateFilterOfAnyTypeProps | undefined,
}));

function FilterComponent(props: IDashboardDateFilterOfAnyTypeProps) {
    captured.props = props;
    return null;
}

describe("DraggableDateFilter", () => {
    it("clears the auto-open flag when the date filter dropdown closes", () => {
        const onDateFilterClose = vi.fn();
        const filter = newRelativeDashboardDateFilter("GDC.time.date", 0, 0, idRef("closed"));

        render(
            <DraggableDateFilter
                FilterComponent={FilterComponent}
                filter={filter}
                filterIndex={0}
                autoOpen
                readonly={false}
                config={{ availableGranularities: [], dateFilterOptions: {} }}
                onDateFilterChanged={vi.fn()}
                onDateFilterAdded={vi.fn()}
                onDateFilterClose={onDateFilterClose}
            />,
        );

        expect(captured.props?.autoOpen).toBe(true);
        captured.props?.onClose?.();

        expect(onDateFilterClose).toHaveBeenCalledOnce();
    });
});
