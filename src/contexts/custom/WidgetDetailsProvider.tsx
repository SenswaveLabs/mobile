import type { OperationDto, WidgetDto, WidgetType } from "@/types/DeviceTypes";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    FC,
    PropsWithChildren,
} from "react";
import { useHttpClient } from "../HttpClientProvider";
import { isConsumedOperation } from "@/utils/operationValidation";
import {
    parseWidgetTypeAvailability,
    type WidgetTypeAvailability,
} from "@/utils/widgetTypeAvailability";

export interface AddWidgetDto {
    operationId: string;
    name: string;
    type: WidgetType;
    configuration: any;
}

/** The changed fields of a saved widget. A changed configuration is always complete. */
export type UpdateWidgetDto = Partial<Pick<AddWidgetDto, "name" | "configuration">>;

interface WidgetDetailsContextProps {
    loading: boolean;
    loadError: string;
    operation: OperationDto | undefined;
    /** The draft that the form changes. */
    widget: WidgetDto | undefined;
    /** The widget as the API has it. Set for details only. */
    savedWidget: WidgetDto | undefined;
    /** Loaded for creation only; details never offer a type choice. */
    widgetTypes: WidgetTypeAvailability | undefined;
    errors: { nameError: string };
    setWidget: (widget: WidgetDto) => void;
    initializeForAdd: (operationId: string) => Promise<void>;
    initializeForDisplay: (widgetId: string) => Promise<void>;
    toAddDto: () => AddWidgetDto;
    toUpdateDto: () => UpdateWidgetDto;
    acceptUpdate: (update: UpdateWidgetDto) => void;
    isValid: boolean;
    setIsValid: (valid: boolean) => void;
    validateDto: (showErrors?: boolean) => boolean;
    setAdditionalValidation: (callback: (() => boolean) | null) => void;
}

const WidgetDetailsContext = createContext<WidgetDetailsContextProps>({
    loading: true,
    loadError: "",
    operation: undefined,
    widget: undefined,
    savedWidget: undefined,
    widgetTypes: undefined,
    errors: { nameError: "" },
    setWidget: () => {},
    initializeForAdd: async () => {},
    initializeForDisplay: async () => {},
    toAddDto: () => ({ operationId: "", name: "", type: "Invalid", configuration: {} }),
    toUpdateDto: () => ({}),
    acceptUpdate: () => {},
    isValid: false,
    setIsValid: () => {},
    validateDto: () => false,
    setAdditionalValidation: () => {},
});

const isConfiguration = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value);

const isWidgetConfiguration = (value: unknown, type: string) => {
    if (!isConfiguration(value)) return false;
    if (type === "Radio" && value.options != null) {
        if (
            !Array.isArray(value.options) ||
            !value.options.every(
                (option) =>
                    isConfiguration(option) &&
                    typeof option.optionName === "string" &&
                    typeof option.displayName === "string" &&
                    typeof option.icon === "string",
            )
        )
            return false;
    }
    if (type === "Display" && value.unit != null && typeof value.unit !== "string") return false;
    if (
        type === "Slider" &&
        value.step != null &&
        (typeof value.step !== "number" || !Number.isFinite(value.step))
    )
        return false;
    return (
        type !== "Button" ||
        value.value == null ||
        typeof value.value === "string" ||
        typeof value.value === "boolean" ||
        (typeof value.value === "number" && Number.isFinite(value.value))
    );
};

