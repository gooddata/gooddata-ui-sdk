// (C) 2026 GoodData Corporation

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { useCancelablePromise } from "@gooddata/sdk-ui";

/**
 * Loads the title of the current workspace.
 *
 * @remarks
 * Reports `"loading"` from the first render after the backend or workspace changes, so a title from another
 * workspace or an earlier visit never reaches the context. A failed load ends in `"error"` and the
 * application renders without a title.
 *
 * @internal
 */
export function useCurrentWorkspaceTitle(
    backend: IAnalyticalBackend | undefined,
    workspaceId: string | undefined,
) {
    return useCancelablePromise<string | undefined, unknown>(
        {
            promise:
                backend && workspaceId
                    ? async () => (await backend.workspace(workspaceId).getDescriptor()).title || undefined
                    : null,
            onError: (error) => {
                console.warn("[host-runtime/platform-context] Failed to load the workspace title.", error);
            },
        },
        [backend, workspaceId],
    );
}
