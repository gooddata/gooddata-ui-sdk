// (C) 2026 GoodData Corporation

import { useCallback, useRef } from "react";

import { invariant } from "ts-invariant";

import { idRef } from "@gooddata/sdk-model";
import { useBackend } from "@gooddata/sdk-ui";

import { type IAttachmentsDashboardLayout, getAttachmentsDashboardLayout } from "./attachments.js";

export type AttachmentsDashboardLayoutLoader = (
    workspaceId: string,
    dashboardId: string,
) => Promise<IAttachmentsDashboardLayout>;

/**
 * Loads the tabs, widget positions and chart types of a dashboard, once per dashboard for the lifetime of the list.
 */
export const useAttachmentsDashboardLayoutLoader = (): AttachmentsDashboardLayoutLoader => {
    const backend = useBackend();
    const cache = useRef(new Map<string, Promise<IAttachmentsDashboardLayout>>());

    return useCallback(
        (workspaceId, dashboardId) => {
            const key = `${workspaceId}/${dashboardId}`;
            const cached = cache.current.get(key);
            if (cached) {
                return cached;
            }
            invariant(backend, "backend is required to load the attachments of an automation");
            const request = backend
                .workspace(workspaceId)
                .dashboards()
                .getDashboardWithReferences(idRef(dashboardId, "analyticalDashboard"), undefined, undefined, [
                    "insight",
                ])
                .then(({ dashboard, references }) =>
                    getAttachmentsDashboardLayout(dashboard, references.insights, references.unavailable),
                );
            cache.current.set(key, request);
            request.catch(() => cache.current.delete(key));
            return request;
        },
        [backend],
    );
};
