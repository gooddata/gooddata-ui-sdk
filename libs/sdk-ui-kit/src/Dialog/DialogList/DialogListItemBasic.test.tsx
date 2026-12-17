// (C) 2022-2026 GoodData Corporation

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DialogListItemBasic } from "./DialogListItemBasic.js";
import { type IDialogListItemComponentProps } from "./typings.js";

describe("DialogListItemBasic", () => {
    const createComponent = (props?: Partial<IDialogListItemComponentProps>) => {
        return render(<DialogListItemBasic {...(props as IDialogListItemComponentProps)} />);
    };

    it("should call onClick when clicked on item", async () => {
        const onClickMock = vi.fn();
        createComponent({
            item: { id: "id", title: "title", isClickable: true },
            onClick: onClickMock,
        });

        await userEvent.click(screen.getByText("title"));
        await waitFor(() => {
            expect(onClickMock).toHaveBeenCalledTimes(1);
        });
    });

    it("should not call onClick when clicked on disabled item", async () => {
        const onClickMock = vi.fn();
        createComponent({
            item: { id: "id", title: "title", isDisabled: true },
            onClick: onClickMock,
        });

        await userEvent.click(screen.getByText("title"));
        await waitFor(() => {
            expect(onClickMock).toHaveBeenCalledTimes(0);
        });
    });

    it("should not call onClick when clicked on item that is not clickable", async () => {
        const onClickMock = vi.fn();
        createComponent({
            item: { id: "id", title: "title", isClickable: false },
            onClick: onClickMock,
        });

        await userEvent.click(screen.getByText("title"));
        await waitFor(() => {
            expect(onClickMock).toHaveBeenCalledTimes(0);
        });
    });

    it("should call onDelete when clicked on delete icon", async () => {
        const onDeleteMock = vi.fn();
        const { container } = createComponent({ item: { id: "id", title: "title" }, onDelete: onDeleteMock });

        await userEvent.click(container.querySelector(".s-dialog-list-item-delete-icon")!);
        await waitFor(() => {
            expect(onDeleteMock).toHaveBeenCalledTimes(1);
        });
    });

    it("should not createComponent delete icon for disabled item", () => {
        const { container } = createComponent({
            item: { id: "id", title: "title", isDisabled: true },
        });

        expect(container.querySelector(".s-dialog-list-item-delete-icon")).toBeNull();
    });

    it("should not createComponent delete icon for non-deletable item", () => {
        const { container } = createComponent({
            item: { id: "id", title: "title", isDeletable: false },
        });

        expect(container.querySelector(".s-dialog-list-item-delete-icon")).toBeNull();
    });

    it("uses no role on the content and the delete icon without keyboard navigation", () => {
        const { container } = createComponent({
            item: { id: "id", title: "title" },
            onDelete: vi.fn(),
        });

        expect(screen.getByRole("listitem")).toBeInTheDocument();
        expect(container.querySelectorAll("[role]")).toHaveLength(1);
    });
});
