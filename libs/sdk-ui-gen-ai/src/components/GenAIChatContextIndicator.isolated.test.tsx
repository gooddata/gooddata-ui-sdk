// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { type UnknownAction } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IGenAIUserContext, idRef } from "@gooddata/sdk-model";

import { en_US } from "../localization/bundles/en-US.localization-bundle.js";
import {
    removeContextReferenceAction,
    selectedContextReferencesAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { type RootState } from "../store/types.js";
import { type IGenAIContextObject, type SelectedContext } from "../types.js";

import { GenAIChatContextIndicator } from "./GenAIChatContextIndicator.js";

const { dispatch } = vi.hoisted(() => {
    return { dispatch: vi.fn<(action: UnknownAction) => UnknownAction>() };
});

function makeContext({ withWidget = true }: { withWidget?: boolean } = {}) {
    return {
        view: {
            dashboard: {
                ref: { identifier: "dashboard-1", type: "analyticalDashboard" },
                title: "Revenue Dashboard",
                widgets: [],
            },
        },
        referencedObjects: withWidget
            ? [
                  {
                      objects: [
                          {
                              ref: { identifier: "insight-1", type: "insight" },
                              title: "Sales Chart",
                              type: "WIDGET",
                          },
                      ],
                  },
              ]
            : [],
    } as unknown as IGenAIUserContext;
}

function makeState(
    context: IGenAIUserContext | undefined,
    ambientSelected: SelectedContext = {
        activated: false,
        dashboard: { ref: { identifier: "none" } },
    } as SelectedContext,
): RootState {
    return {
        chatWindow: {
            settings: { enableAiContextSetup: true },
            context: {
                active: context,
                ambient: undefined,
                ambientSelected,
            },
        },
    } as unknown as RootState;
}

let state: RootState = makeState(makeContext());

vi.mock("react-redux", () => ({
    useDispatch: () => dispatch,
    useSelector: (selector: (state: RootState) => unknown) => selector(state),
}));

const messages = Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text]));

function renderIndicator(context: IGenAIUserContext | undefined = makeContext()) {
    state = makeState(context);

    const wrap = (ui: ReactElement) => (
        <IntlProvider locale="en" messages={messages}>
            {ui}
        </IntlProvider>
    );

    const { rerender } = render(wrap(<GenAIChatContextIndicator />));

    return {
        // Swaps the context the selectors see and re-renders, standing in for a store update.
        setContext: (next: IGenAIUserContext | undefined) => {
            state = makeState(next);
            rerender(wrap(<GenAIChatContextIndicator />));
        },
    };
}

