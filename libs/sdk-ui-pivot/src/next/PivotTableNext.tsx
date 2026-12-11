// (C) 2025-2026 GoodData Corporation

import {
    type CSSProperties,
    type FocusEvent,
    type MouseEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
} from "react";

import { ColumnAutoSizeModule, _HorizontalResizeModule } from "ag-grid-community";
import { AllEnterpriseModule, LicenseManager, ModuleRegistry } from "ag-grid-enterprise";
import { AgGridReact } from "ag-grid-react";

import { IntlWrapper } from "@gooddata/sdk-ui";
import { OverlayController, OverlayControllerProvider } from "@gooddata/sdk-ui-kit";
import { ThemeContextProvider } from "@gooddata/sdk-ui-theme-provider";
import { installScaledAgGrid } from "@gooddata/sdk-ui-vis-commons";

import { AvoidResizeFlickering } from "./components/AvoidResizeFlickering.js";
import { DrillableCellHintProvider } from "./components/Cell/DrillableCellHint.js";
import { ErrorComponent } from "./components/ErrorComponent.js";
import { LoadingComponent } from "./components/LoadingComponent.js";
import { OVERLAY_CONTROLLER_Z_INDEX } from "./constants/internal.js";
import { AgGridApiProvider } from "./context/AgGridApiContext.js";
import { ColumnDefsProvider } from "./context/ColumnDefsContext.js";
import { CurrentDataViewProvider } from "./context/CurrentDataViewContext.js";
import { DrillableItemsRefProvider } from "./context/DrillableItemsRefContext.js";
import { HeaderMenuProvider } from "./context/HeaderMenuContext.js";
import { InitialExecutionContextProvider } from "./context/InitialExecutionContext.js";
import { PivotTablePropsProvider, usePivotTableProps } from "./context/PivotTablePropsContext.js";
import { PivotTableSizingProvider } from "./context/PivotTableSizingContext.js";
import { RuntimeErrorProvider, useRuntimeError } from "./context/RuntimeErrorContext.js";
import { TableReadyProvider } from "./context/TableReadyContext.js";
import { TotalLabelProvider } from "./context/TotalLabelContext.js";
import { b } from "./features/styling/bem.js";
import { useInitExecution } from "./hooks/init/useInitExecution.js";
import { useInitExecutionResult } from "./hooks/init/useInitExecutionResult.js";
import { useAgGridReactProps } from "./hooks/useAgGridReactProps.js";
import { useClearCellSelection } from "./hooks/useClearCellSelection.js";
import { useResolvedProps } from "./hooks/useResolvedProps.js";
import { getPivotContainerTestIdProps } from "./testing/dataTestIdGenerators.js";
import { type ICorePivotTableNextProps } from "./types/internal.js";
import { type IPivotTableNextProps } from "./types/public.js";

const pivotOverlayController = OverlayController.getInstance(OVERLAY_CONTROLLER_Z_INDEX);

installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule]);

/**
 * PivotTableNext is the new pivot table component built on AG Grid Enterprise.
 *
 * This component replaces the legacy PivotTable component and offers:
 * - Better performance for large datasets
 * - Configurable text wrapping for long content
 * - Cell selection and copy capabilities
 * - Advanced column resizing options
 *
 * @remarks
 * This component uses AG Grid Enterprise. While an AG Grid license is optional,
 * tables will display a watermark without one. For production use, you can provide
 * your license via the `agGridToken` prop or using `AgGridTokenProvider`.
 *
 * The legacy PivotTable component will be replaced by PivotTableNext in the next major version.
 * We will also remove all '*next' suffixes from the component names and move this component to
 * the main package exports.
 *
 * @public
 */
export function PivotTableNext(props: IPivotTableNextProps) {
    const resolvedProps = useResolvedProps(props);
    const execution = useInitExecution(resolvedProps);

    return <PivotTableNextImplementation {...resolvedProps} execution={execution} />;
}

/**
 * This component needs to be wrapped with intl
 * @internal
 */
export function PivotTableNextImplementation(props: ICorePivotTableNextProps) {
    return (
        <AgGridApiProvider>
            <PivotTableSizingProvider>
                <PivotTablePropsProvider {...props}>
                    <RuntimeErrorProvider>
                        <CurrentDataViewProvider>
                            <IntlWrapper locale={props.locale}>
                                <ThemeContextProvider theme={props.theme || {}} themeIsLoading={false}>
                                    <OverlayControllerProvider overlayController={pivotOverlayController}>
                                        <PivotTableNextWithInitialization />
                                    </OverlayControllerProvider>
                                </ThemeContextProvider>
                            </IntlWrapper>
                        </CurrentDataViewProvider>
                    </RuntimeErrorProvider>
                </PivotTablePropsProvider>
            </PivotTableSizingProvider>
        </AgGridApiProvider>
    );
}

