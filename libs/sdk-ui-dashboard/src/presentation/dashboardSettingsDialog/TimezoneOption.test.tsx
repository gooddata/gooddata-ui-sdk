// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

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
});
