// (C) 2026 GoodData Corporation

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import {
    type IUiGranteeAsyncOption,
    type IUiGranteeAsyncPage,
    type UiGranteeAsyncPageLoader,
} from "./types.js";
import { useGranteePages } from "./useGranteePages.js";

const user = (id: string): IUiGranteeAsyncOption => ({ id, ref: idRef(id), kind: "user", name: id });

const page = (ids: string[], hasNextPage: boolean): IUiGranteeAsyncPage => ({
    options: ids.map(user),
    hasNextPage,
});

const ids = (options: IUiGranteeAsyncOption[]) => options.map((o) => o.id);

describe("useGranteePages", () => {
    it("appends the next page once, however often it is asked for while loading", async () => {
        const loadPage = vi.fn<UiGranteeAsyncPageLoader>(async (_kind, _search, pageNo) =>
            pageNo === 0 ? page(["u1", "u2"], true) : page(["u3"], false),
        );
        const { result } = renderHook(() => useGranteePages(loadPage, "", true, "user"));
        await waitFor(() => expect(ids(result.current.tabs.user.options)).toEqual(["u1", "u2"]));

        // The virtual list asks on every scroll event until the loading state reaches it.
        act(() => {
            result.current.loadNextPage("user");
            result.current.loadNextPage("user");
        });
        await waitFor(() => expect(ids(result.current.tabs.user.options)).toEqual(["u1", "u2", "u3"]));
        expect(loadPage).toHaveBeenCalledTimes(2);
        expect(result.current.tabs.user.hasNextPage).toBe(false);
    });

    it("drops the result of an older search that arrives late", async () => {
        const pending = new Map<string, (value: IUiGranteeAsyncPage) => void>();
        const loadPage: UiGranteeAsyncPageLoader = (_kind, search) =>
            new Promise((resolve) => pending.set(search, resolve));
        const { result, rerender } = renderHook(
            ({ search }) => useGranteePages(loadPage, search, true, "user"),
            { initialProps: { search: "a" } },
        );
        rerender({ search: "ab" });

        await act(async () => pending.get("ab")!(page(["new"], false)));
        await act(async () => pending.get("a")!(page(["old"], false)));

        expect(ids(result.current.tabs.user.options)).toEqual(["new"]);
        expect(result.current.tabs.user.status).toBe("ready");
    });
});
