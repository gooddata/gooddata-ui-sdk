// (C) 2026 GoodData Corporation

import { type ComponentProps, useState } from "react";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";

import { WidgetAttachments } from "./Attachments/WidgetAttachments.js";

function renderComponent(customProps: Partial<ComponentProps<typeof WidgetAttachments>> = {}) {
    const defaultProps: ComponentProps<typeof WidgetAttachments> = {
        selectedAttachments: [],
        onWidgetAttachmentsChange: () => {},
        xlsxSettings: {},
        onXlsxSettingsChange: () => {},
        pdfSettings: {},
        onPdfSettingsChange: () => {},
        csvSettings: {},
        onCsvSettingsChange: () => {},
        csvRawSettings: {},
        onCsvRawSettingsChange: () => {},
        isSlidesExportEnabled: true,
        isAccessibilityModeEnabled: false,
    };

    function StatefulAttachments() {
        const props = { ...defaultProps, ...customProps };
        const [selectedAttachments, setSelectedAttachments] = useState(props.selectedAttachments);
        return (
            <IntlWrapper>
                <WidgetAttachments
                    {...props}
                    selectedAttachments={selectedAttachments}
                    onWidgetAttachmentsChange={(attachments) => {
                        setSelectedAttachments(attachments);
                        props.onWidgetAttachmentsChange(attachments);
                    }}
                />
            </IntlWrapper>
        );
    }

    return render(<StatefulAttachments />);
}

function openAddAttachments() {
    fireEvent.click(screen.getByTestId("add_attachments"));
}

function getAttachmentPicker(): HTMLElement {
    const picker = document.querySelector<HTMLElement>(".gd-attachment-types-content");
    if (!picker) {
        throw new Error("Attachment picker was not found");
    }
    return picker;
}

function getOfferedFormats(): string[] {
    openAddAttachments();
    return Array.from(getAttachmentPicker().querySelectorAll(".gd-attachment-type-label")).map(
        (label) => label.textContent,
    );
}

function toggleFormat(label: string) {
    // Scope to the picker's checkbox list so we hit the checkbox, not a matching chip label.
    const picker = getAttachmentPicker();
    fireEvent.click(within(picker).getByText(label).closest("label")!.querySelector("input")!);
}

