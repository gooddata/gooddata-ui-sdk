// (C) 2026 GoodData Corporation

import { type IAttributeElement } from "@gooddata/sdk-model";

interface ITextFilterAutocompleteParams {
    elements: IAttributeElement[];
    totalElementsCountWithCurrentSettings: number | undefined;
    hasError: boolean;
}

interface ITextFilterAutocomplete {
    autocompleteOptions: string[] | undefined;
    hasMoreAutocompleteOptions: boolean;
}

export function getTextFilterAutocomplete({
    elements,
    totalElementsCountWithCurrentSettings,
    hasError,
}: ITextFilterAutocompleteParams): ITextFilterAutocomplete {
    if (hasError) {
        return { autocompleteOptions: undefined, hasMoreAutocompleteOptions: false };
    }

    const autocompleteOptions = Array.from(
        new Set(
            elements
                .map((el) => el.formattedTitle ?? el.title)
                .filter((t): t is string => t !== null && t !== undefined),
        ),
    );

    return {
        autocompleteOptions,
        hasMoreAutocompleteOptions: elements.length < (totalElementsCountWithCurrentSettings ?? 0),
    };
}
