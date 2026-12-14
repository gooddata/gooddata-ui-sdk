// (C) 2026 GoodData Corporation

import { FormattedMessage } from "react-intl";

import { Typography } from "@gooddata/sdk-ui-kit";

import { CompactContentError } from "./CompactContentError.js";
import { ErrorContainer } from "./ErrorContainer.js";

interface IErrorProps {
    readonly fullContent: boolean;
}

export function PreviousPeriodOpenRangeError({ fullContent }: IErrorProps) {
    return (
        <ErrorContainer>
            {fullContent ? (
                <div className="info-label-icon gd-icon-filter">
                    <Typography tagName="h2">
                        <FormattedMessage
                            id="visualization.ErrorMessagePreviousPeriodOpenRange"
                            tagName="span"
                        />
                    </Typography>
                    <Typography tagName="p">
                        <FormattedMessage
                            id="visualization.ErrorDescriptionPreviousPeriodOpenRange"
                            tagName="span"
                        />
                    </Typography>
                </div>
            ) : (
                <CompactContentError
                    className="gd-icon-filter"
                    headline="visualization.ErrorMessagePreviousPeriodOpenRange"
                    text="visualization.ErrorDescriptionPreviousPeriodOpenRange"
                />
            )}
        </ErrorContainer>
    );
}
