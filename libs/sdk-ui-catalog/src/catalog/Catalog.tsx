// (C) 2025-2026 GoodData Corporation

import { type MouseEvent } from "react";

import { useIntl } from "react-intl";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { ErrorComponent } from "@gooddata/sdk-ui";
import { LoadingMask } from "@gooddata/sdk-ui-kit";

import type { OpenHandlerEvent } from "../catalogDetail/types.js";
import { CatalogFeedProvider } from "../catalogItem/CatalogFeedContext.js";
import { type ICatalogItemRef } from "../catalogItem/types.js";
import { CreateObjectButton } from "../header/CreateObjectButton.js";
import { Header } from "../header/Header.js";
import { Main } from "../main/Main.js";
import type { CatalogCreateObjectType } from "../objectType/types.js";
import { PermissionsGate } from "../permission/PermissionsGate.js";
import { useIsCatalogQualityEnabled } from "../quality/gate.js";
import { QualityScoreCard } from "../quality/QualityScoreCard.js";
import { FullTextSearchInput } from "../search/FullTextSearchInput.js";

import { Layout } from "./Layout.js";

type Props = {
    backend: IAnalyticalBackend;
    workspace: string;
    openCatalogItemRef?: ICatalogItemRef;
    onCatalogItemOpenClick?: (e: MouseEvent, linkClickEvent: OpenHandlerEvent) => void;
    onCatalogItemNavigation?: (event: MouseEvent, target: ICatalogItemRef) => void;
    onCatalogDetailOpened?: (ref: ICatalogItemRef) => void;
    onCatalogDetailClosed?: () => void;
    onCreateObject?: (objectType: CatalogCreateObjectType) => void;
};

export function Catalog({
    openCatalogItemRef,
    backend,
    workspace,
    onCatalogItemOpenClick,
    onCatalogItemNavigation,
    onCatalogDetailOpened,
    onCatalogDetailClosed,
    onCreateObject,
}: Props) {
    const intl = useIntl();
    const isQualityEnabled = useIsCatalogQualityEnabled();

    return (
        <Layout>
            <PermissionsGate
                loadingNode={<LoadingMask />}
                errorNode={
                    <ErrorComponent
                        message={intl.formatMessage({ id: "analyticsCatalog.error.unknown.message" })}
                        description={intl.formatMessage({
                            id: "analyticsCatalog.error.unknown.description",
                        })}
                    />
                }
                unauthorizedNode={
                    <ErrorComponent
                        message={intl.formatMessage({ id: "analyticsCatalog.error.unauthorized.message" })}
                        description={intl.formatMessage({
                            id: "analyticsCatalog.error.unauthorized.description",
                        })}
                    />
                }
            >
                <CatalogFeedProvider backend={backend} workspace={workspace}>
                    <Header
                        searchNode={<FullTextSearchInput />}
                        createNode={
                            onCreateObject ? <CreateObjectButton onCreateObject={onCreateObject} /> : null
                        }
                    />
                    {isQualityEnabled ? <QualityScoreCard /> : null}
                    <Main
                        workspace={workspace}
                        backend={backend}
                        openCatalogItemRef={openCatalogItemRef}
                        onCatalogItemOpenClick={onCatalogItemOpenClick}
                        onCatalogItemNavigation={onCatalogItemNavigation}
                        onCatalogDetailOpened={onCatalogDetailOpened}
                        onCatalogDetailClosed={onCatalogDetailClosed}
                    />
                </CatalogFeedProvider>
            </PermissionsGate>
        </Layout>
    );
}
