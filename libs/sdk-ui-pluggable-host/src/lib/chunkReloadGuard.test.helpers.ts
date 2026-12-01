// (C) 2026 GoodData Corporation

import { vi } from "vitest";

export const RELOAD_FLAG_KEY = "gd-chunk-reload-guard";
export const RELOAD_LOOP_WINDOW_MS = 30_000;
export const RELOAD_COALESCE_WINDOW_MS = 1_000;

/**
 * Start of each test's own minute on a fake clock.
 *
 * The guard coalesces recovery attempts by wall-clock time and, with isolation off, the module
 * instance is shared by the whole file. Giving each test a clock well past the previous one is
 * what stops one test's attempt from coalescing away the next test's.
 */
let testClock = Date.UTC(2026, 0, 1);

export function startTestClock(): number {
    testClock += 60_000;
    vi.useFakeTimers();
    vi.setSystemTime(testClock);
    return testClock;
}

/**
 * Installs the `location.replace` spy and hands back the undo.
 *
 * `Object.defineProperty` is not something `vi.restoreAllMocks()` knows about, and with isolation
 * off both the real `location` object and `window.COMMITHASH` are shared with every other test file
 * in the worker — so each suite puts them back exactly as it found them.
 */
export function stubLocationReplace(replaceSpy: ReturnType<typeof vi.fn>): () => void {
    const { location } = window;
    const originalReplace = Object.getOwnPropertyDescriptor(location, "replace");
    const originalCommitHash = Object.getOwnPropertyDescriptor(window, "COMMITHASH");

    // happy-dom blocks direct calls to location.replace(); replace it with a spy.
    Object.defineProperty(location, "replace", { configurable: true, value: replaceSpy });
    window.COMMITHASH = "buildA";

    return () => {
        if (originalReplace) {
            Object.defineProperty(location, "replace", originalReplace);
        } else {
            delete (location as unknown as Record<string, unknown>)["replace"];
        }
        if (originalCommitHash) {
            Object.defineProperty(window, "COMMITHASH", originalCommitHash);
        } else {
            delete (window as unknown as Record<string, unknown>)["COMMITHASH"];
        }
    };
}

export function staleChunkEvent(): Event {
    const event = new Event("vite:preloadError", { cancelable: true });
    (event as unknown as { payload: Error }).payload = new Error("chunk 404");
    return event;
}

/**
 * What a document that reloaded for stale chunks leaves behind: the loop-guard flag in sessionStorage,
 * which outlives the reload while the module state does not.
 */
export function previousDocumentReloaded(commitHash: string): void {
    sessionStorage.setItem(RELOAD_FLAG_KEY, JSON.stringify({ hash: commitHash, at: Date.now() }));
}
