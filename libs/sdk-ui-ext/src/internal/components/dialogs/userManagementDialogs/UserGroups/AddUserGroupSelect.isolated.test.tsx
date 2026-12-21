// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-base";
import { BackendProvider } from "@gooddata/sdk-ui";

import { OrganizationIdProvider } from "../OrganizationIdContext.js";
import { type IGrantedUserGroup, type ISelectErrorOption } from "../types.js";

import { AddUserGroupSelect } from "./AddUserGroupSelect.js";

const asyncPaginateProps = vi.hoisted(() => ({ current: undefined as any }));

vi.mock("react-select-async-paginate", () => ({
    AsyncPaginate: (props: any) => {
        asyncPaginateProps.current = props;
        return null;
    },
    wrapMenuList: (component: unknown) => component,
}));

const GRANTED: IGrantedUserGroup = { id: "granted", title: "Granted group" };
const ERROR_OPTION: ISelectErrorOption = { isDisabled: true, type: "error", label: "Failed to load groups" };

function renderSelect() {
    render(
        <IntlProvider locale="en-US" messages={{}} onError={() => {}}>
            <BackendProvider backend={dummyBackendEmptyData()}>
                <OrganizationIdProvider organizationId="org">
                    <AddUserGroupSelect
                        onSelect={vi.fn()}
                        addedUserGroups={[]}
                        grantedUserGroups={[GRANTED]}
                    />
                </OrganizationIdProvider>
            </BackendProvider>
        </IntlProvider>,
    );
    return asyncPaginateProps.current;
}

describe("AddUserGroupSelect", () => {
    it("keeps the error option when there are granted groups", () => {
        const { filterOption } = renderSelect();

        expect(filterOption({ label: ERROR_OPTION.label, value: undefined, data: ERROR_OPTION })).toBe(true);
    });
});
