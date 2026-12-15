// (C) 2025-2026 GoodData Corporation

import { type ReactNode, isValidElement, useEffect, useMemo, useRef, useState } from "react";

import { useIntl } from "react-intl";

import { Overlay } from "../../Overlay/Overlay.js";
import { type IMessage } from "../typings.js";

import { ToastsCenterContext, useToastsCenterValue } from "./context.js";
import { ToastMessageList } from "./ToastsCenterMessage.js";

/**
 * Displays the toasts messages in the current context.
 * Only the topmost context will render any content. If this is in a child context, nothing will be displayed.
 *
 * @internal
 */
export function ToastsCenter({
    containerClassName,
}: {
    /** Extra class(es) added to the toasts overlay container besides "ad-messages-overlay". */
    containerClassName?: string;
}) {
    const { messages, removeMessage, hasParentContext } = ToastsCenterContext.useContextStoreValues([
        "messages",
        "removeMessage",
        "hasParentContext",
    ]);

    const sortedMessages = useMemo(() => [...messages].sort((a, b) => b.createdAt - a.createdAt), [messages]);

    const label = useMessagesLabel(messages);

    if (hasParentContext) {
        return null;
    }

    return (
        <>
            <ScreenReaderToast />

            <Overlay containerClassName={containerClassName}>
                {/* A landmark only while there are messages: an empty one is only noise in the landmarks list */}
                <div className="gd-messages" role={label ? "region" : undefined} aria-label={label}>
                    <ToastMessageList messages={sortedMessages} onRemoveMessage={removeMessage} />
                </div>
            </Overlay>
        </>
    );
}

/**
 * Stores the latest message for the screen reader to read
 * @internal
 */
export function ScreenReaderToast() {
    const latestMessage = ToastsCenterContext.useContextStoreOptional((ctx) => ctx.latestMessage);
    // the text with the type it was shown for, so a region never gets the text of the previous message
    const { id, text: readText, type } = useMessageForScreenReader(latestMessage);
    // only while its toast is shown, or the page keeps a hidden copy of a closed toast
    const isShown = ToastsCenterContext.useContextStoreOptional((ctx) =>
        ctx.messages.some((message) => message.id === id),
    );
    const text = isShown ? readText : "";
    // an error interrupts the reading, the other messages wait for it to pause
    const isError = type === "error";

    return (
        <>
            <div className={"sr-only"} role={"status"} aria-live={"polite"} aria-atomic={"true"}>
                {isError ? null : text}
            </div>
            {/* only while there is one: an empty alert in every dialog is noise to its users and tests */}
            {isError && text ? (
                <div className={"sr-only"} role={"alert"} aria-live={"assertive"} aria-atomic={"true"}>
                    {text}
                </div>
            ) : null}
        </>
    );
}

// Our silent characters: different kinds of spaces. See https://en.wikipedia.org/wiki/Whitespace_character.
const SILENT_CHARACTERS = [" ", " ", " ", " ", " ", " "];
let silentCharIndex = 0;
function augmentWithSilentCharacter(text: string) {
    silentCharIndex = (silentCharIndex + 1) % SILENT_CHARACTERS.length;
    return `${text}${SILENT_CHARACTERS[silentCharIndex++]}`;
}

const MESSAGE_FRESH_TIME = 1000; // ms

interface IScreenReaderMessage {
    id?: IMessage["id"];
    text: string;
    type?: IMessage["type"];
}

/**
 * There is a problem with screen readers when multiple toasts are fired in a row with the same message.
 * To get the screen reader to read the repeated message, we need to add a silent character to the end of the message.
 * We cycle through the silent characters to make sure each new message is unique to the one before it.
 */
function useMessageForScreenReader(message: IMessage | null | undefined): IScreenReaderMessage {
    const [displayedMessage, setDisplayedMessage] = useState<IScreenReaderMessage>({ text: "" });
    // Do not read the old existing message on the first render.
    // There is an exception to this, if the message is fresh, we still want to read it.
    // This can happen when a new message is added and a new dialog is opened immediately.
    // If we didn't do this, the message would not be read.
    const isMessageFresh = !!message && message?.createdAt > Date.now() - MESSAGE_FRESH_TIME;
    const shouldReadMessage = useRef(isMessageFresh);
    shouldReadMessage.current = shouldReadMessage.current || isMessageFresh;

    useEffect(() => {
        if (!message) {
            return;
        }
        if (!shouldReadMessage.current) {
            shouldReadMessage.current = true;
            return;
        }

        // Support both text and node content for screen readers
        // when we pass parameters (like count), the toast system stores the formatted content in message.node instead.
        const messageContent = message.text || getNodeText(message.node);
        setDisplayedMessage({
            id: message.id,
            text: augmentWithSilentCharacter(messageContent),
            type: message.type,
        });
    }, [message]);

    return displayedMessage;
}

/**
 * The text of a formatted message, also when a tag in it, such as `<b>`, made it a list of elements.
 */
function getNodeText(node: unknown): string {
    if (typeof node === "string" || typeof node === "number") {
        return String(node);
    }
    if (Array.isArray(node)) {
        return node.map(getNodeText).join("");
    }
    if (
        isValidElement(node) &&
        typeof node.props === "object" &&
        node.props !== null &&
        "children" in node.props
    ) {
        return getNodeText(node.props.children);
    }
    return "";
}

function useMessagesLabel(messages: IMessage[]) {
    const { formatMessage } = useIntl();

    const numTotal = messages.length;
    const numErrors = messages.filter((message) => message.type === "error").length;
    const numWarnings = messages.filter((message) => message.type === "warning").length;
    const numSuccess = messages.filter((message) => message.type === "success").length;
    const numProgress = messages.filter((message) => message.type === "progress").length;

    if (numTotal === 0) {
        return undefined;
    }

    const errorMessage = formatMessage({ id: "messages.accessibility.partial.error" }, { count: numErrors });
    const warningMessage = formatMessage(
        { id: "messages.accessibility.partial.warning" },
        { count: numWarnings },
    );
    const successMessage = formatMessage(
        { id: "messages.accessibility.partial.success" },
        { count: numSuccess },
    );
    const progressMessage = formatMessage(
        { id: "messages.accessibility.partial.progress" },
        { count: numProgress },
    );

    return formatMessage(
        { id: "messages.accessibility.label" },
        {
            count: numTotal,
            partial: [
                numErrors && errorMessage,
                numWarnings && warningMessage,
                numSuccess && successMessage,
                numProgress && progressMessage,
            ]
                .filter(Boolean)
                .join(", "),
        },
    );
}

/**
 * Provides a context for managing toasts messages.
 * If there is no parent toasts context in the tree, it will also render the messages.
 *
 * @internal
 */
export function ToastsCenterContextProvider({
    skipAutomaticMessageRendering,
    containerClassName,
    children,
}: {
    skipAutomaticMessageRendering?: boolean;
    /** Extra class(es) for the container of the automatically rendered toasts overlay. */
    containerClassName?: string;
    children: ReactNode;
}) {
    return (
        <ToastsCenterContext value={useToastsCenterValue()}>
            {skipAutomaticMessageRendering ? null : <ToastsCenter containerClassName={containerClassName} />}

            {children}
        </ToastsCenterContext>
    );
}
