// (C) 2026 GoodData Corporation

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { render } from "../../../../../../test/render.js";
import { type IScheduledEmailDialogTimezoneProps } from "../../types.js";

import { DefaultScheduledEmailDialogTimezone } from "./DefaultScheduledEmailDialogTimezone.js";

const requiredProps = {
    isWidget: false,
    selection: { id: undefined, shouldSave: false },
    defaultResolvedTimezone: undefined,
    onTimezoneChange: () => {},
} satisfies IScheduledEmailDialogTimezoneProps;

describe("DefaultScheduledEmailDialogTimezone", () => {
    it("should name the time zone button by its label and the selected time zone", () => {
        render(
            <DefaultScheduledEmailDialogTimezone
                {...requiredProps}
                selection={{ ...requiredProps.selection, id: "Europe/Prague" }}
            />,
        );

        expect(screen.getByRole("button", { name: "Time zone Prague" })).toBeVisible();
    });

    it("should name the list of time zones by its label", async () => {
        const { user } = render(
            <DefaultScheduledEmailDialogTimezone
                {...requiredProps}
                selection={{ ...requiredProps.selection, id: "Europe/Prague" }}
            />,
        );

        await user.click(screen.getByRole("button", { name: /Time zone/ }));

        expect(await screen.findByRole("listbox", { name: "Time zone" })).toBeVisible();
    });
});
