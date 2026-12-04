// (C) 2021-2026 GoodData Corporation

import { useMemo } from "react";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { isDashboard, isIdentifierRef, isUriRef } from "@gooddata/sdk-model";
import {
    LoadingComponent as DefaultLoading,
    useBackendWithCorrelation,
    useClientWorkspaceIdentifiers,
    useClientWorkspaceInitialized,
    useClientWorkspaceStatus,
} from "@gooddata/sdk-ui";

import { DashboardRenderer } from "./components/DashboardRenderer.js";
import { type IDashboardProps } from "./types.js";

/**
 * @public
 */
export function Dashboard(props: IDashboardProps) {
    const resolvedProps = useResolvedDashboardProps(props);
    const workspaceStatus = useClientWorkspaceStatus();
    const clientWsIdentifiers = useClientWorkspaceIdentifiers();
    const isClientWorkspaceInitialized = useClientWorkspaceInitialized();
    const backend = useBackendWithDashboardCorrelation(resolvedProps.backend, resolvedProps.dashboard);

    if (!isClientWorkspaceInitialized) {
        return <DashboardRenderer {...resolvedProps} backend={backend} />;
    }

    const LoadingComponent = props.LoadingComponent ?? DefaultLoading;

    /**
     * Show loading indicator if the client workspace is loading and the workspace
     * is not defined.
     */
    if (workspaceStatus !== "success") {
        return <LoadingComponent />;
    }

    return (
        <DashboardRenderer workspace={clientWsIdentifiers.workspace} {...resolvedProps} backend={backend} />
    );
}

function useResolvedDashboardProps(props: IDashboardProps): IDashboardProps {
    return props.config?.aiMode && isDashboard(props.dashboard)
        ? {
              ...props,
              persistedDashboard: props.persistedDashboard ?? props.dashboard,
          }
        : props;
}

function useBackendWithDashboardCorrelation(
    backend?: IAnalyticalBackend,
    dashboard?: IDashboardProps["dashboard"],
) {
    const dashboardId = useMemo(() => {
        if (typeof dashboard === "string") {
            return dashboard;
        } else if (isDashboard(dashboard)) {
            return dashboard.identifier;
        } else if (isIdentifierRef(dashboard)) {
            return dashboard.identifier;
        } else if (isUriRef(dashboard)) {
            return dashboard.uri;
        }

        return "__new_dashboard__";
    }, [dashboard]);

    return useBackendWithCorrelation(backend, { dashboardId });
}
