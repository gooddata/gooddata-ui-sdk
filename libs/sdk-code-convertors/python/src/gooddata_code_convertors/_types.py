# (C) 2026 GoodData Corporation
# schema-hash: 58f055b3ff34f52a3f05086841a58ca38f335a9043e21aa411ce2372e3be6c1f

from __future__ import annotations

from typing import Any, Literal, TypeAlias, TypedDict, Union

from typing_extensions import NotRequired

__all__ = [
    "Absolute",
    "AggregatedFact",
    "Attribute",
    "AttributeHierarchy",
    "AttributeIdentifier",
    "BucketEmptyItem",
    "BucketGeoAreaItem",
    "BucketItem",
    "BucketItem1",
    "BucketLocationItem",
    "BucketPushpinLocationItem",
    "ChartFill",
    "Collection",
    "ColorDefinition",
    "ColorItems",
    "ColumnOverride",
    "ComplexColorItem",
    "ComputedAttribute",
    "ComputedAttributeIdentifier",
    "Condition",
    "ConditionalFormatting",
    "Config",
    "Constraints",
    "Constraints1",
    "Context",
    "CustomTooltip",
    "Dashboard",
    "Dashboard1",
    "DashboardAbsoluteDateFilter",
    "DashboardAbsoluteGranularityDateFilter",
    "DashboardAbsoluteGranularityDateFilter1",
    "DashboardAbsoluteGranularityDateFilter2",
    "DashboardAbsoluteGranularityDateFilter3",
    "DashboardAbsoluteGranularityDateFilter4",
    "DashboardAttributeFilter",
    "DashboardAttributeFilter1",
    "DashboardAttributeFilter2",
    "DashboardFilterGroup",
    "DashboardFilters",
    "DashboardFiltersNoGroups",
    "DashboardMetricValueFilter",
    "DashboardParameters",
    "DashboardPeriodDateFilter",
    "DashboardRelativeDateFilter",
    "DashboardStateMultiselect",
    "DashboardStateMultiselect1",
    "DashboardStateMultiselect2",
    "DashboardStateSelect",
    "DashboardTextFilter",
    "DashboardTextFilter1",
    "DashboardTextFilter2",
    "DashboardUnboundedDateFilter",
    "DataLabels",
    "DataPoints",
    "DataType",
    "Dataset",
    "Dataset1",
    "Dataset2",
    "Dataset3",
    "Dataset4",
    "Dataset5",
    "Dataset6",
    "Dataset7",
    "DateDataset",
    "DateFilterGranularity",
    "DateRangeParameterDefinition",
    "DateRangeParameterValue",
    "DateRangeParameterValue1",
    "DateRangeParameterValue2",
    "DateRangeParameterValue3",
    "DateRangeParameterValue4",
    "DateRangeParameterValue5",
    "DateRangeParameterValue6",
    "DateRangeParameterValue7",
    "DateRangeParameterValue8",
    "Description",
    "DisplayAsLabelIdentifier",
    "DistinctPointShapes",
    "Fact",
    "FactIdentifier",
    "Fields",
    "Format",
    "GeoAreaConfig",
    "GeoCollectionKind",
    "Gridlines",
    "HeadingSlot",
    "Identifier",
    "IgnoredDrillDown",
    "IgnoredDrillDown1",
    "IgnoredDrillDown2",
    "IgnoredDrillDownsIntersection",
    "ImageSlot",
    "Interaction",
    "InteractionClickOn",
    "InteractionFilters",
    "InteractionFiltersExclude",
    "InteractionFiltersInclude",
    "InteractionIgnoredDashboardFilters",
    "InteractionIgnoredIntersectionAttributes",
    "InteractionIncludedSourceInsightFilters",
    "InteractionIncludedSourceMeasureFilters",
    "InteractionOpenDashboard",
    "InteractionOpenParamUrl",
    "InteractionOpenPlainUrl",
    "InteractionOpenVisualization",
    "Label",
    "LabelIdentifier",
    "LabelTranslation",
    "LayerItem",
    "LayerItem1",
    "LayerItem2",
    "LayerItemBase",
    "LayoutColumn",
    "LayoutRow",
    "Legend",
    "LineStyleMapping",
    "LineStyleMapping1",
    "Locale",
    "Metadata",
    "Metric",
    "MetricIdentifier",
    "Metrics",
    "MvfCondition",
    "MvfCondition1",
    "MvfCondition2",
    "MvfCondition3",
    "Name",
    "NumberDashboardParameter",
    "NumberParameterDefinition",
    "OpenUrl",
    "ParagraphSlot",
    "Parameter",
    "ParameterAllowedValue",
    "ParameterDefinition",
    "Parents",
    "Permission",
    "Permissions",
    "Plugin",
    "Plugins",
    "PublisherAxisDisplayV2",
    "PublisherBorderLineStyleV2",
    "PublisherChartStyleV2",
    "PublisherColorValueV2",
    "PublisherContainerStyleV2",
    "PublisherContainerV2",
    "PublisherDocumentContentV2",
    "PublisherDocumentDefaultsV2",
    "PublisherDocumentPageV2",
    "PublisherDocumentStyleV2",
    "PublisherDocumentTemplateV2",
    "PublisherDocumentV2",
    "PublisherEntityDescriptionV2",
    "PublisherEntityTagsV2",
    "PublisherEntityTagsV2Item",
    "PublisherEntityTitleV2",
    "PublisherGapValueV2",
    "PublisherHeadingWidgetV2",
    "PublisherHeadlineStyleV2",
    "PublisherHorizontalAlignV2",
    "PublisherImageSourceV2",
    "PublisherImageWidgetStyleV2",
    "PublisherImageWidgetV2",
    "PublisherLayoutNodeV2",
    "PublisherOpacityV2",
    "PublisherPaddingValueV2",
    "PublisherPageBodyV2",
    "PublisherPageNodeIdV2",
    "PublisherPageProportionV2",
    "PublisherPageSizeV2",
    "PublisherPageStyleV2",
    "PublisherPageTemplateV2",
    "PublisherPeriodV2",
    "PublisherPeriodV21",
    "PublisherPeriodV22",
    "PublisherPeriodV23",
    "PublisherPxV2",
    "PublisherRadiusValueV2",
    "PublisherSectionV2",
    "PublisherShadowValueV2",
    "PublisherTableStyleV2",
    "PublisherTakeawayGenerationV2",
    "PublisherTakeawayWidgetV2",
    "PublisherTextStyleNameV2",
    "PublisherTextStyleV2",
    "PublisherTextWidgetStyleV2",
    "PublisherTextWidgetV2",
    "PublisherTitleWidgetV2",
    "PublisherVerticalAlignV2",
    "PublisherVisualizationDisplayV2",
    "PublisherVisualizationStyleV2",
    "PublisherVisualizationWidgetV2",
    "PublisherWidgetPlaceholderV2",
    "PublisherWidgetTitleV2",
    "Query",
    "QueryAbsoluteGranularityDateFilter",
    "QueryAbsoluteGranularityDateFilter1",
    "QueryAbsoluteGranularityDateFilter2",
    "QueryAbsoluteGranularityDateFilter3",
    "QueryAbsoluteGranularityDateFilter4",
    "QueryAttributeFilter",
    "QueryAttributeSort",
    "QueryDateFilter",
    "QueryDateFilter1",
    "QueryDateFilter2",
    "QueryDateFilter3",
    "QueryField",
    "QueryField1",
    "QueryField2",
    "QueryField3",
    "QueryField4",
    "QueryField5",
    "QueryField6",
    "QueryField7",
    "QueryFields",
    "QueryFilter",
    "QueryFilters",
    "QueryMetricSort",
    "QueryMetricValueFilter",
    "QueryMetricValueFilter1",
    "QueryMetricValueFilter2",
    "QueryMetricValueFilter3",
    "QueryMetricValueFilter4",
    "QueryParameter",
    "QueryParameters",
    "QueryRankingFilter",
    "QueryRankingFilter1",
    "QueryRankingFilter2",
    "QuerySort",
    "QuerySorts",
    "QueryTextFilter",
    "QueryTextFilter1",
    "QueryTextFilter2",
    "Reference",
    "Relative",
    "Report",
    "ReportAlignment",
    "ReportBackground",
    "ReportBackground1",
    "ReportBackgroundImage",
    "ReportBackgroundImage1",
    "ReportBackgroundImage2",
    "ReportBoxStyle",
    "ReportImage",
    "ReportImage1",
    "ReportImageStyle",
    "ReportLayoutNode",
    "ReportPageBody",
    "ReportPageFormat",
    "ReportPageKind",
    "ReportPageLayout",
    "ReportPeriod",
    "ReportPlaceholder",
    "ReportPlaceholder1",
    "ReportSlotId",
    "ReportTemplate",
    "ReportText",
    "ReportText1",
    "ReportTextStyle",
    "ReportTextStyle1",
    "ReportTextType",
    "ReportVariable",
    "ReportWeight",
    "Rule",
    "Section",
    "SimpleColorItem",
    "Source",
    "SourceColumn",
    "State",
    "StringDashboardParameter",
    "StringParameterDefinition",
    "SuppressedTargets",
    "SuppressedTargets1",
    "Tab",
    "Tags",
    "Takeaway",
    "Target",
    "Target1",
    "TextWrapping",
    "TimezoneConfig",
    "TimezoneId",
    "Title",
    "TotalItem",
    "Using",
    "Value",
    "Value1",
    "Value2",
    "Values",
    "Visualisation",
    "Visualisation1",
    "Visualisation10",
    "Visualisation11",
    "Visualisation12",
    "Visualisation13",
    "Visualisation14",
    "Visualisation15",
    "Visualisation16",
    "Visualisation17",
    "Visualisation18",
    "Visualisation19",
    "Visualisation2",
    "Visualisation20",
    "Visualisation21",
    "Visualisation22",
    "Visualisation23",
    "Visualisation3",
    "Visualisation4",
    "Visualisation5",
    "Visualisation6",
    "Visualisation7",
    "Visualisation8",
    "Visualisation9",
    "VisualisationType",
    "VisualizationSlot",
    "VisualizationWidget",
    "Widget",
    "Widget1",
    "Widget2",
    "Widget3",
    "WidthItem",
    "WorkspaceDataFilter",
]


Identifier: TypeAlias = str


Title: TypeAlias = str


Description: TypeAlias = str


Tags: TypeAlias = list[str]


AttributeIdentifier: TypeAlias = str


LabelIdentifier: TypeAlias = str


ComputedAttributeIdentifier: TypeAlias = str


DisplayAsLabelIdentifier: TypeAlias = str


FactIdentifier: TypeAlias = str


MetricIdentifier: TypeAlias = str


class Permission(TypedDict):
    all: NotRequired[bool]
    users: NotRequired[list[str]]
    user_groups: NotRequired[list[str]]


