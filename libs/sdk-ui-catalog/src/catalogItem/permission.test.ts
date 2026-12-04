// (C) 2025-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import type { AccessGranularPermission, ISettings, IUser, IWorkspacePermissions } from "@gooddata/sdk-model";

import { canEditCatalogItem, canShareCatalogItem } from "./permission.js";
import type { ICatalogItem } from "./types.js";

const metricFlag: ISettings = { enableMetricPermissions: true };
const visualizationFlag: ISettings = { enableVisualizationPermissions: true };
const columnFlag: ISettings = { enableColumnLevelPermissions: true };
const bothFlags: ISettings = { enableMetricPermissions: true, enableColumnLevelPermissions: true };
const computedAttributeFlag: ISettings = { enableComputedAttributes: true };
const columnAndComputedAttributeFlags: ISettings = {
    enableColumnLevelPermissions: true,
    enableComputedAttributes: true,
};

function buildPermissions(overrides: Partial<IWorkspacePermissions> = {}): IWorkspacePermissions {
    return {
        canAnalyzeWorkspace: false,
        canCreateVisualization: false,
        canManageProject: false,
        ...overrides,
    } as IWorkspacePermissions;
}

function buildItem(
    overrides: {
        type?: ICatalogItem["type"];
        isLocked?: boolean;
        isEditable?: boolean;
        permissions?: AccessGranularPermission[];
        creatorLogin?: string;
    } = {},
): ICatalogItem {
    return {
        identifier: "obj.id",
        type: "insight",
        visualizationType: "column",
        title: "Title",
        description: "Desc",
        tags: [],
        createdBy: "user",
        updatedBy: "user",
        createdAt: null,
        updatedAt: null,
        isLocked: false,
        isEditable: true,
        ...overrides,
    } as ICatalogItem;
}

const alice = { login: "alice" } as IUser;

