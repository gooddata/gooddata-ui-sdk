// (C) 2026 GoodData Corporation

import { type ComponentProps, useState } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IExportDefinitionVisualizationObjectSettings } from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";

import { AttachmentSettings } from "./Attachments/AttachmentSettings.js";

function renderComponent(customProps: Partial<ComponentProps<typeof AttachmentSettings>> = {}) {
    const defaultProps: ComponentProps<typeof AttachmentSettings> = {
        type: "CSV",
        settings: {},
        onSettingsChange: () => {},
    };

    return render(
        <IntlWrapper>
            <AttachmentSettings {...defaultProps} {...customProps} />
        </IntlWrapper>,
    );
}

function openSettings() {
    fireEvent.click(screen.getByLabelText("CSV options"));
}

function openDelimiterMenu() {
    fireEvent.click(document.querySelector(".s-csv-delimiter-dropdown")!);
}

function selectDelimiterOption(title: string) {
    openDelimiterMenu();
    fireEvent.click(screen.getByText(title));
}

function getCustomInput(): HTMLInputElement {
    return document.querySelector(".s-csv-delimiter-custom-input input") as HTMLInputElement;
}

function getPreviewChar(optionId: string): HTMLElement | null {
    return document.querySelector(
        `[data-testid="s-csv-delimiter-${optionId}"] .gd-csv-delimiter-picker-preview-char`,
    );
}

describe("AttachmentSettings", () => {
    it("should render PDF dropdowns with associated labels", () => {
        renderComponent({ type: "PDF_TABULAR" });

        fireEvent.click(screen.getByLabelText("Export settings (.pdf)"));

        const pageSizeLabel = screen.getByText("Page size");
        const pageSizeDropdown = screen.getByLabelText("Page size");
        const orientationLabel = screen.getByText("Orientation");
        const orientationDropdown = screen.getByLabelText("Orientation");

        expect(pageSizeLabel.tagName).toBe("LABEL");
        expect(pageSizeLabel).toHaveAttribute("for", pageSizeDropdown.id);
        expect(orientationLabel.tagName).toBe("LABEL");
        expect(orientationLabel).toHaveAttribute("for", orientationDropdown.id);
    });

    it("should default CSV settings to inherit", () => {
        renderComponent();

        openSettings();

        expect(document.querySelector(".s-csv-delimiter-dropdown")).toHaveTextContent("Inherit");
    });

    it("should show the inherited CSV delimiter next to inherit", () => {
        renderComponent({ inheritedCsvDelimiter: "|" });

        openSettings();

        expect(document.querySelector(".s-csv-delimiter-dropdown")).toHaveTextContent("Inherit (|)");
    });

    it("should save no delimiter when inherit is selected despite an inherited CSV delimiter", () => {
        const onSettingsChange = vi.fn();
        renderComponent({ settings: { delimiter: ";" }, inheritedCsvDelimiter: "|", onSettingsChange });

        openSettings();
        selectDelimiterOption("Inherit");
        fireEvent.click(screen.getByText("Save"));

        expect(onSettingsChange).toHaveBeenCalledWith({ delimiter: undefined });
    });

    it("should prefill existing custom CSV delimiter", () => {
        renderComponent({ settings: { delimiter: "^" } });

        openSettings();

        expect(document.querySelector(".s-csv-delimiter-dropdown")).toHaveTextContent("Custom");
        expect(getCustomInput()).toHaveValue("^");
    });

    it("should render delimiter previews separately from the label", () => {
        renderComponent();

        openSettings();
        openDelimiterMenu();

        expect(screen.getByText("Semicolon")).toBeInTheDocument();
        expect(getPreviewChar("comma")).toHaveTextContent(",");
        expect(getPreviewChar("semicolon")).toHaveTextContent(";");
        expect(getPreviewChar("tab")).toHaveTextContent("⇥");
    });

    it("should reopen with the saved custom delimiter", () => {
        function Wrapper() {
            const [settings, setSettings] = useState<IExportDefinitionVisualizationObjectSettings>({});

            return <AttachmentSettings type="CSV" settings={settings} onSettingsChange={setSettings} />;
        }

        render(
            <IntlWrapper>
                <Wrapper />
            </IntlWrapper>,
        );

        openSettings();
        selectDelimiterOption("Custom");
        fireEvent.change(getCustomInput(), { target: { value: "^" } });
        fireEvent.click(screen.getByText("Save"));

        openSettings();

        expect(document.querySelector(".s-csv-delimiter-dropdown")).toHaveTextContent("Custom");
        expect(getCustomInput()).toHaveValue("^");
    });
});
