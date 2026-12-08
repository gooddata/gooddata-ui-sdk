// (C) 2026 GoodData Corporation

import { type DashboardAttachmentType, type WidgetAttachmentType } from "@gooddata/sdk-model";

/**
 * Every widget format a scheduled export can offer, in the order the dialog lists them.
 */
export const ALL_WIDGET_ATTACHMENTS: WidgetAttachmentType[] = [
    "PNG",
    "PPTX",
    "PDF",
    "PDF_TABULAR",
    "XLSX",
    "CSV",
    "CSV_RAW",
];

/**
 * Every dashboard format a scheduled export can offer, in the order the dialog lists them.
 */
export const ALL_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["PDF", "PDF_SLIDES", "PPTX", "XLSX"];

/**
 * The dashboard formats that need slide exports.
 */
export const SLIDE_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["PDF_SLIDES", "PPTX"];

/**
 * The dashboard formats that need the tabular export permission.
 */
export const TABULAR_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["XLSX"];

/**
 * Partitions attachment formats for the schedule picker based on their current availability.
 * Callers decide which formats are not offered and pass them as `excluded` (slide formats when slide
 * exports are disabled, tabular PDF in Accessibility Mode) or as `notOffered` (any other reason, e.g.
 * tabular PDF of a chart, or raw CSV when raw exports are turned off).
 *
 * - `available` — formats to offer in the picker (`excluded` and `notOffered` ones omitted).
 * - `visibleSelected` — currently-selected formats to render as chips. An `excluded` format gets no
 *   chip; a `notOffered` one does, so that a schedule saved with it shows what it sends and can
 *   drop it.
 * - `buildNextSelection` — builds the next full selection from the formats picked in the picker:
 *   keeps only offered formats from `picked` and appends the selected-but-not-offered ones (e.g. a
 *   slide deck the schedule already had while the feature was enabled). The picker cannot uncheck
 *   those, so dropping them from the selection would mean an unrelated edit silently removes them —
 *   always route picker output through this. Deletes are exempt: they operate on the full selection,
 *   which already contains them. Note it normalizes rather than errors: unknown or not offered
 *   formats in `picked` are dropped, never duplicated.
 */
export function partitionAttachments<T extends string>({
    all,
    selected,
    excluded = [],
    notOffered = [],
}: {
    all: readonly T[];
    selected: readonly T[];
    excluded?: readonly T[];
    notOffered?: readonly T[];
}): {
    available: T[];
    visibleSelected: T[];
    buildNextSelection: (picked: readonly T[]) => T[];
} {
    const visible = all.filter((format) => !excluded.includes(format));
    const available = visible.filter((format) => !notOffered.includes(format));
    const visibleSelected = selected.filter((f) => visible.includes(f));
    const notOfferedSelected = selected.filter((f) => !available.includes(f));
    return {
        available,
        visibleSelected,
        buildNextSelection: (picked) => [
            ...picked.filter((f) => available.includes(f)),
            ...notOfferedSelected,
        ],
    };
}

/**
 * What decides which export formats a scheduled export offers for a widget.
 */
export interface IWidgetAttachmentRules {
    isSlidesExportEnabled: boolean;
    isAccessibilityModeEnabled: boolean;
    isRawExportEnabled: boolean;
    isTabularExportEnabled: boolean;
    isTabularPdfSupported: boolean;
    isDataExportSupported: boolean;
}

const when = (condition: boolean, formats: WidgetAttachmentType[]) => (condition ? formats : []);

/**
 * The widget formats a scheduled export does not offer. It follows the widget-type and permission
 * rules of the widget's export menu; see {@link partitionAttachments} for what `excluded` and
 * `notOffered` mean for a saved format.
 */
export function getWidgetAttachmentRestrictions(rules: IWidgetAttachmentRules): {
    excluded: WidgetAttachmentType[];
    notOffered: WidgetAttachmentType[];
} {
    return {
        // Only what the dialog has always hidden; a format it used to offer must stay listed.
        excluded: [
            ...when(!rules.isSlidesExportEnabled, ["PDF", "PPTX"]),
            ...when(rules.isAccessibilityModeEnabled, ["PDF_TABULAR"]),
        ],
        notOffered: [
            ...when(!rules.isRawExportEnabled, ["CSV_RAW"]),
            ...when(!rules.isTabularExportEnabled, ["PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"]),
            ...when(!rules.isTabularPdfSupported, ["PDF_TABULAR"]),
            ...when(!rules.isDataExportSupported, ["XLSX", "CSV", "CSV_RAW"]),
        ],
    };
}
