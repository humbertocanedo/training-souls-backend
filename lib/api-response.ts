import { NextResponse } from 'next/server';

export type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
  };
};

export function successResponse<T>(data: T, meta?: ApiResponse['meta']) {
  return NextResponse.json({
    success: true,
    data,
    ...(meta && { meta }),
  });
}

export function errorResponse(
  code: string,
  message: string,
  status: number = 400,
  details?: any
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details && { details }),
      },
    },
    { status }
  );
}

export function unauthorizedResponse(message: string = 'Unauthorized') {
  return errorResponse('UNAUTHORIZED', message, 401);
}

export function notFoundResponse(resource: string = 'Resource') {
  return errorResponse('NOT_FOUND', `${resource} not found`, 404);
}

export function validationErrorResponse(message: string, details?: any) {
  return errorResponse('VALIDATION_ERROR', message, 400, details);
}

export function serverErrorResponse(message: string = 'Internal server error') {
  return errorResponse('INTERNAL_ERROR', message, 500);
}
