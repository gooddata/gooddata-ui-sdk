// (C) 2026 GoodData Corporation

import { type PropsWithChildren, createElement } from "react";

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { type ISemanticConditionalFormatting, idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { createLabel } from "../catalogItem/catalogItem.test.helpers.js";
import type {
    ICatalogItem,
    ICatalogItemInsight,
    ICatalogItemMeasure,
    ICatalogItemRef,
} from "../catalogItem/types.js";
import { PermissionsProvider } from "../permission/PermissionsContext.js";
import type { PermissionsState } from "../permission/types.js";

import { useCatalogItemUpdate } from "./hooks/useCatalogItemUpdate.js";

const itemA: ICatalogItem = {
    type: "parameter",
    identifier: "param.id",
    title: "Param A",
    description: "Description A",
    tags: [],
    createdBy: "",
    updatedBy: "",
    createdAt: null,
    updatedAt: null,
    isLocked: false,
    isEditable: true,
    definition: { type: "NUMBER", defaultValue: 1 },
};

const itemB: ICatalogItem = {
    ...itemA,
    title: "Param B",
    description: "Description B",
    definition: { type: "NUMBER", defaultValue: 99 },
};

const insightWithPermissions: ICatalogItemInsight = {
    type: "insight",
    identifier: "insight.id",
    title: "Revenue by region",
    description: "",
    tags: [],
    createdBy: "",
    updatedBy: "",
    createdAt: null,
    updatedAt: null,
    isLocked: false,
    isEditable: true,
    visualizationType: "bar",
    permissions: ["EDIT", "SHARE"],
};

const measureWithPermissions: ICatalogItemMeasure = {
    type: "measure",
    identifier: "metric.id",
    title: "Metric A",
    description: "Description A",
    tags: [],
    createdBy: "",
    updatedBy: "",
    createdAt: null,
    updatedAt: null,
    isLocked: false,
    isEditable: true,
    format: "",
    permissions: ["EDIT"],
};

/**
 * The parameter as the backend returns it — `convertParameterToCatalogItem` turns this into
 * {@link itemA}. Steering the load through the backend rather than mocking `useCatalogItemLoad`
 * keeps this file runnable without per-file isolation: the hook module is loaded unmocked by the
 * detail component's tests, and a `vi.mock` cannot be applied to a module graph they already
 * evaluated.
 */
const parameterEntity = {
    type: "parameter",
    ref: idRef(itemA.identifier, "parameter"),
    id: itemA.identifier,
    title: itemA.title,
    description: itemA.description,
    tags: itemA.tags,
    definition: itemA.definition,
};

function createWrapper(
    getParameter = vi.fn().mockResolvedValue(parameterEntity),
    {
        getMeasure = vi.fn(),
        enableMetricPermissions = false,
    }: { getMeasure?: ReturnType<typeof vi.fn>; enableMetricPermissions?: boolean } = {},
) {
    const backend = {
        workspace: () => ({
            parameters: () => ({ getParameter }),
            measures: () => ({ getMeasure }),
        }),
    } as unknown as IAnalyticalBackend;

    // the load hook reads feature flags off the permissions context
    const permissionsState = {
        status: "success",
        result: { settings: { enableMetricPermissions } },
    } as PermissionsState;

    function wrapper({ children }: PropsWithChildren) {
        return createElement(
            BackendProvider,
            { backend },
            createElement(
                WorkspaceProvider,
                { workspace: "test-workspace" },
                createElement(PermissionsProvider, { permissionsState }, children),
            ),
        );
    }

    return { wrapper, getParameter, getMeasure };
}

// `useCatalogItemUpdate` mirrors the loaded item into its own state from an effect, so `item` and
// `status` do not settle in the same commit: for a fetched item `status` flips to "success" one
// commit before `item` follows, and for an item taken straight from `objectDefinition` it is the
// other way round. `waitFor` resolves on whichever commit satisfied it and only lets the other one
// land through its trailing `setTimeout(0)` drain, which under load loses the race with React's
// passive-effect flush — that was the flake. So every wait below gates on BOTH, and never asserts
// on hook state it has not waited for.

describe("useCatalogItemUpdate – objectDefinition resync", () => {
    it("item updates immediately when parent provides a newer loaded objectDefinition with the same identity", async () => {
        const { wrapper, getParameter } = createWrapper();

        const { result, rerender } = renderHook(
            ({ objectDefinition }: { objectDefinition: ICatalogItem | null }) =>
                useCatalogItemUpdate({ currentUser: null, objectDefinition }),
            { initialProps: { objectDefinition: itemA }, wrapper },
        );

        // An already-loaded objectDefinition is reused as-is; nothing is fetched.
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(itemA);
        });
        expect(getParameter).not.toHaveBeenCalled();

        // Simulate Main calling setItemOpened(itemB) after a dialog save. useCatalogItemLoad does
        // not re-run (same id/type/filled, so its deps are unchanged) and keeps returning itemA,
        // but the objectDefinition effect should sync item to itemB immediately.
        rerender({ objectDefinition: itemB });

        expect(result.current.item).toEqual(itemB);
    });

    it("item is not overwritten with a non-loaded ref passed as objectDefinition", async () => {
        const { wrapper } = createWrapper();

        const { result, rerender } = renderHook(
            ({ objectDefinition }: { objectDefinition: ICatalogItem | ICatalogItemRef | null }) =>
                useCatalogItemUpdate({ currentUser: null, objectDefinition }),
            { initialProps: { objectDefinition: itemA as ICatalogItem | ICatalogItemRef }, wrapper },
        );

        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(itemA);
        });

        // A bare ref has no title, so isCatalogItemLoaded() is false and the objectDefinition
        // effect must leave item alone; the hook loads the full item from the backend instead.
        const ref: ICatalogItemRef = { identifier: itemA.identifier, type: itemA.type };
        rerender({ objectDefinition: ref });

        expect(result.current.item).not.toEqual(ref);
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(itemA);
        });
    });
});