function PivotTableNextWithInitialization() {
    const { result, status, error } = useInitExecutionResult();
    const { runtimeError, setRuntimeError } = useRuntimeError();

    useEffect(() => {
        if (status === "pending" || status === "loading") {
            setRuntimeError(undefined);
        }
    }, [status, setRuntimeError]);

    if (status === "pending" || status === "loading") {
        return <LoadingComponent />;
    }

    if (runtimeError) {
        return <ErrorComponent error={runtimeError} />;
    }

    if (status === "error") {
        return <ErrorComponent error={error} />;
    }

    const { initialExecutionResult, initialDataView } = result;

    return (
        <InitialExecutionContextProvider
            initialExecutionResult={initialExecutionResult}
            initialDataView={initialDataView}
        >
            <TableReadyProvider>
                <DrillableItemsRefProvider>
                    <ColumnDefsProvider>
                        <TotalLabelProvider>
                            <HeaderMenuProvider>
                                <RenderPivotTableNextAgGrid />
                            </HeaderMenuProvider>
                        </TotalLabelProvider>
                    </ColumnDefsProvider>
                </DrillableItemsRefProvider>
            </TableReadyProvider>
        </InitialExecutionContextProvider>
    );
}

function RenderPivotTableNextAgGrid() {
    const agGridReactProps = useAgGridReactProps();
    const { config } = usePivotTableProps();
    const clearCellSelection = useClearCellSelection();

    useMemo(() => {
        if (config.agGridToken) {
            LicenseManager.setLicenseKey(config.agGridToken);
        }
    }, [config.agGridToken]);

    useMemo(() => {
        ModuleRegistry.registerModules([
            // TODO: replace with used modules only (to decrease bundle size)
            AllEnterpriseModule,
        ]);
    }, []);

    const isResizingRef = useRef(false);

    // Prevent interactions during column resize
    const stopEventOnResize = (e: MouseEvent): void => {
        if ((e.target as Element)?.className?.includes?.("ag-header-cell-resize")) {
            isResizingRef.current = true;
            e.preventDefault();
            e.stopPropagation();
        }
    };

    // Prevent events that happen after a resize operation
    const stopEventAfterResize = (e: MouseEvent): void => {
        if (isResizingRef.current) {
            isResizingRef.current = false;
            e.preventDefault();
            e.stopPropagation();
        }
    };

    const handleBlur = useCallback(
        (e: FocusEvent<HTMLDivElement>) => {
            // Only clear selection if focus is moving outside the table container
            if (!e.currentTarget.contains(e.relatedTarget)) {
                clearCellSelection();
            }
        },
        [clearCellSelection],
    );

    // Generate a key that changes when accessibility mode is enabled/disabled
    // This forces the grid to be recreated, which is necessary when changing
    // virtualization settings (suppressColumnVirtualisation, suppressRowVirtualisation)
    const gridKey = useMemo(() => {
        const accessibilityEnabled = config.enableAccessibility ?? false;
        return `ag-grid-${accessibilityEnabled ? "accessible" : "virtualized"}`;
    }, [config.enableAccessibility]);

    return (
        <AvoidResizeFlickering>
            {({ isReadyForInitialPaint }) => {
                const isAutoHeight = agGridReactProps.domLayout === "autoHeight";
                const containerStyle: CSSProperties = {
                    height: config.maxHeight ?? "100%",
                    overflowX: "hidden",
                    overflowY: isAutoHeight ? "auto" : "hidden",
                    visibility: isReadyForInitialPaint ? "visible" : "hidden",
                };
                return (
                    <div
                        className={b()}
                        style={containerStyle}
                        onMouseDown={stopEventOnResize}
                        onDragStart={stopEventOnResize}
                        onClick={stopEventAfterResize}
                        onBlur={handleBlur}
                        {...getPivotContainerTestIdProps(isReadyForInitialPaint)}
                    >
                        <DrillableCellHintProvider>
                            <AgGridReact key={gridKey} {...agGridReactProps} />
                        </DrillableCellHintProvider>
                    </div>
                );
            }}
        </AvoidResizeFlickering>
    );
}
