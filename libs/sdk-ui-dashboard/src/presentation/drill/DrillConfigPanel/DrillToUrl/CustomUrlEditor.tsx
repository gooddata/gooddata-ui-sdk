// (C) 2020-2026 GoodData Corporation

import { type ReactElement, useCallback, useMemo, useState } from "react";

import { HighlightStyle, StreamLanguage, type StringStream, syntaxHighlighting } from "@codemirror/language";
import { Tag } from "@lezer/highlight";
import { escapeRegExp } from "lodash-es";
import { FormattedMessage, type IntlShape, useIntl } from "react-intl";

import {
    type IAttributeFilter,
    type IDashboardAttributeFilterConfig,
    type IDashboardMeasureValueFilter,
    type IMeasureValueFilter,
    type ObjRef,
    dashboardAttributeFilterItemToAttributeFilter,
    filterObjRef,
    insightFilters as insightDefinitionFilters,
    isArbitraryAttributeFilter,
    isAttributeFilter,
    isMatchAttributeFilter,
    isMeasureValueFilter,
    isNegativeAttributeFilter,
    isPositiveAttributeFilter,
    objRefToString,
    serializeObjRef,
} from "@gooddata/sdk-model";
import {
    attributeIdentifierToPlaceholder,
    dashboardAttributeFilterToPlaceholder,
    displayFormPlaceholderRef,
    insightAttributeFilterToPlaceholder,
    parameterIdentifierToPlaceholder,
} from "@gooddata/sdk-model/internal";
import {
    ConfirmDialogBase,
    DefaultSyntaxHighlightingInput,
    FullScreenOverlay,
    Overlay,
    OverlayController,
    OverlayControllerProvider,
    useMediaQuery,
} from "@gooddata/sdk-ui-kit";
import { _compact, _uniqBy } from "@gooddata/util";

import { getAllowedDrillUrlSchemes } from "../../../../model/commandHandlers/drill/assertSafeDrillUrl.js";
import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import {
    selectAllCatalogDisplayFormsMap,
    selectAllCatalogMeasuresMap,
} from "../../../../model/store/catalog/catalogSelectors.js";
import {
    selectEnableMeasureValueFilterKD,
    selectIsWhiteLabeled,
    selectSettings,
} from "../../../../model/store/config/configSelectors.js";
import { selectInsightByWidgetRef } from "../../../../model/store/insights/insightsSelectors.js";
import { selectAttributeFilterConfigsOverrides } from "../../../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import {
    selectFilterContextAttributeFilterItems,
    selectFilterContextMeasureValueFilters,
} from "../../../../model/store/tabs/filterContext/filterContextSelectors.js";
import { selectWidgetParameterValues } from "../../../../model/store/tabs/parameters/parametersSelectors.js";
import { DASHBOARD_HEADER_OVERLAYS_Z_INDEX } from "../../../constants/zIndex.js";
import { useInvalidFilteringParametersIdentifiers } from "../../../widget/insight/configuration/DrillTargets/useInvalidFilteringParametersIdentifiers.js";
import { type UrlDrillTarget, isDrillToCustomUrlConfig } from "../../types.js";

import { ParametersPanel } from "./CustomUrlEditorParameters.js";
import { type IAttributeWithDisplayForm } from "./types.js";

export interface IUrlInputProps {
    currentUrlValue: string;
    onChange: (value: string) => void;
    onCursor: (from: number, to: number) => void;
    syntaxHighlightingRules?: IFormattingRule[];
    intl: IntlShape;
}

// Define custom tags for tokenization
const customTags = {
    attribute: Tag.define("attribute"),
    invalidAttribute: Tag.define("invalidAttribute"),
    identifier: Tag.define("identifier"),
    invalidIdentifier: Tag.define("invalidIdentifier"),
    filter: Tag.define("filter"),
    invalidFilter: Tag.define("invalidFilter"),
};

// Map tags to class names for styling
const customHighlightStyle = HighlightStyle.define([
    { tag: customTags.identifier, class: "cm-identifier" },
    { tag: [customTags.attribute, customTags.filter], class: "cm-attribute" },
    {
        tag: [customTags.invalidAttribute, customTags.invalidFilter, customTags.invalidIdentifier],
        class: "cm-invalid",
    },
]);

