// (C) 2026 GoodData Corporation

import { ColumnAutoSizeModule, _HorizontalResizeModule } from "ag-grid-community";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { installScaledAgGrid } from "@gooddata/sdk-ui-vis-commons";

interface IAutoWidthCalculator {
    getPreferredWidthForElements(elements: HTMLElement[], extraPadding?: number): number;
}

function isAutoWidthCalculator(value: unknown): value is IAutoWidthCalculator {
    return typeof value === "object" && value !== null && "getPreferredWidthForElements" in value;
}

function autoWidthCalculator(rowContainer: HTMLElement): IAutoWidthCalculator {
    const Calculator = ColumnAutoSizeModule.dependsOn
        ?.find((module) => module.moduleName === "AutoWidth")
        ?.beans?.find((bean) => typeof bean === "function");
    const calculator: unknown = Object.assign(Object.create(Calculator?.prototype ?? null), {
        centerRowContainerCtrl: { eContainer: rowContainer },
        gos: { get: () => 0 },
    });
    if (!isAutoWidthCalculator(calculator)) {
        throw new Error("AG Grid has no AutoWidth calculator");
    }
    return calculator;
}

interface IResizeParams {
    eResizeBar: HTMLElement;
    onResizeStart: (shiftKey: boolean) => void;
    onResizing: (amount: number) => void;
    onResizeEnd: (amount: number) => void;
}

interface IResizeService {
    onDragStart(params: IResizeParams, event: MouseEvent): void;
    onDragging(params: IResizeParams, event: MouseEvent): void;
    onDragStop(params: IResizeParams): void;
}

function isResizeService(value: unknown): value is IResizeService {
    return (
        typeof value === "object" &&
        value !== null &&
        "onDragStart" in value &&
        "onDragging" in value &&
        "onDragStop" in value
    );
}

function resizeService(): IResizeService {
    const prototype = _HorizontalResizeModule.beans
        ?.map((bean): unknown => bean.prototype)
        .find(isResizeService);
    const gridCtrl = { setResizeCursor() {}, disableUserSelect() {} };
    const service: unknown = Object.assign(Object.create(prototype ?? null), {
        beans: { ctrlsSvc: { get: () => gridCtrl } },
    });
    if (!isResizeService(service)) {
        throw new Error("AG Grid has no HorizontalResize service");
    }
    return service;
}

function dragBy(resizeBar: HTMLElement, distance: number) {
    const params: IResizeParams = {
        eResizeBar: resizeBar,
        onResizeStart: vi.fn(),
        onResizing: vi.fn(),
        onResizeEnd: vi.fn(),
    };
    const service = resizeService();
    service.onDragStart(params, new MouseEvent("mousedown", { clientX: 100 }));
    service.onDragging(params, new MouseEvent("mousemove", { clientX: 100 + distance }));
    service.onDragStop(params);
    return params;
}

function stubDrawnWidths(widths: { grid: number; content: number }) {
    const layoutRect = Element.prototype.getBoundingClientRect;
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
        this: Element,
    ) {
        if (this.matches(".ag-root-wrapper")) {
            return new DOMRect(0, 0, widths.grid, widths.grid);
        }
        if (this.tagName === "FORM") {
            return new DOMRect(0, 0, widths.content, 20);
        }
        return layoutRect.call(this);
    });
    onTestFinished(() => spy.mockRestore());
}

function grid(layoutWidth: number) {
    const root = document.createElement("div");
    root.className = "ag-root-wrapper";
    Object.defineProperty(root, "offsetWidth", { value: layoutWidth });
    Object.defineProperty(root, "offsetHeight", { value: layoutWidth });
    const rowContainer = document.createElement("div");
    const row = document.createElement("div");
    row.className = "ag-row";
    const cell = document.createElement("div");
    cell.className = "ag-cell";
    cell.textContent = "Revenue";
    row.append(cell);
    rowContainer.append(row);
    root.append(rowContainer);
    document.body.append(root);
    return { rowContainer, cell };
}

describe("installScaledAgGrid with this AG Grid version", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("finds the internals it patches", () => {
        expect(installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule])).toEqual({
            autoWidth: true,
            resize: true,
        });
    });

    it("sizes a column of a grid drawn at its layout size by its drawn content", () => {
        installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule]);
        stubDrawnWidths({ grid: 600, content: 43.5 });
        const { rowContainer, cell } = grid(600);

        expect(autoWidthCalculator(rowContainer).getPreferredWidthForElements([cell], 4)).toBe(48);
    });

    it("sizes a column of a scaled grid by its content in layout pixels", () => {
        installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule]);
        stubDrawnWidths({ grid: 300, content: 43.5 });
        const { rowContainer, cell } = grid(600);

        expect(autoWidthCalculator(rowContainer).getPreferredWidthForElements([cell], 4)).toBe(91);
    });

    it.each([
        ["drawn at its layout size", 600, 37],
        ["scaled", 300, 74],
    ])(
        "resizes a column of a grid %s by the pointer's travel in layout pixels",
        (_, drawnWidth, expected) => {
            installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule]);
            stubDrawnWidths({ grid: drawnWidth, content: 0 });
            const { cell } = grid(600);

            const { onResizeStart, onResizing, onResizeEnd } = dragBy(cell, 37);

            expect(onResizeStart).toHaveBeenCalledWith(false);
            expect(onResizing).toHaveBeenCalledWith(expected);
            expect(onResizeEnd).toHaveBeenCalledWith(expected);
        },
    );
});
