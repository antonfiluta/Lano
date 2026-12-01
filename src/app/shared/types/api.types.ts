export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

export interface ValidationDetails {
  formErrors: string[];
  fieldErrors: Record<string, string[] | undefined>;
}
