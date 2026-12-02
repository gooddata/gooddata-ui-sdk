// (C) 2026 GoodData Corporation

import { FormattedMessage } from "react-intl";

export function StoppedStatus() {
    return (
        <div className="gd-gen-ai-chat__conversation__item__stopped" role="status">
            <div className="gd-gen-ai-chat__conversation__item__stopped__line" />
            <div className="gd-gen-ai-chat__conversation__item__stopped__label">
                <FormattedMessage id="gd.gen-ai.state.stopped" />
            </div>
            <div className="gd-gen-ai-chat__conversation__item__stopped__line" />
        </div>
    );
}
