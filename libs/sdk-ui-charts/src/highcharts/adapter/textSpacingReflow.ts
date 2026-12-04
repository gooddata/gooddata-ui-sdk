// (C) 2026 GoodData Corporation

import type { Axis, HChart } from "../lib/index.js";

type TextSpacingChart = Pick<HChart, "container" | "redraw"> & {
    renderer: object;
    xAxis: Pick<Axis, "update">[];
    yAxis: Pick<Axis, "update">[];
};

type DocumentObserver = {
    charts: Set<TextSpacingChart>;
    dispose: () => void;
};

const documentObservers = new WeakMap<Document, DocumentObserver>();

function createDocumentObserver(document: Document, view: Window & typeof globalThis): DocumentObserver {
    const charts = new Set<TextSpacingChart>();
    const probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.textContent = "MMMMMMMMMMWWWWWWWWWW mmmmmmmmmm wwwwwwwwww";
    // Shrink to fit inherited text metrics without affecting the chart's layout.
    Object.assign(probe.style, {
        position: "absolute",
        top: "-9999px",
        left: "-9999px",
        whiteSpace: "pre",
        pointerEvents: "none",
        visibility: "hidden",
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(probe);

    // The first notification can arrive after a change that the charts measured before, so take the
    // baseline now. A zero box means no layout yet; the first notification then sets the baseline.
    const initialSize = probe.getBoundingClientRect();
    let lastSize: Pick<DOMRectReadOnly, "width" | "height"> | undefined =
        initialSize.width || initialSize.height ? initialSize : undefined;
    let frame: number | undefined;
    const observer = new view.ResizeObserver((entries) => {
        const size = entries[0]?.contentRect;
        if (!size) {
            return;
        }
        if (!lastSize) {
            lastSize = size;
            return;
        }
        // Height catches line-height overrides; ignore sub-pixel measurement jitter.
        if (Math.abs(size.width - lastSize.width) < 0.5 && Math.abs(size.height - lastSize.height) < 0.5) {
            return;
        }
        lastSize = size;
        if (frame !== undefined) {
            return;
        }
        frame = view.requestAnimationFrame(() => {
            frame = undefined;
            charts.forEach((chart) => {
                if (!chart.container?.isConnected) {
                    return;
                }
                // Highcharts caches text boxes per renderer without spacing in the key, and rebuilt
                // labels read that cache, so drop it first (internal fields, not in its typings).
                Object.assign(chart.renderer, { cache: {}, cacheKeys: [] });
                // Reflow skips unchanged containers, so rebuild the axes before a single redraw.
                // Y-axis labels and titles size the plot margins, so they need it too.
                [...chart.xAxis, ...chart.yAxis].forEach((axis) => axis.update({}, false));
                chart.redraw(false);
            });
        });
    });
    observer.observe(probe);

    return {
        charts,
        dispose: () => {
            if (frame !== undefined) {
                view.cancelAnimationFrame(frame);
            }
            observer.disconnect();
            probe.remove();
        },
    };
}

/**
 * Registers an adapter-owned chart for axis label remeasurement after text metrics change.
 *
 * @returns Cleanup to call before replacing or destroying the chart.
 * @internal
 */
export function registerTextSpacingReflow(chart: TextSpacingChart): () => void {
    if (typeof document === "undefined") {
        return () => {};
    }
    const ownerDocument = chart.container.ownerDocument;
    const view = ownerDocument.defaultView;
    if (!ownerDocument.body || !view?.ResizeObserver || !view.requestAnimationFrame) {
        return () => {};
    }

    let registration = documentObservers.get(ownerDocument);
    if (!registration) {
        registration = createDocumentObserver(ownerDocument, view);
        documentObservers.set(ownerDocument, registration);
    }
    const { charts, dispose } = registration;
    charts.add(chart);

    return () => {
        if (charts.delete(chart) && charts.size === 0) {
            dispose();
            documentObservers.delete(ownerDocument);
        }
    };
}
