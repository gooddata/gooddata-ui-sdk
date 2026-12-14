// (C) 2020-2026 GoodData Corporation

import { type IMetadataObject } from "../ldm/metadata/types.js";
import {
    type IPublisherChartStyleV2,
    type IPublisherHeadlineStyleV2,
    type IPublisherTableStyleV2,
    type IPublisherTextWidgetStyleV2,
    type PublisherColorValueV2,
    type PublisherGapValueV2,
    type PublisherPaddingValueV2,
} from "../publisher/v2/style.js";

/**
 * Custom font URI which is used to override the default font
 *
 * @beta
 */
export type ThemeFontUri = string;

/**
 *
 * @beta
 *
 * Definition of font URI and unicode range
 */
export type IThemeFontsDef = {
    /**
     * Font URI
     */
    font: ThemeFontUri;

    /**
     * Font unicode range
     */
    unicodeRange?: string;
};

/**
 * Definition of both normal and bold font URIs
 *
 * @beta
 */
export interface IThemeTypography {
    /**
     * Normal font URI
     */
    font?: ThemeFontUri | IThemeFontsDef[];

    /**
     * Bold font URI
     */
    fontBold?: ThemeFontUri | IThemeFontsDef[];
}

/**
 * Definition of images used in the UI
 *
 * @beta
 */
export interface IThemeImages {
    /**
     * Cover image used in the export service
     */
    coverImage?: ImageUri;

    /**
     * Logo image used in the export service and in the UI
     */
    logo?: ImageUri;
}

/**
 * Custom image URI which is used
 * @remarks In format url('path/to/image')
 *
 * @beta
 */
export type ImageUri = string;

/**
 * Color string in hex format, e.g. #14b2e2
 *
 * @beta
 */
export type ThemeColor = string;

/**
 * Variants of the palette color
 *
 * @beta
 */
export interface IThemeColorFamily {
    /**
     * Base color
     */
    base: ThemeColor;

    /**
     * Light variant of base color
     */
    light?: ThemeColor;

    /**
     * Dark variant of base color
     */
    dark?: ThemeColor;

    /**
     * Color contrast to main color
     *
     * Is used as foreground color of the button with base background color for instance
     */
    contrast?: ThemeColor;
}

/**
 * Used to color various elements across many components by replacing
 * the default complementary palette of gray color shades
 *
 * @remarks
 * Contains up to 10 shades, typically the first one being the lightest
 * and the last being the darkest, or vice-versa for the dark-based designs
 *
 * The first and last shades are mandatory, the rest is automatically
 * calculated if not provided
 *
 * @beta
 */
export interface IThemeComplementaryPalette {
    c0: ThemeColor;
    c1?: ThemeColor;
    c2?: ThemeColor;
    c3?: ThemeColor;
    c4?: ThemeColor;
    c5?: ThemeColor;
    c6?: ThemeColor;
    c7?: ThemeColor;
    c8?: ThemeColor;
    c9: ThemeColor;
}

/**
 * Customizable palette of major colors
 *
 * Inspired by Material UI palette: https://material-ui.com/customization/palette/
 *
 * @beta
 */
export interface IThemePalette {
    /**
     * Used as an accent color for most of the UI elements
     */
    primary?: IThemeColorFamily;

    /**
     * Used to express error
     */
    error?: IThemeColorFamily;

    /**
     * Used to express warning
     */
    warning?: IThemeColorFamily;

    /**
     * Used to express success
     */
    success?: IThemeColorFamily;

    /**
     * Used to express info or progress
     */
    info?: IThemeColorFamily;

    /**
     * Used to color various elements across many components
     *
     * See {@link IThemeComplementaryPalette} for more details.
     */
    complementary?: IThemeComplementaryPalette;
}

/**
 * Title of the widget
 *
 * @beta
 */
export interface IThemeWidgetTitle {
    /**
     * Title text color
     */
    color?: ThemeColor;

    /**
     * Align of the text
     */
    textAlign?: string;
}

/**
 * Kpi value specific properties.
 *
 * @beta
 */
export interface IThemeKpiValue {
    /**
     * Value align
     */
    textAlign?: string;

    /**
     * Color of the value considered to be positive
     */
    positiveColor?: ThemeColor;

    /**
     * Color of the value considered to be negative
     */
    negativeColor?: ThemeColor;
}

/**
 * Kpi values customization
 *
 * @beta
 */
export interface IThemeKpi {
    /**
     * Kpi value specific properties
     */
    value?: IThemeKpiValue;

    /**
     * Color of the primary measure value (main)
     */
    primaryMeasureColor?: ThemeColor;

