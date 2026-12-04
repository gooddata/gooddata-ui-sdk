// (C) 2026 GoodData Corporation

import { type IntlShape, defineMessages } from "react-intl";

import { type IGenAIContextObject } from "../../types.js";

const msgs = defineMessages({
    page: {
        id: "gd.gen-ai.context.page",
    },
    titled: {
        id: "gd.gen-ai.context.page.titled",
    },
    untitled: {
        id: "gd.gen-ai.context.page.untitled",
    },
    noTitle: {
        id: "gd.gen-ai.context.page.noTitle",
    },
});

/**
 * The page in the "Focus on" list: its number and title, or only the title of a hidden page, which has no
 * number.
 */
export function pageListLabel(page: IGenAIContextObject, intl: IntlShape): string {
    if (page.pageNumber === undefined) {
        return page.title || intl.formatMessage(msgs.noTitle);
    }
    return page.title
        ? intl.formatMessage(msgs.titled, { number: page.pageNumber, title: page.title })
        : intl.formatMessage(msgs.untitled, { number: page.pageNumber });
}

/**
 * The page after the document name in the context chip: its number, or the title of a hidden page.
 */
export function pageChipLabel(page: IGenAIContextObject, intl: IntlShape): string {
    if (page.pageNumber === undefined) {
        return page.title || intl.formatMessage(msgs.noTitle);
    }
    return intl.formatMessage(msgs.page, { number: page.pageNumber });
}
