// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registerTextSpacingReflow } from "./textSpacingReflow.js";

const observers: TestResizeObserver[] = [];

class TestResizeObserver implements ResizeObserver {
    public observe = vi.fn<(target: Element) => void>();
    public unobserve = vi.fn();
    public disconnect = vi.fn();

    public constructor(private callback: ResizeObserverCallback) {
        observers.push(this);
    }

    public resize(width: number, height: number): void {
        this.callback(
            [
                {
                    target: this.observe.mock.calls[0][0],
                    contentRect: new DOMRectReadOnly(0, 0, width, height),
                    borderBoxSize: [],
                    contentBoxSize: [],
                    devicePixelContentBoxSize: [],
                },
            ],
            this,
        );
    }
}

function mockAnimationFrames(view: Window & typeof globalThis) {
    let nextId = 0;
    const callbacks = new Map<number, FrameRequestCallback>();
    const request = vi.spyOn(view, "requestAnimationFrame").mockImplementation((callback) => {
        callbacks.set(++nextId, callback);
        return nextId;
    });
    const cancel = vi.spyOn(view, "cancelAnimationFrame").mockImplementation((id) => {
        callbacks.delete(id);
    });
    return {
        request,
        cancel,
        flush: () => {
            const pending = [...callbacks.values()];
            callbacks.clear();
            pending.forEach((callback) => callback(0));
        },
    };
}

function createChart(ownerDocument = document) {
    const container = ownerDocument.createElement("div");
    ownerDocument.body.appendChild(container);
    return {
        container,
        renderer: { cache: { stale: { width: 10 } } as Record<string, unknown>, cacheKeys: ["stale"] },
        xAxis: [{ update: vi.fn() }, { update: vi.fn() }],
        yAxis: [{ update: vi.fn() }, { update: vi.fn() }],
        redraw: vi.fn(),
    };
}

