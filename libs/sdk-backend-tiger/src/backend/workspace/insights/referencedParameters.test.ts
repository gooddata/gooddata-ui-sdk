// (C) 2026 GoodData Corporation

import { create } from "axios";
import { describe, expect, it, vi } from "vitest";

import { type ITigerClientBase } from "@gooddata/api-client-tiger";
import { idRef } from "@gooddata/sdk-model";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceInsights } from "./index.js";

const insightDocument = {
    data: {
        id: "insight",
        type: "visualizationObject",
        attributes: {
            title: "Insight",
            content: {
                version: "2",
                visualizationUrl: "local:table",
                buckets: [],
                filters: [],
                sorts: [],
                properties: {},
            },
        },
    },
    included: [
        {
            id: "discount",
            type: "parameter",
            attributes: { title: "Discount", definition: { type: "NUMBER", defaultValue: 5 } },
        },
        {
            id: "asOf",
            type: "parameter",
            attributes: { title: "As of", definition: { type: "DATE", defaultValue: "2026-01-01" } },
        },
    ],
};

describe("TigerWorkspaceInsights referenced parameters", () => {
    it("skips a referenced parameter of a type unknown to this SDK and warns", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const client: ITigerClientBase = {
            basePath: "",
            setApiToken: () => undefined,
            axios: create({
                adapter: async (config) => ({
                    data: insightDocument,
                    status: 200,
                    statusText: "OK",
                    headers: {},
                    config,
                }),
            }),
        };
        const authCall: TigerAuthenticatedCallGuard = (call) =>
            call(client, { getPrincipal: async () => ({ userId: "user" }) });

        const insight = await new TigerWorkspaceInsights(authCall, "workspace").getInsight(
            idRef("insight", "insight"),
            { loadParameters: true },
        );

        expect(insight.insight.referencedParameters?.map((parameter) => parameter.id)).toEqual(["discount"]);
        expect(warn).toHaveBeenCalledOnce();
        expect(warn).toHaveBeenCalledWith(expect.any(String), "asOf", expect.any(Error));
    });
});
