// (C) 2021-2026 GoodData Corporation

import { type DashboardDateFilterOfAnyType } from "@gooddata/sdk-model";

import {
    type OptionalDateFilterComponentProvider,
    type OptionalDateFilterOfAnyTypeComponentProvider,
} from "../../presentation/dashboardContexts/types.js";
import { toDateFilterOfAnyTypeProvider } from "../../presentation/filterBar/dateFilter/dateFilterOfAnyTypeProvider.js";
import { type CustomDashboardDateFilterOfAnyTypeComponent } from "../../presentation/filterBar/dateFilter/types.js";
import { type IDateFiltersCustomizer } from "../customizer.js";

import { type IDashboardCustomizationLogger } from "./customizationLogging.js";

interface IDateFiltersCustomizerState {
    addCustomProvider(provider: OptionalDateFilterOfAnyTypeComponentProvider): void;
    /**
     * Undefined means that no plugin customized the filter. The default component is not part of the state, so
     * that the dashboard can tell it from a plugin that chose it and use a provider of its host first.
     */
    resolveCustom(
        filter: DashboardDateFilterOfAnyType,
    ): CustomDashboardDateFilterOfAnyTypeComponent | undefined;
}

class DefaultDateFiltersCustomizerState implements IDateFiltersCustomizerState {
    /*
     * Chain of custom providers. Providers are evaluated from last to first. As soon as some provider returns
     * a Component, then that component will be used for rendering. If provider returns undefined, the evaluation
     * continues to next provider in the chain.
     */
    private readonly providerChain: OptionalDateFilterOfAnyTypeComponentProvider[] = [];

    addCustomProvider(provider: OptionalDateFilterOfAnyTypeComponentProvider): void {
        this.providerChain.push(provider);
    }

    resolveCustom(
        filter: DashboardDateFilterOfAnyType,
    ): CustomDashboardDateFilterOfAnyTypeComponent | undefined {
        for (const provider of [...this.providerChain].reverse()) {
            const Component = provider(filter);

            if (Component) {
                return Component;
            }
        }

        return undefined;
    }
}

/**
 * Sealed customizer state will not allow to perform any modifications of the state. Sealing the state
 * is essential to make the customization more defensive: during the registration, the plugin can hang
 * onto the dashboard customizer - stash it somewhere. And then after registration try to use the customizer
 * and try to do additional 'ad-hoc' customizations.
 *
 * Such a thing is not supported by the lifecycle and this sealing is in place to prevent plugins going into
 * that dangerous territory.
 */
class SealedDateFiltersCustomizerState implements IDateFiltersCustomizerState {
    constructor(
        private readonly logger: IDashboardCustomizationLogger,
        private readonly state: IDateFiltersCustomizerState,
    ) {}

    public addCustomProvider = (_provider: OptionalDateFilterOfAnyTypeComponentProvider): void => {
        this.logger.warn(
            `Attempting to customize DateFilter rendering outside of plugin registration. Ignoring.`,
        );
    };

    public resolveCustom = (
        filter: DashboardDateFilterOfAnyType,
    ): CustomDashboardDateFilterOfAnyTypeComponent | undefined => {
        return this.state.resolveCustom(filter);
    };
}

/**
 * Default implementation of the DateFilter rendering customizer. Notice that the state of the customizations
 * is kept separate from this class.
 *
 * This code is responsible for creation of the providers (if needed) and then updating the state
 * accordingly. The customizer state methods are responsible for doing correct updates of the state itself. This
 * decoupling is in place so that it is possible to seal the state and prevent write operations from some point
 * onward. See {@link SealedDateFilterCustomizerState} for more motivation behind this.
 *
 * @internal
 */
export class DefaultDateFiltersCustomizer implements IDateFiltersCustomizer {
    private readonly logger: IDashboardCustomizationLogger;
    private state: IDateFiltersCustomizerState;

    constructor(logger: IDashboardCustomizationLogger) {
        this.logger = logger;
        this.state = new DefaultDateFiltersCustomizerState();
    }

    public withCustomProvider = (provider: OptionalDateFilterComponentProvider): IDateFiltersCustomizer => {
        this.state.addCustomProvider(toDateFilterOfAnyTypeProvider(provider));

        return this;
    };

    public withCustomProviderOfAnyType = (
        provider: OptionalDateFilterOfAnyTypeComponentProvider,
    ): IDateFiltersCustomizer => {
        this.state.addCustomProvider(provider);

        return this;
    };

    /**
     * Returns the provider of the registered customizations. It returns undefined for a filter that no plugin
     * customized, so that the dashboard can still use a provider passed by its host before the default one.
     */
    public getDateFilterOfAnyTypeProvider = (): OptionalDateFilterOfAnyTypeComponentProvider => {
        return (filter) => this.state.resolveCustom(filter);
    };

    public sealCustomizer = (): void => {
        this.state = new SealedDateFiltersCustomizerState(this.logger, this.state);
    };
}
