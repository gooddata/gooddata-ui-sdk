// (C) 2026 GoodData Corporation

/**
 * How much the element is drawn larger or smaller than its layout size, per axis.
 *
 * @internal
 */
export interface IElementScale {
    /**
     * Drawn width over layout width.
     */
    x: number;
    /**
     * Drawn height over layout height.
     */
    y: number;
}

// offsetWidth and offsetHeight are rounded to whole pixels, while the drawn box is not.
const LAYOUT_ROUNDING_PX = 1;

function axisScale(drawn: number, layout: number | undefined): number {
    // A zero size has no ratio. 1 keeps callers on their unscaled result instead of NaN, Infinity or 0.
    if (layout === undefined || layout === 0 || drawn === 0) {
        return 1;
    }
    return Math.abs(drawn - layout) < LAYOUT_ROUNDING_PX ? 1 : drawn / layout;
}

/**
 * How much a CSS transform on the element or one of its ancestors scales it on screen: its drawn
 * size over its layout size.
 *
 * @remarks
 * Exactly 1 for an element drawn at its layout size, so dividing or multiplying by it changes nothing
 * there.
 *
 * @param element - the element to measure
 * @param rect - its bounding rectangle, when the caller has read it already
 * @internal
 */
export function elementScale(
    element: HTMLElement,
    rect: Pick<DOMRect, "width" | "height"> = element.getBoundingClientRect(),
): IElementScale {
    // SVG elements reach here typed as HTMLElement (selector lookups are cast) and have no offsetWidth.
    const layoutWidth: number | undefined = element.offsetWidth;
    const layoutHeight: number | undefined = element.offsetHeight;
    return {
        x: axisScale(rect.width, layoutWidth),
        y: axisScale(rect.height, layoutHeight),
    };
}
