// (C) 2026 GoodData Corporation

import { useEffect, useRef, useState } from "react";

const ANNOUNCEMENT_DELAY = 500;

/**
 * Holds the text of a live region. A new message empties the region at once and fills it after a delay,
 * so that a screen reader reads the element that has just received focus first and the message after it.
 */
export function useDelayedAnnouncement(): [
    announcement: string,
    announce: (message: string | (() => string)) => void,
] {
    const [announcement, setAnnouncement] = useState("");
    const timeoutRef = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

    // A function gives the message at the end of the delay, from the state at that time.
    const announce = (message: string | (() => string)) => {
        window.clearTimeout(timeoutRef.current);
        setAnnouncement("");
        timeoutRef.current = window.setTimeout(
            () => setAnnouncement(typeof message === "function" ? message() : message),
            ANNOUNCEMENT_DELAY,
        );
    };

    return [announcement, announce];
}
