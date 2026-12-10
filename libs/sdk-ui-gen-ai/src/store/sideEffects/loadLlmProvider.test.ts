// (C) 2026 GoodData Corporation

import { type UnknownAction } from "@reduxjs/toolkit";
import { runSaga } from "redux-saga";
import { describe, expect, it, vi } from "vitest";

import { setLlmProviderTypeAction, setOpenAction } from "../chatWindow/chatWindowSlice.js";

import { loadLlmProvider } from "./loadLlmProvider.js";

async function run(getActiveLlmProvider: () => Promise<unknown>, isOpen = true) {
    const dispatched: UnknownAction[] = [];
    const backend = {
        workspace: () => ({ genAI: () => ({ getActiveLlmProvider }) }),
    };
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await runSaga(
        {
            context: { backend, workspace: "workspace_1" },
            dispatch: (action: UnknownAction) => dispatched.push(action),
        },
        loadLlmProvider,
        setOpenAction({ isOpen }),
    ).toPromise();

    return dispatched;
}

describe("loadLlmProvider", () => {
    it("stores the active provider's type on chat open", async () => {
        const dispatched = await run(() =>
            Promise.resolve({ id: "provider_1", title: "GoodData.AI", type: "GOODDATA_AI" }),
        );

        expect(dispatched).toEqual([setLlmProviderTypeAction({ type: "GOODDATA_AI" })]);
    });

    it("clears the type when no provider is configured or the load fails", async () => {
        expect(await run(() => Promise.resolve(undefined))).toEqual([
            setLlmProviderTypeAction({ type: undefined }),
        ]);
        expect(await run(() => Promise.reject(new Error("boom")))).toEqual([
            setLlmProviderTypeAction({ type: undefined }),
        ]);
    });

    it("does nothing when the chat closes", async () => {
        const getActiveLlmProvider = vi.fn();

        expect(await run(getActiveLlmProvider, false)).toEqual([]);
        expect(getActiveLlmProvider).not.toHaveBeenCalled();
    });
});
