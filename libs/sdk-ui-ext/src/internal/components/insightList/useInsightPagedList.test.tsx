// (C) 2026 GoodData Corporation

import { useEffect } from "react";

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type IAnalyticalBackend, type IFilterBaseOptions } from "@gooddata/sdk-backend-spi";
import { type IInsight, uriRef } from "@gooddata/sdk-model";

import { type ITabsIds, useInsightPagedList } from "./useInsightPagedList.js";

const tabsIds: ITabsIds = { my: "my", all: "all" };

const AUTHOR = "author-login";
const TOTAL_INSIGHTS = 160;
const PAGE_SIZE = 50;

function insight(index: number): IInsight {
    return {
        insight: {
            identifier: `insight-${index}`,
            uri: `/insight/${index}`,
            ref: uriRef(`/insight/${index}`),
            title: `Insight ${index}`,
            visualizationUrl: "local:table",
            buckets: [],
            filters: [],
            sorts: [],
            properties: {},
        },
    } as IInsight;
}

const allInsights = Array.from({ length: TOTAL_INSIGHTS }, (_, index) => insight(index));

interface IInsightsQueryStub {
    withSize: () => IInsightsQueryStub;
    withPage: (page: number) => IInsightsQueryStub;
    withSorting: () => IInsightsQueryStub;
    withInclude: () => IInsightsQueryStub;
    withFilter: (filter: IFilterBaseOptions) => IInsightsQueryStub;
    withMetaInclude: (metaInclude: string[]) => IInsightsQueryStub;
    query: () => Promise<{ items: IInsight[]; totalCount: number }>;
}

interface IQueryCall {
    page: number;
    createdBy: string[] | undefined;
    metaInclude?: string[];
}

/**
 * A workspace the current user authored nothing in: a query filtered by createdBy comes back empty,
 * every other query pages through all the insights.
 */
function createBackend() {
    const calls: IQueryCall[] = [];
    let holdNext: ((value: { items: IInsight[]; totalCount: number }) => void) | undefined;
    let held = false;

    const getInsightsQuery = (): IInsightsQueryStub => {
        let page = 0;
        let filter: IFilterBaseOptions | undefined;
        let metaInclude: string[] | undefined;

        const query: IInsightsQueryStub = {
            withSize: () => query,
            withPage: (nextPage: number) => {
                page = nextPage;
                return query;
            },
            withSorting: () => query,
            withInclude: () => query,
            withFilter: (nextFilter: IFilterBaseOptions) => {
                filter = nextFilter;
                return query;
            },
            withMetaInclude: (nextMetaInclude: string[]) => {
                metaInclude = nextMetaInclude;
                return query;
            },
            query: () => {
                calls.push({ page, createdBy: filter?.createdBy, ...(metaInclude ? { metaInclude } : {}) });
                if (filter?.createdBy?.length) {
                    return Promise.resolve({ items: [], totalCount: 0 });
                }
                const result = {
                    items: allInsights.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
                    totalCount: TOTAL_INSIGHTS,
                };
                if (held) {
                    held = false;
                    return new Promise((resolve) => {
                        holdNext = resolve;
                    }).then(() => result);
                }
                return Promise.resolve(result);
            },
        };

        return query;
    };

    const backend = {
        workspace: () => ({ insights: () => ({ getInsightsQuery }) }),
    } as unknown as IAnalyticalBackend;

    return {
        backend,
        calls,
        holdNextQuery: () => {
            held = true;
        },
        releaseHeldQuery: () => holdNext?.({ items: [], totalCount: 0 }),
    };
}