const createUrlLanguage = (rules: IFormattingRule[]) => {
    return StreamLanguage.define({
        name: "customUrl",
        token: (stream: StringStream) => {
            for (const rule of rules) {
                // oxlint-disable-next-line unicorn/prefer-regexp-test -- CodeMirror stream.match consumes input
                if (stream.match(rule.regex)) {
                    return rule.token;
                }
            }
            stream.next();
            return null;
        },
        tokenTable: customTags,
    });
};

export function UrlInput({
    onChange,
    onCursor,
    currentUrlValue,
    intl,
    syntaxHighlightingRules,
}: IUrlInputProps) {
    const placeholder = intl.formatMessage({
        id: "configurationPanel.drillIntoUrl.editor.textAreaPlaceholder",
    });

    const extensions = useMemo(() => {
        if (!syntaxHighlightingRules) return [];
        return [createUrlLanguage(syntaxHighlightingRules), syntaxHighlighting(customHighlightStyle)];
    }, [syntaxHighlightingRules]);

    return syntaxHighlightingRules ? (
        <DefaultSyntaxHighlightingInput
            onChange={onChange}
            onCursor={onCursor}
            value={currentUrlValue}
            placeholder={placeholder}
            className={"gd-input-syntax-highlighting-input"}
            extensions={extensions}
        />
    ) : null;
}

function HelpLink({ link }: { link: string }) {
    return (
        <a
            className="gd-button-link gd-drill-to-custom-url-help"
            target="_blank"
            href={link}
            rel="noopener noreferrer"
        >
            <span className="gd-icon-circle-question" />
            <span className="gd-button-link-text">
                <FormattedMessage id="configurationPanel.drillIntoUrl.editor.helpButtonLabel" />
            </span>
        </a>
    );
}

interface IUrlInputPanelProps {
    currentUrlValue: string;
    onChange: (value: string) => void;
    onCursor: (from: number, to: number) => void;
    attributeDisplayForms?: IAttributeWithDisplayForm[];
    insightFilters?: IAttributeFilter[];
    dashboardFilters?: IAttributeFilter[];
    dashboardMeasureValueFilters?: IDashboardMeasureValueFilter[];
    insightMeasureValueFilters?: IMeasureValueFilter[];
    enableInsightMeasureValueFilters: boolean;
    attributeFilterConfigs?: IDashboardAttributeFilterConfig[];
    widgetParameterIdentifiers: string[];
    documentationLink?: string;
    intl: IntlShape;
}

const buildValidDisplayFormsFormattingRule = (attributeDisplayForms: IAttributeWithDisplayForm[]) => {
    if (attributeDisplayForms.length === 0) {
        return undefined;
    }
    const validAttributePlaceholders = attributeDisplayForms
        .map(({ displayForm }) =>
            escapeRegExp(attributeIdentifierToPlaceholder(displayFormPlaceholderRef(displayForm))),
        )
        .join("|");
    return { regex: new RegExp(`^${validAttributePlaceholders}`), token: customTags.attribute.toString() };
};

const buildValidInsightFiltersFormattingRule = (attributeFilters: IAttributeFilter[]) => {
    if (attributeFilters.length === 0) {
        return undefined;
    }

    const validInsightAttributeFilterPlaceholders = attributeFilters
        .map((filter) =>
            // these filters always come from useSanitizedInsightFilters, which rewrites the display
            // form ref to the canonical placeholder ref or drops the filter -> never a uri ref here
            escapeRegExp(insightAttributeFilterToPlaceholder(filterObjRef(filter))),
        )
        .join("|");
    return {
        regex: new RegExp(`^${validInsightAttributeFilterPlaceholders}`),
        token: customTags.filter.toString(),
    };
};

