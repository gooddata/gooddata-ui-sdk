// (C) 2026 GoodData Corporation

const MODAL_SELECTOR = '[aria-modal="true"]';

/**
 * Whether a modal dialog the element is not part of is stacked on top of it: rendered after it (an
 * overlay at the end of the page) and not containing it. The dialog the element itself sits in
 * contains it, so it does not count.
 *
 * @remarks
 * The metric editor can mount together with a dialog over it, such as the unsaved changes
 * confirmation shown when the editor is closed from its minimized chip. The editor must not move the
 * focus into itself then: the dialog owns the focus until it closes.
 *
 * Anything that is not a DOM node (such as a field's imperative focus handle) is never covered; the
 * caller then checks the node the handle focuses.
 */
export function isCoveredByModal(element: unknown): boolean {
    if (typeof document === "undefined" || !(element instanceof Node)) {
        return false;
    }

    return Array.from(document.querySelectorAll(MODAL_SELECTOR)).some(
        (modal) =>
            !modal.contains(element) &&
            !!(element.compareDocumentPosition(modal) & Node.DOCUMENT_POSITION_FOLLOWING),
    );
}
