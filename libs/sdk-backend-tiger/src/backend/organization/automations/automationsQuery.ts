// (C) 2024-2026 GoodData Corporation

import type { JsonApiAutomationOutIncludes } from "@gooddata/api-client-tiger";
import {
    type AutomationOrganizationViewControllerApiGetAllAutomationsWorkspaceAutomationsRequest,
    AutomationOrganizationViewControllerApi_GetAllAutomationsWorkspaceAutomations,
} from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import { ServerPaging } from "@gooddata/sdk-backend-base";
import {
    type AutomationFilterType,
    type AutomationType,
    type IGetAutomationsQueryOptions,
    type IOrganizationAutomationsQuery,
    type IOrganizationAutomationsQueryResult,
} from "@gooddata/sdk-backend-spi";
import { type IAutomationMetadataObject } from "@gooddata/sdk-model";

import {
    DEFAULT_PAGE,
    DEFAULT_PAGE_SIZE,
    ERROR_HEADERS_TOO_LARGE,
    MAX_QUERY_LENGTH,
    STATUS_NEVER_RUN,
    STATUS_NEVER_RUN_RSQL_QUERY,
} from "../../../backend/common/automations.js";
import { convertAutomation } from "../../../convertors/fromBackend/AutomationConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";
import { convertSkippingNotSupported } from "../../../utils/convertSkippingNotSupported.js";

/**
 * Organization automations query implementation for centralized automation management.
 *
 * @alpha
 */
