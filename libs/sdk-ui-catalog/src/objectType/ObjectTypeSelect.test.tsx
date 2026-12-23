// (C) 2025-2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { objectType } from "../automation/testIds.js";
import { TestIntlProvider } from "../localization/TestIntlProvider.js";

import { ObjectTypeSelect } from "./ObjectTypeSelect.js";

const wrapper = TestIntlProvider;

describe("ObjectTypeSelect", () => {
    const commonProps: Parameters<typeof ObjectTypeSelect>[0] = {
        selectedTypes: [],
        enabledObjectTypes: [
            "analyticalDashboard",
            "insight",
            "measure",
            "computedAttribute",
            "attribute",
            "fact",
            "dataSet",
        ],
        onSelect: vi.fn(),
        counter: {
            measure: 0,
            fact: 0,
            attribute: 0,
            dataSet: 0,
            insight: 0,
            analyticalDashboard: 0,
            parameter: 0,
            computedAttribute: 0,
            document: 0,
        },
    };

    it("renders a button for every object type with accessible label", () => {
        const counter = {
            analyticalDashboard: 1,
            insight: 2,
            measure: 3,
            parameter: 4,
            fact: 4,
            attribute: 5,
            dataSet: 6,
            // Counted under the attribute button: a computed attribute has none of its own.
            computedAttribute: 2,
            document: 8,
        };
        render(
            <ObjectTypeSelect
                {...commonProps}
                counter={counter}
                enabledObjectTypes={[...commonProps.enabledObjectTypes, "parameter", "document"]}
            />,
            { wrapper },
        );

        expect(screen.getByRole("button", { name: "Dashboard: 1" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Visualization: 2" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Metric: 3" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Parameter: 4" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fact: 4" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Attribute: 7" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Date dataset: 6" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Document: 8" })).toBeInTheDocument();
    });

    it("leaves the counts out of the accessible labels when counts are unavailable", () => {
        render(
            <ObjectTypeSelect
                {...commonProps}
                counter={undefined}
                enabledObjectTypes={[...commonProps.enabledObjectTypes, "parameter", "document"]}
            />,
            { wrapper },
        );

        expect(screen.getByRole("button", { name: "Dashboard" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Visualization" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Metric" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Parameter" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Fact" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Attribute" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Date dataset" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Document" })).toBeInTheDocument();
    });

    it("has no document button when documents are not enabled", () => {
        render(<ObjectTypeSelect {...commonProps} />, { wrapper });

        expect(screen.queryByTestId(`${objectType}/document`)).not.toBeInTheDocument();
    });

    it("has no button of its own for computed attributes", () => {
        render(<ObjectTypeSelect {...commonProps} />, { wrapper });

        expect(screen.queryByTestId(`${objectType}/computedAttribute`)).not.toBeInTheDocument();
    });

    it("calls onSelect with added type when clicking an unselected type", () => {
        const onSelect = vi.fn();

        render(<ObjectTypeSelect {...commonProps} onSelect={onSelect} />, { wrapper });

        fireEvent.click(screen.getByRole("button", { name: /Dashboard/ }));

        expect(onSelect).toHaveBeenCalledWith(["analyticalDashboard"]);
    });

    it("calls onSelect with every type in the selected group", () => {
        const onSelect = vi.fn();

        render(<ObjectTypeSelect {...commonProps} onSelect={onSelect} />, { wrapper });

        fireEvent.click(screen.getByRole("button", { name: /Attribute/ }));

        expect(onSelect).toHaveBeenCalledWith(["attribute", "computedAttribute"]);
    });

    it("calls onSelect with removed type when clicking an already selected type", () => {
        const onSelect = vi.fn();

        render(
            <ObjectTypeSelect {...commonProps} selectedTypes={["analyticalDashboard"]} onSelect={onSelect} />,
            { wrapper },
        );

        fireEvent.click(screen.getByRole("button", { name: /Dashboard/ }));

        expect(onSelect).toHaveBeenCalledWith([]);
    });

    it("allows selecting an individual object type using data-testid", () => {
        render(<ObjectTypeSelect {...commonProps} />, { wrapper });

        const objectTypeElements = screen.getAllByTestId(objectType);
        expect(objectTypeElements.length).toBe(6);

        expect(screen.getByTestId(`${objectType}/analyticalDashboard`)).toBeVisible();
        expect(screen.getByTestId(`${objectType}/insight`)).toBeVisible();
        expect(screen.getByTestId(`${objectType}/measure`)).toBeVisible();
        expect(screen.getByTestId(`${objectType}/fact`)).toBeVisible();
        expect(screen.getByTestId(`${objectType}/attribute`)).toBeVisible();
        expect(screen.getByTestId(`${objectType}/dataSet`)).toBeVisible();
    });

    it("shows parameter button only when enabled", () => {
        const { rerender } = render(<ObjectTypeSelect {...commonProps} />, { wrapper });

        expect(screen.queryByTestId(`${objectType}/parameter`)).not.toBeInTheDocument();

        rerender(
            <ObjectTypeSelect
                {...commonProps}
                enabledObjectTypes={[...commonProps.enabledObjectTypes, "parameter"]}
            />,
        );

        expect(screen.getByTestId(`${objectType}/parameter`)).toBeVisible();
    });
});
