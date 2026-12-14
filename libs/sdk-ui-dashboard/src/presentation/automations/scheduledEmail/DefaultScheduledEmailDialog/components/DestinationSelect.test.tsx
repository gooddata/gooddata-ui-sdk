// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ValidationContextStore, createInvalidNode, useValidationContextValue } from "@gooddata/sdk-ui";
import { Button } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";

import { DestinationSelect } from "./DestinationSelect/DestinationSelect.js";

function DialogLikeValidationRoot({ children }: { children: ReactNode }) {
    const validationContextValue = useValidationContextValue(createInvalidNode({ id: "Root" }));
    return (
        <ValidationContextStore value={validationContextValue}>
            {children}
            <Button value="Create" disabled describedByFromValidation />
        </ValidationContextStore>
    );
}

const DELETED_DESTINATION_MESSAGE = "The destination was deleted. Select another one.";

function renderComponent(
    notificationChannels: { id: string; title: string }[],
    selectedItemId: string | undefined = notificationChannels[0]?.id,
    isNotificationChannelDeleted = false,
) {
    return render(
        <IntlWrapper>
            <DialogLikeValidationRoot>
                <DestinationSelect
                    notificationChannels={notificationChannels as any}
                    selectedItemId={selectedItemId}
                    isNotificationChannelDeleted={isNotificationChannelDeleted}
                    onChange={() => {}}
                />
            </DialogLikeValidationRoot>
        </IntlWrapper>,
    );
}

describe("DestinationSelect", () => {
    describe("without any destination", () => {
        it("should expose the field as a group named by the label and the warning", () => {
            renderComponent([]);

            const group = screen.getByRole("group");
            expect(group).toHaveAccessibleName("Destination No destination available.");
            expect(document.querySelector("label[for]")).toBeNull();
            expect(document.querySelector(".gd-icon-warning")).toHaveAttribute("aria-hidden", "true");
        });

        it("should link Create destination to Alerts & exports settings in a new tab", () => {
            renderComponent([]);

            const link = screen.getByRole("link", { name: "Create destination" });
            expect(link).toHaveAttribute("href", "/organization/settings/configuration/alerts-and-exports");
            expect(link).toHaveAttribute("target", "_blank");
        });

        it("should describe the disabled submit button with the warning", async () => {
            renderComponent([]);

            const submit = screen.getByRole("button", { name: "Create" });
            expect(await screen.findByText("No destination available.")).toBeInTheDocument();
            await expect.poll(() => submit).toHaveAccessibleDescription("No destination available.");
        });
    });

    describe("with a destination", () => {
        it("should keep the label bound to the select and not describe the submit button", () => {
            renderComponent([{ id: "channel", title: "Channel" }]);

            expect(screen.queryByRole("group")).toBeNull();
            expect(document.querySelector("label")).toHaveAttribute("for", "schedule.destination");
            expect(screen.getByRole("button", { name: "Create" })).not.toHaveAttribute("aria-describedby");
        });
    });

    describe("with a deleted destination", () => {
        it("should say the destination was deleted and describe the select with it", () => {
            renderComponent([{ id: "channel", title: "Channel" }], undefined, true);

            expect(screen.getByText(DELETED_DESTINATION_MESSAGE)).toBeVisible();
            expect(screen.getByRole("combobox", { name: "Destination" })).toHaveAccessibleDescription(
                DELETED_DESTINATION_MESSAGE,
            );
        });

        it("should describe the blocked submit button with the message", async () => {
            renderComponent([{ id: "channel", title: "Channel" }], undefined, true);

            const submit = screen.getByRole("button", { name: "Create" });
            await expect.poll(() => submit).toHaveAccessibleDescription(DELETED_DESTINATION_MESSAGE);
        });

        it("should keep the no-destination warning when nothing is left to select", () => {
            renderComponent([], undefined, true);

            expect(screen.getByText("No destination available.")).toBeInTheDocument();
            expect(screen.queryByText(DELETED_DESTINATION_MESSAGE)).toBeNull();
        });
    });

    describe("without a deleted destination", () => {
        it.each([
            ["an existing destination", "channel"],
            ["a destination the list does not hold", "unlisted-channel"],
            ["no destination", undefined],
        ])("should say nothing of the kind for %s", (_, selectedItemId) => {
            renderComponent([{ id: "channel", title: "Channel" }], selectedItemId);

            expect(screen.queryByText(DELETED_DESTINATION_MESSAGE)).toBeNull();
            expect(screen.getByRole("combobox", { name: "Destination" })).not.toHaveAttribute(
                "aria-describedby",
            );
            expect(screen.getByRole("button", { name: "Create" })).not.toHaveAttribute("aria-describedby");
        });
    });
});