describe("WidgetAttachments", () => {
    it("leaves the genuinely empty selection to the dialog validation message", () => {
        renderComponent({ selectedAttachments: [] });

        expect(screen.queryByText("No attachments to display.")).not.toBeInTheDocument();
    });

    it.each([
        { hidden: "PDF_TABULAR" as const, isAccessibilityModeEnabled: true, isSlidesExportEnabled: true },
        { hidden: "PPTX" as const, isAccessibilityModeEnabled: false, isSlidesExportEnabled: false },
    ])("focuses Add and announces the empty list while preserving $hidden", async (options) => {
        const user = userEvent.setup();
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            ...options,
            selectedAttachments: [options.hidden, "PNG"],
            onWidgetAttachmentsChange,
        });

        const deleteButton = screen.getByRole("button", { name: "Delete PNG attachment" });
        deleteButton.focus();
        await user.keyboard("{Enter}");

        await waitFor(() => expect(screen.getByRole("button", { name: "Add attachments" })).toHaveFocus());
        expect(screen.getByText("No attachments to display.").closest('[role="status"]')).toBeInTheDocument();
        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith([options.hidden]);
        expect(screen.queryByRole("button", { name: "Delete PNG attachment" })).not.toBeInTheDocument();
    });

    it("does not offer slide (single slide) formats when slide exports are disabled", () => {
        renderComponent({ isSlidesExportEnabled: false });

        openAddAttachments();

        expect(screen.getByText("Snapshot (.png)")).toBeInTheDocument();
        expect(screen.queryByText("Single Slide (.pdf)")).not.toBeInTheDocument();
        expect(screen.queryByText("Single Slide (.pptx)")).not.toBeInTheDocument();
    });

    it("keeps an already-selected slide attachment when adding another format while slides are disabled", () => {
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            isSlidesExportEnabled: false,
            selectedAttachments: ["PPTX"],
            onWidgetAttachmentsChange,
        });

        openAddAttachments();
        toggleFormat("Snapshot (.png)");
        fireEvent.click(screen.getByText("Save"));

        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith(["PNG", "PPTX"]);
    });

    it("does not surface an existing gated-off slide as a chip", () => {
        renderComponent({
            isSlidesExportEnabled: false,
            selectedAttachments: ["PPTX", "PNG"],
        });

        expect(screen.queryByText("Single Slide (.pptx)")).not.toBeInTheDocument();
        expect(screen.getByText("Snapshot (.png)")).toBeInTheDocument();
    });

    it("offers tabular PDF when accessibility mode is disabled", () => {
        renderComponent();

        openAddAttachments();

        expect(screen.getByText("Formatted data (.pdf)")).toBeInTheDocument();
    });

    it("hides tabular PDF from selected and available attachments in accessibility mode", () => {
        renderComponent({
            isAccessibilityModeEnabled: true,
            selectedAttachments: ["PDF_TABULAR", "PNG"],
        });

        expect(screen.queryByText("Formatted data (.pdf)")).not.toBeInTheDocument();
        expect(screen.getByText("Snapshot (.png)")).toBeInTheDocument();

        openAddAttachments();

        const picker = getAttachmentPicker();
        expect(within(picker).queryByText("Formatted data (.pdf)")).not.toBeInTheDocument();
        expect(within(picker).getByText("Snapshot (.png)")).toBeInTheDocument();
        expect(within(picker).getByText("Formatted data (.xlsx)")).toBeInTheDocument();
    });

    it("offers a table all seven formats", () => {
        renderComponent();

        expect(getOfferedFormats()).toEqual([
            "Snapshot (.png)",
            "Single Slide (.pptx)",
            "Single Slide (.pdf)",
            "Formatted data (.pdf)",
            "Formatted data (.xlsx)",
            "Formatted data (.csv)",
            "Raw data (.csv)",
        ]);
    });

    it("offers a chart six formats, without tabular PDF", () => {
        renderComponent({ isTabularPdfSupported: false });

        expect(getOfferedFormats()).toEqual([
            "Snapshot (.png)",
            "Single Slide (.pptx)",
            "Single Slide (.pdf)",
            "Formatted data (.xlsx)",
            "Formatted data (.csv)",
            "Raw data (.csv)",
        ]);
    });

    it("offers no data format for a visualization without data export", () => {
        renderComponent({ isTabularPdfSupported: false, isDataExportSupported: false });

        expect(getOfferedFormats()).toEqual([
            "Snapshot (.png)",
            "Single Slide (.pptx)",
            "Single Slide (.pdf)",
        ]);
    });

    it("does not offer raw data when raw exports are off", () => {
        renderComponent({ isRawExportEnabled: false });

        const offered = getOfferedFormats();
        expect(offered).not.toContain("Raw data (.csv)");
        expect(offered).toContain("Formatted data (.csv)");
    });

    it("offers no tabular format to a user who cannot export tabular data", () => {
        renderComponent({ isTabularExportEnabled: false });

        expect(getOfferedFormats()).toEqual([
            "Snapshot (.png)",
            "Single Slide (.pptx)",
            "Single Slide (.pdf)",
        ]);
    });

    it("lists a saved tabular PDF of a chart and keeps it when another format is added", () => {
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            isTabularPdfSupported: false,
            selectedAttachments: ["PDF_TABULAR"],
            onWidgetAttachmentsChange,
        });

        expect(screen.getByText("Formatted data (.pdf)")).toBeInTheDocument();
        expect(getOfferedFormats()).not.toContain("Formatted data (.pdf)");

        toggleFormat("Snapshot (.png)");
        fireEvent.click(screen.getByText("Save"));

        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith(["PNG", "PDF_TABULAR"]);
    });

    it("removes a saved tabular PDF of a chart for good", async () => {
        const user = userEvent.setup();
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            isTabularPdfSupported: false,
            selectedAttachments: ["PDF_TABULAR", "PNG"],
            onWidgetAttachmentsChange,
        });

        await user.click(screen.getByRole("button", { name: "Delete PDF_TABULAR attachment" }));

        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith(["PNG"]);
        expect(screen.queryByText("Formatted data (.pdf)")).not.toBeInTheDocument();
        expect(getOfferedFormats()).not.toContain("Formatted data (.pdf)");
    });

    it("lists a saved raw data format while raw exports are off and lets the user remove it", async () => {
        const user = userEvent.setup();
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            isRawExportEnabled: false,
            selectedAttachments: ["CSV_RAW"],
            onWidgetAttachmentsChange,
        });

        expect(screen.getByText("Raw data (.csv)")).toBeInTheDocument();
        expect(screen.queryByText("No attachments to display.")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Delete CSV_RAW attachment" }));

        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith([]);
        expect(getOfferedFormats()).not.toContain("Raw data (.csv)");
    });

    it("lists the saved tabular formats of a user who cannot export tabular data", () => {
        const onWidgetAttachmentsChange = vi.fn();
        renderComponent({
            isTabularExportEnabled: false,
            selectedAttachments: ["PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"],
            onWidgetAttachmentsChange,
        });

        for (const format of [
            "Formatted data (.pdf)",
            "Formatted data (.xlsx)",
            "Formatted data (.csv)",
            "Raw data (.csv)",
        ]) {
            expect(screen.getByText(format)).toBeInTheDocument();
        }

        openAddAttachments();
        toggleFormat("Snapshot (.png)");
        fireEvent.click(screen.getByText("Save"));

        expect(onWidgetAttachmentsChange).toHaveBeenCalledWith([
            "PNG",
            "PDF_TABULAR",
            "XLSX",
            "CSV",
            "CSV_RAW",
        ]);
    });

    it("gives the attachments dialog the id that the Add attachments button references with aria-controls", async () => {
        renderComponent();
        const button = screen.getByTestId("add_attachments");
        expect(button).not.toHaveAttribute("aria-controls");

        openAddAttachments();

        const dialog = await screen.findByRole("dialog", { name: "Add attachments" });
        const controls = button.getAttribute("aria-controls");
        expect(controls).toMatch(/^dropdown-/);
        expect(document.getElementById(controls!)).toBe(dialog);
    });
});
