// (C) 2021-2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { type IInsightWidget, idRef } from "@gooddata/sdk-model";
import {
    BadRequestSdkError,
    DataTooLargeToComputeSdkError,
    DataTooLargeToDisplaySdkError,
    type GoodDataSdkError,
    NoDataSdkError,
    PreviousPeriodOpenRangeSdkError,
    ProtectedReportSdkError,
    UnexpectedSdkError,
} from "@gooddata/sdk-ui";

import { CustomError } from "./CustomError.js";
import { DataTooLargeError } from "./DataTooLargeError.js";
import { NoDataError } from "./NoDataError.js";
import { OtherError } from "./OtherError.js";
import { PreviousPeriodOpenRangeError } from "./PreviousPeriodOpenRangeError.js";

function HostPlaceholder() {
    return <div>Host restricted placeholder</div>;
}

const restrictedPlaceholderProvider = vi.fn((_widget: IInsightWidget) => HostPlaceholder);

vi.mock("../../../../dashboardContexts/DashboardComponentsContext.js", () => ({
    useDashboardComponentsContext: () => ({
        RestrictedPlaceholderComponentProvider: restrictedPlaceholderProvider,
    }),
}));

const widget = {
    type: "insight",
    ref: idRef("widget-1"),
    insight: idRef("insight-1", "insight"),
} as IInsightWidget;

const DefaultLocale = "en-US";

const messages = {
    "visualization.dataTooLarge.headline": "Data too large Headline",
    "visualization.dataTooLarge.text": "Data too large Text",
    "visualization.empty.headline": "Empty Headline",
    "visualization.error.headline": "Other Error Headline",
    "visualization.error.text": "Other Error Text",
    "visualization.ErrorMessagePreviousPeriodOpenRange": "Previous Period Open Range Headline",
    "visualization.ErrorDescriptionPreviousPeriodOpenRange": "Previous Period Open Range Text",
};

describe("CustomError", () => {
    function renderComponent(error: GoodDataSdkError) {
        return render(
            <IntlProvider key={DefaultLocale} locale={DefaultLocale} messages={messages}>
                <CustomError error={error} widget={widget} forceFullContent />
            </IntlProvider>,
        );
    }

    it.each([
        [
            DataTooLargeToDisplaySdkError.name,
            DataTooLargeError,
            new DataTooLargeToDisplaySdkError(),
            "Data too large Headline",
            "Data too large Text",
            true,
        ],
        [
            DataTooLargeToComputeSdkError.name,
            DataTooLargeError,
            new DataTooLargeToComputeSdkError(),
            "Data too large Headline",
            "Data too large Text",
            true,
        ],
        [NoDataSdkError.name, NoDataError, new NoDataSdkError(), "Empty Headline", "", false],
        [
            PreviousPeriodOpenRangeSdkError.name,
            PreviousPeriodOpenRangeError,
            new PreviousPeriodOpenRangeSdkError(),
            "Previous Period Open Range Headline",
            "Previous Period Open Range Text",
            true,
        ],
        [
            UnexpectedSdkError.name,
            OtherError,
            new UnexpectedSdkError(),
            "Other Error Headline",
            "Other Error Text",
            true,
        ],
        [
            BadRequestSdkError.name,
            OtherError,
            new BadRequestSdkError(),
            "Other Error Headline",
            "Other Error Text",
            true,
        ],
    ])(
        "should render correct error component for %s error",
        (
            _errorName: string,
            _component: any,
            error: GoodDataSdkError,
            headline: string,
            text: string,
            hasText: boolean,
        ) => {
            renderComponent(error);

            expect(screen.getByText(headline)).toBeInTheDocument();
            expect(hasText === false || screen.queryByText(text) !== null).toBe(true);
        },
    );

    it("renders the host's restricted placeholder for the widget when its data is protected", () => {
        renderComponent(new ProtectedReportSdkError());

        expect(screen.getByText("Host restricted placeholder")).toBeInTheDocument();
        expect(restrictedPlaceholderProvider).toHaveBeenCalledWith(widget);
    });
});
