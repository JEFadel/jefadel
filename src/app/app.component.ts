import { Component } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { EventBusService } from './core/ris/event-bus.service';
import { DebugPanelComponent } from './core/ris/debug-panel.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, DebugPanelComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  constructor(private router: Router, private bus: EventBusService) {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        this.bus.emit({
          type: 'ROUTE_CHANGE',
          data: {
            url: e.urlAfterRedirects
          }
        });
      });
  }
}