describe("useCatalogItemUpdate – applyItemUpdate / applyItemDelete", () => {
    it("applyItemUpdate syncs local item and forwards to onUpdate", async () => {
        const { wrapper } = createWrapper();
        const onUpdate = vi.fn();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: itemA.identifier,
                    objectType: itemA.type,
                    onUpdate,
                }),
            { wrapper },
        );

        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(itemA);
        });

        act(() => {
            result.current.applyItemUpdate(itemB);
        });

        expect(result.current.item).toEqual(itemB);
        expect(onUpdate).toHaveBeenCalledWith(itemB);
    });

    it("applyItemUpdate keeps the metric's permissions the update response cannot return", async () => {
        const { wrapper } = createWrapper();
        const onUpdate = vi.fn();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectDefinition: measureWithPermissions,
                    onUpdate,
                }),
            { wrapper },
        );

        // the load settles the item once more, so acting sooner would race it
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(measureWithPermissions);
        });

        const saved: ICatalogItemMeasure = { ...measureWithPermissions, title: "Metric B" };
        delete saved.permissions;

        act(() => {
            result.current.applyItemUpdate(saved);
        });

        const expected = { ...saved, permissions: measureWithPermissions.permissions };
        expect(result.current.item).toEqual(expected);
        expect(onUpdate).toHaveBeenCalledWith(expected);
    });

    it("applyItemUpdate keeps the visualization's permissions the update response cannot return", async () => {
        const { wrapper } = createWrapper();
        const onUpdate = vi.fn();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectDefinition: insightWithPermissions,
                    onUpdate,
                }),
            { wrapper },
        );

        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(insightWithPermissions);
        });

        const saved: ICatalogItemInsight = { ...insightWithPermissions, title: "Revenue by country" };
        delete saved.permissions;

        act(() => {
            result.current.applyItemUpdate(saved);
        });

        const expected = { ...saved, permissions: insightWithPermissions.permissions };
        expect(result.current.item).toEqual(expected);
        expect(onUpdate).toHaveBeenCalledWith(expected);
    });

    it("applyItemUpdate prefers the permissions the update did return", async () => {
        const { wrapper } = createWrapper();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectDefinition: measureWithPermissions,
                }),
            { wrapper },
        );

        // the load settles the item once more, so acting sooner would race it
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(measureWithPermissions);
        });

        const saved: ICatalogItemMeasure = { ...measureWithPermissions, permissions: ["VIEW"] };
        act(() => {
            result.current.applyItemUpdate(saved);
        });

        expect(result.current.item).toEqual(saved);
    });

    it("applyItemDelete clears local item and forwards to onDelete", async () => {
        const { wrapper } = createWrapper();
        const onDelete = vi.fn();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: itemA.identifier,
                    objectType: itemA.type,
                    onDelete,
                }),
            { wrapper },
        );

        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(itemA);
        });

        const ref: ICatalogItemRef = { identifier: itemA.identifier, type: itemA.type };
        act(() => {
            result.current.applyItemDelete(ref);
        });

        expect(result.current.item).toBeNull();
        expect(onDelete).toHaveBeenCalledWith(ref);
    });
});

