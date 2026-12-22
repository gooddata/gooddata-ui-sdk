// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-mockingbird";
import { type IObjectPermissionsObject } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";
import type {
    IUiAddGranteeDialogProps,
    IUiConfirmDialogProps,
    IUiGranteeRowControlsProps,
    IUiObjectShareDialogProps,
} from "@gooddata/sdk-ui-kit";

import { en_US } from "../internal/translations/en-US.localization-bundle.js";

import type {
    IObjectShareController,
    IObjectShareControllerActions,
    IObjectShareControllerState,
    IObjectShareDraft,
} from "./objectShareController.types.js";
import { ObjectShareDialog } from "./ObjectShareDialog.js";
import type { RowConfirmKind } from "./removeAccessConfirm.js";

// The dialog owns its controller (one open = one session), so tests inject a stub
// by mocking the controller hook: `renderDialog` assigns the stub per test.
// `hookCalls` counts hook invocations, so lifecycle tests can assert the session
// does not exist at all while the dialog is closed.
const injected = vi.hoisted(() => ({
    controller: undefined as IObjectShareController | undefined,
    hookCalls: 0,
}));
vi.mock("./useObjectShareController.js", () => ({
    useObjectShareController: () => {
        injected.hookCalls += 1;
        return injected.controller!;
    },
}));

// Real English strings, so copy-sensitive behavior ("(you)" suffix, the shared
// self-restrict warning) is asserted against what users actually see.
/** Plain text of a rendered slot, or undefined when the slot is empty. */
const textOf = (node: ReactNode): string | undefined =>
    node === undefined || node === null
        ? undefined
        : renderToStaticMarkup(<>{node}</>).replace(/<[^>]+>/g, "");

const MESSAGES = Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text]));
const SELF_RESTRICT_TITLE = MESSAGES["objectShare.selfRestrict.title"]!;
const SELF_RESTRICT_WARNING = MESSAGES["objectShare.selfRestrict.warning"]!;

// Capture the props ObjectShareDialog computes for its children, so gating and
// row composition can be asserted directly — no modal/portal DOM.
const captured = vi.hoisted(() => ({
    addDisabled: [] as Array<boolean | undefined>,
    isLoading: [] as Array<boolean | undefined>,
    rows: [] as Array<{ id: string; name: string; email?: string }>,
    controls: [] as Array<Partial<IUiGranteeRowControlsProps>>,
    addGrantee: [] as Array<Partial<IUiAddGranteeDialogProps>>,
    close: [] as Array<() => void>,
    titles: [] as string[],
    notes: [] as Array<string | undefined>,
    emptyMessages: [] as Array<string | undefined>,
    confirms: [] as Array<{
        title: string;
        description: string | undefined;
        isOpen: boolean | undefined;
        onConfirm: () => void;
        onCancel: () => void;
    }>,
}));

vi.mock("@gooddata/sdk-ui-kit", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@gooddata/sdk-ui-kit")>();
    return {
        ...actual,
        useToastMessage: () => ({
            addSuccess: vi.fn(),
            addError: vi.fn(),
            addProgress: vi.fn(),
            addWarning: vi.fn(),
        }),
        // Capture the computed Add-disable and each row's identity, and render the
        // controls slot so row-control props (and the real Admin tag) render too.
        UiObjectShareDialog: (props: IUiObjectShareDialogProps) => {
            captured.addDisabled.push(props.isAddDisabled);
            captured.isLoading.push(props.isLoading);
            captured.close.push(props.onClose);
            // Snapshot of the LAST render only — re-renders replace, not append,
            // so whole-array assertions stay stable.
            captured.rows.length = 0;
            captured.titles.push(props.title);
            captured.notes.push(textOf(props.note));
            captured.emptyMessages.push(textOf(props.emptyMessage));
            return (
                <div>
                    {props.grantees.map((g) => {
                        captured.rows.push({ id: g.id, name: g.name, email: g.email });
                        return <div key={g.id}>{g.controls}</div>;
                    })}
                    {props.workspaceControls}
                </div>
            );
        },
        UiGranteeRowControls: (props: IUiGranteeRowControlsProps) => {
            captured.controls.push(props);
            return null;
        },
        UiAddGranteeDialog: (props: IUiAddGranteeDialogProps) => {
            captured.addGrantee.push(props);
            return null;
        },
        UiConfirmDialog: (props: IUiConfirmDialogProps) => {
            captured.confirms.push({
                title: props.title,
                description:
                    typeof props.description === "string" ? props.description : textOf(props.description),
                isOpen: props.isOpen,
                onConfirm: props.onConfirm,
                onCancel: props.onCancel,
            });
            return null;
        },
    };
});

/*
 * Test isolation is disabled for this package, so the module cache is shared between test files:
 * ObjectShareDialog.js may already have been evaluated - bound to the real controller hook and UI kit
 * components - elsewhere, and the mocked graph this file builds must not outlive it. Re-import it up front so
 * this file always observes the mocks above, and drop the mocked graph again on the way out.
 *
 * This runs while the file is still being imported, not from a `beforeAll`: the re-import pulls the whole
 * ui-kit graph behind the dialog through the mock above, and whichever file loads it first in a worker pays
 * seconds for it - more than the 10s `hookTimeout` allows on a loaded CI machine, which is what made this
 * suite flake. Module loading carries no such budget, and there is nothing cheaper to move off it: the reset
 * is what the mock wiring depends on.
 */

