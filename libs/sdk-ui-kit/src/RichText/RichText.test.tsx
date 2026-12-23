// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { type IRichTextProps, RichText } from "./RichText.js";

// The reference-evaluating hook reaches for a strict backend whether or not references are on.
const renderRichText = (props: IRichTextProps) =>
    render(
        <BackendProvider backend={dummyBackend()}>
            <WorkspaceProvider workspace="ws-1">
                <RichText {...props} />
            </WorkspaceProvider>
        </BackendProvider>,
    );

describe("RichText", () => {
    it("recognises the whole of markdown by default", async () => {
        renderRichText({ value: "# Heading" });

        expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Heading");
    });

    it("leaves strikethrough and highlight as typed by default", async () => {
        const { container } = renderRichText({ value: "~~a~~ ==a==" });

        expect(await screen.findByText("~~a~~ ==a==")).toBeInTheDocument();
        expect(container.querySelector("del, mark")).toBeNull();
    });

    it("narrowed to emphasis, leaves a heading as the characters that were typed", async () => {
        const { container } = renderRichText({ value: "# Heading", allowedMarkdown: ["emphasis"] });

        expect(await screen.findByText("# Heading")).toBeInTheDocument();
        expect(container.querySelector("h1")).toBeNull();
    });

    it("gives a link an explicit tabindex, which WebKit needs for Tab to reach it", async () => {
        renderRichText({ value: "[Docs](https://example.com)" });

        expect(await screen.findByRole("link", { name: "Docs" })).toHaveAttribute("tabindex", "0");
    });

    it("recognises the features it is given and no others", async () => {
        const { container } = renderRichText({
            value: "# Heading with **bold**",
            allowedMarkdown: ["headings"],
        });

        expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Heading with **bold**");
        expect(container.querySelector("strong")).toBeNull();
    });

    it("draws each blank line kept for typed whitespace", async () => {
        const { container } = renderRichText({
            value: "a\n\n\n\nb",
            allowedMarkdown: ["typedWhitespace"],
        });

        expect(await screen.findByText("b")).toBeInTheDocument();
        expect(container.querySelectorAll(".gd-rich-text-blank-line")).toHaveLength(2);
    });

    it("draws the blank lines kept above the first block for typed whitespace", async () => {
        const { container } = renderRichText({
            value: "\n\nb",
            allowedMarkdown: ["typedWhitespace"],
        });

        expect(await screen.findByText("b")).toBeInTheDocument();
        expect(container.querySelectorAll(".gd-rich-text-blank-line")).toHaveLength(2);
    });

    it("keeps the indentation of every line for typed whitespace", async () => {
        const { container } = renderRichText({
            value: "  first\n    second",
            allowedMarkdown: ["typedWhitespace"],
        });

        await screen.findByText(/second/);
        expect(container.querySelector("p")?.textContent).toBe("  first\n    second");
    });

    it("narrowed to no features at all, renders the whole value as text", async () => {
        const { container } = renderRichText({ value: "# Heading", allowedMarkdown: [] });

        expect(await screen.findByText("# Heading")).toBeInTheDocument();
        expect(container.querySelector("h1")).toBeNull();
    });

    // Asked for with the feature ON, so the tag really is parsed as html and it is the missing
    // rehype-raw that keeps it inert. With the feature off it never reaches that question.
    it("renders a recognised html tag as text, having no rehype-raw", async () => {
        const { container } = renderRichText({
            value: "<b>bold</b> and <script>alert(1)</script>",
            allowedMarkdown: ["html"],
        });

        expect(await screen.findByText(/<b>bold<\/b>/)).toBeInTheDocument();
        expect(container.querySelector("b, script")).toBeNull();
    });

    // The whole of what the feature changes: html it recognises is a block of its own, html it does
    // not is paragraph text. Neither renders as markup.
    it("wraps unrecognised html in a paragraph and recognised html in nothing", async () => {
        const withoutHtml = renderRichText({ value: "<div>block</div>", allowedMarkdown: [] });
        expect(await screen.findByText("<div>block</div>")).toBeInTheDocument();
        expect(withoutHtml.container.querySelector("p")).not.toBeNull();
        withoutHtml.unmount();

        const withHtml = renderRichText({ value: "<div>block</div>", allowedMarkdown: ["html"] });
        expect(await screen.findByText("<div>block</div>")).toBeInTheDocument();
        expect(withHtml.container.querySelector("p")).toBeNull();
    });
});

describe("RichText restricted marker", () => {
    const restrictedProps: IRichTextProps = {
        value: "Margin held at {metric/margin} while revenue grew {metric/revenue}.",
        referencesEnabled: true,
        restrictedReferences: [idRef("margin", "measure")],
    };
    const reason = "You don't have access to this reference. Contact your administrator to request access.";

    it("gives the reason, and stays text rather than a control", async () => {
        renderRichText(restrictedProps);

        expect(await screen.findByText("restricted")).toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();

        await userEvent.setup().tab();

        expect(await screen.findByRole("tooltip")).toHaveTextContent(reason);
    });

    it("names its reason to assistive technology, not only on screen", async () => {
        const { container } = renderRichText(restrictedProps);

        const marker = await screen.findByText("restricted");
        const describedBy = marker.getAttribute("aria-describedby");
        expect(describedBy).toBeTruthy();

        // the description the marker points at is filled once it is reached, which for a keyboard
        // user is the same moment the tooltip opens
        await userEvent.setup().tab();

        expect(container.querySelector(`#${describedBy}`)).toHaveTextContent(reason);
    });

    it("marks a reference of either kind the same way", async () => {
        const { container } = renderRichText({
            value: "Sales in {label/city} of {metric/margin}",
            referencesEnabled: true,
            restrictedReferences: [idRef("city", "displayForm"), idRef("margin", "measure")],
        });

        expect(await screen.findAllByText("restricted")).toHaveLength(2);
        expect(container.querySelectorAll(".gd-rich-text-metric-restricted")).toHaveLength(2);
    });
});

describe("RichText parameters", () => {
    it("renders a parameter reference as the value the host supplies", async () => {
        renderRichText({
            value: "Top {parameter/top_n} customers",
            referencesEnabled: true,
            parameterDisplayValues: new Map([["top_n", "5"]]),
        });

        expect(await screen.findByText("5")).toBeInTheDocument();
    });

    it("renders a text that executes nothing while its execution input loads", async () => {
        renderRichText({
            value: "Top {parameter/top_n} customers",
            referencesEnabled: true,
            parameterDisplayValues: new Map([["top_n", "5"]]),
            isExecutionInputLoading: true,
        });

        expect(await screen.findByText("5")).toBeInTheDocument();
    });

    it("leaves the token as it was typed where the host supplies no values", async () => {
        renderRichText({
            value: "Top {parameter/top_n} customers",
            referencesEnabled: true,
        });

        expect(await screen.findByText(/\{parameter\/top_n\}/)).toBeInTheDocument();
    });

    it("offers the parameter token in the edit placeholder", () => {
        renderRichText({ value: "", renderMode: "edit" });

        expect(screen.getByRole("textbox")).toHaveAttribute(
            "placeholder",
            expect.stringContaining("{parameter/parameter_id}"),
        );
    });
});
