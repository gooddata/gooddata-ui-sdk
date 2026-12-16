// (C) 2026 GoodData Corporation

import { useState } from "react";

import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type MockInstance, afterEach, describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";
import {
    type IScheduledEmailDialogAttachmentOption,
    type IScheduledEmailDialogAttachmentOptionGroup,
} from "../../../contexts/ScheduledEmailDialogContext.js";
import {
    type IScheduledEmailDialogAttachment,
    type IScheduledEmailDialogAttachmentsProps,
} from "../../types.js";

import { AttachmentPills } from "./Attachments/AttachmentPills.js";

const SETTINGS: IScheduledEmailDialogAttachment["settings"] = {
    XLSX: { mergeHeaders: true, exportInfo: true },
    PDF_TABULAR: { pageSize: "A4", orientation: "portrait", exportInfo: true },
    CSV: { delimiter: undefined },
    CSV_RAW: { delimiter: undefined },
};

function attachment(option: IScheduledEmailDialogAttachmentOption): IScheduledEmailDialogAttachment {
    const formats = option.type === "dashboard" ? (["PDF"] as const) : (["PNG"] as const);
    return {
        id: option.id,
        type: option.type,
        title: option.title,
        visualizationType: option.visualizationType,
        formats: [...formats],
        visibleFormats: [...formats],
        selectableFormats: [...formats],
        settings: SETTINGS,
        slidesTemplateIds: {},
    };
}

const dashboardOption: IScheduledEmailDialogAttachmentOption = {
    id: "dashboard",
    type: "dashboard",
    title: "Portfolio overview",
};

const widgetOption = (id: string, title: string, visualizationType = "line") =>
    ({
        id: `widget:${id}`,
        type: "widget",
        title,
        visualizationType,
    }) as IScheduledEmailDialogAttachmentOption;

const repeaterOption: IScheduledEmailDialogAttachmentOption = {
    ...widgetOption("rep", "Monthly repeater", "repeater"),
    disabledReason: "disabledOnInsight",
};

function groups(
    widgets: IScheduledEmailDialogAttachmentOption[],
): IScheduledEmailDialogAttachmentOptionGroup[] {
    return [
        { type: "dashboard", options: [dashboardOption] },
        { type: "widgets", options: widgets },
    ];
}

const tabbedGroups: IScheduledEmailDialogAttachmentOptionGroup[] = [
    { type: "dashboard", options: [dashboardOption] },
    {
        type: "widgets",
        tabId: "tab-1",
        tabTitle: "Overview",
        options: [widgetOption("w1", "Return vs benchmark")],
    },
    { type: "widgets", tabId: "tab-2", tabTitle: "Empty", options: [] },
    { type: "widgets", tabId: "tab-3", options: [widgetOption("w3", "Gap by sector")] },
    { type: "widgets", tabId: "tab-4", tabTitle: "Detail", options: [widgetOption("w4", "Fees by fund")] },
];

function renderPicker(
    optionGroups: IScheduledEmailDialogAttachmentOptionGroup[] | undefined,
    initial: IScheduledEmailDialogAttachmentOption[] = [dashboardOption],
    props: Partial<IScheduledEmailDialogAttachmentsProps> = {},
    toAddedAttachment = attachment,
) {
    const onAttachmentsSelect = vi.fn<(ids: string[]) => void>();
    const options = (optionGroups ?? []).flatMap((group) => group.options);

    function StatefulPills() {
        const [attachments, setAttachments] = useState(initial.map(attachment));
        return (
            <IntlWrapper>
                <AttachmentPills
                    isCrossFiltering={false}
                    {...props}
                    attachments={attachments}
                    onAttachmentChange={vi.fn()}
                    onAttachmentRemove={(id) =>
                        setAttachments((current) => current.filter((item) => item.id !== id))
                    }
                    attachmentOptionGroups={optionGroups}
                    onAttachmentsSelect={
                        optionGroups
                            ? (ids) => {
                                  onAttachmentsSelect(ids);
                                  setAttachments((current) =>
                                      options
                                          .filter(({ id }) => ids.includes(id))
                                          .map(
                                              (option) =>
                                                  current.find(({ id }) => id === option.id) ??
                                                  toAddedAttachment(option),
                                          ),
                                  );
                              }
                            : undefined
                    }
                />
            </IntlWrapper>
        );
    }

    render(<StatefulPills />);
    return { onAttachmentsSelect };
}

const addButton = () => screen.getByTestId("attachment-add-button");
// The dropdown overlay stays visibility:hidden without layout, so its controls have no accessible name here.
const picker = () => document.querySelector<HTMLElement>(".s-attachment-picker");
const option = (title: string) =>
    Array.from(picker()!.querySelectorAll("label"))
        .find((label) => label.textContent === title)!
        .querySelector<HTMLInputElement>("input")!;
