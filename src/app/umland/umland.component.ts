import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, ViewEncapsulation, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './services/toast.service';

/** Casca do jogo: estilos comuns, avisos e as telas (só no navegador). */
@Component({
  selector: 'app-umland',
  imports: [RouterOutlet],
  template: `
    @if (isBrowser) {
      <router-outlet />
      @if (toasts.toast(); as toast) {
        <div class="toast" [class.error]="toast.type === 'error'" role="status">{{ toast.message }}</div>
      }
    } @else {
      <p class="loading">Carregando UMLand...</p>
    }
  `,
  styleUrl: './umland.component.css',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'umland', ngSkipHydration: 'true' },
})
export class UmlandComponent {
  protected readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly toasts = inject(ToastService);
}
