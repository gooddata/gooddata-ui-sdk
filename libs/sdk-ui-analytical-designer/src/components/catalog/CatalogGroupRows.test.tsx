// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IOrganizedCatalogGroup, type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { createCatalogGroupRows } from "./CatalogGroupRows.js";

describe("createCatalogGroupRows", () => {
    const testInput: Parameters<typeof createCatalogGroupRows>[0] = {
        itemGroups: [],
        allItems: [],
        isLoadingItems: false,
        onGroupClick: () => {},
    };

    const testGroup1: IOrganizedCatalogGroup = {
        name: "Group1",
        id: "group 1",
        tag: {
            identifier: "group 1",
        },
        items: [],
        isExpanded: true,
    };
    const testGroup2: IOrganizedCatalogGroup = {
        name: "Group2",
        id: "group 2",
        tag: {
            identifier: "group 2",
        },
        items: [],
        isExpanded: false,
    };
    const testGroups: IOrganizedCatalogGroup[] = [testGroup1, testGroup2];
    const testItems: IOrganizedCatalogItem[] = [
        {
            type: "metric",
            ref: {
                identifier: "metric.identifier",
            },
            identifier: "metric.identifier",
            title: "measure title",
        },
        {
            type: "fact",
            ref: {
                identifier: "fact.identifier",
            },
            identifier: "fact.identifier",
            title: "fact title",
        },
        {
            type: "attribute",
            ref: {
                identifier: "attribute.identifier",
            },
            identifier: "attribute.identifier",
            title: "attribute title",
        },
    ];

    it("should render groups", () => {
        const rows = createCatalogGroupRows({ ...testInput, itemGroups: testGroups });
        expect(rows).toHaveLength(testGroups.length);
        expect(rows[0].key).toEqual(testGroup1.id);
        expect(rows[1].key).toEqual(testGroup2.id);
    });

    it("should render allItems outside of groups", () => {
        const rows = createCatalogGroupRows({ ...testInput, allItems: testItems });
        expect(rows).toHaveLength(testItems.length);
        expect(rows[0].key).toEqual(testItems[0].identifier);
        expect(rows[1].key).toEqual(testItems[1].identifier);
        expect(rows[2].key).toEqual(testItems[2].identifier);
    });

    it("should not render separator if there are only groups", () => {
        const rows = createCatalogGroupRows({ ...testInput, itemGroups: testGroups });
        expect(rows.map((row) => row.key)).not.toContain("catalog_separator");
    });

    it("should not render separator if there are only allItems outside groups", () => {
        const rows = createCatalogGroupRows({ ...testInput, allItems: testItems });
        expect(rows.map((row) => row.key)).not.toContain("catalog_separator");
    });

    it("should render separator if there are both groups and allItems", () => {
        const rows = createCatalogGroupRows({
            ...testInput,
            itemGroups: testGroups,
            allItems: testItems,
        });
        expect(rows.map((row) => row.key)).toContain("catalog_separator");
    });

    it("should render items in group when group is expanded", () => {
        const rows = createCatalogGroupRows({
            ...testInput,
            itemGroups: [
                {
                    ...testGroup1,
                    isExpanded: true,
                    items: testItems,
                },
                testGroup2,
            ],
        });

        expect(rows[0].key).toEqual(testGroup1.id);
        expect(rows[1].key).toEqual(`${testGroup1.id}_${testItems[0].identifier}`);
        expect(rows[2].key).toEqual(`${testGroup1.id}_${testItems[1].identifier}`);
        expect(rows[3].key).toEqual(`${testGroup1.id}_${testItems[2].identifier}`);
        expect(rows[4].key).toEqual(testGroup2.id);
    });

    it("should not render items in group when group is not expanded", () => {
        const rows = createCatalogGroupRows({
            ...testInput,
            itemGroups: [
                {
                    ...testGroup1,
                    isExpanded: false,
                    items: testItems,
                },
                testGroup2,
            ],
        });

        expect(rows[0].key).toEqual(testGroup1.id);
        expect(rows[1].key).toEqual(testGroup2.id);
    });
});