const pickerAdd = () => picker()!.querySelector<HTMLButtonElement>(".s-attachment-picker-add")!;
const liveRegion = () =>
    Array.from(document.querySelectorAll("[role='status']")).find((element) => !picker()?.contains(element))!;

// The announcement is delayed by a timer. The tests hold that one timer and release it by hand, so
// the "region is still empty" checks do not depend on the load of the test worker.
const ANNOUNCEMENT_DELAY = 500;
let heldAnnouncements = new Map<number, () => void>();
// Far above the ids of real timers, so a library that clears its own timer never hits a held one.
const HELD_ID_BASE = 1_000_000_000;
let heldCounter = 0;
let setTimeoutSpy: MockInstance<typeof window.setTimeout> | undefined;
let clearTimeoutSpy: MockInstance<typeof window.clearTimeout> | undefined;

const holdAnnouncements = () => {
    const realSetTimeout = window.setTimeout.bind(window);
    setTimeoutSpy = vi.spyOn(window, "setTimeout").mockImplementation(((
        callback: () => void,
        delay?: number,
        ...args: unknown[]
    ) => {
        if (delay === ANNOUNCEMENT_DELAY) {
            heldCounter += 1;
            heldAnnouncements.set(HELD_ID_BASE + heldCounter, callback);
            return HELD_ID_BASE + heldCounter;
        }
        return realSetTimeout(callback, delay, ...args);
    }) as typeof window.setTimeout);
    const realClearTimeout = window.clearTimeout.bind(window);
    clearTimeoutSpy = vi.spyOn(window, "clearTimeout").mockImplementation(((id?: number) => {
        if (id !== undefined && heldAnnouncements.has(id)) {
            heldAnnouncements.delete(id);
            return;
        }
        realClearTimeout(id);
    }) as typeof window.clearTimeout);
};
const releaseAnnouncements = () =>
    act(() => {
        const callbacks = [...heldAnnouncements.values()];
        heldAnnouncements.clear();
        callbacks.forEach((callback) => callback());
    });

afterEach(() => {
    setTimeoutSpy?.mockRestore();
    setTimeoutSpy = undefined;
    clearTimeoutSpy?.mockRestore();
    clearTimeoutSpy = undefined;
    heldAnnouncements = new Map();
});

