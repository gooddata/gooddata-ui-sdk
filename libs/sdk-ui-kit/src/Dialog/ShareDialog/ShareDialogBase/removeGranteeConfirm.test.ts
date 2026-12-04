// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { uriRef } from "@gooddata/sdk-model";

import { granularGranteeGroup, granularGranteeUser2, granularRule } from "./Grantee.test.helpers.js";
import {
    type RemoveGranteeConfirmKind,
    findLastEditor,
    removeGranteeConfirmKind,
} from "./removeGranteeConfirm.js";
import { type GranteeItem, type IGranteeRules, type IGranularGranteeUser } from "./types.js";

const self: IGranularGranteeUser = {
    ...granularGranteeUser2,
    id: uriRef("self"),
    name: "Me",
    isCurrentUser: true,
    permissions: ["EDIT", "VIEW"],
};
const viewer: IGranularGranteeUser = { ...granularGranteeUser2, permissions: ["VIEW"] };
const viewGroup = { ...granularGranteeGroup, permissions: ["VIEW"] } satisfies GranteeItem;
const allUsersView: IGranteeRules = { ...granularRule, permissions: ["VIEW"] };
const allUsersEdit: IGranteeRules = { ...granularRule, permissions: ["EDIT"] };

describe("removeGranteeConfirmKind", () => {
    it.each([
        ["a user nothing else gives access", viewer, [self, viewer], "loseAccess"],
        ["a group nothing else gives access", viewGroup, [self, viewGroup], "loseAccess"],
        ["a user all users can still see it", viewer, [self, viewer, allUsersView], "workspaceStays"],
        ["the all users row", allUsersView, [self, allUsersView], "restrict"],
        ["your own edit access", self, [self, viewer], "selfLoseEditAccess"],
        ["your own view access", { ...self, permissions: ["VIEW"] }, [viewer], "selfLoseAccess"],
        ["your own access all users keep as it is", self, [self, allUsersEdit], "workspaceStays"],
        ["your own access all users keep lower", self, [self, allUsersView], "selfRestrict"],
    ] satisfies Array<[string, GranteeItem, GranteeItem[], RemoveGranteeConfirmKind]>)(
        "asks before removing %s",
        (_, grantee, grantees, expected) => {
            expect(removeGranteeConfirmKind(grantee, grantees, false)).toBe(expected);
        },
    );

    it("reads the level from the listed row, the menu hands over the grantee emptied", () => {
        expect(removeGranteeConfirmKind({ ...self, permissions: [] }, [self, viewer], false)).toBe(
            "selfLoseEditAccess",
        );
    });

    it("does not ask a workspace manager about their own row, the role keeps their access", () => {
        expect(removeGranteeConfirmKind(self, [self, viewer], true)).toBeUndefined();
        expect(removeGranteeConfirmKind(viewer, [self, viewer], true)).toBe("loseAccess");
    });

    it("does not ask without granular permissions", () => {
        const legacyUser: GranteeItem = {
            type: "user",
            id: uriRef("u"),
            name: "User",
            isOwner: false,
            isCurrentUser: false,
            status: "Active",
        };
        expect(removeGranteeConfirmKind(legacyUser, [legacyUser], false)).toBeUndefined();
    });
});

describe("findLastEditor", () => {
    const editor: IGranularGranteeUser = { ...viewer, permissions: ["EDIT"] };
    const selfLowered: IGranularGranteeUser = { ...self, permissions: ["VIEW"] };
    const editGroup = { ...viewGroup, permissions: ["EDIT"] } satisfies GranteeItem;
    const parentAllUsersView: IGranteeRules = {
        ...granularRule,
        permissions: [],
        inheritedPermissions: ["VIEW"],
    };
    const loaded = [self, editor];

    it.each([
        ["your own row", [self, viewer, viewGroup, allUsersView], [self, viewer], self],
        ["another user's row, once yours was lowered", [selfLowered, editor], loaded, editor],
        ["another user's row, once yours was removed", [editor], loaded, editor],
        ["a group's row", [selfLowered, editGroup], [self, editGroup], editGroup],
        ["the all users row", [selfLowered, allUsersEdit], [self, allUsersEdit], allUsersEdit],
        [
            "all users listed once per workspace",
            [selfLowered, parentAllUsersView, allUsersEdit],
            [self, parentAllUsersView, allUsersEdit],
            allUsersEdit,
        ],
        ["your own row once you gave yourself edit", [self, viewer], [selfLowered, viewer], self],
    ] satisfies Array<[string, GranteeItem[], GranteeItem[], GranteeItem]>)(
        "finds %s",
        (_, grantees, loadedGrantees, expected) => {
            expect(findLastEditor(grantees, loadedGrantees)).toEqual(expected.id);
        },
    );

    it.each([
        ["two rows have edit", [self, editor], loaded],
        ["another user inherits edit", [self, { ...viewer, inheritedPermissions: ["EDIT"] }], [self]],
        ["all users have edit too", [self, allUsersEdit], [self]],
        ["the only edit is inherited", [{ ...selfLowered, inheritedPermissions: ["EDIT"] }], [self]],
        [
            "all users also inherit edit from another workspace",
            [selfLowered, { ...parentAllUsersView, inheritedPermissions: ["EDIT"] }, allUsersEdit],
            [self],
        ],
        ["you never had a direct edit", [allUsersEdit, viewer], [allUsersEdit, viewer]],
        ["your edit was only inherited", [editor], [{ ...self, inheritedPermissions: ["EDIT"] }, editor]],
    ] satisfies Array<[string, GranteeItem[], GranteeItem[]]>)(
        "finds none when %s",
        (_, grantees, loadedGrantees) => {
            expect(findLastEditor(grantees, loadedGrantees)).toBeUndefined();
        },
    );
});