    /**
     * Color of the secondary measure value (informative)
     */
    secondaryInfoColor?: ThemeColor;
}

/**
 * Axis customization
 *
 * @beta
 */
export interface IThemeAxis {
    /**
     * Axis line color
     */
    color?: ThemeColor;

    /**
     * Axis label color
     */
    labelColor?: ThemeColor;

    /**
     * Axis value color
     */
    valueColor?: ThemeColor;
}

/**
 * Tooltip customization
 *
 * @beta
 */
export interface IThemeChartTooltip {
    /**
     * Tooltip background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Tooltip border color
     */
    borderColor?: ThemeColor;

    /**
     * Tooltip label color
     */
    labelColor?: ThemeColor;

    /**
     * Tooltip value color
     */
    valueColor?: ThemeColor;
}

/**
 * Data label customization
 *
 * @beta
 */
export interface IThemeDataLabel {
    /**
     * Data label backplate text color
     */
    backplateTextColor?: ThemeColor;

    /**
     * Data label backplate background color
     */
    backplateBackgroundColor?: ThemeColor;

    /**
     * Data label backplate drop shadow
     */
    backplateDropShadow?: boolean;

    /**
     * Data label backplate border color
     */
    backplateBorderColor?: ThemeColor;

    /**
     * Data label backplate border radius
     */
    backplateBorderRadius?: number;

    /**
     * Data label auto dark text color
     */
    autoDarkTextColor?: ThemeColor;

    /**
     * Data label auto light text color
     */
    autoLightTextColor?: ThemeColor;

    /**
     * Data label auto text shadow
     */
    autoLightTextShadow?: boolean;
}

/**
 * Charts customization
 *
 * @beta
 */
export interface IThemeChart {
    /**
     * Background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Grid line color
     */
    gridColor?: ThemeColor;

    /**
     * Grid plot line color
     */
    plotLineColor?: ThemeColor;

    /**
     * Axis line color
     * @deprecated Use axis.color instead
     */
    axisColor?: ThemeColor;

    /**
     * Axis label color, title name of axis
     * @deprecated Use axis.labelColor instead
     */
    axisLabelColor?: ThemeColor;

    /**
     * Axis value color, numbers or names under axis
     * @deprecated Use axis.valueColor instead
     */
    axisValueColor?: ThemeColor;

    axis?: IThemeAxis;

    /**
     * Legend value color
     */
    legendValueColor?: ThemeColor;

    /**
     * Tooltip background color
     * @deprecated Use tooltip.backgroundColor instead
     */
    tooltipBackgroundColor?: ThemeColor;

    /**
     * Tooltip border color
     * @deprecated Use tooltip.borderColor instead
     */
    tooltipBorderColor?: ThemeColor;

    /**
     * Tooltip label color
     * @deprecated Use tooltip.labelColor instead
     */
    tooltipLabelColor?: ThemeColor;

    /**
     * Tooltip value color
     * @deprecated Use tooltip.valueColor instead
     */
    tooltipValueColor?: ThemeColor;

    tooltip?: IThemeChartTooltip;

    dataLabel?: IThemeDataLabel;
}

/**
 * Table customization
 *
 * @beta
 */
export interface IThemeTable {
    /**
     * Background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Grid line color
     */
    gridColor?: ThemeColor;

    /**
     * Value color
     */
    valueColor?: ThemeColor;

    /**
     * Color of null value (dash)
     */
    nullValueColor?: ThemeColor;

    /**
     * Color of loading icon
     */
    loadingIconColor?: ThemeColor;

    /**
     * Background color of hovered row
     */
    hoverBackgroundColor?: ThemeColor;

    /**
     * Color of header labels
     */
    headerLabelColor?: ThemeColor;

    /**
     * Background color of hovered header row
     */
    headerHoverBackgroundColor?: ThemeColor;

    /**
     * Background color of total values
     */
    totalBackgroundColor?: ThemeColor;

    /**
     * Background color of subtotal values
     */
    subtotalBackgroundColor?: ThemeColor;

    /**
     * Color of total value
     */
    totalValueColor?: ThemeColor;
}

/**
 * Button customizable UI properties
 *
 * @beta
 */
export interface IThemeButton {
    /**
     * Radius of the button border in px
     */
    borderRadius?: string;

    /**
     * Flag determining whether the button has a shadow or not
     */
    dropShadow?: boolean;

    /**
     * Flag determining whether the button has its text capitalized or not
     */
    textCapitalization?: boolean;
}

/**
 * Toolbar customizable UI properties
 *
 * @alpha
 */
export interface IThemeToolbar {
    /**
     * Radius of the toolbar container border in px. Controls inside the toolbar keep their own radius.
     */
    borderRadius?: string;
}