const TARGET: IObjectPermissionsObject = { kind: "label", ref: idRef("label.country") };

const noop = () => {};
const asyncNoop = async () => {};

const OTHER_GRANTEE = {
    id: "user:u1",
    kind: "user" as const,
    granteeRef: idRef("u1"),
    name: "Jane Good",
    level: "VIEW" as const,
};

const SELF_GRANTEE = {
    id: "user:self",
    kind: "user" as const,
    granteeRef: idRef("self"),
    name: "Marek Stránský",
    isSelf: true,
    level: "VIEW" as const,
};

function makeController(
    stateOverrides: Partial<IObjectShareControllerState>,
    draft?: IObjectShareDraft,
): IObjectShareController {
    const actions: IObjectShareControllerActions = {
        openAddGrantee: noop,
        closeAddGrantee: noop,
        setPendingGrantees: noop,
        loadGranteePage: async () => ({ options: [], hasNextPage: false }),
        confirmAddGrantees: asyncNoop,
        changePermissionLevel: vi.fn(asyncNoop),
        removeGrantee: vi.fn(asyncNoop),
        changeGranteeLabels: asyncNoop,
        requestGeneralAccessChange: noop,
        cancelGeneralAccessChange: noop,
        confirmGeneralAccessChange: asyncNoop,
        changeWorkspaceLevel: asyncNoop,
    };
    const state: IObjectShareControllerState = {
        subview: "main",
        status: "success",
        summary: undefined,
        grantees: [OTHER_GRANTEE],
        selfManagedGranteeId: undefined,
        selfManagedDisabledLevels: undefined,
        workspaceDisabledLevels: undefined,
        grantableDisabledLevels: undefined,
        callerLevel: undefined,
        granteeControlsLocked: false,
        roleAccess: undefined,
        roleLockedGranteeId: undefined,
        soleEditorGranteeId: undefined,
        generalAccess: "RESTRICTED",
        workspaceLevel: "VIEW",
        workspaceInheritedLevel: undefined,
        workspaceLevelLocked: false,
        workspaceLevelSaving: false,
        labels: [],
        labelsResolved: true,
        labelsInitializing: false,
        selectedLabelIdsByGrantee: {},
        inheritedLabelIdsByGrantee: {},
        pendingGrantees: [],
        grantedIds: new Set(),
        ...stateOverrides,
    };
    return { state, actions, draft };
}

function renderDialog(
    controller: IObjectShareController,
    onSummaryChange?: (summary: unknown) => void,
    overrides: Record<string, unknown> = {},
) {
    captured.addDisabled.length = 0;
    captured.isLoading.length = 0;
    captured.rows.length = 0;
    captured.controls.length = 0;
    captured.confirms.length = 0;
    captured.addGrantee.length = 0;
    captured.close.length = 0;
    captured.titles.length = 0;
    captured.notes.length = 0;
    captured.emptyMessages.length = 0;
    injected.controller = controller;
    const view = () => (
        <IntlProvider locale="en-US" messages={MESSAGES}>
            <BackendProvider backend={dummyBackendEmptyData()}>
                <WorkspaceProvider workspace="ws">
                    <ObjectShareDialog
                        target={TARGET}
                        objectTitle="Country"
                        isOpen
                        onClose={noop}
                        onSummaryChange={onSummaryChange}
                        {...overrides}
                    />
                </WorkspaceProvider>
            </BackendProvider>
        </IntlProvider>
    );
    const result = render(view());
    return {
        ...result,
        rerenderWith: (next: IObjectShareController) => {
            injected.controller = next;
            result.rerender(view());
        },
    };
}

// The row confirm renders last, and only while open.
const openRowConfirm = () => {
    const last = captured.confirms.at(-1);
    return last?.isOpen ? last : undefined;
};
const rowConfirm = () => {
    const confirm = openRowConfirm();
    if (!confirm) {
        throw new Error("No row confirm is open");
    }
    return confirm;
};

describe("ObjectShareDialog session lifecycle", () => {
    it("mounts no session while closed — the controller does not exist", () => {
        // The one-open-one-session contract is enforced by the component itself: a
        // consumer keeping it mounted with isOpen=false must get no controller, no
        // fetches, and no state that could leak into the next open.
        injected.controller = makeController({});
        injected.hookCalls = 0;
        const { container } = render(
            <IntlProvider locale="en-US" messages={MESSAGES}>
                <BackendProvider backend={dummyBackendEmptyData()}>
                    <WorkspaceProvider workspace="ws">
                        <ObjectShareDialog
                            target={TARGET}
                            objectTitle="Country"
                            isOpen={false}
                            onClose={noop}
                        />
                    </WorkspaceProvider>
                </BackendProvider>
            </IntlProvider>,
        );
        expect(injected.hookCalls).toBe(0);
        expect(container.firstChild).toBeNull();
    });
});

