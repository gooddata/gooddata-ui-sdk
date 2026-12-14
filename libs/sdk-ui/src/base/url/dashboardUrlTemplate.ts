// (C) 2026 GoodData Corporation

/**
 * Fills the placeholders of a custom dashboard URL, the same template the notification channel uses
 * for the link in emails.
 *
 * @remarks
 * The template may use the four placeholders the backend accepts. \{workspaceId\}, \{dashboardId\} and
 * \{automationId\} are filled URI-encoded. \{asOfDate\} is replaced with an empty string: it means the
 * time of one particular run, and a link to the automation itself has no such time. An id the caller
 * does not know is left empty too, so no placeholder ever survives into the link.
 *
 * Returns undefined when the result is not an absolute http(s) URL, so an admin-set value can never
 * become a `javascript:` or relative link.
 *
 * @internal
 */
export function resolveDashboardUrlTemplate(
    template: string,
    workspaceId: string,
    dashboardId: string,
    automationId?: string,
): string | undefined {
    const resolved = template
        .replaceAll("{workspaceId}", encodeURIComponent(workspaceId))
        .replaceAll("{dashboardId}", encodeURIComponent(dashboardId))
        .replaceAll("{automationId}", encodeURIComponent(automationId ?? ""))
        .replaceAll("{asOfDate}", "")
        .trim();

    let url: URL;
    try {
        url = new URL(resolved);
    } catch {
        return undefined;
    }

    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
}
