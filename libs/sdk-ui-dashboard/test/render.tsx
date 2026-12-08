// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { configureStore } from "@reduxjs/toolkit";
import {
    type RenderOptions,
    type RenderResult,
    render as testingLibraryRender,
} from "@testing-library/react";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { Provider } from "react-redux";

import { dummyBackend } from "@gooddata/sdk-backend-base";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";
import { _cloneDeep, _merge, _omit } from "@gooddata/util";

import { type DashboardState, ReactDashboardContext } from "../src/index.js";
import { createDashboardRootReducer, createDashboardStore } from "../src/model/store/dashboardStore.js";
import { IntlWrapper } from "../src/presentation/localization/IntlWrapper.js";

type DeepPartial<T> = T extends object ? { [P in keyof T]?: DeepPartial<T[P]> } : T;

interface ISetupOptions extends RenderOptions {
    // Support for bootstrapping dashboard redux state.
    state?: DeepPartial<DashboardState>;
}

/**
 * Return type of the `render` needs to be explicit, because otherwise an error appears saying that the inferred
 * type of render cannot be named without a reference to pretty-format (pretty-format is transitive dependency
 * of Testing Library).
 * This seems to be a bug within tsgo (see https://github.com/microsoft/typescript-go/issues/2277 for more details).
 * Remove the `RenderResult & { user: UserEvent }` explicit type annotation once the issues get fixed in tsgo.
 */
export function render(jsx: ReactNode, options: ISetupOptions = {}): RenderResult & { user: UserEvent } {
    const { state = {} } = options;

    const preloadedState = _merge(
        _cloneDeep(configureStore({ reducer: createDashboardRootReducer() }).getState()),
        /**
         * Setting empty config and permissions is needed here because otherwise an invariant violation error
         * about attempting to access uninitialized state appears from the respective selectors in tests.
         */
        { config: { config: {} }, permissions: { permissions: {} } },
        state,
    );

    const { store } = createDashboardStore({
        // Bootstrap store with required values
        dashboardContext: { backend: dummyBackend(), workspace: "test-workspace" },
        initialRenderMode: "view",
        backgroundWorkers: [],
        preloadedState,
    });

    return {
        user: userEvent.setup(),
        ...testingLibraryRender(
            /**
             * Ideally, this should have almost the same provider structure as the real app and should be
             * done in a way that these two do not drift from each other (i.e. one shared providers component).
             * This is not the case now.
             */
            <Provider store={store} context={ReactDashboardContext}>
                <IntlWrapper>
                    <ToastsCenterContextProvider>{jsx}</ToastsCenterContextProvider>
                </IntlWrapper>
            </Provider>,
            _omit(options, "state"),
        ),
    };
}
