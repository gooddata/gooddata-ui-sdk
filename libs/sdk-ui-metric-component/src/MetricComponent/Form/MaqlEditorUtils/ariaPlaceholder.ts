// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useRef, useState } from "react";

import { Compartment, type Extension, StateEffect } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

export interface IAriaPlaceholder {
    /**
     * The text of the hint, exposed as the placeholder of the textbox.
     */
    text: string;
    /**
     * The id of the element with the visible hint, exposed as the description of the textbox.
     * Screen readers do not read the placeholder of the empty editor (its value is the newline
     * of its only line), but they do read its description.
     */
    descriptionId?: string;
}

/**
 * Exposes the hint of the empty editor to assistive technology. The visual placeholder is a
 * separate element outside the textbox, so screen readers do not read it on their own.
 * The hint is exposed only while the document is empty, as the visual placeholder is shown.
 */
export function ariaPlaceholderExtension({ text, descriptionId }: IAriaPlaceholder): Extension {
    const attributes: Record<string, string> = {};
    if (text) {
        attributes["aria-placeholder"] = text;
    }
    if (descriptionId) {
        attributes["aria-describedby"] = descriptionId;
    }
    if (Object.keys(attributes).length === 0) {
        return [];
    }
    return EditorView.contentAttributes.compute(["doc"], (state): Record<string, string> =>
        state.doc.length === 0 ? attributes : {},
    );
}

/**
 * Returns the callback that adds the accessible hint to the editor when it is mounted, and keeps
 * the hint up to date afterwards.
 */
export function useAriaPlaceholder(text: string, descriptionId?: string): (view: EditorView) => void {
    const [compartment] = useState(() => new Compartment());
    const [view, setView] = useState<EditorView | null>(null);
    const latest = useRef<IAriaPlaceholder>({ text, descriptionId });
    latest.current = { text, descriptionId };

    const attach = useCallback(
        (editor: EditorView) => {
            editor.dispatch({
                effects: StateEffect.appendConfig.of(
                    compartment.of(ariaPlaceholderExtension(latest.current)),
                ),
            });
            setView(editor);
        },
        [compartment],
    );

    useEffect(() => {
        if (view && compartment.get(view.state) !== undefined) {
            view.dispatch({
                effects: compartment.reconfigure(ariaPlaceholderExtension({ text, descriptionId })),
            });
        }
    }, [view, text, descriptionId, compartment]);

    return attach;
}
