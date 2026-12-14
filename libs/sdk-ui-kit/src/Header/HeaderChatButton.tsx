// (C) 2007-2026 GoodData Corporation

import { type CSSProperties, type MouseEvent, useLayoutEffect, useRef } from "react";

import cx from "classnames";

import { UiIcon } from "../@ui/UiIcon/UiIcon.js";
import { UiTooltip } from "../@ui/UiTooltip/UiTooltip.js";
import { Button } from "../Button/Button.js";
import { isFocusLost } from "../utils/domUtilities.js";

type HeaderChatButtonProps = {
    title?: string;
    isOpen?: boolean;
    opensAs?: "dialog" | "panel";
    onClick: (e: MouseEvent) => void;
};

/**
 * @internal
 */
export const HEADER_CHAT_BUTTON_ID = "gd-header-chat-button";

/**
 * Id of the assistant panel this button opens. Set on the chat dialog or side panel so the button can reference it
 * through aria-controls.
 *
 * @internal
 */
export const HEADER_CHAT_PANEL_ID = "gd-header-chat-panel";

// Fixed, because the generated test id would follow the accessible name, which no longer says "open".
const HEADER_CHAT_BUTTON_TEST_ID = "open_ai_assistant";

const HEADER_CHAT_TOOLTIP_DELAY = 400;
// Keeps the button stretched to the header height inside the tooltip anchor wrapper.
const TOOLTIP_ANCHOR_STYLES: CSSProperties = { display: "flex", height: "100%" };

export function HeaderChatButton({
    title,
    isOpen = false,
    opensAs = "dialog",
    onClick,
}: HeaderChatButtonProps) {
    const buttonRef = useRef<HTMLElement>(null);
    const wasOpenRef = useRef(isOpen);

    // When the panel closes and takes the focus with it (e.g. Escape or its close button), return
    // the focus here after aria-expanded="false" is committed. Let the panel's own focus restoration
    // run first: it may return to another opener, in which case this fallback must not override it.
    useLayoutEffect(() => {
        const wasOpen = wasOpenRef.current;
        wasOpenRef.current = isOpen;
        if (wasOpen && !isOpen) {
            queueMicrotask(() => {
                if (!wasOpenRef.current && isFocusLost()) {
                    buttonRef.current?.focus();
                }
            });
        }
    }, [isOpen]);

    const classNames = cx("gd-header-measure", "gd-header-button", "gd-header-chat");
    // The tooltip is visual only, not a native title: a title equal to the aria-label would be
    // exposed as the accessible description and screen readers would read the name twice.
    // It opens on hover and on keyboard focus, and stays open while the pointer is over it.
    return (
        <UiTooltip
            anchor={
                <Button
                    ref={buttonRef}
                    id={HEADER_CHAT_BUTTON_ID}
                    dataTestId={HEADER_CHAT_BUTTON_TEST_ID}
                    className={classNames}
                    onClick={onClick}
                    accessibilityConfig={{
                        ariaLabel: title,
                        ariaHaspopup: opensAs === "dialog" ? "dialog" : undefined,
                        ariaExpanded: isOpen,
                        // The panel is mounted only while open, so reference it only then.
                        ariaControls: isOpen ? HEADER_CHAT_PANEL_ID : undefined,
                    }}
                >
                    <UiIcon type="genai" size={16} />
                </Button>
            }
            content={title}
            triggerBy={["hover", "focus"]}
            hoverOpenDelay={HEADER_CHAT_TOOLTIP_DELAY}
            arrowPlacement="top"
            optimalPlacement
            accessibilityHidden
            disabled={!title || isOpen}
            anchorWrapperStyles={TOOLTIP_ANCHOR_STYLES}
        />
    );
}
