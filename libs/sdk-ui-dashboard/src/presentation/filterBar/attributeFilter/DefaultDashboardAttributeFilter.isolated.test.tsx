// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IDashboardAttributeFilter } from "@gooddata/sdk-model";
import { type IAttributeFilterButtonProps } from "@gooddata/sdk-ui-filters";

import { selectBackendCapabilities } from "../../../model/store/backendCapabilities/backendCapabilitiesSelectors.js";
import { selectAvailableAttributeFilterSelectionTypes } from "../../../model/store/config/configSelectors.js";
import {
    selectAttributeFilterConfigsModeMap,
    selectAttributeFilterConfigsSelectionTypeMap,
} from "../../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import { selectPreloadedAttributesWithReferences } from "../../../model/store/tabs/filterContext/filterContextSelectors.js";
import { IntlWrapper } from "../../localization/IntlWrapper.js";

import { DefaultDashboardAttributeFilter } from "./DefaultDashboardAttributeFilter.js";

const IS_DEPENDENT = vi.hoisted(() => () => true);

vi.mock("../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => {
        if (selector === IS_DEPENDENT || selector === selectPreloadedAttributesWithReferences) {
            return true;
        }
        if (selector === selectBackendCapabilities) {
            return { supportsKeepingDependentFiltersSelection: true };
        }
        if (
            selector === selectAttributeFilterConfigsModeMap ||
            selector === selectAttributeFilterConfigsSelectionTypeMap
        ) {
            return new Map();
        }
        return selector === selectAvailableAttributeFilterSelectionTypes ? [] : undefined;
    },
}));
vi.mock("../../../model/store/tabs/filterContext/filterContextSelectors.js", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    selectIsAttributeFilterDependentByLocalIdentifier: () => IS_DEPENDENT,
    selectIsAttributeFilterDependentByLocalIdentifierForTab: () => IS_DEPENDENT,
}));
vi.mock("../../../model/react/useDashboardUserInteraction.js", () => ({
    useDashboardUserInteraction: () => ({ attributeFilterInteraction: () => {} }),
}));
vi.mock("../../../_staging/sharedHooks/useAttributes.js", () => ({
    useAttributes: () => ({ attributes: [] }),
}));
vi.mock("./useParentFilters.js", () => ({
    useParentFilters: () => ({ parentFilters: [], parentFilterOverAttribute: undefined }),
}));
vi.mock("./useDependentDateFilters.js", () => ({
    useDependentDateFilters: () => ({ dependentDateFilters: [] }),
}));
vi.mock("./AttributeFilterParentFilteringContext.js", () => ({
    AttributeFilterParentFilteringProvider: ({ children }: { children: ReactNode }) => children,
    useAttributeFilterParentFiltering: () => ({ displayFormChangeStatus: "success" }),
}));
vi.mock("./dashboardDropdownBody/configuration/hooks/useAttributeDataSet.js", () => ({
    useAttributeDataSet: () => ({ attributeDataSet: undefined }),
}));

const filter: IDashboardAttributeFilter = {
    attributeFilter: {
        localIdentifier: "region",
        title: "Region",
        displayForm: { identifier: "label.region", type: "displayForm" },
        negativeSelection: true,
        attributeElements: { uris: [] },
    },
};

function ButtonOnlyAttributeFilter({ title, DropdownButtonComponent }: IAttributeFilterButtonProps) {
    if (!DropdownButtonComponent) {
        return null;
    }
    return (
        <DropdownButtonComponent
            title={title}
            subtitle="All"
            isOpen={false}
            isLoaded
            isFiltering={false}
            onClick={() => {}}
        />
    );
}

describe("DefaultDashboardAttributeFilter", () => {
    it("gives a linked filter button the linked-filter note as its description, not in its name", () => {
        render(
            <IntlWrapper locale="en-US">
                <DefaultDashboardAttributeFilter
                    filter={filter}
                    onFilterChanged={() => {}}
                    AttributeFilterComponent={ButtonOnlyAttributeFilter}
                />
            </IntlWrapper>,
        );

        const button = screen.getByRole("button", { name: /Region/ });
        expect(button).toHaveAccessibleDescription(/^Linked filter/);
        expect(button).not.toHaveAccessibleName(/Linked filter/);
    });
});