/**
 * Corner radius scale that the components share.
 *
 * @remarks
 * A value without a unit is in px. A component property such as `button.borderRadius` has precedence
 * for its own component.
 *
 * @alpha
 */
export interface IThemeRadius {
    /**
     * Radius of small controls and of tiles inside a surface
     */
    control?: string;

    /**
     * Radius of surfaces such as cards and rows
     */
    surface?: string;

    /**
     * Radius of large surfaces such as a prominent input
     */
    surfaceLarge?: string;
}

/**
 * Elevation scale that the components share. Each value is a CSS `box-shadow` value.
 *
 * @remarks
 * Give all levels the same number of shadow layers. A transition between two levels then interpolates.
 *
 * @alpha
 */
export interface IThemeElevation {
    /**
     * Surface that lies flat on the page
     */
    level0?: string;

    /**
     * Raised surface at rest
     */
    level1?: string;

    /**
     * Raised surface under the pointer or with the focus
     */
    level2?: string;
}

/**
 * Durations of the transitions that the components share. Each value is a CSS time.
 *
 * @alpha
 */
export interface IThemeMotionDuration {
    /**
     * Feedback to the pointer, such as a hover or a press
     */
    fast?: string;

    /**
     * A section that opens or closes
     */
    expand?: string;

    /**
     * Delay between two items that appear one after the other
     */
    step?: string;
}

/**
 * Easing functions of the transitions that the components share. Each value is a CSS easing function.
 *
 * @alpha
 */
export interface IThemeMotionEasing {
    /**
     * Easing of a transition that starts fast and settles
     */
    out?: string;
}

/**
 * Scale of a component while the user presses it. Each value is a CSS `scale` value; `1` turns the
 * effect off.
 *
 * @alpha
 */
export interface IThemeMotionPressScale {
    /**
     * Buttons and other small controls
     */
    control?: string;

    /**
     * Rows
     */
    row?: string;

    /**
     * Cards
     */
    card?: string;
}

/**
 * Motion properties that the components share.
 *
 * @alpha
 */
export interface IThemeMotion {
    duration?: IThemeMotionDuration;
    easing?: IThemeMotionEasing;
    pressScale?: IThemeMotionPressScale;
}

/**
 * Tooltip customizable UI properties
 *
 * @beta
 */
export interface IThemeTooltip {
    /**
     * Background color of the tooltip
     */
    backgroundColor?: ThemeColor;

    /**
     * Foreground color of the tooltip
     */
    color?: ThemeColor;
}

/**
 * Properties of the title of the modal.
 *
 * @beta
 */
export interface IThemeModalTitle {
    /**
     * Foreground color of the tooltip
     */
    color?: ThemeColor;

    /**
     * Color of the line separator between the title and the content
     */
    lineColor?: ThemeColor;
}

/**
 * Modal customizable properties.
 *
 * @beta
 */
export interface IThemeModal {
    /**
     * Title of the modal
     */
    title?: IThemeModalTitle;

    /**
     * Background color of the modal surroundings
     */
    outsideBackgroundColor?: ThemeColor;

    /**
     * Flag determining whether the button has a shadow or not
     */
    dropShadow?: boolean;

    /**
     * Width of the border
     */
    borderWidth?: string;

    /**
     * Color of the border
     */
    borderColor?: ThemeColor;

    /**
     * Radius of the border in px
     */
    borderRadius?: string;
}

/**
 * Dashboard title specific properties.
 *
 * @beta
 */
export interface IThemeDashboardTitle {
    /**
     * Foreground color of the title
     */
    color?: ThemeColor;

    /**
     * Background color of the title
     */
    backgroundColor?: ThemeColor;

    /**
     * Border color of the title
     */
    borderColor?: ThemeColor;
}

/**
 * Dashboard section title properties.
 *
 * @beta
 */
export interface IThemeDashboardSectionTitle {
    /**
     * Foreground color of the section
     */
    color?: ThemeColor;

    /**
     * Color of the line separator between the sections
     */
    lineColor?: ThemeColor;
}

/**
 * Dashboard section description properties.
 *
 * @beta
 */
export interface IThemeDashboardSectionDescription {
    /**
     * Foreground color of the section
     */
    color?: ThemeColor;
}

/**
 * Dashboard section customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardSection {
    /**
     * Section title properties
     */

    title?: IThemeDashboardSectionTitle;
    /**
     * Section description properties
     */

    description?: IThemeDashboardSectionDescription;
}

/**
 * Filter bar button specific properties
 *
 * @beta
 */
