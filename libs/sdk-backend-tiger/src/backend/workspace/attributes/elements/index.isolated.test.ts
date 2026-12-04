// (C) 2026 GoodData Corporation

import { invariant } from "ts-invariant";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ActionsApi_ComputeLabelElementsPost } from "@gooddata/api-client-tiger/endpoints/labelElements";
import {
    idRef,
    newNegativeAttributeFilter,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";

import { type TigerAuthenticatedCallGuard } from "../../../../types/index.js";

import { TigerWorkspaceElements } from "./index.js";

vi.mock("@gooddata/api-client-tiger/endpoints/labelElements", () => ({
    ActionsApi_ComputeLabelElementsPost: vi.fn().mockResolvedValue({
        data: {
            paging: { total: 0 },
            elements: [],
        },
    }),
}));

const authCall: TigerAuthenticatedCallGuard = async (fn) =>
    fn({ axios: {} } as any, { getPrincipal: () => Promise.resolve({}) } as any);

const lastElementsRequest = () => {
    const calls = vi.mocked(ActionsApi_ComputeLabelElementsPost).mock.calls;
    return calls[calls.length - 1][2].elementsRequest;
};

// Renders a parsed date as the ISO string of its fields: the parsed dates are floating, their UTC fields are
// the fields of the backend value in every browser timezone.
const isoDateFormatter = (value: Date) => new Date(value.getTime()).toISOString();

describe("TigerWorkspaceElementsQuery", () => {
    let factory: TigerWorkspaceElements;

    beforeAll(() => {
        factory = new TigerWorkspaceElements(authCall, "workspace", isoDateFormatter);
    });

    beforeEach(() => {
        vi.mocked(ActionsApi_ComputeLabelElementsPost).mockClear();
    });

    describe("label type", () => {
        it("sends type computedAttribute for a computed attribute ref", async () => {
            await factory.forDisplayForm(idRef("shared_id", "computedAttribute")).query();

            expect(lastElementsRequest()).toMatchObject({ label: "shared_id", type: "computedAttribute" });
        });

        it("omits type for a display form ref", async () => {
            await factory.forDisplayForm(idRef("some_label", "displayForm")).query();

            expect(lastElementsRequest()).not.toHaveProperty("type");
        });

        it("omits type for an untyped ref", async () => {
            await factory.forDisplayForm(idRef("some_label")).query();

            expect(lastElementsRequest()).not.toHaveProperty("type");
        });
    });

    describe("number format", () => {
        const respond = (data: Record<string, unknown>) =>
            vi.mocked(ActionsApi_ComputeLabelElementsPost).mockResolvedValueOnce({
                data: {
                    paging: { total: 1 },
                    elements: [{ title: "1234.5", primaryTitle: "1234.5" }],
                    ...data,
                },
            } as any);

        it("carries the number format the backend states for a computed attribute", async () => {
            respond({ dataType: "NUMERIC", numberFormat: "[>=1000]#,.0 K;#,##0" });

            const result = await factory.forDisplayForm(idRef("ca", "computedAttribute")).query();

            expect(result.numberFormat).toBe("[>=1000]#,.0 K;#,##0");
            // the backend applies no formatting itself, the raw title stays for the client to format
            expect(result.items).toEqual([{ title: "1234.5", uri: "1234.5" }]);
        });

        it("defaults the number format of a numeric computed attribute without one", async () => {
            respond({ dataType: "INT" });

            const result = await factory.forDisplayForm(idRef("ca", "computedAttribute")).query();

            expect(result.numberFormat).toBe("#,##0.##");
        });

        it("has no number format for non-numeric computed attributes and regular labels", async () => {
            respond({ dataType: "STRING", numberFormat: "#,##0" });
            expect(
                (await factory.forDisplayForm(idRef("ca", "computedAttribute")).query()).numberFormat,
            ).toBeUndefined();

            respond({});
            expect(
                (await factory.forDisplayForm(idRef("some_label", "displayForm")).query()).numberFormat,
            ).toBeUndefined();
        });

        it("keeps the number format on the next page", async () => {
            respond({ dataType: "NUMERIC", numberFormat: "#,##0", paging: { total: 2 } });
            const first = await factory.forDisplayForm(idRef("ca", "computedAttribute")).withLimit(1).query();
            const callsAfterFirstPage = vi.mocked(ActionsApi_ComputeLabelElementsPost).mock.calls.length;

            respond({ dataType: "NUMERIC", numberFormat: "#,##0", paging: { total: 2 } });
            const second = await first.next();

            // the second page really comes from the backend
            expect(vi.mocked(ActionsApi_ComputeLabelElementsPost).mock.calls.length).toBe(
                callsAfterFirstPage + 1,
            );
            expect(second.numberFormat).toBe("#,##0");
        });
    });

    describe("date format", () => {
        const format = { locale: "en-US", pattern: "dd.MM.yyyy" };
        const respond = (data: Record<string, unknown>) =>
            vi.mocked(ActionsApi_ComputeLabelElementsPost).mockResolvedValueOnce({
                data: {
                    paging: { total: 1 },
                    elements: [{ title: "2026-03-15", primaryTitle: "2026-03-15" }],
                    ...data,
                },
            } as any);
        // the factory's date formatter renders the parsed date as an ISO string
        const parsedDay = "2026-03-15T00:00:00.000Z";

        it("formats values of a DATE computed attribute without granularity as days", async () => {
            respond({ dataType: "DATE", format });

            const result = await factory.forDisplayForm(idRef("ca", "computedAttribute")).query();

            expect(result.items).toEqual([
                {
                    title: "2026-03-15",
                    uri: "2026-03-15",
                    formattedTitle: parsedDay,
                    normalizedValue: parsedDay,
                },
            ]);
        });

        it.each(["TIMESTAMP", "TIMESTAMP_TZ"])(
            "formats values of a %s computed attribute without granularity as seconds",
            async (dataType) => {
                respond({
                    dataType,
                    format,
                    elements: [{ title: "2026-03-15 14:05:09", primaryTitle: "2026-03-15 14:05:09" }],
                });
                const parsedSecond = "2026-03-15T14:05:09.000Z";

                const result = await factory.forDisplayForm(idRef("ca", "computedAttribute")).query();

                expect(result.items).toEqual([
                    {
                        title: "2026-03-15 14:05:09",
                        uri: "2026-03-15 14:05:09",
                        formattedTitle: parsedSecond,
                        normalizedValue: parsedSecond,
                    },
                ]);
            },
        );

        it("keeps the raw values of a computed attribute with a format that cannot be applied", async () => {
            const warn = vi.spyOn(invariant, "warn").mockImplementation(() => {});
            respond({ dataType: "DATE", format });
            const Elements = factory.constructor as typeof TigerWorkspaceElements;
            const failingFactory = new Elements(authCall, "workspace", () => {
                throw new Error("unsupported pattern");
            });

            const result = await failingFactory.forDisplayForm(idRef("ca", "computedAttribute")).query();

            expect(result.items).toEqual([
                {
                    title: "2026-03-15",
                    uri: "2026-03-15",
                    formattedTitle: "2026-03-15",
                    normalizedValue: parsedDay,
                },
            ]);
            expect(warn).toHaveBeenCalledOnce();
            warn.mockRestore();
        });

        it("formats values of a date attribute by the default pattern when its pattern cannot be applied", async () => {
            const warn = vi.spyOn(invariant, "warn").mockImplementation(() => {});
            respond({ granularity: "DAY", format });
            const Elements = factory.constructor as typeof TigerWorkspaceElements;
            const patternFailingFactory = new Elements(
                authCall,
                "workspace",
                (_value, _granularity, _locale, pattern) => {
                    if (pattern === format.pattern) {
                        throw new Error("unsupported pattern");
                    }
                    return `fallback ${pattern}`;
                },
            );

            const result = await patternFailingFactory
                .forDisplayForm(idRef("some_label", "displayForm"))
                .query();

            expect(result.items.map((item) => item.formattedTitle)).toEqual(["fallback y-MM-dd"]);
            expect(warn).toHaveBeenCalledOnce();
            warn.mockRestore();
        });

        it("keeps failing when a date attribute cannot be formatted even by the default pattern", async () => {
            const warn = vi.spyOn(invariant, "warn").mockImplementation(() => {});
            respond({ granularity: "DAY", format });
            const Elements = factory.constructor as typeof TigerWorkspaceElements;
            const failingFactory = new Elements(authCall, "workspace", () => {
                throw new Error("unsupported pattern");
            });

            await expect(
                failingFactory.forDisplayForm(idRef("some_label", "displayForm")).query(),
            ).rejects.toThrow();
            warn.mockRestore();
        });

        it.each([
            ["a date attribute", { granularity: "SECOND" }, idRef("some_label", "displayForm")],
            ["a computed attribute", { dataType: "TIMESTAMP_TZ" }, idRef("ca", "computedAttribute")],
        ])(
            "formats values of %s in the timezone of their format, the same as in execution results",
            async (_, attribute, ref) => {
                const zonedFormat = {
                    locale: "en-US-x-24h",
                    pattern: "dd.MM.yyyy HH:mm",
                    timezone: "America/New_York",
                };
                respond({
                    ...attribute,
                    format: zonedFormat,
                    elements: [{ title: "2026-03-15 14:05:09", primaryTitle: "2026-03-15 14:05:09" }],
                });
                const dateFormatter = vi.fn(isoDateFormatter);
                const Elements = factory.constructor as typeof TigerWorkspaceElements;

                const result = await new Elements(authCall, "workspace", dateFormatter)
                    .forDisplayForm(ref)
                    .query();

                // the value stays the New York wall-clock the backend computed; the timezone is passed on
                // to the formatter for the timezone tokens of the pattern
                const parsed = "2026-03-15T14:05:09.000Z";
                expect(dateFormatter).toHaveBeenCalledWith(
                    new Date(parsed),
                    "GDC.time.second",
                    zonedFormat.locale,
                    zonedFormat.pattern,
                    zonedFormat.timezone,
                );
                expect(result.items[0]).toMatchObject({ formattedTitle: parsed, normalizedValue: parsed });
            },
        );

        it("does not format values of a granularity the SDK does not model and warns about it", async () => {
            const warn = vi.spyOn(invariant, "warn").mockImplementation(() => {});
            respond({ granularity: "FISCAL_WEEK", format });

            expect((await factory.forDisplayForm(idRef("some_label", "displayForm")).query()).items).toEqual([
                { title: "2026-03-15", uri: "2026-03-15" },
            ]);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('"FISCAL_WEEK"'));
            warn.mockRestore();
        });

        it("does not format values of a non-date computed attribute or a label without granularity", async () => {
            respond({ dataType: "STRING", format });
            expect((await factory.forDisplayForm(idRef("ca", "computedAttribute")).query()).items).toEqual([
                { title: "2026-03-15", uri: "2026-03-15" },
            ]);

            respond({ dataType: "STRING", granularity: "DAY", format });
            expect((await factory.forDisplayForm(idRef("ca", "computedAttribute")).query()).items).toEqual([
                { title: "2026-03-15", uri: "2026-03-15" },
            ]);

            respond({ format });
            expect((await factory.forDisplayForm(idRef("some_label", "displayForm")).query()).items).toEqual([
                { title: "2026-03-15", uri: "2026-03-15" },
            ]);
        });
    });

    describe("null values of a date attribute", () => {
        it("have no formatted or normalized value, so consumers show the empty value placeholder", async () => {
            vi.mocked(ActionsApi_ComputeLabelElementsPost).mockResolvedValueOnce({
                data: {
                    paging: { total: 1 },
                    elements: [{ title: null, primaryTitle: null }],
                    granularity: "DAY",
                    format: { locale: "en-US", pattern: "dd.MM.yyyy" },
                },
            } as any);

            const result = await factory.forDisplayForm(idRef("date.day", "displayForm")).query();

            expect(result.items).toEqual([{ title: null, uri: null }]);
            expect(result.items[0]).not.toHaveProperty("formattedTitle");
            expect(result.items[0]).not.toHaveProperty("normalizedValue");
        });
    });

    describe("dependsOn type", () => {
        it("sends type of parent filters based on their refs", async () => {
            await factory
                .forDisplayForm(idRef("some_label", "displayForm"))
                .withAttributeFilters([
                    {
                        attributeFilter: newPositiveAttributeFilter(idRef("parent_ca", "computedAttribute"), [
                            "a",
                        ]),
                        overAttribute: idRef("connecting_attr"),
                    },
                    {
                        attributeFilter: newNegativeAttributeFilter(idRef("parent_label", "displayForm"), [
                            "b",
                        ]),
                        overAttribute: idRef("connecting_attr"),
                    },
                    {
                        attributeFilter: newPositiveAttributeFilter(idRef("parent_untyped"), ["c"]),
                        overAttribute: idRef("connecting_attr"),
                    },
                ])
                .query();

            expect(lastElementsRequest().dependsOn).toEqual([
                { label: "parent_ca", type: "computedAttribute", values: ["a"], complementFilter: false },
                { label: "parent_label", values: ["b"], complementFilter: true },
                { label: "parent_untyped", values: ["c"], complementFilter: false },
            ]);
        });

        it("sends a date filter with a period as a parameterized date filter", async () => {
            await factory
                .forDisplayForm(idRef("some_label", "displayForm"))
                .withDateFilters([newParameterizedDateFilter(idRef("date", "dataSet"), "period")])
                .query();

            expect(lastElementsRequest().dependsOn).toEqual([
                {
                    dateFilter: {
                        parameterizedDateFilter: {
                            dataset: { identifier: { id: "date", type: "dataset" } },
                            parameter: { identifier: { id: "period", type: "parameter" } },
                        },
                    },
                },
            ]);
        });
    });
});
