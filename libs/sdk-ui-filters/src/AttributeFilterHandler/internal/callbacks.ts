// (C) 2022-2026 GoodData Corporation

import { type AnyAction } from "@reduxjs/toolkit";

import { type GoodDataSdkError, isGoodDataSdkError } from "@gooddata/sdk-ui";

import { type InvertableAttributeElementSelection } from "../types/attributeFilterHandler.js";
import {
    type OnInitCancelCallbackPayload,
    type OnInitErrorCallbackPayload,
    type OnInitStartCallbackPayload,
    type OnInitSuccessCallbackPayload,
} from "../types/attributeFilterLoader.js";
import {
    type OnLoadAttributeCancelCallbackPayload,
    type OnLoadAttributeErrorCallbackPayload,
    type OnLoadAttributeStartCallbackPayload,
    type OnLoadAttributeSuccessCallbackPayload,
} from "../types/attributeLoader.js";
import { type Callback, type CallbackRegistration, type Unsubscribe } from "../types/common.js";
import {
    type OnInitTotalCountCancelCallbackPayload,
    type OnInitTotalCountErrorCallbackPayload,
    type OnInitTotalCountStartCallbackPayload,
    type OnInitTotalCountSuccessCallbackPayload,
    type OnLoadCustomElementsCancelCallbackPayload,
    type OnLoadCustomElementsErrorCallbackPayload,
    type OnLoadCustomElementsStartCallbackPayload,
    type OnLoadCustomElementsSuccessCallbackPayload,
    type OnLoadInitialElementsPageCancelCallbackPayload,
    type OnLoadInitialElementsPageErrorCallbackPayload,
    type OnLoadInitialElementsPageStartCallbackPayload,
    type OnLoadInitialElementsPageSuccessCallbackPayload,
    type OnLoadIrrelevantElementsCancelCallbackPayload,
    type OnLoadIrrelevantElementsErrorCallbackPayload,
    type OnLoadIrrelevantElementsStartCallbackPayload,
    type OnLoadIrrelevantElementsSuccessCallbackPayload,
    type OnLoadNextElementsPageCancelCallbackPayload,
    type OnLoadNextElementsPageErrorCallbackPayload,
    type OnLoadNextElementsPageStartCallbackPayload,
    type OnLoadNextElementsPageSuccessCallbackPayload,
} from "../types/elementsLoader.js";
import {
    type OnSelectionChangedCallbackPayload,
    type OnSelectionCommittedCallbackPayload,
} from "../types/selectionHandler.js";

import {
    selectInvertableCommittedSelection,
    selectInvertableWorkingSelection,
} from "./redux/selection/selectionSelectors.js";
import { actions } from "./redux/store/slice.js";
import { type AttributeFilterHandlerEventListener } from "./redux/store/types.js";

