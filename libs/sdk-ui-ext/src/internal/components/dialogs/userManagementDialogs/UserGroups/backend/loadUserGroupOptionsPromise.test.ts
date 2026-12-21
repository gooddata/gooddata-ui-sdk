// (C) 2026 GoodData Corporation

import { type IntlShape } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import { loadUserGroupOptionsPromise } from "./loadUserGroupOptionsPromise.js";

const PAGE_SIZE = 2;
const TOTAL = 5;

const createBackend = () => {
    const query = vi.fn(async (page: number) => {
        const offset = page * PAGE_SIZE;
        const ids = Array.from({ length: TOTAL }, (_, i) => `g${i}`).slice(offset, offset + PAGE_SIZE);
        return {
            items: ids.map((id) => ({ id, name: id })),
            offset,
            totalCount: TOTAL,
        };
    });
    const backend = {
        organization: () => ({
            users: () => ({
                getUserGroupsQuery: () => {
                    let page = 0;
                    const builder = {
                        withFilter: () => builder,
                        withPage: (p: number) => {
                            page = p;
                            return builder;
                        },
                        query: () => query(page),
                    };
                    return builder;
                },
            }),
        }),
    } as unknown as IAnalyticalBackend;
    return { backend, query };
};

const intl = { formatMessage: () => "error" } as unknown as IntlShape;

describe("loadUserGroupOptionsPromise", () => {
    it("loads the next pages while all loaded groups are used", async () => {
        const { backend, query } = createBackend();
        const used = new Set(["g0", "g1", "g2", "g3"]);
        const load = loadUserGroupOptionsPromise(backend, "org", intl, (id) => used.has(id));

        const result = await load("", undefined, { page: 0 });

        expect(query).toHaveBeenCalledTimes(3);
        expect(result.options.map((o) => o.label)).toEqual(["g0", "g1", "g2", "g3", "g4"]);
        expect(result.hasMore).toBe(false);
        expect(result.additional.page).toBe(3);
    });
});