describe("useCatalogItemUpdate – a supplied metric that carries no permissions", () => {
    const measureWithoutPermissions: ICatalogItemMeasure = {
        ...measureWithPermissions,
        permissions: undefined,
    };

    /** The same metric as the backend returns it, with the permissions only a fetch can bring. */
    const measureEntity = {
        type: "measure",
        id: measureWithPermissions.identifier,
        ref: idRef(measureWithPermissions.identifier, "measure"),
        title: measureWithPermissions.title,
        description: measureWithPermissions.description,
        tags: [],
        format: "",
        expression: "SELECT 1",
        permissions: ["EDIT"],
        production: true,
        deprecated: false,
        unlisted: false,
    };

    it("fetches it for its permissions when they are enabled", async () => {
        const { wrapper, getMeasure } = createWrapper(undefined, {
            getMeasure: vi.fn().mockResolvedValue(measureEntity),
            enableMetricPermissions: true,
        });

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectDefinition: measureWithoutPermissions,
                }),
            { wrapper },
        );

        // the supplied metric stays the item until the fetch lands, so wait for the fetched one
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toMatchObject({ permissions: ["EDIT"] });
        });

        expect(getMeasure).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ loadPermissions: true }),
        );
    });

    it("is reused as it is when they are disabled", async () => {
        const { wrapper, getMeasure } = createWrapper(undefined, { enableMetricPermissions: false });

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectDefinition: measureWithoutPermissions,
                }),
            { wrapper },
        );

        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(measureWithoutPermissions);
        });

        expect(getMeasure).not.toHaveBeenCalled();
    });
});

const measureEntity = {
    type: "measure" as const,
    ref: idRef("measure.id", "measure"),
    id: "measure.id",
    title: "Measure A",
    description: "",
    expression: "SELECT 1",
    format: "#,##0",
    tags: [],
    isLocked: false,
};

function createMeasureWrapper(
    getMeasure = vi.fn().mockResolvedValue(measureEntity),
    updateMeasure = vi.fn().mockResolvedValue(measureEntity),
    updateMeasureMeta = vi.fn().mockResolvedValue(measureEntity),
) {
    const backend = {
        workspace: () => ({
            measures: () => ({ getMeasure, updateMeasure, updateMeasureMeta }),
        }),
    } as unknown as IAnalyticalBackend;

    // the load hook reads feature flags off the permissions context
    const permissionsState = {
        status: "success",
        result: { settings: { enableMetricPermissions: false } },
    } as PermissionsState;

    function wrapper({ children }: PropsWithChildren) {
        return createElement(
            BackendProvider,
            { backend },
            createElement(
                WorkspaceProvider,
                { workspace: "test-workspace" },
                createElement(PermissionsProvider, { permissionsState }, children),
            ),
        );
    }

    return { wrapper, getMeasure, updateMeasure, updateMeasureMeta };
}

