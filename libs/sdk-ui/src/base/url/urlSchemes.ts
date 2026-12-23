// (C) 2026 GoodData Corporation

const ALLOWED_URL_SCHEMES = ["https", "http", "mailto", "tel"];

// Never allowed, also when the additional schemes list them. The backend refuses the same
// schemes in the ADDITIONAL_DRILL_URL_SCHEMES setting (FORBIDDEN_SCHEMES); they are dropped
// again here so that the check does not depend on how a setting value was stored.
const FORBIDDEN_URL_SCHEMES = new Set(["javascript", "vbscript", "data"]);

/**
 * Gives the schemes that a URL from user data may use: https, http, mailto and tel, and the
 * additional schemes, in lower case. The schemes javascript, vbscript and data are never in the
 * list. A value that is not an array of strings adds nothing.
 *
 * @param additionalSchemes - schemes that the organization allows, for example the schemes of
 *  the additionalDrillUrlSchemes setting
 * @internal
 */
export function getAllowedUrlSchemes(additionalSchemes?: string[]): string[] {
    const extra = Array.isArray(additionalSchemes)
        ? additionalSchemes
              .filter((scheme): scheme is string => typeof scheme === "string")
              .map((scheme) => scheme.toLowerCase())
              .filter((scheme) => !FORBIDDEN_URL_SCHEMES.has(scheme))
        : [];
    return [...new Set([...ALLOWED_URL_SCHEMES, ...extra])];
}

/**
 * Tells whether a URL from user data, such as a drill URL or a hyperlink label value, has a
 * scheme that the application may open. See {@link getAllowedUrlSchemes} for the schemes.
 * A relative URL has the scheme of the page, so it is allowed on an http or https page.
 *
 * @internal
 */
export function isAllowedUrlScheme(url: string, additionalSchemes?: string[]): boolean {
    try {
        // The URL parser strips the whitespace and control characters that a browser ignores,
        // gives the scheme in lower case and keeps the rest (such as spaces in a relative path).
        const scheme = new URL(url, globalThis.location?.href).protocol.slice(0, -1);
        return getAllowedUrlSchemes(additionalSchemes).includes(scheme);
    } catch {
        return false;
    }
}
