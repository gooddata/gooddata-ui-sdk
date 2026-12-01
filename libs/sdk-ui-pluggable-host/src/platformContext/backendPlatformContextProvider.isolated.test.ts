// (C) 2026 GoodData Corporation

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotAuthenticated } from "@gooddata/sdk-backend-spi";

import { NOT_AUTHENTICATED_GRACE_MS } from "./notAuthenticatedGrace.js";
import { BackendPlatformContextProviderClass } from "./useLoadPlatformContext.js";

const {
    loadPlatformContext,
    waitForInjectedApiToken,
    checkInjectedTokenOrigin,
    reinitializeBackend,
    tokenInjection,
    EmbeddingOriginRejectedError,
} = vi.hoisted(() => ({
    loadPlatformContext: vi.fn(),
    waitForInjectedApiToken: vi.fn(),
    checkInjectedTokenOrigin: vi.fn(),
    reinitializeBackend: vi.fn(),
    tokenInjection: { isExpected: false },
    EmbeddingOriginRejectedError: class extends Error {
        constructor(public readonly origin: string) {
            super(`The embedding parent origin "${origin}" is not allowed.`);
        }
    },
}));

vi.mock("./loadPlatformContext.js", () => ({ loadPlatformContext }));
vi.mock("./waitForInjectedApiToken.js", () => ({
    shouldWaitForInjectedApiToken: () => tokenInjection.isExpected,
    waitForInjectedApiToken,
}));
vi.mock("./checkInjectedTokenOrigin.js", () => ({ checkInjectedTokenOrigin, EmbeddingOriginRejectedError }));
vi.mock("./backend.js", async (importOriginal) => ({
    ...(await importOriginal<typeof import("./backend.js")>()),
    reinitializeBackend,
}));

describe("BackendPlatformContextProvider", () => {
    // The provider keeps what it loaded, and a rejected origin for good, so each test gets its own.
    let provider: BackendPlatformContextProviderClass;

    beforeEach(() => {
        tokenInjection.isExpected = false;
        provider = new BackendPlatformContextProviderClass();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("stays loading during the login redirect grace period, then reports the 401", async () => {
        vi.useFakeTimers();
        vi.spyOn(console, "error").mockImplementation(() => {});
        loadPlatformContext.mockRejectedValue(new NotAuthenticated("Not authenticated"));

        const loading = provider.load();
        await vi.advanceTimersByTimeAsync(NOT_AUTHENTICATED_GRACE_MS - 1);

        expect(provider.getResult()).toEqual({ state: "loading" });

        await vi.advanceTimersByTimeAsync(1);
        await loading;

        expect(provider.getResult()).toEqual({ state: "error", error: "Not authenticated" });
    });

    it("reports other failures immediately", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        loadPlatformContext.mockRejectedValue(new Error("Boom"));

        await provider.load();

        expect(provider.getResult()).toEqual({ state: "error", error: "Boom" });
    });

    describe("origin of the injected token", () => {
        const PARENT = "https://parent.example.com";
        const injected = { token: "secret", type: "gooddata", origin: PARENT, isFromParent: true };
        const ctx = { userSettings: { enableEmbeddingOriginValidation: true } };

        beforeEach(() => {
            tokenInjection.isExpected = true;
            waitForInjectedApiToken.mockResolvedValue(injected);
            loadPlatformContext.mockResolvedValue(ctx);
        });

        afterEach(() => {
            vi.clearAllMocks();
        });

        it("adds the validated origin to the context", async () => {
            checkInjectedTokenOrigin.mockResolvedValue(PARENT);

            await provider.load();

            expect(checkInjectedTokenOrigin).toHaveBeenCalledWith(injected, ctx.userSettings);
            expect(provider.getResult()).toEqual({
                state: "ready",
                ctx: { ...ctx, embeddingParentOrigin: PARENT },
            });
        });

        it("adds no origin when a window other than the parent sent the token", async () => {
            waitForInjectedApiToken.mockResolvedValue({ ...injected, isFromParent: false });
            checkInjectedTokenOrigin.mockResolvedValue(PARENT);

            await provider.load();

            expect(provider.getResult()).toEqual({ state: "ready", ctx });
        });

        it("adds no origin when the check returns none (validation off)", async () => {
            checkInjectedTokenOrigin.mockResolvedValue(undefined);

            await provider.load();

            expect(provider.getResult()).toEqual({ state: "ready", ctx });
        });

        it("discards the token, stays in the error state and does not wait for a token again", async () => {
            vi.spyOn(console, "warn").mockImplementation(() => {});
            checkInjectedTokenOrigin.mockRejectedValue(new EmbeddingOriginRejectedError(PARENT));

            await provider.load();

            expect(reinitializeBackend).toHaveBeenCalledWith();
            expect(provider.getResult()).toEqual({
                state: "error",
                error: `The embedding parent origin "${PARENT}" is not allowed.`,
            });

            await provider.load();

            expect(waitForInjectedApiToken).toHaveBeenCalledTimes(1);
            expect(provider.getResult().state).toBe("error");
        });
    });
});