describe("useCatalogItemUpdate – updateItemConditionalFormatting", () => {
    const rule: ISemanticConditionalFormatting = {
        conditions: [
            {
                id: "c1",
                operator: "GREATER_THAN",
                value: { kind: "literal", value: 100 },
                format: { scope: "cell", color: "#ff0000" },
            },
        ],
    };

    it("applies the change optimistically, then persists it via a partial updateMeasureMeta patch (not the full updateMeasure round trip, which would clobber the backend's own enabled/disabled state)", async () => {
        const { wrapper, updateMeasure, updateMeasureMeta } = createMeasureWrapper();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: "measure.id",
                    objectType: "measure",
                }),
            { wrapper },
        );

        // updateItemConditionalFormatting is a no-op until `item` holds the loaded metric
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toMatchObject({ identifier: "measure.id" });
        });

        act(() => {
            result.current.updateItemConditionalFormatting(rule);
        });

        // Optimistic: local state reflects the change before the persist promise settles.
        expect(result.current.item).toMatchObject({ conditionalFormatting: rule });

        await waitFor(() => {
            expect(updateMeasureMeta).toHaveBeenCalledWith(
                expect.objectContaining({ conditionalFormatting: rule }),
            );
        });
        expect(updateMeasure).not.toHaveBeenCalled();
    });

    it("clears the rule via an explicit null, not undefined (omitting the key would mean 'leave the backend value untouched')", async () => {
        const { wrapper, updateMeasureMeta } = createMeasureWrapper();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: "measure.id",
                    objectType: "measure",
                }),
            { wrapper },
        );

        // updateItemConditionalFormatting is a no-op until `item` holds the loaded metric
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toMatchObject({ identifier: "measure.id" });
        });

        act(() => {
            result.current.updateItemConditionalFormatting(rule);
        });
        await waitFor(() => {
            expect(updateMeasureMeta).toHaveBeenCalledTimes(1);
        });

        act(() => {
            result.current.updateItemConditionalFormatting(undefined);
        });
        await waitFor(() => {
            expect(updateMeasureMeta).toHaveBeenLastCalledWith(
                expect.objectContaining({ conditionalFormatting: null }),
            );
        });
    });

    it("reverts to the prior value and reports the error when persisting fails", async () => {
        const updateMeasureMeta = vi.fn().mockRejectedValue(new Error("boom"));
        const { wrapper } = createMeasureWrapper(undefined, undefined, updateMeasureMeta);
        const onError = vi.fn();

        const { result } = renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: "measure.id",
                    objectType: "measure",
                    onError,
                }),
            { wrapper },
        );

        // updateItemConditionalFormatting is a no-op until `item` holds the loaded metric
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toMatchObject({ identifier: "measure.id" });
        });
        const itemBeforeEdit = result.current.item;

        act(() => {
            result.current.updateItemConditionalFormatting(rule);
        });
        expect(result.current.item).toMatchObject({ conditionalFormatting: rule });

        await waitFor(() => {
            expect(onError).toHaveBeenCalled();
        });
        expect(result.current.item).toEqual(itemBeforeEdit);
    });
});

const labelEntity = createLabel("label.name", "Region Name");

const attributeEntity = {
    type: "attribute" as const,
    ref: idRef("attribute.id", "attribute"),
    id: "attribute.id",
    title: "Region",
    description: "",
    tags: [],
    isLocked: false,
    displayForms: [labelEntity],
};

