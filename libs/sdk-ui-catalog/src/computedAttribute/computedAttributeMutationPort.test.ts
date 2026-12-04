// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import type {
    IComputedAttributeMetadataObject,
    IComputedAttributeMetadataObjectDefinition,
} from "@gooddata/sdk-model";

import type { ICatalogItemComputedAttribute } from "../catalogItem/types.js";

import {
    createComputedAttributeMutationAdapter,
    listComputedAttributeReferences,
} from "./computedAttributeMutationPort.js";

const MAQL = 'SELECT CASE WHEN {metric/won_activities} > 50 THEN "High" ELSE "Low" END';

const computedAttributeItem = {
    identifier: "rep_performance",
    type: "computedAttribute",
} as ICatalogItemComputedAttribute;

const saved: IComputedAttributeMetadataObject = {
    id: "rep_performance",
    uri: "rep_performance",
    ref: { identifier: "rep_performance", type: "computedAttribute" },
    type: "computedAttribute",
    title: "Rep Performance",
    description: "Band",
    tags: ["sales"],
    production: true,
    deprecated: false,
    unlisted: false,
    created: "2024-01-01",
    updated: "2024-01-02",
    expression: MAQL,
    displayForms: [],
};

function createFakeBackend() {
    const createComputedAttribute = vi.fn().mockResolvedValue(saved);
    const updateComputedAttribute = vi.fn().mockResolvedValue(saved);
    const deleteComputedAttribute = vi.fn().mockResolvedValue(undefined);
    const getComputedAttribute = vi.fn().mockResolvedValue(saved);
    const getReferences = vi.fn().mockResolvedValue({ nodes: [], edges: [] });
    const backend = {
        workspace: () => ({
            computedAttributes: () => ({
                createComputedAttribute,
                updateComputedAttribute,
                deleteComputedAttribute,
                getComputedAttribute,
            }),
            references: () => ({
                getReferences,
            }),
        }),
    } as unknown as IAnalyticalBackend;
    return {
        backend,
        createComputedAttribute,
        updateComputedAttribute,
        deleteComputedAttribute,
        getReferences,
    };
}

describe("computedAttributeMutationPort adapter", () => {
    it("create calls the backend and converts the result to a catalog item", async () => {
        const { backend, createComputedAttribute } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        const result = await adapter.create({
            type: "computedAttribute",
            title: "Rep Performance",
            description: "Band",
            tags: ["sales"],
            expression: MAQL,
        });

        expect(createComputedAttribute).toHaveBeenCalledWith(expect.objectContaining({ expression: MAQL }), {
            loadPermissions: true,
        });
        expect(result).toMatchObject({ type: "computedAttribute", identifier: "rep_performance" });
    });

    it("create carries the new computed attribute's permissions, so its creator can edit it at once", async () => {
        const { backend, createComputedAttribute } = createFakeBackend();
        createComputedAttribute.mockResolvedValue({ ...saved, permissions: ["EDIT", "SHARE", "VIEW"] });
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        const result = await adapter.create({ type: "computedAttribute", title: "New", expression: MAQL });

        expect(result.permissions).toEqual(["EDIT", "SHARE", "VIEW"]);
    });

    it("update persists the definition's content with the loaded object's identity", async () => {
        const { backend, updateComputedAttribute } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        await adapter.update(saved, {
            type: "computedAttribute",
            title: "Renamed",
            description: "Updated",
            tags: ["updated"],
            expression: "SELECT 2",
            dataType: "STRING",
        });

        expect(updateComputedAttribute).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "computedAttribute",
                id: "rep_performance",
                ref: { identifier: "rep_performance", type: "computedAttribute" },
                title: "Renamed",
                expression: "SELECT 2",
                dataType: "STRING",
            }),
        );
    });

    it("update keeps the loaded identity even when the definition carries a different id", async () => {
        const { backend, updateComputedAttribute } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        await adapter.update(saved, {
            type: "computedAttribute",
            id: "some_other_id",
            title: "X",
            description: "",
            tags: [],
            expression: "SELECT 1",
        });

        expect(updateComputedAttribute).toHaveBeenCalledWith(
            expect.objectContaining({ id: "rep_performance", ref: saved.ref, uri: saved.uri }),
        );
    });

    it("update carries the base's audit metadata the definition shape cannot hold", async () => {
        const { backend, updateComputedAttribute } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        await adapter.update(saved, {
            type: "computedAttribute",
            title: "Rep Performance",
            description: "Band",
            tags: ["sales"],
            expression: MAQL,
        });

        expect(updateComputedAttribute).toHaveBeenCalledWith(
            expect.objectContaining({ created: "2024-01-01", updated: "2024-01-02" }),
        );
    });

    it("update rejects a bare definition as base — it lacks the server-managed identity", async () => {
        const { backend } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");
        const bare: IComputedAttributeMetadataObjectDefinition = {
            type: "computedAttribute",
            title: "X",
            description: "",
            tags: [],
            expression: "SELECT 1",
        };

        await expect(adapter.update(bare, bare)).rejects.toThrow(/requires the loaded object/);
    });

    it("delete targets the computed attribute by its own ref type", async () => {
        const { backend, deleteComputedAttribute } = createFakeBackend();
        const adapter = createComputedAttributeMutationAdapter(backend, "ws-1");

        await adapter.delete({ identifier: "rep_performance", type: "computedAttribute" });

        expect(deleteComputedAttribute).toHaveBeenCalledWith({
            identifier: "rep_performance",
            type: "computedAttribute",
        });
    });
});

