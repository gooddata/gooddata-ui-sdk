// (C) 2024-2026 GoodData Corporation

import cx from "classnames";
import { FormattedMessage, useIntl } from "react-intl";

import { type IGenAiClarifyingQuestion } from "@gooddata/sdk-model";
import { UiButton, UiIcon, bemFactory, getFocusableElements, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { type IChatConversationLocalItem, type TextContentObject } from "../../../model.js";
import { useConfig } from "../../ConfigContext.js";
import { MarkdownComponent } from "../contents/Markdown.js";

import { SKIP_BUTTON_ID, useConversationClarifyingQuestions } from "./useConversationClarifyingQuestions.js";

const bem = bemFactory("gd-gen-ai-chat-clarifying-questions");

export type ConversationClarifyingQuestionsContentProps = {
    message: IChatConversationLocalItem;
    objects?: TextContentObject[];
    useMarkdown?: boolean;
    questions: IGenAiClarifyingQuestion[];
    isLast?: boolean;
};

export function ConversationClarifyingQuestionsContent(props: ConversationClarifyingQuestionsContentProps) {
    const { questions, message, objects = [], useMarkdown = false, isLast } = props;
    const intl = useIntl();
    const labelId = useIdPrefixed("clarifyingQuestion");
    const { readOnly } = useConfig();

    const { question, index, ref, onSelectOption, keyboardHandler, currentStep, totalSteps } =
        useConversationClarifyingQuestions({
            questions,
            message,
            objects,
            isLast,
        });

    // Answered questions show as the user's answers; a read conversation can't answer the rest.
    if (message.filled || readOnly) {
        return null;
    }

    return (
        <div
            className={cx("gd-gen-ai-chat__conversation__item__content", bem.b())}
            data-testid="gen-ai-clarifying-questions"
        >
            <div className={bem.e("header")}>
                <span id={labelId} data-testid="gen-ai-clarifying-question">
                    {question.text}
                </span>
            </div>
            <div
                className={bem.e("options")}
                role="listbox"
                tabIndex={0}
                onKeyDown={keyboardHandler}
                ref={ref.ref}
                aria-labelledby={labelId}
                aria-activedescendant={`${labelId}-option-${index}`}
            >
                {question.control.options.map((option, i) => (
                    <div
                        key={i}
                        id={`${labelId}-option-${i}`}
                        className={bem.e("option", { focused: index === i })}
                        data-testid="gen-ai-clarifying-option"
                        data-option-text={option.text}
                        role="option"
                        aria-selected={index === i}
                        aria-labelledby={`${labelId}-option-content-${i}`}
                        onClick={() => onSelectOption(question, i)}
                    >
                        <div className={bem.e("option-index")}>{i + 1}</div>
                        <div
                            id={`${labelId}-option-content-${i}`}
                            className={bem.e("option-content")}
                            data-testid="gen-ai-clarifying-option-content"
                            ref={(element) => {
                                getFocusableElements(element, true).focusableElements.forEach(
                                    (focusableElement) => {
                                        focusableElement.tabIndex = -1;
                                    },
                                );
                            }}
                        >
                            <MarkdownComponent
                                allowMarkdown={useMarkdown}
                                references={objects}
                                plainTextReferences
                            >
                                {option.text}
                            </MarkdownComponent>
                        </div>
                        <div className={bem.e("option-select")}>
                            <UiIcon type="arrowRight" color="complementary-7" size={14} />
                        </div>
                    </div>
                ))}
            </div>
            <div className={bem.e("footer")}>
                <div className={bem.e("progress")} data-testid="gen-ai-clarifying-progress">
                    <FormattedMessage
                        id="gd.gen-ai.clarification-question.of"
                        values={{
                            index: currentStep,
                            total: totalSteps,
                        }}
                    />
                </div>
                <UiButton
                    size="small"
                    dataId={SKIP_BUTTON_ID}
                    label={intl.formatMessage({ id: "gd.gen-ai.clarification-question.skip-button" })}
                    onClick={() => {
                        onSelectOption(question, -1);
                    }}
                />
            </div>
        </div>
    );
}