function createAttributeWrapper(
    getAttribute = vi.fn().mockResolvedValue(attributeEntity),
    updateAttributeDisplayFormMeta = vi.fn().mockResolvedValue(labelEntity),
) {
    const backend = {
        workspace: () => ({
            attributes: () => ({ getAttribute, updateAttributeDisplayFormMeta }),
        }),
    } as unknown as IAnalyticalBackend;

    // the load hook reads feature flags off the permissions context
    const permissionsState = {
        status: "success",
        result: { settings: { enableMetricPermissions: false } },
    } as PermissionsState;

    function wrapper({ children }: PropsWithChildren) {
        return createElement(
            BackendProvider,
            { backend },
            createElement(
                WorkspaceProvider,
                { workspace: "test-workspace" },
                createElement(PermissionsProvider, { permissionsState }, children),
            ),
        );
    }

    return { wrapper, getAttribute, updateAttributeDisplayFormMeta };
}

describe("useCatalogItemUpdate – updateItemLabelConditionalFormatting", () => {
    const rule: ISemanticConditionalFormatting = {
        conditions: [
            {
                id: "c1",
                operator: "EQUAL_TO",
                value: { kind: "literal", value: "East" },
                format: { scope: "cell", color: "#ff0000" },
            },
        ],
    };

    function renderAttributeHook(
        wrapper: ({ children }: PropsWithChildren) => ReturnType<typeof createElement>,
        onError?: () => void,
    ) {
        return renderHook(
            () =>
                useCatalogItemUpdate({
                    currentUser: null,
                    objectId: "attribute.id",
                    objectType: "attribute",
                    onError,
                }),
            { wrapper },
        );
    }

    it("applies the change to the label optimistically, then persists it via a partial updateAttributeDisplayFormMeta patch", async () => {
        const { wrapper, updateAttributeDisplayFormMeta } = createAttributeWrapper();
        const { result } = renderAttributeHook(wrapper);

        await waitFor(() => {
            expect(result.current.status).toBe("success");
        });

        act(() => {
            result.current.updateItemLabelConditionalFormatting(labelEntity.ref, rule);
        });

        expect(result.current.item).toMatchObject({
            labels: [{ id: "label.name", conditionalFormatting: rule }],
        });
        // Only the label was patched; the attribute's own audit fields stay as loaded.
        expect(result.current.item?.updatedAt).toBeNull();

        await waitFor(() => {
            expect(updateAttributeDisplayFormMeta).toHaveBeenCalledWith(
                expect.objectContaining({ ref: labelEntity.ref, conditionalFormatting: rule }),
            );
        });
    });

    it("clears the label's rule via an explicit null, not undefined", async () => {
        const { wrapper, updateAttributeDisplayFormMeta } = createAttributeWrapper();
        const { result } = renderAttributeHook(wrapper);

        await waitFor(() => {
            expect(result.current.status).toBe("success");
        });

        act(() => {
            result.current.updateItemLabelConditionalFormatting(labelEntity.ref, rule);
        });
        await waitFor(() => {
            expect(updateAttributeDisplayFormMeta).toHaveBeenCalledTimes(1);
        });

        act(() => {
            result.current.updateItemLabelConditionalFormatting(labelEntity.ref, undefined);
        });
        await waitFor(() => {
            expect(updateAttributeDisplayFormMeta).toHaveBeenLastCalledWith(
                expect.objectContaining({ conditionalFormatting: null }),
            );
        });
    });

    it("ignores a label the attribute does not have", async () => {
        const { wrapper, updateAttributeDisplayFormMeta } = createAttributeWrapper();
        const { result } = renderAttributeHook(wrapper);

        await waitFor(() => {
            expect(result.current.status).toBe("success");
        });

        act(() => {
            result.current.updateItemLabelConditionalFormatting(idRef("label.other", "displayForm"), rule);
        });

        expect(updateAttributeDisplayFormMeta).not.toHaveBeenCalled();
    });

    it("reverts the label and reports the error when persisting fails", async () => {
        const updateAttributeDisplayFormMeta = vi.fn().mockRejectedValue(new Error("boom"));
        const { wrapper } = createAttributeWrapper(undefined, updateAttributeDisplayFormMeta);
        const onError = vi.fn();
        const { result } = renderAttributeHook(wrapper, onError);

        await waitFor(() => {
            expect(result.current.status).toBe("success");
        });
        const itemBeforeEdit = result.current.item;

        act(() => {
            result.current.updateItemLabelConditionalFormatting(labelEntity.ref, rule);
        });
        expect(result.current.item).toMatchObject({ labels: [{ conditionalFormatting: rule }] });

        await waitFor(() => {
            expect(onError).toHaveBeenCalled();
        });
        expect(result.current.item).toEqual(itemBeforeEdit);
    });
});

