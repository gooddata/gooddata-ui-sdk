// (C) 2026 GoodData Corporation

import { useState } from "react";

import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type MockInstance, afterEach, describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";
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

const dashboard: IScheduledEmailDialogAttachment = {
    id: "dashboard",
    type: "dashboard",
    title: "Portfolio overview",
    formats: ["PDF", "PPTX"],
    visibleFormats: ["PDF"],
    selectableFormats: ["PDF", "XLSX"],
    settings: SETTINGS,
    slidesTemplateIds: {},
};

const lineWidget: IScheduledEmailDialogAttachment = {
    id: "widget:w1",
    type: "widget",
    title: "Return vs benchmark",
    visualizationType: "line",
    formats: ["XLSX", "CSV"],
    visibleFormats: ["XLSX", "CSV"],
    selectableFormats: ["PNG", "PPTX", "PDF", "XLSX", "CSV", "CSV_RAW"],
    settings: SETTINGS,
    slidesTemplateIds: {},
};

const tableWidget: IScheduledEmailDialogAttachment = {
    ...lineWidget,
    id: "widget:w2",
    title: "Gap by sector",
    visualizationType: "table",
    formats: ["PNG"],
    visibleFormats: ["PNG"],
};

function renderPills(props: Partial<IScheduledEmailDialogAttachmentsProps> = {}) {
    const onAttachmentChange = vi.fn();
    const onAttachmentRemove = vi.fn();

    function StatefulPills() {
        const [attachments, setAttachments] = useState(
            props.attachments ?? [dashboard, lineWidget, tableWidget],
        );
        return (
            <IntlWrapper>
                <AttachmentPills
                    isCrossFiltering={false}
                    {...props}
                    attachments={attachments}
                    onAttachmentChange={onAttachmentChange}
                    onAttachmentRemove={(id) => {
                        onAttachmentRemove(id);
                        setAttachments((current) => current.filter((attachment) => attachment.id !== id));
                    }}
                />
            </IntlWrapper>
        );
    }

    render(<StatefulPills />);
    return { onAttachmentChange, onAttachmentRemove };
}

