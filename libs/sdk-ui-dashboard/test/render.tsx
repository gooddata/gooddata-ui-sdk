// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { freeze } from "@reduxjs/toolkit";
import {
    type RenderOptions,
    type RenderResult,
    render as testingLibraryRender,
} from "@testing-library/react";
import { type UserEvent, userEvent } from "@testing-library/user-event";

import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";
import { _cloneDeep, _mergeWith, _omit } from "@gooddata/util";

import { type DashboardContext, type DashboardState } from "../src/index.js";
import { preloadedTesterFactory } from "../src/model/DashboardTester.js";
import { catalogActions } from "../src/model/store/catalog/index.js";
import { DashboardProviders } from "../src/presentation/dashboard/components/DashboardRenderer.js";
import { IntlWrapper } from "../src/presentation/localization/IntlWrapper.js";
import { EmptyDashboardIdentifier, EmptyDashboardWithLayout } from "../src/tests/Dashboard.test.helpers.js";

type DeepPartial<T> = T extends object ? { [P in keyof T]?: DeepPartial<T[P]> } : T;

interface ISetupOptions extends RenderOptions {
    // Support for bootstrapping dashboard redux state.
    state?: DeepPartial<DashboardState>;
}

interface ILoadedDashboard extends DashboardContext {
    state: DashboardState;
}

async function loadDashboard(): Promise<ILoadedDashboard> {
    let dashboard!: ILoadedDashboard;
    await preloadedTesterFactory(
        async (tester) => {
            // Without this the catalog would never load in tests: the app loads it only after initialization.
            await tester.waitFor(catalogActions.setCatalogItems.type);
            dashboard = { ...tester.ctx, state: tester.state() };
        },
        EmptyDashboardIdentifier,
        { customizationFns: EmptyDashboardWithLayout },
    );

    return dashboard;
}

/**
 * Loaded once, so that render function stays synchronous. Every `render()` gets its own copy of the
 * state and its own store, so sharing this between tests should be safe.
 */
const loadedDashboard = await loadDashboard();

/**
 * Return type of the `render` needs to be explicit, because otherwise an error appears saying that the inferred
 * type of render cannot be named without a reference to pretty-format (pretty-format is transitive dependency
 * of Testing Library).
 * This seems to be a bug within tsgo (see https://github.com/microsoft/typescript-go/issues/2277 for more details).
 * Remove the explicit return type annotation once the issues get fixed in tsgo.
 */
export function render(jsx: ReactNode, options: ISetupOptions = {}): RenderResult & { user: UserEvent } {
    const { state = {} } = options;

    return {
        user: userEvent.setup(),
        ...testingLibraryRender(
            <DashboardProviders
                backend={loadedDashboard.backend}
                workspace={loadedDashboard.workspace}
                dashboard={loadedDashboard.dashboardRef}
                // Freezing speeds up tests, as Redux Toolkit's dev checks then do not re-walk (large) state per action.
                preloadedState={freeze(
                    _mergeWith(_cloneDeep(loadedDashboard.state), state, (_, source) =>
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
            _omit(options, "state"),
        ),
    };
}