describe("ObjectShareDialog gating", () => {
    it("locks Add and grantee-row controls until per-label scope resolves", () => {
        renderDialog(makeController({ labelsResolved: false }));

        expect(captured.addDisabled.at(-1)).toBe(true);
        expect(captured.controls.at(-1)?.isDisabled).toBe(true);
    });

    it("leaves Add and grantee-row controls enabled once loaded and resolved", () => {
        renderDialog(makeController({}));

        expect(captured.addDisabled.at(-1)).toBe(false);
        expect(captured.controls.at(-1)?.isDisabled).toBe(false);
    });

    it("offers the add step the same label checklist the grantee rows use", () => {
        // Without this the add step has no label picker at all, so a new grantee can
        // only be scoped after the grant already landed on every label.
        const labels = [
            { ref: idRef("lbl.primary"), id: "lbl.primary", title: "Id", isPrimary: true, isDefault: false },
            { ref: idRef("lbl.name"), id: "lbl.name", title: "Name", isPrimary: false, isDefault: true },
        ];
        renderDialog(makeController({ labels }));

        expect(captured.addGrantee.at(-1)?.labels).toEqual(captured.controls.at(-1)?.labels);
        expect(captured.addGrantee.at(-1)?.labels).toEqual([
            { id: "lbl.primary", label: "Id", kind: "primary", locked: true },
            { id: "lbl.name", label: "Name", kind: undefined, locked: false },
        ]);
    });

    it("passes a primary-only object just the locked primary item, rows and add step alike", () => {
        // The kit leaves label access out for this list (see UiPermissionMenu); the dialog's
        // part is to hand over the real items rather than a list of its own.
        const labels = [
            { ref: idRef("lbl.primary"), id: "lbl.primary", title: "Id", isPrimary: true, isDefault: false },
        ];
        renderDialog(makeController({ labels }));

        const primaryOnly = [{ id: "lbl.primary", label: "Id", kind: "primary", locked: true }];
        expect(captured.controls.at(-1)?.labels).toEqual(primaryOnly);
        expect(captured.addGrantee.at(-1)?.labels).toEqual(primaryOnly);
    });

    it("locks a label the grantee only inherits, leaving the rest editable", () => {
        // The label is in scope (checked, as the granting workspace shows it) but this
        // workspace holds no grant on it — unchecking it could only pretend to revoke.
        const labels = [
            { ref: idRef("lbl.primary"), id: "lbl.primary", title: "Id", isPrimary: true, isDefault: false },
            { ref: idRef("lbl.name"), id: "lbl.name", title: "Name", isPrimary: false, isDefault: true },
            {
                ref: idRef("lbl.email"),
                id: "lbl.email",
                title: "Email",
                isPrimary: false,
                isDefault: false,
            },
        ];
        renderDialog(
            makeController({
                labels,
                inheritedLabelIdsByGrantee: { "user:u1": ["lbl.email"] },
            }),
        );

        const rendered = captured.controls.at(-1)?.labels;
        expect(rendered?.find((l) => l.id === "lbl.email")?.locked).toBe(true);
        expect(rendered?.find((l) => l.id === "lbl.name")?.locked).toBe(false);
        expect(rendered?.find((l) => l.id === "lbl.primary")?.locked).toBe(true);
    });

    it("stands skeletons in until the list AND the first label resolution load", () => {
        renderDialog(makeController({ status: "loading", grantees: [] }));
        expect(captured.isLoading.at(-1)).toBe(true);

        // List loaded but the session's first label probe still out — reveal only
        // once controls are actionable, not as a disabled-looking intermediate.
        renderDialog(makeController({ labelsInitializing: true, labelsResolved: false }));
        expect(captured.isLoading.at(-1)).toBe(true);

        renderDialog(makeController({}));
        expect(captured.isLoading.at(-1)).toBe(false);
    });
});

