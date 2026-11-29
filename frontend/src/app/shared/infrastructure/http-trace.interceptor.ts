import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { HttpTraceStore } from '../application/http-trace.store';

export const httpTraceInterceptor: HttpInterceptorFn = (req, next) => {
  const traceStore = inject(HttpTraceStore);
  const startedAt = performance.now();

  return next(req).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          traceStore.record({
            method: req.method,
            url: req.urlWithParams,
            status: event.status,
            ok: event.status >= 200 && event.status < 300,
            durationMs: Math.round(performance.now() - startedAt),
            requestBody: req.body ?? null,
            responseBody: event.body ?? null,
          });
        }
      },
      error: (err: unknown) => {
        const httpErr = err instanceof HttpErrorResponse ? err : null;
        traceStore.record({
          method: req.method,
          url: req.urlWithParams,
          status: httpErr?.status ?? 0,
          ok: false,
          durationMs: Math.round(performance.now() - startedAt),
          requestBody: req.body ?? null,
          responseBody: httpErr?.error ?? { message: String(err) },
        });
      },
    }),
  );
};
