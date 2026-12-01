// (C) 2026 GoodData Corporation

import { type RefObject } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type FormProviderComponent, FormProvider as UntypedFormProvider } from "./Form.js";
import { useFormField } from "./useFormField.js";
import { useFormStatus } from "./useFormStatus.js";

type Data = { title: string; expression: string };

const FormProvider = UntypedFormProvider as unknown as FormProviderComponent<Data, unknown>;

function Field({ field }: { field: keyof Data }) {
    const { element, value } = useFormField<string, Data>(field);
    const { isReadOnly } = useFormStatus<Data, unknown>();

    return (
        <input
            ref={element as RefObject<HTMLInputElement>}
            aria-label={field}
            value={value}
            readOnly={isReadOnly}
            onChange={() => {}}
        />
    );
}

function renderForm({ editable = true, locked = false }: { editable?: boolean; locked?: boolean } = {}) {
    const data: Data = { title: "Revenue", expression: "SELECT 1" };

    render(
        <FormProvider
            data={data}
            initialFocus="expression"
            editable={editable}
            locked={locked}
            onSave={() => Promise.resolve()}
            onSaveAs={() => Promise.resolve()}
            onClose={() => {}}
        >
            <Field field="title" />
            <Field field="expression" />
        </FormProvider>,
    );
}

describe("FormProvider initial focus", () => {
    it("moves the focus to the initial field of an editable form", async () => {
        renderForm();

        await waitFor(() => expect(screen.getByLabelText("expression")).toHaveFocus());
    });

    // an inherited or locked metric opens read-only, and its dialog still has to take the focus
    it.each([{ editable: false }, { locked: true }])(
        "moves the focus to the initial field of a read-only form (%j)",
        async (props) => {
            renderForm(props);

            await waitFor(() => expect(screen.getByLabelText("expression")).toHaveFocus());
            expect(screen.getByLabelText("expression")).toHaveAttribute("readonly");
        },
    );
});
