// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent } from "react";

import cx from "classnames";
import { defineMessages, useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { type IChatConversationPublisherDocumentContentV2 } from "@gooddata/sdk-backend-spi";
import { useWorkspaceStrict } from "@gooddata/sdk-ui";
import { UiButton, UiIcon, UiTooltip } from "@gooddata/sdk-ui-kit";

import type { IChatConversationLocalItem } from "../../../model.js";
import { summarizePublisherDocument } from "../../../publisherDocumentPart.js";
import {
    isPreviewSelector,
    openPublisherDocumentV2IdSelector,
    settingsSelector,
} from "../../../store/chatWindow/chatWindowSelectors.js";
import { conversationSelector } from "../../../store/messages/messagesSelectors.js";
import {
    formatPublisherDocumentPeriod,
    getPublisherDocumentItemUrl,
    publisherDocumentTargetId,
} from "../../../utils.js";
import { useConfig } from "../../ConfigContext.js";

const messages = defineMessages({
    readOnlyOpenUnsupported: { id: "gd.gen-ai.readOnly.openUnsupported" },
    previewOnly: { id: "gd.gen-ai.publisherDocument.previewOnly" },
});

export type ConversationPublisherDocumentContentProps = {
    message: IChatConversationLocalItem;
    part: IChatConversationPublisherDocumentContentV2;
    className?: string;
};

export function ConversationPublisherDocumentContent({
    message,
    part,
    className,
}: ConversationPublisherDocumentContentProps) {
    const intl = useIntl();
    const config = useConfig();
    const workspaceId = useWorkspaceStrict();
    const conversation = useSelector(conversationSelector);
    const conversationId = conversation?.id;
    const settings = useSelector(settingsSelector);
    const isPreview = useSelector(isPreviewSelector);
    const openDocumentV2Id = useSelector(openPublisherDocumentV2IdSelector);

    if (!settings?.enableBusinessBriefingReportsApp) {
        return null;
    }

    // gen-ai answers a draft that no longer resolves with an empty document part.
    const weekStart = settings.weekStart === "Monday" ? "Monday" : "Sunday";
    const summary = summarizePublisherDocument(part, weekStart);
    if (!summary) {
        return (
            <div className="gd-gen-ai-chat__conversation__item__content--error">
                {intl.formatMessage({ id: "gd.gen-ai.publisherDocument.unavailable" })}
            </div>
        );
    }

    const { saved, baseDocumentId } = part;

    // Without the create-document permission, only a draft of the document open in the editor opens.
    // Publisher relays the open document only from its editor, which such a user gets only as its creator.
    const targetDocumentId = publisherDocumentTargetId({ saved, baseDocumentId });
    const isDraftOfOpenDocument = targetDocumentId !== undefined && targetDocumentId === openDocumentV2Id;
    // The publisher app cannot read an agent preview's conversation, so the document cannot open from there.
    // A read conversation cannot open it either: the editor would continue the conversation.
    const blockedMessage = config.readOnly
        ? messages.readOnlyOpenUnsupported
        : isPreview
          ? messages.previewOnly
          : undefined;
    const itemUrl =
        (config.canCreateDocument || isDraftOfOpenDocument) && !blockedMessage
            ? getPublisherDocumentItemUrl({
                  workspaceId,
                  saved,
                  baseDocumentId,
                  conversationId,
                  itemId: message.id,
              })
            : undefined;
    // The card only opens the version: a change to the document in the editor is applied there by the editor.
    const buttonLabel = intl.formatMessage({ id: "gd.gen-ai.publisherDocument.open" });
    const buttonAriaLabel = summary.title
        ? intl.formatMessage({ id: "gd.gen-ai.publisherDocument.open.ariaLabel" }, { title: summary.title })
        : undefined;

    const handleOpen = itemUrl
        ? (e: MouseEvent | KeyboardEvent) => {
              if (config.allowNativeLinks) {
                  window.location.href = itemUrl;
                  return;
              }
              config.linkHandler?.({
                  type: "report",
                  id: saved ?? message.id,
                  workspaceId,
                  newTab: e.metaKey || e.ctrlKey,
                  preventDefault: e.preventDefault.bind(e),
                  itemUrl,
                  action: "open",
                  conversationId: conversation?.localId,
                  threadId: conversation?.id,
              });
          }
        : undefined;

    const period =
        summary.period && formatPublisherDocumentPeriod(summary.period.from, summary.period.to, intl);
    const count = summary.pageCount;
    const details = period
        ? intl.formatMessage({ id: "gd.gen-ai.publisherDocument.details" }, { period, count })
        : intl.formatMessage({ id: "gd.gen-ai.publisherDocument.page-count" }, { count });

    return (
        <div
            className={cx(
                "gd-gen-ai-chat__conversation__item__content",
                "gd-gen-ai-chat__conversation__item__content--publisherDocument",
                className,
            )}
        >
            <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-frame">
                <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-icon">
                    <UiIcon
                        type="file"
                        size={14}
                        color="complementary-6"
                        backgroundSize={26}
                        backgroundColor="complementary-2"
                    />
                </div>
                <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-content">
                    <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-content-title">
                        {summary.title}
                    </div>
                    <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-content-details">
                        {details}
                    </div>
                </div>
                <div className="gd-gen-ai-chat__conversation__item__content-publisherDocument-item-buttons">
                    <UiTooltip
                        disabled={!blockedMessage}
                        triggerBy={["hover", "focus"]}
                        arrowPlacement="bottom"
                        optimalPlacement
                        anchor={
                            <UiButton
                                label={buttonLabel}
                                variant="secondary"
                                isDisabled={!handleOpen}
                                onClick={handleOpen}
                                dataTestId="open"
                                accessibilityConfig={{ ariaLabel: buttonAriaLabel }}
                            />
                        }
                        content={blockedMessage ? intl.formatMessage(blockedMessage) : null}
                    />
                </div>
            </div>
        </div>
    );
}
