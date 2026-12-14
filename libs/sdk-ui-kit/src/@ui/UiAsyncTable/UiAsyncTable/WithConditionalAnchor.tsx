// (C) 2025-2026 GoodData Corporation

import { type ReactNode } from "react";

import { UiLink } from "../../UiLink/UiLink.js";

import { stopPropagationCallback } from "./utils.js";

// Whether the link opens in a new tab is the decision of whoever built the href, so the column passes
// the target. A link that leaves the application cannot be shown inside an embedding iframe, but only
// its builder knows that it does.
export function WithConditionalAnchor({
    href,
    target,
    children,
}: {
    href?: string;
    target?: "_blank";
    children: ReactNode;
}) {
    return href ? (
        <UiLink
            variant="secondary"
            fullWidth
            href={href}
            target={target}
            rel={target === "_blank" ? "noopener noreferrer" : undefined}
            onClick={(e) => {
                stopPropagationCallback(e);
            }}
            tabIndex={-1}
        >
            {children}
        </UiLink>
    ) : (
        children
    );
}
