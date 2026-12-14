// (C) 2026 GoodData Corporation

import { type ReactNode, useCallback, useMemo } from "react";

import { type IntlShape, type MessageDescriptor, defineMessages, useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";

import { Dropdown, UiChip, UiSkeleton, isActionKey, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { collectContextReferences } from "../context/collectContextReferences.js";
import {
    ambientContextLoadingSelector,
    ambientContextSelector,
    contextSetupEnabledSelector,
    selectedContextSelector,
    userContextSelector,
} from "../store/chatWindow/chatWindowSelectors.js";
import {
    removeContextReferenceAction,
    selectedContextReferencesAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { type IGenAIContextObject, type SelectedContext } from "../types.js";

import { GenAiChatContextChooserBody } from "./GenAiChatContextChooserBody.js";
import { useContextChangeAnnouncement } from "./hooks/useContextChangeAnnouncement.js";
import { useAmbientContextItems } from "./hooks/useContextItems.js";
import { getIconByObject, getTypeLabel } from "./utils/icons.js";
import { pageChipLabel } from "./utils/pageLabels.js";

const msgs = defineMessages({
    untitled: {
        id: "gd.gen-ai.context.untitled",
    },
    remove: {
        id: "gd.gen-ai.context.remove_context",
    },
    groupLabel: {
        id: "gd.gen-ai.context.group.ariaLabel",
    },
    focusOn: {
        id: "gd.gen-ai.context.focus_on",
    },
    stopUsingContext: {
        id: "gd.gen-ai.context.stop_using_context",
    },
    startUsingContext: {
        id: "gd.gen-ai.context.start_using_context",
    },
    context: {
        id: "gd.gen-ai.context.context",
    },
});

// The chip of the open dashboard or document; its eye button gets `${AMBIENT_CHIP_TEST_ID}-action-button`.
const AMBIENT_CHIP_TEST_ID = "gen-ai-ambient-context-chip";

type GenAIChatContextIndicatorOwnProps = {
    onUpdate?: () => void;
};

/**
 * Shows what ambient context the assistant is answering about — the open dashboard and its live
 * filters (e.g. "Answering about: Revenue Dashboard · Region: Europe · Q1 2026"), or the open
 * document. Renders nothing when no ambient dashboard or document context is present. Re-renders whenever
 * the host re-syncs the context, so filter changes on the dashboard are reflected immediately.
 *
 * @internal
 */
export function GenAIChatContextIndicator({ onUpdate }: GenAIChatContextIndicatorOwnProps) {
    const intl = useIntl();
    const emptyReferenceLabel = intl.formatMessage(msgs.untitled);
    const groupLabelId = useIdPrefixed("context-indicator-label");

    const isContextSetupEnabled = useSelector(contextSetupEnabledSelector);
    const ambientContext = useSelector(ambientContextSelector);
    const ambientLoading = useSelector(ambientContextLoadingSelector);
    const userContext = useSelector(userContextSelector);
    const selectedContext = useSelector(selectedContextSelector);
    const { items, search, setSearch, selectedIds } = useAmbientContextItems(ambientContext);

    const addContextLabel = intl.formatMessage(msgs.focusOn);
    const titleId = useIdPrefixed("context-focuson-title");

    const references = useMemo(
        () => collectContextReferences(userContext, selectedContext, emptyReferenceLabel),
        [userContext, selectedContext, emptyReferenceLabel],
    );

    const dispatch = useDispatch();
    const removeContextReference = useCallback(
        (payload: { object: IGenAIContextObject }) => dispatch(removeContextReferenceAction(payload)),
        [dispatch],
    );

    const onAmbientToggleHandler = useCallback(() => {
        return () => {
            dispatch(
                selectedContextReferencesAction({
                    ...selectedContext,
                    activated: !selectedContext?.activated,
                }),
            );
        };
    }, [dispatch, selectedContext]);

    const onDeleteHandler = useCallback(
        (reference: IGenAIContextObject) => {
            return () => {
                removeContextReference({ object: reference });
                onUpdate?.();
            };
        },
        [removeContextReference, onUpdate],
    );

    const onOpenStateChanged = useCallback(() => {
        setSearch("");
    }, [setSearch]);

    const isSelected = Boolean(selectedContext || references.length > 0);
    // A document of Publisher content v2 lists its pages to focus on, as a dashboard lists its widgets.
    const hasDocumentPages = Boolean(
        selectedContext?.publisherDocument && ambientContext?.view?.publisherDocumentV2,
    );
    const getAmbientToggleLabel = (title: string) =>
        intl.formatMessage(selectedContext?.activated ? msgs.stopUsingContext : msgs.startUsingContext, {
            title,
        });
    const announcement = useContextChangeAnnouncement(selectedContext, references, ambientLoading);

    if (!isContextSetupEnabled || !isSelected) {
        return null;
    }

    return (
        <>
            <ContextWrapper groupLabel={msgs.groupLabel} groupLabelId={groupLabelId}>
                {selectedContext?.dashboard || ambientLoading || hasDocumentPages ? (
                    <Dropdown
                        alignPoints={[{ align: "tl bl", offset: { x: 0, y: 0 } }]}
                        closeOnEscape
                        fullscreenOnMobile={false}
                        autofocusOnOpen
                        accessibilityConfig={{ popupRole: "dialog" }}
                        onOpenStateChanged={onOpenStateChanged}
                        renderButton={({ isOpen, toggleDropdown, accessibilityConfig }) => {
                            if (ambientLoading) {
                                return (
                                    <UiSkeleton
                                        inline
                                        itemWidth={150}
                                        itemPadding={0}
                                        itemHeight={27}
                                        itemBorderRadius={50}
                                    />
                                );
                            }

                            const item = selectedContext ? chipIconObject(selectedContext) : undefined;
                            if (!item || !selectedContext) {
                                return null;
                            }

                            const label = getSelectedTitle(selectedContext, emptyReferenceLabel, intl);
                            const ambientToggleLabel = getAmbientToggleLabel(label);
                            const icon = ambientChipIcon(item);

                            return (
                                <UiChip
                                    dataTestId={AMBIENT_CHIP_TEST_ID}
                                    isActionable
                                    isExpandable
                                    isActive={isOpen}
                                    {...icon}
                                    label={label}
                                    iconAction={selectedContext.activated ? "visible" : "invisible"}
                                    actionIconTooltip={ambientToggleLabel}
                                    tooltip={label}
                                    variant={selectedContext.activated ? "normal" : "inactive"}
                                    onClick={toggleDropdown}
                                    onAction={onAmbientToggleHandler()}
                                    onActionKeyDown={(event) => {
                                        if (isActionKey(event)) {
                                            event.stopPropagation();
                                        }
                                    }}
                                    accessibilityConfig={{
                                        ...accessibilityConfig,
                                        iconBeforeAriaLabel: icon.iconBefore
                                            ? getTypeLabel(item.type, intl)
                                            : undefined,
                                        actionAriaLabel: ambientToggleLabel,
                                    }}
                                />
                            );
                        }}
                        renderBody={({ closeDropdown, ariaAttributes }) => (
                            <GenAiChatContextChooserBody
                                inputItems={items}
                                selectedIds={selectedIds}
                                title={addContextLabel}
                                titleId={titleId}
                                titleTooltip={intl.formatMessage(msgs.context)}
                                search={search}
                                onSearchChange={setSearch}
                                ariaAttributes={ariaAttributes}
                                closeDropdown={closeDropdown}
                                fitToItems
                                onSelect={(item) => {
                                    dispatch(
                                        selectedContextReferencesAction({
                                            ...selectedContext,
                                            ...(item.type === "dashboard"
                                                ? {
                                                      dashboard: item,
                                                      visualization: undefined,
                                                  }
                                                : {}),
                                            ...(item.type === "visualization" || item.type === "widget"
                                                ? {
                                                      visualization: item,
                                                  }
                                                : {}),
                                            ...(item.type === "publisherDocument"
                                                ? {
                                                      page: undefined,
                                                  }
                                                : {}),
                                            ...(item.type === "page"
                                                ? {
                                                      page: item,
                                                  }
                                                : {}),
                                            activated: true,
                                        }),
                                    );
                                    onUpdate?.();
                                }}
                            />
                        )}
                    />
                ) : selectedContext?.publisherDocument ? (
                    <UiChip
                        dataTestId={AMBIENT_CHIP_TEST_ID}
                        isActionable
                        isExpandable={false}
                        label={selectedContext.publisherDocument.title || emptyReferenceLabel}
                        iconAction={selectedContext.activated ? "visible" : "invisible"}
                        actionIconTooltip={getAmbientToggleLabel(
                            selectedContext.publisherDocument.title || emptyReferenceLabel,
                        )}
                        tooltip={intl.formatMessage(msgs.context)}
                        variant={selectedContext.activated ? "normal" : "inactive"}
                        onClick={onAmbientToggleHandler()}
                        onAction={onAmbientToggleHandler()}
                        accessibilityConfig={{
                            actionAriaLabel: getAmbientToggleLabel(
                                selectedContext.publisherDocument.title || emptyReferenceLabel,
                            ),
                        }}
                    />
                ) : null}
                {references.length > 0
                    ? references.map((reference, index) => (
                          <UiChip
                              key={index}
                              isDisabled
                              isDeletable
                              {...getIconByObject(reference)}
                              label={reference.title}
                              isExpandable={false}
                              onDelete={onDeleteHandler(reference)}
                              accessibilityConfig={{
                                  deleteAriaLabel: intl.formatMessage(msgs.remove, {
                                      title: reference.title,
                                  }),
                                  iconBeforeAriaLabel: getTypeLabel(reference.type, intl),
                              }}
                          />
                      ))
                    : null}
            </ContextWrapper>
            <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                {announcement}
            </span>
        </>
    );
}

interface IContextWrapperProps {
    groupLabelId: string;
    groupLabel: MessageDescriptor;
    children: ReactNode;
}

function ContextWrapper({ groupLabel, groupLabelId, children }: IContextWrapperProps) {
    const intl = useIntl();

    return (
        <>
            <span className="sr-only" id={groupLabelId}>
                {intl.formatMessage(groupLabel)}
            </span>
            <div className="gd-gen-ai-chat__context-indicator" role="group" aria-labelledby={groupLabelId}>
                {children}
            </div>
        </>
    );
}

// utils

// The chip shows the icon of the dashboard's focused widget, but always the document's own.
function chipIconObject(selectedContext: SelectedContext): IGenAIContextObject | undefined {
    if (selectedContext.dashboard) {
        return selectedContext.visualization ?? selectedContext.dashboard;
    }
    return selectedContext.publisherDocument;
}

// The open document is named by its title alone, with no type icon.
function ambientChipIcon(item: IGenAIContextObject): ReturnType<typeof getIconByObject> {
    return item.type === "publisherDocument" ? {} : getIconByObject(item);
}

function getSelectedTitle(selectedContext: SelectedContext, emptyReferenceLabel: string, intl: IntlShape) {
    if (!selectedContext.dashboard && selectedContext.publisherDocument) {
        return [
            selectedContext.publisherDocument.title || emptyReferenceLabel,
            ...(selectedContext.page ? [pageChipLabel(selectedContext.page, intl)] : []),
        ].join(" / ");
    }

    const label = [
        ...(selectedContext.dashboard ? [selectedContext.dashboard.title || emptyReferenceLabel] : []),
        ...(selectedContext.visualization
            ? [selectedContext.visualization.title || emptyReferenceLabel]
            : []),
    ];

    return label.join(" / ");
}