describe("ObjectShareDialog self row", () => {
    it("suffixes the signed-in user's own row name with (you)", () => {
        renderDialog(makeController({ grantees: [SELF_GRANTEE, OTHER_GRANTEE] }));

        expect(captured.rows.map((r) => r.name)).toEqual(["Marek Stránský (you)", "Jane Good"]);
    });

    it("forwards the controller's self-managed disabled levels with the shared warning tooltip", () => {
        renderDialog(
            makeController({
                grantees: [SELF_GRANTEE],
                selfManagedGranteeId: SELF_GRANTEE.id,
                selfManagedDisabledLevels: ["EDIT", "SHARE"],
            }),
        );

        const controls = captured.controls.at(-1)!;
        expect(controls.disabledLevels).toEqual(["EDIT", "SHARE"]);
        expect(controls.disabledTooltip).toBe(SELF_RESTRICT_WARNING);
    });

    it("applies the disabled levels only to the self-managed row", () => {
        renderDialog(
            makeController({
                grantees: [{ ...SELF_GRANTEE, level: "SHARE" as const }],
                selfManagedGranteeId: SELF_GRANTEE.id,
                selfManagedDisabledLevels: ["EDIT"],
            }),
        );

        expect(captured.controls.at(-1)!.disabledLevels).toEqual(["EDIT"]);
    });

    it("keeps normal controls when the controller classifies no self-managed row", () => {
        // No self-managed row → no level disabling on any row.
        renderDialog(makeController({ grantees: [SELF_GRANTEE, OTHER_GRANTEE] }));

        expect(captured.controls.every((c) => c.disabledLevels === undefined)).toBe(true);
    });

    it("leaves other grantees' rows unconstrained (no level disabling — backend is the authority)", () => {
        // Per the design there is no frontend grant-ceiling for granting to
        // others; only the self-managed row disables levels (self-restriction).
        renderDialog(makeController({ grantees: [{ ...OTHER_GRANTEE, level: "EDIT" as const }] }));

        expect(captured.controls.at(-1)?.disabledLevels).toBeUndefined();
        expect(captured.controls.at(-1)?.disabledTooltip).toBeUndefined();
    });

    it("locks only user rows while the caller's identity is unresolved", () => {
        // A group row can never be the caller, so it stays usable.
        renderDialog(
            makeController({
                granteeControlsLocked: true,
                grantees: [
                    OTHER_GRANTEE,
                    {
                        id: "group:g1",
                        kind: "group" as const,
                        granteeRef: idRef("g1"),
                        name: "Marketing",
                        level: "SHARE" as const,
                    },
                ],
            }),
        );

        const byLevel = new Map(captured.controls.map((c) => [c.permissionLevel, c.isDisabled]));
        expect(byLevel.get("VIEW")).toBe(true); // the user row
        expect(byLevel.get("SHARE")).toBe(false); // the group row
    });

    it("disables the picks an inherited grant covers, with their own reason", () => {
        renderDialog(
            makeController({
                grantees: [
                    {
                        ...OTHER_GRANTEE,
                        level: "EDIT" as const,
                        directLevel: "VIEW" as const,
                        inheritedLevel: "EDIT" as const,
                    },
                ],
            }),
        );

        const controls = captured.controls.at(-1)!;
        // EDIT is displayed so it stays enabled; SHARE and VIEW cannot move anything.
        expect(controls.disabledLevels?.slice().sort()).toEqual(["SHARE", "VIEW"]);
        expect(controls.disabledTooltip).toBeUndefined(); // not the self row
        expect(controls.disabledLevelTooltips?.SHARE).toMatch(/inherited/);
        expect(controls.disabledLevelTooltips?.VIEW).toMatch(/inherited/);
    });

    it("disables levels the caller may not grant, in the rows and in the add step", () => {
        // Reported case: a caller holding "Can view & share" was offered "Can edit &
        // share" for someone else, and the server refused the write.
        renderDialog(
            makeController({
                grantees: [OTHER_GRANTEE, { ...SELF_GRANTEE, level: "SHARE" as const }],
                grantableDisabledLevels: ["EDIT"],
                subview: "addGrantee",
                pendingGrantees: [
                    { id: "user:u9", ref: idRef("u9"), kind: "user", name: "Jane", permissionLevel: "VIEW" },
                ],
            }),
        );

        expect(captured.addGrantee.at(-1)?.disabledLevels).toEqual(["EDIT"]);
        expect(captured.addGrantee.at(-1)?.disabledTooltip).toMatch(/higher than your own/i);
        // Other grantees' rows carry the same limit, with the same reason.
        const other = captured.controls.find((c) => c.permissionLevel === "VIEW");
        expect(other?.disabledLevels).toContain("EDIT");
        expect(other?.disabledLevelTooltips?.EDIT).toMatch(/higher than your own/i);
    });

    it("caps the workspace rule at the caller's own level too", () => {
        renderDialog(
            makeController({
                grantees: [],
                generalAccess: "WORKSPACE",
                workspaceLevel: "VIEW",
                grantableDisabledLevels: ["EDIT"],
                // What the controller derives for the rule from the same limit.
                workspaceDisabledLevels: ["EDIT"],
            }),
        );

        const rule = captured.controls.at(-1)!;
        expect(rule.disabledLevels).toContain("EDIT");
        expect(rule.disabledLevelTooltips?.EDIT).toMatch(/higher than your own/i);
    });

    it("disables nothing when the caller's own level is unknown", () => {
        // No own row means the access may come from a group, which the list does not
        // report. Capping then would block a real holder, so the backend decides.
        renderDialog(makeController({ grantees: [OTHER_GRANTEE], grantableDisabledLevels: undefined }));

        expect(captured.controls.at(-1)?.disabledLevels).toBeUndefined();
    });

    it("locks a user row whose grant is above the caller's own level", () => {
        // The server refuses changing or removing a grant above the caller's level.
        renderDialog(
            makeController({
                grantees: [{ ...OTHER_GRANTEE, level: "EDIT" as const, directLevel: "EDIT" as const }],
                callerLevel: "SHARE",
            }),
        );

        const row = captured.controls.at(-1)!;
        expect(row.disabledLevels).toEqual(["EDIT", "SHARE", "VIEW"]);
        expect(row.disabledLevelTooltips?.VIEW).toMatch(/users with higher permissions than you have/i);
        expect(row.isRemoveDisabled).toBe(true);
        expect(row.removeDisabledTooltip).toMatch(/users with higher permissions than you have/i);
    });

    it("words the lock for a group row as a group", () => {
        renderDialog(
            makeController({
                grantees: [
                    {
                        id: "group:g1",
                        kind: "group" as const,
                        granteeRef: idRef("g1"),
                        name: "Marketing",
                        level: "EDIT" as const,
                        directLevel: "EDIT" as const,
                    },
                ],
                callerLevel: "SHARE",
            }),
        );

        expect(captured.controls.at(-1)?.removeDisabledTooltip).toMatch(/groups with higher permissions/i);
    });

    it("offers no label scope on a row above the caller's own level", () => {
        const label = {
            ref: idRef("lbl.name"),
            id: "lbl.name",
            title: "Name",
            isPrimary: false,
            isDefault: true,
        };
        renderDialog(
            makeController({
                grantees: [
                    { ...OTHER_GRANTEE, level: "EDIT" as const, directLevel: "EDIT" as const },
                    {
                        ...OTHER_GRANTEE,
                        id: "user:u2",
                        level: "SHARE" as const,
                        directLevel: "SHARE" as const,
                    },
                ],
                callerLevel: "SHARE",
                labels: [label],
            }),
        );

        const [above, atCaller] = captured.controls.slice(-2);
        expect(above.labels).toEqual([]);
        expect(atCaller.labels).toHaveLength(1);
    });

    it("keeps a row at the caller's own level editable and removable", () => {
        renderDialog(
            makeController({
                grantees: [{ ...OTHER_GRANTEE, level: "SHARE" as const, directLevel: "SHARE" as const }],
                callerLevel: "SHARE",
                grantableDisabledLevels: ["EDIT"],
            }),
        );

        const row = captured.controls.at(-1)!;
        expect(row.disabledLevels).toEqual(["EDIT"]);
        expect(row.isRemoveDisabled).toBe(false);
    });

    it("keeps lowering enabled while the direct grant sits above what is inherited", () => {
        renderDialog(
            makeController({
                grantees: [
                    {
                        ...OTHER_GRANTEE,
                        level: "EDIT" as const,
                        directLevel: "EDIT" as const,
                        inheritedLevel: "SHARE" as const,
                    },
                ],
            }),
        );

        // Both lower picks still move the effective level (EDIT drops to SHARE).
        expect(captured.controls.at(-1)?.disabledLevels).toBeUndefined();
    });

    it("confirms before lowering the signed-in user's own level, then commits", () => {
        const controller = makeController({
            grantees: [{ ...SELF_GRANTEE, level: "SHARE" as const }],
            selfManagedGranteeId: SELF_GRANTEE.id,
        });
        renderDialog(controller);
        expect(openRowConfirm()).toBeUndefined();

        const controls = captured.controls.at(-1)!;
        act(() => {
            controls.onPermissionChange!("VIEW");
        });

        expect(openRowConfirm()).toMatchObject({
            title: SELF_RESTRICT_TITLE,
            description: SELF_RESTRICT_WARNING,
        });
        expect(controller.actions.changePermissionLevel).not.toHaveBeenCalled();

        act(() => {
            rowConfirm().onConfirm();
        });
        expect(controller.actions.changePermissionLevel).toHaveBeenCalledWith("user:self", "VIEW");
        expect(openRowConfirm()).toBeUndefined();
    });

    it("raises the signed-in user's own level without the restriction confirm", () => {
        // A group can give the caller more than their own row, so raising the row is allowed.
        const controller = makeController({
            grantees: [{ ...SELF_GRANTEE, level: "SHARE" as const, directLevel: "SHARE" as const }],
            selfManagedGranteeId: SELF_GRANTEE.id,
            selfManagedDisabledLevels: [],
            callerLevel: "EDIT",
        });
        renderDialog(controller);

        act(() => {
            captured.controls.at(-1)!.onPermissionChange!("EDIT");
        });

        expect(openRowConfirm()).toBeUndefined();
        expect(controller.actions.changePermissionLevel).toHaveBeenCalledWith("user:self", "EDIT");
    });

    it("stages no self-restrict confirm for a pick an inherited floor makes a no-op", () => {
        // Own grant VIEW under an inherited EDIT: the row displays EDIT, and no pick can
        // lower what the user effectively holds. Comparing the pick against the DISPLAYED
        // level opened "Restrict your access?" anyway, and the controller then refused the
        // write — the user confirmed a restriction that never happened.
        const controller = makeController({
            grantees: [
                {
                    ...SELF_GRANTEE,
                    level: "EDIT" as const,
                    directLevel: "VIEW" as const,
                    inheritedLevel: "EDIT" as const,
                },
            ],
            selfManagedGranteeId: SELF_GRANTEE.id,
        });
        renderDialog(controller);
        const controls = captured.controls.at(-1)!;

        // Neither a "lower" pick nor the weakest one can move the effective level.
        for (const level of ["SHARE", "VIEW"] as const) {
            act(() => {
                controls.onPermissionChange!(level);
            });
            expect(openRowConfirm()).toBeUndefined();
        }
        expect(controller.actions.changePermissionLevel).not.toHaveBeenCalled();
    });

    it("still confirms a self-restriction that does move the effective level", () => {
        // Own grant EDIT under an inherited SHARE: dropping to VIEW lowers the effective
        // level from EDIT to SHARE, so it is a real restriction and must be confirmed.
        const controller = makeController({
            grantees: [
                {
                    ...SELF_GRANTEE,
                    level: "EDIT" as const,
                    directLevel: "EDIT" as const,
                    inheritedLevel: "SHARE" as const,
                },
            ],
            selfManagedGranteeId: SELF_GRANTEE.id,
        });
        renderDialog(controller);

        act(() => {
            captured.controls.at(-1)!.onPermissionChange!("VIEW");
        });
        expect(openRowConfirm()?.title).toBe(SELF_RESTRICT_TITLE);
        act(() => {
            rowConfirm().onConfirm();
        });
        expect(controller.actions.changePermissionLevel).toHaveBeenCalledWith("user:self", "VIEW");
    });

    it("discards the staged self-restriction on cancel", () => {
        const controller = makeController({
            grantees: [{ ...SELF_GRANTEE, level: "SHARE" as const }],
            selfManagedGranteeId: SELF_GRANTEE.id,
        });
        renderDialog(controller);

        const controls = captured.controls.at(-1)!;
        act(() => {
            controls.onPermissionChange!("VIEW");
        });
        act(() => {
            rowConfirm().onCancel();
        });

        expect(openRowConfirm()).toBeUndefined();
        expect(controller.actions.changePermissionLevel).not.toHaveBeenCalled();
    });
});

