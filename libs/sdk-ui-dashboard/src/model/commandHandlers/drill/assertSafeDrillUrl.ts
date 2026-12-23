// (C) 2026 GoodData Corporation

import { BLANK_URL, sanitizeUrl } from "@braintree/sanitize-url";

import { type ISettings } from "@gooddata/sdk-model";
import { getAllowedUrlSchemes, isAllowedUrlScheme } from "@gooddata/sdk-ui";

import { type IDrillToAttributeUrl, type IDrillToCustomUrl } from "../../commands/drill.js";
import { invalidArgumentsProvided } from "../../events/general.js";
import { type DashboardContext } from "../../types/commonTypes.js";

/**
 * The schemes that a drill URL may use: https, http, mailto and tel, and the schemes that the
 * organization adds with the additionalDrillUrlSchemes setting.
 */
export function getAllowedDrillUrlSchemes(settings: ISettings | undefined): string[] {
    return getAllowedUrlSchemes(settings?.additionalDrillUrlSchemes?.schemes);
}

/**
 * Tells whether a resolved drill URL may be opened: not empty, not flagged by sanitizeUrl and
 * with one of the schemes https, http, mailto and tel, or one that the organization adds with the
 * additionalDrillUrlSchemes setting (relative URLs count as http or https).
 *
 * @internal
 */
export function isSafeDrillUrl(url: string | null | undefined, settings?: ISettings): url is string {
    if (!url || sanitizeUrl(url) === BLANK_URL) {
        return false;
    }
    // The scheme check gets the original string, not the sanitized one.
    return isAllowedUrlScheme(url, settings?.additionalDrillUrlSchemes?.schemes);
}

export function assertSafeDrillUrl(
    ctx: DashboardContext,
    cmd: IDrillToCustomUrl | IDrillToAttributeUrl,
    url: string | null | undefined,
    settings?: ISettings,
): asserts url is string {
    if (!isSafeDrillUrl(url, settings)) {
        throw invalidArgumentsProvided(
            ctx,
            cmd,
            `Drill to URL resolved to an empty URL or to a URL scheme that is not allowed (allowed schemes: ${getAllowedDrillUrlSchemes(settings).join(", ")}).`,
        );
    }
}