describe("AttachmentPills attachment picker", () => {
    it("has no add button without options", () => {
        renderPicker(undefined);

        expect(screen.queryByTestId("attachment-add-button")).not.toBeInTheDocument();
    });

    it("opens a dialog from the add button, which tells it opens one", async () => {
        renderPicker(groups([widgetOption("w1", "Return vs benchmark")]));

        expect(addButton()).toHaveAccessibleName("Add attachment");
        expect(addButton()).toHaveAttribute("aria-haspopup", "dialog");
        expect(addButton()).toHaveAttribute("aria-expanded", "false");

        await userEvent.click(addButton());

        expect(addButton()).toHaveAttribute("aria-expanded", "true");
        expect(picker()).toHaveAttribute("role", "dialog");
        expect(picker()).toHaveTextContent("Add attachments");
    });

    it("lists the dashboard, then the widgets, in groups labelled Dashboard and Widgets", async () => {
        renderPicker(
            groups([widgetOption("w1", "Return vs benchmark"), widgetOption("w2", "Gap by sector")]),
        );
        await userEvent.click(addButton());

        const groupElements = picker()!.querySelectorAll("[role='group']");
        expect(Array.from(groupElements).map((group) => group.getAttribute("aria-labelledby"))).toHaveLength(
            2,
        );
        expect(groupElements[0]).toHaveTextContent("DashboardPortfolio overview");
        expect(groupElements[1]).toHaveTextContent("WidgetsReturn vs benchmarkGap by sector");
        expect(document.getElementById(groupElements[1].getAttribute("aria-labelledby")!)).toHaveTextContent(
            "Widgets",
        );
    });

    it("lists the widgets of a dashboard with tabs in one group per tab that has a widget, under the tab name", async () => {
        renderPicker(tabbedGroups);
        await userEvent.click(addButton());

        const groupElements = Array.from(picker()!.querySelectorAll("[role='group']"));
        expect(groupElements.map((group) => group.textContent)).toEqual([
            "DashboardPortfolio overview",
            "OverviewReturn vs benchmark",
            "Untitled tabGap by sector",
            "DetailFees by fund",
        ]);
        expect(
            groupElements.map(
                (group) => document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent,
            ),
        ).toEqual(["Dashboard", "Overview", "Untitled tab", "Detail"]);
    });

    it("draws a divider only after the Dashboard group when the dashboard has tabs", async () => {
        renderPicker(tabbedGroups);
        await userEvent.click(addButton());

        const dividers = Array.from(picker()!.querySelectorAll(".gd-attachment-picker__divider"));
        expect(dividers).toHaveLength(1);
        expect(dividers[0].parentElement?.previousElementSibling?.textContent).toBe(
            "DashboardPortfolio overview",
        );
    });

    it("draws no divider between the tab groups left by a search that hides the Dashboard group", async () => {
        renderPicker([
            { type: "dashboard", options: [dashboardOption] },
            {
                type: "widgets",
                tabId: "tab-1",
                tabTitle: "Overview",
                options: [widgetOption("a1", "Sales a1"), widgetOption("a2", "Sales a2")],
            },
            {
                type: "widgets",
                tabId: "tab-2",
                tabTitle: "Detail",
                options: [widgetOption("b1", "Sales b1"), widgetOption("b2", "Other b2")],
            },
            {
                type: "widgets",
                tabId: "tab-3",
                tabTitle: "More",
                options: [widgetOption("c1", "Other c1"), widgetOption("c2", "Other c2")],
            },
            { type: "widgets", tabId: "tab-4", tabTitle: "Last", options: [widgetOption("d1", "Other d1")] },
        ]);
        await userEvent.click(addButton());
        await userEvent.type(screen.getByTestId("attachment-picker-search"), "Sales");

        expect(picker()!.querySelectorAll("[role='group']")).toHaveLength(2);
        expect(picker()).not.toHaveTextContent("Portfolio overview");
        expect(picker()!.querySelector(".gd-attachment-picker__divider")).toBeNull();
    });

    it("adds widgets of several tabs with one Add", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        const { onAttachmentsSelect } = renderPicker(tabbedGroups);
        await user.click(addButton());
        await user.click(option("Fees by fund"));
        await user.click(option("Return vs benchmark"));
        await user.click(pickerAdd());

        expect(onAttachmentsSelect).toHaveBeenLastCalledWith(["dashboard", "widget:w1", "widget:w4"]);
        releaseAnnouncements();
        expect(liveRegion()).toHaveTextContent("2 attachments added. Attachments: 3 files");
    });

    it("opens with the attachments checked and Add disabled until the selection changes", async () => {
        renderPicker(groups([widgetOption("w1", "Return vs benchmark")]));
        await userEvent.click(addButton());

        expect(option("Portfolio overview")).toBeChecked();
        expect(option("Return vs benchmark")).not.toBeChecked();
        expect(pickerAdd()).toHaveAttribute("aria-disabled", "true");

        await userEvent.click(option("Return vs benchmark"));
        expect(pickerAdd()).toHaveAttribute("aria-disabled", "false");

        await userEvent.click(option("Return vs benchmark"));
        expect(pickerAdd()).toHaveAttribute("aria-disabled", "true");
    });

    it("adds and removes the objects on Add and announces the result", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        const { onAttachmentsSelect } = renderPicker(
            groups([widgetOption("w1", "Return vs benchmark"), widgetOption("w2", "Gap by sector")]),
        );
        await user.click(addButton());
        await user.click(option("Return vs benchmark"));
        await user.click(option("Gap by sector"));
        await user.click(pickerAdd());

        expect(onAttachmentsSelect).toHaveBeenLastCalledWith(["dashboard", "widget:w1", "widget:w2"]);
        expect(screen.getByText(/^Attachments \(3\)$/)).toBeInTheDocument();
        expect(liveRegion()).toBeEmptyDOMElement();
        releaseAnnouncements();
        expect(liveRegion()).toHaveTextContent("2 attachments added. Attachments: 3 files");
        expect(picker()).toBeNull();

        await user.click(addButton());
        await user.click(option("Portfolio overview"));
        await user.click(pickerAdd());

        expect(onAttachmentsSelect).toHaveBeenLastCalledWith(["widget:w1", "widget:w2"]);
        releaseAnnouncements();
        expect(liveRegion()).toHaveTextContent("1 attachment removed. Attachments: 2 files");
    });

    it("announces the files of the added widgets, which can start with several formats", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        const copiedFormats: IScheduledEmailDialogAttachment["formats"] = ["PNG", "XLSX"];
        renderPicker(
            groups([widgetOption("w1", "Return vs benchmark"), widgetOption("w2", "Gap by sector")]),
            [dashboardOption],
            {},
            (option) => ({ ...attachment(option), formats: copiedFormats, visibleFormats: copiedFormats }),
        );
        await user.click(addButton());
        await user.click(option("Return vs benchmark"));
        await user.click(option("Gap by sector"));
        await user.click(pickerAdd());

        expect(screen.getByText(/^Attachments \(5\)$/)).toBeInTheDocument();
        releaseAnnouncements();
        expect(liveRegion()).toHaveTextContent("2 attachments added. Attachments: 5 files");
    });

    it("enables Add with nothing checked, which leaves the dialog without attachments", async () => {
        const { onAttachmentsSelect } = renderPicker(groups([]));
        await userEvent.click(addButton());
        await userEvent.click(option("Portfolio overview"));

        expect(pickerAdd()).toHaveAttribute("aria-disabled", "false");
        await userEvent.click(pickerAdd());

        expect(onAttachmentsSelect).toHaveBeenLastCalledWith([]);
        expect(document.querySelector(".s-attachments-empty-warning")).toBeInTheDocument();
    });

    it("keeps the add button and its focus when the first attachments are added", async () => {
        renderPicker(groups([widgetOption("w1", "Return vs benchmark")]), []);
        const button = addButton();

        await userEvent.click(button);
        await userEvent.click(option("Return vs benchmark"));
        await userEvent.click(pickerAdd());

        expect(screen.getByText(/^Attachments \(1\)$/)).toBeInTheDocument();
        expect(addButton()).toBe(button);
        await waitFor(() => expect(button).toHaveFocus());
    });

    it("shows a widget that cannot be scheduled as disabled, focusable, with the reason", async () => {
        renderPicker(groups([repeaterOption]));
        await userEvent.click(addButton());

        const repeater = option("Monthly repeater");
        expect(repeater).toHaveAttribute("aria-disabled", "true");
        expect(repeater).not.toBeDisabled();
        expect(document.getElementById(repeater.getAttribute("aria-describedby")!)).toHaveTextContent(
            "You cannot schedule an export for this widget.",
        );

        await userEvent.click(repeater);
        expect(repeater).not.toBeChecked();
        expect(pickerAdd()).toHaveAttribute("aria-disabled", "true");
    });

    it("has no search with up to seven items", async () => {
        renderPicker(groups(Array.from({ length: 6 }, (_, i) => widgetOption(`w${i}`, `Widget ${i}`))));
        await userEvent.click(addButton());

        expect(screen.queryByTestId("attachment-picker-search")).not.toBeInTheDocument();
    });

    it("searches titles of more than seven items, hides groups with no match and keeps the checks", async () => {
        const widgets = [
            ...Array.from({ length: 6 }, (_, i) => widgetOption(`w${i}`, `Widget ${i}`)),
            widgetOption("rev", "Revenue trend"),
        ];
        renderPicker(groups(widgets), [dashboardOption, widgets[0]]);
        await userEvent.click(addButton());

        await userEvent.type(screen.getByTestId("attachment-picker-search"), "REVENUE");
        expect(picker()!.querySelectorAll("[role='group']")).toHaveLength(1);
        expect(picker()).not.toHaveTextContent("Portfolio overview");
        expect(picker()).toHaveTextContent("Revenue trend");
        expect(picker()!.querySelector(".gd-attachment-picker__divider")).toBeNull();

        await userEvent.click(option("Revenue trend"));
        await userEvent.clear(screen.getByTestId("attachment-picker-search"));
        await userEvent.type(screen.getByTestId("attachment-picker-search"), "nothing like this");
        expect(picker()).toHaveTextContent("No matching dashboards or widgets.");

        await userEvent.clear(screen.getByTestId("attachment-picker-search"));
        expect(option("Portfolio overview")).toBeChecked();
        expect(option("Widget 0")).toBeChecked();
        expect(option("Revenue trend")).toBeChecked();
        expect(option("Widget 1")).not.toBeChecked();
    });

    it("closes on Cancel without changing the attachments", async () => {
        const { onAttachmentsSelect } = renderPicker(groups([widgetOption("w1", "Return vs benchmark")]));
        await userEvent.click(addButton());
        await userEvent.click(option("Return vs benchmark"));
        await userEvent.click(screen.getByText("Cancel"));

        expect(picker()).toBeNull();
        expect(onAttachmentsSelect).not.toHaveBeenCalled();
    });

    it("moves the focus to the add button after the last pill is removed and links the warning to it", async () => {
        renderPicker(groups([]));

        await userEvent.click(screen.getByRole("button", { name: "Remove Portfolio overview" }));

        await waitFor(() => expect(addButton()).toHaveFocus());
        const warning = document.querySelector(".s-attachments-empty-warning")!;
        expect(addButton()).toHaveAttribute("aria-describedby", warning.id);
    });
});
