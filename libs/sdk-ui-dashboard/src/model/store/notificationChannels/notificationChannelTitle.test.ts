// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type INotificationChannelIdentifier } from "@gooddata/sdk-model";

import { getNotificationChannelTitle, sortNotificationChannelsByTitle } from "./notificationChannelTitle.js";

function channel(id: string, title: string | undefined): INotificationChannelIdentifier {
    return { type: "notificationChannel", id, title, destinationType: "smtp" };
}

describe("the order destinations are offered in", () => {
    it("is by title, A to Z, whatever order they arrive in", () => {
        const channels = [
            channel("c1", "Zebra exports"),
            channel("c2", "alpha exports"),
            channel("c3", "Beta exports"),
        ];

        expect(sortNotificationChannelsByTitle(channels).map((c) => c.title)).toEqual([
            "alpha exports",
            "Beta exports",
            "Zebra exports",
        ]);
    });

    it("places a destination without a title by the id the dialog shows for it", () => {
        const channels = [channel("zebra-id", undefined), channel("c1", "Alpha exports")];

        expect(sortNotificationChannelsByTitle(channels).map((c) => c.id)).toEqual(["c1", "zebra-id"]);
    });

    it("shows and places a destination with an empty title by its id", () => {
        const untitled = channel("zebra-id", "");
        const channels = [untitled, channel("c1", "Alpha exports")];

        expect(getNotificationChannelTitle(untitled)).toBe("zebra-id");
        expect(sortNotificationChannelsByTitle(channels).map((c) => c.id)).toEqual(["c1", "zebra-id"]);
    });

    it("leaves the given list alone", () => {
        const channels = [channel("c1", "Zebra exports"), channel("c2", "Alpha exports")];

        sortNotificationChannelsByTitle(channels);

        expect(channels.map((c) => c.id)).toEqual(["c1", "c2"]);
    });
});
