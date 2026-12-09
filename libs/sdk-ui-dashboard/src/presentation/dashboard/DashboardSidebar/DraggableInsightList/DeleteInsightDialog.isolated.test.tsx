// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IInsightReferencing, type IPublisherDocumentSummaryV2 } from "@gooddata/sdk-backend-spi";
import {
    type IInsight,
    type IListedDashboard,
    type IMetadataObject,
    type ObjectType,
    idRef,
} from "@gooddata/sdk-model";

import { newMapForObjectWithIdentity } from "../../../../_staging/metadata/objRefMap.js";
import { selectAccessibleDashboardsMap } from "../../../../model/store/accessibleDashboards/accessibleDashboardsSelectors.js";
import { selectDashboardId } from "../../../../model/store/meta/metaSelectors.js";
import { selectPermissions } from "../../../../model/store/permissions/permissionsSelectors.js";
import { IntlWrapper } from "../../../localization/IntlWrapper.js";

import { DeleteInsightDialog } from "./DeleteInsightDialog.js";

const USED_ON_THIS_DASHBOARD = "usedOnThisDashboard";
const mockReferencing = vi.fn<() => Promise<IInsightReferencing>>();
const mockDocumentSummaries = vi.fn<() => Promise<IPublisherDocumentSummaryV2[]>>();
const mockSelectorState = vi.hoisted(
    (): {
        usedOnThisDashboard: boolean;
        canCreateDocument: boolean;
        accessibleDashboards: IListedDashboard[];
    } => ({ usedOnThisDashboard: false, canCreateDocument: true, accessibleDashboards: [] }),
);

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => {
        if (selector === selectAccessibleDashboardsMap) {
            return newMapForObjectWithIdentity(mockSelectorState.accessibleDashboards);
        }
        if (selector === selectDashboardId) {
            return "current";
        }
        if (selector === selectPermissions) {
            return { canCreateDocument: mockSelectorState.canCreateDocument };
        }
        if (selector === USED_ON_THIS_DASHBOARD) {
            return mockSelectorState.usedOnThisDashboard;
        }
        throw new Error("Unexpected selector");
    },
}));

vi.mock("../../../../model/store/insights/insightUsageSelectors.js", () => ({
    selectIsInsightUsedByDashboard: () => USED_ON_THIS_DASHBOARD,
}));

vi.mock("../../../../model/react/useDashboardCommandProcessing.js", () => ({
    useDashboardCommandProcessing: () => ({ run: vi.fn<() => void>(), status: undefined }),
}));

vi.mock("@gooddata/sdk-ui", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@gooddata/sdk-ui")>();
    const documentsQuery = {
        withFilter: () => documentsQuery,
        withSize: () => documentsQuery,
        query: () => mockDocumentSummaries().then((items) => ({ items })),
    };
    const backend = {
        workspace: () => ({
            insights: () => ({ getInsightReferencingObjects: () => mockReferencing() }),
            publisherV2: () => ({ getDocumentsQuery: () => documentsQuery }),
        }),
    };
    return { ...actual, useBackendStrict: () => backend, useWorkspaceStrict: () => "workspace" };
});

vi.mock("@gooddata/sdk-ui-kit", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@gooddata/sdk-ui-kit")>();
    return {
        ...actual,
        useToastMessage: () => ({ addSuccess: vi.fn<() => void>(), addError: vi.fn<() => void>() }),
    };
});