DashboardAbsoluteGranularityDateFilter1 = TypedDict(
    'DashboardAbsoluteGranularityDateFilter1',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': Literal['WEEK'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


DashboardAbsoluteGranularityDateFilter2 = TypedDict(
    'DashboardAbsoluteGranularityDateFilter2',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': Literal['MONTH'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


DashboardAbsoluteGranularityDateFilter3 = TypedDict(
    'DashboardAbsoluteGranularityDateFilter3',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': Literal['QUARTER'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


DashboardAbsoluteGranularityDateFilter4 = TypedDict(
    'DashboardAbsoluteGranularityDateFilter4',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': Literal['YEAR'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


DashboardAbsoluteGranularityDateFilter: TypeAlias = (
    DashboardAbsoluteGranularityDateFilter1
    | DashboardAbsoluteGranularityDateFilter2
    | DashboardAbsoluteGranularityDateFilter3
    | DashboardAbsoluteGranularityDateFilter4
)


class DashboardPeriodDateFilter(TypedDict):
    title: NotRequired[str]
    type: Literal['date_filter']
    parameter: Identifier
    mode: NotRequired[Literal['readonly', 'hidden', 'active']]
    empty_values: NotRequired[Literal['only', 'include', 'exclude']]
    date: NotRequired[Identifier]


class Parents(TypedDict):
    using: str
    common: bool
    date: NotRequired[str]


class DashboardTextFilter1(TypedDict):
    title: NotRequired[str]
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    case_sensitive: NotRequired[bool]
    display_as: NotRequired[str]
    mode: NotRequired[
        Literal['readonly', 'hidden', 'active']
    ]
    selection_type: NotRequired[
        Literal['list', 'text', 'listOrText']
    ]
    parents: NotRequired[list[str | Parents]]
    metric_filters: NotRequired[list[str]]
    type: Literal['text_filter']
    condition: Literal['is', 'isNot']
    values: list[str | None]


class DashboardTextFilter2(TypedDict):
    title: NotRequired[str]
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    case_sensitive: NotRequired[bool]
    display_as: NotRequired[str]
    mode: NotRequired[
        Literal['readonly', 'hidden', 'active']
    ]
    selection_type: NotRequired[
        Literal['list', 'text', 'listOrText']
    ]
    parents: NotRequired[list[str | Parents]]
    metric_filters: NotRequired[list[str]]
    type: Literal['text_filter']
    condition: Literal['contains', 'doesNotContain', 'startsWith', 'doesNotStartWith', 'endsWith', 'doesNotEndWith']
    value: str


DashboardTextFilter: TypeAlias = DashboardTextFilter1 | DashboardTextFilter2


DateFilterGranularity: TypeAlias = Literal['SECOND', 'MINUTE', 'HOUR', 'DAY', 'WEEK', 'WEEK_US', 'MONTH', 'QUARTER', 'YEAR', 'FISCAL_YEAR', 'FISCAL_QUARTER', 'FISCAL_MONTH']


class DashboardStateSelect(TypedDict):
    include: list[str]


class DashboardStateMultiselect1(TypedDict):
    include: list[str]


class DashboardStateMultiselect2(TypedDict):
    exclude: list[str]


DashboardStateMultiselect: TypeAlias = (
    DashboardStateMultiselect1 | DashboardStateMultiselect2
)


class MvfCondition1(TypedDict):
    condition: NotRequired[
        Literal['GREATER_THAN', 'GREATER_THAN_OR_EQUAL_TO', 'LESS_THAN', 'LESS_THAN_OR_EQUAL_TO', 'EQUAL_TO', 'NOT_EQUAL_TO', 'BETWEEN', 'NOT_BETWEEN']
    ]


class MvfCondition2(TypedDict):
    condition: Literal['GREATER_THAN', 'GREATER_THAN_OR_EQUAL_TO', 'LESS_THAN', 'LESS_THAN_OR_EQUAL_TO', 'EQUAL_TO', 'NOT_EQUAL_TO']
    value: float


MvfCondition3 = TypedDict(
    'MvfCondition3',
    {
        'condition': Literal['BETWEEN', 'NOT_BETWEEN'],
        'from': float,
        'to': float,
    },
)


MvfCondition: TypeAlias = MvfCondition1 | MvfCondition2 | MvfCondition3


class State(TypedDict):
    include: NotRequired[list[str | float | bool]]
    exclude: NotRequired[list[str | float | bool]]


class QueryAttributeFilter(TypedDict):
    type: Literal['attribute_filter']
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    display_as: NotRequired[str]
    state: NotRequired[State]


class QueryTextFilter1(TypedDict):
    type: Literal['text_filter']
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    case_sensitive: NotRequired[bool]
    display_as: NotRequired[str]
    condition: Literal['is', 'isNot']
    values: list[str | None]


class QueryTextFilter2(TypedDict):
    type: Literal['text_filter']
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    case_sensitive: NotRequired[bool]
    display_as: NotRequired[str]
    condition: Literal['contains', 'doesNotContain', 'startsWith', 'doesNotStartWith', 'endsWith', 'doesNotEndWith']
    value: str


QueryTextFilter: TypeAlias = QueryTextFilter1 | QueryTextFilter2


class QueryMetricValueFilter1(TypedDict):
    type: Literal['metric_value_filter']
    using: MetricIdentifier | str
    conditions: list[MvfCondition]
    null_values_as_zero: NotRequired[bool]
    dimensionality: NotRequired[
        list[LabelIdentifier | ComputedAttributeIdentifier | str]
    ]


class QueryMetricValueFilter2(TypedDict):
    type: Literal['metric_value_filter']
    using: MetricIdentifier | str
    condition: Literal['GREATER_THAN', 'GREATER_THAN_OR_EQUAL_TO', 'LESS_THAN', 'LESS_THAN_OR_EQUAL_TO', 'EQUAL_TO', 'NOT_EQUAL_TO']
    value: float
    null_values_as_zero: NotRequired[bool]
    dimensionality: NotRequired[
        list[LabelIdentifier | ComputedAttributeIdentifier | str]
    ]


QueryMetricValueFilter3 = TypedDict(
    'QueryMetricValueFilter3',
    {
        'type': Literal['metric_value_filter'],
        'using': MetricIdentifier | str,
        'condition': Literal['BETWEEN', 'NOT_BETWEEN'],
        'from': float,
        'to': float,
        'null_values_as_zero': NotRequired[bool],
        'dimensionality': NotRequired[
            list[LabelIdentifier | ComputedAttributeIdentifier | str]
        ],
    },
)


class QueryMetricValueFilter4(TypedDict):
    type: Literal['metric_value_filter']
    using: MetricIdentifier | str
    conditions: NotRequired[list[MvfCondition]]
    dimensionality: NotRequired[
        list[LabelIdentifier | ComputedAttributeIdentifier | str]
    ]


QueryMetricValueFilter: TypeAlias = (
    QueryMetricValueFilter1
    | QueryMetricValueFilter2
    | QueryMetricValueFilter3
    | QueryMetricValueFilter4
)


class QueryRankingFilter1(TypedDict):
    type: Literal['ranking_filter']
    using: MetricIdentifier | str
    attribute: NotRequired[LabelIdentifier | ComputedAttributeIdentifier | str]
    bottom: float
    top: NotRequired[float]
    strict_limit_of_rows: NotRequired[bool]


class QueryRankingFilter2(TypedDict):
    type: Literal['ranking_filter']
    using: MetricIdentifier | str
    attribute: NotRequired[LabelIdentifier | ComputedAttributeIdentifier | str]
    bottom: NotRequired[float]
    top: float
    strict_limit_of_rows: NotRequired[bool]


QueryRankingFilter: TypeAlias = QueryRankingFilter1 | QueryRankingFilter2


QueryAbsoluteGranularityDateFilter1 = TypedDict(
    'QueryAbsoluteGranularityDateFilter1',
    {
        'type': Literal['date_filter'],
        'using': str,
        'granularity': Literal['WEEK'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryAbsoluteGranularityDateFilter2 = TypedDict(
    'QueryAbsoluteGranularityDateFilter2',
    {
        'type': Literal['date_filter'],
        'using': str,
        'granularity': Literal['MONTH'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryAbsoluteGranularityDateFilter3 = TypedDict(
    'QueryAbsoluteGranularityDateFilter3',
    {
        'type': Literal['date_filter'],
        'using': str,
        'granularity': Literal['QUARTER'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryAbsoluteGranularityDateFilter4 = TypedDict(
    'QueryAbsoluteGranularityDateFilter4',
    {
        'type': Literal['date_filter'],
        'using': str,
        'granularity': Literal['YEAR'],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryAbsoluteGranularityDateFilter: TypeAlias = (
    QueryAbsoluteGranularityDateFilter1
    | QueryAbsoluteGranularityDateFilter2
    | QueryAbsoluteGranularityDateFilter3
    | QueryAbsoluteGranularityDateFilter4
)


class Using(TypedDict):
    SUM: NotRequired[str]
    AVG: NotRequired[str]
    MAX: NotRequired[str]
    MIN: NotRequired[str]
    MED: NotRequired[str]
    NAT: NotRequired[str]


class WidthItem(TypedDict):
    value: NotRequired[float | Literal['auto']]
    allowGrowToFit: NotRequired[bool]
    using: NotRequired[list[str | dict[str, str] | Using]]


SimpleColorItem: TypeAlias = float | str


class LineStyleMapping1(TypedDict):
    style: NotRequired[Literal['solid', 'dashed', 'dotted']]
    width: NotRequired[Literal[1, 2, 3, 4]]


LineStyleMapping: TypeAlias = dict[str, LineStyleMapping1]


ComplexColorItem: TypeAlias = float | str


TimezoneId: TypeAlias = Literal['$browserDetected'] | str


class IgnoredDrillDown1(TypedDict):
    hierarchy: str
    on: str


class IgnoredDrillDown2(TypedDict):
    template: Literal['default']
    on: str


IgnoredDrillDown: TypeAlias = IgnoredDrillDown1 | IgnoredDrillDown2


class IgnoredDrillDownsIntersection(TypedDict):
    attributes: list[str]
    hierarchy: IgnoredDrillDown


InteractionIgnoredIntersectionAttributes: TypeAlias = list[str]


InteractionIgnoredDashboardFilters: TypeAlias = list[str]


InteractionIncludedSourceInsightFilters: TypeAlias = list[str]


InteractionIncludedSourceMeasureFilters: TypeAlias = list[str]


class InteractionFiltersExclude(TypedDict):
    drilled_datapoint: NotRequired[InteractionIgnoredIntersectionAttributes]
    dashboard_filters: NotRequired[InteractionIgnoredDashboardFilters]


class InteractionFiltersInclude(TypedDict):
    visualization_filters: NotRequired[InteractionIncludedSourceInsightFilters]
    metric_filters: NotRequired[InteractionIncludedSourceMeasureFilters]


InteractionClickOn: TypeAlias = str


class InteractionFilters(TypedDict):
    exclude: NotRequired[InteractionFiltersExclude]
    include: NotRequired[InteractionFiltersInclude]


SourceColumn: TypeAlias = str


DataType: TypeAlias = Literal['INT', 'STRING', 'DATE', 'NUMERIC', 'TIMESTAMP', 'TIMESTAMP_TZ', 'BOOLEAN', 'HLL']


class Source(TypedDict):
    source_column: SourceColumn
    data_type: DataType
    target: str
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]


GeoCollectionKind: TypeAlias = Literal['STATIC', 'CUSTOM']


class Name(TypedDict):
    visible: NotRequired[bool]
    position: NotRequired[Literal['low', 'middle', 'high']]


class Values(TypedDict):
    visible: NotRequired[bool]
    rotation: NotRequired[float]


class PublisherAxisDisplayV2(TypedDict):
    visible: NotRequired[bool]
    name: NotRequired[Name]
    values: NotRequired[Values]
    min: NotRequired[float]
    max: NotRequired[float]


class Legend(TypedDict):
    visible: NotRequired[bool]
    position: NotRequired[Literal['auto', 'top', 'bottom', 'left', 'right']]


class Gridlines(TypedDict):
    visible: NotRequired[bool]


class DataLabels(TypedDict):
    visible: NotRequired[bool | Literal['auto']]


class DataPoints(TypedDict):
    visible: NotRequired[bool | Literal['auto']]


class PublisherVisualizationDisplayV2(TypedDict):
    legend: NotRequired[Legend]
    x_axis: NotRequired[PublisherAxisDisplayV2]
    y_axis: NotRequired[PublisherAxisDisplayV2]
    secondary_y_axis: NotRequired[PublisherAxisDisplayV2]
    gridlines: NotRequired[Gridlines]
    data_labels: NotRequired[DataLabels]
    data_points: NotRequired[DataPoints]


class Constraints1(TypedDict):
    min: NotRequired[float]
    max: NotRequired[float]


class NumberParameterDefinition(TypedDict):
    type: Literal['NUMBER']
    defaultValue: float
    constraints: NotRequired[Constraints1]


DateRangeParameterValue1 = TypedDict(
    'DateRangeParameterValue1',
    {
        'granularity': Literal['YEAR'],
        'from': NotRequired[str | int],
        'to': NotRequired[str | int],
    },
)


DateRangeParameterValue2 = TypedDict(
    'DateRangeParameterValue2',
    {
        'granularity': Literal['QUARTER'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue3 = TypedDict(
    'DateRangeParameterValue3',
    {
        'granularity': Literal['MONTH'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue4 = TypedDict(
    'DateRangeParameterValue4',
    {
        'granularity': Literal['WEEK'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue5 = TypedDict(
    'DateRangeParameterValue5',
    {
        'granularity': Literal['DAY'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue6 = TypedDict(
    'DateRangeParameterValue6',
    {
        'granularity': Literal['HOUR'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue7 = TypedDict(
    'DateRangeParameterValue7',
    {
        'granularity': Literal['MINUTE'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue8 = TypedDict(
    'DateRangeParameterValue8',
    {
        'granularity': Literal['SECOND'],
        'from': NotRequired[str],
        'to': NotRequired[str],
    },
)


DateRangeParameterValue: TypeAlias = (
    DateRangeParameterValue1
    | DateRangeParameterValue2
    | DateRangeParameterValue3
    | DateRangeParameterValue4
    | DateRangeParameterValue5
    | DateRangeParameterValue6
    | DateRangeParameterValue7
    | DateRangeParameterValue8
)


class ParameterAllowedValue(TypedDict):
    value: str
    title: NotRequired[str]


class QueryParameter(TypedDict):
    id: str
    value: str | float


BucketEmptyItem: TypeAlias = None


BucketPushpinLocationItem: TypeAlias = str


class LayerItem1(TypedDict):
    type: Literal['pushpin']
    view_by: NotRequired[list[BucketPushpinLocationItem]]


BucketGeoAreaItem: TypeAlias = str


BucketLocationItem: TypeAlias = str


class ChartFill(TypedDict):
    type: NotRequired[Literal['solid', 'pattern', 'outline']]
    pattern_name_mapping: NotRequired[
        dict[
            str,
            Literal['diagonal_grid_small', 'vertical_lines_small', 'grid_small', 'horizontal_lines_small', 'circle_small', 'flag_small', 'waffle_small', 'dot_small', 'pyramid_small', 'needle_small', 'diamond_small', 'pizza_small', 'diagonal_grid_medium', 'vertical_lines_medium', 'grid_large', 'horizontal_lines_medium', 'circle_medium', 'flag_medium', 'waffle_medium', 'dot_medium', 'pyramid_medium', 'needle_medium', 'diamond_medium', 'pizza_medium'],
        ]
    ]


class DistinctPointShapes(TypedDict):
    enabled: NotRequired[bool]
    point_shape_mapping: NotRequired[
        dict[str, Literal['circle', 'square', 'diamond', 'triangle', 'triangle-down']]
    ]


class ColumnOverride(TypedDict):
    locators: NotRequired[list[dict[str, Any]]]
    wrap_text: NotRequired[bool]
    wrap_header_text: NotRequired[bool]
    match_type: NotRequired[Literal['column', 'pivotGroup']]


class TextWrapping(TypedDict):
    wrap_text: NotRequired[bool]
    wrap_header_text: NotRequired[bool]
    column_overrides: NotRequired[list[ColumnOverride]]


class CustomTooltip(TypedDict):
    enabled: NotRequired[bool]
    content: NotRequired[str]
    placement: NotRequired[Literal['above', 'below', 'replace']]


class Target(TypedDict):
    measure: str


class Target1(TypedDict):
    attribute: str


Value = TypedDict(
    'Value',
    {
        'from': float,
        'to': float,
    },
)


Absolute = TypedDict(
    'Absolute',
    {
        'from': str,
        'to': str,
    },
)


class Value1(TypedDict):
    absolute: Absolute


Relative = TypedDict(
    'Relative',
    {
        'granularity': Literal['minute', 'hour', 'day', 'week', 'month', 'quarter', 'year'],
        'from': int,
        'to': int,
    },
)


class Value2(TypedDict):
    relative: Relative


class Format(TypedDict):
    text: NotRequired[str]
    fill: NotRequired[str]
    scope: Literal['cell', 'row']


class Condition(TypedDict):
    id: str
    operator: Literal['all', 'equal_to', 'not_equal_to', 'less_than', 'less_than_or_equal_to', 'greater_than', 'greater_than_or_equal_to', 'between', 'not_between', 'contains', 'not_contains', 'starts_with', 'not_starts_with', 'ends_with', 'not_ends_with', 'is_empty', 'is_not_empty']
    value: NotRequired[float | str | Value | Value1 | Value2]
    format: Format


class Rule(TypedDict):
    id: str
    target: Target | Target1
    conditions: list[Condition]


class SuppressedTargets(TypedDict):
    measure: str


class SuppressedTargets1(TypedDict):
    attribute: str


class ConditionalFormatting(TypedDict):
    version: NotRequired[str]
    enabled: NotRequired[bool]
    rules: NotRequired[list[Rule]]
    suppressed_targets: NotRequired[list[SuppressedTargets | SuppressedTargets1]]


Locale: TypeAlias = str


PublisherColorValueV2: TypeAlias = str


PublisherEntityDescriptionV2: TypeAlias = str


PublisherEntityTagsV2Item: TypeAlias = str


PublisherEntityTagsV2: TypeAlias = list[PublisherEntityTagsV2Item]


PublisherEntityTitleV2: TypeAlias = str


PublisherImageSourceV2: TypeAlias = str


PublisherPageNodeIdV2: TypeAlias = str


PublisherPageProportionV2: TypeAlias = float


PublisherPeriodV21 = TypedDict(
    'PublisherPeriodV21',
    {
        'granularity': Literal['SECOND', 'MINUTE', 'HOUR', 'DAY', 'WEEK', 'WEEK_US', 'MONTH', 'QUARTER', 'YEAR', 'FISCAL_YEAR', 'FISCAL_QUARTER', 'FISCAL_MONTH'],
        'from': int,
        'to': int,
    },
)


PublisherPeriodV22 = TypedDict(
    'PublisherPeriodV22',
    {
        'from': str,
        'to': str,
    },
)


PublisherPeriodV23 = TypedDict(
    'PublisherPeriodV23',
    {
        'granularity': Literal['WEEK', 'MONTH', 'QUARTER', 'YEAR'],
        'from': str,
        'to': str,
    },
)


PublisherPeriodV2: TypeAlias = (
    PublisherPeriodV21 | PublisherPeriodV22 | PublisherPeriodV23
)


PublisherPxV2: TypeAlias = float


class Context(TypedDict):
    widgets: NotRequired[list[PublisherPageNodeIdV2]]
    page_title: NotRequired[bool]
    filters: NotRequired[bool]
    other_pages: NotRequired[bool]


class PublisherTakeawayGenerationV2(TypedDict):
    instructions: NotRequired[str]
    context: NotRequired[Context]


class PublisherWidgetPlaceholderV2(TypedDict):
    hint: NotRequired[str]
    required: NotRequired[bool]


ReportPageFormat: TypeAlias = Literal['widescreen', 'a4Portrait', 'letterPortrait']


ReportPageKind: TypeAlias = Literal['cover', 'section', 'content']


class ReportPeriod(TypedDict):
    start: str
    end: str


class ReportPlaceholder1(TypedDict):
    hint: NotRequired[str]
    required: NotRequired[bool]


ReportPlaceholder: TypeAlias = bool | str | ReportPlaceholder1


ReportSlotId: TypeAlias = Identifier


class ReportText1(TypedDict):
    text: NotRequired[str]
    prompt: NotRequired[str]
    generated_at: NotRequired[str]


ReportText: TypeAlias = str | ReportText1


ReportWeight: TypeAlias = float


PublisherBorderLineStyleV2: TypeAlias = Literal['solid', 'dashed', 'dotted', 'none']


class Takeaway(TypedDict):
    generation: NotRequired[PublisherTakeawayGenerationV2]


PublisherGapValueV2: TypeAlias = (
    float
    | Literal['{theme.spacing.gap.compact}', '{theme.spacing.gap.normal}', '{theme.spacing.gap.spacious}']
)


PublisherHorizontalAlignV2: TypeAlias = Literal['left', 'center', 'right']


PublisherOpacityV2: TypeAlias = float


PublisherPaddingValueV2: TypeAlias = (
    float
    | Literal['{theme.spacing.padding.compact}', '{theme.spacing.padding.normal}', '{theme.spacing.padding.spacious}']
)


PublisherPageSizeV2: TypeAlias = Literal['widescreen']


PublisherRadiusValueV2: TypeAlias = (
    float
    | Literal['{theme.corners.small}', '{theme.corners.medium}', '{theme.corners.large}', '{theme.corners.full}']
)


PublisherShadowValueV2: TypeAlias = str


PublisherTextStyleNameV2: TypeAlias = Literal['title', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'largeText', 'normalText', 'smallText']


PublisherVerticalAlignV2: TypeAlias = Literal['top', 'center', 'bottom']


ReportAlignment: TypeAlias = Literal['start', 'center', 'end']


class ReportImageStyle(TypedDict):
    horizontal_align: NotRequired[ReportAlignment]
    vertical_align: NotRequired[ReportAlignment]


ReportTextType: TypeAlias = Literal['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'largeText', 'normalText', 'smallText']


class ReportBackgroundImage1(TypedDict):
    ref: Identifier


class ReportBackgroundImage2(TypedDict):
    id: ReportSlotId
    url: NotRequired[str]
    asset: NotRequired[Identifier]
    alt_text: NotRequired[str]
    fit: NotRequired[Literal['contain', 'cover', 'fill']]
    style: NotRequired[ReportImageStyle]
    placeholder: NotRequired[ReportPlaceholder]


ReportBackgroundImage: TypeAlias = ReportBackgroundImage1 | ReportBackgroundImage2


class AttributeHierarchy(TypedDict):
    id: Identifier
    type: Literal['attribute_hierarchy']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    attributes: list[AttributeIdentifier]


class DashboardUnboundedDateFilter(TypedDict):
    title: NotRequired[str]
    type: Literal['date_filter']
    granularity: DateFilterGranularity
    mode: NotRequired[Literal['readonly', 'hidden', 'active']]
    empty_values: NotRequired[Literal['only', 'include', 'exclude']]
    date: NotRequired[Identifier]


DashboardAbsoluteDateFilter = TypedDict(
    'DashboardAbsoluteDateFilter',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': NotRequired[DateFilterGranularity],
        'from': NotRequired[str],
        'to': NotRequired[str],
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


DashboardRelativeDateFilter = TypedDict(
    'DashboardRelativeDateFilter',
    {
        'title': NotRequired[str],
        'type': Literal['date_filter'],
        'granularity': NotRequired[DateFilterGranularity],
        'from': float,
        'to': float,
        'mode': NotRequired[Literal['readonly', 'hidden', 'active']],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'date': NotRequired[Identifier],
    },
)


class DashboardAttributeFilter1(TypedDict):
    title: NotRequired[str]
    type: Literal['attribute_filter']
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    multiselect: NotRequired[bool]
    mode: NotRequired[
        Literal['readonly', 'hidden', 'active']
    ]
    display_as: NotRequired[str]
    selection_type: NotRequired[
        Literal['list', 'text', 'listOrText']
    ]
    parents: NotRequired[list[str | Parents]]
    metric_filters: NotRequired[list[str]]
    state: NotRequired[DashboardStateSelect]


class DashboardAttributeFilter2(TypedDict):
    title: NotRequired[str]
    type: Literal['attribute_filter']
    using: AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    multiselect: NotRequired[bool]
    mode: NotRequired[
        Literal['readonly', 'hidden', 'active']
    ]
    display_as: NotRequired[str]
    selection_type: NotRequired[
        Literal['list', 'text', 'listOrText']
    ]
    parents: NotRequired[list[str | Parents]]
    metric_filters: NotRequired[list[str]]
    state: NotRequired[DashboardStateMultiselect]


DashboardAttributeFilter: TypeAlias = (
    DashboardAttributeFilter1 | DashboardAttributeFilter2
)


class DashboardMetricValueFilter(TypedDict):
    type: Literal['metric_value_filter']
    title: NotRequired[str]
    using: MetricIdentifier
    conditions: NotRequired[list[MvfCondition]]
    dimensionality: NotRequired[list[LabelIdentifier | ComputedAttributeIdentifier]]
    null_values_as_zero: NotRequired[bool]
    mode: NotRequired[Literal['readonly', 'hidden', 'active']]


DashboardFiltersNoGroups: TypeAlias = dict[
    str,
    DashboardAbsoluteGranularityDateFilter
    | DashboardUnboundedDateFilter
    | DashboardAbsoluteDateFilter
    | DashboardRelativeDateFilter
    | DashboardPeriodDateFilter
    | DashboardAttributeFilter
    | DashboardTextFilter
    | DashboardMetricValueFilter,
]


QueryDateFilter1 = TypedDict(
    'QueryDateFilter1',
    {
        'type': Literal['date_filter'],
        'using': str,
        'granularity': Literal['SECOND', 'MINUTE', 'HOUR', 'DAY', 'WEEK', 'WEEK_US', 'MONTH', 'QUARTER', 'YEAR', 'SECOND_OF_MINUTE', 'SECOND_OF_DAY', 'MINUTE_OF_HOUR', 'MINUTE_OF_DAY', 'HOUR_OF_DAY', 'DAY_OF_WEEK', 'DAY_OF_MONTH', 'DAY_OF_YEAR', 'WEEK_OF_YEAR', 'MONTH_OF_YEAR', 'QUARTER_OF_YEAR', 'FISCAL_YEAR', 'FISCAL_QUARTER', 'FISCAL_MONTH'],
        'from': NotRequired[float],
        'to': NotRequired[float],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryDateFilter2 = TypedDict(
    'QueryDateFilter2',
    {
        'type': Literal['date_filter'],
        'using': str,
        'from': NotRequired[str],
        'to': NotRequired[str],
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
        'granularity': NotRequired[Literal['SECOND', 'MINUTE', 'HOUR', 'DAY']],
    },
)


QueryDateFilter3 = TypedDict(
    'QueryDateFilter3',
    {
        'type': Literal['date_filter'],
        'using': str,
        'parameter': str,
        'with': NotRequired[dict[str, QueryAttributeFilter]],
        'empty_values': NotRequired[Literal['only', 'include', 'exclude']],
    },
)


QueryDateFilter: TypeAlias = (
    QueryAbsoluteGranularityDateFilter
    | QueryDateFilter1
    | QueryDateFilter2
    | QueryDateFilter3
)


class ComputedAttribute(TypedDict):
    id: Identifier
    type: Literal['computed_attribute']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    maql: str
    format: NotRequired[str]
    metric_type: NotRequired[Literal['UNSPECIFIED', 'CURRENCY']]
    data_type: NotRequired[
        Literal['INT', 'STRING', 'DATE', 'NUMERIC', 'TIMESTAMP', 'TIMESTAMP_TZ', 'BOOLEAN', 'HLL']
    ]
    value_type: NotRequired[
        Literal['TEXT', 'HYPERLINK', 'GEO', 'GEO_LONGITUDE', 'GEO_LATITUDE', 'GEO_AREA', 'GEO_ICON', 'IMAGE', 'HYPERLOGLOG']
    ]
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]
    show_in_ai_results: NotRequired[bool]
    locale: NotRequired[Locale]


ColorItems: TypeAlias = dict[str, ComplexColorItem]


class ColorDefinition(TypedDict):
    total: NotRequired[SimpleColorItem]
    negative: NotRequired[SimpleColorItem]
    positive: NotRequired[SimpleColorItem]


class Plugins(TypedDict):
    id: Identifier
    parameters: NotRequired[dict[str, Any] | list[Any] | str | float | bool | None]


class Permissions(TypedDict):
    VIEW: NotRequired[Permission]
    EDIT: NotRequired[Permission]
    SHARE: NotRequired[Permission]


class TimezoneConfig(TypedDict):
    timezone_id: NotRequired[TimezoneId]
    show_timezone_info: NotRequired[bool]
    allow_user_override_in_view_mode: NotRequired[bool]


class StringDashboardParameter(TypedDict):
    id: Identifier
    type: Literal['STRING']
    value: NotRequired[str]
    title: NotRequired[Title]
    mode: NotRequired[Literal['readonly', 'hidden', 'active']]


class NumberDashboardParameter(TypedDict):
    id: Identifier
    type: Literal['NUMBER']
    value: NotRequired[float]
    title: NotRequired[Title]
    mode: NotRequired[Literal['readonly', 'hidden', 'active']]


class Widget1(TypedDict):
    id: NotRequired[Identifier]
    content: str
    columns: NotRequired[Literal[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]
    rows: NotRequired[float]


class InteractionOpenPlainUrl(TypedDict):
    click_on: InteractionClickOn
    open_url: str
    ignored_intersection_attributes: NotRequired[
        InteractionIgnoredIntersectionAttributes
    ]


class OpenUrl(TypedDict):
    href: NotRequired[
        AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    ]
    label: NotRequired[
        AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    ]


class InteractionOpenParamUrl(TypedDict):
    click_on: InteractionClickOn
    open_url: OpenUrl
    ignored_intersection_attributes: NotRequired[
        InteractionIgnoredIntersectionAttributes
    ]


class InteractionOpenDashboard(TypedDict):
    click_on: InteractionClickOn
    open_dashboard: str
    open_dashboard_tab: NotRequired[str]
    filters: NotRequired[InteractionFilters]


class InteractionOpenVisualization(TypedDict):
    click_on: InteractionClickOn
    open_visualization: str
    filters: NotRequired[InteractionFilters]


class DateDataset(TypedDict):
    id: Identifier
    type: Literal['date']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    title_base: NotRequired[str]
    title_pattern: NotRequired[str]
    granularities: NotRequired[
        list[
            Literal['SECOND', 'MINUTE', 'HOUR', 'DAY', 'WEEK', 'WEEK_US', 'MONTH', 'QUARTER', 'YEAR', 'SECOND_OF_MINUTE', 'SECOND_OF_DAY', 'MINUTE_OF_HOUR', 'MINUTE_OF_DAY', 'HOUR_OF_DAY', 'DAY_OF_WEEK', 'DAY_OF_WEEK_EU', 'DAY_OF_MONTH', 'DAY_OF_YEAR', 'DAY_OF_QUARTER', 'WEEK_OF_YEAR', 'WEEK_OF_YEAR_EU', 'WEEK_OF_QUARTER_EU', 'WEEK_OF_QUARTER', 'MONTH_OF_YEAR', 'MONTH_OF_QUARTER', 'QUARTER_OF_YEAR', 'FISCAL_YEAR', 'FISCAL_QUARTER', 'FISCAL_MONTH']
        ]
    ]


class Reference(TypedDict):
    dataset: str
    sources: list[Source]
    multi_directional: NotRequired[bool]


class WorkspaceDataFilter(TypedDict):
    filter_id: str
    source_column: SourceColumn
    data_type: DataType


class Fact(TypedDict):
    type: Literal['fact']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    source_column: NotRequired[SourceColumn]
    data_type: DataType
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]


class AggregatedFact(TypedDict):
    type: Literal['aggregated_fact']
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    source_column: NotRequired[SourceColumn]
    data_type: DataType
    aggregated_as: Literal['MIN', 'MAX', 'SUM', 'APPROXIMATE_COUNT']
    assigned_to: str
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]


class Collection(TypedDict):
    id: str
    kind: NotRequired[GeoCollectionKind]


class GeoAreaConfig(TypedDict):
    collection: Collection


class LabelTranslation(TypedDict):
    source_column: SourceColumn
    locale: Locale


class Metric(TypedDict):
    id: Identifier
    type: Literal['metric']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    maql: str
    format: NotRequired[str]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]


class PublisherChartStyleV2(TypedDict):
    font_size: NotRequired[PublisherPxV2]
    text_color: NotRequired[PublisherColorValueV2]
    axis_line_color: NotRequired[PublisherColorValueV2]
    axis_name_color: NotRequired[PublisherColorValueV2]
    axis_name_size: NotRequired[PublisherPxV2]
    axis_value_color: NotRequired[PublisherColorValueV2]
    axis_value_size: NotRequired[PublisherPxV2]
    grid_color: NotRequired[PublisherColorValueV2]
    plot_line_color: NotRequired[PublisherColorValueV2]
    legend_color: NotRequired[PublisherColorValueV2]
    legend_size: NotRequired[PublisherPxV2]
    data_label_color: NotRequired[PublisherColorValueV2]
    data_label_size: NotRequired[PublisherPxV2]


class PublisherTableStyleV2(TypedDict):
    font_size: NotRequired[PublisherPxV2]
    row_height: NotRequired[PublisherPxV2]
    grid_color: NotRequired[PublisherColorValueV2]
    value_color: NotRequired[PublisherColorValueV2]
    null_value_color: NotRequired[PublisherColorValueV2]
    header_label_color: NotRequired[PublisherColorValueV2]
    header_background_color: NotRequired[PublisherColorValueV2]
    total_value_color: NotRequired[PublisherColorValueV2]
    total_background_color: NotRequired[PublisherColorValueV2]
    subtotal_background_color: NotRequired[PublisherColorValueV2]


class PublisherHeadlineStyleV2(TypedDict):
    primary_value_color: NotRequired[PublisherColorValueV2]
    primary_value_size: NotRequired[PublisherPxV2]
    secondary_value_color: NotRequired[PublisherColorValueV2]
    secondary_value_size: NotRequired[PublisherPxV2]
    positive_color: NotRequired[PublisherColorValueV2]
    negative_color: NotRequired[PublisherColorValueV2]


class Constraints(TypedDict):
    minLength: NotRequired[int]
    maxLength: NotRequired[int]
    allowedValues: NotRequired[list[ParameterAllowedValue]]


class StringParameterDefinition(TypedDict):
    type: Literal['STRING']
    defaultValue: str
    constraints: NotRequired[Constraints]


class DateRangeParameterDefinition(TypedDict):
    type: Literal['DATE_RANGE']
    defaultValue: DateRangeParameterValue


class Plugin(TypedDict):
    id: Identifier
    type: Literal['plugin']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    url: str


QueryParameters: TypeAlias = list[QueryParameter]


class QueryField1(TypedDict):
    title: NotRequired[Title]
    show_all_values: NotRequired[bool]
    using: str


class QueryField4(TypedDict):
    title: NotRequired[Title]
    maql: str


class QueryField5(TypedDict):
    title: NotRequired[Title]
    operator: Literal['SUM', 'DIFFERENCE', 'MULTIPLICATION', 'RATIO', 'CHANGE']
    using: list[str]


class QueryField6(TypedDict):
    title: NotRequired[Title]
    type: Literal['PREVIOUS_YEAR']
    using: str
    date_filter: str


class QueryField7(TypedDict):
    title: NotRequired[Title]
    type: Literal['PREVIOUS_PERIOD']
    using: str
    date_filter: str
    period: NotRequired[float]


class QueryAttributeSort(TypedDict):
    type: Literal['attribute_sort']
    by: str | AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    direction: Literal['ASC', 'DESC']
    aggregation: NotRequired[Literal['SUM']]


class Metrics(TypedDict):
    by: str | AttributeIdentifier | LabelIdentifier | ComputedAttributeIdentifier
    element: NotRequired[str]
    function: NotRequired[Literal['SUM', 'AVG', 'MIN', 'MAX', 'MED', 'NAT']]


class QueryMetricSort(TypedDict):
    type: Literal['metric_sort']
    direction: Literal['ASC', 'DESC']
    metrics: list[str | Metrics]


class LayerItem2(TypedDict):
    type: Literal['area']
    view_by: NotRequired[list[BucketGeoAreaItem]]


class TotalItem(TypedDict):
    type: Literal['SUM', 'AVG', 'MAX', 'MIN', 'MED', 'NAT']
    title: NotRequired[Title]
    using: str


class Config(TypedDict):
    widths: NotRequired[list[WidthItem]]
    colors: NotRequired[ColorItems]
    color: NotRequired[ColorDefinition]
    column_header: NotRequired[str]
    metrics_in: NotRequired[str]
    data_labels: NotRequired[bool | Literal['auto']]
    data_labels_style: NotRequired[Literal['auto', 'backplate']]
    chart_fill: NotRequired[ChartFill]
    data_points: NotRequired[bool | Literal['auto']]
    line_shape: NotRequired[Literal['linear', 'spline', 'stepped']]
    data_totals: NotRequired[bool | Literal['auto']]
    orientation: NotRequired[str]
    legend_enabled: NotRequired[bool]
    legend_position: NotRequired[str]
    xaxis_format: NotRequired[str]
    xaxis_max: NotRequired[float]
    xaxis_min: NotRequired[float]
    xaxis_name_position: NotRequired[str]
    xaxis_name_visible: NotRequired[bool]
    xaxis_rotation: NotRequired[str]
    xaxis_visible: NotRequired[bool]
    xaxis_labels: NotRequired[bool]
    yaxis_name_position: NotRequired[str]
    yaxis_name_visible: NotRequired[bool]
    yaxis_rotation: NotRequired[str]
    yaxis_visible: NotRequired[bool]
    yaxis_labels: NotRequired[bool]
    yaxis_format: NotRequired[str]
    yaxis_max: NotRequired[float]
    yaxis_min: NotRequired[float]
    grid_enabled: NotRequired[bool]
    stack_measures_to_100: NotRequired[bool]
    stack_measures: NotRequired[bool]
    continuous_line: NotRequired[bool]
    render_as: NotRequired[Literal['filled', 'outline']]
    grid_line_shape: NotRequired[Literal['polygon', 'circle']]
    distinct_point_shapes: NotRequired[DistinctPointShapes]
    total_enabled: NotRequired[bool]
    total_name: NotRequired[str]
    comparison_enabled: NotRequired[bool]
    comparison_type: NotRequired[str]
    format: NotRequired[str]
    position: NotRequired[str]
    indicator_arrow: NotRequired[bool]
    indicator_colors: NotRequired[bool]
    indicator_color_equals: NotRequired[SimpleColorItem]
    indicator_color_negative: NotRequired[SimpleColorItem]
    indicator_color_positive: NotRequired[SimpleColorItem]
    label_default: NotRequired[str]
    label_conditional: NotRequired[bool]
    label_equals: NotRequired[str]
    label_negative: NotRequired[str]
    label_positive: NotRequired[str]
    yaxis_primary_type: NotRequired[Literal['column', 'area', 'line']]
    yaxis_primary_format: NotRequired[str]
    yaxis_primary_max: NotRequired[float]
    yaxis_primary_min: NotRequired[float]
    yaxis_primary_name_position: NotRequired[str]
    yaxis_primary_name_visible: NotRequired[bool]
    yaxis_primary_rotation: NotRequired[str]
    yaxis_primary_visible: NotRequired[bool]
    yaxis_primary_labels: NotRequired[bool]
    yaxis_secondary_type: NotRequired[Literal['column', 'area', 'line']]
    yaxis_secondary_format: NotRequired[str]
    yaxis_secondary_max: NotRequired[float]
    yaxis_secondary_min: NotRequired[float]
    yaxis_secondary_name_position: NotRequired[str]
    yaxis_secondary_name_visible: NotRequired[bool]
    yaxis_secondary_rotation: NotRequired[str]
    yaxis_secondary_visible: NotRequired[bool]
    yaxis_secondary_labels: NotRequired[bool]
    yaxis_secondary_show_on_right: NotRequired[bool]
    xaxis_secondary_format: NotRequired[str]
    xaxis_secondary_max: NotRequired[float]
    xaxis_secondary_min: NotRequired[float]
    xaxis_secondary_name_position: NotRequired[str]
    xaxis_secondary_name_visible: NotRequired[bool]
    xaxis_secondary_rotation: NotRequired[str]
    xaxis_secondary_visible: NotRequired[bool]
    xaxis_secondary_labels: NotRequired[bool]
    tooltip_text: NotRequired[str]
    viewport: NotRequired[
        Literal['auto', 'continent_af', 'continent_as', 'continent_au', 'continent_eu', 'continent_na', 'continent_sa', 'world', 'custom']
    ]
    basemap: NotRequired[str]
    viewport_pan: NotRequired[bool]
    viewport_zoom: NotRequired[bool]
    center_lat: NotRequired[float]
    center_lng: NotRequired[float]
    zoom_level: NotRequired[float]
    group_nearby_points: NotRequired[bool]
    min_size: NotRequired[
        Literal['0.5x', '0.75x', 'normal', '1.25x', '1.5x', 'default']
    ]
    max_size: NotRequired[
        Literal['0.5x', '0.75x', 'normal', '1.25x', '1.5x', 'default']
    ]
    shape_type: NotRequired[Literal['circle', 'iconByValue', 'oneIcon']]
    icon: NotRequired[str]
    viewport_bounds_ne_lat: NotRequired[float]
    viewport_bounds_ne_lng: NotRequired[float]
    viewport_bounds_sw_lat: NotRequired[float]
    viewport_bounds_sw_lng: NotRequired[float]
    row_height: NotRequired[Literal['small', 'medium', 'large']]
    cell_vertical_align: NotRequired[Literal['top', 'middle', 'bottom']]
    cell_text_wrapping: NotRequired[Literal['clip', 'wrap']]
    cell_image_sizing: NotRequired[Literal['fit', 'fill']]
    forecast_enabled: NotRequired[bool]
    forecast_confidence: NotRequired[float]
    forecast_period: NotRequired[float]
    forecast_seasonal: NotRequired[bool]
    anomaly_detection_enabled: NotRequired[bool]
    anomaly_detection_sensitivity: NotRequired[Literal['low', 'medium', 'high']]
    anomaly_detection_size: NotRequired[Literal['small', 'medium', 'big']]
    anomaly_detection_color: NotRequired[SimpleColorItem]
    clustering_enabled: NotRequired[bool]
    clustering_amount: NotRequired[float]
    clustering_threshold: NotRequired[float]
    disable_drill_down: NotRequired[bool]
    disable_drill_into_url: NotRequired[bool]
    disable_alerts: NotRequired[bool]
    disable_scheduled_exports: NotRequired[bool]
    disable_key_drive_analysis: NotRequired[dict[str, bool]]
    text_wrapping: NotRequired[TextWrapping]
    pagination: NotRequired[bool]
    page_size: NotRequired[float]
    grand_totals_position: NotRequired[
        Literal['pinnedBottom', 'pinnedTop', 'bottom', 'top']
    ]
    enable_accessibility: NotRequired[bool]
    line_style_control_metrics: NotRequired[list[str]]
    line_style_excluded_metrics: NotRequired[list[str]]
    custom_tooltip: NotRequired[CustomTooltip]
    line_style_mapping: NotRequired[LineStyleMapping]
    conditional_formatting: NotRequired[ConditionalFormatting]


class PublisherContainerStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    padding: NotRequired[PublisherPaddingValueV2]
    padding_top: NotRequired[PublisherPaddingValueV2]
    padding_right: NotRequired[PublisherPaddingValueV2]
    padding_bottom: NotRequired[PublisherPaddingValueV2]
    padding_left: NotRequired[PublisherPaddingValueV2]
    border_width: NotRequired[PublisherPxV2]
    border_style: NotRequired[PublisherBorderLineStyleV2]
    border_color: NotRequired[PublisherColorValueV2]
    border_top_width: NotRequired[PublisherPxV2]
    border_top_style: NotRequired[PublisherBorderLineStyleV2]
    border_top_color: NotRequired[PublisherColorValueV2]
    border_right_width: NotRequired[PublisherPxV2]
    border_right_style: NotRequired[PublisherBorderLineStyleV2]
    border_right_color: NotRequired[PublisherColorValueV2]
    border_bottom_width: NotRequired[PublisherPxV2]
    border_bottom_style: NotRequired[PublisherBorderLineStyleV2]
    border_bottom_color: NotRequired[PublisherColorValueV2]
    border_left_width: NotRequired[PublisherPxV2]
    border_left_style: NotRequired[PublisherBorderLineStyleV2]
    border_left_color: NotRequired[PublisherColorValueV2]
    border_radius: NotRequired[PublisherRadiusValueV2]
    border_top_left_radius: NotRequired[PublisherRadiusValueV2]
    border_top_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_left_radius: NotRequired[PublisherRadiusValueV2]
    shadow: NotRequired[PublisherShadowValueV2]
    shadow_x: NotRequired[float]
    shadow_y: NotRequired[float]
    shadow_blur: NotRequired[PublisherPxV2]
    shadow_spread: NotRequired[float]
    shadow_color: NotRequired[PublisherColorValueV2]
    shadow_opacity: NotRequired[PublisherOpacityV2]
    opacity: NotRequired[PublisherOpacityV2]
    text_style: NotRequired[PublisherTextStyleNameV2]
    text_color: NotRequired[PublisherColorValueV2]
    horizontal_align: NotRequired[Literal['left', 'center', 'right', 'justify']]
    vertical_align: NotRequired[PublisherVerticalAlignV2]
    font_size: NotRequired[PublisherPxV2]
    font_weight: NotRequired[float]
    font_style: NotRequired[Literal['normal', 'italic']]
    line_height: NotRequired[float]
    letter_spacing: NotRequired[float]
    text_transform: NotRequired[Literal['none', 'uppercase', 'lowercase', 'capitalize']]
    text_overflow: NotRequired[Literal['shrink', 'clip', 'ellipsis']]
    gap: NotRequired[PublisherGapValueV2]


class PublisherImageWidgetStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    padding: NotRequired[PublisherPaddingValueV2]
    padding_top: NotRequired[PublisherPaddingValueV2]
    padding_right: NotRequired[PublisherPaddingValueV2]
    padding_bottom: NotRequired[PublisherPaddingValueV2]
    padding_left: NotRequired[PublisherPaddingValueV2]
    border_width: NotRequired[PublisherPxV2]
    border_style: NotRequired[PublisherBorderLineStyleV2]
    border_color: NotRequired[PublisherColorValueV2]
    border_top_width: NotRequired[PublisherPxV2]
    border_top_style: NotRequired[PublisherBorderLineStyleV2]
    border_top_color: NotRequired[PublisherColorValueV2]
    border_right_width: NotRequired[PublisherPxV2]
    border_right_style: NotRequired[PublisherBorderLineStyleV2]
    border_right_color: NotRequired[PublisherColorValueV2]
    border_bottom_width: NotRequired[PublisherPxV2]
    border_bottom_style: NotRequired[PublisherBorderLineStyleV2]
    border_bottom_color: NotRequired[PublisherColorValueV2]
    border_left_width: NotRequired[PublisherPxV2]
    border_left_style: NotRequired[PublisherBorderLineStyleV2]
    border_left_color: NotRequired[PublisherColorValueV2]
    border_radius: NotRequired[PublisherRadiusValueV2]
    border_top_left_radius: NotRequired[PublisherRadiusValueV2]
    border_top_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_left_radius: NotRequired[PublisherRadiusValueV2]
    shadow: NotRequired[PublisherShadowValueV2]
    shadow_x: NotRequired[float]
    shadow_y: NotRequired[float]
    shadow_blur: NotRequired[PublisherPxV2]
    shadow_spread: NotRequired[float]
    shadow_color: NotRequired[PublisherColorValueV2]
    shadow_opacity: NotRequired[PublisherOpacityV2]
    opacity: NotRequired[PublisherOpacityV2]
    fit: NotRequired[Literal['contain', 'cover', 'fill']]
    horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    vertical_align: NotRequired[PublisherVerticalAlignV2]


class PublisherTextWidgetStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    padding: NotRequired[PublisherPaddingValueV2]
    padding_top: NotRequired[PublisherPaddingValueV2]
    padding_right: NotRequired[PublisherPaddingValueV2]
    padding_bottom: NotRequired[PublisherPaddingValueV2]
    padding_left: NotRequired[PublisherPaddingValueV2]
    border_width: NotRequired[PublisherPxV2]
    border_style: NotRequired[PublisherBorderLineStyleV2]
    border_color: NotRequired[PublisherColorValueV2]
    border_top_width: NotRequired[PublisherPxV2]
    border_top_style: NotRequired[PublisherBorderLineStyleV2]
    border_top_color: NotRequired[PublisherColorValueV2]
    border_right_width: NotRequired[PublisherPxV2]
    border_right_style: NotRequired[PublisherBorderLineStyleV2]
    border_right_color: NotRequired[PublisherColorValueV2]
    border_bottom_width: NotRequired[PublisherPxV2]
    border_bottom_style: NotRequired[PublisherBorderLineStyleV2]
    border_bottom_color: NotRequired[PublisherColorValueV2]
    border_left_width: NotRequired[PublisherPxV2]
    border_left_style: NotRequired[PublisherBorderLineStyleV2]
    border_left_color: NotRequired[PublisherColorValueV2]
    border_radius: NotRequired[PublisherRadiusValueV2]
    border_top_left_radius: NotRequired[PublisherRadiusValueV2]
    border_top_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_left_radius: NotRequired[PublisherRadiusValueV2]
    shadow: NotRequired[PublisherShadowValueV2]
    shadow_x: NotRequired[float]
    shadow_y: NotRequired[float]
    shadow_blur: NotRequired[PublisherPxV2]
    shadow_spread: NotRequired[float]
    shadow_color: NotRequired[PublisherColorValueV2]
    shadow_opacity: NotRequired[PublisherOpacityV2]
    opacity: NotRequired[PublisherOpacityV2]
    text_style: NotRequired[PublisherTextStyleNameV2]
    text_color: NotRequired[PublisherColorValueV2]
    horizontal_align: NotRequired[Literal['left', 'center', 'right', 'justify']]
    vertical_align: NotRequired[PublisherVerticalAlignV2]
    font_size: NotRequired[PublisherPxV2]
    font_weight: NotRequired[float]
    font_style: NotRequired[Literal['normal', 'italic']]
    line_height: NotRequired[float]
    letter_spacing: NotRequired[float]
    text_transform: NotRequired[Literal['none', 'uppercase', 'lowercase', 'capitalize']]
    text_overflow: NotRequired[Literal['shrink', 'clip', 'ellipsis']]


class PublisherVisualizationStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    padding: NotRequired[PublisherPaddingValueV2]
    padding_top: NotRequired[PublisherPaddingValueV2]
    padding_right: NotRequired[PublisherPaddingValueV2]
    padding_bottom: NotRequired[PublisherPaddingValueV2]
    padding_left: NotRequired[PublisherPaddingValueV2]
    border_width: NotRequired[PublisherPxV2]
    border_style: NotRequired[PublisherBorderLineStyleV2]
    border_color: NotRequired[PublisherColorValueV2]
    border_top_width: NotRequired[PublisherPxV2]
    border_top_style: NotRequired[PublisherBorderLineStyleV2]
    border_top_color: NotRequired[PublisherColorValueV2]
    border_right_width: NotRequired[PublisherPxV2]
    border_right_style: NotRequired[PublisherBorderLineStyleV2]
    border_right_color: NotRequired[PublisherColorValueV2]
    border_bottom_width: NotRequired[PublisherPxV2]
    border_bottom_style: NotRequired[PublisherBorderLineStyleV2]
    border_bottom_color: NotRequired[PublisherColorValueV2]
    border_left_width: NotRequired[PublisherPxV2]
    border_left_style: NotRequired[PublisherBorderLineStyleV2]
    border_left_color: NotRequired[PublisherColorValueV2]
    border_radius: NotRequired[PublisherRadiusValueV2]
    border_top_left_radius: NotRequired[PublisherRadiusValueV2]
    border_top_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_right_radius: NotRequired[PublisherRadiusValueV2]
    border_bottom_left_radius: NotRequired[PublisherRadiusValueV2]
    shadow: NotRequired[PublisherShadowValueV2]
    shadow_x: NotRequired[float]
    shadow_y: NotRequired[float]
    shadow_blur: NotRequired[PublisherPxV2]
    shadow_spread: NotRequired[float]
    shadow_color: NotRequired[PublisherColorValueV2]
    shadow_opacity: NotRequired[PublisherOpacityV2]
    opacity: NotRequired[PublisherOpacityV2]
    chart: NotRequired[PublisherChartStyleV2]
    table: NotRequired[PublisherTableStyleV2]
    headline: NotRequired[PublisherHeadlineStyleV2]


class ReportImage1(TypedDict):
    url: NotRequired[str]
    asset: NotRequired[Identifier]
    alt_text: NotRequired[str]
    fit: NotRequired[Literal['contain', 'cover', 'fill']]
    style: NotRequired[ReportImageStyle]
    placeholder: NotRequired[ReportPlaceholder]


ReportImage: TypeAlias = str | ReportImage1


class ReportVariable(TypedDict):
    name: str
    title: NotRequired[Title]
    description: NotRequired[Description]
    default: NotRequired[str]


class PublisherDocumentDefaultsV2(TypedDict):
    page_size: NotRequired[PublisherPageSizeV2]
    takeaway: NotRequired[Takeaway]
    period: NotRequired[PublisherPeriodV2]


class PublisherDocumentStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    gap: NotRequired[PublisherGapValueV2]


class PublisherPageStyleV2(TypedDict):
    background_color: NotRequired[PublisherColorValueV2]
    background_opacity: NotRequired[PublisherOpacityV2]
    background_image: NotRequired[PublisherImageSourceV2]
    background_image_opacity: NotRequired[PublisherOpacityV2]
    background_fit: NotRequired[Literal['cover', 'contain', 'fill', 'tile']]
    background_horizontal_align: NotRequired[PublisherHorizontalAlignV2]
    background_vertical_align: NotRequired[PublisherVerticalAlignV2]
    background_offset: NotRequired[PublisherPxV2]
    background_offset_top: NotRequired[PublisherPxV2]
    background_offset_right: NotRequired[PublisherPxV2]
    background_offset_bottom: NotRequired[PublisherPxV2]
    background_offset_left: NotRequired[PublisherPxV2]
    padding: NotRequired[PublisherPaddingValueV2]
    padding_top: NotRequired[PublisherPaddingValueV2]
    padding_right: NotRequired[PublisherPaddingValueV2]
    padding_bottom: NotRequired[PublisherPaddingValueV2]
    padding_left: NotRequired[PublisherPaddingValueV2]
    text_style: NotRequired[PublisherTextStyleNameV2]
    text_color: NotRequired[PublisherColorValueV2]
    horizontal_align: NotRequired[Literal['left', 'center', 'right', 'justify']]
    vertical_align: NotRequired[PublisherVerticalAlignV2]
    font_size: NotRequired[PublisherPxV2]
    font_weight: NotRequired[float]
    font_style: NotRequired[Literal['normal', 'italic']]
    line_height: NotRequired[float]
    letter_spacing: NotRequired[float]
    text_transform: NotRequired[Literal['none', 'uppercase', 'lowercase', 'capitalize']]
    text_overflow: NotRequired[Literal['shrink', 'clip', 'ellipsis']]
    gap: NotRequired[PublisherGapValueV2]


class PublisherTextStyleV2(TypedDict):
    text_style: NotRequired[PublisherTextStyleNameV2]
    text_color: NotRequired[PublisherColorValueV2]
    horizontal_align: NotRequired[Literal['left', 'center', 'right', 'justify']]
    vertical_align: NotRequired[PublisherVerticalAlignV2]
    font_size: NotRequired[PublisherPxV2]
    font_weight: NotRequired[float]
    font_style: NotRequired[Literal['normal', 'italic']]
    line_height: NotRequired[float]
    letter_spacing: NotRequired[float]
    text_transform: NotRequired[Literal['none', 'uppercase', 'lowercase', 'capitalize']]
    text_overflow: NotRequired[Literal['shrink', 'clip', 'ellipsis']]


class ReportBackground1(TypedDict):
    image: ReportBackgroundImage


ReportBackground: TypeAlias = str | ReportBackground1


class DashboardFilterGroup(TypedDict):
    type: Literal['filter_group']
    title: str
    filters: DashboardFiltersNoGroups


QueryFilter: TypeAlias = (
    QueryDateFilter
    | QueryAttributeFilter
    | QueryTextFilter
    | QueryMetricValueFilter
    | QueryRankingFilter
)


DashboardParameters: TypeAlias = list[
    StringDashboardParameter | NumberDashboardParameter
]


Interaction: TypeAlias = (
    InteractionOpenPlainUrl
    | InteractionOpenParamUrl
    | InteractionOpenDashboard
    | InteractionOpenVisualization
)


class VisualizationWidget(TypedDict):
    id: NotRequired[Identifier]
    visualization: str
    title: NotRequired[str | Literal[False]]
    description: NotRequired[str | Literal[False] | Literal['inherit']]
    columns: NotRequired[Literal[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]
    rows: NotRequired[float]
    date: NotRequired[Identifier]
    ignored_filters: NotRequired[list[str]]
    zoom_data: NotRequired[bool]
    interactions: NotRequired[list[Interaction]]
    ignored_drill_downs: NotRequired[list[IgnoredDrillDown]]
    ignored_drill_downs_intersections: NotRequired[list[IgnoredDrillDownsIntersection]]
    ignored_cross_filtering: NotRequired[bool]


class Label(TypedDict):
    source_column: NotRequired[SourceColumn]
    data_type: NotRequired[DataType]
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    value_type: NotRequired[
        Literal['TEXT', 'HYPERLINK', 'GEO', 'GEO_LONGITUDE', 'GEO_LATITUDE', 'GEO_ICON', 'IMAGE', 'GEO_AREA']
    ]
    geo_area_config: NotRequired[GeoAreaConfig]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    locale: NotRequired[Locale]
    translations: NotRequired[list[LabelTranslation]]
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]


class PublisherTitleWidgetV2(TypedDict):
    type: Literal['title']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    markdown: NotRequired[str]
    style: NotRequired[PublisherTextWidgetStyleV2]


class PublisherHeadingWidgetV2(TypedDict):
    type: Literal['heading']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    markdown: NotRequired[str]
    level: NotRequired[Literal[1, 2, 3, 4, 5, 6]]
    style: NotRequired[PublisherTextWidgetStyleV2]


class PublisherTextWidgetV2(TypedDict):
    type: Literal['text']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    markdown: NotRequired[str]
    decorative: NotRequired[bool]
    style: NotRequired[PublisherTextWidgetStyleV2]


class PublisherImageWidgetV2(TypedDict):
    type: Literal['image']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    source: NotRequired[PublisherImageSourceV2]
    alt_text: NotRequired[str]
    decorative: NotRequired[bool]
    style: NotRequired[PublisherImageWidgetStyleV2]


ParameterDefinition: TypeAlias = (
    StringParameterDefinition | NumberParameterDefinition | DateRangeParameterDefinition
)


QuerySort: TypeAlias = QueryAttributeSort | QueryMetricSort


class ImageSlot(TypedDict):
    id: ReportSlotId
    weight: NotRequired[ReportWeight]
    image: ReportImage
    placeholder: NotRequired[ReportPlaceholder]


class BucketItem1(TypedDict):
    field: NotRequired[str]
    format: NotRequired[str]
    axis: NotRequired[Literal['primary', 'secondary']]
    display_as: NotRequired[Literal['line', 'column', 'metric']]
    totals: NotRequired[list[TotalItem]]


BucketItem: TypeAlias = str | BucketItem1


class LayerItemBase(TypedDict):
    id: Identifier
    title: NotRequired[Title]
    type: NotRequired[Literal['pushpin', 'area']]
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem | BucketEmptyItem]]
    view_by: NotRequired[list[BucketLocationItem]]
    segment_by: NotRequired[list[BucketItem]]


DashboardFilters: TypeAlias = dict[
    str,
    DashboardAbsoluteGranularityDateFilter
    | DashboardUnboundedDateFilter
    | DashboardAbsoluteDateFilter
    | DashboardRelativeDateFilter
    | DashboardPeriodDateFilter
    | DashboardAttributeFilter
    | DashboardTextFilter
    | DashboardMetricValueFilter
    | DashboardFilterGroup,
]


class Parameter(TypedDict):
    id: Identifier
    type: Literal['parameter']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    definition: ParameterDefinition


class PublisherWidgetTitleV2(TypedDict):
    visible: NotRequired[bool]
    text: NotRequired[str]
    style: NotRequired[PublisherTextStyleV2]


QueryFilters: TypeAlias = dict[str, QueryFilter]


class ReportBoxStyle(TypedDict):
    background: NotRequired[ReportBackground]
    border_radius: NotRequired[float]
    padding: NotRequired[float]


class ReportTextStyle1(TypedDict):
    type: NotRequired[ReportTextType]
    color: NotRequired[str]
    horizontal_align: NotRequired[ReportAlignment]
    vertical_align: NotRequired[ReportAlignment]
    background: NotRequired[ReportBackground]
    border_radius: NotRequired[float]
    padding: NotRequired[float]


ReportTextStyle: TypeAlias = ReportTextType | ReportTextStyle1


class Widget2(TypedDict):
    id: NotRequired[Identifier]
    columns: NotRequired[Literal[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]
    rows: NotRequired[float]
    visualizations: list[VisualizationWidget]


class Attribute(TypedDict):
    type: Literal['attribute']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    source_column: NotRequired[SourceColumn]
    data_type: DataType
    default_view: NotRequired[str]
    sort_column: NotRequired[str]
    sort_direction: NotRequired[Literal['ASC', 'DESC']]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    locale: NotRequired[Locale]
    is_nullable: NotRequired[bool]
    null_value_join_replacement: NotRequired[str]
    labels: NotRequired[dict[str, Label]]


class PublisherVisualizationWidgetV2(TypedDict):
    type: Literal['visualization']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    visualization: NotRequired[Identifier]
    title: NotRequired[PublisherWidgetTitleV2]
    alt_text: NotRequired[str]
    date: NotRequired[Identifier]
    ignore_document_period: NotRequired[bool]
    filters: NotRequired[DashboardFilters]
    ignored_filters: NotRequired[list[str]]
    display: NotRequired[PublisherVisualizationDisplayV2]
    style: NotRequired[PublisherVisualizationStyleV2]


class PublisherTakeawayWidgetV2(TypedDict):
    type: Literal['takeaway']
    id: PublisherPageNodeIdV2
    proportion: NotRequired[PublisherPageProportionV2]
    placeholder: NotRequired[PublisherWidgetPlaceholderV2]
    locked: NotRequired[bool]
    title: NotRequired[PublisherWidgetTitleV2]
    markdown: NotRequired[str]
    generation: NotRequired[PublisherTakeawayGenerationV2]
    style: NotRequired[PublisherTextWidgetStyleV2]


QuerySorts: TypeAlias = list[QuerySort]


class QueryField2(TypedDict):
    title: NotRequired[Title]
    compute_ratio: NotRequired[bool]
    filter_by: NotRequired[QueryFilters]
    using: MetricIdentifier


class QueryField3(TypedDict):
    title: NotRequired[Title]
    compute_ratio: NotRequired[bool]
    filter_by: NotRequired[QueryFilters]
    aggregation: Literal['SUM', 'COUNT', 'APPROXIMATE_COUNT', 'AVG', 'MIN', 'MAX', 'MEDIAN', 'RUNSUM']
    using: str


QueryField: TypeAlias = (
    AttributeIdentifier
    | LabelIdentifier
    | ComputedAttributeIdentifier
    | MetricIdentifier
    | FactIdentifier
    | QueryField1
    | QueryField2
    | QueryField3
    | QueryField4
    | QueryField5
    | QueryField6
    | QueryField7
)


class VisualizationSlot(TypedDict):
    id: ReportSlotId
    weight: NotRequired[ReportWeight]
    visualization: str | None
    title: NotRequired[str | Literal[False]]
    show_title: NotRequired[bool]
    properties: NotRequired[dict[str, Any]]
    date: NotRequired[Identifier]
    ignore_report_period: NotRequired[bool]
    filters: NotRequired[DashboardFilters]
    ignored_filters: NotRequired[list[str]]
    placeholder: NotRequired[ReportPlaceholder]


class HeadingSlot(TypedDict):
    id: ReportSlotId
    weight: NotRequired[ReportWeight]
    heading: ReportText
    style: NotRequired[ReportTextStyle]
    placeholder: NotRequired[ReportPlaceholder]


class ParagraphSlot(TypedDict):
    id: ReportSlotId
    weight: NotRequired[ReportWeight]
    paragraph: ReportText
    style: NotRequired[ReportTextStyle]
    placeholder: NotRequired[ReportPlaceholder]


LayerItem: TypeAlias = LayerItemBase | LayerItem1 | LayerItem2


Fields: TypeAlias = dict[str, Attribute | Fact | AggregatedFact]


QueryFields: TypeAlias = dict[str, QueryField]


class Dataset5(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: str
    sql: NotRequired[str]
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[list[WorkspaceDataFilter]]
    data_source: NotRequired[str]
    precedence: NotRequired[float]
    dataset_type: NotRequired[Literal['standard', 'auxiliary']]


class Dataset6(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: NotRequired[str]
    sql: str
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[list[WorkspaceDataFilter]]
    data_source: NotRequired[str]
    precedence: NotRequired[float]
    dataset_type: NotRequired[Literal['standard', 'auxiliary']]


class Dataset7(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: NotRequired[Any]
    sql: NotRequired[Any]
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[Any]
    data_source: NotRequired[str]
    precedence: NotRequired[Any]
    dataset_type: Literal['auxiliary']


Dataset: TypeAlias = Dataset5 | Dataset6 | Dataset7


class Query(TypedDict):
    fields: QueryFields
    filter_by: NotRequired[QueryFilters]
    sort_by: NotRequired[QuerySorts]
    parameters: NotRequired[QueryParameters]


class Dataset2(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: str
    sql: NotRequired[str]
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[list[WorkspaceDataFilter]]
    data_source: NotRequired[str]
    precedence: NotRequired[float]
    dataset_type: NotRequired[Literal['standard', 'auxiliary']]


class Dataset3(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: NotRequired[str]
    sql: str
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[list[WorkspaceDataFilter]]
    data_source: NotRequired[str]
    precedence: NotRequired[float]
    dataset_type: NotRequired[Literal['standard', 'auxiliary']]


class Dataset4(TypedDict):
    id: Identifier
    type: Literal['dataset']
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    table_path: NotRequired[Any]
    sql: NotRequired[Any]
    primary_key: NotRequired[str | list[Identifier]]
    fields: NotRequired[Fields]
    references: NotRequired[list[Reference]]
    workspace_data_filters: NotRequired[Any]
    data_source: NotRequired[str]
    precedence: NotRequired[Any]
    dataset_type: Literal['auxiliary']


Dataset1: TypeAlias = Dataset2 | Dataset3 | Dataset4


class Visualisation1(TypedDict):
    type: Literal['table']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    rows: NotRequired[list[BucketItem]]
    columns: NotRequired[list[BucketItem]]


class Visualisation2(TypedDict):
    type: Literal['bar_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    stack_by: NotRequired[list[BucketItem]]


class Visualisation3(TypedDict):
    type: Literal['column_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    stack_by: NotRequired[list[BucketItem]]


class Visualisation4(TypedDict):
    type: Literal['line_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    trend_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]


class Visualisation5(TypedDict):
    type: Literal['area_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    stack_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]


class Visualisation6(TypedDict):
    type: Literal['scatter_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem | BucketEmptyItem]]
    view_by: NotRequired[list[BucketItem]]
    attributes: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]


class Visualisation7(TypedDict):
    type: Literal['bubble_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem | BucketEmptyItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    size_by: NotRequired[list[BucketItem]]


class Visualisation8(TypedDict):
    type: Literal['pie_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation9(TypedDict):
    type: Literal['donut_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation10(TypedDict):
    type: Literal['treemap_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]


class Visualisation11(TypedDict):
    type: Literal['pyramid_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation12(TypedDict):
    type: Literal['funnel_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation13(TypedDict):
    type: Literal['heatmap_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    rows: NotRequired[list[BucketItem]]
    columns: NotRequired[list[BucketItem]]


class Visualisation14(TypedDict):
    type: Literal['bullet_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem | BucketEmptyItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation15(TypedDict):
    type: Literal['waterfall_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


Visualisation16 = TypedDict(
    'Visualisation16',
    {
        'type': Literal['dependency_wheel_chart'],
        'id': Identifier,
        'title': NotRequired[Title],
        'description': NotRequired[Description],
        'tags': NotRequired[Tags],
        'show_in_ai_results': NotRequired[bool],
        'is_hidden': NotRequired[bool],
        'query': Query,
        'config': NotRequired[Config],
        'metrics': NotRequired[list[BucketItem]],
        'view_by': NotRequired[list[BucketItem | BucketEmptyItem]],
        'from': NotRequired[BucketItem],
        'to': NotRequired[BucketItem],
        'segment_by': NotRequired[list[Any]],
    },
)


Visualisation17 = TypedDict(
    'Visualisation17',
    {
        'type': Literal['sankey_chart'],
        'id': Identifier,
        'title': NotRequired[Title],
        'description': NotRequired[Description],
        'tags': NotRequired[Tags],
        'show_in_ai_results': NotRequired[bool],
        'is_hidden': NotRequired[bool],
        'query': Query,
        'config': NotRequired[Config],
        'metrics': NotRequired[list[BucketItem]],
        'view_by': NotRequired[list[BucketItem | BucketEmptyItem]],
        'from': NotRequired[BucketItem],
        'to': NotRequired[BucketItem],
        'segment_by': NotRequired[list[Any]],
    },
)


class Visualisation18(TypedDict):
    type: Literal['headline_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[Any]]
    segment_by: NotRequired[list[Any]]


class Visualisation19(TypedDict):
    type: Literal['combo_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[Any]]


class Visualisation20(TypedDict):
    type: Literal['geo_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem | BucketEmptyItem]]
    view_by: NotRequired[list[BucketPushpinLocationItem]]
    segment_by: NotRequired[list[BucketItem]]
    layers: NotRequired[list[LayerItem]]


class Visualisation21(TypedDict):
    type: Literal['geo_area_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketGeoAreaItem]]
    segment_by: NotRequired[list[BucketItem]]
    layers: NotRequired[list[LayerItem]]


class Visualisation22(TypedDict):
    type: Literal['repeater_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]
    rows: NotRequired[list[BucketItem]]
    columns: NotRequired[list[BucketItem]]


class Visualisation23(TypedDict):
    type: Literal['radar_chart']
    id: Identifier
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    show_in_ai_results: NotRequired[bool]
    is_hidden: NotRequired[bool]
    query: Query
    config: NotRequired[Config]
    metrics: NotRequired[list[BucketItem]]
    view_by: NotRequired[list[BucketItem]]
    segment_by: NotRequired[list[BucketItem]]


Visualisation: TypeAlias = (
    Visualisation1
    | Visualisation2
    | Visualisation3
    | Visualisation4
    | Visualisation5
    | Visualisation6
    | Visualisation7
    | Visualisation8
    | Visualisation9
    | Visualisation10
    | Visualisation11
    | Visualisation12
    | Visualisation13
    | Visualisation14
    | Visualisation15
    | Visualisation16
    | Visualisation17
    | Visualisation18
    | Visualisation19
    | Visualisation20
    | Visualisation21
    | Visualisation22
    | Visualisation23
)


VisualisationType: TypeAlias = Literal['table', 'bar_chart', 'column_chart', 'line_chart', 'area_chart', 'scatter_chart', 'bubble_chart', 'pie_chart', 'donut_chart', 'treemap_chart', 'pyramid_chart', 'funnel_chart', 'heatmap_chart', 'bullet_chart', 'waterfall_chart', 'dependency_wheel_chart', 'sankey_chart', 'headline_chart', 'combo_chart', 'geo_chart', 'geo_area_chart', 'repeater_chart', 'radar_chart']


Metadata: TypeAlias = Union[
    Dataset,
    DateDataset,
    Metric,
    ComputedAttribute,
    "Dashboard",
    Plugin,
    AttributeHierarchy,
    Parameter,
    Visualisation,
    "Report",
    "ReportTemplate",
    "ReportPageLayout",
    "PublisherDocumentV2",
    "PublisherDocumentTemplateV2",
    "PublisherPageTemplateV2",
]


class Dashboard1(TypedDict):
    id: Identifier
    type: Literal['dashboard']
    version: NotRequired[Literal['2', '3']]
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    cross_filtering: NotRequired[bool]
    user_filters_reset: NotRequired[bool]
    user_filters_save: NotRequired[bool]
    filter_views: NotRequired[bool]
    persistent_filters_across_tabs: NotRequired[bool]
    timezone_config: NotRequired[TimezoneConfig]
    enable_section_headers: NotRequired[bool]
    sections: NotRequired[list[Section]]
    filters: NotRequired[DashboardFilters]
    plugins: NotRequired[list[Plugins | Identifier]]
    parameters: NotRequired[DashboardParameters]
    tabs: NotRequired[list[Tab]]
    permissions: NotRequired[Permissions]


class Section(TypedDict):
    title: NotRequired[str]
    description: NotRequired[str]
    widgets: list[Widget]


class Tab(TypedDict):
    id: Identifier
    title: Title
    filters: NotRequired[DashboardFilters]
    parameters: NotRequired[DashboardParameters]
    sections: list[Section]


class Widget3(TypedDict):
    container: Identifier
    columns: NotRequired[Literal[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]
    rows: NotRequired[float]
    layout_direction: NotRequired[Literal['row', 'column']]
    enable_section_headers: NotRequired[bool]
    sections: list[Section]


Widget: TypeAlias = VisualizationWidget | Widget1 | Widget2 | Widget3


class PublisherDocumentV2(TypedDict):
    id: str
    type: Literal['document']
    version: Literal['2']
    title: PublisherEntityTitleV2
    description: NotRequired[PublisherEntityDescriptionV2]
    tags: NotRequired[PublisherEntityTagsV2]
    period: PublisherPeriodV2
    content: PublisherDocumentContentV2


class PublisherDocumentTemplateV2(TypedDict):
    id: str
    type: Literal['document_template']
    version: Literal['2']
    title: PublisherEntityTitleV2
    description: NotRequired[PublisherEntityDescriptionV2]
    tags: NotRequired[PublisherEntityTagsV2]
    content: PublisherDocumentContentV2


class PublisherContainerV2(TypedDict):
    type: Literal['row', 'column']
    id: NotRequired[PublisherPageNodeIdV2]
    children: list[PublisherLayoutNodeV2]
    proportion: NotRequired[PublisherPageProportionV2]
    locked: NotRequired[bool]
    style: NotRequired[PublisherContainerStyleV2]


class PublisherPageTemplateV2(TypedDict):
    id: str
    type: Literal['page_template']
    version: Literal['2']
    title: PublisherEntityTitleV2
    description: NotRequired[PublisherEntityDescriptionV2]
    tags: NotRequired[PublisherEntityTagsV2]
    content: PublisherPageBodyV2


class Report(TypedDict):
    id: Identifier
    type: Literal['report']
    title: Title
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    period: ReportPeriod
    pages: list[ReportPageBody]
    filters: NotRequired[DashboardFilters]
    variables: NotRequired[list[ReportVariable]]
    takeaways_instruction: NotRequired[str]
    variable_values: NotRequired[dict[str, str]]


class LayoutColumn(TypedDict):
    weight: NotRequired[ReportWeight]
    column: list[ReportLayoutNode]
    style: NotRequired[ReportBoxStyle]


class LayoutRow(TypedDict):
    weight: NotRequired[ReportWeight]
    row: list[ReportLayoutNode]
    style: NotRequired[ReportBoxStyle]


class ReportPageLayout(TypedDict):
    id: Identifier
    type: Literal['report_page_layout']
    title: Title
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    kind: NotRequired[ReportPageKind]
    format: NotRequired[ReportPageFormat]
    style: NotRequired[ReportBoxStyle]
    layout: ReportLayoutNode
    filters: NotRequired[DashboardFilters]


class ReportTemplate(TypedDict):
    id: Identifier
    type: Literal['report_template']
    title: Title
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    pages: list[ReportPageBody]
    filters: NotRequired[DashboardFilters]
    variables: NotRequired[list[ReportVariable]]
    takeaways_instruction: NotRequired[str]


class Dashboard(TypedDict):
    id: Identifier
    type: Literal['dashboard']
    version: NotRequired[Literal['2', '3']]
    title: NotRequired[Title]
    description: NotRequired[Description]
    tags: NotRequired[Tags]
    cross_filtering: NotRequired[bool]
    user_filters_reset: NotRequired[bool]
    user_filters_save: NotRequired[bool]
    filter_views: NotRequired[bool]
    persistent_filters_across_tabs: NotRequired[bool]
    timezone_config: NotRequired[TimezoneConfig]
    enable_section_headers: NotRequired[bool]
    sections: NotRequired[list[Section]]
    filters: NotRequired[DashboardFilters]
    plugins: NotRequired[list[Plugins | Identifier]]
    parameters: NotRequired[DashboardParameters]
    tabs: NotRequired[list[Tab]]
    permissions: NotRequired[Permissions]


class PublisherDocumentContentV2(TypedDict):
    defaults: NotRequired[PublisherDocumentDefaultsV2]
    filters: NotRequired[DashboardFilters]
    style: NotRequired[PublisherDocumentStyleV2]
    locale: NotRequired[Locale]
    format_locale: NotRequired[Locale]
    pages: NotRequired[list[PublisherDocumentPageV2]]
    sections: NotRequired[list[PublisherSectionV2]]


PublisherLayoutNodeV2: TypeAlias = (
    PublisherContainerV2
    | PublisherTitleWidgetV2
    | PublisherHeadingWidgetV2
    | PublisherTextWidgetV2
    | PublisherImageWidgetV2
    | PublisherVisualizationWidgetV2
    | PublisherTakeawayWidgetV2
)


class PublisherPageBodyV2(TypedDict):
    kind: NotRequired[Literal['cover', 'section', 'content']]
    page_size: NotRequired[PublisherPageSizeV2]
    notes: NotRequired[str]
    style: NotRequired[PublisherPageStyleV2]
    layout: PublisherLayoutNodeV2
    filters: NotRequired[DashboardFilters]


ReportLayoutNode: TypeAlias = (
    LayoutColumn
    | LayoutRow
    | VisualizationSlot
    | HeadingSlot
    | ParagraphSlot
    | ImageSlot
)


class ReportPageBody(TypedDict):
    id: Identifier
    kind: NotRequired[ReportPageKind]
    format: NotRequired[ReportPageFormat]
    style: NotRequired[ReportBoxStyle]
    layout: ReportLayoutNode
    filters: NotRequired[DashboardFilters]


class PublisherDocumentPageV2(TypedDict):
    id: PublisherPageNodeIdV2
    visible: NotRequired[bool]
    kind: NotRequired[Literal['cover', 'section', 'content']]
    page_size: NotRequired[PublisherPageSizeV2]
    notes: NotRequired[str]
    style: NotRequired[PublisherPageStyleV2]
    layout: PublisherLayoutNodeV2
    filters: NotRequired[DashboardFilters]


class PublisherSectionV2(TypedDict):
    id: PublisherPageNodeIdV2
    title: NotRequired[str]
    description: NotRequired[str]
    pages: list[PublisherDocumentPageV2]
