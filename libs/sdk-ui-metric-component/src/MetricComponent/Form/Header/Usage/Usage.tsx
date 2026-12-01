// (C) 2021-2026 GoodData Corporation

import { type KeyboardEvent, useId, useRef, useState } from "react";

import { FormattedMessage, type IntlShape, useIntl } from "react-intl";

import { type IMeasureReferencing } from "@gooddata/sdk-backend-spi";
import { type IInsight, type IMetadataObject } from "@gooddata/sdk-model";
import { Button, isEscapeKey } from "@gooddata/sdk-ui-kit";

import { makeStyles } from "../../../../shared/theme/index.js";
import { useToggleWithCollapse } from "../../hooks/useToggleWithCollapse.js";

import { UsagesOverlay } from "./UsagesOverlay.js";

const useStyles = makeStyles()((theme) => {
    return {
        root: {
            marginTop: 2,
            whiteSpace: "nowrap",
        },
        usedIn: {
            marginLeft: 2,
            color: theme.globals.colors.defaultStateBlank,
        },
        link: {
            marginBottom: 2,
            textDecoration: "underline",
            color: theme.globals.colors.link,

            "&:focus": {
                color: theme.globals.colors.link,
            },
        },
    };
});

export interface IUsageProps {
    data: IMeasureReferencing;
    onOpenUsage?: () => void;
    activeInsight?: IInsight;
    insightOpenType?: "external" | "internal";
    onInsightClick?: (object: IInsight) => void;
    metricOpenType?: "external" | "internal";
    onMetricClick?: (object: IMetadataObject) => void;
}

export function Usage({
    data,
    onOpenUsage,
    insightOpenType,
    metricOpenType,
    activeInsight,
    onInsightClick,
    onMetricClick,
}: IUsageProps) {
    const { insights = [], measures = [] } = data;
    const { classes, cx } = useStyles();

    const [metricsOpened, toggleMetrics] = useToggleWithCollapse(measures.length);
    const [insightsOpened, toggleInsights] = useToggleWithCollapse(insights.length);

    const [isOpenedUsages, setOpen] = useState(false);
    const intl = useIntl();
    const usedInLabelId = useId();
    const buttonId = useId();
    const triggerRef = useRef<HTMLElement>(null);

    const toggleOpenUsagesOverlay = () => {
        setOpen(!isOpenedUsages);
        if (onOpenUsage) {
            onOpenUsage();
        }
    };
    const toggleSectionUsages = (type: "metrics" | "insights") => {
        switch (type) {
            case "insights":
                toggleInsights();
                break;
            case "metrics":
                toggleMetrics();
                break;
            default:
                break;
        }
    };

    // Escape closes the open overlay only, from its trigger or from inside it, not the editor around it.
    // Focus goes back to the trigger, as the overlay may hold it (a browser can focus its scrolled list).
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (isOpenedUsages && isEscapeKey(event)) {
            event.preventDefault();
            event.stopPropagation();
            toggleOpenUsagesOverlay();
            triggerRef.current?.focus();
        }
    };

    if (measures.length == 0 && insights.length == 0) {
        return null;
    }

    return (
        <div className={cx(classes.root, "s-objectUsage")} onKeyDown={onKeyDown}>
            <span className={classes.usedIn} id={usedInLabelId}>
                <FormattedMessage id="metricComponent.objectUsage.usedIn" />
            </span>
            <Button
                ref={triggerRef}
                id={buttonId}
                className={cx(classes.link, "gd-button-link")}
                tagName="a"
                accessibilityConfig={{ ariaLabelledBy: `${usedInLabelId} ${buttonId}` }}
                value={createTitle(intl, measures.length, insights.length)}
                onClick={toggleOpenUsagesOverlay}
            />
            {isOpenedUsages && (
                <UsagesOverlay
                    data={data}
                    insightsOpened={insightsOpened}
                    metricsOpened={metricsOpened}
                    onToggle={toggleSectionUsages}
                    onClose={toggleOpenUsagesOverlay}
                    activeInsight={activeInsight}
                    insightOpenType={insightOpenType}
                    onInsightClick={onInsightClick}
                    metricOpenType={metricOpenType}
                    onMetricClick={onMetricClick}
                />
            )}
        </div>
    );
}

function createTitle(intl: IntlShape, metricsCount: number, insightsCount: number): string {
    const titleParts: string[] = [];

    if (metricsCount > 0) {
        titleParts.push(
            intl.formatMessage({ id: "metricComponent.objectUsage.metricsCount" }, { count: metricsCount }),
        );
    }
    if (insightsCount > 0) {
        titleParts.push(
            intl.formatMessage({ id: "metricComponent.objectUsage.insightsCount" }, { count: insightsCount }),
        );
    }
    return titleParts.join(", ");
}