describe("text spacing remeasurement", () => {
    const cleanups: (() => void)[] = [];
    let frames: ReturnType<typeof mockAnimationFrames>;

    function register(chart: ReturnType<typeof createChart>) {
        const unregister = registerTextSpacingReflow(chart);
        cleanups.push(unregister);
        return unregister;
    }

    beforeEach(() => {
        observers.length = 0;
        vi.stubGlobal("ResizeObserver", TestResizeObserver);
        frames = mockAnimationFrames(window);
    });

    afterEach(() => {
        cleanups.splice(0).forEach((cleanup) => cleanup());
        document.body.replaceChildren();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("shares one hidden probe and ignores its initial measurement and sub-pixel jitter", () => {
        const first = createChart();
        const second = createChart();
        register(first);
        register(second);

        expect(observers).toHaveLength(1);
        const probe = document.querySelector('[aria-hidden="true"]');
        expect(probe).toBeInTheDocument();
        expect(probe).toHaveStyle({ position: "absolute", visibility: "hidden", whiteSpace: "pre" });
        observers[0].resize(100, 20);
        observers[0].resize(100.25, 20.25);
        frames.flush();

        expect(frames.request).not.toHaveBeenCalled();
        expect(first.redraw).not.toHaveBeenCalled();
        expect(second.redraw).not.toHaveBeenCalled();
    });

    it.each([
        [101, 20],
        [100, 21],
    ])("remeasures every axis when metrics change to %s by %s", (width, height) => {
        const chart = createChart();
        register(chart);
        observers[0].resize(100, 20);
        observers[0].resize(width, height);

        expect(chart.redraw).not.toHaveBeenCalled();
        const update = chart.xAxis[0].update.mockImplementation(() => {
            expect(chart.renderer).toEqual({ cache: {}, cacheKeys: [] });
        });
        frames.flush();

        expect(update).toHaveBeenCalled();
        [...chart.xAxis, ...chart.yAxis].forEach((axis) => {
            expect(axis.update).toHaveBeenCalledExactlyOnceWith({}, false);
            expect(axis.update.mock.invocationCallOrder[0]).toBeLessThan(
                chart.redraw.mock.invocationCallOrder[0],
            );
        });
        expect(chart.redraw).toHaveBeenCalledExactlyOnceWith(false);
    });

    it("takes the baseline at registration when the probe has a layout box", () => {
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
            new DOMRectReadOnly(0, 0, 100, 20),
        );
        const unchanged = createChart();
        const unregister = register(unchanged);
        observers[0].resize(100, 20);
        frames.flush();
        expect(unchanged.redraw).not.toHaveBeenCalled();
        unregister();

        // A change that lands before the first notification still reaches the chart.
        const changed = createChart();
        register(changed);
        observers[1].resize(110, 20);
        frames.flush();
        expect(changed.redraw).toHaveBeenCalledExactlyOnceWith(false);
    });

    it("clears renderer fields that Highcharts uses for its text box cache", () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const chart = Highcharts.chart(container, {
            accessibility: { enabled: false },
            xAxis: { categories: ["A", "B"] },
        });

        // These fields are internal; an upgrade that renames them would leave labels stale again.
        expect(chart.renderer).toMatchObject({ cache: expect.any(Object), cacheKeys: expect.any(Array) });
        chart.destroy();
    });

    it("coalesces changes and redraws each registered chart once per frame", () => {
        const charts = [createChart(), createChart()];
        charts.forEach(register);
        observers[0].resize(100, 20);
        observers[0].resize(110, 20);
        observers[0].resize(120, 30);
        expect(frames.request).toHaveBeenCalledTimes(1);
        frames.flush();
        charts.forEach((chart) => expect(chart.redraw).toHaveBeenCalledTimes(1));

        observers[0].resize(100, 20);
        frames.flush();
        charts.forEach((chart) => expect(chart.redraw).toHaveBeenCalledTimes(2));
    });

    it("ignores unregistered and detached charts when the queued frame runs", () => {
        const removed = createChart();
        const detached = createChart();
        const live = createChart();
        const unregister = register(removed);
        register(detached);
        register(live);
        observers[0].resize(100, 20);
        observers[0].resize(110, 20);
        unregister();
        detached.container.remove();
        frames.flush();

        expect(removed.xAxis[0].update).not.toHaveBeenCalled();
        expect(removed.yAxis[0].update).not.toHaveBeenCalled();
        expect(detached.xAxis[0].update).not.toHaveBeenCalled();
        expect(detached.yAxis[0].update).not.toHaveBeenCalled();
        expect(live.redraw).toHaveBeenCalledExactlyOnceWith(false);
    });

    it("removes the probe and cancels pending work only after the last chart leaves", () => {
        const first = createChart();
        const second = createChart();
        const unregisterFirst = register(first);
        const unregisterSecond = register(second);
        observers[0].resize(100, 20);
        observers[0].resize(110, 20);

        unregisterFirst();
        expect(observers[0].disconnect).not.toHaveBeenCalled();
        expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
        unregisterSecond();
        unregisterSecond();
        expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
        expect(frames.cancel).toHaveBeenCalledTimes(1);
        expect(document.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
        frames.flush();
        expect(first.redraw).not.toHaveBeenCalled();
        expect(second.redraw).not.toHaveBeenCalled();

        register(first);
        expect(observers).toHaveLength(2);
        observers[1].resize(200, 40);
        frames.flush();
        expect(first.redraw).not.toHaveBeenCalled();
    });

    it("observes and schedules each document independently", () => {
        const iframe = document.createElement("iframe");
        iframe.srcdoc = "<html><body></body></html>";
        document.body.appendChild(iframe);
        const otherDocument = iframe.contentDocument;
        const otherWindow = otherDocument?.defaultView;
        if (!otherDocument || !otherWindow) {
            throw new Error("Expected an iframe document with a window");
        }
        vi.spyOn(otherWindow, "ResizeObserver").mockImplementation(TestResizeObserver);
        const otherFrames = mockAnimationFrames(otherWindow);
        const first = createChart();
        const second = createChart(otherDocument);
        const unregisterFirst = register(first);
        register(second);
        expect(observers).toHaveLength(2);

        observers[0].resize(100, 20);
        observers[1].resize(100, 20);
        observers[1].resize(100, 30);
        frames.flush();
        expect(first.redraw).not.toHaveBeenCalled();
        expect(second.redraw).not.toHaveBeenCalled();
        otherFrames.flush();
        expect(second.redraw).toHaveBeenCalledExactlyOnceWith(false);
        unregisterFirst();
        expect(observers[1].disconnect).not.toHaveBeenCalled();
        expect(otherDocument.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    });

    it("does nothing without ResizeObserver", () => {
        vi.stubGlobal("ResizeObserver", undefined);
        register(createChart());
        expect(observers).toHaveLength(0);
        expect(document.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
    });

    it("does nothing without a browser document", () => {
        const chart = createChart();
        vi.stubGlobal("document", undefined);
        register(chart);
        expect(observers).toHaveLength(0);
        vi.unstubAllGlobals();
    });
});
