// (C) 2026 GoodData Corporation

import { FormattedMessage, defineMessage } from "react-intl";
import { useDispatch, useSelector } from "react-redux";

import { type IShowAddMessagePayload, addMessage } from "../../actions/messages_actions.js";
import { canManageProject as canManageProjectSelector } from "../../selectors/permissions_selector.js";
import { getExecutionErrorResponseData } from "../../selectors/report_selector.js";
import { type AppDispatch } from "../../store/types.js";

import { ReportMessage } from "./ReportMessage.js";
import { TraceIdMessage } from "./TraceIdMessage.js";

export function ReportPreviousPeriodOpenRange() {
    const traceId = useSelector(getExecutionErrorResponseData)?.traceId;
    const canManageProject = useSelector(canManageProjectSelector);
    const dispatch = useDispatch<AppDispatch>();

    const showToastMessage = (payload: IShowAddMessagePayload) => {
        dispatch(addMessage(payload));
    };

    return (
        <ReportMessage
            headerMessageId={defineMessage({ id: "dashboard.message.previous_period_open_range.header" }).id}
            className="s-error-previous-period-open-range s-report-message-type-previous_period_open_range"
        >
            <FormattedMessage id="dashboard.message.previous_period_open_range.description" />
            {traceId ? (
                <TraceIdMessage
                    traceId={traceId}
                    canManageProject={canManageProject}
                    showToastMessage={showToastMessage}
                />
            ) : null}
        </ReportMessage>
    );
}