const newCallbackRegistrations = () => {
    return {
        // Init
        initStart: newCallbackHandler<OnInitStartCallbackPayload>(),
        initSuccess: newCallbackHandler<OnInitSuccessCallbackPayload>(),
        initError: newCallbackHandler<OnInitErrorCallbackPayload>(),
        initCancel: newCallbackHandler<OnInitCancelCallbackPayload>(),

        // InitTotalCount
        initTotalCountStart: newCallbackHandler<OnInitTotalCountStartCallbackPayload>(),
        initTotalCountSuccess: newCallbackHandler<OnInitTotalCountSuccessCallbackPayload>(),
        initTotalCountError: newCallbackHandler<OnInitTotalCountErrorCallbackPayload>(),
        initTotalCountCancel: newCallbackHandler<OnInitTotalCountCancelCallbackPayload>(),

        // Attribute
        loadAttributeStart: newCallbackHandler<OnLoadAttributeStartCallbackPayload>(),
        loadAttributeSuccess: newCallbackHandler<OnLoadAttributeSuccessCallbackPayload>(),
        loadAttributeError: newCallbackHandler<OnLoadAttributeErrorCallbackPayload>(),
        loadAttributeCancel: newCallbackHandler<OnLoadAttributeCancelCallbackPayload>(),

        // Initial elements page
        loadInitialElementsPageStart: newCallbackHandler<OnLoadInitialElementsPageStartCallbackPayload>(),
        loadInitialElementsPageSuccess: newCallbackHandler<OnLoadInitialElementsPageSuccessCallbackPayload>(),
        loadInitialElementsPageError: newCallbackHandler<OnLoadInitialElementsPageErrorCallbackPayload>(),
        loadInitialElementsPageCancel: newCallbackHandler<OnLoadInitialElementsPageCancelCallbackPayload>(),

        // Next elements page
        loadNextElementsPageStart: newCallbackHandler<OnLoadNextElementsPageStartCallbackPayload>(),
        loadNextElementsPageSuccess: newCallbackHandler<OnLoadNextElementsPageSuccessCallbackPayload>(),
        loadNextElementsPageError: newCallbackHandler<OnLoadNextElementsPageErrorCallbackPayload>(),
        loadNextElementsPageCancel: newCallbackHandler<OnLoadNextElementsPageCancelCallbackPayload>(),

        // Custom elements
        loadCustomElementsStart: newCallbackHandler<OnLoadCustomElementsStartCallbackPayload>(),
        loadCustomElementsSuccess: newCallbackHandler<OnLoadCustomElementsSuccessCallbackPayload>(),
        loadCustomElementsError: newCallbackHandler<OnLoadCustomElementsErrorCallbackPayload>(),
        loadCustomElementsCancel: newCallbackHandler<OnLoadCustomElementsCancelCallbackPayload>(),

        // Irrelevant elements
        loadIrrelevantElementsStart: newCallbackHandler<OnLoadIrrelevantElementsStartCallbackPayload>(),
        loadIrrelevantElementsSuccess: newCallbackHandler<OnLoadIrrelevantElementsSuccessCallbackPayload>(),
        loadIrrelevantElementsError: newCallbackHandler<OnLoadIrrelevantElementsErrorCallbackPayload>(),
        loadIrrelevantElementsCancel: newCallbackHandler<OnLoadIrrelevantElementsCancelCallbackPayload>(),

        // Selection
        selectionChanged:
            newCallbackHandler<OnSelectionChangedCallbackPayload<InvertableAttributeElementSelection>>(),
        selectionCommitted:
            newCallbackHandler<OnSelectionCommittedCallbackPayload<InvertableAttributeElementSelection>>(),

        update: newCallbackHandler<void>(),
    };
};
const newCallbackRegistrationsWithGlobalUnsubscribe = () => {
    const registeredCallbacks: Unsubscribe[] = [];

    const registrations = newCallbackRegistrations();

    const registerCallback = <T>(
        cb: Callback<T>,
        registerFn: {
            invoke: (payload: T) => void;
            subscribe: CallbackRegistration<T>;
        },
    ): Unsubscribe => {
        const registeredCallback = registerFn.subscribe(cb);
        registeredCallbacks.push(registeredCallback);
        return registeredCallback;
    };

    const unsubscribeAll = () => {
        registeredCallbacks.forEach((unsubscribe) => {
            unsubscribe();
        });
    };

    return {
        registrations,
        registerCallback,
        unsubscribeAll,
    };
};

function logError(activity: string, error: GoodDataSdkError): void {
    if (isGoodDataSdkError(error)) {
        const cause = error.getCause();
        const formattedCause = cause ? `\nInner error: ${cause}` : "";
        console.error(`Error while ${activity}: ${error.getMessage()}${formattedCause}`);
    } else {
        console.error(`Error while ${activity}:`, error);
    }
}

/**
 * @internal
 */
