// (C) 2023-2026 GoodData Corporation

import { type IntlShape } from "react-intl";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import { messages } from "../../locales.js";
import { type IGrantedUserGroup, type ISelectErrorOption, type IUserGroupSelectOption } from "../../types.js";
import { extractUserGroupName } from "../../utils.js";

const createErrorOption = (intl: IntlShape): ISelectErrorOption[] => {
    return [
        {
            isDisabled: true,
            type: "error",
            label: intl.formatMessage(messages.searchUserGroupError),
        },
    ];
};

export const loadUserGroupOptionsPromise =
    (backend: IAnalyticalBackend, organizationId: string, intl: IntlShape) =>
    async (
        search: string,
        _options: unknown,
        { page }: { page: number } = { page: 0 },
    ): Promise<{
        options: IUserGroupSelectOption[] | ISelectErrorOption[];
        hasMore: boolean;
        additional: {
            page: number;
        };
    }> => {
        try {
            const result = await backend
                .organization(organizationId)
                .users()
                .getUserGroupsQuery()
                .withFilter({ name: search })
                .withPage(page)
                .query();

            return {
                options: result.items.map((item) => {
                    const userGroup: IGrantedUserGroup = {
                        id: item.id,
                        title: extractUserGroupName(item) ?? "",
                    };
                    return {
                        label: userGroup.title,
                        value: userGroup,
                    };
                }),
                hasMore: result.offset + result.items.length < result.totalCount,
                additional: {
                    page: page + 1,
                },
            };
        } catch {
            return {
                options: createErrorOption(intl),
                hasMore: false,
                additional: {
                    page: 0,
                },
            };
        }
    };
