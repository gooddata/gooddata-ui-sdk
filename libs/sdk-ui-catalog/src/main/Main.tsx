// (C) 2025-2026 GoodData Corporation

import { type MouseEvent } from "react";

import { FormattedMessage, defineMessages, useIntl } from "react-intl";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { useToastMessage } from "@gooddata/sdk-ui-kit";

import { CatalogDetail } from "../catalogDetail/CatalogDetail.js";
import type { OpenHandlerEvent } from "../catalogDetail/types.js";
import { useCatalogFeedActions, useCatalogFeedState } from "../catalogItem/CatalogFeedContext.js";
import type { ICatalogItemRef } from "../catalogItem/types.js";
import { FilterCertificationMemo } from "../filter/FilterCertification.js";
import { useFilterActions } from "../filter/FilterContext.js";
import { FilterCreatedByMemo } from "../filter/FilterCreatedBy.js";
import { FilterGroupLayout } from "../filter/FilterGroupLayout.js";
import { FilterObjectTypeMemo } from "../filter/FilterObjectType.js";
import { FilterOriginGuard, FilterOriginMemo } from "../filter/FilterOrigin.js";
import { FilterQualityMemo } from "../filter/FilterQuality.js";
import { FilterResetButtonMemo } from "../filter/FilterResetButton.js";
import { FilterTagsMemo } from "../filter/FilterTags.js";
import { FilterVisibilityMemo } from "../filter/FilterVisibility.js";
import { useIsCatalogQualityEnabled } from "../quality/gate.js";
import { Table } from "../table/Table.js";

import { useCatalogItemOpen } from "./hooks/useCatalogItemOpen.js";
import { getUpdateErrorMessage } from "./updateErrorMessage.js";

type Props = {
    backend: IAnalyticalBackend;
    workspace: string;
    openCatalogItemRef?: ICatalogItemRef;
    onCatalogItemOpenClick?: (event: MouseEvent, linkClickEvent: OpenHandlerEvent) => void;
    onCatalogItemNavigation?: (event: MouseEvent, ref: ICatalogItemRef) => void;
    onCatalogDetailOpened?: (ref: ICatalogItemRef) => void;
    onCatalogDetailClosed?: () => void;
};

const messages = defineMessages({
    showLess: { id: "analyticsCatalog.showLess" },
    showMore: { id: "analyticsCatalog.showMore" },
});

export function Main({
    backend,
    workspace,
    openCatalogItemRef,
    onCatalogItemOpenClick,
    onCatalogItemNavigation,
    onCatalogDetailOpened,
    onCatalogDetailClosed,
}: Props) {
    const intl = useIntl();
    const { addError } = useToastMessage();
    const { toggleTag } = useFilterActions();
    const { items, status, hasNext, totalCount, relatedItems, relatedItemsStatus } = useCatalogFeedState();
    const { next, updateItem, removeItem, refetchObjectType } = useCatalogFeedActions();
    const isQualityEnabled = useIsCatalogQualityEnabled();
    const { open, openedItem, setItemOpened, updateOpenedItem, onOpenDetail, onCloseDetail, onOpenClick } =
        useCatalogItemOpen(
            onCatalogItemOpenClick,
            onCatalogDetailOpened,
            onCatalogDetailClosed,
            openCatalogItemRef,
        );

    return (
        <section className="gd-analytics-catalog__main">
            <div className="gd-analytics-catalog__main__filters">
                <FilterObjectTypeMemo />
                <FilterGroupLayout title={<FormattedMessage id="analyticsCatalog.filter.title" />}>
                    <FilterCreatedByMemo backend={backend} workspace={workspace} />
                    <FilterTagsMemo />
                    <FilterOriginGuard backend={backend} workspace={workspace}>
                        <FilterOriginMemo />
                    </FilterOriginGuard>
                    {isQualityEnabled ? <FilterQualityMemo /> : null}
                    <FilterVisibilityMemo />
                    <FilterCertificationMemo />
                    <FilterResetButtonMemo />
                </FilterGroupLayout>
            </div>
            <Table
                status={status}
                items={items}
                next={next}
                hasNext={hasNext}
                totalCount={totalCount}
                onItemClick={onOpenDetail}
                onTagClick={toggleTag}
                relatedItems={relatedItems}
                relatedItemsStatus={relatedItemsStatus}
            />
            <CatalogDetail
                open={open}
                objectDefinition={openedItem}
                onClose={onCloseDetail}
                onOpenClick={onOpenClick}
                onCatalogItemNavigation={(event, ref) => {
                    setItemOpened(ref);
                    onCatalogItemNavigation?.(event, ref);
                }}
                onCatalogItemCreate={(item) => {
                    setItemOpened(item);
                    refetchObjectType(item.type);
                }}
                onCatalogItemUpdate={(item) => {
                    updateOpenedItem(item);
                    updateItem(item);
                }}
                onCatalogItemDelete={(ref) => {
                    removeItem(ref);
                    refetchObjectType(ref.type);
                    onCloseDetail();
                }}
                onCatalogItemUpdateError={(err) => {
                    const { message, errorDetail } = getUpdateErrorMessage(err);
                    addError(
                        message,
                        errorDetail === undefined
                            ? undefined
                            : {
                                  showLess: intl.formatMessage(messages.showLess),
                                  showMore: intl.formatMessage(messages.showMore),
                                  errorDetail,
                              },
                    );
                }}
            />
        </section>
    );
}