describe("ObjectShareDialog remove access", () => {
    const OTHER_ROW = { ...OTHER_GRANTEE, directLevel: "VIEW" as const };
    const SELF_ROW = { ...SELF_GRANTEE, directLevel: "VIEW" as const };

    // Skips the workspace row, which has no remove.
    const removeRow = () => {
        const controls = captured.controls.filter((c) => c.onRemoveAccess).at(-1);
        expect(controls?.isRemoveDisabled).toBe(false);
        act(() => {
            controls?.onRemoveAccess?.();
        });
    };

    it("confirms removing another grantee before writing, naming who loses access", () => {
        const controller = makeController({ grantees: [OTHER_ROW] });
        renderDialog(controller);

        removeRow();

        expect(openRowConfirm()).toMatchObject({
            title: "Remove access?",
            description: "Jane Good will lose access to this object.",
        });
        expect(controller.actions.removeGrantee).not.toHaveBeenCalled();
        act(() => {
            rowConfirm().onConfirm();
        });
        expect(controller.actions.removeGrantee).toHaveBeenCalledWith("user:u1");
        expect(openRowConfirm()).toBeUndefined();
    });

    it("keeps the grantee when the confirm is cancelled", () => {
        const controller = makeController({ grantees: [OTHER_ROW] });
        renderDialog(controller);

        removeRow();
        act(() => {
            rowConfirm().onCancel();
        });

        expect(openRowConfirm()).toBeUndefined();
        expect(controller.actions.removeGrantee).not.toHaveBeenCalled();
    });

    // Which row gets which kind is covered in removeAccessConfirm.test.ts; this checks each kind's copy.
    it.each([
        {
            kind: "inheritedStays",
            state: { grantees: [{ ...OTHER_ROW, inheritedLevel: "VIEW" }] },
            title: "Remove access?",
            description:
                "This removes the individual grant. Access inherited from the parent workspace stays active.",
        },
        {
            kind: "workspaceStays",
            state: { grantees: [OTHER_ROW], generalAccess: "WORKSPACE" },
            title: "Remove access?",
            description: "This removes the individual grant. Access for all workspace members stays active.",
        },
        {
            kind: "selfLoseAccess",
            state: { grantees: [SELF_ROW], selfManagedGranteeId: SELF_ROW.id },
            title: "Remove your access?",
            description:
                "You will lose access to this object. You cannot find it again unless someone shares it with you.",
        },
        {
            kind: "selfLoseEditAccess",
            state: {
                grantees: [{ ...SELF_ROW, level: "EDIT", directLevel: "EDIT" }],
                selfManagedGranteeId: SELF_ROW.id,
            },
            title: "Remove your access?",
            description:
                "You will lose access to this object. You cannot find it again unless someone shares it with you. You cannot edit or delete this object.",
        },
        {
            kind: "selfRestrict",
            state: {
                grantees: [{ ...SELF_ROW, level: "EDIT", directLevel: "EDIT", inheritedLevel: "VIEW" }],
                selfManagedGranteeId: SELF_ROW.id,
            },
            title: SELF_RESTRICT_TITLE,
            description: SELF_RESTRICT_WARNING,
        },
    ] satisfies Array<{
        kind: RowConfirmKind;
        state: Partial<IObjectShareControllerState>;
        title: string;
        description: string;
    }>)("words the $kind confirm", ({ state, title, description }) => {
        renderDialog(makeController(state));

        removeRow();

        expect(openRowConfirm()).toMatchObject({ title, description });
    });

    it("keeps the open confirm worded as staged when the caller's access facts arrive", () => {
        // Remove was clicked before the workspace permissions said the caller is a manager.
        const { rerenderWith } = renderDialog(
            makeController({ grantees: [SELF_ROW], selfManagedGranteeId: SELF_ROW.id }),
        );

        removeRow();
        const manager = makeController({
            grantees: [SELF_ROW],
            selfManagedGranteeId: undefined,
            roleAccess: "workspaceManager",
        });
        rerenderWith(manager);

        expect(openRowConfirm()?.title).toBe("Remove your access?");
        act(() => {
            rowConfirm().onConfirm();
        });
        expect(manager.actions.removeGrantee).toHaveBeenCalledWith("user:self");
    });

    it("removes a workspace manager's own row at once, the role keeps their access", () => {
        const controller = makeController({
            grantees: [SELF_ROW],
            selfManagedGranteeId: undefined,
            roleAccess: "workspaceManager",
        });
        renderDialog(controller);

        removeRow();

        expect(openRowConfirm()).toBeUndefined();
        expect(controller.actions.removeGrantee).toHaveBeenCalledWith("user:self");
    });

    it("removes a draft row at once, nobody holds that access yet", () => {
        const controller = makeController(
            { grantees: [OTHER_ROW] },
            { granteeEdits: {}, ruleEdit: undefined },
        );
        renderDialog(controller, undefined, { target: undefined, draft: true, onDraftChange: noop });

        removeRow();

        expect(openRowConfirm()).toBeUndefined();
        expect(controller.actions.removeGrantee).toHaveBeenCalledWith("user:u1");
    });
});

