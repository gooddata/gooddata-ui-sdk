// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "../../localization/IntlWrapper.js";

import { useEditModeLayoutNoteMessages as useHook } from "./useEditModeLayoutNoteMessages.js";

const mockUseDashboardSelector = vi.fn<(selector: (state: unknown) => unknown) => unknown>();

vi.mock("../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: (state: unknown) => unknown) => mockUseDashboardSelector(selector),
}));

type HappyDomWindow = Window & {
    happyDOM?: { setViewport(viewport: { width: number; height: number }): void };
};

const setViewportWidth = (width: number) => {
    (window as HappyDomWindow).happyDOM?.setViewport({ width, height: 900 });
};

const setRenderMode = (renderMode: "edit" | "view") => {
    mockUseDashboardSelector.mockImplementation((selector) => selector({ renderMode: { renderMode } }));
};

const wrapper = ({ children }: { children: ReactNode }) => <IntlWrapper>{children}</IntlWrapper>;

describe("useEditModeLayoutNoteMessages", () => {
    const initialWidth = window.innerWidth;

    beforeEach(() => {
        setRenderMode("edit");
    });

    afterEach(() => {
        setViewportWidth(initialWidth);
    });

    it("keeps the note dismissed for the rest of the session", () => {
        setViewportWidth(1000);
        const { result } = renderHook(() => useHook(), { wrapper });

        act(() => result.current.removeMessage(result.current.messages[0].id));

        expect(result.current.messages).toEqual([]);
        const { result: remounted } = renderHook(() => useHook(), { wrapper });
        expect(remounted.current.messages).toEqual([]);
    });
});
