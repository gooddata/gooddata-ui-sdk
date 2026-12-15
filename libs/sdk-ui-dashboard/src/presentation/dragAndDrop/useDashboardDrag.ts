// (C) 2022-2026 GoodData Corporation

import { type ReactElement, useCallback, useEffect, useRef } from "react";

import { type ConnectDragSource, type DragSourceMonitor, useDrag } from "@evil-internetmann/react-dnd";
import { getEmptyImage } from "react-dnd-html5-backend";

import { type DraggableItem } from "./types.js";
import { useBeforeDrag } from "./useBeforeDrag.js";

type CollectedProps<TItem> = {
    isDragging: boolean;
    item: TItem;
};

function basicDragCollect<TItem>(monitor: DragSourceMonitor<TItem, void>): CollectedProps<TItem> {
    return {
        isDragging: monitor.isDragging(),
        item: monitor.getItem(),
    };
}

/**
 * Only a canDrag of boolean false removes the draggable attribute.
 */
export function useDashboardDrag<DragObject extends DraggableItem>(
    {
        dragItem,
        canDrag = true,
        hideDefaultPreview = true,
        dragEnd,
        dragStart,
    }: {
        dragItem: DragObject | (() => DragObject);
        canDrag?: boolean | ((monitor: DragSourceMonitor<DragObject, void>) => boolean);
        hideDefaultPreview?: boolean;
        dragEnd?: (item: DragObject, monitor: DragSourceMonitor<DragObject, void>) => void;
        dragStart?: (item: DragObject) => void;
    },
    deps: unknown[] = [],
) {
    const [collectedProps, dragRef, dragPreviewRef] = useDrag<
        DragObject,
        void,
        CollectedProps<DragObject | undefined>
    >(
        () => {
            const item = typeof dragItem === "function" ? dragItem() : dragItem;
            return {
                type: item.type,
                item: dragItem,
                collect: basicDragCollect,
                canDrag,
                end: dragEnd,
            };
        },

        deps,
    );

    const beforeDrag = useBeforeDrag();

    const onInternalDragStart = useCallback(
        (item: DragObject) => {
            beforeDrag();

            if (dragStart) {
                dragStart(item);
            }
        },
        [dragStart, beforeDrag],
    );

    const hasHandledStart = useRef(false);
    useEffect(() => {
        if (collectedProps.isDragging) {
            if (!hasHandledStart.current) {
                const item = typeof dragItem === "function" ? dragItem() : dragItem;
                hasHandledStart.current = true;
                onInternalDragStart(item);
            }
        } else {
            hasHandledStart.current = false;
        }
    }, [collectedProps.isDragging, onInternalDragStart, dragItem]);

    useEffect(() => {
        if (hideDefaultPreview) {
            // this is the way how to hide native drag preview, custom preview is rendered by DragLayer
            dragPreviewRef(getEmptyImage(), { captureDraggingState: false });
        }
    }, [dragPreviewRef, hideDefaultPreview]);

    const connectDragSource = useCallback<ConnectDragSource>(
        (elementOrNode, options) => {
            if (canDrag !== false) {
                return dragRef(elementOrNode, options);
            }
            dragRef(null);
            // Any draggable attribute, also "false", makes browsers expose an unnamed "group" to screen readers.
            if (elementOrNode instanceof Element) {
                elementOrNode.removeAttribute("draggable");
            }
            return elementOrNode as ReactElement | null;
        },
        [canDrag, dragRef],
    );

    return [collectedProps, connectDragSource] as [CollectedProps<DragObject>, ConnectDragSource];
}
