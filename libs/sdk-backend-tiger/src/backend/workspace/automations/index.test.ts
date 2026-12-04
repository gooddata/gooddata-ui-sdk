// (C) 2026 GoodData Corporation

import { beforeEach, describe, expect, it, vi } from "vitest";

import { type JsonApiAutomationIn } from "@gooddata/api-client-tiger";
import {
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    idRef,
    newDefForItems,
    newMeasure,
} from "@gooddata/sdk-model";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceAutomationService } from "./index.js";

interface IRequest {
    method?: string;
    url?: string;
    data?: string;
}

// The raw export of an automation created through the API, without `metadata.widget`.
const storedRawExport = {
    requestPayload: {
        fileName: "Raw data",
        format: "CSV",
        execution: {
            attributes: [],
            filters: [],
            measures: [
                {
                    localIdentifier: "stored",
                    definition: { measure: { item: { identifier: { id: "stored", type: "metric" } } } },
                },
            ],
        },
        customOverride: { metrics: { stored: { title: "Stored title" } } },
    },
};

const storedAutomation = {
    id: "schedule",
    type: "automation",
    attributes: { title: "Schedule", rawExports: [storedRawExport] },
};

const request = vi.fn<(config: IRequest) => Promise<{ data: { data: typeof storedAutomation } }>>();

const authCall = ((call: (client: unknown) => unknown) =>
    call({ axios: { request }, basePath: "" })) as unknown as TigerAuthenticatedCallGuard;

const rawExport = (widget: string): IExportDefinitionMetadataObject => ({
    type: "exportDefinition",
    id: `raw-${widget}`,
    uri: `/raw-${widget}`,
    ref: idRef(`raw-${widget}`, "exportDefinition"),
    title: "Raw data",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    requestPayload: {
        type: "visualizationObject",
        fileName: "Raw data",
        format: "CSV_RAW",
        content: { visualizationObject: "", widget },
    },
});

const schedule = (...exportDefinitions: IExportDefinitionMetadataObject[]): IAutomationMetadataObject => ({
    type: "automation",
    id: "schedule",
    uri: "/schedule",
    ref: idRef("schedule", "automation"),
    title: "Schedule",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    exportDefinitions,
});

const execution = newDefForItems("workspace", [newMeasure(idRef("m1", "measure"), (m) => m.localId("m1"))]);

const sentRequests = () => request.mock.calls.map(([{ method, url }]) => `${method} ${url}`);

const sentAutomation = (): JsonApiAutomationIn => {
    const body = request.mock.calls[request.mock.calls.length - 1][0].data;
    return JSON.parse(body ?? "{}").data;
};

describe("TigerWorkspaceAutomationService", () => {
    const service = new TigerWorkspaceAutomationService(authCall, "workspace");

    beforeEach(() => {
        request.mockReset();
        request.mockResolvedValue({ data: { data: storedAutomation } });
    });

    it("keeps the stored raw export when an update gives it no execution", async () => {
        await service.updateAutomation(schedule(rawExport(""), rawExport("w1")), undefined, {
            w1: { execution },
        });

        expect(sentRequests()).toEqual([
            "GET /api/v1/entities/workspaces/workspace/automations/schedule",
            expect.stringMatching(/^PUT \/api\/v1\/entities\/workspaces\/workspace\/automations\/schedule/),
        ]);
        const [kept, prepared] = sentAutomation().attributes?.rawExports ?? [];
        expect(kept).toEqual(storedRawExport);
        expect(prepared.requestPayload.execution.measures.map((measure) => measure.localIdentifier)).toEqual([
            "m1",
        ]);
    });

    it("does not send back the data sampling of 100 % the API returns with a stored raw export", async () => {
        const returnedRawExport = {
            requestPayload: {
                ...storedRawExport.requestPayload,
                executionSettings: { dataSamplingPercentage: 100 },
            },
        };
        request.mockResolvedValue({
            data: {
                data: {
                    ...storedAutomation,
                    attributes: { title: "Schedule", rawExports: [returnedRawExport] },
                },
            },
        });

        await service.updateAutomation(schedule(rawExport("")));

        expect(sentAutomation().attributes?.rawExports).toEqual([
            { requestPayload: { ...storedRawExport.requestPayload, executionSettings: {} } },
        ]);
    });

    it("does not read the automation when every raw export has an execution", async () => {
        await service.updateAutomation(schedule(rawExport("w1")), undefined, { w1: { execution } });

        expect(sentRequests()).toEqual([
            expect.stringMatching(/^PUT \/api\/v1\/entities\/workspaces\/workspace\/automations\/schedule/),
        ]);
    });

    it("cannot create an automation with a raw export without an execution", async () => {
        await expect(service.createAutomation(schedule(rawExport("")))).rejects.toThrow(
            "Export definition must have a widget with execution",
        );
        expect(request).not.toHaveBeenCalled();
    });
});