const insight: IInsight = {
    insight: {
        identifier: "chart",
        uri: "/chart",
        ref: idRef("chart", "insight"),
        title: "Revenue",
        visualizationUrl: "local:bar",
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
};

function metadataObject(id: string, type: ObjectType): IMetadataObject {
    return {
        id,
        ref: idRef(id, type),
        type,
        title: `${id} title`,
        uri: "",
        description: "",
        production: false,
        unlisted: false,
        deprecated: false,
    };
}

function listedDashboard(id: string, title: string): IListedDashboard {
    return {
        ref: idRef(id, "analyticalDashboard"),
        uri: "",
        identifier: id,
        title,
        description: "",
        created: "",
        updated: "",
        availability: "full",
        shareStatus: "private",
    };
}

function documentSummary(id: string): IPublisherDocumentSummaryV2 {
    return { ref: idRef(id, "document") } as IPublisherDocumentSummaryV2;
}

function renderDialog(referencing: IInsightReferencing) {
    mockReferencing.mockResolvedValue(referencing);
    render(
        <IntlWrapper>
            <DeleteInsightDialog
                insight={insight}
                onClose={vi.fn<() => void>()}
                onDeleted={vi.fn<() => void>()}
            />
        </IntlWrapper>,
    );
}

function isDeleteDisabled() {
    const submit = document.querySelector(".s-dialog-submit-button");
    if (!submit) {
        throw new Error("The dialog has no submit button");
    }
    return submit.hasAttribute("disabled") || submit.classList.contains("disabled");
}

describe("DeleteInsightDialog", () => {
    beforeEach(() => {
        mockReferencing.mockReset();
        mockDocumentSummaries.mockReset();
        mockSelectorState.usedOnThisDashboard = false;
        mockSelectorState.canCreateDocument = true;
        mockSelectorState.accessibleDashboards = [];
    });

    it("names an accessible dashboard by its title from the dashboard list", async () => {
        mockSelectorState.accessibleDashboards = [listedDashboard("sales", "Predaj")];
        renderDialog({
            analyticalDashboards: [metadataObject("sales", "analyticalDashboard")],
            documents: [],
        });

        expect(await screen.findByText(/1 dashboard/)).toBeTruthy();
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.getByText("Predaj")).toBeTruthy();
        expect(screen.queryByText("sales title")).toBeNull();
    });

    it("names an accessible dashboard without a title by the title the usage check returns", async () => {
        mockSelectorState.accessibleDashboards = [listedDashboard("sales", "")];
        renderDialog({
            analyticalDashboards: [metadataObject("sales", "analyticalDashboard")],
            documents: [],
        });

        expect(await screen.findByText(/1 dashboard/)).toBeTruthy();
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.getByText("sales title")).toBeTruthy();
        expect(screen.queryByText(/not shared with you/)).toBeNull();
    });

    it("blocks the delete and names the document when only a document uses the visualization", async () => {
        renderDialog({ analyticalDashboards: [], documents: [metadataObject("board-pack", "document")] });

        expect(
            await screen.findByText(/cannot be deleted because it is used in some documents\. To delete/),
        ).toBeTruthy();
        expect(isDeleteDisabled()).toBe(true);
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.getByText("board-pack title")).toBeTruthy();
        expect(screen.queryByText(/not shared with you/)).toBeNull();
    });

    it("names both the documents and the edited dashboard when both use the visualization", async () => {
        mockSelectorState.usedOnThisDashboard = true;
        renderDialog({ analyticalDashboards: [], documents: [metadataObject("board-pack", "document")] });

        expect(
            await screen.findByText(/used in some documents and on the dashboard you are currently editing/),
        ).toBeTruthy();
        expect(isDeleteDisabled()).toBe(true);
    });

    it("reports both the dashboards and the documents that use the visualization", async () => {
        renderDialog({
            analyticalDashboards: [metadataObject("sales", "analyticalDashboard")],
            documents: [metadataObject("board-pack", "document")],
        });

        expect(
            await screen.findByText(/cannot be deleted because it is used in some documents or dashboards/),
        ).toBeTruthy();
        expect(screen.getByText(/1 dashboard/)).toBeTruthy();
        expect(screen.getByText(/1 document/)).toBeTruthy();
    });

    it("counts a document the user may not open without naming it", async () => {
        mockSelectorState.canCreateDocument = false;
        mockDocumentSummaries.mockResolvedValue([]);
        renderDialog({ analyticalDashboards: [], documents: [metadataObject("board-pack", "document")] });

        expect(
            await screen.findByText(/cannot be deleted because it is used in some documents\. To delete/),
        ).toBeTruthy();
        expect(screen.getByText(/1 document/)).toBeTruthy();
        expect(isDeleteDisabled()).toBe(true);
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.getByText("1 document not shared with you")).toBeTruthy();
        expect(screen.queryByText("board-pack title")).toBeNull();
    });

    it("names the documents the user may open and counts the rest", async () => {
        mockSelectorState.canCreateDocument = false;
        mockDocumentSummaries.mockResolvedValue([documentSummary("own-pack")]);
        renderDialog({
            analyticalDashboards: [],
            documents: [
                metadataObject("own-pack", "document"),
                metadataObject("board-pack", "document"),
                metadataObject("layout", "documentTemplate"),
            ],
        });

        expect(await screen.findByText(/3 documents/)).toBeTruthy();
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.getByText("own-pack title")).toBeTruthy();
        expect(screen.getByText("layout title")).toBeTruthy();
        expect(screen.queryByText("board-pack title")).toBeNull();
        expect(screen.getByText(/not shared with you/).textContent).toBe("and 1 more not shared with you");
        expect(isDeleteDisabled()).toBe(true);
    });

    it("counts every document as not shared when they cannot be loaded", async () => {
        mockSelectorState.canCreateDocument = false;
        mockDocumentSummaries.mockRejectedValue(new Error("unavailable"));
        renderDialog({ analyticalDashboards: [], documents: [metadataObject("board-pack", "document")] });

        expect(await screen.findByText(/1 document/)).toBeTruthy();
        expect(isDeleteDisabled()).toBe(true);
        fireEvent.click(screen.getByText("Show more"));
        expect(screen.queryByText("board-pack title")).toBeNull();
        expect(screen.getByText("1 document not shared with you")).toBeTruthy();
    });

    it("allows the delete when nothing uses the visualization", async () => {
        renderDialog({ analyticalDashboards: [], documents: [] });

        expect(
            await screen.findByText("The visualization is not used on any dashboard or in any document."),
        ).toBeTruthy();
        expect(isDeleteDisabled()).toBe(false);
    });
});