const buildValidDashboardFiltersFormattingRule = (
    attributeFilters: IAttributeFilter[],
    attributeFilterConfigs: IDashboardAttributeFilterConfig[] = [],
) => {
    if (attributeFilters.length === 0) {
        return undefined;
    }

    const filterPlaceholders = attributeFilters.map((filter) =>
        escapeRegExp(dashboardAttributeFilterToPlaceholder(filterObjRef(filter))),
    );
    const configPlaceholders = attributeFilterConfigs
        .map((config) => config.displayAsLabel)
        .filter((displayAsLabel): displayAsLabel is ObjRef => !!displayAsLabel)
        .map((displayAsLabel) => escapeRegExp(dashboardAttributeFilterToPlaceholder(displayAsLabel)));

    const validDashboardAttributeFilterPlaceholders = [...filterPlaceholders, ...configPlaceholders].join(
        "|",
    );
    return {
        regex: new RegExp(`^${validDashboardAttributeFilterPlaceholders}`),
        token: customTags.filter.toString(),
    };
};

const buildValidDashboardMvfFormattingRule = (measureIdentifiers: string[]) => {
    if (measureIdentifiers.length === 0) {
        return undefined;
    }

    const validDashboardMvfPlaceholders = measureIdentifiers
        .map((id) => `{dash_mvf_condition\\(${id}\\)}`)
        .join("|");

    return {
        regex: new RegExp(`^${validDashboardMvfPlaceholders}`),
        token: customTags.filter.toString(),
    };
};

const buildValidInsightMvfFormattingRule = (measureIdentifiers: string[]) => {
    if (measureIdentifiers.length === 0) {
        return undefined;
    }

    const validInsightMvfPlaceholders = measureIdentifiers
        .map((id) => `{mvf_condition\\(${id}\\)}`)
        .join("|");

    return {
        regex: new RegExp(`^${validInsightMvfPlaceholders}`),
        token: customTags.filter.toString(),
    };
};

const buildValidParametersFormattingRule = (widgetParameterIdentifiers: string[]) => {
    if (widgetParameterIdentifiers.length === 0) {
        return undefined;
    }

    const validParameterPlaceholders = widgetParameterIdentifiers
        .map((identifier) => escapeRegExp(parameterIdentifierToPlaceholder(identifier)))
        .join("|");

    return {
        regex: new RegExp(`^(?:${validParameterPlaceholders})`),
        token: customTags.filter.toString(),
    };
};

interface IFormattingRule {
    regex: RegExp;
    token: string;
}

const IDENTIFIER_RULE: IFormattingRule = {
    regex: /^\{workspace_id\}|\{project_id\}|\{visualization_id\}|\{widget_id\}|\{dashboard_id\}|\{client_id\}|\{data_product_id\}/,
    token: customTags.identifier.toString(),
};
const INVALID_IDENTIFIER_RULE: IFormattingRule = { regex: /^\{[^}{]*\}/, token: "invalid" };
const INVALID_DISPLAY_FORMS_RULE: IFormattingRule = {
    regex: /^\{attribute_title\(.*?\)\}/,
    token: customTags.invalidAttribute.toString(),
};
const INVALID_DASHBOARD_ATTRIBUTE_FILTER_RULE: IFormattingRule = {
    regex: /^\{dash_attribute_filter_selection\(.*?\)\}/,
    token: customTags.invalidFilter.toString(),
};
const INVALID_DASHBOARD_MVF_RULE: IFormattingRule = {
    regex: /^\{dash_mvf_condition\(.*?\)\}/,
    token: customTags.invalidFilter.toString(),
};
const INVALID_INSIGHT_MVF_RULE: IFormattingRule = {
    regex: /^\{mvf_condition\(.*?\)\}/,
    token: customTags.invalidFilter.toString(),
};
const INVALID_INSIGHT_ATTRIBUTE_FILTER_RULE: IFormattingRule = {
    regex: /^\{attribute_filter_selection\(.*?\)\}/,
    token: customTags.invalidFilter.toString(),
};
const INVALID_PARAMETER_RULE: IFormattingRule = {
    regex: /^\{parameter(?:\(.*?\))?\}/,
    token: customTags.invalidFilter.toString(),
};
const DEFAULT_RULES: IFormattingRule[] = [
    INVALID_DISPLAY_FORMS_RULE,
    INVALID_DASHBOARD_ATTRIBUTE_FILTER_RULE,
    INVALID_DASHBOARD_MVF_RULE,
    INVALID_INSIGHT_MVF_RULE,
    INVALID_INSIGHT_ATTRIBUTE_FILTER_RULE,
    INVALID_PARAMETER_RULE,
    IDENTIFIER_RULE,
    INVALID_IDENTIFIER_RULE,
];

