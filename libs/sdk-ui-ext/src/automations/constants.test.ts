// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { areDefaultColumnDefinitionsKnown, getDefaultColumnDefinitions } from "./constants.js";

const names = (...args: Parameters<typeof getDefaultColumnDefinitions>) =>
    getDefaultColumnDefinitions(...args).map((column) => column.name);

describe("getDefaultColumnDefinitions", () => {
    it("shows the attachments in place of the dashboard for the schedules of a workspace", () => {
        expect(names("workspace", "schedule", true)).toEqual([
            "title",
            "attachments",
            "recipients",
            "lastRun",
            "menu",
        ]);
    });

    it("keeps the dashboard for the schedules of a workspace while the feature is off", () => {
        expect(names("workspace", "schedule", false)).toEqual([
            "title",
            "dashboard",
            "recipients",
            "lastRun",
            "menu",
        ]);
    });

    it("keeps the dashboard for the alerts of a workspace", () => {
        expect(names("workspace", "alert", true)).toContain("dashboard");
        expect(names("workspace", "alert", true)).not.toContain("attachments");
    });

    it.each(["schedule", "alert"] as const)("keeps the workspace for the %ss of an organization", (type) => {
        expect(names("organization", type, true)).toEqual([
            "title",
            "workspace",
            "recipients",
            "lastRun",
            "menu",
        ]);
    });
});

describe("areDefaultColumnDefinitionsKnown", () => {
    it("waits for the settings in the schedules of a workspace", () => {
        expect(areDefaultColumnDefinitionsKnown("workspace", "schedule", false)).toBe(false);
        expect(areDefaultColumnDefinitionsKnown("workspace", "schedule", true)).toBe(true);
    });

    it.each([
        ["workspace", "alert"],
        ["organization", "schedule"],
        ["organization", "alert"],
    ] as const)("does not wait for the settings in the %s %ss", (scope, type) => {
        expect(areDefaultColumnDefinitionsKnown(scope, type, false)).toBe(true);
    });
});