describe("useCatalogItemUpdate – document", () => {
    const documentItem: ICatalogItem = {
        type: "document",
        identifier: "doc.id",
        title: "Northwind",
        description: "Sales",
        tags: ["sales"],
        createdBy: "",
        updatedBy: "",
        createdAt: null,
        updatedAt: null,
        isLocked: false,
        isEditable: true,
    };

    function documentWrapper(updateDocumentMeta: ReturnType<typeof vi.fn>) {
        const backend = {
            workspace: () => ({ publisherV2: () => ({ updateDocumentMeta }) }),
        } as unknown as IAnalyticalBackend;
        const permissionsState = { status: "success", result: { settings: {} } } as PermissionsState;
        return ({ children }: PropsWithChildren) =>
            createElement(
                BackendProvider,
                { backend },
                createElement(
                    WorkspaceProvider,
                    { workspace: "test-workspace" },
                    createElement(PermissionsProvider, { permissionsState }, children),
                ),
            );
    }

    function deferred() {
        let reject!: (error: Error) => void;
        const promise = new Promise((_, rej) => {
            reject = rej;
        });
        return { promise, reject };
    }

    it("keeps the newly opened item and restores the previous one's row when its save fails", async () => {
        const otherDocument = { ...documentItem, identifier: "doc.other", title: "Other" };
        const titleSave = deferred();
        const updateDocumentMeta = vi.fn().mockReturnValueOnce(titleSave.promise);
        const onUpdate = vi.fn();
        const onError = vi.fn();
        const { result, rerender } = renderHook(
            ({ objectDefinition }: { objectDefinition: ICatalogItem }) =>
                useCatalogItemUpdate({ currentUser: null, objectDefinition, onUpdate, onError }),
            {
                initialProps: { objectDefinition: documentItem },
                wrapper: documentWrapper(updateDocumentMeta),
            },
        );
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(documentItem);
        });

        act(() => result.current.updateItemTitle("Renamed"));
        rerender({ objectDefinition: otherDocument });
        // Let the other document finish loading, so the revert is the last write to the open item.
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(result.current.item).toEqual(otherDocument);
        onUpdate.mockClear();
        await act(async () => titleSave.reject(new Error("title failed")));

        expect(onError).toHaveBeenCalled();
        expect(result.current.item).toEqual(otherDocument);
        expect(onUpdate).toHaveBeenCalledExactlyOnceWith(documentItem);
    });

    it("saves only the field the user changed", async () => {
        const updateDocumentMeta = vi.fn().mockResolvedValue({});
        const backend = {
            workspace: () => ({ publisherV2: () => ({ updateDocumentMeta }) }),
        } as unknown as IAnalyticalBackend;
        const permissionsState = { status: "success", result: { settings: {} } } as PermissionsState;
        const wrapper = ({ children }: PropsWithChildren) =>
            createElement(
                BackendProvider,
                { backend },
                createElement(
                    WorkspaceProvider,
                    { workspace: "test-workspace" },
                    createElement(PermissionsProvider, { permissionsState }, children),
                ),
            );

        const { result } = renderHook(
            () => useCatalogItemUpdate({ currentUser: null, objectDefinition: documentItem }),
            { wrapper },
        );
        await waitFor(() => {
            expect(result.current.status).toBe("success");
            expect(result.current.item).toEqual(documentItem);
        });

        act(() => result.current.updateItemTags(["sales", "finance"]));

        expect(updateDocumentMeta).toHaveBeenCalledWith({
            ref: idRef("doc.id", "document"),
            title: undefined,
            description: undefined,
            tags: ["sales", "finance"],
        });
    });
});
