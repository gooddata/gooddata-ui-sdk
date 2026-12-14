// (C) 2026 GoodData Corporation

import { type IconType } from "../@types/icon.js";
import { UiIcon } from "../UiIcon/UiIcon.js";

/**
 * Decorative icon in a filled square tile. The tile is an empty placeholder while `isLoading` is set.
 */
export function ActionIconTile({
    icon,
    size,
    isLoading,
}: {
    icon: IconType;
    size: number;
    isLoading: boolean;
}) {
    return (
        <UiIcon
            type={icon}
            size={16}
            color={isLoading ? "complementary-2" : "complementary-0"}
            backgroundSize={size}
            backgroundColor={isLoading ? "complementary-2" : "complementary-9"}
            backgroundShape="square"
            accessibilityConfig={{ ariaHidden: true }}
        />
    );
}

/**
 * Decorative icon at the end of a title or a row. It has the color of the text.
 */
export function ActionTrailingIcon({ icon }: { icon: IconType }) {
    return <UiIcon type={icon} size={16} color="currentColor" accessibilityConfig={{ ariaHidden: true }} />;
}
