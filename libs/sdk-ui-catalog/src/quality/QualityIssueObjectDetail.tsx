// (C) 2025-2026 GoodData Corporation

import type { ISemanticQualityIssueObject } from "@gooddata/sdk-model";

import { getCatalogItemTitle } from "../catalogItem/guards.js";

type Props = {
    object: ISemanticQualityIssueObject;
};

export function QualityIssueObjectDetail({ object }: Props) {
    return (
        <div className="gd-analytics-catalog__quality-issue__object-detail">
            <div className="gd-analytics-catalog__quality-issue__object-detail__title">
                {getCatalogItemTitle(object)}
            </div>
            <dl>
                <dt>Type</dt>
                <dd>{object.type}</dd>
            </dl>
            <dl>
                <dt>ID</dt>
                <dd>{object.identifier}</dd>
            </dl>
        </div>
    );
}
