// (C) 2026 GoodData Corporation

/**
 * Unrotated size of a parent (grouped) axis label and the part of the axis its group occupies.
 */
export interface IGroupedLabelBox {
    width: number;
    height: number;
    /**
     * Length of the axis covered by the group, in pixels.
     */
    span: number;
    /**
     * Position of the group center on the axis, in pixels.
     */
    center: number;
}

export interface IGroupedLabelsLayoutOptions {
    /**
     * Rotation in degrees to use when the labels do not fit horizontally.
     */
    autoRotation: number;
    chartHeight: number;
}

export interface IGroupedLabelsLayout {
    /**
     * Rotation in degrees for all labels of the level; 0 when they fit horizontally.
     */
    rotation: number;
    /**
     * Height the level needs, in pixels.
     */
    size: number;
    /**
     * Width to ellipsize the labels to; undefined for no limit.
     */
    maxWidth: number | undefined;
    /**
     * Labels to hide because they would overlap a neighbour even when rotated.
     */
    hidden: boolean[];
}

/**
 * Lays out one level of parent labels on a horizontal grouped axis.
 *
 * Labels stay horizontal while each fits its group. Otherwise the whole level rotates, long labels get
 * ellipsized the way Highcharts does for leaf labels, and labels still colliding are hidden.
 */
export function layoutGroupedLabels(
    labels: IGroupedLabelBox[],
    { autoRotation, chartHeight }: IGroupedLabelsLayoutOptions,
): IGroupedLabelsLayout {
    const height = Math.max(0, ...labels.map((label) => label.height));
    const horizontal: IGroupedLabelsLayout = {
        rotation: 0,
        size: height,
        maxWidth: undefined,
        hidden: labels.map(() => false),
    };

    const radians = (autoRotation * Math.PI) / 180;
    const sin = Math.abs(Math.sin(radians));
    const cos = Math.abs(Math.cos(radians));
    const fits = labels.every((label) => label.width <= label.span);
    if (fits || sin === 0) {
        return horizontal;
    }

    const longest = Math.max(...labels.map((label) => label.width));
    const maxWidth = longest > chartHeight * 0.5 ? chartHeight * 0.33 : undefined;
    const length = Math.min(longest, maxWidth ?? longest);

    // rotated labels are parallel; their distance along the axis must cover one line height
    const minDistance = height / sin;
    let lastVisibleCenter = -Infinity;
    const hidden = labels.map(() => true);
    labels
        .map((label, index) => ({ center: label.center, index }))
        .sort((a, b) => a.center - b.center)
        .forEach(({ center, index }) => {
            if (center - lastVisibleCenter >= minDistance) {
                hidden[index] = false;
                lastVisibleCenter = center;
            }
        });

    return {
        rotation: autoRotation,
        size: length * sin + height * cos,
        maxWidth,
        hidden,
    };
}