describe("ObjectShareDialog administrator note", () => {
    // WHEN the note applies is the controller's concern (see the classification tests on
    // useObjectShareController) — these only cover rendering the classification.
    it("renders the administrator note instead of a synthesized grantee row", () => {
        renderDialog(makeController({ grantees: [], roleAccess: "workspaceManager" }));

        expect(captured.rows).toEqual([]);
        expect(captured.notes.at(-1)).toContain(
            "You and other administrators have full access to all objects.",
        );
    });

    it("renders no note when the controller does not classify the caller as administrator", () => {
        renderDialog(makeController({ grantees: [], roleAccess: undefined }));

        expect(captured.rows).toEqual([]);
        expect(captured.notes.at(-1)).toBeUndefined();
    });

    it("keeps the note above added grantees rather than replacing it", () => {
        // The note reflects the caller's role, not the empty state of the list.
        renderDialog(makeController({ grantees: [OTHER_GRANTEE], roleAccess: "workspaceManager" }));

        expect(captured.rows.map((r) => r.id)).toEqual(["user:u1"]);
        expect(captured.notes.at(-1)).toContain("full access to all objects.");
    });
});

describe("ObjectShareDialog heading", () => {
    it("names the shared object's type rather than the object", () => {
        renderDialog(makeController({}));

        expect(captured.titles.at(-1)).toBe("Share label");
    });

    it("words the heading by the kind of the shared object", () => {
        renderDialog(makeController({}), undefined, {
            target: { kind: "measure", ref: idRef("metric.revenue", "measure") },
        });

        expect(captured.titles.at(-1)).toBe("Share metric");
    });

    it("falls back to the generic heading while drafting, where no target exists yet", () => {
        renderDialog(makeController({}), undefined, {
            target: undefined,
            draft: true,
            onDraftChange: () => {},
        });

        expect(captured.titles.at(-1)).toBe("Share object");
    });
});

