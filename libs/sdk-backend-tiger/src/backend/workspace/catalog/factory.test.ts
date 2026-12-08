// (C) 2026 GoodData Corporation

import { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { describe, expect, it, vi } from "vitest";

import { type ITigerClientBase, type JsonApiMetricOutList } from "@gooddata/api-client-tiger";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { DefaultCatalogPageSize, TigerWorkspaceCatalogFactory } from "./factory.js";

const metric = (id: string) => ({
    id,
    type: "metric",
    attributes: { title: id, content: { maql: "SELECT 1" } },
    meta: { permissions: ["VIEW"] },
});

// one metric per page; only a request that asks for the page count gets it
function metricsBackend(ids: string[]) {
    return vi.fn(async (config: AxiosRequestConfig) => {
        const metaInclude = new URL(config.url!, "http://localhost").searchParams.get("metaInclude") ?? "";
        const body = {
            data: [metric(ids[config.params.page])],
            ...(metaInclude.includes("page") ? { meta: { page: { totalPages: ids.length } } } : {}),
        } as JsonApiMetricOutList;
        return { data: body };
    });
}

function authCallFor(request: ReturnType<typeof vi.fn>) {
    const client = { axios: { request } as unknown as AxiosInstance } as ITigerClientBase;
    return ((call: (client: ITigerClientBase) => Promise<unknown>) =>
        call(client)) as TigerAuthenticatedCallGuard;
}

function catalogFactory(request: ReturnType<typeof metricsBackend>) {
    return new TigerWorkspaceCatalogFactory(authCallFor(request), "ws", {
        types: ["measure"],
        includeTags: [],
        excludeTags: [],
        loadPermissions: true,
        pageSize: 1,
    });
}

describe("TigerWorkspaceCatalogFactory", () => {
    it("loads the permissions of metrics on every page", async () => {
        const request = metricsBackend(["m1", "m2", "m3"]);

        const catalog = await catalogFactory(request).load();

        const metaIncludes = request.mock.calls.map(([config]) =>
            new URL(config.url!, "http://localhost").searchParams.get("metaInclude")?.split(","),
        );
        expect(metaIncludes).toEqual([["permissions", "page"], ["permissions"], ["permissions"]]);
        expect(catalog.measures().map(({ measure }) => [measure.id, measure.permissions])).toEqual([
            ["m1", ["VIEW"]],
            ["m2", ["VIEW"]],
            ["m3", ["VIEW"]],
        ]);
    });

    describe("page size", () => {
        const entity = (type: string) => (id: string) =>
            type === "metric" ? metric(id) : { id, type, attributes: { title: id } };

        // serves `counts[entity]` entities of each endpoint in pages of the requested size
        function entitiesBackend(counts: Record<string, number>) {
            return vi.fn(async (config: AxiosRequestConfig) => {
                const url = new URL(config.url!, "http://localhost");
                const endpoint = url.pathname.split("/").pop()!;
                const { page, size } = config.params as { page: number; size: number };
                const count = counts[endpoint] ?? 0;
                const type = endpoint.replace(/s$/, "");
                const ids = Array.from({ length: count }, (_v, i) => `${type}${i}`);
                const metaInclude = url.searchParams.get("metaInclude") ?? "";
                return {
                    data: {
                        data: ids.slice(page * size, (page + 1) * size).map(entity(type)),
                        included: [],
                        ...(metaInclude.includes("page")
                            ? { meta: { page: { totalPages: Math.ceil(count / size) } } }
                            : {}),
                    },
                };
            });
        }

        function factory(request: ReturnType<typeof entitiesBackend>) {
            return new TigerWorkspaceCatalogFactory(authCallFor(request), "ws", {
                types: ["measure", "fact", "computedAttribute", "attribute"],
                includeTags: [],
                excludeTags: [],
            });
        }

        function requestedSizes(request: ReturnType<typeof entitiesBackend>) {
            const sizes: Record<string, number[]> = {};
            request.mock.calls.forEach(([config]) => {
                const endpoint = new URL(config.url!, "http://localhost").pathname.split("/").pop()!;
                sizes[endpoint] = [...(sizes[endpoint] ?? []), config.params.size];
            });
            return sizes;
        }

        it("requests every entity of the catalog with the default page size", async () => {
            const request = entitiesBackend({});

            await factory(request).load();

            expect(DefaultCatalogPageSize).toBe(1000);
            expect(requestedSizes(request)).toEqual({
                metrics: [1000],
                facts: [1000],
                computedAttributes: [1000],
                attributes: [1000],
            });
        });

        it("requests every entity of the catalog with the page size of the caller", async () => {
            const request = entitiesBackend({ metrics: 30, facts: 30 });

            await factory(request).withPageSize(20).load();

            expect(requestedSizes(request)).toEqual({
                metrics: [20, 20],
                facts: [20, 20],
                computedAttributes: [20],
                attributes: [20],
            });
        });

        it.each([1, 999, 1000, 1001, 2000, 2500])("loads all %i metrics and facts", async (count) => {
            const request = entitiesBackend({ metrics: count, facts: count });

            const catalog = await factory(request).load();

            const ids = (items: { id: string }[]) => new Set(items.map(({ id }) => id));
            const expected = (type: string) =>
                new Set(Array.from({ length: count }, (_v, i) => `${type}${i}`));
            expect(catalog.measures()).toHaveLength(count);
            expect(ids(catalog.measures().map(({ measure }) => measure))).toEqual(expected("metric"));
            expect(catalog.facts()).toHaveLength(count);
            expect(ids(catalog.facts().map(({ fact }) => fact))).toEqual(expected("fact"));
        });
    });
});