export const WidgetDetailsProvider: FC<PropsWithChildren> = ({ children }) => {
    const httpClient = useHttpClient();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [operation, setOperation] = useState<OperationDto>();
    const [widget, setWidgetState] = useState<WidgetDto>();
    const [savedWidget, setSavedWidget] = useState<WidgetDto>();
    const [widgetTypes, setWidgetTypes] = useState<WidgetTypeAvailability>();
    const [errors, setErrors] = useState({ nameError: "" });
    const [isValid, setIsValid] = useState(false);
    const widgetRef = useRef<WidgetDto | undefined>(undefined);
    const requestRef = useRef(0);
    const additionalValidateRef = useRef<(() => boolean) | null>(null);

    useEffect(
        () => () => {
            ++requestRef.current;
        },
        [],
    );

    const setWidget = useCallback((value: WidgetDto) => {
        widgetRef.current = value;
        setWidgetState(value);
    }, []);

    const readOperation = useCallback(
        async (operationId: string) => {
            const result = await httpClient.get(`v1/devices/operations/${operationId}`);
            if (!result.isSuccess || !result.response) throw new Error("Operation read failed");
            const content: unknown = await result.response.json();
            if (!isConsumedOperation(content, operationId)) {
                throw new Error("Invalid operation");
            }
            return content;
        },
        [httpClient],
    );

    const readWidgetTypes = useCallback(
        async (operationId: string) => {
            const result = await httpClient.get(
                `v1/devices/widgets/types?operationId=${encodeURIComponent(operationId)}`,
            );
            if (!result.isSuccess || !result.response) throw new Error("Widget types read failed");
            const types = parseWidgetTypeAvailability(await result.response.json(), operationId);
            if (!types) throw new Error("Invalid widget types");
            return types;
        },
        [httpClient],
    );

    const initialize = useCallback(
        async (id: string, display: boolean) => {
            const request = ++requestRef.current;
            setLoading(true);
            setLoadError("");
            setOperation(undefined);
            widgetRef.current = undefined;
            setWidgetState(undefined);
            setSavedWidget(undefined);
            setWidgetTypes(undefined);
            setErrors({ nameError: "" });
            setIsValid(false);
            additionalValidateRef.current = null;

            try {
                if (!id?.trim()) throw new Error("Missing identifier");
                let nextWidget: WidgetDto;
                let nextOperation: OperationDto;
                let nextTypes: WidgetTypeAvailability | undefined;
                if (display) {
                    const result = await httpClient.get(`v1/devices/widgets/${id}`);
                    if (!result.isSuccess || !result.response)
                        throw new Error("Widget read failed");
                    nextWidget = (await result.response.json()) as WidgetDto;
                    if (
                        !nextWidget ||
                        nextWidget.id !== id ||
                        typeof nextWidget.operationId !== "string" ||
                        !nextWidget.operationId.trim() ||
                        typeof nextWidget.deviceId !== "string" ||
                        typeof nextWidget.name !== "string" ||
                        typeof nextWidget.type !== "string" ||
                        typeof nextWidget.enabled !== "boolean" ||
                        !isWidgetConfiguration(nextWidget.configuration, nextWidget.type)
                    ) {
                        throw new Error("Invalid widget");
                    }
                    nextOperation = await readOperation(nextWidget.operationId);
                } else {
                    [nextOperation, nextTypes] = await Promise.all([
                        readOperation(id),
                        readWidgetTypes(id),
                    ]);
                    const [firstType] = nextTypes.available;
                    if (!firstType) throw new Error("No widget types available");
                    nextWidget = {
                        id: "",
                        deviceId: "",
                        operationId: id,
                        name: "",
                        type: nextTypes.available.includes("Button") ? "Button" : firstType,
                        enabled: true,
                        configuration: {},
                    };
                }
                if (request !== requestRef.current) return;
                setOperation(nextOperation);
                setWidgetTypes(nextTypes);
                setWidget(nextWidget);
                if (display) setSavedWidget(nextWidget);
            } catch {
                if (request === requestRef.current)
                    setLoadError(
                        display
                            ? "Couldn't load this widget. Try again."
                            : "Couldn't load the widget options. Try again.",
                    );
            } finally {
                if (request === requestRef.current) setLoading(false);
            }
        },
        [httpClient, readOperation, readWidgetTypes, setWidget],
    );

    const initializeForAdd = useCallback(
        (operationId: string) => initialize(operationId, false),
        [initialize],
    );
    const initializeForDisplay = useCallback(
        (widgetId: string) => initialize(widgetId, true),
        [initialize],
    );

    const toAddDto = (): AddWidgetDto => ({
        operationId: widgetRef.current?.operationId ?? "",
        name: widgetRef.current?.name.trim() ?? "",
        type: widgetRef.current?.type ?? "Invalid",
        configuration: widgetRef.current?.configuration ?? {},
    });

    const toUpdateDto = (): UpdateWidgetDto => {
        const current = widgetRef.current;
        const update: UpdateWidgetDto = {};
        if (!current || !savedWidget) return update;
        const name = current.name.trim();
        if (name !== savedWidget.name) update.name = name;
        if (JSON.stringify(current.configuration) !== JSON.stringify(savedWidget.configuration))
            update.configuration = current.configuration;
        return update;
    };

    const acceptUpdate = (update: UpdateWidgetDto) => {
        setSavedWidget((current) => current && { ...current, ...update });
        if (widgetRef.current) setWidget({ ...widgetRef.current, ...update });
    };

    const validateDto = (showErrors = false) => {
        const current = widgetRef.current;
        const name = current?.name.trim() ?? "";
        const nameError =
            name.length === 0
                ? showErrors
                    ? "Name is required."
                    : ""
                : name.length < 3 || name.length > 64
                  ? "Use 3–64 characters."
                  : "";
        setErrors({ nameError });
        const additionalValid = additionalValidateRef.current?.() ?? true;
        const valid =
            name.length >= 3 &&
            name.length <= 64 &&
            Boolean(operation && current) &&
            // The type of a saved widget cannot change, so only a new widget needs the check.
            Boolean(current?.id || widgetTypes?.available.includes(current?.type as WidgetType)) &&
            additionalValid;
        setIsValid(valid);
        return valid;
    };

    const setAdditionalValidation = useCallback((callback: (() => boolean) | null) => {
        additionalValidateRef.current = callback;
    }, []);

    return (
        <WidgetDetailsContext.Provider
            value={{
                loading,
                loadError,
                operation,
                widget,
                savedWidget,
                widgetTypes,
                errors,
                setWidget,
                initializeForAdd,
                initializeForDisplay,
                toAddDto,
                toUpdateDto,
                acceptUpdate,
                isValid,
                setIsValid,
                validateDto,
                setAdditionalValidation,
            }}>
            {children}
        </WidgetDetailsContext.Provider>
    );
};

export const useWidgetDetails = () => useContext(WidgetDetailsContext);
