// (C) 2026 GoodData Corporation

const PORTAL_ROOT_ATTRIBUTE = "data-gd-portal-root";

/**
 * Marks a container that keeps the popovers opened inside it in its own DOM.
 * A popover renders into the closest marked ancestor of its anchor.
 *
 * @internal
 */
export const portalRootAttributes = { [PORTAL_ROOT_ATTRIBUTE]: "" } as const;

export function getClosestPortalRoot(element: Element): HTMLElement | undefined {
    return element.closest<HTMLElement>(`[${PORTAL_ROOT_ATTRIBUTE}]`) ?? undefined;
}
