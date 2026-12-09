// (C) 2026 GoodData Corporation

import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type AutomationOrganizationViewControllerApiGetAllAutomationsWorkspaceAutomationsRequest } from "@gooddata/api-client-tiger/endpoints/entitiesObjects";

import { OrganizationAutomationsQuery } from "./automationsQuery.js";

const { getAllAutomations } = vi.hoisted(() => ({
    getAllAutomations:
        vi.fn<
            (
                axios: unknown,
                basePath: string,
                request: AutomationOrganizationViewControllerApiGetAllAutomationsWorkspaceAutomationsRequest,
            ) => Promise<unknown>
        >(),
}));

vi.mock("@gooddata/api-client-tiger/endpoints/entitiesObjects", () => ({
    AutomationOrganizationViewControllerApi_GetAllAutomationsWorkspaceAutomations: getAllAutomations,
}));

function createQuery() {
    const client = { basePath: "", setApiToken: () => undefined, axios: axios.create() };
    return new OrganizationAutomationsQuery((call) =>
        call(client, { getPrincipal: async () => ({ userId: "user" }) }),
    );
}

const requestedFilter = () => getAllAutomations.mock.calls[0][2].filter;

describe("OrganizationAutomationsQuery", () => {
    beforeEach(() => {
        getAllAutomations.mockReset();
        getAllAutomations.mockResolvedValue({
            data: { data: [], included: [], meta: { page: { totalElements: 0 } } },
        });
    });

    it("asks only for the automations of one notification channel", async () => {
        await createQuery().withNotificationChannel("channel-id").query();

        expect(requestedFilter()).toBe("notificationChannel.id=='channel-id'");
    });

    it("combines the notification channel with the other filters", async () => {
        await createQuery().withWorkspace("workspace-id").withNotificationChannel("channel-id").query();

        expect(requestedFilter()).toBe("workspace.id=='workspace-id';notificationChannel.id=='channel-id'");
    });

    it("asks for every automation when no notification channel is given", async () => {
        await createQuery().query();

        expect(requestedFilter()).toBeUndefined();
    });

    it("counts the automations of the channel a reused query asks for", async () => {
        const counts: Record<string, number> = {
            "notificationChannel.id=='channel-a'": 12,
            "notificationChannel.id=='channel-b'": 3,
        };
        getAllAutomations.mockImplementation(async (_axios, _basePath, request) => ({
            data: {
                data: [],
                included: [],
                // The backend sends the count only when asked for it.
                ...(request.metaInclude
                    ? { meta: { page: { totalElements: counts[request.filter ?? ""] } } }
                    : {}),
            },
        }));
        const query = createQuery();

        await query.withNotificationChannel("channel-a").query();
        const result = await query.withNotificationChannel("channel-b").query();

        expect(result.totalCount).toBe(3);
    });
});