describe("computed attribute references", () => {
    it("asks the dependency graph for the dependents of the computed attribute", async () => {
        const { backend, getReferences } = createFakeBackend();

        await listComputedAttributeReferences(backend, "ws-1", computedAttributeItem);

        expect(getReferences).toHaveBeenCalledWith(
            { identifier: "rep_performance", type: "computedAttribute" },
            { direction: "up" },
        );
    });

    it("returns every dependent except the computed attribute itself, including documents", async () => {
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [
                { identifier: "rep_performance", type: "computedAttribute", title: "Rep", isRoot: true },
                { identifier: "viz.rep", type: "insight", title: "Rep performance", isRoot: false },
                { identifier: "metric.abc", type: "measure", title: "Metric ABC", isRoot: false },
                { identifier: "dash.sales", type: "analyticalDashboard", title: "Sales", isRoot: false },
                { identifier: "ca.band", type: "computedAttribute", title: "Band tier", isRoot: false },
                { identifier: "udf.region", type: "userDataFilter", title: "Region", isRoot: false },
                { identifier: "doc.report", type: "document", title: "Weekly report", isRoot: false },
            ],
            edges: [],
        });

        expect(await listComputedAttributeReferences(backend, "ws-1", computedAttributeItem)).toEqual([
            { identifier: "viz.rep", type: "insight", title: "Rep performance" },
            { identifier: "metric.abc", type: "measure", title: "Metric ABC" },
            { identifier: "dash.sales", type: "analyticalDashboard", title: "Sales" },
            { identifier: "ca.band", type: "computedAttribute", title: "Band tier" },
            { identifier: "udf.region", type: "userDataFilter", title: "Region" },
            { identifier: "doc.report", type: "document", title: "Weekly report" },
        ]);
    });

    it("leaves out dashboard filter contexts, keeping the dashboard that owns them", async () => {
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [
                { identifier: "rep_performance", type: "computedAttribute", title: "Rep", isRoot: true },
                { identifier: "dash.sales", type: "analyticalDashboard", title: "Sales", isRoot: false },
                { identifier: "dash.sales_fc", type: "filterContext", title: "Sales fc", isRoot: false },
            ],
            edges: [],
        });

        expect(await listComputedAttributeReferences(backend, "ws-1", computedAttributeItem)).toEqual([
            { identifier: "dash.sales", type: "analyticalDashboard", title: "Sales" },
        ]);
    });

    it("reports nothing when only the computed attribute itself is in the graph", async () => {
        const { backend, getReferences } = createFakeBackend();
        getReferences.mockResolvedValueOnce({
            nodes: [{ identifier: "rep_performance", type: "computedAttribute", title: "Rep", isRoot: true }],
            edges: [],
        });

        expect(await listComputedAttributeReferences(backend, "ws-1", computedAttributeItem)).toEqual([]);
    });
});
