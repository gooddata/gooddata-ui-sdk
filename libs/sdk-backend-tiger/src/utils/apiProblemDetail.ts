// (C) 2026 GoodData Corporation

type ProblemError = { response?: { data?: Record<string, unknown> }; cause?: unknown };

// The authenticated call converts the AxiosError to a backend error and keeps the original as its cause.
const getApiProblemProperty = (error: unknown, name: string): string | undefined => {
    const problemError = error as ProblemError | undefined;
    const value =
        problemError?.response?.data?.[name] ?? (problemError?.cause as ProblemError)?.response?.data?.[name];
    return typeof value === "string" && value.trim() !== "" ? value : undefined;
};

// An API rejection carries the actionable reason in the problem `detail` field, while the
// surrounding AxiosError message only names the status code.
export const getApiProblemDetail = (error: unknown): string | undefined =>
    getApiProblemProperty(error, "detail");

export const getApiProblemErrorCode = (error: unknown): string | undefined =>
    getApiProblemProperty(error, "errorCode");

export const getDataSourceErrorMessage = (error: unknown): string => {
    const detail = getApiProblemDetail(error);
    if (detail !== undefined) {
        return detail;
    }
    if (error instanceof Error) {
        return error.message;
    }
    return String(error);
};
