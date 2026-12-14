// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type INotification } from "@gooddata/sdk-model";

import { IntlWrapper } from "../localization/IntlWrapper.js";

import { DefaultNotificationsList } from "./DefaultNotificationsList.js";

function Empty() {
    return null;
}

describe("DefaultNotificationsList", () => {
    it("should expose one named list with a list item per notification", () => {
        const notifications = [{ id: "n1" }, { id: "n2" }] as unknown as INotification[];

        render(
            <IntlWrapper locale="en-US">
                <DefaultNotificationsList
                    Notification={({ notification }) => <span role="listitem">{notification.id}</span>}
                    NotificationsListEmptyState={Empty}
                    NotificationsListErrorState={Empty}
                    NotificationSkeletonItem={Empty}
                    activeView="unread"
                    status="success"
                    activeNotifications={notifications}
                    markNotificationAsRead={vi.fn()}
                    hasNextPage={false}
                    loadNextPage={vi.fn()}
                    itemHeight={52}
                    itemsGap={10}
                    itemPadding={15}
                    skeletonItemsCount={0}
                    maxListHeight={500}
                    closeNotificationsPanel={vi.fn()}
                />
            </IntlWrapper>,
        );

        expect(screen.getAllByRole("list")).toHaveLength(1);
        expect(screen.getByRole("list", { name: "Notifications" })).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
    });
});
