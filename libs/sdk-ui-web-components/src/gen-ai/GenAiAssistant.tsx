// (C) 2022-2026 GoodData Corporation

import { type GenAIObjectType } from "@gooddata/sdk-model";
import type { LinkHandlerEvent } from "@gooddata/sdk-ui-gen-ai";

import { CustomElementAdapter, GET_COMPONENT, LOAD_COMPONENT } from "../common/CustomElementAdapter.js";
import { type CustomElementContext } from "../context.js";

import { type ICommonPropertiesDefinition, getProperties, loadGenAi, setActions } from "./common.js";
import type { createDashboardLinkedAssistant } from "./internal/DashboardLinkedAssistant.js";

type IGenAIAssistant = ReturnType<typeof createDashboardLinkedAssistant>;
type IGenAIAssistantLinkClick = Omit<LinkHandlerEvent, "preventDefault">;

export class GenAIAssistant
    extends CustomElementAdapter<IGenAIAssistant>
    implements ICommonPropertiesDefinition
{
    //HANDLERS: Policy type check
    declare isLinkEnabled?: (type: GenAIObjectType) => boolean;

    //HANDLES: CLICK

    declare onLinkClick?: (event: CustomEvent<IGenAIAssistantLinkClick>) => string | undefined;

    //DISPATCHER

    declare _dispatch?: ICommonPropertiesDefinition["_dispatch"];
    declare _onDispatcher?: ICommonPropertiesDefinition["_onDispatcher"];

    set onDispatcher(onDispatcher: (action: any) => void) {
        this._onDispatcher = onDispatcher;
        if (this._dispatch && onDispatcher) {
            onDispatcher(this._dispatch);
        }
    }
    get onDispatcher(): ((action: any) => void) | undefined {
        return this._onDispatcher;
    }

    //COMPONENT

    static get observedAttributes() {
        return ["workspace", "locale", "objectTypes", "dashboard-source"];
    }

    override getLiveProperties() {
        return ["onLinkClick", "onDispatcher"];
    }

    override connectedCallback() {
        super.connectedCallback();
        void setActions(this);
    }

    override async [LOAD_COMPONENT]() {
        const [{ GenAIAssistant }, { createDashboardLinkedAssistant }] = await Promise.all([
            loadGenAi(),
            import("./internal/DashboardLinkedAssistant.js"),
        ]);

        return createDashboardLinkedAssistant(GenAIAssistant);
    }

    override [GET_COMPONENT](Component: IGenAIAssistant, { backend, workspaceId }: CustomElementContext) {
        const props = getProperties(this, "<gd-ai-assistant>");

        return (
            <Component
                backend={backend}
                workspace={workspaceId}
                dashboardSource={this.getAttribute("dashboard-source") ?? undefined}
                {...props}
            />
        );
    }
}