describe("canEditCatalogItem", () => {
    describe("document", () => {
        const aliceDocument = buildItem({ type: "document", creatorLogin: "alice" });
        const documentFlags: ISettings = {
            enableBusinessBriefingReportsApp: true,
        };

        it.each(Object.keys(documentFlags))("keeps documents read-only for everyone without %s", (flag) => {
            const flags = { ...documentFlags, [flag]: false };
            const manager = buildPermissions({ canManageProject: true });
            expect(canEditCatalogItem(manager, aliceDocument, flags, alice)).toBe(false);
            expect(canEditCatalogItem(buildPermissions(), aliceDocument, flags, alice)).toBe(false);
        });

        it("lets a workspace manager edit another user's document", () => {
            const manager = buildPermissions({ canManageProject: true });
            expect(canEditCatalogItem(manager, aliceDocument, documentFlags, { login: "bob" } as IUser)).toBe(
                true,
            );
        });

        it("lets the creator edit their own document without any other permission", () => {
            expect(canEditCatalogItem(buildPermissions(), aliceDocument, documentFlags, alice)).toBe(true);
        });

        it("keeps another user's document read-only for a user who may create documents", () => {
            const perms = buildPermissions({ canCreateDocument: true, canCreateVisualization: true });
            expect(canEditCatalogItem(perms, aliceDocument, documentFlags, { login: "bob" } as IUser)).toBe(
                false,
            );
        });

        it("keeps a document without a creator read-only for a non-manager", () => {
            const item = buildItem({ type: "document" });
            expect(canEditCatalogItem(buildPermissions(), item, documentFlags, alice)).toBe(false);
        });

        it("keeps a document read-only when the signed-in user is unknown", () => {
            expect(canEditCatalogItem(buildPermissions(), aliceDocument, documentFlags)).toBe(false);
        });

        it("keeps a document from a parent workspace read-only, also for its creator and a manager", () => {
            const item = buildItem({ type: "document", creatorLogin: "alice", isLocked: true });
            const manager = buildPermissions({ canManageProject: true });
            expect(canEditCatalogItem(buildPermissions(), item, documentFlags, alice)).toBe(false);
            expect(canEditCatalogItem(manager, item, documentFlags, alice)).toBe(false);
        });
    });

    it("returns false when workspace permissions are missing", () => {
        const item = buildItem();
        expect(canEditCatalogItem(undefined, item)).toBe(false);
    });

    it("returns false when item is missing", () => {
        const perms = buildPermissions();
        expect(canEditCatalogItem(perms, undefined)).toBe(false);
    });

    it("returns false when item is locked", () => {
        const perms = buildPermissions({ canManageProject: true });
        const item = buildItem({ isLocked: true });
        // locked wins even if user can manage project
        expect(canEditCatalogItem(perms, item)).toBe(false);
    });

    it("returns true for canManageProject on editable, unlocked item of any type", () => {
        const perms = buildPermissions({ canManageProject: true });
        const item = buildItem({ type: "measure" });
        expect(canEditCatalogItem(perms, item)).toBe(true);
    });

    it("returns false when item is not editable", () => {
        const perms = buildPermissions({ canAnalyzeWorkspace: true });
        const item = buildItem({ isEditable: false });
        expect(canEditCatalogItem(perms, item)).toBe(false);
    });

    it("allows edit for the ANALYZE role on insight", () => {
        const perms = buildPermissions({ canAnalyzeWorkspace: true });
        const item = buildItem({ type: "insight" });
        expect(canEditCatalogItem(perms, item)).toBe(true);
    });

    it("allows edit for the ANALYZE role on analyticalDashboard", () => {
        const perms = buildPermissions({ canAnalyzeWorkspace: true });
        const item = buildItem({ type: "analyticalDashboard" });
        expect(canEditCatalogItem(perms, item)).toBe(true);
    });

    it("disallows edit for the ANALYZE role on disallowed types", () => {
        const perms = buildPermissions({ canAnalyzeWorkspace: true });
        const disallowedTypes: ICatalogItem["type"][] = ["measure", "fact", "attribute"];

        for (const type of disallowedTypes) {
            const item = buildItem({ type });
            expect(canEditCatalogItem(perms, item)).toBe(false);
        }
    });

    it("returns false when user lacks both manage project and the ANALYZE role", () => {
        const perms = buildPermissions();
        const item = buildItem({ type: "insight" });
        expect(canEditCatalogItem(perms, item)).toBe(false);
    });

    describe("with visualization permissions enabled", () => {
        it("allows edit of an insight the user has EDIT on", () => {
            const item = buildItem({ type: "insight", permissions: ["EDIT"] });
            expect(canEditCatalogItem(buildPermissions(), item, visualizationFlag)).toBe(true);
        });

        it("stops the workspace role from deciding once the flag is on", () => {
            const item = buildItem({ type: "insight" });
            expect(
                canEditCatalogItem(buildPermissions({ canAnalyzeWorkspace: true }), item, visualizationFlag),
            ).toBe(false);
            expect(canEditCatalogItem(buildPermissions(), item, visualizationFlag)).toBe(false);
        });

        it("lets a workspace manager edit an insight regardless of its own permissions", () => {
            const item = buildItem({ type: "insight" });
            expect(
                canEditCatalogItem(buildPermissions({ canManageProject: true }), item, visualizationFlag),
            ).toBe(true);
        });

        it("ignores the insight own EDIT with the flag off", () => {
            const item = buildItem({ type: "insight", permissions: ["EDIT"] });
            expect(canEditCatalogItem(buildPermissions(), item)).toBe(false);
        });
    });

    describe("with metric permissions enabled", () => {
        it("allows edit of a metric the user has EDIT on", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "measure", permissions: ["VIEW", "EDIT"] });
            expect(canEditCatalogItem(perms, item, metricFlag)).toBe(true);
        });

        it("disallows edit of a metric the user has no EDIT on", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "measure", permissions: ["VIEW", "SHARE"] });
            expect(canEditCatalogItem(perms, item, metricFlag)).toBe(false);
        });

        it("disallows edit of a metric whose permissions were not loaded", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "measure" });
            expect(canEditCatalogItem(perms, item, metricFlag)).toBe(false);
        });

        it("keeps the metric locked state winning", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "measure", permissions: ["EDIT"], isLocked: true });
            expect(canEditCatalogItem(perms, item, metricFlag)).toBe(false);
        });

        it("leaves other types on the workspace permissions", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "fact", isEditable: true });
            expect(canEditCatalogItem(perms, item, metricFlag)).toBe(false);
        });

        it("ignores the metric own EDIT with the flag off", () => {
            const perms = buildPermissions();
            const item = buildItem({ type: "measure", permissions: ["EDIT"] });
            expect(canEditCatalogItem(perms, item)).toBe(false);
        });
    });

    describe("computed attribute", () => {
        const creator = buildPermissions({ canAnalyzeWorkspace: true, canCreateComputedAttribute: true });

        it("lets a non-manager edit a computed attribute they have EDIT on, such as their own", () => {
            const item = buildItem({ type: "computedAttribute", permissions: ["EDIT", "SHARE", "VIEW"] });
            expect(canEditCatalogItem(creator, item, computedAttributeFlag)).toBe(true);
        });

        it("keeps a computed attribute without EDIT read-only, even for a user who may create them", () => {
            const item = buildItem({ type: "computedAttribute", permissions: ["VIEW"] });
            expect(canEditCatalogItem(creator, item, computedAttributeFlag)).toBe(false);
        });

        it("keeps a computed attribute whose permissions were not loaded read-only for a non-manager", () => {
            const item = buildItem({ type: "computedAttribute" });
            expect(canEditCatalogItem(creator, item, computedAttributeFlag)).toBe(false);
        });

        it("lets a workspace manager edit a computed attribute regardless of its own permissions", () => {
            const item = buildItem({ type: "computedAttribute" });
            expect(canEditCatalogItem(buildPermissions({ canManageProject: true }), item)).toBe(true);
        });

        it("keeps an inherited computed attribute read-only, also with EDIT", () => {
            const item = buildItem({ type: "computedAttribute", permissions: ["EDIT"], isLocked: true });
            expect(canEditCatalogItem(creator, item, computedAttributeFlag)).toBe(false);
        });
    });
});

