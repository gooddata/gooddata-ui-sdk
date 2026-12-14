// (C) 2026 GoodData Corporation

import { defineMessages, useIntl } from "react-intl";

import { UiIconButton, UiTooltip } from "@gooddata/sdk-ui-kit";

import { useConfig } from "../ConfigContext.js";

import { type IGenAIAssistantSendButtonProps } from "./types.js";

const msgs = defineMessages({
    send: {
        id: "gd.gen-ai.button.send",
    },
});

/**
 * Default implementation of the SendButton slot.
 * @public
 */
export function DefaultSendButton({ isDisabled, onClick }: IGenAIAssistantSendButtonProps) {
    const intl = useIntl();
    const sendLabel = intl.formatMessage(msgs.send);
    const isProminent = useConfig().inputVariant === "prominent";

    return (
        <UiTooltip
            triggerBy={["focus", "hover"]}
            arrowPlacement="bottom"
            anchor={
                <UiIconButton
                    icon="arrowUp"
                    variant={isProminent ? "elevated" : "primary"}
                    size={isProminent ? "large" : "small"}
                    dataTestId="send_message"
                    isDisabled={isDisabled}
                    onClick={isDisabled ? undefined : onClick}
                    accessibilityConfig={{
                        ariaLabel: sendLabel,
                    }}
                />
            }
            content={sendLabel}
        />
    );
}
