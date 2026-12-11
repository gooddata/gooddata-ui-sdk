// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { type IAgGridModule, installScaledAgGrid } from "./scaledAgGrid.js";

interface IResizeParams {
    eResizeBar: HTMLElement;
    onResizeStart: (shiftKey: boolean) => void;
    onResizing: (amount: number) => void;
    onResizeEnd: (amount: number) => void;
}

interface IResizeService {
    onDragStart(params: IResizeParams, event: { clientX: number }): void;
    onDragging(params: IResizeParams, event: { clientX: number }): void;
    onDragStop(params: IResizeParams): void;
}

const drawnWidths = new Map<Element, number>();

class WidthCalculator {
    cellWidthsWhileMeasuring: number[] = [];

    getPreferredWidthForElements(elements: HTMLElement[], extraPadding?: number): number {
        const dummyContainer = document.createElement("form");
        elements.forEach((element) => this.cloneItemIntoDummy(element, dummyContainer));
        document.body.append(dummyContainer);
        this.cellWidthsWhileMeasuring = elements.map((element) => element.getBoundingClientRect().width);
        const width = Math.ceil(dummyContainer.getBoundingClientRect().width);
        dummyContainer.remove();
        return width + (extraPadding ?? 0);
    }

    cloneItemIntoDummy(element: HTMLElement, dummyContainer: HTMLElement): void {
        const clone = element.cloneNode(true);
        if (clone instanceof HTMLElement) {
            drawnWidths.set(clone, drawnWidths.get(element) ?? 0);
            dummyContainer.append(clone);
        }
    }
}

function fakeBeans() {
    class Calculator extends WidthCalculator {}
    class ResizeService implements IResizeService {
        private startX = 0;
        private amount = 0;
        onDragStart(params: IResizeParams, event: { clientX: number }): void {
            this.startX = event.clientX;
            params.onResizeStart(false);
        }
        onDragging(params: IResizeParams, event: { clientX: number }): void {
            this.amount = event.clientX - this.startX;
            params.onResizing(this.amount);
        }
        onDragStop(params: IResizeParams): void {
            params.onResizeEnd(this.amount);
        }
    }
    const modules: IAgGridModule[] = [
        { moduleName: "ColumnAutoSize", dependsOn: [{ moduleName: "AutoWidth", beans: [Calculator] }] },
        { moduleName: "HorizontalResize", beans: [ResizeService] },
    ];
    return { WidthCalculator: Calculator, ResizeService, modules };
}

function widestChild(element: Element): number | undefined {
    const widths = [...element.children].map((child) => drawnWidths.get(child) ?? 0);
    return widths.length === 0 ? undefined : Math.max(...widths);
}

function stubDrawnWidths() {
    const layoutRect = Element.prototype.getBoundingClientRect;
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
        this: Element,
    ) {
        const width = drawnWidths.get(this) ?? widestChild(this);
        return width === undefined ? layoutRect.call(this) : new DOMRect(0, 0, width, width);
    });
    onTestFinished(() => spy.mockRestore());
    return spy;
}

function readsOf(spy: ReturnType<typeof stubDrawnWidths>, element: Element): number {
    return spy.mock.contexts.filter((context) => context === element).length;
}

function grid(sizes: { drawn: number; layout: number }): HTMLElement {
    const root = document.createElement("div");
    root.className = "ag-root-wrapper";
    Object.defineProperty(root, "offsetWidth", { value: sizes.layout });
    Object.defineProperty(root, "offsetHeight", { value: sizes.layout });
    drawnWidths.set(root, sizes.drawn);
    document.body.append(root);
    return root;
}

function cell(root: HTMLElement, drawnWidth: number): HTMLElement {
    const element = document.createElement("div");
    root.append(element);
    drawnWidths.set(element, drawnWidth);
    return element;
}

