// (C) 2024-2026 GoodData Corporation

import { type ReactNode, useMemo, useState } from "react";

import {
    AllCommunityModule,
    type ColDef,
    ColumnAutoSizeModule,
    type ICellRendererParams,
    ModuleRegistry,
    _HorizontalResizeModule,
    provideGlobalGridOptions,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import cx from "classnames";
import stringify from "json-stable-stringify";
import { useIntl } from "react-intl";

import {
    type IAttribute,
    type IAttributeDescriptor,
    type IAttributeOrMeasure,
    type IMeasure,
    type IResultAttributeHeaderItem,
    attributeLocalId,
    bucketsFind,
    isMeasure,
    measureLocalId,
} from "@gooddata/sdk-model";
import {
    BucketNames,
    type DataViewFacade,
    ErrorComponent,
    type GoodDataSdkError,
    LoadingComponent,
    emptyHeaderTitleFromIntl,
    newErrorMapping,
} from "@gooddata/sdk-ui";
import { IconImage } from "@gooddata/sdk-ui-kit";
import { useTheme } from "@gooddata/sdk-ui-theme-provider";
import { installScaledAgGrid } from "@gooddata/sdk-ui-vis-commons";

import { type IChartConfig } from "../../../interfaces/chartConfig.js";
import { useDrilling } from "../hooks/useDrilling.js";
import { useFocusMng } from "../hooks/useFocusMng.js";
import { useRenderWatcher } from "../hooks/useRenderWatcher.js";
import { MANUALLY_SIZED_MIN_WIDTH, useResizing } from "../hooks/useResizing.js";
import { type IRepeaterChartProps } from "../publicTypes.js";

import { attributeHeaderItemDisplayName } from "./attributeHeaderItemDisplayName.js";
import { type RepeaterInlineVisualizationDataPoint } from "./dataViewToRepeaterData.js";
import { InlineColumnChart } from "./InlineColumnChart.js";
import { InlineLineChart } from "./InlineLineChart.js";
import { AgGridDatasource } from "./repeaterAgGridDataSource.js";
import { useInlineChartTooltipZIndex } from "./useInlineChartTooltipZIndex.js";

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule]);
installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule]);

// Mark all grids as using legacy themes
provideGlobalGridOptions({ theme: "legacy" });

const DEFAULT_COL_DEF: ColDef = { resizable: true, sortable: false, suppressHeaderMenuButton: true };

