// (C) 2026 GoodData Corporation

import { useEffect, useMemo, useState } from "react";

import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { isChatConversationPublisherDocumentContentV2 } from "@gooddata/sdk-backend-spi";

import { type IChatConversationLocalItem } from "../../model.js";
import { settingsSelector } from "../../store/chatWindow/chatWindowSelectors.js";
import { getReasoningHeadings, groupMessages, isReasoningCompleted } from "../utils/groupUtility.js";

interface IReadyDraft {
    id: string;
    title: string;
}

// A new object for each draft: the effect that announces it restarts even when the text is the same.
interface IPendingDraft {
    text: string;
}

interface IAnnouncement {
    logKey: number;
    step: string;
    draftIds: string[];
    userMessageCount: number;
    text: string;
    pendingDraft?: IPendingDraft;
}

// VoiceOver in Safari drops a polite update made in the same frame as the log's end-of-turn additions.
const DRAFT_READY_DELAY_MS = 1000;

// Drafts already in the conversation when the log is created (loaded history, a switched or re-synced
// conversation) are not announced.
export function useConversationAnnouncement(messages: IChatConversationLocalItem[], logKey: number): string {
    const intl = useIntl();
    const settings = useSelector(settingsSelector);
    const isDraftShown = settings?.enableBusinessBriefingReportsApp === true;
    const thinkingLabel = intl.formatMessage({ id: "gd.gen-ai.state.thinking" });

    const step = useMemo(() => currentReasoningStep(messages, thinkingLabel), [messages, thinkingLabel]);
    const drafts = useMemo(() => readyDrafts(messages), [messages]);
    const userMessageCount = messages.filter((message) => message.role === "user").length;

    const [announcement, setAnnouncement] = useState<IAnnouncement>(() => ({
        logKey,
        step,
        draftIds: drafts.map((draft) => draft.id),
        userMessageCount,
        text: "",
    }));

    const { pendingDraft } = announcement;
    useEffect(() => {
        if (!pendingDraft) {
            return undefined;
        }
        const timer = setTimeout(() => {
            setAnnouncement((current) => ({ ...current, text: pendingDraft.text, pendingDraft: undefined }));
        }, DRAFT_READY_DELAY_MS);
        return () => clearTimeout(timer);
    }, [pendingDraft]);

    if (announcement.logKey !== logKey) {
        setAnnouncement({
            logKey,
            step,
            draftIds: drafts.map((draft) => draft.id),
            userMessageCount,
            text: "",
        });
        return "";
    }

    const newDrafts = drafts.filter((draft) => !announcement.draftIds.includes(draft.id));
    const newDraft = newDrafts[newDrafts.length - 1];
    let text = announcement.text;
    let nextPendingDraft = isDraftShown ? pendingDraft : undefined;
    if (newDraft && isDraftShown) {
        // Cleared, so the delayed text is a change even when it repeats the last announcement.
        text = "";
        nextPendingDraft = {
            text: newDraft.title
                ? intl.formatMessage({ id: "gd.gen-ai.publisherDocument.ready" }, { title: newDraft.title })
                : intl.formatMessage({ id: "gd.gen-ai.publisherDocument.ready.untitled" }),
        };
    } else if (userMessageCount > announcement.userMessageCount) {
        text = step;
        nextPendingDraft = undefined;
    } else if (step !== announcement.step) {
        text = step;
    }

    if (
        newDraft ||
        step !== announcement.step ||
        userMessageCount !== announcement.userMessageCount ||
        text !== announcement.text ||
        nextPendingDraft !== pendingDraft
    ) {
        setAnnouncement({
            logKey,
            step,
            draftIds: [...announcement.draftIds, ...newDrafts.map((draft) => draft.id)],
            userMessageCount,
            text,
            pendingDraft: nextPendingDraft,
        });
    }
    return text;
}

function currentReasoningStep(messages: IChatConversationLocalItem[], thinkingLabel: string): string {
    const reasoning = groupMessages(messages)
        .filter((group) => group.type === "reasoning" && !isReasoningCompleted(group))
        .pop();
    if (!reasoning) {
        return "";
    }
    const headings = getReasoningHeadings(reasoning, thinkingLabel);
    return headings[headings.length - 1];
}

function readyDrafts(messages: IChatConversationLocalItem[]): IReadyDraft[] {
    return messages.flatMap((message) => {
        if (!message.complete || message.content.type !== "multipart") {
            return [];
        }
        return message.content.parts.flatMap((part, index) =>
            isChatConversationPublisherDocumentContentV2(part) && part.publisherDocument
                ? [{ id: `${message.localId}/${index}`, title: part.publisherDocument.title }]
                : [],
        );
    });
}
