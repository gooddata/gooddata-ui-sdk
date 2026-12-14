// (C) 2024-2026 GoodData Corporation

import { type ComponentType } from "react";

import { defineMessages, useIntl } from "react-intl";

import { type INotification } from "@gooddata/sdk-model";
import { type GoodDataSdkError, type UseCancelablePromiseStatus } from "@gooddata/sdk-ui";
import { UiPagedVirtualList, useElementSize } from "@gooddata/sdk-ui-kit";

import { bem } from "../bem.js";
import { type INotificationComponentProps } from "../Notification/DefaultNotification.js";
import { type INotificationsPanelView } from "../types.js";

import { type INotificationsListEmptyStateComponentProps } from "./DefaultNotificationsListEmptyState.js";
import { type INotificationsListErrorStateComponentProps } from "./DefaultNotificationsListErrorState.js";
import { type INotificationSkeletonItemComponentProps } from "./DefaultSkeletonItem.js";

const { b } = bem("gd-ui-ext-notifications-list");

/**
 * Props for the NotificationsList component.
 *
 * @public
 */
export interface INotificationsListComponentProps {
    /**
     * Component to render when the notifications list is empty.
     */
    NotificationsListEmptyState: ComponentType<INotificationsListEmptyStateComponentProps>;

    /**
     * Component to render when the notifications list is in error state.
     */
    NotificationsListErrorState: ComponentType<INotificationsListErrorStateComponentProps>;

    /**
     * Component to render each notification.
     */
    Notification: ComponentType<INotificationComponentProps>;

    /**
     * Component to render each skeleton item.
     */
    NotificationSkeletonItem: ComponentType<INotificationSkeletonItemComponentProps>;

    /**
     * Active view of the notifications list.
     */
    activeView: INotificationsPanelView;

    /**
     * Status of the notifications list.
     */
    status: UseCancelablePromiseStatus;

    /**
     * Error to display.
     */
    error?: GoodDataSdkError;

    /**
     * Loaded notifications relevant to the active view.
     */
    activeNotifications?: INotification[];

    /**
     * Callback function to mark notification as read.
     */
    markNotificationAsRead: (notificationId: string) => Promise<void>;

    /**
     * Callback function to handle notification click.
     */
    onNotificationClick?: (notification: INotification) => void;

    /**
     * Whether there is a next page of notifications.
     */
    hasNextPage: boolean;

    /**
     * Load next page of notifications.
     */
    loadNextPage: () => void;

    /**
     * Height of the notification item in pixels.
     */
    itemHeight: number;

    /**
     * Gap between notification items in pixels.
     */
    itemsGap: number;

    /**
     * Padding of the notification item (from left/right) in pixels.
     */
    itemPadding: number;

    /**
     * Number of skeleton items to render when loading notifications.
     */
    skeletonItemsCount: number;

    /**
     * Maximum height of the notifications list in pixels.
     */
    maxListHeight?: number;

    /**
     * Callback function to close the notifications panel.
     */
    closeNotificationsPanel: () => void;
}

/**
 * Default implementation of the NotificationsList component.
 *
 * @public
 */
export function DefaultNotificationsList({
    Notification,
    NotificationsListEmptyState,
    NotificationsListErrorState,
    NotificationSkeletonItem,
    activeView,
    status,
    error,
    activeNotifications,
    markNotificationAsRead,
    onNotificationClick,
    hasNextPage,
    loadNextPage,
    itemHeight,
    itemsGap,
    itemPadding,
    skeletonItemsCount,
    maxListHeight = 0,
    closeNotificationsPanel,
}: INotificationsListComponentProps) {
    const isError = status === "error";
    const isEmpty = status === "success" && activeNotifications?.length === 0;
    const isLoading = status === "loading" || status === "pending";
    const isSuccess = status === "success" && (activeNotifications?.length ?? 0) > 0;

    const { height, ref } = useElementSize();

    const { formatMessage } = useIntl();

    return (
        <div
            className={b()}
            ref={(node) => {
                ref.current = node;
            }}
        >
            {isError ? <NotificationsListErrorState error={error} /> : null}
            {isEmpty ? <NotificationsListEmptyState activeView={activeView} /> : null}
            {isLoading || isSuccess ? (
                <UiPagedVirtualList
                    items={activeNotifications}
                    itemHeight={itemHeight}
                    itemsGap={itemsGap}
                    itemPadding={itemPadding}
                    skeletonItemsCount={skeletonItemsCount}
                    hasNextPage={hasNextPage}
                    hasRolelessItems
                    loadNextPage={loadNextPage}
                    isLoading={isLoading}
                    maxHeight={Math.max(maxListHeight, height, (itemHeight + itemsGap) * skeletonItemsCount)}
                    SkeletonItem={NotificationSkeletonItem}
                    listboxProps={{
                        "aria-label": formatMessage(messages.notificationsListLabel),
                    }}
                >
                    {(notification) => (
                        <Notification
                            notification={notification}
                            markNotificationAsRead={(id) => {
                                void markNotificationAsRead(id);
                            }}
                            onNotificationClick={onNotificationClick}
                            closeNotificationsPanel={closeNotificationsPanel}
                        />
                    )}
                </UiPagedVirtualList>
            ) : null}
        </div>
    );
}

const messages = defineMessages({
    notificationsListLabel: {
        id: "notifications.panel.notifications.list.label",
    },
});
