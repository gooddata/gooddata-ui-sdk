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
    (
        backend: IAnalyticalBackend,
        organizationId: string,
        intl: IntlShape,
        isUsedUserGroup: (userGroupId: string) => boolean = () => false,
    ) =>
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
            const query = (pageIndex: number) =>
                backend
                    .organization(organizationId)
                    .users()
                    .getUserGroupsQuery()
                    .withFilter({ name: search })
                    .withPage(pageIndex)
                    .query();

            let currentPage = page;
            let result = await query(currentPage);
            const items = [...result.items];
            let hasMore = result.offset + result.items.length < result.totalCount;
            while (hasMore && result.items.length > 0 && items.every((item) => isUsedUserGroup(item.id))) {
                currentPage += 1;
                result = await query(currentPage);
                items.push(...result.items);
                hasMore = result.offset + result.items.length < result.totalCount;
            }

            return {
                options: items.map((item) => {
                    const userGroup: IGrantedUserGroup = {
                        id: item.id,
                        title: extractUserGroupName(item) ?? "",
                    };
                    return {
                        label: userGroup.title,
                        value: userGroup,
                    };
                }),
                hasMore,
                additional: {
                    page: currentPage + 1,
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
