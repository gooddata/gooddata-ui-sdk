// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { UiCombobox } from "../UiCombobox/UiCombobox.js";
import { UiComboboxInput } from "../UiCombobox/UiComboboxInput.js";
import { UiComboboxList } from "../UiCombobox/UiComboboxList.js";
import { UiComboboxPopup } from "../UiCombobox/UiComboboxPopup.js";

interface IUiFiscalCalendarMappingComboboxProps {
    /** Names offered as suggestions; the user can still type any other name. */
    suggestions: string[];
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    isError: boolean;
    accessibilityConfig: IAccessibilityConfigBase;
}

/**
 * Text field of the data mapping (schema, table) that suggests the names found in the data source but
 * accepts any text, because a calendar may point to something the scan does not list.
 */
export function UiFiscalCalendarMappingCombobox({
    suggestions,
    value,
    onChange,
    onBlur,
    isError,
    accessibilityConfig,
}: IUiFiscalCalendarMappingComboboxProps) {
    const options = useMemo(() => suggestions.map((name) => ({ id: name, label: name })), [suggestions]);
    return (
        // creatable keeps the typed text when it is not one of the suggestions
        <UiCombobox options={options} value={value} onValueChange={onChange} creatable>
            <UiComboboxInput isError={isError} onBlur={onBlur} accessibilityConfig={accessibilityConfig} />
            <UiComboboxPopup>
                <UiComboboxList />
            </UiComboboxPopup>
        </UiCombobox>
    );
}
