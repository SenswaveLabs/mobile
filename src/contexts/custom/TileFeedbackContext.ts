import { createContext, useContext } from "react";

export interface TileFailure {
    source: string;
    name: string;
    message: string;
    retry: () => Promise<boolean>;
}

export interface TileFeedback {
    report: (failure: TileFailure) => void;
    clear: (source: string) => void;
}

export const TileFeedbackContext = createContext<TileFeedback | null>(null);

// Home tiles report errors to one list-scoped snackbar instead of resizing their own layout.
export const useTileFeedback = () => useContext(TileFeedbackContext);
