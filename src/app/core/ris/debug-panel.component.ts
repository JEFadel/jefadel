import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EventBusService, RISEvent } from './event-bus.service';

@Component({
  selector: 'app-debug-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="panel" *ngIf="enabled">
      <div class="header">
        <h3>RIS Debug Panel</h3>
        <button (click)="clearEvents()" class="clear-btn">Clear</button>
      </div>
      <div class="events-list">
        <div class="event-item" *ngFor="let e of events" [attr.data-type]="e.type">
          <div class="event-header">
            <strong class="event-type">{{e.type}}</strong>
            <span class="event-time">{{e.timestamp | number:'1.0-0'}}ms</span>
          </div>
          <pre class="event-data">{{e.data | json}}</pre>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .panel {
      position: fixed;
      right: 0;
      top: 0;
      width: 400px;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: #0b0b0b;
      color: #00ffcc;
      font-size: 11px;
      z-index: 9999;
      border-left: 2px solid #222;
      font-family: 'Monaco', 'Courier New', monospace;
    }

    .header {
      padding: 12px;
      border-bottom: 1px solid #222;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #050505;
    }

    .header h3 {
      margin: 0;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .clear-btn {
      padding: 4px 8px;
      background: #1a1a1a;
      border: 1px solid #333;
      color: #00ffcc;
      cursor: pointer;
      font-size: 10px;
      border-radius: 2px;
    }

    .clear-btn:hover {
      background: #222;
      border-color: #00ffcc;
    }

    .events-list {
      overflow-y: auto;
      flex: 1;
      padding: 8px;
    }

    .event-item {
      margin-bottom: 8px;
      padding: 8px;
      border-left: 3px solid #333;
      background: #111;
      border-radius: 2px;
    }

    .event-item[data-type="HTTP_REQUEST"] {
      border-left-color: #00bfff;
    }

    .event-item[data-type="HTTP_RESPONSE"] {
      border-left-color: #00ff00;
    }

    .event-item[data-type="ROUTE_CHANGE"] {
      border-left-color: #ffff00;
    }

    .event-item[data-type="ERROR"] {
      border-left-color: #ff0000;
    }

    .event-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }

    .event-type {
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .event-time {
      opacity: 0.7;
      font-size: 10px;
    }

    .event-data {
      margin: 4px 0 0 0;
      padding: 4px;
      background: #050505;
      border: 1px solid #222;
      border-radius: 2px;
      max-height: 100px;
      overflow: auto;
      line-height: 1.3;
    }
  `]
})
export class DebugPanelComponent {
  events: RISEvent[] = [];
  enabled: boolean;

  constructor(private bus: EventBusService) {
    // Check if running in browser and debug flag is set
    this.enabled = typeof window !== 'undefined' && 
                   typeof location !== 'undefined' && 
                   location.search.includes('debug=1');

    if (this.enabled) {
      this.bus.events$.subscribe(e => {
        this.events.unshift(e);
        // Keep bounded to prevent memory issues
        if (this.events.length > 200) this.events.pop();
      });
    }
  }

  clearEvents() {
    this.events = [];
  }
}

