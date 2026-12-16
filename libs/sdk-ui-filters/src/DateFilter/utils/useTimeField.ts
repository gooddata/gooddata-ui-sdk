// (C) 2026 GoodData Corporation

import { type ChangeEvent, type KeyboardEvent, useEffect, useState } from "react";

import { isArrowKey, isEnterKey } from "@gooddata/sdk-ui-kit";

export type TimeFieldCommitTrigger = "change" | "blur" | "enter";

export interface IUseTimeFieldOptions {
    /** "HH:mm", "HH:mm:ss" with seconds, or empty. */
    value: string;
    withSeconds: boolean;
    /** Empty while the time is cleared or not complete. */
    onTextChange?: (text: string) => void;
    onCommit: (text: string, trigger: TimeFieldCommitTrigger) => void;
    shouldCommitOnChange?: (text: string) => boolean;
    ignoreEnter?: boolean;
}

/**
 * Behaviour of a native time input shared by the date filter's time fields; each keeps its own markup.
 */
export function useTimeField({
    value,
    withSeconds,
    onTextChange,
    onCommit,
    shouldCommitOnChange,
    ignoreEnter = false,
}: IUseTimeFieldOptions) {
    const [text, setText] = useState(value);
    useEffect(() => {
        setText(value);
    }, [value]);

    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextText = event.target.value;
        setText(nextText);
        onTextChange?.(nextText);
        if (shouldCommitOnChange?.(nextText)) {
            onCommit(nextText, "change");
        }
    };

    const onBlur = () => onCommit(text, "blur");

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (isEnterKey(event)) {
            if (!ignoreEnter) {
                onCommit(text, "enter");
            }
        } else if (isArrowKey(event)) {
            // The arrows edit the time; they don't move the focus.
            event.stopPropagation();
        }
    };

    return {
        type: "time",
        value: text,
        step: withSeconds ? 1 : undefined,
        onChange,
        onBlur,
        onKeyDown,
    } as const;
}