export interface IThemeDashboardFilterBarButton {
    /**
     * Background color of the filter bar button
     */
    backgroundColor?: ThemeColor;
}

/**
 * Dashboard filterBar customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardFilterBar {
    /**
     * Background color of the filter bar
     */
    backgroundColor?: ThemeColor;

    /**
     * Border color of the filter bar
     */
    borderColor?: ThemeColor;

    /**
     * Filter bar button specific properties
     */
    filterButton?: IThemeDashboardFilterBarButton;
}

/**
 * Dashboard content widget customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardContentWidget {
    /**
     * Widget title color and alignment
     */

    title?: IThemeWidgetTitle;

    /**
     * Widget background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Widget border color
     */
    borderColor?: ThemeColor;

    /**
     * Widget border width
     */
    borderWidth?: string;

    /**
     * Widget border radius in px
     */
    borderRadius?: string;

    /**
     * Flag determining whether the widget has a shadow or not
     */
    dropShadow?: boolean;
}

/**
 * Dashboard content KPI customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardContentKpi {
    /**
     * Kpi widget title color and alignment
     */

    title?: IThemeWidgetTitle;

    /**
     * Kpi widget background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Kpi widget border color
     */
    borderColor?: ThemeColor;

    /**
     * Kpi widget border width
     */
    borderWidth?: string;

    /**
     * Kpi widget border radius in px
     */
    borderRadius?: string;

    /**
     * Flag determining whether the kpi widget has a shadow or not
     */
    dropShadow?: boolean;

    /**
     * Dashboards specific Kpi/Headline customizable UI properties
     */
    kpi?: IThemeKpi;
}

/**
 * Dashboard content customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardContent {
    /**
     * Background color of the dashboard content
     */
    backgroundColor?: ThemeColor;

    /**
     * Widget specific properties
     */

    widget?: IThemeDashboardContentWidget;

    /**
     * Kpi widget specific properties
     */

    kpiWidget?: IThemeDashboardContentKpi;
}

/**
 * Dashboard navigation title specific properties.
 *
 * @beta
 */
export interface IThemeDashboardNavigationTitle {
    /**
     * Header foreground color
     */
    color?: ThemeColor;
}

/**
 * Navigation items (dashboards) specific properties.
 *
 * @beta
 */
export interface IThemeDashboardNavigationItem {
    /**
     * Item foreground color
     */
    color?: ThemeColor;

    /**
     * Item foreground color on hover
     */
    hoverColor?: ThemeColor;

    /**
     * Selected item foreground color
     */
    selectedColor?: ThemeColor;

    /**
     * Selected item background color
     */
    selectedBackgroundColor?: ThemeColor;
}

/**
 * Navigation customizable properties.
 *
 * @beta
 */
export interface IThemeDashboardNavigation {
    /**
     * Navigation background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Navigation border color
     */
    borderColor?: ThemeColor;

    /**
     * Navigation header specific properties
     */
    title?: IThemeDashboardNavigationTitle;

    /**
     * Navigation items (dashboards) specific properties
     */
    item?: IThemeDashboardNavigationItem;
}

/**
 * Edit panel specific properties.
 *
 * @beta
 */
export interface IThemeDashboardEditPanel {
    /**
     * Edit panel background color
     */
    backgroundColor?: ThemeColor;
}

/**
 * Information density of the dashboard layout.
 * @alpha
 */
export type ThemeDashboardDensity = "comfortable" | "compact";

/**
 * KPI dashboards specific properties
 *
 * @beta
 */
export interface IThemeDashboard {
    /**
     * Title specific properties
     */

    title?: IThemeDashboardTitle;

    /**
     * Section specific properties
     */

    section?: IThemeDashboardSection;

    /**
     * Filter bar specific properties
     */

    filterBar?: IThemeDashboardFilterBar;

    /**
     * Dashboard content specific properties
     */

    content?: IThemeDashboardContent;

    /**
     * Navigation specific properties (left panel)
     */
    navigation?: IThemeDashboardNavigation;

    /**
     * Edit panel specific properties
     */
    editPanel?: IThemeDashboardEditPanel;

    /**
     * Information density of the dashboard layout.
     *
     * @remarks
     * Default density setting of dashboard layout. The value can be overwritten by the user's local density preference. When not specified "comfortable" is implied.
     *
     * @alpha
     */
    density?: ThemeDashboardDensity;
}

/**
 * Analytical designer title specific properties.
 *
 * @beta
 */
export interface IThemeAnalyticalDesignerTitle {
    /**
     * Foreground color of the title
     */
    color?: ThemeColor;
}

