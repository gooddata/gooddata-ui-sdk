// (C) 2024-2026 GoodData Corporation

import { type IDeclarativeLogicalModel, type IFiscalCalendar } from "@gooddata/sdk-model";

/**
 * Interface that represents logical model date dataset.
 * @alpha
 */
export interface IDateDataset {
    id: string;
    title: string;
    description?: string;
}

/**
 * Options for reading the declarative logical data model.
 *
 * @alpha
 */
export interface IDeclarativeLogicalModelOptions {
    /**
     * When true, the model also contains the datasets that the workspace inherits from its parents.
     * Defaults to false.
     */
    includeParents?: boolean;
}

/**
 * Service for querying and changing the logical data model of a workspace.
 *
 * @alpha
 */
export interface IWorkspaceLogicalModelService {
    /**
     * Returns information about date datasets in the workspace.
     * @param includeParents - true if parents should be included/
     */
    getDatasets(includeParents: boolean): Promise<IDateDataset[]>;

    /**
     * Returns the logical data model of the workspace in the declarative form.
     *
     * @param options - options of the read
     */
    getDeclarativeModel(options?: IDeclarativeLogicalModelOptions): Promise<IDeclarativeLogicalModel>;

    /**
     * Replaces the logical data model of the workspace.
     *
     * @param model - the new logical data model
     */
    setDeclarativeModel(model: IDeclarativeLogicalModel): Promise<void>;

    /**
     * Returns the fiscal calendars the workspace can use: its own and those it inherits from its parents.
     */
    getFiscalCalendars(): Promise<IFiscalCalendar[]>;
}
