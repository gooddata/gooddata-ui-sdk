// (C) 2026 GoodData Corporation

import { useState } from "react";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { AWS_REGIONS, isAwsRegionCode } from "./awsRegions.js";
import { UiAwsRegionCombobox } from "./UiAwsRegionCombobox.js";

const NOTE = "Note: Use an access key from your AWS European Sovereign Cloud account.";

function RegionField({
    initialValue = "",
    onChange,
    size,
}: {
    initialValue?: string;
    onChange?: (value: string) => void;
    size?: "small" | "medium";
}) {
    const [value, setValue] = useState(initialValue);
    return (
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <label htmlFor="region">Region</label>
            <UiAwsRegionCombobox
                id="region"
                size={size}
                value={value}
                onChange={(next) => {
                    setValue(next);
                    onChange?.(next);
                }}
                accessibilityConfig={{ ariaDescribedBy: "region-error", ariaRequired: true }}
            />
            <div id="region-error">Check the region.</div>
        </IntlProvider>
    );
}

const getInput = () => screen.getByRole("combobox", { name: "Region" });
const type = (text: string) => fireEvent.change(getInput(), { target: { value: text } });
const pressKey = (code: string) => fireEvent.keyDown(getInput(), { key: code, code });
const getChevron = () => document.querySelector(".gd-ui-kit-combobox__chevron")!;
// The text of each listed option, which is also what a screen reader reads.
const getOptions = () => screen.queryAllByRole("option").map((option) => option.textContent);

