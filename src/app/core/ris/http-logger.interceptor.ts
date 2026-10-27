import { Injectable, inject } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpResponse
} from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { EventBusService } from './event-bus.service';

@Injectable()
export class HttpLoggerInterceptor implements HttpInterceptor {

  constructor(private bus: EventBusService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const start = performance.now();

    this.bus.emit({
      type: 'HTTP_REQUEST',
      data: {
        url: req.url,
        method: req.method,
        body: req.body
      }
    });

    return next.handle(req).pipe(
      tap(event => {
        if (event instanceof HttpResponse) {
          this.bus.emit({
            type: 'HTTP_RESPONSE',
            data: {
              url: req.url,
              status: event.status,
              body: event.body,
              duration: performance.now() - start
            }
          });
        }
      })
    );
  }
}

// Functional interceptor for Angular 17+
export function httpLoggerInterceptor(req: any, next: any) {
  const bus = inject(EventBusService);
  const start = performance.now();

  bus.emit({
    type: 'HTTP_REQUEST',
    data: {
      url: req.url,
      method: req.method,
      body: req.body
    }
  });

  return next(req).pipe(
    tap((event: any) => {
      if (event instanceof HttpResponse) {
        bus.emit({
          type: 'HTTP_RESPONSE',
          data: {
            url: req.url,
            status: event.status,
            body: event.body,
            duration: performance.now() - start
          }
        });
      }
    })
  );
}
