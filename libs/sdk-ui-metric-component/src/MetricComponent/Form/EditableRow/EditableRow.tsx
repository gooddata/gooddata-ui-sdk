// (C) 2021-2026 GoodData Corporation

import { memo, useCallback, useId, useLayoutEffect, useRef, useState } from "react";

import cx from "classnames";

import { type ISeparators } from "@gooddata/sdk-model";
// we need this version of classnames, tss version work differently
import { type IAlignPoint, RichTextWithTooltip } from "@gooddata/sdk-ui-kit";

import { makeStyles } from "../../../shared/theme/index.js";

const useStyles = makeStyles()((theme) => {
    return {
        root: {
            display: "flex",
            width: "100%",
        },
        richText: {
            [".gd-bubble-trigger"]: {
                width: "100%",
            },
            minHeight: "29px",
            maxHeight: "250px",
            border: "1px solid transparent",
            padding: "4px 4px",
            color: theme.globals.colors.subtitle,
            lineHeight: "19px",
            cursor: "pointer",
            "&:hover": {
                border: `1px solid ${theme.tabs.colors.border}`,
            },
            "&.readOnly": {
                cursor: "default",
                "&:hover": {
                    borderColor: "transparent",
                },
            },
            textarea: {
                lineHeight: "19px",
                padding: 0,
                fontFamily: theme.fonts.main,
                color: theme.globals.colors.subtitle,
                "&::placeholder": {
                    color: theme.tabs.colors.placeholder,
                },
            },
            "&.active": {
                border: `1px solid ${theme.tabs.colors.border}`,
            },
        },
        richTextFit: {
            textarea: { verticalAlign: "top" },
        },
        richTextView: {
            lineHeight: "19px",
            color: theme.globals.colors.subtitle,
            overflow: "auto",
            "p, ul": { color: theme.globals.colors.description, marginBottom: 0 },
            a: { marginBottom: 0 },
        },
        visuallyHidden: {
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
        },
        // The keyboard trigger of the editor. It stays apart from the rendered description, so links
        // in the description keep their role; its focus is shown on the description it opens.
        editTrigger: {
            "&:focus-visible + *": {
                border: `1px solid ${theme.tabs.colors.border}`,
            },
        },
        // Names the editor's textarea, which it wraps.
        editorLabel: {
            display: "block",
        },
        richTextViewEmpty: {
            lineHeight: "19px",
            color: theme.tabs.colors.placeholder,
        },
    };
});

const richTextTooltipAlignPoints: IAlignPoint[] = [
    { align: "bl tl", offset: { x: 6, y: 4 } },
    { align: "tl bl", offset: { x: 6, y: -4 } },
];

export interface IEditableRowProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    readOnly?: boolean;
    onHeightChange?: (height: number) => void;
    autoResize?: boolean;
    useReferences?: boolean;
    separators?: ISeparators;
    /**
     * Names the field for assistive technology; announced together with the value or the placeholder.
     */
    ariaLabel?: string;
}

function EditableRowComponent({
    value = "",
    onChange,
    placeholder = "",
    className,
    readOnly = false,
    autoResize,
    onHeightChange,
    useReferences = false,
    separators,
    ariaLabel,
}: IEditableRowProps) {
    const { classes } = useStyles();

    const [richTextEditMode, setRichTextEditMode] = useState(false);
    const isEditing = !readOnly && richTextEditMode;

    const handleRichTextClick = useCallback(() => {
        if (!readOnly) {
            setRichTextEditMode(true);
        }
    }, [readOnly]);

    const handleRichTextBlur = useCallback(() => {
        setRichTextEditMode(false);
    }, []);

    const id = useId();
    const triggerId = `${id}-trigger`;
    const viewId = `${id}-view`;
    const isActivatable = !readOnly && !isEditing;

    const element = useRef<HTMLDivElement | null>(null);
    useLayoutEffect(() => {
        if (onHeightChange && element?.current) {
            onHeightChange(element.current.clientHeight);
        }
    });

    if (readOnly && value.length === 0) {
        return null;
    }

    const richText = (
        <RichTextWithTooltip
            value={value}
            renderMode={isEditing ? "edit" : "view"}
            editRows={5}
            autoResize={autoResize}
            showTooltip={isEditing}
            editPlaceholder={placeholder}
            emptyElement={<div className={classes.richTextViewEmpty}>{placeholder}</div>}
            tooltipAlignPoints={richTextTooltipAlignPoints}
            onChange={onChange}
            separators={separators}
            referencesEnabled={useReferences}
        />
    );

    return (
        <div className={cx(classes.root, className)} ref={element}>
            {isActivatable ? (
                <button
                    type="button"
                    id={triggerId}
                    className={cx(classes.visuallyHidden, classes.editTrigger)}
                    aria-labelledby={`${triggerId} ${viewId}`}
                    onClick={handleRichTextClick}
                >
                    {ariaLabel}
                </button>
            ) : null}
            <div
                id={viewId}
                className={cx(classes.richText, {
                    active: isEditing,
                    readOnly,
                    [classes.richTextView]: !isEditing && value,
                    [classes.richTextFit]: autoResize,
                })}
                onClick={handleRichTextClick}
                onBlur={handleRichTextBlur}
            >
                {isEditing && ariaLabel ? (
                    <label className={classes.editorLabel}>
                        <span className={classes.visuallyHidden}>{ariaLabel}</span>
                        {richText}
                    </label>
                ) : (
                    richText
                )}
            </div>
        </div>
    );
}

export const EditableRow = memo(EditableRowComponent);
