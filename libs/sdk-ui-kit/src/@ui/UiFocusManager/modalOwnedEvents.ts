// (C) 2026 GoodData Corporation

/**
 * Key events a modal dialog handles itself. React bubbles the events of a portaled modal through
 * the component tree that opened it, including the menus the modal portals out of its own DOM,
 * so a focus trap around that component must leave them to the modal.
 */
const modalOwnedEvents = new WeakSet<Event>();

export function markModalOwnedEvent(event: Event): void {
    modalOwnedEvents.add(event);
}

export function isModalOwnedEvent(event: Event): boolean {
    return modalOwnedEvents.has(event);
}

/**
 * Key events of a popover that a focus trap around its opener leaves to the browser while focus
 * is inside the popover. The value is the popover content the event came from.
 */
const popoverOwnedEvents = new WeakMap<Event, HTMLElement>();

export function markPopoverOwnedEvent(event: Event, popoverRoot: HTMLElement): void {
    popoverOwnedEvents.set(event, popoverRoot);
}

export function getPopoverOwnedEventRoot(event: Event): HTMLElement | undefined {
    return popoverOwnedEvents.get(event);
}

/**
 * The innermost focus trap or modal dialog that a key event passes in the capture phase. A popover
 * reads it before the trap around it handles the event in the bubble phase.
 */
const innermostFocusOwners = new WeakMap<Event, "focusTrap" | "modal">();

export function claimFocusTrapEvent(event: Event): void {
    innermostFocusOwners.set(event, "focusTrap");
}

export function claimModalEvent(event: Event): void {
    innermostFocusOwners.set(event, "modal");
}

/**
 * True when a focus trap is closer to the event target than any modal dialog.
 */
export function isFocusTrapEvent(event: Event): boolean {
    return innermostFocusOwners.get(event) === "focusTrap";
}

/**
 * Tab events that leave a popover inside a focus trap. The origin is the element (usually the opener)
 * the trap moves focus on from, without focusing it first. The trap skips the elements of the popover,
 * which can be in the trap's own DOM.
 */
export interface IPopoverTabOut {
    origin: HTMLElement;
    popover: HTMLElement;
}

const popoverTabOuts = new WeakMap<Event, IPopoverTabOut>();

export function markPopoverTabOut(event: Event, tabOut: IPopoverTabOut): void {
    popoverTabOuts.set(event, tabOut);
}

export function getPopoverTabOut(event: Event): IPopoverTabOut | undefined {
    return popoverTabOuts.get(event);
}