/**
 * Analytical designer specific properties.
 *
 * @beta
 */
export interface IThemeAnalyticalDesigner {
    /**
     * Title specific properties
     */

    title?: IThemeAnalyticalDesignerTitle;
}
/**
 * Theme properties for different message variants
 *
 * @beta
 */
export interface IThemeMessage {
    /**
     * Progress message variant specific properties
     */
    information?: IThemeMessageVariant;

    /**
     * Success message variant specific properties
     */
    success?: IThemeMessageVariant;

    /**
     * Warning message variant specific properties
     */
    warning?: IThemeMessageVariant;

    /**
     * Error message variant specific properties
     */
    error?: IThemeMessageVariant;
}

/**
 * Theme properties for different toast message variants
 *
 * @beta
 */
export interface IThemeToastMessage {
    /**
     * Progress toast message variant specific properties
     */
    information?: IThemeToastMessageVariant;

    /**
     * Success toast message variant specific properties
     */
    success?: IThemeToastMessageVariant;

    /**
     * Warning toast message variant specific properties
     */
    warning?: IThemeToastMessageVariant;

    /**
     * Error toast message variant specific properties
     */
    error?: IThemeToastMessageVariant;
}

/**
 * Theme properties for a message variant
 *
 * @beta
 */
export interface IThemeMessageVariant {
    /**
     * Text color of the message
     */
    textColor?: ThemeColor;

    /**
     * Background color of the message
     */
    backgroundColor?: ThemeColor;

    /**
     * Border color of the message
     */
    borderColor?: ThemeColor;

    /**
     * Width of the message border in px
     */
    borderWidth?: string;

    /**
     * Radius of the message border in px
     */
    borderRadius?: string;

    /**
     * Determines if drop shadow is applied
     */
    dropShadow?: boolean;

    /**
     * Color of the close button
     */
    closeButtonColor?: ThemeColor;

    /**
     * Color of the link button
     */
    linkButtonColor?: ThemeColor;

    /**
     * Color of the separator line above the expanded "Show more" detail.
     *
     * @remarks
     * Applies to `UiMessage` and to toast messages. The legacy inline message does not render
     * the separator, so it ignores this value.
     */
    separatorLineColor?: ThemeColor;
}

/**
 * Theme properties for a toast message variant
 *
 * @beta
 */
export type IThemeToastMessageVariant = IThemeMessageVariant;

/**
 * Application header (top bar) customizable properties.
 *
 * @alpha
 */
export interface IThemeHeader {
    /**
     * Header background color
     */
    backgroundColor?: ThemeColor;

    /**
     * Header text / foreground color
     */
    color?: ThemeColor;

    /**
     * Active menu item accent color
     */
    activeColor?: ThemeColor;
}

/**
 * Externally hosted image the theme offers to documents.
 *
 * @remarks
 * The `id` is also the document variable the asset resolves: document content references it as `{id}`.
 * It must match `^[a-zA-Z][a-zA-Z0-9_]*$`.
 *
 * @alpha
 */
export interface IThemeAsset {
    id: string;

    /**
     * Absolute http(s) URL. The organization CSP must allow the host; for exports the host must
     * also serve CORS headers.
     */
    url: string;

    /**
     * Label the asset is offered under in the editor.
     */
    title?: string;

    /**
     * Accessible name of the image; also shown when the image cannot be loaded.
     */
    altText?: string;
}

/**
 * Image assets linked by URL, grouped by what they are used for.
 *
 * @alpha
 */
export interface IThemeAssets {
    logos?: IThemeAsset[];

    /**
     * Images offered for image slots, and as element backgrounds.
     */
    images?: IThemeAsset[];

    /**
     * Images meant to be painted behind an element. They are offered first where a background is
     * chosen; {@link IThemeAssets.images} are offered there too, so an image used both ways is
     * stated once.
     */
    backgrounds?: IThemeAsset[];
}

/**
 * One hosted font file registered as a font face for rendered documents.
 *
 * @alpha
 */
export interface IThemePublisherFontFace {
    /**
     * Font family name the face registers; referenced from {@link IThemePublisherTypography.fontFamily}.
     */
    family: string;

    /**
     * Absolute http(s) URL of a TTF/OTF/WOFF/WOFF2 file.
     */
    url: string;

    /**
     * CSS font-weight (1-1000). Defaults to 400.
     */
    weight?: number;

    /**
     * Defaults to "normal".
     */
    style?: "normal" | "italic";
}

/**
 * Typography of rendered documents.
 *
 * @alpha
 */
export interface IThemePublisherTypography {
    /**
     * CSS font-family stack applied to rendered documents.
     */
    fontFamily?: string;

