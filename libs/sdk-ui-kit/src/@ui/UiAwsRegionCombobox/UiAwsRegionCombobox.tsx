// (C) 2026 GoodData Corporation

import { forwardRef, useId, useState } from "react";

import { useIntl } from "react-intl";

import { uiAwsRegionComboboxMessages as messages } from "../../locales.js";
import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { type SizeMedium, type SizeSmall } from "../@types/size.js";
import { bem } from "../@utils/bem.js";
import { type IUiComboboxOption } from "../UiCombobox/types.js";
import { UiCombobox } from "../UiCombobox/UiCombobox.js";
import { UiComboboxInput } from "../UiCombobox/UiComboboxInput.js";
import { UiComboboxList } from "../UiCombobox/UiComboboxList.js";
import {
    UiComboboxListItem,
    UiComboboxListItemLabel,
    UiComboboxListItemSecondaryText,
} from "../UiCombobox/UiComboboxListItem.js";
import { UiComboboxPopup } from "../UiCombobox/UiComboboxPopup.js";

import { AWS_REGIONS, findAwsRegion, isAwsRegionCode } from "./awsRegions.js";

const { b, e } = bem("gd-ui-kit-aws-region-combobox");

/**
 * Props of {@link UiAwsRegionCombobox}.
 *
 * @internal
 */
export interface IUiAwsRegionComboboxProps {
    /**
     * The code of the region, such as eu-central-1, or the text the user is typing.
     */
    value: string;
    /**
     * Called with the code of a picked region, or with the text the user types.
     */
    onChange: (value: string) => void;
    /**
     * Id of the input, for the `htmlFor` of a label outside the component.
     */
    id?: string;
    /**
     * Marks the field invalid: error-colored border plus `aria-invalid`.
     */
    isError?: boolean;
    /**
     * Height of the field: `"medium"` is 32px, `"small"` is 27px with smaller text.
     * Defaults to `"medium"`.
     */
    size?: SizeSmall | SizeMedium;
    /**
     * Accessible name, description and required state of the input, for example `ariaDescribedBy` of
     * an error under the field.
     */
    accessibilityConfig?: Pick<
        IAccessibilityConfigBase,
        "ariaLabel" | "ariaLabelledBy" | "ariaDescribedBy" | "ariaRequired"
    >;
    /**
     * Test id of the input.
     */
    dataTestId?: string;
}

/**
 * Field for an AWS region: the user picks a listed region, shown by its name and code, or enters the
 * code of a region that is not listed, such as a GovCloud one.
 *
 * @remarks
 * The regions are sorted by name, in a group of their own for the AWS European Sovereign Cloud. The
 * search matches names and codes. A code that is not listed is offered as Custom once it has the shape
 * of a region code ({@link isAwsRegionCode}). When a European Sovereign Cloud region is picked, a note
 * under the field says that it needs an access key from that cloud. Region names are the English names
 * AWS uses in every language.
 *
 * @internal
 */
export const UiAwsRegionCombobox = forwardRef<HTMLInputElement, IUiAwsRegionComboboxProps>(
    function UiAwsRegionCombobox(
        { value, onChange, id, isError = false, size, accessibilityConfig, dataTestId },
        ref,
    ) {
        const intl = useIntl();
        const noteId = useId();
        // Option ids are element ids, so each field prefixes them with its own id.
        const optionIdPrefix = useId();
        // The text while the user types it. A typed code of a listed region shows as the region only once
        // the typing ends, so that the text does not turn into a name under the user's hands. It shows only
        // while `value` is still that text, so that a value the parent sets wins over it.
        const [typedText, setTypedText] = useState<string>();
        const region = findAwsRegion(value);
        const text = typedText === value ? typedText : (region?.name ?? value);
        const isRegionShown = text === region?.name;
        const isEuropeanSovereignCloud = region?.partition === "aws-eusc";

        const groups = {
            aws: intl.formatMessage(messages.groupAws),
            "aws-eusc": intl.formatMessage(messages.groupEuropeanSovereignCloud),
        };
        const options = AWS_REGIONS.map(({ code, name, partition }): IUiComboboxOption => ({
            id: `${optionIdPrefix}${code}`,
            label: name,
            secondaryText: code,
            group: groups[partition],
        }));

        const describedBy = [
            isEuropeanSovereignCloud ? noteId : undefined,
            accessibilityConfig?.ariaDescribedBy,
        ]
            .filter(Boolean)
            .join(" ");

        return (
            <div className={b()}>
                <UiCombobox
                    options={options}
                    value={text}
                    // Only typed text is a value here. A pick, a clear and a reset reach onChange through
                    // onSelectedOptionChange, and the name that a blur puts back is not a value.
                    onValueChange={(next, reason) => {
                        if (reason === "input") {
                            setTypedText(next);
                            onChange(next);
                        }
                    }}
                    onSelectedOptionChange={(option) => {
                        setTypedText(undefined);
                        // A listed region has its code as the secondary text, and Custom is the typed code.
                        onChange(option ? (option.secondaryText ?? option.label) : "");
                    }}
                    selectedOptionId={region ? `${optionIdPrefix}${region.code}` : null}
                    // A typed code of a region that is not listed is offered as Custom.
                    creatable={!region && isAwsRegionCode(text)}
                    autoHighlight
                >
                    <UiComboboxInput
                        ref={ref}
                        id={id}
                        placeholder={intl.formatMessage(messages.placeholder)}
                        isError={isError}
                        size={size}
                        showSelectedOption
                        // A click on a shown region opens the list as a select does; a click into an
                        // empty field or into typed text only focuses it.
                        openOnInputClick={isRegionShown}
                        clearButtonLabel={intl.formatMessage(messages.clear)}
                        showChevron
                        onBlur={() => setTypedText(undefined)}
                        dataTestId={dataTestId}
                        accessibilityConfig={{
                            ...accessibilityConfig,
                            ariaDescribedBy: describedBy || undefined,
                        }}
                    />
                    <UiComboboxPopup emptyMessage={intl.formatMessage(messages.noMatch, { text })}>
                        <UiComboboxList>
                            {(option, index) => (
                                <UiComboboxListItem key={option.id} option={option} index={index}>
                                    <UiComboboxListItemLabel>{option.label}</UiComboboxListItemLabel>
                                    <UiComboboxListItemSecondaryText>
                                        {option.creatable
                                            ? intl.formatMessage(messages.custom)
                                            : option.secondaryText}
                                    </UiComboboxListItemSecondaryText>
                                </UiComboboxListItem>
                            )}
                        </UiComboboxList>
                    </UiComboboxPopup>
                </UiCombobox>
                {isEuropeanSovereignCloud ? (
                    <div id={noteId} className={e("note")}>
                        {intl.formatMessage(messages.europeanSovereignCloudNote)}
                    </div>
                ) : null}
            </div>
        );
    },
);
