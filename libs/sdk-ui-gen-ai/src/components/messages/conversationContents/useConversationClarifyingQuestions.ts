// (C) 2024-2026 GoodData Corporation

import { type KeyboardEvent, useCallback, useMemo, useState } from "react";

import { useDispatch, useSelector } from "react-redux";

import { type IGenAiClarifyingQuestion } from "@gooddata/sdk-model";
import {
    getFocusableElements,
    makeLinearKeyboardNavigation,
    useUiAutofocusConnectors,
} from "@gooddata/sdk-ui-kit";

import { type IChatConversationLocalItem, type TextContentObject, makeUserItem } from "../../../model.js";
import { inputValueSelector } from "../../../store/chatWindow/chatWindowSelectors.js";
import { filledFormAction, newMessageAction } from "../../../store/messages/messagesSlice.js";
import { REPLY_BOX_FOCUS_SOURCES, REPLY_BOX_ID } from "../../constants.js";

export const SKIP_BUTTON_ID = "skip-button";

export interface IUseConversationClarifyingQuestionsProps {
    questions: IGenAiClarifyingQuestion[];
    message: IChatConversationLocalItem;
    objects?: TextContentObject[];
    isLast?: boolean;
}

export function useConversationClarifyingQuestions(props: IUseConversationClarifyingQuestionsProps) {
    const { questions, message, objects = [], isLast } = props;
    const dispatch = useDispatch();

    const [question, setQuestion] = useState<IGenAiClarifyingQuestion>(questions[0]);
    const [answers, setAnswers] = useState<
        { question: string; answer: string; optionIndex: number; questionIndex: number }[]
    >([]);
    const [index, setIndex] = useState(0);

    const inputValue = useSelector(inputValueSelector);
    // Keep the live arrival eligible after completion, but never autofocus restored questions
    // or interrupt a draft. Clearing the draft must not restart a cancelled focus attempt.
    const [shouldAutofocus, setShouldAutofocus] = useState(
        () => Boolean(isLast && !message.complete && !message.filled) && !inputValue,
    );
    if (shouldAutofocus && inputValue) {
        setShouldAutofocus(false);
    }

    const ref = useUiAutofocusConnectors<HTMLDivElement>({
        active: shouldAutofocus && !!isLast && !message.filled && !inputValue,
        stealFocusFrom: REPLY_BOX_FOCUS_SOURCES,
    });

    const onFinishAnswers = useCallback(
        (newAnswers: { question: string; answer: string; optionIndex: number; questionIndex: number }[]) => {
            setShouldAutofocus(false);
            dispatch(
                filledFormAction({
                    assistantMessageId: message.localId,
                    responses: newAnswers.reduce(
                        (acc, { question, answer }) => {
                            acc[question] = answer;
                            return acc;
                        },
                        {} as Record<string, string>,
                    ),
                }),
            );
            dispatch(
                newMessageAction(
                    makeUserItem({
                        type: "clarifyingAnswers",
                        questionsItemId: message.id,
                        answers: newAnswers.map(({ question, answer, questionIndex, optionIndex }) => {
                            return {
                                questionText: question,
                                questionIndex,
                                answer: {
                                    optionIndex,
                                    optionText: answer,
                                    type: "singleChoice",
                                },
                            };
                        }),
                        objects,
                    }),
                ),
            );
            const { firstElement } = getFocusableElements(document.getElementById(REPLY_BOX_ID), true);
            firstElement?.focus();
        },
        [objects, dispatch, message.localId, message.id],
    );

    const onSelectOption = useCallback(
        (question: IGenAiClarifyingQuestion, option: number) => {
            const index = questions.indexOf(question);

            const newAnswers = [
                ...answers,
                ...(option === -1
                    ? []
                    : [
                          {
                              question: question.text,
                              answer: question.control.options[option].text,
                              optionIndex: option,
                              questionIndex: index,
                          },
                      ]),
            ];
            setAnswers(newAnswers);

            const nextQuestion = questions[index + 1];
            if (nextQuestion) {
                setQuestion(nextQuestion);
                setIndex(0);
                ref.element?.focus();
            } else {
                onFinishAnswers(newAnswers);
            }
        },
        [answers, onFinishAnswers, questions, ref.element],
    );

    const keyboardHandler = useMemo(() => {
        const keyDown = makeLinearKeyboardNavigation({
            onFocusNext: () => {
                setIndex((i) => Math.min(i + 1, question.control.options.length - 1));
            },
            onFocusPrevious: () => {
                setIndex((i) => Math.max(i - 1, 0));
            },
            onFocusFirst: () => {
                setIndex(0);
            },
            onFocusLast: () => {
                setIndex(question.control.options.length - 1);
            },
            onSelect: () => {
                onSelectOption(question, index);
            },
        });

        return (e: KeyboardEvent<HTMLDivElement>) => {
            ref.onKeyDown?.(e);
            keyDown(e);
        };
    }, [index, onSelectOption, question, ref]);

    return {
        question,
        index,
        ref,
        onSelectOption,
        keyboardHandler,
        currentStep: questions.indexOf(question) + 1,
        totalSteps: questions.length,
    };
}
