// (C) 2026 GoodData Corporation

import { type ComponentType, useMemo, useSyncExternalStore } from "react";

import type { GenAIAssistantProps } from "@gooddata/sdk-ui-gen-ai";

import { createDashboardLink } from "./dashboardLink.js";

export type DashboardLinkedAssistantProps = Omit<GenAIAssistantProps, "dashboardSelector"> & {
    /**
     * DOM id of the dashboard element to take the ambient context from.
     */
    dashboardSource?: string;
};

/**
 * Wraps the assistant so that it gets `dashboardSelector` from the dashboard element named by `dashboardSource`.
 *
 * @remarks
 * The selector does not go through the custom element's render: that would re-create the other props
 * and, among others, call the host's `onDispatcher` again on every dashboard change.
 */
export function createDashboardLinkedAssistant(Assistant: ComponentType<GenAIAssistantProps>) {
    return function DashboardLinkedAssistant({ dashboardSource, ...props }: DashboardLinkedAssistantProps) {
        const link = useMemo(() => createDashboardLink(dashboardSource), [dashboardSource]);
        const dashboardSelector = useSyncExternalStore(link.subscribe, link.getSnapshot);

        return <Assistant {...props} dashboardSelector={dashboardSelector} />;
    };
}
