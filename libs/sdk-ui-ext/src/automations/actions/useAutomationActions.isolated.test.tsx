// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";
import { type AutomationsType, type IAutomationActions } from "../types.js";

import { useAutomationActions } from "./useAutomationActions.js";

const backend = vi.hoisted(() => ({ succeeds: true }));

vi.mock("../useAutomationService.js", () => {
    const call = () => (backend.succeeds ? Promise.resolve() : Promise.reject(new Error("backend")));
    return {
        useAutomationService: () => ({
            promiseDeleteAutomation: call,
            promiseDeleteAutomations: call,
            promiseUnsubscribeAutomation: call,
            promiseUnsubscribeAutomations: call,
            promisePauseAutomation: call,
            promisePauseAutomations: call,
            promiseResumeAutomation: call,
            promiseResumeAutomations: call,
            promiseTriggerAutomation: call,
        }),
    };
});

// the toasts render in English, as a person sees them in the Automations list
function ListToasts({ children }: { children: ReactNode }) {
    return (
        <InternalIntlWrapper locale="en-US">
            <ToastsCenterContextProvider>{children}</ToastsCenterContextProvider>
        </InternalIntlWrapper>
    );
}

const AUTOMATION: IAutomationMetadataObject = {
    type: "automation",
    id: "automation",
    ref: idRef("automation", "automation"),
    uri: "/automation",
    title: "Automation",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
};

const ACTIONS = {
    delete: (actions: IAutomationActions) => actions.deleteAutomation(AUTOMATION),
    "bulk delete": (actions: IAutomationActions) => actions.bulkDeleteAutomations([AUTOMATION]),
    unsubscribe: (actions: IAutomationActions) => actions.unsubscribeFromAutomation(AUTOMATION),
    "bulk unsubscribe": (actions: IAutomationActions) => actions.bulkUnsubscribeFromAutomations([AUTOMATION]),
    pause: (actions: IAutomationActions) => actions.pauseAutomation(AUTOMATION),
    "bulk pause": (actions: IAutomationActions) => actions.bulkPauseAutomations([AUTOMATION]),
    resume: (actions: IAutomationActions) => actions.resumeAutomation(AUTOMATION),
    "bulk resume": (actions: IAutomationActions) => actions.bulkResumeAutomations([AUTOMATION]),
    "send now": (actions: IAutomationActions) => actions.triggerAutomation(AUTOMATION),
};

interface IToastCase {
    type: AutomationsType;
    action: keyof typeof ACTIONS;
    outcome: "succeeds" | "fails";
    text: string;
}

beforeEach(() => {
    backend.succeeds = true;
});

