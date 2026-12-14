// (C) 2024-2026 GoodData Corporation

import { type FC, type LegacyRef, type MouseEvent, type ReactNode, useMemo, useState } from "react";

import { type EditorView } from "@codemirror/view";
import cx from "classnames";
import { FormattedMessage, defineMessages, useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";

import { DefaultSyntaxHighlightingInput } from "@gooddata/sdk-ui-kit";

import { makeUserItem } from "../model.js";
import { inputValueSelector } from "../store/chatWindow/chatWindowSelectors.js";
import { setInputValueAction } from "../store/chatWindow/chatWindowSlice.js";
import {
    asyncProcessSelector,
    conversationMessagesSelector,
    conversationsLoadedSelector,
    refocusSelector,
} from "../store/messages/messagesSelectors.js";
import { newMessageAction } from "../store/messages/messagesSlice.js";
import { type RootState } from "../store/types.js";
import { isClarificationQuestionsItem } from "../utils.js";

import { collectReferences } from "./completion/references.js";
import { useCompletion } from "./completion/useCompletion.js";
import { useConfig } from "./ConfigContext.js";
import { REPLY_BOX_CLASS_NAME, REPLY_BOX_ID } from "./constants.js";
import { GenAiChatAgentSwitching } from "./GenAiChatAgentSwitching.js";
import { GenAiChatContextChooser } from "./GenAiChatContextChooser.js";
import { GenAIChatContextIndicator } from "./GenAIChatContextIndicator.js";
import { useHighlight } from "./highlight/useHighlight.js";
import { useFullscreenCheck } from "./hooks/useFullscreenCheck.js";
import { useInputAutofocus } from "./hooks/useInputAutofocus.js";
import { useStopResponse } from "./hooks/useStopResponse.js";

export type InputOwnProps = {
    autofocus?: boolean;
    canManage?: boolean;
    canAnalyze?: boolean;
    targetRef?: LegacyRef<HTMLDivElement>;
};

const msgs = defineMessages({
    placeholder: {
        id: "gd.gen-ai.input-placeholder",
    },
    label: {
        id: "gd.gen-ai.input-label",
    },
});

const isMac =
    typeof navigator !== "undefined" &&
    (navigator.platform.toUpperCase().indexOf("MAC") >= 0 || navigator.userAgent.includes("Macintosh"));

function InputComponent({ autofocus = false, canManage, canAnalyze, targetRef }: InputOwnProps) {
    const intl = useIntl();
    const dispatch = useDispatch();
    const { inputPlaceholder, inputVariant } = useConfig();
    const { isBigScreen, isSmallScreen, isFullscreen } = useFullscreenCheck();

    const conversationsLoaded = useSelector((state: RootState) => conversationsLoadedSelector(state));
    const items = useSelector((state: RootState) => conversationMessagesSelector(state));
    const loading = useSelector((state: RootState) => asyncProcessSelector(state));
    const refocusKey = useSelector((state: RootState) => refocusSelector(state));

    const isBusy = !!loading;
    const isEvaluating = loading === "evaluating";

    const isLoading = loading === "loading" || loading === "clearing";
    const isAssistantLoading = isLoading || loading === "restoring";
    const isEmpty = !items?.length && !isLoading;

    const value = useSelector((state: RootState) => inputValueSelector(state));
    const [areAgentsBusy, setAreAgentsBusy] = useState(true);
    const [hasNoAgents, setHasNoAgents] = useState(false);
    const [editorApi, setApi] = useState<EditorView | null>(null);
    const [focused, setFocused] = useState(false);

    const { onCompletion, used } = useCompletion([], { canManage, canAnalyze });
    const { highlightExtension, atomicCursorExtension } = useHighlight(used);

    const beforeExtensions = useMemo(() => [atomicCursorExtension], [atomicCursorExtension]);
    const extensions = useMemo(() => [highlightExtension], [highlightExtension]);

    const last = items?.[items.length - 1];
    const allowed = !isClarificationQuestionsItem(last) || !!last.filled;

    // Force focus when autofocus is enables on the first mount, right after the initial state is loaded
    // When last item is a multipart message with clarifying questions, do not autofocus
    const ref = useInputAutofocus(editorApi, autofocus && allowed, { isBusy, refocusKey });

    const { stopResponse } = useStopResponse(() => editorApi?.focus());

    const handleSubmit = () => {
        const item = makeUserItem({
            type: "text",
            text: value,
            objects: collectReferences(value, used.current),
        });
        dispatch(newMessageAction(item));
        dispatch(setInputValueAction({ value: "" }));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            const trimmed = value.trim();
            if (isBusy || !trimmed || areAgentsBusy) {
                return true;
            }
            e.preventDefault();
            e.stopPropagation();
            handleSubmit();
            return true;
        }
        return false;
    };

    const handleActionsMouseDown = (e: MouseEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) {
            return;
        }

        e.preventDefault();
        editorApi?.focus();
    };

    const handleContextMouseDown = (e: MouseEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.target as Node)) {
            return;
        }

        e.preventDefault();
        editorApi?.focus();
    };

    const handleOnFocus = () => {
        editorApi?.focus();
    };

    const agentDropdownDisabled = isBusy || isEvaluating;
    const buttonDisabled = !value.trim() || agentDropdownDisabled;

    return (
        <div
            className={cx("gd-gen-ai-chat__input", {
                focused,
                "gd-gen-ai-chat__input--fullscreen": isFullscreen,
                "gd-gen-ai-chat__input--big-screen": isBigScreen,
                "gd-gen-ai-chat__input--small-screen": isSmallScreen,
                "gd-gen-ai-chat__input--empty": isEmpty,
                "gd-gen-ai-chat__input--no-agents": hasNoAgents,
                "gd-gen-ai-chat__input--variant-prominent": inputVariant === "prominent",
            })}
        >
            <div className="gd-gen-ai-chat__input__content">
                <HintText focused={focused} where="top" />
                <div className="gd-gen-ai-chat__input__container">
                    <div className="gd-gen-ai-chat__input__context" onMouseDown={handleContextMouseDown}>
                        <GenAIChatContextIndicator onUpdate={handleOnFocus} />
                    </div>
                    <div ref={targetRef} onFocus={handleOnFocus} />
                    <div id={REPLY_BOX_ID} className={REPLY_BOX_CLASS_NAME} {...ref}>
                        <DefaultSyntaxHighlightingInput
                            className="gd-gen-ai-chat__input__mc"
                            placeholder={inputPlaceholder ?? intl.formatMessage(msgs.placeholder)}
                            label={intl.formatMessage(msgs.label)}
                            value={value}
                            autocompletion={{
                                aboveCursor: true,
                                whenTyping: true,
                                whenTypingDelay: 300,
                            }}
                            beforeExtensions={beforeExtensions}
                            extensions={extensions}
                            onApi={setApi}
                            onChange={(value) => {
                                dispatch(setInputValueAction({ value }));
                            }}
                            onFocus={() => {
                                setFocused(true);
                            }}
                            onBlur={() => {
                                setFocused(false);
                            }}
                            onKeyDown={handleKeyDown}
                            onCompletion={onCompletion}
                        />
                    </div>
                    <GenAiChatAgentSwitching
                        disabled={buttonDisabled}
                        isConversationsLoading={!conversationsLoaded}
                        isAssistantLoading={isAssistantLoading}
                        isInProgress={isEvaluating}
                        agentDropdownDisabled={agentDropdownDisabled}
                        handleSubmit={handleSubmit}
                        handleStop={stopResponse}
                        handleOnFocus={handleOnFocus}
                        onMouseDown={handleActionsMouseDown}
                        setBusy={setAreAgentsBusy}
                        setNoAgents={setHasNoAgents}
                        leftContent={<GenAiChatContextChooser onAddContext={handleOnFocus} />}
                    />
                </div>
                <HintText focused={focused} where="bottom" />
            </div>
        </div>
    );
}

export const Input: FC<InputOwnProps> = InputComponent;

interface IHintTextProps {
    focused: boolean;
    where: "top" | "bottom";
}

function HintText({ where, focused }: IHintTextProps) {
    return (
        <div
            aria-hidden={!focused}
            className={cx("gd-gen-ai-chat__input__info", {
                hidden: !focused,
                top: where === "top",
                bottom: where === "bottom",
            })}
        >
            {isMac ? (
                <FormattedMessage
                    id="gd.gen-ai.autocomplete.input-info.mac"
                    values={{
                        code: (chunks: ReactNode) => <code>{chunks}</code>,
                    }}
                />
            ) : (
                <FormattedMessage
                    id="gd.gen-ai.autocomplete.input-info.win"
                    values={{
                        code: (chunks: ReactNode) => <code>{chunks}</code>,
                    }}
                />
            )}
        </div>
    );
}
