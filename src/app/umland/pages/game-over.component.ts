import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameService } from '../services/game.service';

@Component({
  selector: 'app-game-over',
  template: `
    <main>
      <p class="face" aria-hidden="true">=(</p>
      <h1>Fim de jogo</h1>
      <p>Sua reputação ficou negativa.</p>
      <button class="btn" type="button" (click)="retry()">Tentar novamente</button>
    </main>
  `,
  styles: `
    main { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; min-height: 100%; background: var(--black); color: var(--white); }
    .face { font-size: 120px; font-weight: 800; }
  `,
})
export class GameOverComponent {
  private readonly game = inject(GameService);
  private readonly router = inject(Router);

  protected retry(): void {
    this.game.restart();
    this.router.navigateByUrl('/umland/mapa');
  }
}