export function RepeaterChart(props: IRepeaterChartProps) {
    const { dataView, onError, config, afterRender } = props;
    const intl = useIntl();
    const [runtimeError, setRuntimeError] = useState<GoodDataSdkError | undefined>(undefined);

    const dataSource = useMemo(
        () => new AgGridDatasource(dataView, { onError, setRuntimeError }, config),
        // oxlint-disable-next-line react-hooks/exhaustive-deps
        [dataView.fingerprint(), onError, config],
    );

    const rowHeight = getRowHeight(config);

    const items = useMemo(() => {
        const columnsBucket = bucketsFind(dataView.definition.buckets, BucketNames.COLUMNS);

        return columnsBucket?.items ?? [];
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [dataView.fingerprint()]);

    const columnDefs = useMemo(() => {
        let measureIndex = 0;
        return items.map((bucketItem): ColDef => {
            const sharedColDef: ColDef = {
                headerName: getRepeaterColumnTitle(bucketItem, dataView, config?.enableAliasAttributeLabel),
                field: getRepeaterColumnId(bucketItem),
                cellClass: "gd-cell",
                minWidth: MANUALLY_SIZED_MIN_WIDTH,
            };
            if (isMeasure(bucketItem)) {
                const localId = measureLocalId(bucketItem);
                const measureTitle = getMetricTitle(bucketItem, dataView);
                const viewByAttributeLocalId = getViewByAttributeLocalId(dataView);
                const viewByAttributeTitle = getViewByAttributeTitle(dataView);
                const measureColor = getMetricColor(bucketItem, dataView, config, measureIndex);
                measureIndex = measureIndex + 1;

                return {
                    ...sharedColDef,
                    cellRenderer: function CellRenderer(props: ICellRendererParams) {
                        const { node } = props;
                        const measureColumnData = props.value as IMeasureColumnData;
                        const isLoading = node.id === undefined;

                        return (
                            <MeasureCellRenderer
                                measureColumnData={measureColumnData}
                                isLoading={isLoading}
                            />
                        );
                    },
                    valueGetter: (params): IMeasureColumnData => {
                        return {
                            measureLocalId: localId,
                            measureTitle,
                            measureDataPoints: params.data?.[localId],
                            viewByAttributeTitle,
                            viewByAttributeHeaderItems: params.data?.[viewByAttributeLocalId!] ?? [],
                            config,
                            measureColor,
                        };
                    },
                };
            } else {
                const attributeDescriptors = dataView.meta().attributeDescriptors();
                const localIdentifier = attributeLocalId(bucketItem);
                const attributeDescriptor = attributeDescriptors.find(
                    (descriptor) => descriptor.attributeHeader.localIdentifier === localIdentifier,
                );
                const renderingType = getAttributeRenderingType(attributeDescriptor);

                return {
                    ...sharedColDef,
                    cellRenderer: function CellRenderer(props: ICellRendererParams) {
                        const { node } = props;
                        const attributeColumnData = props.value as IAttributeColumnData;
                        const isLoading = node.id === undefined;

                        return (
                            <AttributeCellRenderer
                                attributeColumnData={attributeColumnData}
                                isLoading={isLoading}
                            />
                        );
                    },
                    valueGetter: (params): IAttributeColumnData => {
                        return {
                            attributeLocalId: localIdentifier,
                            value: params.data?.[localIdentifier]?.name ?? null,
                            formattedValue:
                                attributeHeaderItemDisplayName(params.data?.[localIdentifier]) ?? null,
                            config,
                            renderingType,
                        };
                    },
                };
            }
        });
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [
        items,
        config?.cellVerticalAlign,
        config?.cellTextWrapping,
        config?.cellImageSizing,
        config?.hyperLinks,
        config?.inlineVisualizations,
        config?.colorMapping,
        config?.colorPalette,
        config?.tooltip?.zIndex,
    ]);

    const {
        onColumnResized,
        onGridReady: onResizingGridReady,
        onGridSizeChanged,
        containerRef,
    } = useResizing(columnDefs, items, props);
    const {
        onCellClicked,
        onCellKeyDown,
        onGridReady: onDrillingGridReady,
    } = useDrilling(columnDefs, items, props);

    const { onFirstDataRendered } = useRenderWatcher(afterRender);

    const { switchToBrowserDefault, focusGridInnerElement } = useFocusMng();

    if (runtimeError) {
        const errorMap = newErrorMapping(intl);
        const errorCode = runtimeError.getErrorCode();
        const errorProps = errorMap[errorCode] ?? errorMap["UNKNOWN_ERROR"];
        return (
            <ErrorComponent
                code={errorCode}
                message={errorProps.message}
                description={errorProps.description}
                icon={errorProps.icon}
            />
        );
    }

    return (
        <div className="gd-repeater s-repeater" ref={containerRef}>
            <AgGridReact
                className="ag-theme-balham"
                key={stringify({
                    rowHeight,
                    cellVerticalAlign: config?.cellVerticalAlign,
                    cellTextWrapping: config?.cellTextWrapping,
                    cellImageSizing: config?.cellImageSizing,
                    dataView: dataView.fingerprint(),
                    hyperLinks: config?.hyperLinks,
                    onError: onError?.toString(),
                })}
                defaultColDef={DEFAULT_COL_DEF}
                modules={[AllCommunityModule]}
                columnDefs={columnDefs}
                rowClass="gd-table-row"
                datasource={dataSource}
                rowModelType="infinite"
                rowHeight={rowHeight}
                suppressCellFocus={false}
                suppressHeaderFocus={false}
                suppressMovableColumns
                suppressNoRowsOverlay
                onCellClicked={onCellClicked}
                onCellKeyDown={onCellKeyDown}
                focusGridInnerElement={focusGridInnerElement}
                tabToNextHeader={switchToBrowserDefault}
                tabToNextCell={switchToBrowserDefault}
                onGridReady={(e) => {
                    onResizingGridReady(e);
                    onDrillingGridReady(e);
                }}
                onColumnResized={onColumnResized}
                onGridSizeChanged={onGridSizeChanged}
                onFirstDataRendered={onFirstDataRendered}
                suppressContextMenu
            />
        </div>
    );
}

interface IRepeaterImageProps {
    src: string | null | undefined;
}

function RepeaterImage({ src }: IRepeaterImageProps) {
    const [imageLoadError, setImageLoadError] = useState(false);

    if (!src || imageLoadError) {
        return (
            <div className="gd-repeater-image-empty">
                <IconImage />
            </div>
        );
    }

    return <img className="gd-repeater-image" src={src} alt={src} onError={() => setImageLoadError(true)} />;
}

function RepeaterHyperLink({
    value,
    hyperlinkStaticText,
}: {
    value?: string | null;
    hyperlinkStaticText?: string;
}) {
    const intl = useIntl();
    return value ? (
        <a className="gd-repeater-link" href={value} target="_blank" rel="noopener noreferrer">
            {hyperlinkStaticText || value}
        </a>
    ) : (
        emptyHeaderTitleFromIntl(intl)
    );
}

interface IMeasureColumnData {
    measureLocalId: string;
    measureTitle: string | undefined;
    measureDataPoints: RepeaterInlineVisualizationDataPoint[];
    measureColor: string;

    viewByAttributeTitle?: string;
    viewByAttributeHeaderItems?: IResultAttributeHeaderItem[];

    config: IChartConfig | undefined;
}

function MeasureCellRenderer({
    measureColumnData,
    isLoading,
}: {
    measureColumnData: IMeasureColumnData;
    isLoading: boolean;
}) {
    const {
        measureLocalId,
        measureTitle,
        config,
        viewByAttributeTitle,
        measureDataPoints,
        viewByAttributeHeaderItems,
    } = measureColumnData;
    const rowHeight = getRowHeight(config);
    const visualizationType = getInlineVisualizationType(measureLocalId, config);
    const theme = useTheme();
    const color = theme?.table?.loadingIconColor ?? theme?.palette?.complementary?.c6 ?? undefined;
    const tooltipZIndex = useInlineChartTooltipZIndex(config);

    if (isLoading) {
        return <LoadingComponent color={color} width={36} imageHeight={8} height={rowHeight} speed={2} />;
    }

    if (visualizationType === "line") {
        return (
            <InlineLineChart
                metricTitle={measureTitle!}
                sliceTitle={viewByAttributeTitle}
                data={measureDataPoints}
                color={measureColumnData.measureColor}
                headerItems={viewByAttributeHeaderItems!}
                height={rowHeight}
                tooltipZIndex={tooltipZIndex}
            />
        );
    } else if (visualizationType === "column") {
        return (
            <InlineColumnChart
                metricTitle={measureTitle!}
                sliceTitle={viewByAttributeTitle}
                data={measureDataPoints}
                color={measureColumnData.measureColor}
                headerItems={viewByAttributeHeaderItems!}
                height={rowHeight}
                tooltipZIndex={tooltipZIndex}
            />
        );
    }

    const verticalAlign = getVerticalAlign(config);
    const textWrapping = getTextWrapping(config);

    return (
        <div
            className={cx(
                "gd-repeater-cell-wrapper",
                `gd-vertical-align-${verticalAlign}`,
                `gd-text-wrapping-${textWrapping}`,
            )}
        >
            {
                measureDataPoints.find((point) => !(point.value === null || point.value === undefined))
                    ?.formattedValue
            }
        </div>
    );
}

export interface IAttributeColumnData {
    /**
     * Raw element value; the hyperlink target and the image source.
     */
    value: string | null;
    /**
     * Element value as displayed in a text cell: the formatted name when the element has one (dates,
     * numeric computed attributes), the raw value otherwise.
     */
    formattedValue: string | null;
    attributeLocalId: string;
    renderingType: "image" | "hyperlink" | "text";
    config: IChartConfig | undefined;
}

/**
 * @internal exported for tests
 */
export function AttributeCellRenderer({
    attributeColumnData,
    isLoading,
}: {
    attributeColumnData: IAttributeColumnData;
    isLoading: boolean;
}) {
    const { config, attributeLocalId, value, formattedValue, renderingType } = attributeColumnData;
    const rowHeight = getRowHeight(config);
    const intl = useIntl();
    const theme = useTheme();
    const color = theme?.table?.loadingIconColor ?? theme?.palette?.complementary?.c6 ?? undefined;
    if (isLoading) {
        return <LoadingComponent color={color} width={36} imageHeight={8} height={rowHeight} speed={2} />;
    }

    let renderValue: ReactNode = formattedValue || emptyHeaderTitleFromIntl(intl);
    if (renderingType === "text") {
        renderValue = <span>{renderValue}</span>;
    } else if (renderingType === "hyperlink") {
        const hyperlinkStaticText = getHyperLinkStaticElementsText(attributeLocalId, config);
        renderValue = <RepeaterHyperLink hyperlinkStaticText={hyperlinkStaticText} value={value} />;
    } else if (renderingType === "image") {
        renderValue = <RepeaterImage src={value} />;
    }

    const verticalAlign = getVerticalAlign(config);
    const textWrapping = getTextWrapping(config);
    const imageSizing = getImageSizing(config);

    return (
        <div
            className={cx(
                "gd-repeater-cell-wrapper",
                `gd-vertical-align-${verticalAlign}`,
                `gd-row-height-${rowHeight}`,
                `gd-text-wrapping-${textWrapping}`,
                `gd-image-sizing-${imageSizing}`,
            )}
        >
            {renderValue}
        </div>
    );
}

const SMALL_ROW_HEIGHT = 25;
const MEDIUM_ROW_HEIGHT = 55;
const LARGE_ROW_HEIGHT = 85;
function getRowHeight(config?: IChartConfig) {
    const rowHeight = config?.rowHeight;
    switch (rowHeight) {
        case "small":
            return SMALL_ROW_HEIGHT;
        case "medium":
            return MEDIUM_ROW_HEIGHT;
        case "large":
            return LARGE_ROW_HEIGHT;
        default:
            return SMALL_ROW_HEIGHT;
    }
}

function getVerticalAlign(config?: IChartConfig) {
    return config?.cellVerticalAlign ?? "top";
}

function getTextWrapping(config?: IChartConfig) {
    return config?.cellTextWrapping ?? "clip";
}

function getImageSizing(config?: IChartConfig) {
    return config?.cellImageSizing ?? "fit";
}

function getRepeaterColumnTitle(
    columnBucketItem: IAttributeOrMeasure,
    dataView: DataViewFacade,
    enableAliasAttributeLabel?: boolean,
) {
    if (isMeasure(columnBucketItem)) {
        return getMetricTitle(columnBucketItem, dataView);
    }

    return getAttributeTitle(columnBucketItem, dataView, enableAliasAttributeLabel);
}

function getRepeaterColumnId(columnBucketItem: IAttributeOrMeasure) {
    if (isMeasure(columnBucketItem)) {
        return measureLocalId(columnBucketItem);
    }

    return attributeLocalId(columnBucketItem);
}

function getMetricColor(
    measure: IMeasure,
    dataView: DataViewFacade,
    config: IChartConfig | undefined,
    index: number,
) {
    const descriptor = getMetricDescriptor(measure, dataView);
    const colorPalette = config?.colorPalette;
    const colorMappingForMeasure = config?.colorMapping?.find((cm) =>
        cm.predicate?.(descriptor!, { dv: dataView }),
    );
    let color: string | undefined;
    if (colorMappingForMeasure?.color?.type === "rgb") {
        const rgbColor = colorMappingForMeasure.color.value;
        color = `rgb(${rgbColor.r}, ${rgbColor.g}, ${rgbColor.b})`;
    } else if (colorMappingForMeasure?.color?.type === "guid") {
        const paletteColor = colorPalette?.find((c) => c.guid === colorMappingForMeasure.color.value);
        if (paletteColor) {
            const rgbColor = paletteColor.fill;
            color = `rgb(${rgbColor.r}, ${rgbColor.g}, ${rgbColor.b})`;
        }
    }

    if (!color) {
        const paletteColor = colorPalette?.[index];
        if (paletteColor) {
            const rgbColor = paletteColor.fill;
            color = `rgb(${rgbColor.r}, ${rgbColor.g}, ${rgbColor.b})`;
        } else {
            color = "#14B2E2";
        }
    }

    return color;
}

function getMetricTitle(measure: IMeasure, dataView: DataViewFacade) {
    const measureDescriptor = getMetricDescriptor(measure, dataView);
    return measureDescriptor?.measureHeaderItem?.name;
}

function getMetricDescriptor(measure: IMeasure, dataView: DataViewFacade) {
    const localId = measureLocalId(measure);
    const measureDescriptors = dataView.meta().measureDescriptors();
    return measureDescriptors.find((descriptor) => descriptor.measureHeaderItem.localIdentifier === localId);
}

function getAttributeTitle(
    attribute: IAttribute,
    dataView: DataViewFacade,
    enableAliasAttributeLabel = false,
) {
    const localId = attributeLocalId(attribute);
    const attributeDescriptors = dataView.meta().attributeDescriptors();
    const attributeDescriptor = attributeDescriptors.find(
        (descriptor) => descriptor.attributeHeader.localIdentifier === localId,
    );
    return enableAliasAttributeLabel
        ? attributeDescriptor?.attributeHeader?.formOf.name
        : attributeDescriptor?.attributeHeader?.name;
}

function getInlineVisualizationType(measureLocalId: string, config: IChartConfig | undefined) {
    return config?.inlineVisualizations?.[measureLocalId]?.type ?? "metric";
}

function getViewByAttributeLocalId(dataView: DataViewFacade) {
    const viewBucket = bucketsFind(dataView.definition.buckets, BucketNames.VIEW);
    const viewAttribute = viewBucket?.items?.[0] as IAttribute | undefined;
    return viewAttribute ? attributeLocalId(viewAttribute) : undefined;
}

function getViewByAttributeDescriptor(dataView: DataViewFacade) {
    const attributeDescriptors = dataView.meta().attributeDescriptors();
    const viewAttributeLocalId = getViewByAttributeLocalId(dataView);
    return attributeDescriptors.find((d) => d.attributeHeader.localIdentifier === viewAttributeLocalId);
}

function getViewByAttributeTitle(dataView: DataViewFacade) {
    return getViewByAttributeDescriptor(dataView)?.attributeHeader?.name;
}

function getAttributeRenderingType(
    attributeDescriptor: IAttributeDescriptor | undefined,
): "image" | "hyperlink" | "text" {
    const labelType = attributeDescriptor?.attributeHeader.labelType;
    if (labelType === "GDC.image") {
        return "image";
    } else if (labelType === "GDC.link") {
        return "hyperlink";
    }

    return "text";
}

function getHyperLinkStaticElementsText(attributeLocalId: string, config: IChartConfig | undefined) {
    return config?.hyperLinks?.[attributeLocalId]?.staticElementsText;
}
