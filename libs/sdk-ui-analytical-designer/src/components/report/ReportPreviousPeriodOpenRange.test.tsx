// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { executionInitialState } from "../../store/execution/execution_state.js";
import { type IAppState } from "../../store/types.js";
import { withReport, withRoot } from "../../tests/state_builder.test.helpers.js";
import { withIntl } from "../../utils/with_intl.js";
import { withRedux } from "../../utils/with_redux.js";

import { ReportPreviousPeriodOpenRange } from "./ReportPreviousPeriodOpenRange.js";

const ERROR_TRACE_ID_QUERY = /Error trace ID/;

describe("ReportPreviousPeriodOpenRange", () => {
    const renderReportMessage = (traceId: string | undefined) => {
        const seed = (state: IAppState) =>
            withRoot(
                withReport(state, {
                    execution: {
                        ...executionInitialState,
                        error: { responseData: { traceId, httpStatus: 400, rawData: {} } },
                    },
                }),
                { workspacePermissions: { ...state.workspacePermissions, canManageProject: false } },
            );
        const Wrapped = withRedux(withIntl(ReportPreviousPeriodOpenRange), seed);
        return render(<Wrapped />);
    };

    it("should show the trace ID of the failed request", () => {
        renderReportMessage("trace_id");

        expect(screen.getByText(ERROR_TRACE_ID_QUERY)).toBeInTheDocument();
    });

    it("should not show a trace ID when the request has none", () => {
        renderReportMessage(undefined);

        expect(screen.queryByText(ERROR_TRACE_ID_QUERY)).not.toBeInTheDocument();
    });
});
