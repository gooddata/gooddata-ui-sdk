// (C) 2007-2026 GoodData Corporation

import { type MessageDescriptor } from "react-intl";

import { messages } from "../../locales.js";
import { getTranslation } from "../localization/IntlStore.js";
import { type ILocale } from "../localization/Locale.js";

import { type IArithmeticMeasureTitleProps, type IMeasureTitleProps } from "./MeasureTitle.js";

/**
 * Factory that builds formatted localized titles of arithmetic measures.
 * The title is used during AFM execution and for bucket item titles.
 *
 * @internal
 */
export class ArithmeticMeasureTitleFactory {
    private readonly locale: ILocale;
    private readonly messages: Record<string, string>;

    /**
     * Create a new instance of the class.
     * @param locale - The locale used for translation.
     * @param messages - The localized messages for the locale.
     */
    constructor(locale: ILocale, messages: Record<string, string>) {
        this.locale = locale;
        this.messages = messages;
    }

    /**
     * Returns formatted localized title string for arithmetic measure.
     *
     * @param arithmeticMeasureProps - The properties of arithmetic measure for which
     *      the title must be obtained.
     * @param measureTitleProps - The array of objects in which the title of master measures used
     *      in arithmetic measure is looked up.
     * @returns localized title of the arithmetic measure or null when arithmetic measure references invalid
     *      master measures or invalid number of master measures.
     */
    public getTitle(
        arithmeticMeasureProps: IArithmeticMeasureTitleProps,
        measureTitleProps: IMeasureTitleProps[],
    ): string | null {
        const { operator, masterMeasureLocalIdentifiers } = arithmeticMeasureProps;
        const localizationKey = this.getTitleLocalizationKey(operator);
        const masterMeasureTitles = this.getMasterMeasureTitles(
            masterMeasureLocalIdentifiers,
            measureTitleProps,
        );

        return masterMeasureTitles === null ? null : this.translateKey(localizationKey, masterMeasureTitles);
    }

    private getTitleLocalizationKey(arithmeticMeasureOperator: string): MessageDescriptor {
        const msg = messages[arithmeticMeasureOperator];

        if (!msg) {
            throw new Error(
                `The arithmetic measure operator '${arithmeticMeasureOperator}' is not supported!`,
            );
        }
        return msg;
    }

    private getMasterMeasureTitles(
        masterMeasureLocalIdentifiers: string[],
        measureTitles: IMeasureTitleProps[],
    ) {
        if (masterMeasureLocalIdentifiers.length < 2) {
            return null;
        }

        const firstMeasureTitle = this.findMeasureTitle(masterMeasureLocalIdentifiers[0], measureTitles);
        const secondMeasureTitle = this.findMeasureTitle(masterMeasureLocalIdentifiers[1], measureTitles);

        if (firstMeasureTitle === undefined || secondMeasureTitle === undefined) {
            return null;
        }

        return {
            firstMeasureTitle,
            secondMeasureTitle,
        };
    }

    private findMeasureTitle(
        localIdentifier: string,
        measureTitles: IMeasureTitleProps[],
    ): string | undefined {
        const measureCurrentNames = measureTitles
            .filter((measureTitle) => measureTitle.localIdentifier === localIdentifier)
            .map((measureTitle) => measureTitle.alias || measureTitle.title);

        return measureCurrentNames.length > 0 ? measureCurrentNames[0] : undefined;
    }

    private translateKey(localizationKey: MessageDescriptor, values: any): string {
        return getTranslation(localizationKey, this.locale, this.messages, values);
    }
}
