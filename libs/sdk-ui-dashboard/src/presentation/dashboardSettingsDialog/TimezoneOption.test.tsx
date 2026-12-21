// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "@gooddata/sdk-ui-kit";

import { render } from "../../../test/render.js";

import { TimezoneOption } from "./TimezoneOption.js";

const requiredProps = {
    label: "Label",
    tooltip: "Tooltip",
    timezoneConfig: undefined,
    onChange: () => {},
} satisfies ComponentProps<typeof TimezoneOption>;

describe("TimezoneOption", () => {
    it("should name the time zone button by its label and the selected time zone", () => {
        render(
            <TimezoneOption
                {...requiredProps}
                label="Dashboard time zone"
                timezoneConfig={{ timezoneId: "Europe/Prague" }}
            />,
        );

        expect(screen.getByRole("button", { name: "Dashboard time zone Prague" })).toBeVisible();
    });

    it("should not submit the surrounding dialog when Enter is pressed in the time zone search", async () => {
        const onSubmit = vi.fn();
        const { user } = render(
            <ConfirmDialog
                onSubmit={onSubmit}
                onCancel={vi.fn()}
                headline="Settings"
                submitButtonText="Apply"
                cancelButtonText="Cancel"
            >
                <TimezoneOption {...requiredProps} timezoneConfig={{ timezoneId: "Europe/Prague" }} />
            </ConfirmDialog>,
        );

        await user.click(await screen.findByRole("button", { name: /Label/ }));
        await user.type(await screen.findByRole("textbox"), "Tokyo");
        await user.keyboard("{Enter}");

        expect(onSubmit).not.toHaveBeenCalled();
    });
});
