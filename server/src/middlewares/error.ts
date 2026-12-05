import type { ErrorRequestHandler, RequestHandler } from "express";

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Keep expected CORS policy denials and upload size limits out of the generic
  // 500 path, and never reflect request-origin or parser details to clients.
  if (error && typeof error === "object" && "code" in error && error.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({ message: "Uploaded file exceeds the 100 MiB limit" });
    return;
  }

  if (error?.name === "ZodError" || (error && typeof error === "object" && "issues" in error)) {
    res.status(422).json({
      message: "Validation failed",
      details: (error as any).issues || (error as any).errors
    });
    return;
  }

  const isApiError = error instanceof ApiError;
  const statusCode = isApiError ? error.statusCode : 500;
  const payload = {
    message: isApiError ? error.message : "Unexpected server error",
    details: isApiError ? error.details : undefined
  };

  res.status(statusCode).json(payload);
};