export const newAttributeFilterCallbacks = () => {
    const { registerCallback, registrations, unsubscribeAll } =
        newCallbackRegistrationsWithGlobalUnsubscribe();

    const eventListener: AttributeFilterHandlerEventListener = (action: AnyAction, select) => {
        // Init
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.initStart.match(action)) {
            registrations.initStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initSuccess.match(action)) {
            registrations.initSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initError.match(action)) {
            logError("initializing", action.payload.error);
            registrations.initError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initCancel.match(action)) {
            registrations.initCancel.invoke(action.payload);
        }

        // InitTotalCount
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.initTotalCountStart.match(action)) {
            registrations.initTotalCountStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initTotalCountSuccess.match(action)) {
            registrations.initTotalCountSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initTotalCountError.match(action)) {
            logError("initializing total count", action.payload.error);
            registrations.initTotalCountError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.initTotalCountCancel.match(action)) {
            registrations.initTotalCountCancel.invoke(action.payload);
        }

        // Attribute
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.loadAttributeStart.match(action)) {
            registrations.loadAttributeStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadAttributeSuccess.match(action)) {
            registrations.loadAttributeSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadAttributeError.match(action)) {
            logError("loading attribute", action.payload.error);
            registrations.loadAttributeError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadAttributeCancel.match(action)) {
            registrations.loadAttributeCancel.invoke(action.payload);
        }

        // Initial elements page
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.loadInitialElementsPageStart.match(action)) {
            registrations.loadInitialElementsPageStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadInitialElementsPageSuccess.match(action)) {
            registrations.loadInitialElementsPageSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadInitialElementsPageError.match(action)) {
            logError("loading initial elements page", action.payload.error);
            registrations.loadInitialElementsPageError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadInitialElementsPageCancel.match(action)) {
            registrations.loadInitialElementsPageCancel.invoke(action.payload);
        }

        // Next elements page
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.loadNextElementsPageStart.match(action)) {
            registrations.loadNextElementsPageStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadNextElementsPageSuccess.match(action)) {
            registrations.loadNextElementsPageSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadNextElementsPageError.match(action)) {
            logError("loading next elements page", action.payload.error);
            registrations.loadNextElementsPageError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadNextElementsPageCancel.match(action)) {
            registrations.loadNextElementsPageCancel.invoke(action.payload);
        }

        // Custom elements
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.loadCustomElementsStart.match(action)) {
            registrations.loadCustomElementsStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadCustomElementsSuccess.match(action)) {
            registrations.loadCustomElementsSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadCustomElementsError.match(action)) {
            logError("loading custom elements", action.payload.error);
            registrations.loadCustomElementsError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadCustomElementsCancel.match(action)) {
            registrations.loadCustomElementsCancel.invoke(action.payload);
        }

        // Irrelevant elements
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.loadIrrelevantElementsStart.match(action)) {
            registrations.loadIrrelevantElementsStart.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadIrrelevantElementsSuccess.match(action)) {
            registrations.loadIrrelevantElementsSuccess.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadIrrelevantElementsError.match(action)) {
            logError("loading irrelevant elements", action.payload.error);
            registrations.loadIrrelevantElementsError.invoke(action.payload);
            // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        } else if (actions.loadIrrelevantElementsCancel.match(action)) {
            registrations.loadIrrelevantElementsCancel.invoke(action.payload);
        }

        // Selection
        if (
            [
                actions.changeSelection.match,
                actions.revertSelection.match,
                actions.invertSelection.match,
                actions.clearSelection.match,
            ].some((m) => m(action))
        ) {
            registrations.selectionChanged.invoke({
                selection: select(selectInvertableWorkingSelection),
            });
        }
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (actions.commitSelection.match(action)) {
            registrations.selectionCommitted.invoke({
                selection: select(selectInvertableCommittedSelection),
            });
        }

        if (
            [
                actions.initStart.match,
                actions.initSuccess.match,
                actions.initError.match,
                actions.initCancel.match,

                actions.loadAttributeStart.match,
                actions.loadAttributeSuccess.match,
                actions.loadAttributeError.match,
                actions.loadAttributeCancel.match,

                actions.loadInitialElementsPageStart.match,
                actions.loadInitialElementsPageSuccess.match,
                actions.loadInitialElementsPageError.match,
                actions.loadInitialElementsPageCancel.match,

                actions.loadNextElementsPageStart.match,
                actions.loadNextElementsPageSuccess.match,
                actions.loadNextElementsPageError.match,
                actions.loadNextElementsPageCancel.match,

                actions.loadIrrelevantElementsStart.match,
                actions.loadIrrelevantElementsSuccess.match,
                actions.loadIrrelevantElementsError.match,
                actions.loadIrrelevantElementsCancel.match,

                actions.changeSelection.match,
                actions.revertSelection.match,
                actions.invertSelection.match,
                actions.clearSelection.match,
                actions.commitSelection.match,

                actions.setLimit.match,
                actions.setOrder.match,
                actions.setSearch.match,
                actions.setLimitingMeasures.match,
                actions.setLimitingValidationItems.match,
                actions.setLimitingAttributeFilters.match,
                actions.setLimitingDateFilters.match,
            ].some((m) => m(action))
        ) {
            registrations.update.invoke();
        }
    };

    return {
        registrations,
        registerCallback,
        unsubscribeAll,
        eventListener,
    };
};

/**
 * @internal
 */
function newCallbackHandler<T>() {
    let subscribers: Array<Callback<T>> = [];

    const subscribe: CallbackRegistration<T> = (cb) => {
        subscribers.push(cb);
        return function unsubscribe() {
            subscribers = subscribers.filter((i) => i != cb);
        };
    };

    const invoke = (payload: T) => {
        subscribers.forEach((cb) => cb(payload));
    };

    return {
        invoke,
        subscribe,
    };
}
