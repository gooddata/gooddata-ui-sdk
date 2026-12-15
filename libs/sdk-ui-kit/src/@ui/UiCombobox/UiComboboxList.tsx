// (C) 2025-2026 GoodData Corporation

import { Fragment, type HTMLAttributes, type ReactNode } from "react";

import cx from "classnames";

import { e } from "./comboboxBem.js";
import type { IUiComboboxOption } from "./types.js";
import { useComboboxState } from "./UiComboboxContext.js";
import { UiComboboxListItem } from "./UiComboboxListItem.js";

/** @internal */
export interface IUiComboboxListProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
    /**
     * The children to render for each option. Renders a `UiComboboxListItem` when not provided.
     */
    children?: (option: IUiComboboxOption, index: number) => ReactNode;
}

interface IListedOption {
    option: IUiComboboxOption;
    /** Position in `availableOptions`, which keyboard navigation and item refs use. */
    index: number;
}

type ListEntry =
    | ({ type: "option" } & IListedOption)
    | { type: "group"; heading: string; options: IListedOption[] };

/**
 * Lists the available options of the surrounding `UiCombobox`, the options of a group under its
 * heading.
 *
 * @internal
 */
export function UiComboboxList({ children, className, ...htmlProps }: IUiComboboxListProps) {
    const { availableOptions, listboxId } = useComboboxState();

    const renderOption = ({ option, index }: IListedOption) =>
        children ? (
            <Fragment key={option.id}>{children(option, index)}</Fragment>
        ) : (
            <UiComboboxListItem key={option.id} option={option} index={index} />
        );

    return (
        <ul role="listbox" {...htmlProps} id={listboxId} className={cx(e("list"), className)} tabIndex={-1}>
            {/* TODO: Implement virtual list */}
            {toListEntries(availableOptions).map((entry, entryIndex) => {
                if (entry.type === "option") {
                    return renderOption(entry);
                }
                const headingId = `${listboxId}-group-${entryIndex}`;
                return (
                    <li key={headingId} role="none">
                        <div id={headingId} className={e("group-heading")}>
                            {entry.heading}
                        </div>
                        <ul role="group" aria-labelledby={headingId} className={e("group-options")}>
                            {entry.options.map(renderOption)}
                        </ul>
                    </li>
                );
            })}
        </ul>
    );
}

function toListEntries(options: IUiComboboxOption[]): ListEntry[] {
    const entries: ListEntry[] = [];
    options.forEach((option, index) => {
        const last = entries.at(-1);
        if (!option.group) {
            entries.push({ type: "option", option, index });
        } else if (last?.type === "group" && last.heading === option.group) {
            last.options.push({ option, index });
        } else {
            entries.push({ type: "group", heading: option.group, options: [{ option, index }] });
        }
    });
    return entries;
}