    fonts?: IThemePublisherFontFace[];
}

/**
 * Length used in rendered documents.
 *
 * @remarks
 * A document page scales with its width, so lengths are stated in `cqw` (1cqw = 1% of the page
 * width). A bare number means cqw: `3.5` and `"3.5cqw"` are the same length. `cqi`, `em` and `%`
 * are accepted as well. Anything that does not follow the page width is ignored: `px` and `rem`
 * hold their size, and `cqh` and `cqb` resolve against the viewport, because a page contains its
 * inline axis only.
 *
 * A line height is the exception to the bare number: `1.5` is the CSS ratio it looks like, a
 * multiple of the font size, not a share of the page width.
 *
 * @alpha
 */
export type ThemePublisherLength = string | number;

/**
 * Typography of one text level.
 *
 * @alpha
 */
export interface IThemePublisherTextLevel {
    fontSize?: ThemePublisherLength;

    lineHeight?: ThemePublisherLength;

    /**
     * Overrides the color of the level's group.
     */
    color?: ThemeColor;
}

/**
 * Heading levels. Each level takes what it does not state from here, then from
 * {@link IThemePublisherTextStyle}.
 *
 * @alpha
 */
export interface IThemePublisherHeading {
    color?: ThemeColor;

    lineHeight?: ThemePublisherLength;

    h1?: IThemePublisherTextLevel;
    h2?: IThemePublisherTextLevel;
    h3?: IThemePublisherTextLevel;
    h4?: IThemePublisherTextLevel;
    h5?: IThemePublisherTextLevel;
    h6?: IThemePublisherTextLevel;
}

/**
 * Paragraph levels. Each level takes what it does not state from here, then from
 * {@link IThemePublisherTextStyle}.
 *
 * @alpha
 */
export interface IThemePublisherParagraph {
    color?: ThemeColor;

    lineHeight?: ThemePublisherLength;

    largeText?: IThemePublisherTextLevel;
    normalText?: IThemePublisherTextLevel;
    smallText?: IThemePublisherTextLevel;
}

/**
 * Text of rendered documents.
 *
 * @alpha
 */
export interface IThemePublisherTextStyle {
    color?: ThemeColor;

    lineHeight?: ThemePublisherLength;

    typography?: IThemePublisherTypography;

    heading?: IThemePublisherHeading;

    paragraph?: IThemePublisherParagraph;
}

/**
 * Colors offered to document authors as swatches. Each list is exposed as indexed CSS variables.
 *
 * @alpha
 */
export interface IThemePublisherColors {
    /**
     * Offered for element backgrounds.
     */
    backgrounds?: ThemeColor[];

    /**
     * Offered for text.
     */
    text?: ThemeColor[];
}

/**
 * Document page properties.
 *
 * @alpha
 */
export interface IThemePublisherPage {
    backgroundColor?: ThemeColor;
}

/**
 * Reference to an existing color palette object, in the same shape the active color palette
 * setting uses.
 *
 * @remarks
 * The `type` states the scope: `colorPalette` names one of the organization's palettes,
 * `workspaceColorPalette` one a workspace holds - its own, or one it inherits from a parent.
 * Either can be referenced.
 *
 * @alpha
 */
export interface IThemeColorPaletteRef {
    id: string;

    type: "colorPalette" | "workspaceColorPalette";
}

/**
 * Publisher-specific theme properties.
 *
 * @remarks
 * Consumed by the publisher application only; the properties are not part of the shared theming
 * CSS variable specification.
 *
 * @alpha
 */
export interface IThemePublisher {
    /**
     * Colors of visualizations in documents: stated inline, or a reference to a color palette
     * object. When absent, documents use the workspace's active color palette.
     */
    visualizationPalette?: ThemeColor[] | IThemeColorPaletteRef;

    page?: IThemePublisherPage;

    colors?: IThemePublisherColors;

    textStyle?: IThemePublisherTextStyle;
}

/**
 * Type-guard testing whether the value is a {@link IThemeColorPaletteRef}.
 *
 * @alpha
 */
export function isThemeColorPaletteRef(value: unknown): value is IThemeColorPaletteRef {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }
    const { id, type } = value as IThemeColorPaletteRef;
    return typeof id === "string" && (type === "colorPalette" || type === "workspaceColorPalette");
}

/**
 * A length on the document page canvas, in px. Units are not accepted.
 *
 * @alpha
 */
export type ThemeDocumentsLength = number;

/**
 * The named steps of a document spacing scale.
 *
 * @alpha
 */
export interface IThemeDocumentsSteps {
    compact?: ThemeDocumentsLength;
    normal?: ThemeDocumentsLength;
    spacious?: ThemeDocumentsLength;
}

