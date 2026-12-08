// (C) 2026 GoodData Corporation

import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";
import { type ValidationError } from "yup";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "../../translations/translations.js";

import { getMetricValidationSchema } from "./validationSchema.js";

const intl = createIntl({ locale: DEFAULT_LANGUAGE, messages: DEFAULT_MESSAGES[DEFAULT_LANGUAGE] });

const baseValues = {
    id: "",
    prefix: "",
    title: "売上合計",
    description: "",
    expression: "SELECT 1",
    format: "",
};

function validate(values: Record<string, unknown>): ValidationError[] {
    const schema = getMetricValidationSchema(intl, false, [], { current: undefined, parents: [] });
    try {
        schema.validateSync(values, { abortEarly: false });
        return [];
    } catch (e) {
        return (e as ValidationError).inner;
    }
}

describe("getMetricValidationSchema id", () => {
    it("reports an empty id when the title gives no id (Japanese-only title)", () => {
        const idErrors = validate(baseValues).filter((e) => e.path === "id");

        expect(idErrors.map((e) => e.message)).toEqual(["ID is required."]);
    });

    it("accepts a typed id for a Japanese-only title", () => {
        const idErrors = validate({ ...baseValues, id: "sales_total" }).filter((e) => e.path === "id");

        expect(idErrors).toEqual([]);
    });

    it("accepts an empty id when the title gives an id (Latin title)", () => {
        const idErrors = validate({ ...baseValues, title: "Revenue Total" }).filter((e) => e.path === "id");

        expect(idErrors).toEqual([]);
    });
});