function drag(service: IResizeService, resizeBar: HTMLElement, distances: number[]) {
    const onResizing = vi.fn();
    const onResizeEnd = vi.fn();
    const params: IResizeParams = { eResizeBar: resizeBar, onResizeStart: vi.fn(), onResizing, onResizeEnd };
    const startX = 100;
    service.onDragStart(params, { clientX: startX });
    distances.forEach((distance) => service.onDragging(params, { clientX: startX + distance }));
    service.onDragStop(params);
    return { onResizing, onResizeEnd };
}

describe("installScaledAgGrid", () => {
    afterEach(() => {
        drawnWidths.clear();
        document.body.innerHTML = "";
    });

    it("finds both beans through the modules' dependencies", () => {
        expect(installScaledAgGrid(fakeBeans().modules)).toEqual({ autoWidth: true, resize: true });
    });

    it("skips a bean whose method does not have the expected parameters", () => {
        class Calculator {
            getPreferredWidthForElements(elements: HTMLElement[]): number {
                return elements.length;
            }
            cloneItemIntoDummy(_element: HTMLElement, _dummyContainer: HTMLElement): void {}
        }
        const original = Calculator.prototype.getPreferredWidthForElements;

        const patches = installScaledAgGrid([{ moduleName: "AutoWidth", beans: [Calculator] }]);

        expect(patches).toEqual({ autoWidth: false, resize: false });
        expect(Calculator.prototype.getPreferredWidthForElements).toBe(original);
    });

    it("skips a width calculator that does not measure a dummy container", () => {
        class Calculator {
            getPreferredWidthForElements(elements: HTMLElement[], extraPadding?: number): number {
                return elements.length + (extraPadding ?? 0);
            }
        }
        const original = Calculator.prototype.getPreferredWidthForElements;

        const patches = installScaledAgGrid([{ moduleName: "AutoWidth", beans: [Calculator] }]);

        expect(patches).toEqual({ autoWidth: false, resize: false });
        expect(Calculator.prototype.getPreferredWidthForElements).toBe(original);
    });

    it("skips modules that are not there", () => {
        expect(installScaledAgGrid([{ moduleName: "ColumnAutoSize" }])).toEqual({
            autoWidth: false,
            resize: false,
        });
    });

    describe("content width", () => {
        it.each([
            ["a grid drawn at its layout size", 600],
            ["a grid whose drawn size differs from its layout size by a fraction of a pixel", 600.6],
        ])("measures %s exactly as AG Grid does", (_, drawn) => {
            stubDrawnWidths();
            const { WidthCalculator, modules } = fakeBeans();
            const element = cell(grid({ drawn, layout: 600 }), 87.3);
            const expected = new WidthCalculator().getPreferredWidthForElements([element], 4);

            installScaledAgGrid(modules);

            expect(new WidthCalculator().getPreferredWidthForElements([element], 4)).toBe(expected);
            expect(expected).toBe(92);
        });

        it("measures a scaled grid's cells at their layout size", () => {
            stubDrawnWidths();
            const { WidthCalculator, modules } = fakeBeans();
            const element = cell(grid({ drawn: 300, layout: 600 }), 43.5);
            installScaledAgGrid(modules);

            expect(new WidthCalculator().getPreferredWidthForElements([element], 4)).toBe(91);
        });

        it("divides by the scale once when installed again", () => {
            stubDrawnWidths();
            const { WidthCalculator, modules } = fakeBeans();
            const element = cell(grid({ drawn: 300, layout: 600 }), 43.5);
            installScaledAgGrid(modules);

            expect(installScaledAgGrid(modules)).toEqual({ autoWidth: true, resize: true });
            expect(new WidthCalculator().getPreferredWidthForElements([element], 0)).toBe(87);
        });

        it("measures the grid once for all the columns it sizes in one task", async () => {
            const spy = stubDrawnWidths();
            const { WidthCalculator, modules } = fakeBeans();
            const root = grid({ drawn: 300, layout: 600 });
            const cells = [cell(root, 43.5), cell(root, 20), cell(root, 10)];
            installScaledAgGrid(modules);
            const calculator = new WidthCalculator();

            const widths = cells.map((element) => calculator.getPreferredWidthForElements([element], 0));

            expect(widths).toEqual([87, 40, 20]);
            expect(readsOf(spy, root)).toBe(1);

            await Promise.resolve();
            calculator.getPreferredWidthForElements([cells[0]], 0);

            expect(readsOf(spy, root)).toBe(2);
        });

        it("leaves the cells it measures, and every other element, at their drawn size", () => {
            stubDrawnWidths();
            const { WidthCalculator, modules } = fakeBeans();
            const element = cell(grid({ drawn: 300, layout: 600 }), 43.5);
            const getBoundingClientRect = Element.prototype.getBoundingClientRect;
            installScaledAgGrid(modules);
            const calculator = new WidthCalculator();

            calculator.getPreferredWidthForElements([element], 0);

            expect(calculator.cellWidthsWhileMeasuring).toEqual([43.5]);
            expect(Element.prototype.getBoundingClientRect).toBe(getBoundingClientRect);
        });

        it("measures at drawn size again after a measurement that fails", async () => {
            stubDrawnWidths();
            class Calculator extends WidthCalculator {
                failing = true;
                override getPreferredWidthForElements(
                    elements: HTMLElement[],
                    extraPadding?: number,
                ): number {
                    const width = super.getPreferredWidthForElements(elements, extraPadding);
                    if (this.failing) {
                        throw new Error(`measured ${width}`);
                    }
                    return width;
                }
            }
            const root = grid({ drawn: 300, layout: 600 });
            const element = cell(root, 43.5);
            installScaledAgGrid([{ moduleName: "AutoWidth", beans: [Calculator] }]);
            const calculator = new Calculator();

            expect(() => calculator.getPreferredWidthForElements([element], 0)).toThrow("measured 87");

            calculator.failing = false;
            drawnWidths.set(root, 600);
            await Promise.resolve();

            expect(calculator.getPreferredWidthForElements([element], 0)).toBe(44);
        });
    });

    describe("resizing", () => {
        it("measures the grid once per drag", () => {
            const spy = stubDrawnWidths();
            const { ResizeService, modules } = fakeBeans();
            const root = grid({ drawn: 300, layout: 600 });
            const resizeBar = cell(root, 4);
            installScaledAgGrid(modules);

            const { onResizing, onResizeEnd } = drag(new ResizeService(), resizeBar, [10, 20, 37]);

            expect(onResizing.mock.calls).toEqual([[20], [40], [74]]);
            expect(onResizeEnd).toHaveBeenCalledWith(74);
            expect(readsOf(spy, root)).toBe(1);
        });

        it.each([
            ["a grid drawn at its layout size", 600],
            ["a grid whose drawn size differs from its layout size by a fraction of a pixel", 600.6],
        ])("resizes %s by the pointer's travel", (_, drawn) => {
            stubDrawnWidths();
            const { ResizeService, modules } = fakeBeans();
            const resizeBar = cell(grid({ drawn, layout: 600 }), 4);
            installScaledAgGrid(modules);

            const { onResizing, onResizeEnd } = drag(new ResizeService(), resizeBar, [37]);

            expect(onResizing).toHaveBeenCalledWith(37);
            expect(onResizeEnd).toHaveBeenCalledWith(37);
        });

        it.each([
            ["down", 300, 74],
            ["up", 900, 24.666666666666668],
        ])("resizes a grid scaled %s by the pointer's travel in layout pixels", (_, drawn, expected) => {
            stubDrawnWidths();
            const { ResizeService, modules } = fakeBeans();
            const resizeBar = cell(grid({ drawn, layout: 600 }), 4);
            installScaledAgGrid(modules);

            const { onResizing, onResizeEnd } = drag(new ResizeService(), resizeBar, [37]);

            expect(onResizing).toHaveBeenCalledWith(expected);
            expect(onResizeEnd).toHaveBeenCalledWith(expected);
        });
    });
});
