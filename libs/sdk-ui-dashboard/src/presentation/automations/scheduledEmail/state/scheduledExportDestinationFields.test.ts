// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type INotificationChannelIdentifier } from "@gooddata/sdk-model";

import { sortNotificationChannelsByTitle } from "../../../../model/store/notificationChannels/notificationChannelTitle.js";

import { getDefaultNotificationChannelId } from "./scheduledExportDestinationFields.js";

function channel(
    id: string,
    title: string | undefined,
    destinationType: INotificationChannelIdentifier["destinationType"] = "smtp",
): INotificationChannelIdentifier {
    return { type: "notificationChannel", id, title, destinationType };
}

describe("the destination a new schedule starts on", () => {
    it("is the first one by title when every destination takes recipients", () => {
        const apiOrder = [
            channel("c1", "Zebra exports"),
            channel("c2", "alpha exports"),
            channel("c3", "Beta exports"),
        ];

        expect(getDefaultNotificationChannelId(sortNotificationChannelsByTitle(apiOrder))).toBe("c2");
    });

    it("skips an Amazon S3 destination that sorts earlier, because it takes no recipients", () => {
        const apiOrder = [
            channel("c1", "Zebra exports"),
            channel("c2", "Alpha exports", "s3"),
            channel("c3", "Beta exports"),
        ];

        expect(getDefaultNotificationChannelId(sortNotificationChannelsByTitle(apiOrder))).toBe("c3");
    });

    it("is the first one by title when every destination is Amazon S3", () => {
        const apiOrder = [channel("c1", "Zebra bucket", "s3"), channel("c2", "Alpha bucket", "s3")];

        expect(getDefaultNotificationChannelId(sortNotificationChannelsByTitle(apiOrder))).toBe("c2");
    });

    it("is nothing when there is no destination at all", () => {
        expect(getDefaultNotificationChannelId([])).toBeUndefined();
    });
});
