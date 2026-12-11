// (C) 2026 GoodData Corporation

// AG Grid sizes columns in layout pixels but reads two values in screen pixels, which differ when a
// CSS transform scales the grid: the drawn width of the dummy container it clones cells into to fit a
// column to its content, and the pointer's travel when a column edge is dragged. It has no option for
// either; both happen inside internal beans, so their prototypes are wrapped:
// - AutoWidthCalculator: while it measures a scaled grid, the dummy container handed to
//   cloneItemIntoDummy gets its own getBoundingClientRect returning the layout size. Nothing else is
//   touched, and the container is removed right after the read.
// - HorizontalResizeService: the resize callbacks get the pointer's travel divided by the scale.
// The beans are found by module name and method arity. When an AG Grid upgrade renames them or changes
// the arity, installScaledAgGrid reports the patch as not installed, the version tests in sdk-ui-pivot
// and sdk-ui-charts fail, and scaled grids size and resize in screen pixels again. If AG Grid keeps the
// names but changes what the beans do, the tests in sdk-ui-pivot that run the real AutoWidthCalculator
// and the real HorizontalResizeService fail.

import { elementScale } from "@gooddata/sdk-ui-kit";

/**
 * The parts of an AG Grid module that {@link installScaledAgGrid} reads.
 *
 * @internal
 */
export interface IAgGridModule {
    moduleName?: string;
    beans?: readonly unknown[];
    dependsOn?: readonly IAgGridModule[];
}

/**
 * Which of AG Grid's internals {@link installScaledAgGrid} patched.
 *
 * @internal
 */
export interface IScaledAgGridPatches {
    /**
     * Sizing a column to its content measures in layout pixels.
     */
    autoWidth: boolean;
    /**
     * Dragging a column edge resizes the column by the distance the pointer moved in layout pixels.
     */
    resize: boolean;
}

interface IWidthCalculator {
    getPreferredWidthForElements(this: object, elements: HTMLElement[], extraPadding?: number): number;
    cloneItemIntoDummy(this: object, element: HTMLElement, dummyContainer: HTMLElement): void;
}

interface IResizeParams {
    eResizeBar: HTMLElement;
    onResizing: (amount: number) => void;
    onResizeEnd: (amount: number) => void;
}

interface IResizeService {
    onDragStart(this: unknown, params: IResizeParams, event: MouseEvent | Touch): void;
    onDragging(this: unknown, params: IResizeParams, event: MouseEvent | Touch): void;
    onDragStop(this: unknown, params: IResizeParams): void;
}

const GRID_ROOT_SELECTOR = ".ag-root-wrapper";
// A registry symbol, so that two bundled copies of this package do not patch the same prototype twice.
const PATCHED = Symbol.for("gooddata.scaledAgGrid");

function hasMethod(prototype: object, name: string, arity: number): boolean {
    const method: unknown = Reflect.get(prototype, name);
    return typeof method === "function" && method.length === arity;
}

function isWidthCalculator(prototype: object): prototype is IWidthCalculator {
    return (
        hasMethod(prototype, "getPreferredWidthForElements", 2) &&
        hasMethod(prototype, "cloneItemIntoDummy", 2)
    );
}

function isResizeService(prototype: object): prototype is IResizeService {
    return (
        hasMethod(prototype, "onDragStart", 2) &&
        hasMethod(prototype, "onDragging", 2) &&
        hasMethod(prototype, "onDragStop", 1)
    );
}

function findModule(modules: readonly IAgGridModule[], moduleName: string): IAgGridModule | undefined {
    const pending = [...modules];
    const visited = new Set<IAgGridModule>();
    for (let module = pending.pop(); module !== undefined; module = pending.pop()) {
        if (module.moduleName === moduleName) {
            return module;
        }
        if (!visited.has(module)) {
            visited.add(module);
            pending.push(...(module.dependsOn ?? []));
        }
    }
    return undefined;
}

function beanPrototype<T extends object>(
    modules: readonly IAgGridModule[],
    moduleName: string,
    hasShape: (prototype: object) => prototype is T,
): T | undefined {
    for (const bean of findModule(modules, moduleName)?.beans ?? []) {
        const prototype: unknown = typeof bean === "function" ? bean.prototype : undefined;
        if (typeof prototype === "object" && prototype !== null && hasShape(prototype)) {
            return prototype;
        }
    }
    return undefined;
}