describe("useInsightPagedList", () => {
    describe("with an author filter owned by the caller", () => {
        function renderPagedList(createdByFilter: string[] | undefined) {
            const { backend, calls } = createBackend();

            const { result, rerender } = renderHook(
                (props: { createdByFilter: string[] | undefined }) =>
                    useInsightPagedList({
                        backend,
                        workspaceId: "workspace",
                        author: AUTHOR,
                        tabsIds,
                        createdByFilter: props.createdByFilter,
                        includeAuthorInfo: true,
                    }),
                { initialProps: { createdByFilter } },
            );

            return { result, rerender, calls };
        }

        it("reports an empty result instead of widening the query behind the filter", async () => {
            const { result, calls } = renderPagedList([AUTHOR]);

            act(() => {
                result.current.loadInitialItems();
            });

            await waitFor(() => expect(result.current.initialLoadCompleted).toBe(true));
            await waitFor(() => expect(result.current.isLoading).toBe(false));

            expect(result.current.items).toEqual([]);
            expect(result.current.totalItemsCount).toBe(0);
            expect(result.current.hasNextPage).toBe(false);
            expect(calls).toEqual([{ page: 0, createdBy: [AUTHOR] }]);
        });

        it("pages on once the caller drops the filter", async () => {
            const { result, rerender, calls } = renderPagedList([AUTHOR]);

            act(() => {
                result.current.loadInitialItems();
            });
            await waitFor(() => expect(result.current.initialLoadCompleted).toBe(true));

            rerender({ createdByFilter: undefined });
            act(() => {
                result.current.resetItems();
            });
            await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));

            act(() => {
                result.current.loadNextPage();
            });
            await waitFor(() => expect(result.current.items).toHaveLength(2 * PAGE_SIZE));

            expect(result.current.totalItemsCount).toBe(TOTAL_INSIGHTS);
            expect(result.current.hasNextPage).toBe(true);
            expect(calls).toEqual([
                { page: 0, createdBy: [AUTHOR] },
                { page: 0, createdBy: undefined },
                { page: 1, createdBy: undefined },
            ]);
        });
    });

    it("leaves a caller-supplied author filter alone even without includeAuthorInfo", async () => {
        const { backend, calls } = createBackend();

        const { result } = renderHook(() =>
            useInsightPagedList({
                backend,
                workspaceId: "workspace",
                author: AUTHOR,
                tabsIds,
                createdByFilter: [AUTHOR],
            }),
        );

        act(() => {
            result.current.loadInitialItems();
        });

        await waitFor(() => expect(result.current.initialLoadCompleted).toBe(true));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.items).toEqual([]);
        expect(result.current.totalItemsCount).toBe(0);
        expect(calls).toEqual([{ page: 0, createdBy: [AUTHOR] }]);
    });

    it("switches a tabbed list to all authors when the user has none of their own", async () => {
        const { backend, calls } = createBackend();

        const { result } = renderHook(() =>
            useInsightPagedList({
                backend,
                workspaceId: "workspace",
                author: AUTHOR,
                tabsIds,
            }),
        );

        act(() => {
            result.current.loadInitialItems();
        });

        await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));

        expect(result.current.selectedTabId).toBe(tabsIds.all);
        expect(result.current.totalItemsCount).toBe(TOTAL_INSIGHTS);
        expect(calls).toEqual([
            { page: 0, createdBy: [AUTHOR] },
            { page: 0, createdBy: undefined },
        ]);
    });

    it("keeps the rows on screen while a refresh reloads the first page", async () => {
        const { backend, calls, holdNextQuery, releaseHeldQuery } = createBackend();

        const { result } = renderHook(() =>
            useInsightPagedList({
                backend,
                workspaceId: "workspace",
                author: AUTHOR,
                tabsIds,
                includeAuthorInfo: true,
            }),
        );

        act(() => {
            result.current.loadInitialItems();
        });

        await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));

        holdNextQuery();
        act(() => {
            result.current.refreshItems();
        });

        expect(result.current.isLoading).toBe(true);
        expect(result.current.items).toHaveLength(PAGE_SIZE);

        act(() => {
            releaseHeldQuery();
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.items).toHaveLength(PAGE_SIZE);
        expect(calls.map((call) => call.page)).toEqual([0, 0]);
    });

    it("keeps the permissions include when it widens to all authors", async () => {
        const { backend, calls } = createBackend();

        const { result } = renderHook(() =>
            useInsightPagedList({
                backend,
                workspaceId: "workspace",
                author: AUTHOR,
                tabsIds,
                includePermissions: true,
            }),
        );

        act(() => {
            result.current.loadInitialItems();
        });

        await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));

        expect(result.current.selectedTabId).toBe(tabsIds.all);
        expect(calls).toEqual([
            { page: 0, createdBy: [AUTHOR], metaInclude: ["permissions"] },
            { page: 0, createdBy: undefined, metaInclude: ["permissions"] },
        ]);
    });

    it("keeps the all tab after the search is cleared", async () => {
        const { backend, calls } = createBackend();

        // the dashboard insight list re-runs loadInitialItems whenever its identity changes
        const { result } = renderHook(() => {
            const list = useInsightPagedList({ backend, workspaceId: "workspace", author: AUTHOR, tabsIds });
            const { loadInitialItems } = list;
            useEffect(() => loadInitialItems(), [loadInitialItems]);
            return list;
        });

        await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));
        expect(result.current.selectedTabId).toBe(tabsIds.all);

        act(() => result.current.onSearch("a"));
        await waitFor(() => expect(calls.length).toBeGreaterThan(2), { timeout: 2000 });
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.items).toHaveLength(PAGE_SIZE);

        const callsBeforeClear = calls.length;
        act(() => result.current.onSearch(""));
        await waitFor(() => expect(calls.length).toBeGreaterThan(callsBeforeClear), { timeout: 2000 });
        await new Promise((resolve) => setTimeout(resolve, 100));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.selectedTabId).toBe(tabsIds.all);
        expect(calls[calls.length - 1].createdBy).toBeUndefined();
        expect(result.current.items).toHaveLength(PAGE_SIZE);
        expect(result.current.totalItemsCount).toBe(TOTAL_INSIGHTS);
    });

    it("keeps the selected tab when the initial load runs again", async () => {
        const { backend, calls } = createBackend();

        const { result, rerender } = renderHook(
            ({ tags }: { tags: string[] }) => {
                const list = useInsightPagedList({
                    backend,
                    workspaceId: "workspace",
                    author: AUTHOR,
                    tabsIds,
                    tags,
                });
                const { loadInitialItems } = list;
                useEffect(() => loadInitialItems(), [loadInitialItems]);
                return list;
            },
            { initialProps: { tags: ["a"] } },
        );

        await waitFor(() => expect(result.current.items).toHaveLength(PAGE_SIZE));
        expect(result.current.selectedTabId).toBe(tabsIds.all);

        const callsBeforeRerender = calls.length;
        rerender({ tags: ["b"] });
        await waitFor(() => expect(calls.length).toBeGreaterThan(callsBeforeRerender));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.selectedTabId).toBe(tabsIds.all);
        expect(calls[calls.length - 1].createdBy).toBeUndefined();
        expect(result.current.items).toHaveLength(PAGE_SIZE);
        expect(result.current.totalItemsCount).toBe(TOTAL_INSIGHTS);
    });
});
