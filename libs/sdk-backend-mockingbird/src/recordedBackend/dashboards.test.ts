// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IDashboardDefinition, idRef, uriRef } from "@gooddata/sdk-model";

import { recordedBackend } from "./index.js";

const dashboardDefinition: IDashboardDefinition = {
    type: "IDashboard",
    title: "Test dashboard",
    description: "Dashboard description",
    shareStatus: "private",
    layout: { type: "IDashboardLayout", sections: [] },
    filterContext: { title: "", description: "", filters: [] },
};

describe("recorded dashboards creation", () => {
    it.each([idRef("supplied-id", "analyticalDashboard"), uriRef("/dashboards/supplied-id")])(
        "preserves supplied identity and stores the dashboard when generation is disabled (%j)",
        async (ref) => {
            const dashboards = recordedBackend({}).workspace("workspace").dashboards();
            const definition = {
                ...dashboardDefinition,
                ref,
                identifier: "supplied-id",
                uri: "/dashboards/supplied-id",
            } satisfies IDashboardDefinition;

            const result = await dashboards.createDashboard(definition, false);

            expect(result).toMatchObject(definition);
            expect(result).not.toBe(definition);
            expect(await dashboards.getDashboard(ref)).toEqual(result);
            expect(await dashboards.getDashboard(idRef(definition.identifier))).toEqual(result);
            expect(await dashboards.getDashboard(uriRef(definition.uri))).toEqual(result);

            const updated = await dashboards.updateDashboard(result, { ...definition, title: "Updated" });
            expect(updated).toMatchObject({ ref, identifier: definition.identifier, uri: definition.uri });
            expect((await dashboards.getDashboard(ref)).title).toBe("Updated");
            expect(definition.title).toBe("Test dashboard");
            expect(definition.filterContext).toEqual(dashboardDefinition.filterContext);
        },
    );

    it.each([undefined, true])("generates a new identity with generation set to %s", async (generateId) => {
        const dashboards = recordedBackend({}).workspace("workspace").dashboards();
        const definition = {
            ...dashboardDefinition,
            ref: idRef("supplied-id"),
            identifier: "supplied-id",
            uri: "/dashboards/supplied-id",
        } satisfies IDashboardDefinition;

        const result = await dashboards.createDashboard(definition, generateId);

        expect(result.identifier).toBeTruthy();
        expect(result.identifier).not.toBe(definition.identifier);
        expect(result.uri).toBe(result.identifier);
        expect(result.ref).toEqual(idRef(result.identifier));
        expect(await dashboards.getDashboard(result.ref)).toEqual(result);
        expect(definition.ref).toEqual(idRef("supplied-id"));
    });

    it("keeps default creation and filter context identity generation working", async () => {
        const dashboards = recordedBackend({}).workspace("workspace").dashboards();

        const result = await dashboards.createDashboard(dashboardDefinition);

        expect(result.identifier).toBeTruthy();
        expect(result.ref).toEqual(idRef(result.identifier));
        expect(result.uri).toBe(result.identifier);
        expect(result.created).toBe("2021-01-01 01:01:00");
        expect(result.updated).toBe("2021-01-01 01:01:00");
        expect(result.filterContext).toMatchObject({
            filters: [],
            identifier: expect.any(String),
            uri: expect.any(String),
            ref: expect.any(Object),
        });
        expect(await dashboards.getDashboard(result.ref)).toEqual(result);
        expect(dashboardDefinition.filterContext).toEqual({ title: "", description: "", filters: [] });
    });

    it("still rejects updates with different refs", async () => {
        const dashboards = recordedBackend({}).workspace("workspace").dashboards();
        const dashboard = await dashboards.createDashboard(dashboardDefinition);

        await expect(
            dashboards.updateDashboard(dashboard, { ...dashboardDefinition, ref: idRef("different-id") }),
        ).rejects.toThrow("Cannot update dashboard with different refs!");
    });
});