const buildFormattingRules = (
    attributeDisplayForms: IAttributeWithDisplayForm[],
    dashboardFilters: IAttributeFilter[],
    insightFilters: IAttributeFilter[],
    dashboardMeasureIdentifiers: string[],
    insightMeasureIdentifiers: string[],
    widgetParameterIdentifiers: string[],
    attributeFilterConfigs?: IDashboardAttributeFilterConfig[],
): IFormattingRule[] => {
    const validDisplayFormsRule = buildValidDisplayFormsFormattingRule(attributeDisplayForms);
    const validInsightFiltersRule = buildValidInsightFiltersFormattingRule(insightFilters);
    const validDashboardFiltersRule = buildValidDashboardFiltersFormattingRule(
        dashboardFilters,
        attributeFilterConfigs,
    );
    const validDashboardMvfRule = buildValidDashboardMvfFormattingRule(dashboardMeasureIdentifiers);
    const validInsightMvfRule = buildValidInsightMvfFormattingRule(insightMeasureIdentifiers);
    const validParametersRule = buildValidParametersFormattingRule(widgetParameterIdentifiers);
    return _compact([
        validDisplayFormsRule,
        validDashboardFiltersRule,
        validDashboardMvfRule,
        validInsightFiltersRule,
        validInsightMvfRule,
        validParametersRule,
        ...DEFAULT_RULES,
    ]);
};

function UrlInputPanel({
    currentUrlValue,
    onChange,
    onCursor,
    documentationLink,
    attributeDisplayForms,
    intl,
    insightFilters,
    dashboardFilters,
    dashboardMeasureValueFilters,
    insightMeasureValueFilters,
    enableInsightMeasureValueFilters,
    attributeFilterConfigs,
    widgetParameterIdentifiers,
}: IUrlInputPanelProps) {
    const isWhiteLabeled = useDashboardSelector(selectIsWhiteLabeled);
    const catalogMeasuresMap = useDashboardSelector(selectAllCatalogMeasuresMap);

    const dashboardMeasureIdentifiers = useMemo(() => {
        return (dashboardMeasureValueFilters ?? []).map((filter) => {
            const measureRef = filter.dashboardMeasureValueFilter.measure;
            return catalogMeasuresMap.get(measureRef)?.measure.id ?? objRefToString(measureRef);
        });
    }, [catalogMeasuresMap, dashboardMeasureValueFilters]);

    const insightMeasureIdentifiers = useMemo(
        () =>
            enableInsightMeasureValueFilters
                ? (insightMeasureValueFilters ?? []).map((filter) => {
                      const measureRef = filter.measureValueFilter.measure;
                      return objRefToString(measureRef);
                  })
                : [],
        [enableInsightMeasureValueFilters, insightMeasureValueFilters],
    );

    const syntaxHighlightingRules = useMemo(
        () =>
            attributeDisplayForms &&
            insightFilters &&
            dashboardFilters &&
            dashboardMeasureValueFilters &&
            buildFormattingRules(
                attributeDisplayForms,
                dashboardFilters,
                insightFilters,
                dashboardMeasureIdentifiers,
                insightMeasureIdentifiers,
                widgetParameterIdentifiers,
                attributeFilterConfigs,
            ),
        [
            attributeDisplayForms,
            insightFilters,
            dashboardFilters,
            dashboardMeasureValueFilters,
            dashboardMeasureIdentifiers,
            insightMeasureIdentifiers,
            widgetParameterIdentifiers,
            attributeFilterConfigs,
        ],
    );
    return (
        <div>
            <label className="gd-label">
                <FormattedMessage id="configurationPanel.drillIntoUrl.editor.textAreaLabel" />
            </label>
            <UrlInput
                onChange={onChange}
                onCursor={onCursor}
                currentUrlValue={currentUrlValue}
                syntaxHighlightingRules={syntaxHighlightingRules}
                intl={intl}
            />
            {!isWhiteLabeled && documentationLink ? <HelpLink link={documentationLink} /> : null}
        </div>
    );
}

interface ICursorPosition {
    from: number;
    to: number;
}

