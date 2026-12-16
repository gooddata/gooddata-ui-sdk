// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as entitiesApi from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import * as layoutApi from "@gooddata/api-client-tiger/endpoints/layout";
import { type IDeclarativeLogicalModel } from "@gooddata/sdk-model";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceLogicalModelService } from "./index.js";

vi.mock("@gooddata/api-client-tiger/endpoints/entitiesObjects", () => ({
    EntitiesApi_GetAllEntitiesFiscalCalendars: vi.fn(),
}));

vi.mock("@gooddata/api-client-tiger/endpoints/layout", () => ({
    LayoutApi_GetLogicalModel: vi.fn(),
    LayoutApi_SetLogicalModel: vi.fn(),
}));

const model: IDeclarativeLogicalModel = {
    datasets: [
        {
            id: "orders",
            title: "Orders",
            grain: [{ id: "order_id", type: "attribute" }],
            references: [],
            attributes: [{ id: "order_id", title: "Order ID", labels: [], sourceColumn: "order_id" }],
            dataSourceTableId: {
                dataSourceId: "pg",
                id: "orders",
                path: ["public", "orders"],
                type: "dataSource",
            },
        },
    ],
    dateInstances: [
        {
            id: "date",
            title: "Date",
            granularities: ["DAY"],
            granularitiesFormatting: { titleBase: "", titlePattern: "%titleBase - %granularityTitle" },
        },
    ],
};

describe("TigerWorkspaceLogicalModelService", () => {
    const mockAuthCall = vi.fn((callback) => callback({ axios: {}, basePath: "" }));
    let service: TigerWorkspaceLogicalModelService;

    beforeAll(() => {
        service = new TigerWorkspaceLogicalModelService(mockAuthCall as TigerAuthenticatedCallGuard, "ws");
    });

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("reads the model without the parents by default", async () => {
        vi.mocked(layoutApi.LayoutApi_GetLogicalModel).mockResolvedValue({
            data: { ldm: model },
        } as AxiosResponse);

        expect(await service.getDeclarativeModel()).toEqual(model);
        expect(layoutApi.LayoutApi_GetLogicalModel).toHaveBeenCalledWith({}, "", {
            workspaceId: "ws",
            includeParents: false,
        });
    });

    it("reads the model with the parents", async () => {
        vi.mocked(layoutApi.LayoutApi_GetLogicalModel).mockResolvedValue({ data: {} } as AxiosResponse);

        expect(await service.getDeclarativeModel({ includeParents: true })).toEqual({});
        expect(layoutApi.LayoutApi_GetLogicalModel).toHaveBeenCalledWith({}, "", {
            workspaceId: "ws",
            includeParents: true,
        });
    });

    it("writes the model", async () => {
        vi.mocked(layoutApi.LayoutApi_SetLogicalModel).mockResolvedValue({} as AxiosResponse);

        await service.setDeclarativeModel(model);

        expect(layoutApi.LayoutApi_SetLogicalModel).toHaveBeenCalledWith({}, "", {
            workspaceId: "ws",
            declarativeModel: { ldm: model },
        });
    });

    it("lists the calendars of the workspace and its parents with their ids", async () => {
        vi.mocked(entitiesApi.EntitiesApi_GetAllEntitiesFiscalCalendars).mockResolvedValue({
            data: {
                data: [
                    {
                        id: "retail_445",
                        type: "fiscalCalendar",
                        attributes: {
                            title: "Retail 4-4-5",
                            enabledGranularities: [{ granularity: "FISCAL_WEEK", prefix: "W" }],
                            definition: {
                                type: "custom",
                                dataSourceTables: { pg: { path: ["public", "calendar"], version: "v1" } },
                            },
                        },
                    },
                ],
            },
        } as AxiosResponse);

        await expect(service.getFiscalCalendars()).resolves.toEqual([
            {
                id: "retail_445",
                name: "Retail 4-4-5",
                enabledGranularities: [{ granularity: "FISCAL_WEEK", prefix: "W" }],
                definition: {
                    type: "custom",
                    dataSourceTables: { pg: { path: ["public", "calendar"], version: "v1" } },
                },
            },
        ]);
        expect(entitiesApi.EntitiesApi_GetAllEntitiesFiscalCalendars).toHaveBeenCalledWith(
            expect.anything(),
            expect.anything(),
            expect.objectContaining({ workspaceId: "ws", origin: "ALL" }),
            expect.anything(),
        );
    });

    it("reads all pages of calendars", async () => {
        const entity = (id: string) => ({
            id,
            type: "fiscalCalendar",
            attributes: {
                title: id,
                enabledGranularities: [{ granularity: "FISCAL_WEEK", prefix: "W" }],
                definition: { type: "custom", dataSourceTables: {} },
            },
        });
        const fullPage = Array.from({ length: 250 }, (_, i) => entity(`cal_${i}`));
        vi.mocked(entitiesApi.EntitiesApi_GetAllEntitiesFiscalCalendars)
            .mockResolvedValueOnce({ data: { data: fullPage } } as AxiosResponse)
            .mockResolvedValueOnce({ data: { data: [entity("last")] } } as AxiosResponse);

        const calendars = await service.getFiscalCalendars();

        expect(calendars).toHaveLength(251);
        expect(calendars[250].id).toBe("last");
        expect(entitiesApi.EntitiesApi_GetAllEntitiesFiscalCalendars).toHaveBeenCalledTimes(2);
    });
});
