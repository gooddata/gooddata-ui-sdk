// (C) 2026 GoodData Corporation

import axios from "axios";
import { describe, expect, it } from "vitest";

import { TigerWorkspaceCatalogCollectionsService } from "./catalogCollections.js";

function createService() {
    const requestUrls: string[] = [];
    const client = {
        basePath: "https://backend.example",
        setApiToken: () => undefined,
        axios: axios.create({
            adapter: async (config) => {
                requestUrls.push(config.url ?? "");
                return {
                    data: { activeCollection: null, availableCollections: [] },
                    status: 200,
                    statusText: "OK",
                    headers: {},
                    config,
                };
            },
        }),
    };
    return {
        service: new TigerWorkspaceCatalogCollectionsService(
            (call) => call(client, { getPrincipal: async () => ({ userId: "user" }) }),
            "workspace",
        ),
        requestUrls,
    };
}

describe("TigerWorkspaceCatalogCollectionsService", () => {
    it("sends the tiger type names as objectTypes and the surface", async () => {
        const { service, requestUrls } = createService();

        await service.resolveCollection(["attribute", "measure", "analyticalDashboard"], {
            surface: "dashboardNavigation",
        });

        const url = new URL(requestUrls[0]);
        expect(url.pathname).toBe("/api/v1/actions/workspaces/workspace/catalogCollections/resolve");
        expect(url.searchParams.get("objectTypes")).toBe("attribute,metric,analyticalDashboard");
        expect(url.searchParams.get("surface")).toBe("dashboardNavigation");
    });

    it("sends no surface when the caller gives none", async () => {
        const { service, requestUrls } = createService();

        await service.resolveCollection(["fact"]);

        expect(new URL(requestUrls[0]).searchParams.has("surface")).toBe(false);
    });
});
