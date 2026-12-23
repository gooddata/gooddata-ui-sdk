// (C) 2025-2026 GoodData Corporation

import { bem } from "../@utils/bem.js";
import { UiIcon } from "../UiIcon/UiIcon.js";

import { type IChipDeleteButtonProps } from "./types.js";

const { e } = bem("gd-ui-kit-chip");

export function ChipDeleteButton({
    onDelete,
    onDeleteKeyDown,
    deleteAriaLabel,
    deleteAriaDescribedBy,
    dataTestId,
}: IChipDeleteButtonProps) {
    return (
        <button
            type="button"
            tabIndex={0}
            data-testid={dataTestId ? `${dataTestId}-delete-button` : undefined}
            aria-label={deleteAriaLabel}
            aria-describedby={deleteAriaDescribedBy}
            className={e("delete")}
            onClick={onDelete}
            onKeyDown={onDeleteKeyDown}
        >
            <span className={e("icon-delete")}>
                <UiIcon type="cross" color="complementary-6" size={14} />
            </span>
        </button>
    );
}