describe("ObjectShareDialog empty grantee list", () => {
    it("offers a placeholder for the empty grantee list", () => {
        renderDialog(makeController({ grantees: [] }));

        expect(captured.emptyMessages.at(-1)).toContain("Object has not been shared with anyone.");
        expect(captured.emptyMessages.at(-1)).toContain("Add users or user groups.");
    });
});

describe("ObjectShareDialog sole-row identity guard", () => {
    it("disables grantee-row controls while the controller reports them locked", () => {
        // An unidentified sole row may be the caller's own grant — mutating it
        // would bypass the self-restriction confirm.
        renderDialog(
            makeController({
                grantees: [{ ...SELF_GRANTEE, isSelf: undefined }],
                granteeControlsLocked: true,
            }),
        );

        expect(captured.controls.at(-1)?.isDisabled).toBe(true);
        // Locked, but not self-managed — no self-restrict level disabling.
        expect(captured.controls.at(-1)?.disabledLevels).toBeUndefined();
    });

    it("leaves grantee-row controls enabled when not locked", () => {
        renderDialog(
            makeController({
                grantees: [SELF_GRANTEE, OTHER_GRANTEE],
            }),
        );

        expect(captured.controls.every((c) => !c.isDisabled)).toBe(true);
    });
});

describe("ObjectShareDialog summary synchronization", () => {
    it("emits onSummaryChange when the displayed access changes", () => {
        const summaryA = {
            generalAccess: "RESTRICTED" as const,
            workspaceLevel: "VIEW" as const,
            granteeCount: 1,
            selfIsGrantee: false,
        };
        const summaryB = {
            generalAccess: "RESTRICTED" as const,
            workspaceLevel: "VIEW" as const,
            granteeCount: 2,
            selfIsGrantee: false,
        };
        const onSummaryChange = vi.fn();
        const controller = makeController({ summary: summaryA });
        injected.controller = controller;
        const view = () => (
            <IntlProvider locale="en-US" messages={MESSAGES}>
                <BackendProvider backend={dummyBackendEmptyData()}>
                    <WorkspaceProvider workspace="ws">
                        <ObjectShareDialog
                            target={TARGET}
                            objectTitle="Country"
                            isOpen
                            onClose={noop}
                            onSummaryChange={onSummaryChange}
                        />
                    </WorkspaceProvider>
                </BackendProvider>
            </IntlProvider>
        );
        const { rerender } = render(view());
        expect(onSummaryChange).toHaveBeenLastCalledWith(summaryA);

        // A summary-affecting mutation produces a new summary → one more emission.
        injected.controller = makeController({ summary: summaryB });
        rerender(view());
        expect(onSummaryChange).toHaveBeenLastCalledWith(summaryB);
        expect(onSummaryChange).toHaveBeenCalledTimes(2);
    });

    it("does not emit before the access list has loaded", () => {
        const onSummaryChange = vi.fn();
        renderDialog(makeController({ status: "loading", summary: undefined }), onSummaryChange);
        expect(onSummaryChange).not.toHaveBeenCalled();
    });
});

