import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface RISEvent {
  type: string;
  timestamp: number;
  data: any;
}

@Injectable({ providedIn: 'root' })
export class EventBusService {
  private eventSubject = new Subject<RISEvent>();
  events$ = this.eventSubject.asObservable();

  emit(event: Omit<RISEvent, 'timestamp'>) {
    // Get timestamp safely for both browser and server
    const timestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
    
    this.eventSubject.next({
      ...event,
      timestamp
    });
  }
}
