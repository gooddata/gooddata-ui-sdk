// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";

import { isAutomationReadOnly } from "./useIsAutomationReadOnly.js";

const automation = (creatorLogin?: string): IAutomationMetadataObject => ({
    type: "automation",
    id: "automation-1",
    uri: "/automation-1",
    ref: idRef("automation-1"),
    title: "Automation",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    createdBy: creatorLogin ? { ref: idRef(creatorLogin), login: creatorLogin } : undefined,
});

describe("isAutomationReadOnly", () => {
    it("opens a new automation for editing", () => {
        expect(isAutomationReadOnly(undefined, "viewer", false)).toBe(false);
    });

    it("opens an automation for editing to its creator and to a workspace manager", () => {
        expect(isAutomationReadOnly(automation("viewer"), "viewer", false)).toBe(false);
        expect(isAutomationReadOnly(automation("admin"), "manager", true)).toBe(false);
    });

    it("opens an automation of someone else read-only to a user who does not manage the workspace", () => {
        expect(isAutomationReadOnly(automation("admin"), "viewer", false)).toBe(true);
        expect(isAutomationReadOnly(automation(), "viewer", false)).toBe(true);
        expect(isAutomationReadOnly(automation("admin"), undefined, false)).toBe(true);
    });
});
