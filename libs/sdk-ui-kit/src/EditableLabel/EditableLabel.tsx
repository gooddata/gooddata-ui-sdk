// (C) 2007-2026 GoodData Corporation

import {
    type ChangeEvent,
    type KeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
    forwardRef,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import cx from "classnames";
import { defaultImport } from "default-import";
import ReactTextareaAutosize from "react-textarea-autosize";
import { v4 as uuid } from "uuid";

import { Overlay } from "../Overlay/Overlay.js";
import { ENUM_KEY_CODE } from "../typings/utilities.js";

import { type IEditableLabelProps } from "./typings.js";

// There are known compatibility issues between CommonJS (CJS) and ECMAScript modules (ESM).
// In ESM, default exports of CJS modules are wrapped in default properties instead of being exposed directly.
// https://github.com/microsoft/TypeScript/issues/52086#issuecomment-1385978414
const TextareaAutosize = defaultImport(ReactTextareaAutosize);

/**
 * @internal
 */
export const EditableLabel = forwardRef<HTMLDivElement, IEditableLabelProps>((props, ref) => {
    const {
        children = false,
        className = "",
        id,
        maxLength = 100000,
        maxRows = 1,
        onSubmit,
        onCancel = (v) => v,
        onEditingStart = (v?: any) => v,
        onChange = (v) => v,
        placeholder = "",
        scrollToEndOnEditingStart = true,
        textareaInOverlay = false,
        autofocus = false,
        isEditableLabelWidthBasedOnText = false,
        isEditableLabelWidthDynamic = false,
        ariaLabel,
        autocomplete,
    } = props;

    const wrapperRef = useRef<HTMLDivElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const measureSpanRef = useRef<HTMLSpanElement>(null);
    const focusTimeoutRef = useRef<number | null>(null);
    const resizeObserverRef = useRef<ResizeObserver | null>(null);

    const [value, setValue] = useState(props.value);
    const [isEditing, setIsEditing] = useState(false);
    const [doFocus, setDoFocus] = useState(false);
    const [shouldRestoreFocus, setShouldRestoreFocus] = useState(false);
    const [rootWidth, setRootWidth] = useState(0);
    const [dynamicWidth, setDynamicWidth] = useState<number | undefined>(undefined);
    const [textareaWidth, setTextareaWidth] = useState(100);
    const [textareaFontSize, setTextareaFontSize] = useState<number | undefined>(undefined);

    const setWrapperRefs = useCallback(
        (node: HTMLDivElement | null): void => {
            wrapperRef.current = node;
            if (typeof ref === "function") {
                ref(node);
            } else if (ref) {
                ref.current = node;
            }
        },
        [ref],
    );

    useEffect(() => {
        setValue(props.value);
    }, [props.value]);

    const onDocumentClick = useCallback((e: MouseEvent): void => {
        if (isClickOutsideTextarea(e.target)) {
            const textAreaNode = textareaRef.current;
            if (textAreaNode) {
                textAreaNode.blur();
            }
        }
    }, []);

    const removeListeners = useCallback((): void => {
        document.removeEventListener("click", onDocumentClick);
    }, [onDocumentClick]);

    const isMultiLine = useMemo((): boolean => {
        return maxRows > 1;
    }, [maxRows]);

    const measureRootDimensions = useCallback((): void => {
        const rootElement = rootRef.current;
        if (!rootElement) {
            return;
        }
        const rootElementFontSize = getComputedStyle(rootElement).fontSize;

        setTextareaWidth(rootElement.offsetWidth);
        setTextareaFontSize(Math.floor(parseInt(rootElementFontSize, 10)));
    }, [rootRef]);

    const selectAndFocus = useCallback((): void => {
        const componentElement = textareaRef.current;

        if (componentElement) {
            if (focusTimeoutRef.current !== null) {
                window.clearTimeout(focusTimeoutRef.current);
            }
            // without the timeout the focus sometimes got stolen by the previously active item for some reason
            focusTimeoutRef.current = window.setTimeout(() => {
                componentElement.focus();

                if (scrollToEndOnEditingStart && isMultiLine) {
                    componentElement.scrollTop = componentElement.scrollHeight;
                }

                componentElement.select();

                if (textareaInOverlay) {
                    measureRootDimensions();
                }
            }, 1);
        }
    }, [scrollToEndOnEditingStart, isMultiLine, textareaInOverlay, measureRootDimensions]);

    const edit = useCallback(
        (_e?: ReactMouseEvent<HTMLDivElement>): void => {
            if (!isEditing) {
                setIsEditing(true);
                document.addEventListener("mousedown", onDocumentClick);
                setDoFocus(true);

                onEditingStart();
            }
        },
        [isEditing, onEditingStart, onDocumentClick],
    );

    const onWrapperKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>): void => {
            const isEnter = event.key === "Enter";
            const isSpace = event.key === " ";
            if (isEnter || isSpace) {
                event.preventDefault();
                event.stopPropagation();
                edit();
            }
        },
        [edit],
    );

    useEffect(() => {
        const rootNode = rootRef.current;
        const focusTimeoutId = focusTimeoutRef.current;

        if (rootNode) {
            resizeObserverRef.current = new ResizeObserver(() => {
                setRootWidth(rootNode.offsetWidth);
            });

            resizeObserverRef.current.observe(rootNode);
        }

        document.addEventListener("click", onDocumentClick);

        if (autofocus) {
            edit();
        }

        return () => {
            if (rootNode) {
                if (resizeObserverRef.current) {
                    resizeObserverRef.current.unobserve(rootNode);
                }
            }
            removeListeners();
            if (focusTimeoutId) {
                clearTimeout(focusTimeoutId);
            }
        };
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (doFocus && isEditing) {
            selectAndFocus();
            setDoFocus(false);
        }
    }, [doFocus, isEditing, selectAndFocus]);

    useEffect(() => {
        if (shouldRestoreFocus && !isEditing) {
            wrapperRef.current?.focus();
            setShouldRestoreFocus(false);
        }
    }, [shouldRestoreFocus, isEditing]);

    // Measure the hidden span to compute dynamic textarea width before paint
    useLayoutEffect(() => {
        if (isEditableLabelWidthDynamic && isEditing && measureSpanRef.current) {
            /**
             * NOTE: In the future consider using `field-sizing: content` to automatically adjust size when typing. This CSS property
             * is only 2026 baseline so as of this writing, the current solution is kept for backward browser compatibility.
             */
            const width = Math.ceil(measureSpanRef.current.getBoundingClientRect().width) + 2;
            setDynamicWidth(width);
        }
    }, [isEditableLabelWidthDynamic, isEditing, value]);

    // Reset dynamic width when editing ends
    useEffect(() => {
        if (!isEditing) {
            setDynamicWidth(undefined);
        }
    }, [isEditing]);

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
        const isSubmit = e.keyCode === (ENUM_KEY_CODE.KEY_CODE_ENTER as number);
        const isCancel = e.keyCode === (ENUM_KEY_CODE.KEY_CODE_ESCAPE as number);

        if (isSubmit || isCancel) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (isSubmit) {
            onSubmitHandler();
            // The textarea that has the focus goes away; the label takes it back (not on blur: focus went elsewhere).
            setShouldRestoreFocus(true);
        }
        if (isCancel) {
            onCancelHandler();
        }
    };

    const onSubmitHandler = (): void => {
        const oldValue = props.value;
        const newTrimmedValue = value.trim();

        if (newTrimmedValue === "") {
            setValue("");
        }

        if (oldValue === newTrimmedValue) {
            onCancel(oldValue);
        } else {
            onSubmit(newTrimmedValue);
        }

        setValue(newTrimmedValue);
        setIsEditing(false);
        removeListeners();
    };

    const onCancelHandler = (): void => {
        onCancel(props.value);
        setValue(props.value);
        setIsEditing(false);
        setShouldRestoreFocus(true);
        removeListeners();
    };

    const onChangeHandler = (e: ChangeEvent<HTMLTextAreaElement>): void => {
        const { value } = e.target;
        setValue(value);
        onChange(value);
    };

    const isClickOutsideTextarea = (target: EventTarget | null): boolean => {
        const textAreaNode = textareaRef.current;
        return !!textAreaNode && !textAreaNode.contains(target as Node);
    };

    const renderTextarea = (style = {}): ReactNode => {
        return (
            <TextareaAutosize
                style={style}
                rows={1}
                maxRows={maxRows}
                maxLength={maxLength}
                onKeyDown={onKeyDown}
                onBlur={onSubmitHandler}
                onChange={onChangeHandler}
                defaultValue={props.value}
                placeholder={placeholder}
                ref={textareaRef}
                id={id}
                aria-label={ariaLabel}
                autoComplete={autocomplete}
            />
        );
    };

    const renderEditableLabelEdit = (): ReactNode => {
        if (textareaInOverlay) {
            return renderTextAreaInOverlay();
        }

        let style = {};
        if (isEditableLabelWidthDynamic && dynamicWidth !== undefined) {
            style = { width: dynamicWidth };
        } else if (rootRef.current && isEditableLabelWidthBasedOnText) {
            style = { width: rootWidth };
        }

        return (
            <>
                {isEditableLabelWidthDynamic ? (
                    <span ref={measureSpanRef} className="gd-editable-label-measure" aria-hidden="true">
                        {value || placeholder}
                    </span>
                ) : null}
                {renderTextarea(style)}
            </>
        );
    };

    const renderTextAreaInOverlay = (): ReactNode => {
        const alignId = `gd-editable-label-${uuid()}`;

        const style = {
            width: textareaWidth,
            fontSize: `${textareaFontSize ?? 14}px`,
            // http://stackoverflow.com/a/6295222
            lineHeight: `${(textareaFontSize ?? 14) * 1.25}px`,
        };

        return (
            <div data-testid="textarea-wrapper" className={`${alignId} gd-editable-label-textarea-wrapper`}>
                <Overlay
                    alignTo={`.${alignId}`}
                    alignPoints={[
                        {
                            align: "cr cr",
                        },
                    ]}
                >
                    <div className="gd-editable-label-overlay">{renderTextarea(style)}</div>
                </Overlay>
            </div>
        );
    };

    const editableLabelClasses = cx(
        {
            "gd-editable-label": true,
            "s-editable-label": true,
            "is-editing": isEditing,
            placeholder: value === "",
        },
        className,
    );

    const displayValue = children || value || placeholder;

    return (
        <div
            data-testid="editable-label"
            ref={setWrapperRefs}
            className={editableLabelClasses}
            onClick={edit}
            tabIndex={isEditing ? -1 : 0}
            role={isEditing ? undefined : "button"}
            aria-label={isEditing ? undefined : ariaLabel}
            onKeyDown={isEditing ? undefined : onWrapperKeyDown}
            onMouseDown={(e) => e.stopPropagation()}
        >
            <div className="gd-editable-label-inner" ref={rootRef}>
                {isEditing ? renderEditableLabelEdit() : displayValue}
            </div>
        </div>
    );
});

EditableLabel.displayName = "EditableLabel";
