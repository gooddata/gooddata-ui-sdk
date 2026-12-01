// (C) 2022-2026 GoodData Corporation

import { type IElementsQueryAttributeFilter } from "@gooddata/sdk-backend-spi";
import {
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IAttributeDisplayFormMetadataObject,
    type IAttributeElement,
    type IAttributeFilter,
    type IAttributeMetadataObject,
    type IMeasure,
    type IParameterizedDateFilter,
    type IRelativeDateFilter,
    type ObjRef,
    type SortDirection,
} from "@gooddata/sdk-model";
import { type GoodDataSdkError } from "@gooddata/sdk-ui";

import { type IMultiSelectAttributeFilterHandler } from "../../AttributeFilterHandler/types/attributeFilterHandler.js";
import {
    type AsyncOperationStatus,
    type AttributeElementKey,
} from "../../AttributeFilterHandler/types/common.js";

/**
 * @internal
 */
export interface IUseAttributeFilterHandlerStateResult {
    attributeFilter: IAttributeFilter;
    attributeFilterToDisplay?: IAttributeFilter;
    displayForm?: IAttributeDisplayFormMetadataObject;
    initialization: {
        status: AsyncOperationStatus;
        error?: GoodDataSdkError;
    };
    attribute: {
        data?: IAttributeMetadataObject;
        status: AsyncOperationStatus;
        error?: GoodDataSdkError;
    };
    elements: {
        data?: IAttributeElement[];
        totalCount?: number;
        totalCountWithCurrentSettings?: number;
        numberFormat?: string;
        initialPageLoad: {
            status: AsyncOperationStatus;
            error?: GoodDataSdkError;
        };
        nextPageLoad: {
            status: AsyncOperationStatus;
            error?: GoodDataSdkError;
        };
        options?: {
            offset: number;
            limit: number;
            order?: SortDirection;
            search?: string;
            limitingAttributeFilters?: IElementsQueryAttributeFilter[];
            limitingMeasures?: IMeasure[];
            limitingDateFilters?: (
                | IRelativeDateFilter
                | IAbsoluteDateFilter
                | IAbsoluteGranularityDateFilter
                | IParameterizedDateFilter
            )[];
            limitingValidationItems?: ObjRef[];
        };
    };
    selection: {
        committed: {
            elements?: IAttributeElement[];
            keys?: AttributeElementKey[];
            isInverted?: boolean;
            irrelevantElements?: IAttributeElement[];
        };
        working: {
            elements?: IAttributeElement[];
            keys?: AttributeElementKey[];
            isInverted?: boolean;
            isChanged?: boolean;
            isEmpty?: boolean;
            irrelevantElements?: IAttributeElement[];
        };
    };
    config?: {
        hiddenElements?: string[];
        staticElements?: IAttributeElement[];
    };
}

/**
 * @internal
 */
export const useAttributeFilterHandlerState = (
    handler: IMultiSelectAttributeFilterHandler,
): IUseAttributeFilterHandlerStateResult => {
    const workingSelection = handler.getWorkingSelection();
    const committedSelection = handler.getCommittedSelection();
    const initStatus = handler.getInitStatus();

    return {
        attributeFilter: handler.getFilter(),
        attributeFilterToDisplay: handler.getFilterToDisplay(),
        initialization: {
            status: handler.getInitStatus(),
            error: handler.getInitError(),
        },
        attribute: {
            data: handler.getAttribute(),
            status: handler.getAttributeStatus(),
            error: handler.getAttributeError(),
        },
        elements: {
            data: handler.getAllElements(),
            totalCount: handler.getTotalElementsCount(),
            totalCountWithCurrentSettings: handler.getTotalElementsCountWithCurrentSettings(),
            numberFormat: handler.getElementsNumberFormat?.(),
            initialPageLoad: {
                status: handler.getInitialElementsPageStatus(),
                error: handler.getInitialElementsPageError(),
            },
            nextPageLoad: {
                status: handler.getNextElementsPageStatus(),
                error: handler.getNextElementsPageError(),
            },
            options: {
                search: handler.getSearch(),
                offset: handler.getOffset(),
                limit: handler.getLimit(),
                limitingAttributeFilters: handler.getLimitingAttributeFilters(),
                limitingDateFilters: handler.getLimitingDateFilters(),
                limitingMeasures: handler.getLimitingMeasures(),
                limitingValidationItems: handler.getLimitingValidationItems(),
                order: handler.getOrder(),
            },
        },
        selection: {
            committed: {
                elements: initStatus === "success" ? handler.getElementsByKey(committedSelection.keys) : [],
                keys: committedSelection.keys,
                isInverted: committedSelection.isInverted,
                irrelevantElements:
                    initStatus === "success"
                        ? handler.getElementsByKey(committedSelection.irrelevantKeys ?? [])
                        : [],
            },
            working: {
                elements: initStatus === "success" ? handler.getElementsByKey(workingSelection.keys) : [],
                keys: workingSelection.keys,
                isInverted: workingSelection.isInverted,
                isChanged: handler.isWorkingSelectionChanged(),
                isEmpty: handler.isWorkingSelectionEmpty(),
                irrelevantElements:
                    initStatus === "success"
                        ? handler.getElementsByKey(workingSelection.irrelevantKeys ?? [])
                        : [],
            },
        },
    };
};