describe("UiAwsRegionCombobox", () => {
    it("lists the regions by name with their codes, sorted by name, in two groups", () => {
        render(<RegionField />);

        pressKey("ArrowDown");

        const aws = screen.getByRole("group", { name: "AWS regions" });
        const awsOptions = within(aws)
            .getAllByRole("option")
            .map((option) => option.textContent);
        expect(awsOptions).toHaveLength(34);
        expect(awsOptions.slice(0, 2)).toEqual([
            "Africa (Cape Town), af-south-1",
            "Asia Pacific (Hong Kong), ap-east-1",
        ]);
        expect(awsOptions).toEqual([...awsOptions].sort((a, b) => a.localeCompare(b, "en")));
        const sovereign = screen.getByRole("group", { name: "AWS European Sovereign Cloud" });
        expect(
            within(sovereign)
                .getAllByRole("option")
                .map((option) => option.textContent),
        ).toEqual(["Germany (Brandenburg), eusc-de-east-1"]);
        expect(getInput()).toHaveAttribute("aria-activedescendant", within(aws).getAllByRole("option")[0].id);
    });

    it("gives its options ids that no other region field on the page has", () => {
        render(
            <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
                <UiAwsRegionCombobox value="" onChange={() => {}} accessibilityConfig={{ ariaLabel: "A" }} />
                <UiAwsRegionCombobox value="" onChange={() => {}} accessibilityConfig={{ ariaLabel: "B" }} />
            </IntlProvider>,
        );
        const highlightedIn = (name: string) => {
            const input = screen.getByRole("combobox", { name });
            fireEvent.keyDown(input, { key: "ArrowDown", code: "ArrowDown" });
            const id = input.getAttribute("aria-activedescendant");
            fireEvent.keyDown(input, { key: "Escape", code: "Escape" });
            return id;
        };

        const first = highlightedIn("A");
        const second = highlightedIn("B");

        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
        expect(first).not.toBe(second);
    });

    it("only focuses the empty field on Tab or a click, while the chevron and ↓ open the list", async () => {
        const user = userEvent.setup();
        render(<RegionField />);

        await user.tab();

        expect(getInput()).toHaveFocus();
        expect(getInput()).toHaveAttribute("aria-expanded", "false");

        await user.click(getInput());

        expect(getInput()).toHaveFocus();
        expect(getInput()).toHaveAttribute("aria-expanded", "false");
        expect(getOptions()).toEqual([]);

        fireEvent.click(getChevron());

        expect(getInput()).toHaveAttribute("aria-expanded", "true");
        expect(getInput()).toHaveFocus();
        expect(getOptions()).toHaveLength(35);

        fireEvent.click(getChevron());

        expect(getInput()).toHaveAttribute("aria-expanded", "false");

        pressKey("ArrowDown");

        expect(getInput()).toHaveAttribute("aria-expanded", "true");
    });

    it("opens the list by typing, while a click into typed text, even a listed code, only focuses the field", async () => {
        const user = userEvent.setup();
        render(<RegionField />);

        await user.click(getInput());
        await user.keyboard("eu-west-1");

        expect(getInput()).toHaveAttribute("aria-expanded", "true");

        await user.click(getInput());

        expect(getInput()).toHaveAttribute("aria-expanded", "true");

        pressKey("Escape");
        await user.click(getInput());

        expect(getInput()).toHaveValue("eu-west-1");
        expect(getInput()).toHaveAttribute("aria-expanded", "false");
    });

    it("opens the list on the picked region by a click on its name, which can't be edited", () => {
        render(<RegionField initialValue="eu-central-1" />);

        fireEvent.click(getInput());

        expect(getInput()).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
            "Europe (Frankfurt), eu-central-1",
        );
        expect(getInput()).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("option", { selected: true }).id,
        );
        expect(getInput()).toHaveAttribute("readonly");
    });

    it("moves the highlight to the first and last region with Home and End", () => {
        render(<RegionField />);
        pressKey("ArrowDown");

        pressKey("End");

        const options = screen.getAllByRole("option");
        expect(getInput()).toHaveAttribute("aria-activedescendant", options[options.length - 1].id);

        pressKey("Home");

        expect(getInput()).toHaveAttribute("aria-activedescendant", options[0].id);
    });

    it("takes the small size of the form fields", () => {
        const { container } = render(<RegionField size="small" />);

        expect(container.querySelector(".gd-ui-kit-text-input__field--size-small")).toBeInTheDocument();
    });

    it("finds a region by its name or code, and Enter picks the first match", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);

        type("frankfurt");
        expect(getOptions()).toEqual(["Europe (Frankfurt), eu-central-1"]);

        type("eu-central");
        expect(getOptions()).toEqual(["Europe (Frankfurt), eu-central-1", "Europe (Zurich), eu-central-2"]);

        pressKey("Enter");

        expect(onChange.mock.calls).toEqual([["frankfurt"], ["eu-central"], ["eu-central-1"]]);
        expect(getInput()).toHaveValue("Europe (Frankfurt)");
        expect(getInput()).toHaveAttribute("readonly");
        expect(document.querySelectorAll('label[for="region"]')).toHaveLength(1);
        expect(getInput()).toHaveAccessibleDescription("eu-central-1 Check the region.");
    });

    it("sends a region picked from the list once, by its code, and one empty value when it is cleared", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);
        pressKey("ArrowDown");

        fireEvent.click(
            screen
                .getAllByRole("option")
                .find((option) => option.textContent === "Europe (Frankfurt), eu-central-1")!,
        );

        expect(onChange.mock.calls).toEqual([["eu-central-1"]]);
        expect(getInput()).toHaveValue("Europe (Frankfurt)");

        pressKey("Backspace");

        expect(onChange.mock.calls).toEqual([["eu-central-1"], [""]]);
        expect(getInput()).toHaveValue("");
    });

    it("sends one empty value when Escape resets typed text", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);
        type("eu-we");

        pressKey("Escape");
        pressKey("Escape");

        expect(onChange.mock.calls).toEqual([["eu-we"], [""]]);
        expect(getInput()).toHaveValue("");
    });

    it("picks a region from the list or by its code, but not by a typed name", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);

        type("Europe (Frankfurt)");
        fireEvent.blur(getInput());

        expect(onChange.mock.calls).toEqual([["Europe (Frankfurt)"]]);
        expect(getInput()).toHaveValue("Europe (Frankfurt)");
        expect(getInput()).not.toHaveAttribute("readonly");
    });

    it("keeps a typed code of a listed region as typed until the field loses the focus", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);

        type("eu-west-1");

        expect(onChange.mock.calls).toEqual([["eu-west-1"]]);
        expect(getInput()).toHaveValue("eu-west-1");
        expect(getInput()).not.toHaveAttribute("readonly");

        fireEvent.blur(getInput());

        expect(getInput()).toHaveValue("Europe (Ireland)");
        expect(onChange.mock.calls).toEqual([["eu-west-1"]]);
    });

    it("shows a region the parent sets over the text the user has typed", () => {
        const onChange = vi.fn();
        const field = (value: string) => (
            <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
                <UiAwsRegionCombobox
                    value={value}
                    onChange={onChange}
                    accessibilityConfig={{ ariaLabel: "Region" }}
                />
            </IntlProvider>
        );
        const { rerender } = render(field(""));

        type("eu-west");
        expect(onChange.mock.calls).toEqual([["eu-west"]]);
        rerender(field("eu-west"));
        expect(getInput()).toHaveValue("eu-west");

        rerender(field("us-west-2"));
        expect(getInput()).toHaveValue("US West (Oregon)");
        expect(getInput()).toHaveAttribute("readonly");

        rerender(field(""));
        expect(getInput()).toHaveValue("");
        expect(getInput()).not.toHaveAttribute("readonly");
    });

    it("offers a typed code of a region that is not listed as Custom", () => {
        const onChange = vi.fn();
        render(<RegionField onChange={onChange} />);

        type("us-gov-west-1");

        expect(getOptions()).toEqual(["us-gov-west-1, Custom"]);

        pressKey("Enter");
        fireEvent.blur(getInput());

        expect(onChange.mock.calls).toEqual([["us-gov-west-1"], ["us-gov-west-1"]]);
        expect(getInput()).toHaveValue("us-gov-west-1");
        expect(getInput()).not.toHaveAttribute("readonly");
    });

    it("offers nothing for text that is not a region code and tells a screen reader so", () => {
        const { container } = render(<RegionField />);

        type("frankfurtt");

        expect(getOptions()).toEqual([]);
        expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
            "No region matches “frankfurtt”.",
        );
    });

    it("shows a stored code of a region that is not listed as its code", () => {
        render(<RegionField initialValue="cn-north-1" />);

        expect(getInput()).toHaveValue("cn-north-1");
        expect(getInput()).not.toHaveAttribute("readonly");
        expect(getInput()).toHaveAccessibleDescription("Check the region.");
    });

    it("notes under the field that a European Sovereign Cloud region needs an access key from that cloud", () => {
        render(<RegionField initialValue="eusc-de-east-1" />);

        expect(getInput()).toHaveValue("Germany (Brandenburg)");
        expect(screen.getByText(NOTE)).toBeVisible();
        expect(getInput()).toHaveAccessibleDescription(`eusc-de-east-1 ${NOTE} Check the region.`);
    });

    it("clears a picked region with the clear button", () => {
        const onChange = vi.fn();
        render(<RegionField initialValue="eu-west-1" onChange={onChange} />);

        fireEvent.click(screen.getByRole("button", { name: "Clear region" }));

        expect(onChange.mock.calls).toEqual([[""]]);
        expect(getInput()).toHaveValue("");
        expect(getInput()).toHaveFocus();
    });

    it("has no default region and can be marked required", () => {
        render(<RegionField />);

        expect(getInput()).toHaveValue("");
        expect(getInput()).toHaveAttribute("placeholder", "Select a region or enter a region code");
        expect(getInput()).toBeRequired();
    });
});

describe("isAwsRegionCode", () => {
    it.each([
        ["a listed region", "eu-central-1", true],
        ["a GovCloud region", "us-gov-west-1", true],
        ["a code of 32 characters", `abcd-${"a".repeat(25)}-1`, true],
        ["a code longer than 32 characters", `abcd-${"a".repeat(26)}-1`, false],
        ["a region name", "Europe (Frankfurt)", false],
        ["a code in capitals", "EU-CENTRAL-1", false],
    ])("tells %s", (_, text, expected) => {
        expect(isAwsRegionCode(text)).toBe(expected);
    });

    it("takes every listed region", () => {
        expect(AWS_REGIONS.filter(({ code }) => !isAwsRegionCode(code))).toEqual([]);
    });
});
