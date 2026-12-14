// (C) 2026 GoodData Corporation

import { type AriaAttributes } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { accessibilityConfigToAttributes } from "../../typings/utilities.js";

/**
 * ARIA attributes of a control that its title names and its other texts describe.
 * A label from the accessibility config replaces the title. A description from it comes first.
 */
export function getActionAriaAttributes(
    accessibilityConfig: IAccessibilityConfigBase | undefined,
    titleId: string,
    descriptionIds: (string | false | undefined)[],
): AriaAttributes {
    const { ariaLabel, ariaLabelledBy, ariaDescribedBy } = accessibilityConfig ?? {};

    return {
        ...accessibilityConfigToAttributes(accessibilityConfig),
        "aria-labelledby": ariaLabelledBy ?? (ariaLabel ? undefined : titleId),
        "aria-describedby": [ariaDescribedBy, ...descriptionIds].filter(Boolean).join(" ") || undefined,
    };
}
