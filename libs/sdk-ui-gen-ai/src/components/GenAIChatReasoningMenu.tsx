// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { type MessageDescriptor, defineMessages, useIntl } from "react-intl";

import { type GenAIChatEffort } from "@gooddata/sdk-model";
import {
    type IUiMenuInteractiveItemProps,
    type IUiMenuItem,
    UiIcon,
    UiSubmenuHeader,
    typedUiMenuContextStore,
} from "@gooddata/sdk-ui-kit";

import { SUPPORTED_EFFORTS, type SupportedEffort } from "./utils/effortSelection.js";

const msgs = defineMessages({
    reasoning: {
        id: "gd.gen-ai.reasoning",
    },
    reasoningRowAriaLabel: {
        id: "gd.gen-ai.reasoning.row.ariaLabel",
    },
    closeReasoning: {
        id: "gd.gen-ai.close.reasoning",
    },
    quick: {
        id: "gd.gen-ai.reasoning.quick",
    },
    quickFull: {
        id: "gd.gen-ai.reasoning.quick.full",
    },
    quickDescription: {
        id: "gd.gen-ai.reasoning.quick.description",
    },
    thinking: {
        id: "gd.gen-ai.reasoning.thinking",
    },
    thinkingFull: {
        id: "gd.gen-ai.reasoning.thinking.full",
    },
    thinkingDescription: {
        id: "gd.gen-ai.reasoning.thinking.description",
    },
});

/**
 * Menu-item payload for the reasoning row. Carries the current value shown in the row.
 * @internal
 */
export type ReasoningMenuItemData = {
    type: "reasoning";
    selectedEffort: GenAIChatEffort;
};

/**
 * Menu-item payload for a reasoning-effort option inside the reasoning submenu of the agent menu.
 * @internal
 */
export type EffortOptionMenuItemData = {
    type: "effort";
    effort: GenAIChatEffort;
};

const REASONING_MENU_ITEM_ID = "reasoning";

/**
 * Which wording the reasoning options use.
 * - "short": abbreviated labels for the agent dropdown
 * - "full": complete labels for standalone display
 * @internal
 */
export type ReasoningLabelMode = "short" | "full";

const REASONING_COPY: Record<
    SupportedEffort,
    { labels: Record<ReasoningLabelMode, MessageDescriptor>; description: MessageDescriptor }
> = {
    LOW: {
        labels: { short: msgs.quick, full: msgs.quickFull },
        description: msgs.quickDescription,
    },
    MEDIUM: {
        labels: { short: msgs.thinking, full: msgs.thinkingFull },
        description: msgs.thinkingDescription,
    },
};

const REASONING_OPTIONS = SUPPORTED_EFFORTS.map((effort) => ({
    effort,
    ...REASONING_COPY[effort],
}));

/**
 * Localized label of the currently selected reasoning mode ("Quick" or "Quick answer", depending on
 * the label mode), or undefined otherwise.
 * @internal
 */
export function useSelectedReasoningLabel(
    selectedEffort: GenAIChatEffort,
    labelMode: ReasoningLabelMode,
): string | undefined {
    const intl = useIntl();
    const option = REASONING_OPTIONS.find((o) => o.effort === selectedEffort);
    return option ? intl.formatMessage(option.labels[labelMode]) : undefined;
}

/**
 * Builds the items appended at the bottom of the agent menu: a separator and the "Reasoning" row
 * with the effort options as its submenu. Returns an empty array when the feature is disabled.
 * @internal
 */
export function useReasoningMenuItems({
    enabled,
    selectedEffort,
}: {
    enabled: boolean;
    selectedEffort: GenAIChatEffort;
}): IUiMenuItem<{ interactive: ReasoningMenuItemData | EffortOptionMenuItemData }>[] {
    const intl = useIntl();
    const valueLabel = useSelectedReasoningLabel(selectedEffort, "short");
    const options = useReasoningOptionItems(selectedEffort, "short");

    return useMemo(() => {
        if (!enabled) {
            return [];
        }

        const reasoningLabel = intl.formatMessage(msgs.reasoning);

        return [
            { type: "separator", id: "reasoning-separator" },
            {
                type: "interactive",
                id: REASONING_MENU_ITEM_ID,
                stringTitle: reasoningLabel,
                isDisabled: false,
                data: { type: "reasoning", selectedEffort },
                ariaAttributes: {
                    "aria-label": intl.formatMessage(msgs.reasoningRowAriaLabel, {
                        effort: valueLabel ?? reasoningLabel,
                    }),
                },
                subItems: options.flatMap((option) =>
                    option.type === "interactive"
                        ? [
                              {
                                  ...option,
                                  subItems: undefined,
                                  data: { type: "effort" as const, effort: option.data.effort },
                              },
                          ]
                        : [],
                ),
            },
        ];
    }, [enabled, selectedEffort, valueLabel, options, intl]);
}

/**
 * Menu-item payload for a single reasoning-effort option.
 * @internal
 */
export type EffortMenuItemData = {
    interactive: { effort: GenAIChatEffort };
};

/**
 * Builds the effort options shared by the in-agent-menu reasoning row ("short": Quick / Thinking) and
 * the standalone reasoning dropdown ("full": Quick answer / Deep thinking).
 * @internal
 */
export function useReasoningOptionItems(
    selectedEffort: GenAIChatEffort,
    labelMode: ReasoningLabelMode,
): IUiMenuItem<EffortMenuItemData>[] {
    const intl = useIntl();

    return useMemo(
        () =>
            REASONING_OPTIONS.map(({ effort, labels, description }) => {
                const title = intl.formatMessage(labels[labelMode]);
                const descriptionText = intl.formatMessage(description);

                return {
                    type: "interactive",
                    id: `reasoning-${effort}`,
                    stringTitle: title,
                    isSelected: effort === selectedEffort,
                    selectionRole: "radio",
                    isDisabled: false,
                    data: { effort },
                    tooltip: descriptionText,
                    tooltipWidth: 230,
                    iconRight: (
                        <UiIcon
                            type="question"
                            size={12}
                            color="complementary-5"
                            accessibilityConfig={{ ariaHidden: true }}
                        />
                    ),
                };
            }),
        [intl, selectedEffort, labelMode],
    );
}

/**
 * Header for the standalone effort dropdown (dialog with close control).
 * @internal
 */
export function ReasoningEffortMenuHeader({ titleId }: { titleId: string }) {
    const intl = useIntl();
    const { useContextStore, createSelector } = typedUiMenuContextStore();
    const onClose = useContextStore(createSelector((ctx) => ctx.onClose));

    return (
        <UiSubmenuHeader
            title={intl.formatMessage(msgs.reasoning)}
            titleId={titleId}
            height="medium"
            onClose={onClose}
            closeAriaLabel={intl.formatMessage(msgs.closeReasoning)}
        />
    );
}

/**
 * Content of the "Reasoning" row in the agent menu: title, the selected value and the submenu arrow.
 * @internal
 */
export function ReasoningMenuItemContent({
    item,
}: IUiMenuInteractiveItemProps<{ interactive: ReasoningMenuItemData }>) {
    const valueLabel = useSelectedReasoningLabel(item.data.selectedEffort, "short");

    return (
        <div className="gd-ui-kit-menu__item">
            <span className="gd-ui-kit-menu__item-title">{item.stringTitle}</span>
            {valueLabel ? <span className="gd-gen-ai-chat__reasoning-row__value">{valueLabel}</span> : null}
            <i className="gd-icon-navigateright" />
        </div>
    );
}
