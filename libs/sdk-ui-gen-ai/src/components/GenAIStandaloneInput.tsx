// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useMemo, useState } from "react";

import type { EditorView } from "@codemirror/view";
import cx from "classnames";
import { defineMessages, useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { type AgentCustomSkill, type GenAIChatEffort } from "@gooddata/sdk-model";
import { useBackendStrict, useWorkspaceStrict } from "@gooddata/sdk-ui";
import { DefaultSyntaxHighlightingInput } from "@gooddata/sdk-ui-kit";

import { useGenAIStandaloneInputData } from "../hooks/useGenAIStandaloneInputData.js";
import { IntlWrapper } from "../localization/IntlWrapper.js";
import { type GenAIAgent } from "../model.js";
import { selectedEffortSelector } from "../store/messages/messagesSelectors.js";

import { useCompletion } from "./completion/useCompletion.js";
import { ConfigProvider, type GenAIAssistantInputVariant } from "./ConfigContext.js";
import { REPLY_BOX_CLASS_NAME } from "./constants.js";
import { CustomizationProvider } from "./CustomizationProvider.js";
import type { IGenAIAssistantSlots } from "./customized/types.js";
import { GenAiChatAgentSwitching } from "./GenAiChatAgentSwitching.js";
import { GenAiStore, type GenAiStoreProps } from "./GenAiStore.js";
import { useHighlight } from "./highlight/useHighlight.js";
import { useDataLoad } from "./hooks/useDataLoad.js";
import { useFullscreenCheck } from "./hooks/useFullscreenCheck.js";
import { useInputAutofocus } from "./hooks/useInputAutofocus.js";

const msgs = defineMessages({
    placeholder: {
        id: "gd.gen-ai.input-placeholder",
    },
});

/**
 * @internal
 */
export type GenAIStandaloneInputProps = Omit<GenAiStoreProps, "children"> & {
    /**
     * Placeholder text for the input. Defaults to the bundled localized placeholder when omitted.
     * The supplied text is used as-is and is not translated. Takes precedence over `placeholder`.
     */
    inputPlaceholder?: string;
    /**
     * Alias for `inputPlaceholder`. Used when `inputPlaceholder` is not provided.
     */
    placeholder?: string;
    /**
     * Callback called when the user submits a message, with the agent and effort picked in the input.
     */
    onStart?: (prompt: string, agentId?: string, effort?: GenAIChatEffort) => void;
    /**
     * Callback called when the user sets an agent.
     */
    onAgentSet?: (agentId: string) => void;
    /**
     * Callback called when the effort picked in the input changes.
     */
    onEffortSet?: (effort: GenAIChatEffort) => void;
    /**
     * Callback called when the agents are loaded.
     */
    onAgentsLoaded?: (agents: GenAIAgent[]) => void;
    /**
     * Additional class name for the input container.
     */
    className?: string;
    /**
     * Whether the user has manage permissions.
     */
    canManage?: boolean;
    /**
     * Whether the user has analyze permissions.
     */
    canAnalyze?: boolean;
    /**
     * Locale for the component.
     */
    locale?: string;
    /**
     * Whether the input should autofocus.
     */
    autofocus?: boolean;
    /**
     * Customization slots for the assistant.
     */
    slots?: IGenAIAssistantSlots;
    /**
     * Appearance of the input. Defaults to `default`.
     */
    inputVariant?: GenAIAssistantInputVariant;
    /**
     * Skills an agent must support to be listed in the input.
     */
    requiredSkills?: AgentCustomSkill[];
    /**
     * Skills of which an agent must support at least one to be listed in the input.
     */
    anyOfSkills?: AgentCustomSkill[];
};

function StandaloneInputContent({
    onStart,
    onAgentSet,
    onEffortSet,
    onAgentsLoaded,
    className,
    canManage,
    canAnalyze,
    inputPlaceholder,
    placeholder,
    autofocus = true,
    inputVariant,
    requiredSkills,
    anyOfSkills,
}: Omit<GenAIStandaloneInputProps, keyof GenAiStoreProps>) {
    const intl = useIntl();
    const [value, setValue] = useState("");
    const [editorApi, setApi] = useState<EditorView | null>(null);
    const { selectedAgentId, agents } = useGenAIStandaloneInputData(requiredSkills, anyOfSkills);
    // The input's store never has a current conversation, so the pick lives in the global selection.
    const selectedEffort = useSelector(selectedEffortSelector);

    useDataLoad();

    useEffect(() => {
        if (selectedAgentId) {
            onAgentSet?.(selectedAgentId);
        }
    }, [selectedAgentId, onAgentSet]);

    useEffect(() => {
        onEffortSet?.(selectedEffort);
    }, [selectedEffort, onEffortSet]);

    useEffect(() => {
        if (agents) {
            onAgentsLoaded?.(agents);
        }
    }, [agents, onAgentsLoaded]);

    const { isFullscreen, isBigScreen, isSmallScreen } = useFullscreenCheck();

    const { onCompletion, used } = useCompletion([], { canManage, canAnalyze });
    const { highlightExtension, atomicCursorExtension } = useHighlight(used);

    const beforeExtensions = useMemo(() => [atomicCursorExtension], [atomicCursorExtension]);
    const extensions = useMemo(() => [highlightExtension], [highlightExtension]);

    // Force focus when autofocus is enables on the first mount, right after the initial state is loaded
    const ref = useInputAutofocus(editorApi, autofocus, { isBusy: false, refocusKey: 0 });

    const handleSubmit = useCallback(() => {
        const trimmed = value.trim();
        if (trimmed) {
            onStart?.(trimmed, selectedAgentId, selectedEffort);
            setValue("");
        }
    }, [value, selectedAgentId, selectedEffort, onStart]);

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            const trimmed = value.trim();
            if (trimmed) {
                e.preventDefault();
                e.stopPropagation();
                handleSubmit();
                return true;
            }
        }
        return false;
    };

    return (
        <div
            className={cx("gd-gen-ai-chat__input", className, {
                "gd-gen-ai-chat__input--fullscreen": isFullscreen,
                "gd-gen-ai-chat__input--big-screen": isBigScreen,
                "gd-gen-ai-chat__input--small-screen": isSmallScreen,
                "gd-gen-ai-chat__input--variant-prominent gd-gen-ai-chat__input--landing":
                    inputVariant === "prominent",
            })}
        >
            <div className="gd-gen-ai-chat__input__content">
                <div className="gd-gen-ai-chat__input__container">
                    <div className={REPLY_BOX_CLASS_NAME} {...ref}>
                        <DefaultSyntaxHighlightingInput
                            className="gd-gen-ai-chat__input__mc"
                            placeholder={
                                inputPlaceholder ?? placeholder ?? intl.formatMessage(msgs.placeholder)
                            }
                            value={value}
                            onApi={setApi}
                            onChange={setValue}
                            onKeyDown={handleKeyDown}
                            beforeExtensions={beforeExtensions}
                            extensions={extensions}
                            onCompletion={onCompletion}
                        />
                    </div>
                    <GenAiChatAgentSwitching
                        agentsOverride={agents}
                        disabled={!value.trim()}
                        agentDropdownDisabled={false}
                        isAssistantLoading={false}
                        isConversationsLoading={false}
                        isInProgress={false}
                        handleSubmit={handleSubmit}
                    />
                </div>
            </div>
        </div>
    );
}

/**
 * @internal
 */
export function GenAIStandaloneInput(props: GenAIStandaloneInputProps) {
    const { backend, workspace, locale, slots, ...rest } = props;
    const effectiveBackend = useBackendStrict(backend);
    const effectiveWorkspace = useWorkspaceStrict(workspace);

    return (
        <IntlWrapper locale={locale}>
            <GenAiStore {...props} backend={effectiveBackend} workspace={effectiveWorkspace}>
                <CustomizationProvider slots={slots}>
                    <ConfigProvider inputVariant={rest.inputVariant}>
                        <StandaloneInputContent {...rest} />
                    </ConfigProvider>
                </CustomizationProvider>
            </GenAiStore>
        </IntlWrapper>
    );
}
