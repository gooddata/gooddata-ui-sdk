// (C) 2026 GoodData Corporation

import { useDispatch, useSelector } from "react-redux";

import { asyncProcessSelector, conversationSelector } from "../../store/messages/messagesSelectors.js";
import { stopResponseAction } from "../../store/messages/messagesSlice.js";

export function useStopResponse(onFocus?: () => void) {
    const dispatch = useDispatch();
    const isEvaluating = useSelector(asyncProcessSelector) === "evaluating";
    const conversationLocalId = useSelector(conversationSelector)?.localId;

    const stopResponse = () => {
        if (!isEvaluating || !conversationLocalId) {
            return;
        }
        dispatch(stopResponseAction({ conversationLocalId }));
        onFocus?.();
    };

    return { stopResponse };
}