// a schedule can send to any destination type, so none of these may say "email"
describe("useAutomationActions", () => {
    it.each<IToastCase>([
        { type: "schedule", action: "delete", outcome: "succeeds", text: "Success: Schedule deleted." },
        {
            type: "schedule",
            action: "delete",
            outcome: "fails",
            text: "Error: Unable to delete the schedule — try again later.",
        },
        { type: "schedule", action: "bulk delete", outcome: "succeeds", text: "Success: Schedules deleted." },
        {
            type: "schedule",
            action: "bulk delete",
            outcome: "fails",
            text: "Error: Unable to delete the schedules — try again later.",
        },
        {
            type: "schedule",
            action: "unsubscribe",
            outcome: "succeeds",
            text: "Success: Unsubscribed from the schedule.",
        },
        {
            type: "schedule",
            action: "unsubscribe",
            outcome: "fails",
            text: "Error: Unable to unsubscribe from the schedule — try again later.",
        },
        {
            type: "schedule",
            action: "bulk unsubscribe",
            outcome: "succeeds",
            text: "Success: Unsubscribed from the schedules.",
        },
        {
            type: "schedule",
            action: "bulk unsubscribe",
            outcome: "fails",
            text: "Error: Unable to unsubscribe from the schedules — try again later.",
        },
        { type: "schedule", action: "pause", outcome: "succeeds", text: "Success: Schedule paused." },
        {
            type: "schedule",
            action: "pause",
            outcome: "fails",
            text: "Error: Unable to pause the schedule — try again later.",
        },
        { type: "schedule", action: "bulk pause", outcome: "succeeds", text: "Success: Schedules paused." },
        {
            type: "schedule",
            action: "bulk pause",
            outcome: "fails",
            text: "Error: Unable to pause the schedules — try again later.",
        },
        { type: "schedule", action: "resume", outcome: "succeeds", text: "Success: Schedule resumed." },
        {
            type: "schedule",
            action: "resume",
            outcome: "fails",
            text: "Error: Unable to resume the schedule — try again later.",
        },
        { type: "schedule", action: "bulk resume", outcome: "succeeds", text: "Success: Schedules resumed." },
        {
            type: "schedule",
            action: "bulk resume",
            outcome: "fails",
            text: "Error: Unable to resume the schedules — try again later.",
        },
        { type: "schedule", action: "send now", outcome: "succeeds", text: "Success: Export sent." },
        {
            type: "schedule",
            action: "send now",
            outcome: "fails",
            text: "Error: Unable to send the export — try again later.",
        },
        { type: "alert", action: "delete", outcome: "succeeds", text: "Success: Alert deleted." },
        {
            type: "alert",
            action: "delete",
            outcome: "fails",
            text: "Error: Unable to delete the alert — try again later.",
        },
        { type: "alert", action: "bulk delete", outcome: "succeeds", text: "Success: Alerts deleted." },
        {
            type: "alert",
            action: "bulk delete",
            outcome: "fails",
            text: "Error: Unable to delete the alerts — try again later.",
        },
        {
            type: "alert",
            action: "unsubscribe",
            outcome: "succeeds",
            text: "Success: Unsubscribed from the alert.",
        },
        {
            type: "alert",
            action: "unsubscribe",
            outcome: "fails",
            text: "Error: Unable to unsubscribe from the alert — try again later.",
        },
        {
            type: "alert",
            action: "bulk unsubscribe",
            outcome: "succeeds",
            text: "Success: Unsubscribed from the alerts.",
        },
        {
            type: "alert",
            action: "bulk unsubscribe",
            outcome: "fails",
            text: "Error: Unable to unsubscribe from the alerts — try again later.",
        },
        { type: "alert", action: "pause", outcome: "succeeds", text: "Success: Alert paused." },
        {
            type: "alert",
            action: "pause",
            outcome: "fails",
            text: "Error: Unable to pause the alert — try again later.",
        },
        { type: "alert", action: "bulk pause", outcome: "succeeds", text: "Success: Alerts paused." },
        {
            type: "alert",
            action: "bulk pause",
            outcome: "fails",
            text: "Error: Unable to pause the alerts — try again later.",
        },
        { type: "alert", action: "resume", outcome: "succeeds", text: "Success: Alert resumed." },
        {
            type: "alert",
            action: "resume",
            outcome: "fails",
            text: "Error: Unable to resume the alert — try again later.",
        },
        { type: "alert", action: "bulk resume", outcome: "succeeds", text: "Success: Alerts resumed." },
        {
            type: "alert",
            action: "bulk resume",
            outcome: "fails",
            text: "Error: Unable to resume the alerts — try again later.",
        },
    ])("after the $type $action $outcome, a person reads $text", async ({ type, action, outcome, text }) => {
        backend.succeeds = outcome === "succeeds";
        vi.spyOn(console, "error").mockImplementation(() => {});
        const { result } = renderHook(() => useAutomationActions(type, "workspace"), {
            wrapper: ListToasts,
        });

        await act(async () => ACTIONS[action](result.current));

        const toasts = await screen.findByRole("region");
        expect(await within(toasts).findByText(text)).toBeInTheDocument();
    });
});