/**
 * A color offered to documents. Content stores its id, never its position in the list.
 *
 * @alpha
 */
export interface IThemeDocumentsColor {
    id: string;

    /**
     * Absent: the role keeps its inherited value. May reference `{theme.palette.<name>}`.
     */
    color?: PublisherColorValueV2;
}

/**
 * Colors offered to documents, one list per kind of paint.
 *
 * @remarks
 * The ids `default`, `surface` and `inverse` (backgrounds), `default`, `muted` and `inverse` (texts),
 * `default` (lines) and `accent` (any list) always resolve, falling back to the platform palette.
 *
 * @alpha
 */
export interface IThemeDocumentsColors {
    backgrounds?: IThemeDocumentsColor[];
    texts?: IThemeDocumentsColor[];

    /**
     * Borders, dividers, accent bars, gridlines and axis lines.
     */
    lines?: IThemeDocumentsColor[];

    /**
     * Colors of visualizations: stated inline, or a reference to a color palette object. When
     * absent, documents use the workspace's active color palette.
     */
    visualizationPalette?: PublisherColorValueV2[] | IThemeColorPaletteRef;
}

/**
 * One hosted font file registered as a font face for documents.
 *
 * @alpha
 */
export interface IThemeDocumentsFontFace {
    family: string;
    url: string;

    /**
     * `"400 700"` covers a variable font's range with one face.
     */
    weight?: number | string;
    style?: "normal" | "italic";
    unicodeRange?: string;
}

/**
 * Fonts of documents.
 *
 * @alpha
 */
export interface IThemeDocumentsTypography {
    /**
     * A CSS font family list; a name with a digit must be quoted.
     */
    fontFamily?: string;
    fonts?: IThemeDocumentsFontFace[];
}

/**
 * Values a group of text styles shares unless a level sets its own.
 *
 * @alpha
 */
export interface IThemeDocumentsTextGroup {
    /**
     * A multiple of the font size.
     */
    lineHeight?: number;
}

/**
 * One named text style.
 *
 * @alpha
 */
export interface IThemeDocumentsTextLevel extends IThemeDocumentsTextGroup {
    fontSize?: ThemeDocumentsLength;
}

/**
 * Heading text styles.
 *
 * @alpha
 */
export interface IThemeDocumentsHeading extends IThemeDocumentsTextGroup {
    h1?: IThemeDocumentsTextLevel;
    h2?: IThemeDocumentsTextLevel;
    h3?: IThemeDocumentsTextLevel;
    h4?: IThemeDocumentsTextLevel;
    h5?: IThemeDocumentsTextLevel;
    h6?: IThemeDocumentsTextLevel;
}

/**
 * Body text styles.
 *
 * @alpha
 */
export interface IThemeDocumentsText extends IThemeDocumentsTextGroup {
    largeText?: IThemeDocumentsTextLevel;
    normalText?: IThemeDocumentsTextLevel;
    smallText?: IThemeDocumentsTextLevel;
}

/**
 * The look of marked text: strong, emphasis, highlight or link.
 *
 * @alpha
 */
export interface IThemeDocumentsMarkStyle {
    color?: PublisherColorValueV2;
    backgroundColor?: PublisherColorValueV2;
    fontWeight?: number;
    fontStyle?: "normal" | "italic";
}

/**
 * The named text styles of documents.
 *
 * @alpha
 */
export interface IThemeDocumentsTextStyle {
    typography?: IThemeDocumentsTypography;

    /**
     * Falls back to `heading.h1`.
     */
    title?: IThemeDocumentsTextLevel;
    heading?: IThemeDocumentsHeading;
    text?: IThemeDocumentsText;

    /**
     * Default: bold.
     */
    strong?: IThemeDocumentsMarkStyle;

    /**
     * Default: italic.
     */
    emphasis?: IThemeDocumentsMarkStyle;
    highlight?: IThemeDocumentsMarkStyle;

    /**
     * Default color: `{theme.palette.primary}`.
     */
    link?: IThemeDocumentsMarkStyle;
}

/**
 * A named shadow, referenced from content as `{theme.shadows.<name>}`.
 *
 * @alpha
 */
export interface IThemeDocumentsShadow {
    x?: number;
    y?: number;
    blur?: ThemeDocumentsLength;
    spread?: number;
    color?: PublisherColorValueV2;
    opacity?: number;
}

/**
 * The default look of a takeaway widget. Its text takes the theme's text colors, as every text does.
 *
 * @alpha
 */
export type ThemeDocumentsTakeawayStyle = Omit<IPublisherTextWidgetStyleV2, "textColor">;

