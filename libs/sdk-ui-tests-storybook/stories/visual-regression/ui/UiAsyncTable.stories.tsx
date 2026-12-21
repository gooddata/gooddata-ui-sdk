// (C) 2025-2026 GoodData Corporation

import { useCallback, useMemo, useState } from "react";

import { type SortDirection } from "@gooddata/sdk-model";
import {
    type IUiAsyncTableColumn,
    type IUiAsyncTableFilter,
    type IUiAsyncTableFilterOption,
    UiAsyncTable,
    UiBadge,
    UiIcon,
} from "@gooddata/sdk-ui-kit";

import {
    type INeobackstopConfig,
    type INeobackstopScenarioConfig,
    type IStoryParameters,
    State,
} from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

export default {
    title: "15 Ui/UiAsyncTable",
};

interface IScheduleItem {
    id: string;
    title: string;
    state: string;
    workspace: string;
    dashboard: string;
    recipient: string;
}

// Generate 50 mock schedule items
const generateMockScheduleItems = (): IScheduleItem[] => {
    const states = ["active", "inactive", "draft", "paused"];
    const workspaces = ["Sales", "Marketing", "Finance", "HR", "Engineering"];
    const dashboards = [
        "Sales Dashboard",
        "Marketing Overview",
        "Financial Reports",
        "HR Analytics",
        "Engineering Metrics",
    ];
    const recipients = [
        "john.doe@company.com",
        "jane.smith@company.com",
        "finance@company.com",
        "hr@company.com",
        "engineering@company.com",
    ];

    return Array.from({ length: 50 }, (_, index) => ({
        id: `schedule-${index + 1}`,
        title: `Schedule ${index + 10}`,
        state: states[index % states.length],
        workspace: workspaces[index % workspaces.length],
        dashboard: dashboards[index % dashboards.length],
        recipient: recipients[index % recipients.length],
    }));
};

const mockFilterOptions = {
    workspace: [
        { value: "all", label: "All Workspaces" },
        { value: "Sales", label: "Sales" },
        { value: "Marketing", label: "Marketing" },
        { value: "Finance", label: "Finance" },
        { value: "HR", label: "HR" },
        { value: "Engineering", label: "Engineering" },
    ] as IUiAsyncTableFilterOption[],
};

const statusFilterOptions: IUiAsyncTableFilterOption[] = [
    { value: "success", label: "Success" },
    { value: "failed", label: "Failed" },
    { value: "never-run", label: "Never run" },
];

