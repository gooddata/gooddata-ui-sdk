// (C) 2020-2026 GoodData Corporation

import { RichText } from "@gooddata/sdk-ui-kit";

import { useRichTextWidgetInputs } from "../../../_staging/sharedHooks/useRichTextInputs.js";
import { useDashboardComponentsContext } from "../../dashboardContexts/DashboardComponentsContext.js";

import { type IDashboardRichTextProps } from "./types.js";

/**
 * @internal
 */
export function ViewModeDashboardRichText({
    widget,
    richTextExportData,
    onLoadingChanged,
    onError,
}: IDashboardRichTextProps) {
    const { LoadingComponent } = useDashboardComponentsContext();
    const value = widget?.content ?? "";
    const richTextInputs = useRichTextWidgetInputs(widget, value);

    return (
        <RichText
            referencesEnabled
            className="gd-rich-text-widget"
            value={value}
            {...richTextInputs}
            renderMode="view"
            rawContent={{
                show: !!richTextExportData,
                dataAttributes: richTextExportData?.markdown,
            }}
            onLoadingChanged={onLoadingChanged}
            onError={onError}
            LoadingComponent={LoadingComponent}
        />
    );
}
