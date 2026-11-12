import type { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Array<{ field?: string; message: string }>;
  meta?: PaginationMeta;
}

/**
 * Send a successful JSON response.
 */
export function success<T>(
  res: Response,
  data: T,
  message?: string,
  status = 200,
): Response {
  const body: ApiResponse<T> = { success: true, data };
  if (message) body.message = message;
  return res.status(status).json(body);
}

/**
 * Send an error JSON response.
 */
export function error(
  res: Response,
  message: string,
  status = 400,
  errors?: Array<{ field?: string; message: string }>,
): Response {
  const body: ApiResponse = { success: false, message };
  if (errors?.length) body.errors = errors;
  return res.status(status).json(body);
}

/**
 * Send a paginated JSON response.
 */
export function paginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  message?: string,
): Response {
  const body: ApiResponse<T[]> = { success: true, data, meta };
  if (message) body.message = message;
  return res.status(200).json(body);
}

/**
 * Send a 201 Created response.
 */
export function created<T>(res: Response, data: T, message?: string): Response {
  return success(res, data, message, 201);
}

/**
 * Send a 204 No Content response.
 */
export function noContent(res: Response): Response {
  return res.status(204).send();
}
