// (C) 2026 GoodData Corporation

import { v4 as uuid } from "uuid";

import {
    type ChatAssistantMessageEvent,
    type ChatDefinitionReceivedEvent,
    type ChatEvent,
} from "../store/events.js";

import { eventRequestIndex } from "./requestTransitions.js";
import {
    selectCopilotGenerationPending,
    selectCopilotReasoningTitle,
    selectCopilotSource,
    selectCopilotStatus,
} from "./selectors.js";
import { createCopilotState, transitionCopilot } from "./transitions.js";
import { matches } from "./transitionUtils.js";
import {
    type CopilotBuildType,
    type CopilotInput,
    type CopilotStatus,
    type ICopilotApplicationSource,
    type ICopilotConfiguration,
    type ICopilotContext,
    type ICopilotScope,
    type ICopilotSnapshot,
    type ICopilotSource,
    type ICopilotTarget,
} from "./types.js";

function freeze<T>(value: T): T {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

/**
 * Isolated headless workflow owner backed by pure transitions and immutable snapshots.
 *
 * @remarks
 * Create one instance per mounted editor/runtime and dispose it on teardown. Host callbacks run
 * after subscribers observe the committed state; application callbacks require an explicit
 * success or interruption acknowledgement. No application store or React setup is required.
 *
 * @public
 */
export class CopilotHandler<TBuild extends string = CopilotBuildType> {
    private state: ICopilotSnapshot<TBuild> = freeze(createCopilotState<TBuild>());
    private readonly listeners = new Set<() => void>();
    private readonly configuration: ICopilotConfiguration<TBuild>;
    private disposed = false;

    /** Register pure event policies and host callbacks once for this instance. */
    public constructor(configuration: ICopilotConfiguration<TBuild>) {
        this.configuration = {
            ...configuration,
            registrations: configuration.registrations.map((entry) => ({
                ...entry,
                skills: [...entry.skills],
            })),
        };
    }

    /** Consume one existing chat event. Ignored after disposal. */
    public handleEvent = (event: ChatEvent): void => {
        if (this.disposed) {
            return;
        }
        if (event.type === "onDefinitionReceived") {
            for (const registration of this.configuration.registrations) {
                const target = registration.resolveDefinition(event, this.state.context, this.state);
                if (
                    !target ||
                    target.type !== registration.type ||
                    !this.shouldApplyDefinition(event, target)
                ) {
                    continue;
                }
                const applicationId = this.definitionApplicationStarted({
                    target,
                    conversationId: event.conversationId,
                    threadId: event.threadId,
                });
                if (this.disposed || !this.state.applications.some((entry) => entry.id === applicationId)) {
                    return;
                }
                try {
                    registration.onApplyDefinition(event, applicationId, target);
                } catch (error) {
                    this.definitionApplicationInterrupted(applicationId);
                    throw error;
                }
                return;
            }
            return;
        }
        const previous = this.state;
        this.update({ kind: "event", event });
        if (event.type === "chatAssistantMessage") {
            this.cancelUnsupportedGeneration(event, previous);
        }
        if (
            !this.disposed &&
            event.type === "chatClarificationQuestions" &&
            event.responses === undefined &&
            event.questions.length > 0 &&
            !this.hasPendingClarification(previous, event.interactionId) &&
            this.hasPendingClarification(this.state, event.interactionId) &&
            this.configuration.registrations.some(
                ({ type }) =>
                    this.getStatus({
                        type,
                        objectId: this.state.context.objectId,
                        isEditing: this.state.context.isEditing,
                        isBuilder: !!this.state.context.builderTarget,
                    }) !== "idle",
            )
        ) {
            this.configuration.onClarificationQuestions?.(event);
        }
    };

    /** Update host facts without reading routes or application state. */
    public setContext = (context: ICopilotContext<TBuild>): void => {
        this.update({ kind: "context", context });
    };

    /** Record an explicit creation intent before seeding the chat. */
    public startGeneration = (type: TBuild): void => {
        this.update({ kind: "startGeneration", type });
    };

    /** Cancel pending creation or edits of this type without stopping the assistant stream or undoing applied work. */
    public cancelGeneration = (type: TBuild): void => {
        this.update({ kind: "cancelGeneration", type });
    };

    /**
     * Cancel generation and interrupt applications of this type when leaving a builder.
     *
     * @remarks
     * Previously applied definitions do not prevent cancellation.
     *
     * @returns False without changes if the next object has an application in progress; true otherwise.
     */
    public cancelStaleBuild = (type: TBuild, nextObjectId?: string): boolean => {
        const applications = this.state.applications.filter(({ target }) => target.type === type);
        if (nextObjectId && applications.some(({ target }) => target.objectId === nextObjectId)) {
            return false;
        }

        this.cancelGeneration(type);
        for (const application of applications) {
            this.definitionApplicationInterrupted(application.id);
        }
        return true;
    };

    /** Clear foreground chat progress, preserving background requests and generation intent. */
    public resetInteraction = (): void => {
        this.update({ kind: "resetInteraction" });
    };

    /** Apply a host navigation/reset boundary, preserving applications in progress. */
    public resetTarget = (target: ICopilotTarget<TBuild>): void => {
        this.update({ kind: "resetTarget", target });
    };

    /**
     * Track a host-initiated application, including an explicit draft-link open.
     * Returns its correlation ID, or an empty string after disposal.
     */
    public definitionApplicationStarted = (source: ICopilotApplicationSource<TBuild>): string => {
        if (this.disposed) {
            return "";
        }
        const id = uuid();
        this.update({ kind: "applicationStarted", id, source });
        return id;
    };

    /** Acknowledge installation, using the final applied object identifier. Stale IDs are ignored. */
    public definitionApplied = (applicationId: string, target: ICopilotTarget<TBuild>): void => {
        this.update({ kind: "applicationApplied", id: applicationId, target });
    };

    /** Release an interrupted application without cancelling a still-running response. */
    public definitionApplicationInterrupted = (applicationId: string): void => {
        this.update({ kind: "applicationInterrupted", id: applicationId });
    };

    /** Read the stable, recursively frozen snapshot. */
    public getSnapshot = (): ICopilotSnapshot<TBuild> => this.state;

    /** Subscribe directly to changes. The returned function removes this subscription. */
    public subscribe = (listener: () => void): (() => void) => {
        if (this.disposed) {
            return () => {};
        }
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    /** Query the same pure scoped progress selector used by headless consumers. */
    public getStatus = (scope: ICopilotScope<TBuild>): CopilotStatus =>
        selectCopilotStatus(this.state, scope);

    /** Whether a creation intent or skill-activated creation is still pending. */
    public isGenerationPending = (type: TBuild): boolean => selectCopilotGenerationPending(this.state, type);

    /** Read the foreground reasoning heading. */
    public getReasoningTitle = (): string | undefined => selectCopilotReasoningTitle(this.state);

    /** Read the origin associated with the applied object, not the selected chat. */
    public getAppliedSource = (target: ICopilotTarget<TBuild>): ICopilotSource | undefined =>
        selectCopilotSource(this.state, target);

    /** Whether this exact workflow target has a pending or applied definition, regardless of chat selection. */
    public hasDefinition = (target: ICopilotTarget<TBuild>): boolean =>
        [...this.state.applications, ...this.state.sources].some(
            (entry) => entry.target.type === target.type && entry.target.objectId === target.objectId,
        );

    /** Permanently stop processing and release all listeners. Idempotent. */
    public dispose = (): void => {
        this.disposed = true;
        this.listeners.clear();
    };

    private cancelUnsupportedGeneration(
        event: ChatAssistantMessageEvent,
        previous: ICopilotSnapshot<TBuild>,
    ): void {
        if (!event.agent) {
            return;
        }
        const availableSkills = event.agent.effectiveSkills ?? [];
        for (const { type, skills } of this.configuration.registrations) {
            if (
                // Subscribers may have started a replacement generation while the event was published.
                this.state.generationRevision === previous.generationRevision &&
                this.assistantMessageOwnsGeneration(event, previous, type) &&
                this.isGenerationPending(type) &&
                !skills.some((skill) => availableSkills.includes(skill))
            ) {
                this.cancelGeneration(type);
            }
        }
    }

    /**
     * Whether this reply belongs to the generation it would cancel, using the pre-message snapshot.
     * A tracked request must not be superseded, must be newer than the last generation boundary,
     * and must represent creation of this type. Without a tracked request, only a reply matching
     * the foreground thread and generation type can cancel generation.
     */
    private assistantMessageOwnsGeneration(
        event: ChatAssistantMessageEvent,
        previous: ICopilotSnapshot<TBuild>,
        type: TBuild,
    ): boolean {
        const pending = previous.requests[eventRequestIndex(previous, event)];
        if (pending) {
            return (
                !pending.superseded &&
                pending.revision > (previous.generationRevision ?? 0) &&
                (pending.generation === type || (pending.type === type && pending.intent === "create"))
            );
        }
        return matches(previous.interaction, event.threadId) && previous.generation === type;
    }

    private hasPendingClarification(snapshot: ICopilotSnapshot<TBuild>, interactionId: string): boolean {
        return this.configuration.registrations.some(
            ({ type }) =>
                snapshot.requests.some(
                    (request) =>
                        !request.superseded &&
                        (request.type ?? request.generation) === type &&
                        request.pendingClarificationIds?.includes(interactionId),
                ) ||
                ((snapshot.interaction.build?.type === type ||
                    (snapshot.generation === type &&
                        !snapshot.requests.some(
                            (request) =>
                                request.generation === type &&
                                request.revision > (snapshot.generationRevision ?? 0),
                        ))) &&
                    snapshot.interaction.pendingClarificationIds.includes(interactionId)),
        );
    }

    private shouldApplyDefinition(
        event: ChatDefinitionReceivedEvent,
        target: ICopilotTarget<TBuild>,
    ): boolean {
        if (
            !event.interactionId &&
            this.state.cancelledRequests?.some(
                (request) =>
                    request.type === target.type && matches(request, event.threadId, event.conversationId),
            )
        ) {
            return false;
        }
        const { context } = this.state;
        const builderTarget = context.builderTarget?.type === target.type ? context.builderTarget : undefined;
        if (builderTarget?.objectId === target.objectId) {
            return true;
        }
        if (event.interactionId) {
            return false;
        }
        const source = builderTarget ? this.getAppliedSource(builderTarget) : undefined;
        const isBuilderFollowUp =
            source?.threadId && event.threadId
                ? source.threadId === event.threadId
                : !!source?.conversationId && source.conversationId === event.conversationId;
        return (
            this.isGenerationPending(target.type) ||
            isBuilderFollowUp ||
            (context.type === target.type && !!context.isEditing && context.objectId === target.objectId)
        );
    }

    private update(input: CopilotInput<TBuild>): void {
        if (this.disposed) {
            return;
        }
        const next = transitionCopilot(this.state, input, this.configuration);
        if (next === this.state) {
            return;
        }
        this.state = freeze(next);
        const listeners = Array.from(this.listeners);
        for (const listener of listeners) {
            if (!this.disposed && this.listeners.has(listener)) {
                listener();
            }
        }
    }
}
