// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { freeze } from "@reduxjs/toolkit";
import {
    type RenderOptions,
    type RenderResult,
    render as testingLibraryRender,
} from "@testing-library/react";
import { type UserEvent, userEvent } from "@testing-library/user-event";

import { type IDashboard, objRefToString } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";
import { _cloneDeep, _mergeWith, _omit } from "@gooddata/util";

import { type DashboardContext, type DashboardState } from "../src/index.js";
import { preloadedTesterFactory } from "../src/model/DashboardTester.js";
import { catalogActions } from "../src/model/store/catalog/index.js";
import { DashboardProviders } from "../src/presentation/dashboard/components/DashboardRenderer.js";
import { IntlWrapper } from "../src/presentation/localization/IntlWrapper.js";
import { EmptyDashboardWithReferences } from "../src/tests/Dashboard.test.helpers.js";

type DeepPartial<T> = T extends object ? { [P in keyof T]?: DeepPartial<T[P]> } : T;

interface ISetupOptions extends RenderOptions {
    // Support for bootstrapping dashboard redux state.
    state?: DeepPartial<DashboardState>;
    // Dashboard to render in place of the default empty one, loaded with `loadDashboard`.
    dashboard?: ILoadedDashboard;
}

export interface ILoadedDashboard extends DashboardContext {
    state: DashboardState;
}

/**
 * Loads a recorded dashboard. Example usage: `render(jsx, { dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard) })`.
 */
export async function loadDashboard(dashboard: IDashboard): Promise<ILoadedDashboard> {
    let loaded!: ILoadedDashboard;

    await preloadedTesterFactory(
        async (tester) => {
            // Without this the catalog would never load in tests: the app loads it only after initialization.
            await tester.waitFor(catalogActions.setCatalogItems.type);
            loaded = { ...tester.ctx, state: tester.state() };
        },
        objRefToString(dashboard.ref),
        { customizationFns: { preloadedDashboard: dashboard } },
    );

    return loaded;
}

/**
 * Loaded once, so that render function stays synchronous. Every `render()` gets its own copy of the
 * state and its own store, so sharing this between tests should be safe.
 */
const loadedDashboard = await loadDashboard(EmptyDashboardWithReferences.dashboard);

/**
 * Return type of the `render` needs to be explicit, because otherwise an error appears saying that the inferred
 * type of render cannot be named without a reference to pretty-format (pretty-format is transitive dependency
 * of Testing Library).
 * This seems to be a bug within tsgo (see https://github.com/microsoft/typescript-go/issues/2277 for more details).
 * Remove the explicit return type annotation once the issues get fixed in tsgo.
 */
export function render(jsx: ReactNode, options: ISetupOptions = {}): RenderResult & { user: UserEvent } {
    const { state = {}, dashboard = loadedDashboard } = options;

    return {
        user: userEvent.setup(),
        ...testingLibraryRender(
            <DashboardProviders
                backend={dashboard.backend}
                workspace={dashboard.workspace}
                dashboard={dashboard.dashboardRef}
                // Freezing speeds up tests, as Redux Toolkit's dev checks then do not re-walk (large) state per action.
                preloadedState={freeze(
                    _mergeWith(_cloneDeep(dashboard.state), state, (_, source) =>
                        Array.isArray(source) ? _cloneDeep(source) : undefined,
                    ),
                    true,
                )}
                disableThemeLoading
            >
                <IntlWrapper>
                    <ToastsCenterContextProvider>{jsx}</ToastsCenterContextProvider>
                </IntlWrapper>
            </DashboardProviders>,
            _omit(options, "state", "dashboard"),
        ),
    };
}