export class OrganizationAutomationsQuery implements IOrganizationAutomationsQuery {
    private size = DEFAULT_PAGE_SIZE;
    private page = DEFAULT_PAGE;
    private author: string | null | undefined = null;
    private authorFilterType: AutomationFilterType = "exact";
    private recipient: string | null | undefined = null;
    private recipientFilterType: AutomationFilterType = "exact";
    private externalRecipient: string | null | undefined = null;
    private user: string | null | undefined = null;
    private dashboard: string | null | undefined = null;
    private dashboardFilterType: AutomationFilterType = "exact";
    private status: string | null | undefined = null;
    private statusFilterType: AutomationFilterType = "exact";
    private workspace: string | null | undefined = null;
    private workspaceFilterType: AutomationFilterType = "exact";
    private notificationChannel: string | null | undefined = null;
    private filter: { title?: string } = {};
    private sort = {};
    private type: AutomationType | undefined = undefined;
    private totalCount: number | undefined = undefined;

    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly options?: IGetAutomationsQueryOptions,
    ) {}

    private setTotalCount = (value?: number) => {
        this.totalCount = value;
    };

    public withSize(size: number | undefined): IOrganizationAutomationsQuery {
        this.size = size ?? DEFAULT_PAGE_SIZE;
        return this;
    }

    public withPage(page: number | undefined): IOrganizationAutomationsQuery {
        this.page = page ?? DEFAULT_PAGE;
        return this;
    }

    public withFilter(filter: { title?: string }): IOrganizationAutomationsQuery {
        this.filter = { ...filter };
        // Reset total count whenever filter changes
        this.setTotalCount(undefined);
        return this;
    }

    public withSorting(sort: string[]): IOrganizationAutomationsQuery {
        this.sort = { sort };
        return this;
    }

    public withType(type: AutomationType | undefined): IOrganizationAutomationsQuery {
        this.type = type;
        return this;
    }

    public withAuthor(
        author: string,
        filterType: AutomationFilterType = "exact",
    ): IOrganizationAutomationsQuery {
        this.author = author;
        this.authorFilterType = filterType;
        return this;
    }

    public withRecipient(
        recipient: string,
        filterType: AutomationFilterType = "exact",
    ): IOrganizationAutomationsQuery {
        this.recipient = recipient;
        this.recipientFilterType = filterType;
        return this;
    }

    public withExternalRecipient(externalRecipient: string): IOrganizationAutomationsQuery {
        this.externalRecipient = externalRecipient;
        return this;
    }

    public withUser(user: string): IOrganizationAutomationsQuery {
        this.user = user;
        return this;
    }

    public withDashboard(
        dashboard: string,
        filterType: AutomationFilterType = "exact",
    ): IOrganizationAutomationsQuery {
        this.dashboard = dashboard;
        this.dashboardFilterType = filterType;
        return this;
    }

    public withStatus(
        status: string,
        filterType: AutomationFilterType = "exact",
    ): IOrganizationAutomationsQuery {
        this.status = status;
        this.statusFilterType = filterType;
        return this;
    }

    public withWorkspace(
        workspace: string,
        filterType: AutomationFilterType = "exact",
    ): IOrganizationAutomationsQuery {
        this.workspace = workspace;
        this.workspaceFilterType = filterType;
        return this;
    }

    public withNotificationChannel(notificationChannel: string): IOrganizationAutomationsQuery {
        this.notificationChannel = notificationChannel;
        this.setTotalCount(undefined);
        return this;
    }

    public query(): Promise<IOrganizationAutomationsQueryResult> {
        return ServerPaging.for(
            async ({ limit, offset }) => {
                /**
                 * For backend performance reasons, we do not want to ask for paging info each time.
                 */
                const metaIncludeObj =
                    this.totalCount === undefined ? { metaInclude: ["page" as const] } : {};

                const filterObj = this.constructFilter();

                const includeAutomationResult = this.options?.includeAutomationResult
                    ? ["automationResults" as const]
                    : [];

                const requestParams: AutomationOrganizationViewControllerApiGetAllAutomationsWorkspaceAutomationsRequest =
                    {
                        ...metaIncludeObj,
                        ...filterObj,
                        ...this.sort,
                        include: [
                            "createdBy",
                            "modifiedBy",
                            "notificationChannel",
                            "recipients",
                            "exportDefinitions",
                            "analyticalDashboard",
                            "workspace",
                            ...includeAutomationResult,
                        ],
                        size: limit,
                        page: offset / limit,
                    };

                const items = await this.authCall((client) => {
                    return AutomationOrganizationViewControllerApi_GetAllAutomationsWorkspaceAutomations(
                        client.axios,
                        client.basePath,
                        requestParams,
                    );
                })
                    .then((res) => {
                        const totalCount = res.data.meta?.page?.totalElements;
                        if (!(totalCount === null || totalCount === undefined)) {
                            this.setTotalCount(totalCount);
                        }
                        // Convert workspace automation list to standard automation objects
                        return convertSkippingNotSupported(
                            res.data.data,
                            (automationObject) =>
                                convertAutomation(
                                    automationObject,
                                    (res.data?.included ?? []) as JsonApiAutomationOutIncludes[],
                                ),
                            "Automation",
                        );
                    })
                    .catch((error) => {
                        if (error.httpStatus === 400) {
                            // Backend correctly returns 431 but only for queries longer than 50k chars.
                            // The actual limit seems to be much lower, but backend returns generic 400.
                            // We need to handle this case specifically.
                            const queryString = new URLSearchParams(requestParams as any).toString();

                            // Check if URL is too long
                            if (queryString.length > MAX_QUERY_LENGTH) {
                                throw new Error(ERROR_HEADERS_TOO_LARGE);
                            }
                        }

                        // Re-throw original error for all other cases
                        throw error;
                    });

                return { items, totalCount: this.totalCount! };
            },
            this.size,
            this.page * this.size,
        );
    }

    public async queryAll(): Promise<IAutomationMetadataObject[]> {
        const firstQuery = await this.query();
        return firstQuery.all();
    }

    private constructFilter = () => {
        const allFilters = [];

        if (this.filter.title) {
            allFilters.push(`title=containsic='${this.filter.title}'`); // contains + ignore case
        }

        if (this.type) {
            allFilters.push(`${this.type}=isnull=false`);
            if (this.type === "schedule") {
                // Alerts belonging to dashboard with evaluation frequency setting
                // have schedule field so we need to exclude them
                allFilters.push(`alert=isnull=true`);
            }
        }

        if (this.author) {
            if (this.authorFilterType === "include") {
                allFilters.push(`createdBy.id=in=(${this.author})`);
            } else if (this.authorFilterType === "exclude") {
                allFilters.push(`createdBy.id=out=(${this.author})`);
            } else {
                allFilters.push(`createdBy.id=='${this.author}'`);
            }
        }

        if (this.recipient) {
            if (this.recipientFilterType === "include") {
                allFilters.push(`recipients.id=in=(${this.recipient})`);
            } else if (this.recipientFilterType === "exclude") {
                allFilters.push(`recipients.id=out=(${this.recipient})`);
            } else {
                allFilters.push(`recipients.id=='${this.recipient}'`);
            }
        }

        if (this.externalRecipient) {
            allFilters.push(`externalRecipients.email=='${this.externalRecipient}'`);
        }

        if (this.user) {
            allFilters.push(`(createdBy.id=='${this.user}' or recipients.id=='${this.user}')`);
        }

        if (this.dashboard) {
            if (this.dashboardFilterType === "include") {
                allFilters.push(`analyticalDashboard.id=in=(${this.dashboard})`);
            } else if (this.dashboardFilterType === "exclude") {
                allFilters.push(`analyticalDashboard.id=out=(${this.dashboard})`);
            } else {
                allFilters.push(`analyticalDashboard.id=='${this.dashboard}'`);
            }
        }

        if (this.workspace) {
            if (this.workspaceFilterType === "include") {
                allFilters.push(`workspace.id=in=(${this.workspace})`);
            } else if (this.workspaceFilterType === "exclude") {
                allFilters.push(`workspace.id=out=(${this.workspace})`);
            } else {
                allFilters.push(`workspace.id=='${this.workspace}'`);
            }
        }

        if (this.notificationChannel) {
            allFilters.push(`notificationChannel.id=='${this.notificationChannel}'`);
        }

        // NEVER_RUN is not a valid status and cannot be used in RSQL, we have to handle it separately
        if (this.status) {
            if (this.statusFilterType === "include") {
                const statuses = this.status.split(",");
                const hasNeverRun = statuses.includes(STATUS_NEVER_RUN);

                if (hasNeverRun) {
                    const otherStatuses = statuses.filter((s) => s !== STATUS_NEVER_RUN);

                    if (otherStatuses.length > 0) {
                        const otherStatusesQueryValue = otherStatuses.join(",");
                        allFilters.push(
                            `(automationResults.status=in=(${otherStatusesQueryValue}) or ${STATUS_NEVER_RUN_RSQL_QUERY})`,
                        );
                    } else {
                        allFilters.push(STATUS_NEVER_RUN_RSQL_QUERY);
                    }
                } else {
                    allFilters.push(`automationResults.status=in=(${this.status})`);
                }
            } else {
                if (this.status === STATUS_NEVER_RUN) {
                    allFilters.push(STATUS_NEVER_RUN_RSQL_QUERY);
                } else {
                    allFilters.push(`automationResults.status=='${this.status}'`);
                }
            }
        }

        return allFilters.length > 0 ? { filter: allFilters.join(";") } : {};
    };
}