function UiAsyncTableExample({ isMultiSelect }: { showCode?: boolean; isMultiSelect?: boolean }) {
    const items = useMemo(() => generateMockScheduleItems(), []);

    const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
    const [sortBy, setSortBy] = useState<keyof IScheduleItem>("title");
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
    const [search, setSearch] = useState("");
    const [workspaceFilter, setWorkspaceFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState<IUiAsyncTableFilterOption[]>(statusFilterOptions);

    const filteredAndSortedItems = useMemo(() => {
        const filtered = items.filter((item) => {
            const matchesSearch =
                item.title.toLowerCase().includes(search.toLowerCase()) ||
                item.dashboard.toLowerCase().includes(search.toLowerCase());
            const matchesWorkspace = workspaceFilter === "all" || item.workspace === workspaceFilter;

            return matchesSearch && matchesWorkspace;
        });

        filtered.sort((a, b) => {
            const aValue = a[sortBy];
            const bValue = b[sortBy];

            if (typeof aValue === "string" && typeof bValue === "string") {
                const comparison = aValue.localeCompare(bValue);
                return sortDirection === "asc" ? comparison : -comparison;
            }

            return 0;
        });

        return filtered;
    }, [items, search, sortBy, sortDirection, workspaceFilter]);

    // Column definitions
    const columns: IUiAsyncTableColumn<IScheduleItem>[] = useMemo(
        () => [
            {
                key: "title",
                label: "Title",
                width: 300,
                sortable: true,
                renderRoleIcon: () => (
                    <UiIcon
                        type="alert"
                        size={14}
                        color="complementary-6"
                        backgroundSize={27}
                        backgroundColor="complementary-2"
                    />
                ),
                getMultiLineTextContent: (item) => [item.title, item.state],
                getTextTitle: (item) => `${item.title} - ${item.state}`,
            },
            {
                key: "workspace",
                label: "Workspace",
                width: 200,
                sortable: true,
                renderSuffixIcon: () => (
                    <UiIcon
                        type="cross"
                        size={13}
                        color="complementary-6"
                        backgroundSize={14}
                        backgroundColor="complementary-6"
                        backgroundType="border"
                    />
                ),
                getTextContent: (item) => item.workspace,
                getTextTitle: (item) => item.workspace,
            },
            {
                key: "dashboard",
                label: "Dashboard",
                width: 250,
                sortable: true,
                getTextContent: (item) => item.dashboard,
                getTextTitle: (item) => item.dashboard,
                renderBadge: () => <UiBadge label="Active" />,
            },
            {
                key: "recipient",
                label: "Recipient",
                width: 250,
                sortable: true,
                getTextContent: (item) => item.recipient,
                getTextTitle: (item) => item.recipient,
            },
        ],
        [],
    );

    // Simple Column definitions
    const simpleColumns: IUiAsyncTableColumn<IScheduleItem>[] = useMemo(
        () => [
            {
                key: "title",
                label: "Title",
                width: 300,
                getTextContent: (item) => item.title,
                getTextTitle: (item) => `${item.title} - ${item.state}`,
            },
            {
                key: "workspace",
                label: "Workspace",
                width: 200,
                getTextContent: (item) => item.workspace,
                getTextTitle: (item) => item.workspace,
            },
        ],
        [],
    );

    // Filter definitions
    const filters = useMemo(
        () => [
            ...(isMultiSelect
                ? [
                      {
                          label: "Status",
                          options: statusFilterOptions,
                          selected: statusFilter,
                          isMultiSelect: true,
                          onItemsSelect: setStatusFilter,
                      } as IUiAsyncTableFilter,
                  ]
                : []),
            {
                label: "Workspace",
                options: mockFilterOptions.workspace,
                selected: [mockFilterOptions.workspace.find((opt) => opt.value === workspaceFilter)],
                onItemsSelect: (options: IUiAsyncTableFilterOption[]) => setWorkspaceFilter(options[0].value),
            } as IUiAsyncTableFilter,
        ],
        [workspaceFilter, statusFilter, isMultiSelect],
    );

    // Bulk actions
    const bulkActions = useMemo(
        () => [
            {
                label: "Pause Selected",
                onClick: () => {},
            },
            {
                label: "Delete Selected",
                onClick: () => {},
            },
        ],
        [],
    );

    const handleSort = useCallback(
        (key: keyof IScheduleItem) => {
            if (sortBy === key) {
                setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
            } else {
                setSortBy(key);
                setSortDirection("asc");
            }
        },
        [sortBy],
    );

    return (
        <div style={{ padding: "20px", maxWidth: "1200px" }} className="screenshot-target">
            <h1 style={{ marginBottom: "20px" }} className={"gd-typography gd-typography--h1"}>
                Schedule Table
            </h1>
            <UiAsyncTable<IScheduleItem>
                items={filteredAndSortedItems}
                totalItemsCount={filteredAndSortedItems.length}
                columns={columns}
                filters={filters}
                bulkActions={bulkActions}
                selectedItemIds={selectedItemIds}
                setSelectedItemIds={setSelectedItemIds}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={handleSort}
                onSearch={setSearch}
                maxHeight={400}
            />
            <h1
                style={{ marginBottom: "20px", marginTop: "20px" }}
                className={"gd-typography gd-typography--h1"}
            >
                Simple Table
            </h1>
            <UiAsyncTable<IScheduleItem>
                variant="small"
                items={filteredAndSortedItems}
                totalItemsCount={filteredAndSortedItems.length}
                columns={simpleColumns}
                filters={[]}
                selectedItemIds={[]}
                maxHeight={400}
            />
        </div>
    );
}

const screenshotViewport: INeobackstopScenarioConfig = {
    readySelector: { selector: ".screenshot-target", state: State.Attached },
    viewports: [{ label: "desktop", width: 1076, height: 768 }],
};

export function Default() {
    return <UiAsyncTableExample />;
}
Default.parameters = {
    kind: "default",
    screenshot: screenshotViewport,
} satisfies IStoryParameters;

export function MultiSelectFilter() {
    return <UiAsyncTableExample isMultiSelect />;
}
MultiSelectFilter.parameters = {
    kind: "multi-select filter",
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiAsyncTableExample />);
Themed.parameters = {
    kind: "themed",
    screenshot: screenshotViewport,
} satisfies IStoryParameters;

const lockedItems: IScheduleItem[] = generateMockScheduleItems().slice(0, 3);
const isLockedItem = (item: IScheduleItem) => item.id === lockedItems[1].id;

const lockedColumns: IUiAsyncTableColumn<IScheduleItem>[] = [
    {
        key: "title",
        label: "Title",
        width: 300,
        renderRoleIcon: () => (
            <UiIcon
                type="alert"
                size={14}
                color="complementary-6"
                backgroundSize={27}
                backgroundColor="complementary-2"
            />
        ),
        getMultiLineTextContent: (item) => [item.title, item.state],
        isLocked: isLockedItem,
    },
    { key: "workspace", label: "Workspace", width: 200, getTextContent: (item) => item.workspace },
];

export function LockedRow() {
    return (
        <div style={{ padding: "20px", width: "560px", height: "300px" }} className="screenshot-target">
            <UiAsyncTable<IScheduleItem>
                items={lockedItems}
                totalItemsCount={lockedItems.length}
                columns={lockedColumns}
                onItemClick={() => {}}
                isItemClickable={(item) => !isLockedItem(item)}
                getItemTooltip={(item) =>
                    isLockedItem(item) ? "You don't have access to this alert." : undefined
                }
                maxHeight={240}
            />
        </div>
    );
}
LockedRow.parameters = {
    kind: "locked row",
    screenshots: {
        default: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
        tooltip: {
            readySelector: { selector: ".screenshot-target", state: State.Attached },
            hoverSelector: ".screenshot-target .gd-ui-kit-tooltip__anchor",
            // the tooltip opens after a 425ms hover delay
            postInteractionWait: { selector: ".gd-ui-kit-tooltip", delay: 400 },
        },
    } satisfies INeobackstopConfig,
} satisfies IStoryParameters;
