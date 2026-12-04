// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import type { IParameterMetadataObject, IParameterMetadataObjectDefinition } from "@gooddata/sdk-model";

import type { ICatalogItemParameter } from "../catalogItem/types.js";

import { createParameterMutationAdapter, listParameterReferences } from "./parameterMutationPort.js";
import { createTestParameterMutationPort } from "./parameterMutationPort.test.utils.js";

const savedParameter: IParameterMetadataObject = {
    id: "param.id",
    uri: "/gdc/md/param.id",
    ref: { identifier: "param.id", type: "parameter" },
    type: "parameter",
    title: "My Param",
    description: "Description",
    tags: [],
    production: true,
    deprecated: false,
    unlisted: false,
    created: "2024-01-01",
    updated: "2024-01-02",
    definition: { type: "NUMBER", defaultValue: 10 },
};

function createFakeBackend(
    overrides: {
        createParameter?: ReturnType<typeof vi.fn>;
        updateParameter?: ReturnType<typeof vi.fn>;
        deleteParameter?: ReturnType<typeof vi.fn>;
        getReferences?: ReturnType<typeof vi.fn>;
    } = {},
) {
    const createParameter = overrides.createParameter ?? vi.fn().mockResolvedValue(savedParameter);
    const updateParameter = overrides.updateParameter ?? vi.fn().mockResolvedValue(savedParameter);
    const deleteParameter = overrides.deleteParameter ?? vi.fn().mockResolvedValue(undefined);
    const getReferences = overrides.getReferences ?? vi.fn().mockResolvedValue({ nodes: [], edges: [] });
    const backend = {
        workspace: () => ({
            parameters: () => ({
                createParameter,
                updateParameter,
                deleteParameter,
            }),
            references: () => ({
                getReferences,
            }),
        }),
    } as unknown as IAnalyticalBackend;
    return { backend, createParameter, updateParameter, deleteParameter, getReferences };
}

describe("parameterMutationPort adapter", () => {
    describe("create", () => {
        it("calls backend createParameter and returns the converted catalog item", async () => {
            const { backend, createParameter } = createFakeBackend();

            const adapter = createParameterMutationAdapter(backend, "ws-1");
            const result = await adapter.create({
                type: "parameter",
                title: "My Param",
                description: "Description",
                definition: { type: "NUMBER", defaultValue: 10 },
            });

            expect(createParameter).toHaveBeenCalledWith({
                type: "parameter",
                title: "My Param",
                description: "Description",
                definition: { type: "NUMBER", defaultValue: 10 },
            });
            expect(result).toMatchObject({
                type: "parameter",
                identifier: "param.id",
                title: "My Param",
                description: "Description",
                definition: { type: "NUMBER", defaultValue: 10 },
            });
        });
    });

    describe("createTestParameterMutationPort", () => {
        it("returns a port with vi.fn() stubs for all three methods", async () => {
            const port = createTestParameterMutationPort();

            expect(vi.isMockFunction(port.create)).toBe(true);
            expect(vi.isMockFunction(port.update)).toBe(true);
            expect(vi.isMockFunction(port.delete)).toBe(true);

            const created = await port.create({
                type: "parameter",
                title: "New",
                description: "",
                definition: { type: "NUMBER", defaultValue: 1 },
            });
            expect(created).toMatchObject({ type: "parameter" });
        });

        it("applies overrides", async () => {
            const deleteFn = vi.fn().mockResolvedValue(undefined);
            const port = createTestParameterMutationPort({ delete: deleteFn });
            await port.delete({ identifier: "x", type: "parameter" });
            expect(deleteFn).toHaveBeenCalled();
        });
    });

    describe("delete", () => {
        it("calls backend deleteParameter", async () => {
            const { backend, deleteParameter } = createFakeBackend();

            const adapter = createParameterMutationAdapter(backend, "ws-1");
            await adapter.delete({ identifier: "param.id", type: "parameter" });

            expect(deleteParameter).toHaveBeenCalledWith(
                expect.objectContaining({ identifier: "param.id", type: "parameter" }),
            );
        });
    });

    describe("update", () => {
        // The base is what the editor started from (the descriptor's `editSeed` — a definition carrying
        // the item's identity), not the catalog item.
        const baseDefinition: IParameterMetadataObjectDefinition = {
            id: "param.id",
            type: "parameter",
            title: "My Param",
            description: "Description",
            tags: [],
            definition: { type: "NUMBER", defaultValue: 10 },
        };

        it("persists the parsed definition (its 1:1 round-trip is the complete new state)", async () => {
            const { backend, updateParameter } = createFakeBackend();

            const adapter = createParameterMutationAdapter(backend, "ws-1");
            const result = await adapter.update(baseDefinition, {
                id: "param.id",
                type: "parameter",
                title: "Renamed",
                description: "Updated",
                tags: ["changed"],
                definition: { type: "NUMBER", defaultValue: 42 },
            });

            expect(updateParameter).toHaveBeenCalledWith(
                expect.objectContaining({
                    identifier: "param.id",
                    title: "Renamed",
                    description: "Updated",
                    tags: ["changed"],
                    definition: { type: "NUMBER", defaultValue: 42 },
                }),
            );
            expect(result).toMatchObject({
                type: "parameter",
                identifier: "param.id",
            });
        });

        it("pins the identity to the base, ignoring a divergent id in the parsed definition", async () => {
            const { backend, updateParameter } = createFakeBackend();

            const adapter = createParameterMutationAdapter(backend, "ws-1");
            await expect(
                adapter.update(baseDefinition, {
                    id: "some.other.param",
                    type: "parameter",
                    title: "Renamed",
                    description: "",
                    tags: [],
                    definition: { type: "NUMBER", defaultValue: 42 },
                }),
            ).rejects.toThrow(/identity/);
            expect(updateParameter).not.toHaveBeenCalled();
        });

        it("rejects when the base has no identity", async () => {
            const { backend } = createFakeBackend();
            const { id: _id, ...baseWithoutIdentity } = baseDefinition;

            const adapter = createParameterMutationAdapter(backend, "ws-1");
            await expect(
                adapter.update(baseWithoutIdentity, {
                    id: "param.id",
                    type: "parameter",
                    title: "Renamed",
                    description: "",
                    tags: [],
                    definition: { type: "NUMBER", defaultValue: 42 },
                }),
            ).rejects.toThrow(/identity/);
        });
    });
});

