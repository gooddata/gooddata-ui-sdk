// (C) 2026 GoodData Corporation

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { reloadForStaleChunks } from "./chunkReloadGuard.js";
import {
    RELOAD_FLAG_KEY,
    RELOAD_LOOP_WINDOW_MS,
    previousDocumentReloaded,
    startTestClock,
    stubLocationReplace,
} from "./chunkReloadGuard.test.helpers.js";

// This document was loaded by the stale-chunk reload of a previous one, so its module state starts empty.
let replaceSpy: ReturnType<typeof vi.fn>;
let restoreLocation: () => void;

beforeEach(() => {
    startTestClock();
    replaceSpy = vi.fn();
    restoreLocation = stubLocationReplace(replaceSpy);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    sessionStorage.removeItem(RELOAD_FLAG_KEY);
    restoreLocation();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

it("reloads again once the loop-guard window has elapsed", () => {
    const now = vi.getMockedSystemTime()!.getTime();
    previousDocumentReloaded("buildA");

    vi.setSystemTime(now + RELOAD_LOOP_WINDOW_MS + 1);
    reloadForStaleChunks("second");

    expect(replaceSpy).toHaveBeenCalledTimes(1);
});
