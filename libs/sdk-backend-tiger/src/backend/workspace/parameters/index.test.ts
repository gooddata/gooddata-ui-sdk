// (C) 2026 GoodData Corporation

import { create } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type ITigerClientBase } from "@gooddata/api-client-tiger";
import { isNotSupported } from "@gooddata/sdk-backend-spi";
import { type IParameterMetadataObject, idRef } from "@gooddata/sdk-model";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceParameters } from "./index.js";

interface IWireParameter {
    id: string;
    type: "parameter";
    attributes: { title: string; definition: { type: string; defaultValue: unknown } };
}

function wireParameter(id: string, type: string, defaultValue: unknown): IWireParameter {
    return { id, type: "parameter", attributes: { title: id, definition: { type, defaultValue } } };
}

const discount = wireParameter("discount", "NUMBER", 5);
const region = wireParameter("region", "STRING", "EU");
const margin = wireParameter("margin", "NUMBER", 0.2);
const asOf = wireParameter("asOf", "DATE", "2026-01-01");
const yearEnd = wireParameter("yearEnd", "DATE", "2026-12-31");
const lastMonth = wireParameter("lastMonth", "DATE_RANGE", {
    granularity: "MONTH",
    from: "2026-10",
    to: "2026-10",
});
const fiscalYear = wireParameter("fiscalYear", "DATE_RANGE", { granularity: "FISCAL_YEAR", from: "2026" });

const known = (count: number) =>
    Array.from({ length: count }, (_, index) => wireParameter(`known${index}`, "NUMBER", index));

interface IRequest {
    url: URL;
    body: unknown;
}

interface ISearchBody {
    page: { index: number; size: number };
    metaInclude?: string[];
}

function isSearchBody(body: unknown): body is ISearchBody {
    return typeof body === "object" && body !== null && "page" in body;
}

function requestedPage({ url, body }: IRequest) {
    if (isSearchBody(body)) {
        return { page: body.page.index, size: body.page.size, withTotal: body.metaInclude?.includes("page") };
    }
    return {
        page: Number(url.searchParams.get("page")),
        size: Number(url.searchParams.get("size")),
        withTotal: url.searchParams.get("metaInclude")?.split(",").includes("page"),
    };
}

function pagedList(parameters: readonly IWireParameter[]) {
    return (request: IRequest) => {
        const { page, size, withTotal } = requestedPage(request);
        return {
            data: parameters.slice(page * size, (page + 1) * size),
            ...(withTotal ? { meta: { page: { totalElements: parameters.length } } } : {}),
        };
    };
}

function expectSkipped(id: string) {
    expect(console.warn).toHaveBeenCalledWith(expect.any(String), id, expect.any(Error));
}

const ids = (parameters: readonly IParameterMetadataObject[]) => parameters.map((parameter) => parameter.id);

function createService(respond: (request: IRequest) => unknown) {
    const client: ITigerClientBase = {
        basePath: "",
        setApiToken: () => undefined,
        axios: create({
            adapter: async (config) => ({
                data: respond({
                    url: new URL(config.url ?? "", "http://backend"),
                    body: typeof config.data === "string" ? JSON.parse(config.data) : undefined,
                }),
                status: 200,
                statusText: "OK",
                headers: {},
                config,
            }),
        }),
    };
    const authCall: TigerAuthenticatedCallGuard = (call) =>
        call(client, { getPrincipal: async () => ({ userId: "user" }) });
    return new TigerWorkspaceParameters(authCall, "workspace");
}

