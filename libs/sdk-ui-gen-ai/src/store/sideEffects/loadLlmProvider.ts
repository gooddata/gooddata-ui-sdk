// (C) 2026 GoodData Corporation

import type { PayloadAction } from "@reduxjs/toolkit";
import { call, getContext, put } from "redux-saga/effects";

import { type IAnalyticalBackend, type IGenAIActiveLlmProvider } from "@gooddata/sdk-backend-spi";

import { setLlmProviderTypeAction } from "../chatWindow/chatWindowSlice.js";

/**
 * Load the type of the workspace's active LLM provider. Runs on every chat open, so a provider
 * changed by an admin applies without a page reload.
 * @internal
 */
export function* loadLlmProvider({ payload }: PayloadAction<{ isOpen: boolean } | undefined>) {
    if (payload && !payload.isOpen) {
        return;
    }

    try {
        const backend: IAnalyticalBackend = yield getContext("backend");
        const workspace: string = yield getContext("workspace");

        const genAI = backend.workspace(workspace).genAI();
        const provider: IGenAIActiveLlmProvider | undefined = yield call([genAI, genAI.getActiveLlmProvider]);

        yield put(setLlmProviderTypeAction({ type: provider?.type }));
    } catch (e) {
        console.error("Failed to load active LLM provider", e);
        yield put(setLlmProviderTypeAction({ type: undefined }));
    }
}
