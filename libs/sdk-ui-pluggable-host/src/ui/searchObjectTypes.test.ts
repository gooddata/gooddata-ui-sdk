// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type PluggableApplicationRegistryItem } from "@gooddata/sdk-model";
import { DefaultApplicationId, type IEffectiveSettings } from "@gooddata/sdk-pluggable-application-model";

import { canSearchDocuments, canSearchParameters, getSearchObjectTypes } from "./searchObjectTypes.js";

const DOCUMENT_FLAGS = {
    enableBusinessBriefingReportsApp: true,
    enablePublisherV2: true,
};

describe("canSearchDocuments", () => {
    it("is true when all document flags are on", () => {
        expect(canSearchDocuments(DOCUMENT_FLAGS as IEffectiveSettings)).toBe(true);
    });

    it.each([
        ["reports app off", { ...DOCUMENT_FLAGS, enableBusinessBriefingReportsApp: false }],
        ["publisher v2 off", { ...DOCUMENT_FLAGS, enablePublisherV2: false }],
        ["no flags", {}],
    ])("is false when %s", (_, settings) => {
        expect(canSearchDocuments(settings as IEffectiveSettings)).toBe(false);
    });
});

const PARAMETER_FLAGS = { enableParameters: true };

function workspaceApp(id: string): PluggableApplicationRegistryItem {
    return {
        apiVersion: "1.0",
        id,
        applicationScope: "workspace",
        menuOrder: 1,
        title: id,
        local: { routeBase: `/${id}` },
    };
}

const WITH_CATALOG = [workspaceApp("dashboards"), workspaceApp(DefaultApplicationId.WORKSPACE_CATALOG)];

describe("canSearchParameters", () => {
    it("is true when the flags are on and the catalog app is available", () => {
        expect(canSearchParameters(PARAMETER_FLAGS, WITH_CATALOG)).toBe(true);
    });

    it("is false when the catalog app is not available", () => {
        expect(canSearchParameters(PARAMETER_FLAGS, [workspaceApp("dashboards")])).toBe(false);
    });

    it.each([
        ["parameters off", { enableParameters: false }],
        ["no flags", {}],
    ])("is false when %s", (_, settings) => {
        expect(canSearchParameters(settings, WITH_CATALOG)).toBe(false);
    });
});

const NO_EXTRAS = { canManage: false, includeDocuments: false, includeParameters: false };

describe("getSearchObjectTypes", () => {
    it("returns dashboards and visualizations by default", () => {
        expect(getSearchObjectTypes(NO_EXTRAS)).toEqual(["dashboard", "visualization"]);
    });

    it("adds metrics for users who can manage the workspace", () => {
        expect(getSearchObjectTypes({ ...NO_EXTRAS, canManage: true })).toEqual([
            "dashboard",
            "visualization",
            "metric",
        ]);
    });

    it("adds documents when document search is enabled", () => {
        expect(getSearchObjectTypes({ ...NO_EXTRAS, includeDocuments: true })).toEqual([
            "dashboard",
            "visualization",
            "document",
        ]);
    });

    it("adds parameters when parameter search is enabled", () => {
        expect(getSearchObjectTypes({ ...NO_EXTRAS, includeParameters: true })).toEqual([
            "dashboard",
            "visualization",
            "parameter",
        ]);
    });
});