const initialCursorPosition: ICursorPosition = {
    from: 0,
    to: 0,
};

const insertPlaceholderAtCursor = (text: string, placeholder: string, cursor: ICursorPosition): string =>
    `${text.substring(0, cursor.from)}${placeholder}${text.substring(cursor.to)}`;

const URL_SCHEME_RULE = /^([A-Z0-9.\-+]+):/i;
const URL_START_RULES = [
    URL_SCHEME_RULE,
    /^\{attribute_title\(/,
    /^\{attribute_filter_selection\(/,
    /^\{dash_attribute_filter_selection\(/,
    /^\{dash_mvf_condition\(/,
    /^\{parameter\(/,
];
const INSIGHT_MVF_URL_START_RULE = /^\{mvf_condition\(/;

const assertValidUrl = (url: string, enableInsightMeasureValueFilters: boolean) => {
    const rules = enableInsightMeasureValueFilters
        ? [...URL_START_RULES, INSIGHT_MVF_URL_START_RULE]
        : URL_START_RULES;

    return rules.some((rule) => rule.test(url)) ? url : `https://${url}`;
};

/**
 * Gives the scheme that the URL starts with when a drill cannot open it. The drill does the full
 * check when it resolves the URL (assertSafeDrillUrl); this check shows the problem to the author.
 * A URL that starts with a placeholder has no scheme to check here.
 */
const getNotAllowedUrlScheme = (url: string, allowedSchemes: string[]): string | undefined => {
    const scheme = URL_SCHEME_RULE.exec(url)?.[1];
    return scheme && !allowedSchemes.includes(scheme.toLowerCase()) ? scheme : undefined;
};

const getWarningTextForInvalidParameters = (parameters: string[]): ReactElement => {
    const invalidParameters = parameters.map((parameter) => `"${parameter}"`).join(", ");
    return (
        <FormattedMessage
            id="configurationPanel.drillIntoUrl.editor.invalidAttributeDisplayForms"
            values={{ invalidParameters }}
        />
    );
};

export interface ICustomUrlEditorProps {
    urlDrillTarget?: UrlDrillTarget;
    attributeDisplayForms?: IAttributeWithDisplayForm[];
    loadingAttributeDisplayForms?: boolean;
    invalidAttributeDisplayFormIdentifiers: string[];
    documentationLink?: string;
    enableClientIdParameter: boolean;
    enableDataProductIdParameter: boolean;
    enableWidgetIdParameter: boolean;
    onClose: () => void;
    onSelect: (customUrl: string) => void;
    widgetRef: ObjRef;
}

function CustomUrlEditorDialog({
    urlDrillTarget,
    documentationLink,
    onSelect,
    onClose,
    attributeDisplayForms,
    loadingAttributeDisplayForms = false,
    invalidAttributeDisplayFormIdentifiers,
    enableClientIdParameter,
    enableDataProductIdParameter,
    enableWidgetIdParameter,
    widgetRef,
}: ICustomUrlEditorProps) {
    const intl = useIntl();
    const enableInsightMeasureValueFilters = useDashboardSelector(selectEnableMeasureValueFilterKD);

    const insightFilters = useSanitizedInsightFilters(widgetRef);
    const insightMeasureValueFilters = useInsightMeasureValueFilters(
        widgetRef,
        enableInsightMeasureValueFilters,
    );
    const dashboardFilters = useSanitizedDashboardFilters();
    const dashboardMeasureValueFilters = useDashboardSelector(selectFilterContextMeasureValueFilters);
    const attributeFilterConfigs = useDashboardSelector(selectAttributeFilterConfigsOverrides);
    const widgetParameters = useDashboardSelector(selectWidgetParameterValues(widgetRef));
    const widgetParameterIdentifiers = useMemo(
        () => widgetParameters.map(({ identifier }) => identifier),
        [widgetParameters],
    );
    const invalidFilteringParametersIdentifiers = useInvalidFilteringParametersIdentifiers(
        urlDrillTarget,
        insightFilters,
        dashboardFilters,
        dashboardMeasureValueFilters,
        enableInsightMeasureValueFilters ? insightMeasureValueFilters : undefined,
        enableInsightMeasureValueFilters,
        attributeFilterConfigs,
        widgetParameterIdentifiers,
    );

    const invalidParameters = useMemo(() => {
        return [...invalidAttributeDisplayFormIdentifiers, ...invalidFilteringParametersIdentifiers];
    }, [invalidAttributeDisplayFormIdentifiers, invalidFilteringParametersIdentifiers]);

    const previousValue = urlDrillTarget
        ? (isDrillToCustomUrlConfig(urlDrillTarget) && urlDrillTarget.customUrl) || ""
        : "";

    const [currentValue, setCurrentValue] = useState(previousValue);
    const apply = () => onSelect(assertValidUrl(currentValue, enableInsightMeasureValueFilters));
    const handleOnChange = (value: string) => setCurrentValue(value);

    const settings = useDashboardSelector(selectSettings);
    const allowedSchemes = getAllowedDrillUrlSchemes(settings);
    const notAllowedScheme = getNotAllowedUrlScheme(currentValue, allowedSchemes);

    const isApplyEnabled =
        currentValue && currentValue.localeCompare(previousValue) !== 0 && !notAllowedScheme;

    const [cursorPosition, setCursorPosition] = useState<ICursorPosition>(initialCursorPosition);
    const handleCursorPosition = (from: number, to: number) => setCursorPosition({ from, to });

    const handleOnAdd = (parameterPlaceholder: string) =>
        setCurrentValue(insertPlaceholderAtCursor(currentValue, parameterPlaceholder, cursorPosition));

    const invalidParametersWarning =
        invalidParameters.length > 0 ? getWarningTextForInvalidParameters(invalidParameters) : undefined;
    const editorWarningText = notAllowedScheme ? (
        <>
            <div>
                <FormattedMessage
                    id="configurationPanel.drillIntoUrl.editor.schemeNotAllowed"
                    values={{ scheme: notAllowedScheme, allowedSchemes: allowedSchemes.join(", ") }}
                />
            </div>
            {invalidParametersWarning ? <div>{invalidParametersWarning}</div> : null}
        </>
    ) : (
        invalidParametersWarning
    );

    return (
        <ConfirmDialogBase
            className="gd-drill-custom-url-editor s-gd-drill-custom-url-editor"
            isPositive
            headline={
                previousValue
                    ? intl.formatMessage({ id: "configurationPanel.drillIntoUrl.editor.editUrlTitle" })
                    : intl.formatMessage({ id: "configurationPanel.drillIntoUrl.editor.addUrlTitle" })
            }
            cancelButtonText={intl.formatMessage({
                id: "configurationPanel.drillIntoUrl.editor.cancelButtonLabel",
            })}
            submitButtonText={intl.formatMessage({
                id: "configurationPanel.drillIntoUrl.editor.applyButtonLabel",
            })}
            isSubmitDisabled={!isApplyEnabled}
            submitOnEnterKey={false}
            onCancel={onClose}
            onSubmit={apply}
            warning={editorWarningText}
        >
            <UrlInputPanel
                onChange={handleOnChange}
                onCursor={handleCursorPosition}
                documentationLink={documentationLink}
                currentUrlValue={currentValue}
                attributeDisplayForms={attributeDisplayForms}
                insightFilters={insightFilters}
                dashboardFilters={dashboardFilters}
                dashboardMeasureValueFilters={dashboardMeasureValueFilters}
                insightMeasureValueFilters={insightMeasureValueFilters}
                enableInsightMeasureValueFilters={enableInsightMeasureValueFilters}
                attributeFilterConfigs={attributeFilterConfigs}
                widgetParameterIdentifiers={widgetParameterIdentifiers}
                intl={intl}
            />
            <ParametersPanel
                insightFilters={insightFilters}
                dashboardFilters={dashboardFilters}
                dashboardMeasureValueFilters={dashboardMeasureValueFilters}
                insightMeasureValueFilters={insightMeasureValueFilters}
                attributeFilterConfigs={attributeFilterConfigs}
                widgetParameters={widgetParameters}
                attributeDisplayForms={attributeDisplayForms}
                loadingAttributeDisplayForms={loadingAttributeDisplayForms}
                enableClientIdParameter={enableClientIdParameter}
                enableDataProductIdParameter={enableDataProductIdParameter}
                enableWidgetIdParameter={enableWidgetIdParameter}
                onAdd={handleOnAdd}
                intl={intl}
                widgetRef={widgetRef}
            />
        </ConfirmDialogBase>
    );
}

const overlayController = OverlayController.getInstance(DASHBOARD_HEADER_OVERLAYS_Z_INDEX);

export function CustomUrlEditor(props: ICustomUrlEditorProps) {
    const isMobileDevice = useMediaQuery("mobileDevice");
    const SelectedOverlay = isMobileDevice ? FullScreenOverlay : Overlay;

    return (
        <OverlayControllerProvider overlayController={overlayController}>
            <SelectedOverlay
                onClose={props.onClose}
                isModal
                closeOnOutsideClick={false}
                closeOnEscape
                positionType="fixed"
                className="gd-modal-overlay"
            >
                <CustomUrlEditorDialog {...props} />
            </SelectedOverlay>
        </OverlayControllerProvider>
    );
}

function useInsightMeasureValueFilters(widgetRef: ObjRef, enabled: boolean) {
    const insight = useDashboardSelector(selectInsightByWidgetRef(widgetRef));

    return useMemo(() => {
        if (!enabled || !insight) {
            return [];
        }

        return insightDefinitionFilters(insight).filter(isMeasureValueFilter);
    }, [enabled, insight]);
}

function useSanitizedInsightFilters(widgetRef: ObjRef) {
    const insight = useDashboardSelector(selectInsightByWidgetRef(widgetRef));
    const sanitizeAttributeFilter = useSanitizeAttributeFilter();

    return useMemo(() => {
        if (!insight) {
            return undefined;
        }
        // Date filters are currently not supported, so filter them out
        return _uniqBy(
            insightDefinitionFilters(insight)
                .filter(isAttributeFilter)
                .map(sanitizeAttributeFilter)
                .filter(isAttributeFilter), // filter out undefined values (eg. filters with removed display forms)
            (f) => serializeObjRef(filterObjRef(f)),
        );
    }, [insight, sanitizeAttributeFilter]);
}

function useSanitizedDashboardFilters() {
    // Date filters are currently not supported, so select only attribute filters
    const dashboardFilters = useDashboardSelector(selectFilterContextAttributeFilterItems);
    const sanitizeAttributeFilter = useSanitizeAttributeFilter();

    return useMemo(() => {
        return dashboardFilters
            ?.map(dashboardAttributeFilterItemToAttributeFilter)
            .map(sanitizeAttributeFilter)
            .filter(isAttributeFilter); // filter out undefined values (eg. filters with removed display forms)
    }, [dashboardFilters, sanitizeAttributeFilter]);
}

function useSanitizeAttributeFilter() {
    const catalogDisplayFormsMap = useDashboardSelector(selectAllCatalogDisplayFormsMap);

    return useCallback(
        (filter: IAttributeFilter): IAttributeFilter | undefined => {
            const displayForm = catalogDisplayFormsMap.get(filterObjRef(filter));
            if (displayForm) {
                if (isNegativeAttributeFilter(filter)) {
                    return {
                        ...filter,
                        negativeAttributeFilter: {
                            ...filter.negativeAttributeFilter,
                            displayForm: displayFormPlaceholderRef(displayForm),
                        },
                    };
                } else if (isPositiveAttributeFilter(filter)) {
                    return {
                        ...filter,
                        positiveAttributeFilter: {
                            ...filter.positiveAttributeFilter,
                            displayForm: displayFormPlaceholderRef(displayForm),
                        },
                    };
                } else if (isArbitraryAttributeFilter(filter)) {
                    return {
                        ...filter,
                        arbitraryAttributeFilter: {
                            ...filter.arbitraryAttributeFilter,
                            label: displayFormPlaceholderRef(displayForm),
                        },
                    };
                } else if (isMatchAttributeFilter(filter)) {
                    return {
                        ...filter,
                        matchAttributeFilter: {
                            ...filter.matchAttributeFilter,
                            label: displayFormPlaceholderRef(displayForm),
                        },
                    };
                }
            }

            // display form no longer exists -> filter is invalid
            return undefined;
        },
        [catalogDisplayFormsMap],
    );
}