describe("ObjectShareDialog draft handover", () => {
    const DRAFT: IObjectShareDraft = {
        granteeEdits: { "user.jane": { kind: "level", level: "VIEW", pending: false } },
        ruleEdit: undefined,
    };

    it("hands the draft over as the session ends, not while it runs", () => {
        const onDraftChange = vi.fn();
        const onClose = vi.fn();
        renderDialog(makeController({}, DRAFT), undefined, {
            target: undefined,
            draft: true,
            onDraftChange,
            onClose,
        });

        expect(onDraftChange).not.toHaveBeenCalled();

        act(() => captured.close.at(-1)!());
        expect(onDraftChange).toHaveBeenCalledTimes(1);
        expect(onDraftChange).toHaveBeenCalledWith(DRAFT);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("closes without a draft outside draft mode", () => {
        const onDraftChange = vi.fn();
        const onClose = vi.fn();
        renderDialog(makeController({}), undefined, { onDraftChange, onClose });

        act(() => captured.close.at(-1)!());
        expect(onDraftChange).not.toHaveBeenCalled();
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

describe("ObjectShareDialog draft guards", () => {
    it("refuses a draft with nowhere to report it", () => {
        expect(() => renderDialog(makeController({}), undefined, { draft: true, target: undefined })).toThrow(
            /requires `onDraftChange`/,
        );
    });

    it("refuses a draft against an existing object", () => {
        expect(() =>
            renderDialog(makeController({}), undefined, { draft: true, onDraftChange: () => {} }),
        ).toThrow(/cannot be combined with a `target`/);
    });
});

describe("ObjectShareDialog visualization manager access", () => {
    const COVERED_TOOLTIP = MESSAGES["objectShare.grantee.coveredByWorkspacePermission"];

    it("explains the access with a note", () => {
        renderDialog(makeController({ roleAccess: "visualizationManager" }));

        expect(captured.notes.at(-1)).toBe(
            "Note: You can edit and share any visualization in this workspace.",
        );
    });

    it("keeps the caller's own row at Can edit & share, with lower levels and removal locked", () => {
        renderDialog(
            makeController({
                roleAccess: "visualizationManager",
                roleLockedGranteeId: SELF_GRANTEE.id,
                grantees: [{ ...SELF_GRANTEE, level: "EDIT" as const, directLevel: "VIEW" as const }],
            }),
        );

        const row = captured.controls.at(-1);
        expect(row?.disabledLevels).toEqual(["SHARE", "VIEW"]);
        expect(row?.disabledLevelTooltips?.SHARE).toBe(COVERED_TOOLTIP);
        expect(row?.disabledLevelTooltips?.VIEW).toBe(COVERED_TOOLTIP);
        expect(row?.isRemoveDisabled).toBe(true);
        expect(row?.removeDisabledTooltip).toBe(COVERED_TOOLTIP);
    });

    it("leaves other rows as they are", () => {
        renderDialog(
            makeController({
                roleAccess: "visualizationManager",
                grantees: [{ ...OTHER_GRANTEE, directLevel: "VIEW" as const }],
            }),
        );

        const row = captured.controls.at(-1);
        expect(row?.disabledLevels).toBeUndefined();
        expect(row?.isRemoveDisabled).toBe(false);
    });
});

describe("ObjectShareDialog sole editor", () => {
    const SOLE_EDITOR_TOOLTIP = MESSAGES["objectShare.grantee.soleEditor"];
    const OWN_EDIT = { ...SELF_GRANTEE, level: "EDIT" as const, directLevel: "EDIT" as const };

    it("locks lowering and removing the caller's own row, with the reason", () => {
        renderDialog(
            makeController({
                soleEditorGranteeId: OWN_EDIT.id,
                selfManagedGranteeId: OWN_EDIT.id,
                grantees: [OWN_EDIT],
            }),
        );

        const row = captured.controls.at(-1);
        expect(row?.disabledLevels).toEqual(["SHARE", "VIEW"]);
        expect(row?.disabledLevelTooltips?.SHARE).toBe(SOLE_EDITOR_TOOLTIP);
        expect(row?.disabledLevelTooltips?.VIEW).toBe(SOLE_EDITOR_TOOLTIP);
        expect(row?.isRemoveDisabled).toBe(true);
        expect(row?.removeDisabledTooltip).toBe(SOLE_EDITOR_TOOLTIP);
    });

    it("leaves the caller's own row open when it is not the sole editor", () => {
        renderDialog(makeController({ selfManagedGranteeId: OWN_EDIT.id, grantees: [OWN_EDIT] }));

        const row = captured.controls.at(-1);
        expect(row?.disabledLevels).toBeUndefined();
        expect(row?.isRemoveDisabled).toBe(false);
    });

    it("keeps the visualization manager reason when both apply", () => {
        renderDialog(
            makeController({
                roleAccess: "visualizationManager",
                roleLockedGranteeId: OWN_EDIT.id,
                soleEditorGranteeId: OWN_EDIT.id,
                grantees: [OWN_EDIT],
            }),
        );

        expect(captured.controls.at(-1)?.removeDisabledTooltip).toBe(
            MESSAGES["objectShare.grantee.coveredByWorkspacePermission"],
        );
    });
});
