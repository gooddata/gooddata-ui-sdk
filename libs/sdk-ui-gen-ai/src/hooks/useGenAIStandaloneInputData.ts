// (C) 2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import { useDispatch, useSelector } from "react-redux";

import { type AgentCustomSkill } from "@gooddata/sdk-model";

import { getStandaloneSelectedAgentId } from "../components/utils/agentSelection.js";
import {
    agentsSelector,
    conversationsLoadedSelector,
    selectedAgentIdSelector,
} from "../store/messages/messagesSelectors.js";
import { setSelectedAgentAction } from "../store/messages/messagesSlice.js";

/**
 * @param requiredSkills - skills an agent must all support to be listed
 * @param anyOfSkills - skills of which an agent must support at least one to be listed; an empty list
 * asks for none
 * @public
 */
export function useGenAIStandaloneInputData(
    requiredSkills?: AgentCustomSkill[],
    anyOfSkills?: AgentCustomSkill[],
) {
    const dispatch = useDispatch();
    const agentsList = useSelector(agentsSelector);
    const currentAgentId = useSelector(selectedAgentIdSelector);
    const conversationsLoaded = useSelector(conversationsLoadedSelector);

    const setSelectedAgent = useCallback(
        (agentId: string | undefined) => {
            dispatch(setSelectedAgentAction({ agentId }));
        },
        [dispatch],
    );

    const agents = useMemo(() => {
        if (!requiredSkills && !anyOfSkills?.length) {
            return agentsList;
        }
        return agentsList?.filter((agent) => {
            const hasSkill = (skill: AgentCustomSkill) => agent?.effectiveSkills?.includes(skill) === true;
            return (
                (requiredSkills ?? []).every(hasSkill) && (!anyOfSkills?.length || anyOfSkills.some(hasSkill))
            );
        });
    }, [requiredSkills, anyOfSkills, agentsList]);

    const selectedAgentId = getStandaloneSelectedAgentId({ agents, selectedAgentId: currentAgentId });

    return {
        agents,
        selectedAgentId,
        conversationsLoaded,
        setSelectedAgent,
    };
}