function patchOnce<T extends object>(prototype: T | undefined, patch: (prototype: T) => void): boolean {
    if (prototype === undefined) {
        return false;
    }
    if (!(PATCHED in prototype)) {
        patch(prototype);
        Object.defineProperty(prototype, PATCHED, { value: true });
    }
    return true;
}

function gridRoot(element: Element | undefined): HTMLElement | undefined {
    const root = element?.closest(GRID_ROOT_SELECTOR);
    return root instanceof HTMLElement ? root : undefined;
}

function gridScale(element: Element | undefined): number {
    const root = gridRoot(element);
    return root === undefined ? 1 : elementScale(root).x;
}

// Sizing every column runs one measurement per column in the same task; the grid is measured once for
// all of them.
const autoWidthScales = new WeakMap<Element, number>();

function autoWidthScale(element: Element | undefined): number {
    const root = gridRoot(element);
    if (root === undefined) {
        return 1;
    }
    const cached = autoWidthScales.get(root);
    if (cached !== undefined) {
        return cached;
    }
    const scale = elementScale(root).x;
    autoWidthScales.set(root, scale);
    queueMicrotask(() => autoWidthScales.delete(root));
    return scale;
}

const measuringScales = new WeakMap<object, number>();

function measuredAtLayoutSize(element: HTMLElement, scale: number): void {
    element.getBoundingClientRect = () => {
        const rect = Element.prototype.getBoundingClientRect.call(element);
        return new DOMRect(rect.x, rect.y, rect.width / scale, rect.height / scale);
    };
}

// The result cannot be divided afterwards: AG Grid ceils the width and adds padding in layout pixels.
function patchAutoWidth(calculator: IWidthCalculator): void {
    const { getPreferredWidthForElements: preferredWidth, cloneItemIntoDummy: cloneIntoDummy } = calculator;
    calculator.getPreferredWidthForElements = function (elements, extraPadding) {
        const scale = autoWidthScale(elements[0]);
        if (scale === 1) {
            return preferredWidth.call(this, elements, extraPadding);
        }
        measuringScales.set(this, scale);
        try {
            return preferredWidth.call(this, elements, extraPadding);
        } finally {
            measuringScales.delete(this);
        }
    };
    calculator.cloneItemIntoDummy = function (element, dummyContainer) {
        const scale = measuringScales.get(this);
        if (scale !== undefined) {
            measuredAtLayoutSize(dummyContainer, scale);
        }
        cloneIntoDummy.call(this, element, dummyContainer);
    };
}

const dragScales = new WeakMap<IResizeParams, number>();

function inLayoutPixels(params: IResizeParams): IResizeParams {
    const scale = dragScales.get(params) ?? 1;
    if (scale === 1) {
        return params;
    }
    return {
        ...params,
        onResizing: (amount) => params.onResizing(amount / scale),
        onResizeEnd: (amount) => params.onResizeEnd(amount / scale),
    };
}

function patchResize(service: IResizeService): void {
    const { onDragStart, onDragging, onDragStop } = service;
    service.onDragStart = function (params, event) {
        dragScales.set(params, gridScale(params.eResizeBar));
        onDragStart.call(this, params, event);
    };
    service.onDragging = function (params, event) {
        onDragging.call(this, inLayoutPixels(params), event);
    };
    service.onDragStop = function (params) {
        const scaled = inLayoutPixels(params);
        dragScales.delete(params);
        onDragStop.call(this, scaled);
    };
}

/**
 * Makes AG Grid size and resize columns in layout pixels when a CSS transform scales the grid.
 *
 * @remarks
 * A grid that is not scaled is unaffected. Each patch installs once, and is skipped when this AG Grid
 * version does not have the internals it wraps.
 *
 * @param modules - AG Grid's `ColumnAutoSizeModule` and `_HorizontalResizeModule`, or modules that
 *   depend on them
 * @internal
 */
export function installScaledAgGrid(modules: readonly IAgGridModule[]): IScaledAgGridPatches {
    return {
        autoWidth: patchOnce(beanPrototype(modules, "AutoWidth", isWidthCalculator), patchAutoWidth),
        resize: patchOnce(beanPrototype(modules, "HorizontalResize", isResizeService), patchResize),
    };
}
