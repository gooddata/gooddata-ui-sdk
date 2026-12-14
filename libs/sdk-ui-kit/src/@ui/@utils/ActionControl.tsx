// (C) 2026 GoodData Corporation

import { type AriaAttributes, type MouseEvent, type ReactNode, type Ref, forwardRef } from "react";

interface IActionControlProps extends AriaAttributes {
    className: string;
    href?: string;
    target?: "_blank" | "_self";
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    tabIndex?: number;
    dataTestId?: string;
    children?: ReactNode;
}

/**
 * A link when `href` is set, a button otherwise.
 */
export const ActionControl = forwardRef<HTMLButtonElement | HTMLAnchorElement, IActionControlProps>(
    ({ className, href, target, onClick, tabIndex, dataTestId, children, ...ariaAttributes }, ref) => {
        if (href !== undefined) {
            return (
                <a
                    ref={ref as Ref<HTMLAnchorElement>}
                    className={className}
                    href={href}
                    target={target}
                    rel={target === "_blank" ? "noopener noreferrer" : undefined}
                    onClick={onClick}
                    tabIndex={tabIndex}
                    data-testid={dataTestId}
                    {...ariaAttributes}
                >
                    {children}
                </a>
            );
        }

        return (
            <button
                ref={ref as Ref<HTMLButtonElement>}
                type="button"
                className={className}
                onClick={onClick}
                tabIndex={tabIndex}
                data-testid={dataTestId}
                {...ariaAttributes}
            >
                {children}
            </button>
        );
    },
);

ActionControl.displayName = "ActionControl";
