// (C) 2024-2026 GoodData Corporation

import { type IChatConversationLocalItem } from "../../model.js";

import { extractHeading } from "./markdownUtils.js";

/**
 * @public
 */
export interface IChatMessagesGroup {
    type: "reasoning" | "user" | "assistant" | "error" | "system";
    messages: IChatConversationLocalItem[];
}

export function getReasoningDurationMs(
    previousGroup: IChatMessagesGroup | undefined,
    group: IChatMessagesGroup | undefined,
): number | undefined {
    if (!previousGroup || group?.type !== "reasoning") {
        return undefined;
    }
    const previousLastMessage = previousGroup.messages[previousGroup.messages.length - 1];
    const lastMessage = group.messages[group.messages.length - 1];
    if (!previousLastMessage || !lastMessage) {
        return undefined;
    }

    return Math.abs(lastMessage.createdAt - previousLastMessage.createdAt);
}

export function isReasoningCompleted(group: IChatMessagesGroup): boolean {
    return group.messages.every((message) => message.complete || message.cancelled);
}

export function getReasoningHeadings(group: IChatMessagesGroup, thinkingLabel: string): string[] {
    const headings = [thinkingLabel];
    group.messages.forEach((message) => {
        if (message.content.type !== "reasoning") {
            return;
        }
        const heading = message.content.summary ? extractHeading(message.content.summary) : undefined;
        if (heading && headings[headings.length - 1] !== heading) {
            headings.push(heading);
        }
    });
    return headings;
}

export function groupMessages(messages: IChatConversationLocalItem[]): IChatMessagesGroup[] {
    if (messages.length === 0) {
        return [];
    }

    const initialGroups: IChatMessagesGroup[] = [];
    let currentGroup: IChatMessagesGroup = {
        type: getMessageType(messages[0]),
        messages: [messages[0]],
    };
    initialGroups.push(currentGroup);

    for (let i = 1; i < messages.length; i++) {
        const message = messages[i];
        const type = getMessageType(message);

        if (type === currentGroup.type) {
            currentGroup.messages.push(message);
        } else {
            currentGroup = { type, messages: [message] };
            initialGroups.push(currentGroup);
        }
    }

    const groups: IChatMessagesGroup[] = [];
    for (let i = 0; i < initialGroups.length; i++) {
        const group = initialGroups[i];

        if (group.type === "error") {
            const prevGroup = groups[groups.length - 1];
            const nextGroup = initialGroups[i + 1];

            if (prevGroup?.type === "reasoning" && nextGroup?.type === "reasoning") {
                // Merge error into previous reasoning group
                prevGroup.messages.push(...group.messages);
                // Also merge the next reasoning group into the previous reasoning group
                prevGroup.messages.push(...nextGroup.messages);
                // oxlint-disable-next-line
                i++; // skip nextGroup
                continue;
            }
        }

        if (group.type === "reasoning" && groups[groups.length - 1]?.type === "reasoning") {
            groups[groups.length - 1].messages.push(...group.messages);
        } else {
            groups.push(group);
        }
    }

    return groups;
}

function getMessageType(
    message: IChatConversationLocalItem,
): "reasoning" | "user" | "assistant" | "error" | "system" {
    if (message.content.type === "error") {
        return "error";
    }
    if (message.role === "system") {
        return "system";
    }
    if (
        message.role === "tool" ||
        message.content.type === "reasoning" ||
        message.content.type === "skillsActivated" ||
        message.content.type === "toolCall" ||
        message.content.type === "toolResult"
    ) {
        return "reasoning";
    }
    if (message.role === "assistant") {
        return "assistant";
    }
    return "user";
}