describe("TigerWorkspaceParameters with a parameter definition unknown to this SDK", () => {
    beforeEach(() => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
    });

    it("lists the known parameters and warns about the skipped one", async () => {
        const service = createService(pagedList([discount, asOf, region]));

        const page = await service.getParametersQuery().query();

        expect(ids(page.items)).toEqual(["discount", "region"]);
        expect(page.totalCount).toBe(2);
        expect(console.warn).toHaveBeenCalledOnce();
        expectSkipped("asOf");
    });

    it("skips a date range parameter whose granularity is unknown", async () => {
        const service = createService(pagedList([lastMonth, fiscalYear]));

        const page = await service.getParametersQuery().query();

        expect(ids(page.items)).toEqual(["lastMonth"]);
        expectSkipped("fiscalYear");
    });

    it("pages over the known parameters with exact offsets and total", async () => {
        const service = createService(pagedList([discount, asOf, region, margin, yearEnd]));

        const firstPage = await service.getParametersQuery().withSize(2).query();
        const placed: string[] = [];
        for (let page = firstPage; page.items.length > 0; page = await page.next()) {
            for (const [index, parameter] of page.items.entries()) {
                placed[page.offset + index] = parameter.id;
            }
        }

        expect(placed).toEqual(["discount", "region", "margin"]);
        expect(firstPage.totalCount).toBe(placed.length);
        expect(ids(await firstPage.all())).toEqual(placed);
    });

    it("fetches 2000 parameters per request whatever the caller's page size", async () => {
        const respond = vi.fn(pagedList([discount, asOf, region]));

        const page = await createService(respond).getParametersQuery().withSize(50).query();

        expect(ids(page.items)).toEqual(["discount", "region"]);
        expect(respond.mock.calls.map(([request]) => request.url.searchParams.get("size"))).toEqual(["2000"]);
    });

    it("loads a longer list in big batches with an exact total", async () => {
        const respond = vi.fn(pagedList([asOf, ...known(2000), fiscalYear]));

        const page = await createService(respond).getParametersQuery().withSize(1).query();

        expect(ids(page.items)).toEqual(["known0"]);
        expect(page.totalCount).toBe(2000);
        expect(respond.mock.calls.map(([request]) => request.url.searchParams.get("page"))).toEqual([
            "0",
            "1",
        ]);
        expectSkipped("asOf");
        expectSkipped("fiscalYear");
    });

    it("pages over the known parameters when searching with POST", async () => {
        const service = createService(pagedList([discount, asOf, region, margin, yearEnd]));

        const page = await service.getParametersQuery().withMethod("POST").withSize(2).withPage(1).query();

        expect(ids(page.items)).toEqual(["margin"]);
        expect(page.totalCount).toBe(3);
    });

    it("returns no parameters for certified ones without asking the backend", async () => {
        const respond = vi.fn(pagedList([discount]));

        const page = await createService(respond)
            .getParametersQuery()
            .withFilter({ certification: true })
            .query();

        expect(page.items).toEqual([]);
        expect(page.totalCount).toBe(0);
        expect(respond).not.toHaveBeenCalled();
    });

    it("returns the page each concurrent query asked for", async () => {
        const query = createService(pagedList([discount, region, margin]))
            .getParametersQuery()
            .withSize(2);

        const [first, second] = await Promise.all([query.withPage(0).query(), query.withPage(1).query()]);

        expect(ids(first.items)).toEqual(["discount", "region"]);
        expect(ids(second.items)).toEqual(["margin"]);
    });

    it("takes the total from the backend on every query of a reused builder", async () => {
        const parameters = known(2000);
        const query = createService(pagedList(parameters)).getParametersQuery().withSize(2000);
        await query.query();
        parameters.push(margin);

        const secondPage = await query.withPage(1).query();

        expect(ids(secondPage.items)).toEqual(["margin"]);
    });

    it.each([
        ["type", asOf],
        ["granularity", fiscalYear],
    ])("rejects a single parameter with an unknown %s as not supported", async (_, parameter) => {
        const service = createService(() => ({ data: parameter }));

        const result = service.getParameter(idRef(parameter.id, "parameter"));

        await expect(result).rejects.toSatisfy(isNotSupported);
        await expect(result).rejects.toThrow(
            `Parameter "${parameter.id}" of type "${parameter.attributes.definition.type}"`,
        );
    });
});
