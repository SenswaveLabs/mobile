import React, {
    createContext,
    useEffect,
    useContext,
    PropsWithChildren,
    FC,
    useState,
    useRef,
} from "react";
import { useHomes } from "../domain/HomeProvider";
import {
    AutomationDto,
    AutomationConditionDraft,
    AutomationResultDraft,
    AutomationSession,
    AutomationTriggerDraft,
} from "@/types/AutomationsTypes";
import {
    AUTOMATION_CHILD_LIMIT,
    AutomationChildKind,
    childCollection,
} from "@/utils/automationRules";

interface AutomationContextProps {
    session: AutomationSession | undefined;
    beginSession: (homeId: string, automation?: AutomationDto) => string;
    clearSession: (token: string) => void;
    isCurrentSession: (token: string) => boolean;
    /** Refuses an operation that already triggers this automation. */
    appendTrigger: (token: string, value: AutomationTriggerDraft) => boolean;
    appendCondition: (token: string, value: AutomationConditionDraft) => boolean;
    appendResult: (token: string, value: AutomationResultDraft) => boolean;
    removeDraftCondition: (token: string, index: number) => boolean;
    removeDraftResult: (token: string, index: number) => boolean;
    removeDraftTrigger: (token: string, index: number) => boolean;
    /** Mirrors a delete the server accepted for a saved automation. */
    removeSavedChild: (token: string, kind: AutomationChildKind, id: string) => boolean;
}

const AutomationContext = createContext<AutomationContextProps>({
    session: undefined,
    beginSession: () => "",
    clearSession: () => {},
    isCurrentSession: () => false,
    appendTrigger: () => false,
    appendCondition: () => false,
    appendResult: () => false,
    removeDraftCondition: () => false,
    removeDraftResult: () => false,
    removeDraftTrigger: () => false,
    removeSavedChild: () => false,
});

export const useAutomation = () => useContext(AutomationContext);

const AutomationProvider: FC<PropsWithChildren> = ({ children }) => {
    const homes = useHomes();
    const [session, setSession] = useState<AutomationSession | undefined>();
    const sessionRef = useRef<AutomationSession | undefined>(undefined);
    const nextToken = useRef(0);
    const currentHomeRef = useRef(homes.current);
    currentHomeRef.current = homes.current;
    const homeId = currentHomeRef.current?.id;

    const currentSession = (token: string) => {
        const current = sessionRef.current;
        const currentHome = currentHomeRef.current;
        if (!current || current.token !== token || current.homeId !== currentHome?.id)
            return undefined;
        if (
            current.automationId === undefined &&
            currentHome?.isOwner !== true &&
            currentHome?.canManage !== true
        )
            return undefined;
        return current;
    };

    const updateSession = (next: AutomationSession) => {
        sessionRef.current = next;
        setSession(next);
    };

    const beginSession = (requestedHomeId: string, automation?: AutomationDto): string => {
        const currentHome = currentHomeRef.current;
        if (!requestedHomeId || currentHome?.id !== requestedHomeId) return "";
        if (
            automation
                ? automation.homeId !== requestedHomeId
                : currentHome.isOwner !== true && currentHome.canManage !== true
        )
            return "";

        const token = `automation-session-${++nextToken.current}`;
        updateSession({
            token,
            homeId: requestedHomeId,
            ...(automation && { automationId: automation.id }),
            triggers: automation?.triggers?.slice() ?? [],
            conditions: automation?.conditions?.slice() ?? [],
            results: automation?.results?.slice() ?? [],
        });
        return token;
    };

    const clearSession = (token: string) => {
        if (sessionRef.current?.token !== token) return;
        sessionRef.current = undefined;
        setSession(undefined);
    };

    const isCurrentSession = (token: string) => Boolean(currentSession(token));

    // Drafts are capped locally; saved automations are capped by the server.
    const canAppend = (current: AutomationSession, count: number) =>
        current.automationId !== undefined
            ? currentHomeRef.current?.isOwner === true || currentHomeRef.current?.canManage === true
            : count < AUTOMATION_CHILD_LIMIT;

    const appendTrigger = (token: string, value: AutomationTriggerDraft) => {
        const current = currentSession(token);
        if (
            !current ||
            !canAppend(current, current.triggers.length) ||
            current.triggers.some((trigger) => trigger.operationId === value.operationId)
        )
            return false;
        updateSession({ ...current, triggers: [...current.triggers, value] });
        return true;
    };

    const appendCondition = (token: string, value: AutomationConditionDraft) => {
        const current = currentSession(token);
        if (!current || !canAppend(current, current.conditions.length)) return false;
        updateSession({ ...current, conditions: [...current.conditions, value] });
        return true;
    };

    const appendResult = (token: string, value: AutomationResultDraft) => {
        const current = currentSession(token);
        if (!current || !canAppend(current, current.results.length)) return false;
        updateSession({ ...current, results: [...current.results, value] });
        return true;
    };

    const removeDraftCondition = (token: string, index: number) => {
        const current = currentSession(token);
        if (
            !current ||
            current.automationId !== undefined ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= current.conditions.length
        )
            return false;
        updateSession({
            ...current,
            conditions: current.conditions.filter((_, rowIndex) => rowIndex !== index),
        });
        return true;
    };

    const removeDraftResult = (token: string, index: number) => {
        const current = currentSession(token);
        if (
            !current ||
            current.automationId !== undefined ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= current.results.length
        )
            return false;
        updateSession({
            ...current,
            results: current.results.filter((_, rowIndex) => rowIndex !== index),
        });
        return true;
    };

    const removeDraftTrigger = (token: string, index: number) => {
        const current = currentSession(token);
        if (
            !current ||
            current.automationId !== undefined ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= current.triggers.length
        )
            return false;
        updateSession({
            ...current,
            triggers: current.triggers.filter((_, rowIndex) => rowIndex !== index),
        });
        return true;
    };

    const removeSavedChild = (token: string, kind: AutomationChildKind, id: string) => {
        const current = currentSession(token);
        if (!current || current.automationId === undefined || !id) return false;
        const collection = childCollection[kind];
        const items: { id?: string }[] = current[collection];
        if (!items.some((item) => item.id === id)) return false;
        updateSession({ ...current, [collection]: items.filter((item) => item.id !== id) });
        return true;
    };

    useEffect(() => {
        const current = sessionRef.current;
        const currentHome = currentHomeRef.current;
        if (
            current &&
            (current.homeId !== homeId ||
                (current.automationId === undefined &&
                    currentHome?.isOwner !== true &&
                    currentHome?.canManage !== true))
        ) {
            sessionRef.current = undefined;
            setSession(undefined);
        }
    }, [homeId, homes.current?.isOwner, homes.current?.canManage]);

    return (
        <AutomationContext.Provider
            value={{
                session,
                beginSession,
                clearSession,
                isCurrentSession,
                appendTrigger,
                appendCondition,
                appendResult,
                removeDraftCondition,
                removeDraftResult,
                removeDraftTrigger,
                removeSavedChild,
            }}>
            {children}
        </AutomationContext.Provider>
    );
};

export default AutomationProvider;