/**
 * Page defaults of documents.
 *
 * @alpha
 */
export interface IThemeDocumentsPage {
    padding?: PublisherPaddingValueV2;
    gap?: PublisherGapValueV2;
}

/**
 * Corner radius steps; `full` is built in.
 *
 * @alpha
 */
export interface IThemeDocumentsCorners {
    small?: ThemeDocumentsLength;
    medium?: ThemeDocumentsLength;
    large?: ThemeDocumentsLength;
}

/**
 * Spacing scales of documents.
 *
 * @alpha
 */
export interface IThemeDocumentsSpacing {
    gap?: IThemeDocumentsSteps;
    padding?: IThemeDocumentsSteps;
}

/**
 * How documents with content version 2 look.
 *
 * @remarks
 * A key left out falls back to the matching platform key, then the complementary palette, then the
 * built-in default. Only documents follow it; the Publisher UI around them follows the platform theme.
 *
 * @alpha
 */
export interface IThemeDocuments {
    colors?: IThemeDocumentsColors;
    textStyle?: IThemeDocumentsTextStyle;
    chart?: IPublisherChartStyleV2;
    table?: IPublisherTableStyleV2;
    headline?: IPublisherHeadlineStyleV2;
    shadows?: Record<string, IThemeDocumentsShadow>;

    takeaway?: ThemeDocumentsTakeawayStyle;
    page?: IThemeDocumentsPage;
    corners?: IThemeDocumentsCorners;
    spacing?: IThemeDocumentsSpacing;
}

/**
 * Theme used to customize selected parts of the UI
 *
 * @remarks
 * Only the primary color main value is mandatory
 *
 * Optional properties are replaced with the default values
 *
 * @beta
 */
export interface ITheme {
    /**
     * Shape version of the theme content. Absent means version 1: a theme created before the
     * `reports` and `assets` sections existed.
     *
     * @beta
     */
    version?: "2";

    /**
     * Images
     *
     * Customizable images used in the UI
     */
    images?: IThemeImages;
    /**
     * Typography
     *
     * Definition of both normal and bold font URIs
     */
    typography?: IThemeTypography;

    /**
     * Customizable palette of major colors
     *
     * Inspired by Material UI palette: https://material-ui.com/customization/palette/
     */
    palette?: IThemePalette;

    /**
     * Button customizable UI properties
     */
    button?: IThemeButton;

    /**
     * Tooltip customizable UI properties
     */
    tooltip?: IThemeTooltip;

    /**
     * Modal customizable UI properties
     */
    modal?: IThemeModal;

    /**
     * Global Kpi/Headline customizable UI properties
     */
    kpi?: IThemeKpi;

    /**
     * Chart customizable UI properties
     */
    chart?: IThemeChart;

    /**
     * Table customizable UI properties
     */
    table?: IThemeTable;

    /**
     * KPI dashboards specific properties
     */
    dashboards?: IThemeDashboard;

    /**
     * Analytical designer specific properties
     */
    analyticalDesigner?: IThemeAnalyticalDesigner;

    /**
     * Non-toast message specific properties
     */
    message?: IThemeMessage;

    /**
     * Toast message specific properties
     */
    toastMessage?: IThemeToastMessage;

    /**
     * Toolbar customizable UI properties
     *
     * @alpha
     */
    toolbar?: IThemeToolbar;

    /**
     * Corner radius scale that the components share
     *
     * @alpha
     */
    radius?: IThemeRadius;

    /**
     * Elevation scale that the components share
     *
     * @alpha
     */
    elevation?: IThemeElevation;

    /**
     * Motion properties that the components share
     *
     * @alpha
     */
    motion?: IThemeMotion;

    /**
     * Application header (top bar) specific properties
     *
     * @alpha
     */
    header?: IThemeHeader;

    /**
     * Publisher-specific properties
     *
     * @alpha
     */
    reports?: IThemePublisher;

    /**
     * How documents with content version 2 look. Version 1 documents read `reports` until the
     * switch to version 2.
     *
     * @alpha
     */
    documents?: IThemeDocuments;

    /**
     * Image assets offered to documents
     *
     * @alpha
     */
    assets?: IThemeAssets;
}

/**
 * Theme metadata object
 *
 * @alpha
 */
export interface IThemeMetadataObject extends IMetadataObject {
    readonly type: "theme";
    readonly theme: ITheme;
}

/**
 * Theme definition represents modified or created theme
 *
 * @alpha
 */
export interface IThemeDefinition extends Partial<IMetadataObject> {
    readonly type: "theme";
    readonly theme: ITheme;
}