describe("parameter references", () => {
    const parameterItem = { identifier: "param.id", type: "parameter" } as ICatalogItemParameter;
    const root = { identifier: "param.id", type: "parameter" };
    const metric = { identifier: "revenue.param", type: "measure" };
    const directInsight = { identifier: "viz.direct", type: "insight" };
    const transitiveInsight = { identifier: "viz.transitive", type: "insight" };

    it("listParameterReferences returns only the objects that reference the parameter directly", async () => {
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [
                { ...root, title: "My Param", isRoot: true },
                { ...metric, title: "Revenue with param", isRoot: false },
                { ...directInsight, title: "Direct", isRoot: false },
                { ...transitiveInsight, title: "Transitive", isRoot: false },
            ],
            edges: [
                { from: root, to: metric },
                { from: root, to: directInsight },
                { from: metric, to: transitiveInsight },
                { from: metric, to: directInsight },
            ],
        });

        expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
            { ...metric, title: "Revenue with param" },
            { ...directInsight, title: "Direct" },
        ]);
        expect(getReferences).toHaveBeenCalledWith(root, { direction: "up" });
    });

    it("listParameterReferences returns user data filters that reference the parameter", async () => {
        const userDataFilter = { identifier: "udf.id", type: "userDataFilter" };
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [
                { ...root, title: "My Param", isRoot: true },
                { ...userDataFilter, title: "Region filter", isRoot: false },
            ],
            edges: [{ from: root, to: userDataFilter }],
        });

        expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
            { ...userDataFilter, title: "Region filter" },
        ]);
    });

    it("listParameterReferences reports nothing when only the root is present", async () => {
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [{ ...root, title: "My Param", isRoot: true }],
            edges: [],
        });

        expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([]);
    });

    it("listParameterReferences finds the dashboards that use a date range parameter", async () => {
        const period: ICatalogItemParameter = {
            identifier: "most_recent_13_months",
            type: "parameter",
            title: "Most Recent 13 Months",
            description: "",
            tags: [],
            createdBy: "test",
            updatedBy: "test",
            createdAt: null,
            updatedAt: null,
            isLocked: false,
            isEditable: true,
            definition: {
                type: "DATE_RANGE",
                defaultValue: { granularity: "GDC.time.month", from: "2025-08", to: "2026-08" },
            },
        };
        const periodRoot = { identifier: "most_recent_13_months", type: "parameter" };
        const filterContext = { identifier: "sales.filterContext", type: "filterContext" };
        const dashboard = { identifier: "sales", type: "analyticalDashboard" };
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [
                { ...periodRoot, title: "Most Recent 13 Months", isRoot: true },
                { ...filterContext, title: "filterContext", isRoot: false },
                { ...dashboard, title: "Sales", isRoot: false },
            ],
            edges: [
                { from: periodRoot, to: filterContext },
                { from: filterContext, to: dashboard },
            ],
        });

        expect(await listParameterReferences(backend, "ws-1", period)).toEqual([
            { ...dashboard, title: "Sales" },
        ]);
        expect(getReferences).toHaveBeenCalledWith(periodRoot, { direction: "up" });
    });

    describe("filter contexts", () => {
        const filterContext = { identifier: "fc.id", type: "filterContext" };
        const sales = { identifier: "sales", type: "analyticalDashboard" };
        const marketing = { identifier: "marketing", type: "analyticalDashboard" };

        it("listParameterReferences leaves out a filter context that nothing uses", async () => {
            const { backend, getReferences } = createFakeBackend();
            getReferences.mockResolvedValueOnce({
                nodes: [
                    { ...root, title: "My Param", isRoot: true },
                    { ...filterContext, title: "Filter context", isRoot: false },
                ],
                edges: [{ from: root, to: filterContext }],
            });

            expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([]);
        });

        it("listParameterReferences lists every dashboard that shares a filter context", async () => {
            const { backend, getReferences } = createFakeBackend();
            getReferences.mockResolvedValueOnce({
                nodes: [
                    { ...root, title: "My Param", isRoot: true },
                    { ...filterContext, title: "Filter context", isRoot: false },
                    { ...sales, title: "Sales", isRoot: false },
                    { ...marketing, title: "Marketing", isRoot: false },
                ],
                edges: [
                    { from: root, to: filterContext },
                    { from: filterContext, to: sales },
                    { from: filterContext, to: marketing },
                ],
            });

            expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
                { ...sales, title: "Sales" },
                { ...marketing, title: "Marketing" },
            ]);
        });

        it("listParameterReferences lists the objects other than dashboards that use a filter context", async () => {
            const automation = { identifier: "automation.id", type: "automation" };
            const { backend, getReferences } = createFakeBackend();
            getReferences.mockResolvedValueOnce({
                nodes: [
                    { ...root, title: "My Param", isRoot: true },
                    { ...filterContext, title: "Filter context", isRoot: false },
                    { ...automation, title: "Automation", isRoot: false },
                ],
                edges: [
                    { from: root, to: filterContext },
                    { from: filterContext, to: automation },
                ],
            });

            expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
                { ...automation, title: "Automation" },
            ]);
        });

        it("listParameterReferences lists a dashboard once across the filter contexts of its tabs", async () => {
            const secondTabFilterContext = { identifier: "fc.tab2", type: "filterContext" };
            const { backend, getReferences } = createFakeBackend();
            getReferences.mockResolvedValueOnce({
                nodes: [
                    { ...root, title: "My Param", isRoot: true },
                    { ...filterContext, title: "Filter context", isRoot: false },
                    { ...secondTabFilterContext, title: "Filter context", isRoot: false },
                    { ...sales, title: "Sales", isRoot: false },
                ],
                edges: [
                    { from: root, to: filterContext },
                    { from: root, to: secondTabFilterContext },
                    { from: filterContext, to: sales },
                    { from: secondTabFilterContext, to: sales },
                ],
            });

            expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
                { ...sales, title: "Sales" },
            ]);
        });

        it("listParameterReferences lists a dashboard once when it is a direct and an indirect user", async () => {
            const { backend, getReferences } = createFakeBackend();
            getReferences.mockResolvedValueOnce({
                nodes: [
                    { ...root, title: "My Param", isRoot: true },
                    { ...filterContext, title: "Filter context", isRoot: false },
                    { ...sales, title: "Sales", isRoot: false },
                ],
                edges: [
                    { from: root, to: sales },
                    { from: root, to: filterContext },
                    { from: filterContext, to: sales },
                ],
            });

            expect(await listParameterReferences(backend, "ws-1", parameterItem)).toEqual([
                { ...sales, title: "Sales" },
            ]);
        });
    });
});
