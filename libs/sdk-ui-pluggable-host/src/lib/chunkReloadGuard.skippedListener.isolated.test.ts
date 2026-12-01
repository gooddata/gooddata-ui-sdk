// (C) 2026 GoodData Corporation

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { reloadForStaleChunks, setStaleChunkReloadListener } from "./chunkReloadGuard.js";
import {
    RELOAD_FLAG_KEY,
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

it("does not invoke the listener when the loop guard skips the reload", () => {
    const listener = vi.fn();
    setStaleChunkReloadListener(listener);
    previousDocumentReloaded("buildA");

    reloadForStaleChunks("second");

    expect(listener).not.toHaveBeenCalled();
});
