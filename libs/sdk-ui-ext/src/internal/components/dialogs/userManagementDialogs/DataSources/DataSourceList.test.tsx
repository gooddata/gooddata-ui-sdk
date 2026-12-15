// (C) 2026 GoodData Corporation

import { useState } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { TelemetryProvider } from "../TelemetryContext.js";
import { type IGrantedDataSource, type WorkspacePermissionSubject } from "../types.js";

import { DataSourceList } from "./DataSourceList.js";

const dataSource = (title: string): IGrantedDataSource => ({
    id: title,
    title,
    permission: "USE",
    isInherited: title.startsWith("Inherited"),
});

type RemovalOutcome = "removed" | "failed" | "inherited";

interface IHarnessProps {
    initial: string[];
    outcome?: RemovalOutcome;
    subjectType?: WorkspacePermissionSubject;
    hasControlAfterList?: boolean;
}

function Harness({
    initial,
    outcome = "removed",
    subjectType = "userGroup",
    hasControlAfterList = true,
}: IHarnessProps) {
    const [dataSources, setDataSources] = useState(initial.map(dataSource));
    const handleDelete = (removed: IGrantedDataSource) => {
        if (outcome === "removed") {
            setDataSources((current) => current.filter((item) => item.id !== removed.id));
        }
        if (outcome === "inherited") {
            setDataSources((current) =>
                current.map((item) => (item.id === removed.id ? { ...item, isInherited: true } : item)),
            );
        }
    };
    return (
        <IntlWrapper>
            <TelemetryProvider trackEvent={vi.fn()}>
                <button type="button">Outside dialog</button>
                <div role="dialog">
                    <button type="button">Close dialog</button>
                    <DataSourceList
                        dataSources={dataSources}
                        subjectType={subjectType}
                        mode="VIEW"
                        onChange={vi.fn()}
                        onDelete={handleDelete}
                    />
                    {hasControlAfterList ? <button type="button">Add data source permission</button> : null}
                </div>
                <button type="button">Outside dialog</button>
            </TelemetryProvider>
        </IntlWrapper>
    );
}

const permissionButtons = () => screen.getAllByRole("button", { name: /^Permission for .+: Use$/ });

async function removeWithKeyboard(button: HTMLElement) {
    button.focus();
    await userEvent.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu).toHaveFocus());
    await userEvent.keyboard("{End}{Enter}");
}

describe("DataSourceList permission controls", () => {
    it("names each permission control after the data source in its row", () => {
        render(<Harness initial={["Alpha", "Beta"]} />);

        expect(permissionButtons().map((button) => button.getAttribute("aria-label"))).toEqual([
            "Permission for Alpha: Use",
            "Permission for Beta: Use",
        ]);
    });
});

describe("DataSourceList focus after a permission is removed", () => {
    it("moves focus to the permission control of the next row", async () => {
        render(<Harness initial={["Alpha", "Beta", "Gamma"]} />);
        const gamma = permissionButtons()[2];

        await removeWithKeyboard(permissionButtons()[1]);

        expect(permissionButtons()).toHaveLength(2);
        expect(document.activeElement).not.toBe(document.body);
        expect(gamma).toHaveFocus();
    });

    it("moves focus to the permission control of the previous row when the last row is removed", async () => {
        render(<Harness initial={["Alpha", "Beta"]} />);
        const alpha = permissionButtons()[0];

        await removeWithKeyboard(permissionButtons()[1]);

        expect(alpha).toHaveFocus();
    });

    it("moves focus to the next permission control when the removed row stays as an inherited row", async () => {
        render(<Harness initial={["Alpha", "Beta", "Gamma"]} outcome="inherited" />);
        const gamma = permissionButtons()[2];

        await removeWithKeyboard(permissionButtons()[1]);

        expect(permissionButtons()).toHaveLength(2);
        expect(gamma).toHaveFocus();
    });

    it.each<WorkspacePermissionSubject>(["userGroup", "user"])(
        "moves focus to the control after the list when the only row is removed (%s)",
        async (subjectType) => {
            render(<Harness initial={["Alpha"]} subjectType={subjectType} />);

            await removeWithKeyboard(permissionButtons()[0]);

            expect(screen.getByRole("button", { name: "Add data source permission" })).toHaveFocus();
        },
    );

    it.each<WorkspacePermissionSubject>(["userGroup", "user"])(
        "moves focus to the control after the list when only inherited rows remain (%s)",
        async (subjectType) => {
            render(<Harness initial={["Alpha", "Inherited Beta"]} subjectType={subjectType} />);

            await removeWithKeyboard(permissionButtons()[0]);

            expect(screen.getByRole("button", { name: "Add data source permission" })).toHaveFocus();
        },
    );

    it("moves focus to the control before the list when no control follows it in the dialog", async () => {
        render(<Harness initial={["Alpha", "Inherited Beta"]} hasControlAfterList={false} />);

        await removeWithKeyboard(permissionButtons()[0]);

        expect(screen.getByRole("button", { name: "Close dialog" })).toHaveFocus();
    });

    it("never makes the list or the empty state focusable", async () => {
        render(<Harness initial={["Alpha", "Inherited Beta", "Gamma"]} />);

        await removeWithKeyboard(permissionButtons()[0]);
        await removeWithKeyboard(permissionButtons()[0]);

        expect(screen.getByRole("dialog").querySelectorAll("div[tabindex]")).toHaveLength(0);
    });

    it("keeps focus on the permission control when the row stays", async () => {
        render(<Harness initial={["Alpha", "Beta"]} outcome="failed" />);
        const beta = permissionButtons()[1];

        await removeWithKeyboard(beta);

        expect(beta).toHaveFocus();
    });
});