describe("GenAIChatContextIndicator", () => {
    beforeEach(() => {
        dispatch.mockClear();
    });

    it("names every chip delete button after the item it removes", () => {
        renderIndicator();

        expect(
            screen.getByRole("button", { name: "Remove Revenue Dashboard from context" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remove Sales Chart from context" })).toBeInTheDocument();
    });

    it("exposes the chips as a named group instead of a live region", () => {
        renderIndicator();

        const group = screen.getByRole("group", { name: "Assistant context" });
        expect(group).not.toHaveAttribute("aria-live");
    });

    it("names the type icon of each chip", () => {
        renderIndicator();

        expect(screen.getByRole("img", { name: "Dashboard" })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Visualization" })).toBeInTheDocument();
    });

    it("keeps announcing after the last chip is gone", async () => {
        const { setContext } = renderIndicator(makeContext({ withWidget: false }));

        setContext(undefined);

        await waitFor(() =>
            expect(screen.getByRole("status")).toHaveTextContent("The assistant context is now empty."),
        );
    });

    it("shows the open document as a chip that toggles its use without a chooser", () => {
        const publisherDocument: IGenAIContextObject = {
            id: "q1",
            ref: idRef("q1", "report"),
            title: "Q1 Report",
            nesting: 0,
            type: "publisherDocument",
            where: "view.publisherDocument",
        };
        state = makeState(
            { view: { publisherDocumentV2: { ref: publisherDocument.ref, title: publisherDocument.title } } },
            { activated: true, publisherDocument },
        );

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        expect(screen.queryByRole("img", { name: "Document" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { expanded: false })).not.toBeInTheDocument();

        fireEvent.click(screen.getByText("Q1 Report"));

        expect(dispatch).toHaveBeenCalledWith(
            selectedContextReferencesAction({ activated: false, publisherDocument }),
        );
    });

    it("shows a document that is not saved yet as a chip", () => {
        const publisherDocument: IGenAIContextObject = {
            id: "unsaved",
            title: "Draft report",
            nesting: 0,
            type: "publisherDocument",
            where: "view.publisherDocument",
        };
        state = makeState(
            { view: { publisherDocumentV2: { title: publisherDocument.title } } },
            { activated: true, publisherDocument },
        );

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        expect(screen.queryByRole("img", { name: "Document" })).not.toBeInTheDocument();
        fireEvent.click(screen.getByText("Draft report"));

        expect(dispatch).toHaveBeenCalledWith(
            selectedContextReferencesAction({ activated: false, publisherDocument }),
        );
    });

    it("names the document chip's toggle after what it does", () => {
        const publisherDocument: IGenAIContextObject = {
            id: "q1",
            ref: idRef("q1", "report"),
            title: "Q1 Report",
            nesting: 0,
            type: "publisherDocument",
            where: "view.publisherDocument",
        };
        state = makeState(
            { view: { publisherDocumentV2: { ref: publisherDocument.ref, title: publisherDocument.title } } },
            { activated: true, publisherDocument },
        );

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        fireEvent.click(screen.getByRole("button", { name: "Stop using Q1 Report as context" }));

        expect(dispatch).toHaveBeenCalledWith(
            selectedContextReferencesAction({ activated: false, publisherDocument }),
        );
    });

    it("names the dashboard chip's toggle after what it does", () => {
        const dashboard: IGenAIContextObject = {
            id: "dashboard-1",
            ref: idRef("dashboard-1", "analyticalDashboard"),
            title: "Revenue Dashboard",
            nesting: 0,
            type: "dashboard",
            where: "view.dashboard",
        };
        state = makeState(undefined, { activated: true, dashboard });

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        fireEvent.click(screen.getByRole("button", { name: "Stop using Revenue Dashboard as context" }));

        expect(dispatch).toHaveBeenCalledWith(
            selectedContextReferencesAction({ activated: false, dashboard }),
        );
    });

    it("shows the full dashboard and visualization name in the chip tooltip", async () => {
        const dashboard: IGenAIContextObject = {
            id: "dashboard-1",
            ref: idRef("dashboard-1", "analyticalDashboard"),
            title: "Revenue Dashboard",
            nesting: 0,
            type: "dashboard",
            where: "view.dashboard",
        };
        const visualization: IGenAIContextObject = {
            id: "insight-1",
            ref: idRef("insight-1", "insight"),
            title: "Spend - 2. Quarter",
            nesting: 1,
            type: "visualization",
            where: "referencedObjects",
        };
        state = makeState(undefined, { activated: true, dashboard, visualization });

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        fireEvent.mouseEnter(screen.getByRole("button", { expanded: false }).parentElement!);

        expect(await screen.findByRole("tooltip")).toHaveTextContent(
            "Revenue Dashboard / Spend - 2. Quarter",
        );
    });

    it("toggles the dashboard on Enter without opening the chooser or moving focus to the input", () => {
        const dashboard: IGenAIContextObject = {
            id: "dashboard-1",
            ref: idRef("dashboard-1", "analyticalDashboard"),
            title: "Revenue Dashboard",
            nesting: 0,
            type: "dashboard",
            where: "view.dashboard",
        };
        state = makeState(undefined, { activated: true, dashboard });
        const onUpdate = vi.fn();

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator onUpdate={onUpdate} />
            </IntlProvider>,
        );

        const toggle = screen.getByRole("button", { name: "Stop using Revenue Dashboard as context" });
        const notPrevented = fireEvent.keyDown(toggle, { key: "Enter", code: "Enter" });
        fireEvent.click(toggle);

        expect(notPrevented).toBe(true);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(dispatch).toHaveBeenCalledWith(
            selectedContextReferencesAction({ activated: false, dashboard }),
        );
        expect(onUpdate).not.toHaveBeenCalled();
    });

    it("removes a document other than the open one through its chip", () => {
        const openDocument: IGenAIContextObject = {
            id: "q1",
            ref: idRef("q1", "report"),
            title: "Q1 Report",
            nesting: 0,
            type: "publisherDocument",
            where: "view.publisherDocument",
        };
        state = makeState(
            { view: { publisherDocumentV2: { ref: idRef("q2", "report"), title: "Q2 Report" } } },
            { activated: true, publisherDocument: openDocument },
        );

        render(
            <IntlProvider locale="en" messages={messages}>
                <GenAIChatContextIndicator />
            </IntlProvider>,
        );

        fireEvent.click(screen.getByRole("button", { name: "Remove Q2 Report from context" }));

        expect(dispatch).toHaveBeenCalledWith(
            removeContextReferenceAction({
                object: {
                    id: "q2",
                    ref: idRef("q2", "report"),
                    title: "Q2 Report",
                    nesting: 0,
                    type: "publisherDocument",
                    where: "view.publisherDocument",
                },
            }),
        );
    });
});
