import { ErrorHandler, Injectable } from '@angular/core';
import { EventBusService } from './event-bus.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {

  constructor(private bus: EventBusService) {}

  handleError(error: any): void {
    this.bus.emit({
      type: 'ERROR',
      data: error?.message || error
    });

    console.error(error);
  }
}
