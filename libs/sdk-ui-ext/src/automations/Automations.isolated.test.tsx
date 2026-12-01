// (C) 2026 GoodData Corporation

import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend, type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";

import { Automations } from "./Automations.js";
import { type IAutomationsProps } from "./types.js";

const service = vi.hoisted(() => ({
    promiseGetAutomationsQuery: () => Promise.resolve({ items: [], totalCount: 0 }),
    promiseGetCurrentUser: () => Promise.resolve({ login: "user" }),
    promiseCanManageWorkspace: () => Promise.resolve(undefined),
    promiseGetUsers: () => Promise.resolve([]),
    promiseGetDashboards: () => Promise.resolve([]),
    promiseGetWorkspaces: () => Promise.resolve([]),
}));

vi.mock("./useAutomationService.js", () => ({ useAutomationService: () => service }));

type Settings = Partial<IUserWorkspaceSettings>;

const renderList = async (props: Partial<IAutomationsProps> = {}) => {
    let loadSettings: (settings: Settings) => void = () => {};
    const settings = new Promise<Settings>((resolve) => {
        loadSettings = resolve;
    });
    const backend = {
        workspace: () => ({ settings: () => ({ getSettingsForCurrentUser: () => settings }) }),
    } as unknown as IAnalyticalBackend;

    render(<Automations backend={backend} scope="workspace" workspace="workspace" {...props} />);
    await act(async () => {});

    return { loadSettings };
};

const headers = () => screen.queryAllByRole("columnheader").map((header) => header.textContent);

describe("Automations columns", () => {
    it("shows the schedules of a workspace only once the settings say which columns they have", async () => {
        const { loadSettings } = await renderList();

        expect(headers()).toEqual([]);

        loadSettings({ enableScheduledExportMultipleAttachments: true });

        await waitFor(() => expect(headers()).toContain("Attachments"));
        expect(headers()).not.toContain("Dashboard");
    });

    it("keeps the dashboard column while the feature is off", async () => {
        const { loadSettings } = await renderList();

        loadSettings({});

        await waitFor(() => expect(headers()).toContain("Dashboard"));
        expect(headers()).not.toContain("Attachments");
    });

    it("shows columns given by the caller without waiting for the settings", async () => {
        await renderList({ selectedColumnDefinitions: [{ name: "title" }, { name: "dashboard" }] });

        expect(headers()).toEqual(expect.arrayContaining(["Name", "Dashboard"]));
    });

    it("shows the alerts of a workspace without waiting for the settings", async () => {
        await renderList({ type: "alert" });

        expect(headers()).toContain("Dashboard");
    });
});
