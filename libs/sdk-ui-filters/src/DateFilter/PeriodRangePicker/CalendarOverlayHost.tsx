// (C) 2026 GoodData Corporation

import { createPortal } from "react-dom";

import { useOverlayZIndexWithRegister } from "@gooddata/sdk-ui-kit";

interface ICalendarOverlayHostProps {
    /** Receives the element the calendar is mounted into, and null once the host is gone. */
    onHostChange: (host: HTMLDivElement | null) => void;
}

/**
 * An element in the document body for the picker's calendar, so that a scrolling or clipping ancestor of
 * the picker does not cut the calendar off.
 *
 * @remarks
 * The host is a layer of its own, as the overlays of the UI kit are: it takes its z-index from their
 * controller, and its `overlay-wrapper` class makes an overlay the picker sits in read a click in the
 * calendar as a click in its own child, not as one outside. The `gd-period-range-picker` class keeps the
 * calendar inside the scope of the picker's stylesheet.
 */
export function CalendarOverlayHost({ onHostChange }: ICalendarOverlayHostProps) {
    const zIndex = useOverlayZIndexWithRegister();

    return createPortal(
        <div
            ref={onHostChange}
            className="overlay-wrapper gd-period-range-picker gd-period-range-picker-overlay s-period-range-picker-overlay"
            style={{ zIndex }}
        />,
        document.body,
    );
}