describe("canShareCatalogItem", () => {
    it("returns false for a document", () => {
        const item = buildItem({ type: "document", isEditable: false });
        expect(canShareCatalogItem(buildPermissions({ canManageProject: true }), item, bothFlags)).toBe(
            false,
        );
    });

    it("returns false when workspace permissions or the item are missing", () => {
        expect(canShareCatalogItem(undefined, buildItem({ type: "measure" }), metricFlag)).toBe(false);
        expect(canShareCatalogItem(buildPermissions(), undefined, metricFlag)).toBe(false);
    });

    it("lets an admin share a metric behind the metric flag", () => {
        const perms = buildPermissions({ canManageProject: true });
        expect(canShareCatalogItem(perms, buildItem({ type: "measure" }), metricFlag)).toBe(true);
    });

    it("lets a non-admin share a metric only through SHARE", () => {
        const perms = buildPermissions();
        expect(
            canShareCatalogItem(perms, buildItem({ type: "measure", permissions: ["SHARE"] }), metricFlag),
        ).toBe(true);
        // no hierarchy: EDIT alone does not imply SHARE
        expect(
            canShareCatalogItem(perms, buildItem({ type: "measure", permissions: ["EDIT"] }), metricFlag),
        ).toBe(false);
        expect(canShareCatalogItem(perms, buildItem({ type: "measure", permissions: [] }), metricFlag)).toBe(
            false,
        );
        expect(canShareCatalogItem(perms, buildItem({ type: "measure" }), metricFlag)).toBe(false);
    });

    it("shares no metric at all with the metric flag off, not even for an admin", () => {
        const item = buildItem({ type: "measure", permissions: ["SHARE"] });

        expect(canShareCatalogItem(buildPermissions({ canManageProject: true }), item)).toBe(false);
        expect(canShareCatalogItem(buildPermissions(), item)).toBe(false);
        expect(canShareCatalogItem(buildPermissions(), item, columnFlag)).toBe(false);
    });

    it("gates attributes and facts on the column-level flag, leaving the access list to the backend", () => {
        const perms = buildPermissions();

        expect(canShareCatalogItem(perms, buildItem({ type: "fact" }), columnFlag)).toBe(true);
        expect(canShareCatalogItem(perms, buildItem({ type: "attribute" }), columnFlag)).toBe(true);
        expect(canShareCatalogItem(perms, buildItem({ type: "fact" }))).toBe(false);
        expect(canShareCatalogItem(perms, buildItem({ type: "attribute" }))).toBe(false);
    });

    it("gates a computed attribute on both the column-level and the computed-attributes flag", () => {
        const perms = buildPermissions();
        const computedAttribute = buildItem({ type: "computedAttribute" });

        expect(canShareCatalogItem(perms, computedAttribute, columnAndComputedAttributeFlags)).toBe(true);
        // either flag alone is not enough — the entity is gated as a whole by its own flag
        expect(canShareCatalogItem(perms, computedAttribute, columnFlag)).toBe(false);
        expect(canShareCatalogItem(perms, computedAttribute, computedAttributeFlag)).toBe(false);
        expect(canShareCatalogItem(perms, computedAttribute, bothFlags)).toBe(false);
        expect(canShareCatalogItem(perms, computedAttribute)).toBe(false);
        // the metric flag plays no role
        expect(
            canShareCatalogItem(buildPermissions({ canManageProject: true }), computedAttribute, {
                ...metricFlag,
                ...computedAttributeFlag,
            }),
        ).toBe(false);
    });

    it("keeps the two flags independent", () => {
        const perms = buildPermissions({ canManageProject: true });
        const measure = buildItem({ type: "measure" });
        const attribute = buildItem({ type: "attribute" });

        expect(canShareCatalogItem(perms, measure, columnFlag)).toBe(false);
        expect(canShareCatalogItem(perms, attribute, metricFlag)).toBe(false);
        expect(canShareCatalogItem(perms, measure, bothFlags)).toBe(true);
        expect(canShareCatalogItem(perms, attribute, bothFlags)).toBe(true);
    });

    it("lets an admin share a visualization behind the visualization flag", () => {
        const perms = buildPermissions({ canManageProject: true });
        expect(canShareCatalogItem(perms, buildItem({ type: "insight" }), visualizationFlag)).toBe(true);
    });

    it("lets a non-admin share a visualization only through SHARE", () => {
        const perms = buildPermissions();
        expect(
            canShareCatalogItem(
                perms,
                buildItem({ type: "insight", permissions: ["SHARE"] }),
                visualizationFlag,
            ),
        ).toBe(true);
        expect(
            canShareCatalogItem(
                perms,
                buildItem({ type: "insight", permissions: ["EDIT"] }),
                visualizationFlag,
            ),
        ).toBe(false);
        expect(canShareCatalogItem(perms, buildItem({ type: "insight" }), visualizationFlag)).toBe(false);
    });

    it("shares no visualization with the visualization flag off, whatever the other flags", () => {
        const perms = buildPermissions({ canManageProject: true });
        expect(canShareCatalogItem(perms, buildItem({ type: "insight" }), bothFlags)).toBe(false);
        expect(canShareCatalogItem(perms, buildItem({ type: "insight", permissions: ["SHARE"] }))).toBe(
            false,
        );
    });

    it("shares no kind that has no access list, whatever the flags", () => {
        const perms = buildPermissions({ canManageProject: true });

        expect(
            canShareCatalogItem(perms, buildItem({ type: "analyticalDashboard" }), {
                ...bothFlags,
                ...visualizationFlag,
            }),
        ).toBe(false);
    });
});
