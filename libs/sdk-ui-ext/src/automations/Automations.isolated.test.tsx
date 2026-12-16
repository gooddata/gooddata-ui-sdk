// (C) 2026 GoodData Corporation

import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend, type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import {
    type IAutomationMetadataObject,
    type NotificationChannelDestinationType,
    idRef,
} from "@gooddata/sdk-model";

import { Automations } from "./Automations.js";
import { type IAutomationsProps } from "./types.js";

const listed = vi.hoisted((): { automations: IAutomationMetadataObject[] } => ({ automations: [] }));

const permissions = vi.hoisted(() => ({ canManageProject: undefined as boolean | undefined }));

const service = vi.hoisted(() => ({
    promiseGetAutomationsQuery: () =>
        Promise.resolve({ items: listed.automations, totalCount: listed.automations.length }),
    promiseGetCurrentUser: () => Promise.resolve({ login: "user", email: "user@example.com" }),
    promiseCanManageWorkspace: () => Promise.resolve({ canManageProject: permissions.canManageProject }),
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

describe("Automations by destination", () => {
    afterEach(() => {
        listed.automations = [];
        permissions.canManageProject = undefined;
    });

    const schedule = (
        title: string,
        notificationChannelDestinationType: NotificationChannelDestinationType,
    ): IAutomationMetadataObject => ({
        type: "automation",
        id: title,
        uri: title,
        ref: idRef(title, "automation"),
        title,
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        state: "ACTIVE",
        dashboard: { id: "dashboard", title: "Placeholder dashboard" },
        createdBy: { ref: idRef("user", "user"), login: "user", email: "user@example.com" },
        recipients: [{ type: "user", id: "user", name: "Placeholder User", email: "user@example.com" }],
        notificationChannelDestinationType,
    });

    const s3Schedule = schedule("Bucket schedule", "s3");
    const emailSchedule = schedule("Email schedule", "smtp");

    const renderSchedules = async () => {
        listed.automations = [s3Schedule, emailSchedule];
        const { loadSettings } = await renderList();
        loadSettings({});
        await screen.findByText(emailSchedule.title);
    };

    const rowMenuItems = async (title: string) => {
        await userEvent.click(screen.getByRole("button", { name: `Actions for ${title}` }));
        const items = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
        await userEvent.keyboard("{Escape}");
        return items;
    };

    const bulkMenuItems = async (titles: string[]) => {
        for (const title of titles) {
            await userEvent.click(
                screen.getByRole("checkbox", { name: `Select scheduled export: ${title}` }),
            );
        }
        await userEvent.click(screen.getByRole("button", { name: "Choose an action..." }));
        return within(await screen.findByRole("menu"))
            .getAllByRole("menuitem")
            .map((item) => item.textContent);
    };

    const recipientsCell = (title: string) => {
        const column = headers().indexOf("Recipients");
        return within(screen.getByRole("row", { name: title })).getAllByRole("gridcell")[column].textContent;
    };

    it("leaves the recipient count of schedules to an Amazon S3 destination empty", async () => {
        // a new S3 schedule is saved without recipients, an older one has its creator as the only one
        const newS3Schedule = { ...schedule("New bucket schedule", "s3"), recipients: [] };
        listed.automations = [newS3Schedule, s3Schedule, emailSchedule];
        const { loadSettings } = await renderList();
        loadSettings({});
        await screen.findByText(emailSchedule.title);

        expect(recipientsCell(newS3Schedule.title)).toBe("");
        expect(recipientsCell(s3Schedule.title)).toBe("");
        expect(recipientsCell(emailSchedule.title)).toBe("1");
    });

    it("offers no Unsubscribe in the row menu of a schedule to an Amazon S3 destination", async () => {
        await renderSchedules();

        const items = await rowMenuItems(s3Schedule.title);

        expect(items).not.toContain("Unsubscribe");
        expect(items).toEqual(expect.arrayContaining(["Edit", "Pause", "Delete"]));
    });

    it("offers Unsubscribe in the row menu of an email schedule", async () => {
        await renderSchedules();

        expect(await rowMenuItems(emailSchedule.title)).toContain("Unsubscribe");
    });

    it("offers no bulk Unsubscribe while a schedule to an Amazon S3 destination is selected", async () => {
        await renderSchedules();

        const items = await bulkMenuItems([s3Schedule.title, emailSchedule.title]);

        expect(items).not.toContain("Unsubscribe");
        expect(items).toEqual(expect.arrayContaining(["Delete", "Pause"]));
    });

    it("offers bulk Unsubscribe for email schedules only", async () => {
        await renderSchedules();

        expect(await bulkMenuItems([emailSchedule.title])).toContain("Unsubscribe");
    });

    describe("opening a schedule by its name", () => {
        const foreignSchedule: IAutomationMetadataObject = {
            ...schedule("Foreign schedule", "smtp"),
            createdBy: {
                ref: idRef("admin", "user"),
                login: "admin",
                email: "admin@example.com",
            },
        };

        it("does not open the edit dialog for a user who cannot manage the schedule", async () => {
            const editAutomation = vi.fn();
            listed.automations = [foreignSchedule];
            const { loadSettings } = await renderList({ editAutomation });
            loadSettings({});
            await screen.findByText(foreignSchedule.title);

            await userEvent.click(screen.getByText(foreignSchedule.title));

            expect(editAutomation).not.toHaveBeenCalled();
        });

        it("opens the edit dialog for a workspace manager who did not create the schedule", async () => {
            const editAutomation = vi.fn();
            permissions.canManageProject = true;
            listed.automations = [foreignSchedule];
            const { loadSettings } = await renderList({ editAutomation });
            loadSettings({});
            await screen.findByText(foreignSchedule.title);

            await userEvent.click(screen.getByText(foreignSchedule.title));

            expect(editAutomation).toHaveBeenCalledTimes(1);
        });

        it("opens the edit dialog for the creator of the schedule", async () => {
            const editAutomation = vi.fn();
            listed.automations = [emailSchedule];
            const { loadSettings } = await renderList({ editAutomation });
            loadSettings({});
            await screen.findByText(emailSchedule.title);

            await userEvent.click(screen.getByText(emailSchedule.title));

            expect(editAutomation).toHaveBeenCalledTimes(1);
        });
    });
});
