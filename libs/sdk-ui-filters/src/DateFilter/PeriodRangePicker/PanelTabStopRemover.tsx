// (C) 2026 GoodData Corporation

import { type ReactNode, useLayoutEffect, useRef } from "react";

/**
 * Takes rc-picker's panels out of the tab order, where each would be a stop with no name or role.
 */
export function PanelTabStopRemover({ id, children }: { id: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    // Runs after every render, because a mode switch replaces the panels.
    useLayoutEffect(() => {
        ref.current?.querySelectorAll(".rc-picker-panel[tabindex]").forEach((panel) => {
            panel.removeAttribute("tabindex");
        });
    });
    return (
        <div ref={ref} id={id} className="gd-period-range-picker__panels">
            {children}
        </div>
    );
}
