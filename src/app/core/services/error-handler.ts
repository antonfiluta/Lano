import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import type { ApiError, ValidationDetails } from '@shared/types/api.types';

const SILENT_CODES = new Set(['INVALID_SESSION', 'UNAUTHORIZED']);

@Injectable({
  providedIn: 'root',
})
export class AppErrorHandler {
  private notify = inject(NotificationsService);

  public handle(error: unknown, context?: string): void {
    const apiError = this.getApiError(error);
    if (apiError && SILENT_CODES.has(apiError.code)) return;

    const detail = this.getFriendlyMessage(error);
    this.notify.error({ detail }, context);
  }

  public extractMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Unknown Error';
  }

  private getApiError(error: unknown): ApiError | null {
    if (!(error instanceof HttpErrorResponse)) return null;

    const body: unknown = error.error;
    if (
      typeof body === 'object' &&
      body !== null &&
      'code' in body &&
      'message' in body
    ) {
      return body as ApiError;
    }
    return null;
  }

  private getFriendlyMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Server is unavailable. Please try again later.';
      }
      if (error.status === 429) {
        return 'Too many requests. Please wait a minute.';
      }

      const apiError = this.getApiError(error);
      if (apiError?.code === 'VALIDATION_ERROR') {
        return this.getValidationMessage(apiError.details) ?? apiError.message;
      }
      if (apiError) return apiError.message;

      return `Request failed (${error.status}).`;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      return 'Network error. Please check your internet connection.';
    }

    if (error instanceof Error) {
      if (
        error.message.includes('timeout') ||
        error.message.includes('Timeout')
      ) {
        return 'Request timed out. Please try again.';
      }
      return error.message;
    }

    return 'An unknown error occurred.';
  }

  private getValidationMessage(details: unknown): string | null {
    const fieldErrors = (details as Partial<ValidationDetails> | undefined)
      ?.fieldErrors;
    if (!fieldErrors) return null;

    for (const [field, messages] of Object.entries(fieldErrors)) {
      const first = messages?.[0];
      if (first) return `${field}: ${first}`;
    }
    return null;
  }
}
