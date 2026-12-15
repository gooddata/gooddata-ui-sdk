// (C) 2025-2026 GoodData Corporation

import { useCallback, useEffect, useRef, useState } from "react";

import { type UiDrawerTransitionProps } from "../types.js";

const MIN_DELAY = 20;

export function useToggleDrawer(open: boolean, props: UiDrawerTransitionProps, showBackdrop = true) {
    const { easing = "ease-out", delay = 0, duration = 300 } = props ?? {};
    const [isOpen, setIsOpen] = useState(false);
    const [isFullyOpen, setFullyOpen] = useState(false);
    const [view, setView] = useState<"closed" | "open">("closed");
    // The timers run one after the other, so there is only one pending timer at a time.
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const toggleDrawer = useCallback(
        (state: boolean) => {
            clearTimeout(timer.current);
            if (state) {
                setIsOpen(true);
            } else {
                setFullyOpen(false);
            }
            timer.current = setTimeout(
                () => {
                    setView(state ? "open" : "closed");
                    timer.current = setTimeout(() => {
                        if (state) {
                            setFullyOpen(true);
                        } else {
                            setIsOpen(false);
                        }
                    }, duration);
                },
                Math.max(MIN_DELAY, delay),
            );
        },
        [delay, duration],
    );

    useEffect(() => {
        if (isOpen === open) {
            return;
        }
        toggleDrawer(open);
    }, [open, isOpen, toggleDrawer]);

    useEffect(() => () => clearTimeout(timer.current), []);

    const contentStyle = {
        transition: `transform ${duration}ms ${easing}, opacity ${duration}ms ${easing}`,
    };

    const backdropStyle = {
        ...(showBackdrop
            ? {}
            : {
                  backgroundColor: "transparent",
              }),
        ...contentStyle,
    };

    return {
        isOpen,
        isFullyOpen,
        view,
        contentStyle,
        backdropStyle,
    };
}
