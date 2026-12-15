// (C) 2026 GoodData Corporation

import { type Ref } from "react";

import { DndProvider } from "@evil-internetmann/react-dnd";
import { render, screen } from "@testing-library/react";
import { HTML5Backend } from "react-dnd-html5-backend";
import { describe, expect, it } from "vitest";

import { useDashboardDrag } from "./useDashboardDrag.js";

function DragSource({ canDrag }: { canDrag: boolean }) {
    const [, dragRef] = useDashboardDrag({ dragItem: { type: "attributeFilter-placeholder" }, canDrag }, [
        canDrag,
    ]);
    return <div data-testid="source" ref={dragRef as unknown as Ref<HTMLDivElement>} />;
}

function ConnectedDragSource({ onConnect }: { onConnect: (result: unknown) => void }) {
    const [, dragRef] = useDashboardDrag({
        dragItem: { type: "attributeFilter-placeholder" },
        canDrag: false,
    });
    return (
        <div
            data-testid="source"
            ref={(element) => {
                onConnect(dragRef(element));
            }}
        />
    );
}

function withDnd(canDrag: boolean) {
    return (
        <DndProvider backend={HTML5Backend}>
            <DragSource canDrag={canDrag} />
        </DndProvider>
    );
}

describe("useDashboardDrag", () => {
    it("makes the element draggable when dragging is allowed", () => {
        render(withDnd(true));
        expect(screen.getByTestId("source")).toHaveAttribute("draggable", "true");
    });

    it("leaves no draggable attribute when dragging is not allowed", () => {
        render(withDnd(false));
        expect(screen.getByTestId("source")).not.toHaveAttribute("draggable");
    });

    it("removes the draggable attribute when dragging stops being allowed", () => {
        const { rerender } = render(withDnd(true));
        rerender(withDnd(false));
        expect(screen.getByTestId("source")).not.toHaveAttribute("draggable");
    });

    it("makes the element draggable when dragging becomes allowed", () => {
        const { rerender } = render(withDnd(false));
        rerender(withDnd(true));
        expect(screen.getByTestId("source")).toHaveAttribute("draggable", "true");
    });

    it("returns the connected node when dragging is not allowed", () => {
        const results: unknown[] = [];
        render(
            <DndProvider backend={HTML5Backend}>
                <ConnectedDragSource onConnect={(result) => results.push(result)} />
            </DndProvider>,
        );
        expect(results[0]).toBe(screen.getByTestId("source"));
    });
});