const pill = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title},`) });
// The dropdown overlay stays visibility:hidden without layout, so its controls have no accessible name here.
const popover = () => document.querySelector<HTMLElement>(".s-attachment-formats-popover")!;
const checkbox = (label: string) =>
    within(popover()).getByText(label).closest("label")!.querySelector<HTMLInputElement>("input")!;
const button = (text: string) => within(popover()).getByText(text).closest("button")!;
const radio = (value: string) =>
    popover().querySelector<HTMLInputElement>(`input[type='radio'][value='${value}']`)!;
const settingsButton = (format: string) =>
    popover().querySelector<HTMLElement>(`[data-testid='attachment-format-settings-${format}']`)!;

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

describe("AttachmentPills", () => {
    it("names a hidden saved format in the accessible name of the pill", () => {
        renderPills();

        expect(pill("Portfolio overview")).toHaveTextContent("Portfolio overview(.pdf)");
        expect(pill("Portfolio overview")).toHaveAccessibleName(
            "Portfolio overview, dashboard, 1 format: Snapshot (.pdf). Edit formats. Also sends Slide Deck (.pptx), hidden by workspace settings.",
        );
    });

    it("keeps the visible format count in the accessible name and names the hidden format apart", () => {
        renderPills({
            attachments: [
                { ...dashboard, formats: ["PDF", "XLSX", "PPTX"], visibleFormats: ["PDF", "XLSX"] },
            ],
        });

        expect(pill("Portfolio overview")).toHaveTextContent("Portfolio overview(2)");
        expect(pill("Portfolio overview")).toHaveAccessibleName(
            "Portfolio overview, dashboard, 2 formats: Snapshot (.pdf), Data (.xlsx). Edit formats. Also sends Slide Deck (.pptx), hidden by workspace settings.",
        );
    });

    it("labels the list with the number of files, hidden formats included, and names each pill", () => {
        renderPills();

        expect(screen.getByText("Attachments (5)")).toBeInTheDocument();
        const list = screen.getByRole("list", { name: "Attachments (5)" });
        expect(within(list).getAllByRole("listitem")).toHaveLength(3);
        expect(pill("Portfolio overview")).toHaveTextContent("Portfolio overview(.pdf)");
        expect(pill("Return vs benchmark")).toHaveAccessibleName(
            "Return vs benchmark, line chart, 2 formats: Formatted data (.xlsx), Formatted data (.csv). Edit formats",
        );
        expect(pill("Return vs benchmark")).toHaveAttribute("aria-haspopup", "dialog");
        expect(screen.getByRole("button", { name: "Remove Gap by sector" })).toBeInTheDocument();
    });

    it("shows the warning and no count without attachments", () => {
        renderPills({ attachments: [] });

        expect(screen.getByText("Attachments")).toBeInTheDocument();
        expect(screen.getByRole("alert")).toHaveTextContent(
            "Scheduled exports require at least one attachment",
        );
    });

    it("enables Add only after a format changes and warns when no format is checked", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills();

        await user.click(pill("Return vs benchmark"));
        expect(popover()).toHaveAttribute("aria-label", "Formats for Return vs benchmark");
        expect(button("Add")).toHaveAttribute("aria-disabled", "true");
        await waitFor(() => expect(checkbox("Formatted data (.xlsx)")).toHaveFocus());

        await user.click(checkbox("Formatted data (.xlsx)"));
        await user.click(checkbox("Formatted data (.csv)"));
        expect(button("Add")).toHaveAttribute("aria-disabled", "true");
        expect(popover()).toHaveTextContent(
            "Select at least one format. To stop sending this widget, remove it from the attachments.",
        );

        await user.click(checkbox("Raw data (.csv)"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("widget:w1", {
            formats: ["CSV_RAW"],
            settings: undefined,
            slidesTemplateIds: undefined,
        });
        expect(screen.getByRole("status")).toBeEmptyDOMElement();
        releaseAnnouncements();
        expect(screen.getByRole("status")).toHaveTextContent(
            "Formats of Return vs benchmark changed. Attachments: 4 files",
        );
    });

    it("keeps the hidden saved formats when the formats change", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills();

        await user.click(pill("Portfolio overview"));
        expect(popover().querySelectorAll("input[type='checkbox']")).toHaveLength(2);
        await user.click(checkbox("Data (.xlsx)"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith(
            "dashboard",
            expect.objectContaining({ formats: ["PDF", "XLSX", "PPTX"] }),
        );
    });

    it("applies the settings saved in the settings view by Add and returns focus to its button", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills();

        await user.click(pill("Return vs benchmark"));
        expect(settingsButton("XLSX")).toHaveAttribute("aria-label", "Settings for Formatted data (.xlsx)");
        expect(settingsButton("PNG")).toBeNull();
        await user.click(settingsButton("XLSX"));
        expect(checkbox("Keep attribute cells merged")).toHaveFocus();
        await user.click(checkbox("Keep attribute cells merged"));
        await user.click(button("Save"));

        expect(settingsButton("XLSX")).toHaveFocus();
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("widget:w1", {
            formats: ["XLSX", "CSV"],
            settings: { XLSX: { mergeHeaders: false, exportInfo: true } },
            slidesTemplateIds: undefined,
        });
    });

    it("saves another slide template when no template is stored", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [
                {
                    ...dashboard,
                    formats: ["PPTX"],
                    visibleFormats: ["PPTX"],
                    selectableFormats: ["PDF", "PPTX", "XLSX"],
                },
            ],
            exportTemplates: [
                { name: "Corporate", ref: idRef("template-1") },
                { name: "Minimal", ref: idRef("template-2") },
            ],
        });

        await user.click(pill("Portfolio overview"));
        await user.click(settingsButton("PPTX"));
        expect(radio("template-1")).toBeChecked();
        expect(button("Save")).not.toHaveAttribute("aria-disabled", "true");

        await user.click(radio("template-2"));
        await user.click(button("Save"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("dashboard", {
            formats: ["PPTX"],
            settings: undefined,
            slidesTemplateIds: { PPTX: "template-2" },
        });
    });

    it("checks an unchecked format when its settings are saved, so Add keeps them", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [{ ...lineWidget, formats: ["CSV"], visibleFormats: ["CSV"] }],
        });

        await user.click(pill("Return vs benchmark"));
        expect(checkbox("Formatted data (.xlsx)")).not.toBeChecked();
        await user.click(settingsButton("XLSX"));
        await user.click(checkbox("Keep attribute cells merged"));
        await user.click(button("Save"));

        expect(checkbox("Formatted data (.xlsx)")).toBeChecked();
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("widget:w1", {
            formats: ["XLSX", "CSV"],
            settings: { XLSX: { mergeHeaders: false, exportInfo: true } },
            slidesTemplateIds: undefined,
        });
    });

    it("drops the saved settings of a format that is unchecked again", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [{ ...lineWidget, formats: ["CSV"], visibleFormats: ["CSV"] }],
        });

        await user.click(pill("Return vs benchmark"));
        expect(checkbox("Formatted data (.xlsx)")).not.toBeChecked();
        await user.click(settingsButton("XLSX"));
        await user.click(checkbox("Keep attribute cells merged"));
        await user.click(button("Save"));
        await user.click(checkbox("Formatted data (.xlsx)"));
        expect(checkbox("Formatted data (.xlsx)")).not.toBeChecked();
        await user.click(checkbox("Raw data (.csv)"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("widget:w1", {
            formats: ["CSV", "CSV_RAW"],
            settings: undefined,
            slidesTemplateIds: undefined,
        });
    });

    it.each(["Back", "Cancel"])("leaves an unchecked format unchecked on %s", async (action) => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [{ ...lineWidget, formats: ["CSV"], visibleFormats: ["CSV"] }],
        });

        await user.click(pill("Return vs benchmark"));
        await user.click(settingsButton("XLSX"));
        await user.click(checkbox("Keep attribute cells merged"));
        await user.click(
            action === "Back" ? screen.getByRole("button", { name: /back/i }) : button("Cancel"),
        );

        expect(checkbox("Formatted data (.xlsx)")).not.toBeChecked();
        expect(button("Add")).toHaveAttribute("aria-disabled", "true");
        expect(onAttachmentChange).not.toHaveBeenCalled();
    });

    it("checks an unchecked slides format when its template is saved, so Add keeps it", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [
                {
                    ...dashboard,
                    formats: ["XLSX"],
                    visibleFormats: ["XLSX"],
                    selectableFormats: ["PDF", "PPTX", "XLSX"],
                },
            ],
            exportTemplates: [
                { name: "Corporate", ref: idRef("template-1") },
                { name: "Minimal", ref: idRef("template-2") },
            ],
        });

        await user.click(pill("Portfolio overview"));
        await user.click(settingsButton("PPTX"));
        expect(button("Save")).toHaveAttribute("aria-disabled", "true");
        await user.click(radio("template-2"));
        await user.click(button("Save"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("dashboard", {
            formats: ["PPTX", "XLSX"],
            settings: undefined,
            slidesTemplateIds: { PPTX: "template-2" },
        });
    });

    it("saves the first slide template when no template is stored", async () => {
        const user = userEvent.setup();
        const { onAttachmentChange } = renderPills({
            attachments: [
                {
                    ...dashboard,
                    formats: ["PPTX"],
                    visibleFormats: ["PPTX"],
                    selectableFormats: ["PDF", "PPTX", "XLSX"],
                },
            ],
            exportTemplates: [
                { name: "Corporate", ref: idRef("template-1") },
                { name: "Minimal", ref: idRef("template-2") },
            ],
        });

        await user.click(pill("Portfolio overview"));
        await user.click(settingsButton("PPTX"));
        expect(radio("template-1")).toBeChecked();
        expect(button("Save")).not.toHaveAttribute("aria-disabled", "true");

        await user.click(radio("template-2"));
        await user.click(radio("template-1"));
        expect(button("Save")).not.toHaveAttribute("aria-disabled", "true");

        await user.click(button("Save"));
        await user.click(button("Add"));

        expect(onAttachmentChange).toHaveBeenCalledWith("dashboard", {
            formats: ["PPTX"],
            settings: undefined,
            slidesTemplateIds: { PPTX: "template-1" },
        });
    });

    it("enables Save of the slide template only when the selection differs from the stored template", async () => {
        const user = userEvent.setup();
        renderPills({
            attachments: [
                {
                    ...dashboard,
                    formats: ["PPTX"],
                    visibleFormats: ["PPTX"],
                    selectableFormats: ["PDF", "PPTX", "XLSX"],
                    slidesTemplateIds: { PPTX: "template-1" },
                },
            ],
            exportTemplates: [
                { name: "Corporate", ref: idRef("template-1") },
                { name: "Minimal", ref: idRef("template-2") },
            ],
        });

        await user.click(pill("Portfolio overview"));
        await user.click(settingsButton("PPTX"));
        expect(radio("template-1")).toBeChecked();
        expect(button("Save")).toHaveAttribute("aria-disabled", "true");

        await user.click(radio("template-2"));
        expect(button("Save")).not.toHaveAttribute("aria-disabled", "true");

        await user.click(radio("template-1"));
        expect(button("Save")).toHaveAttribute("aria-disabled", "true");
    });

    it("removes an attachment, announces the new count and focuses the next pill", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        const { onAttachmentRemove } = renderPills();

        await user.click(screen.getByRole("button", { name: "Remove Return vs benchmark" }));

        expect(onAttachmentRemove).toHaveBeenCalledWith("widget:w1");
        await waitFor(() => expect(pill("Gap by sector")).toHaveFocus());
        releaseAnnouncements();
        expect(screen.getByRole("status")).toHaveTextContent(
            "Return vs benchmark removed. Attachments: 3 files",
        );
    });

    it("announces the removal only after focus has moved to the next pill", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        renderPills();

        await user.click(screen.getByRole("button", { name: "Remove Return vs benchmark" }));
        await waitFor(() => expect(pill("Gap by sector")).toHaveFocus());

        // A screen reader drops a polite message that changes in the same frame as a focus move,
        // so the live region must still be empty when focus lands on the next pill.
        expect(screen.getByRole("status")).toBeEmptyDOMElement();

        releaseAnnouncements();
        expect(screen.getByRole("status")).toHaveTextContent(
            "Return vs benchmark removed. Attachments: 3 files",
        );
    });

    it("announces only the latest change when two are pending", async () => {
        holdAnnouncements();
        const user = userEvent.setup();
        renderPills();

        await user.click(screen.getByRole("button", { name: "Remove Return vs benchmark" }));
        await user.click(screen.getByRole("button", { name: "Remove Gap by sector" }));

        releaseAnnouncements();
        expect(screen.getByRole("status")).toHaveTextContent("Gap by sector removed.");
        expect(screen.getByRole("status")).not.toHaveTextContent("Return vs benchmark removed.");
    });

    it("focuses the previous pill after removing the last one, and the warning with none left", async () => {
        const user = userEvent.setup();
        renderPills({ attachments: [dashboard, tableWidget] });

        await user.click(screen.getByRole("button", { name: "Remove Gap by sector" }));
        await waitFor(() => expect(pill("Portfolio overview")).toHaveFocus());

        await user.click(screen.getByRole("button", { name: "Remove Portfolio overview" }));
        await waitFor(() => expect(screen.getByRole("alert")).toHaveFocus());
    });
});
