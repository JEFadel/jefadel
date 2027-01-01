import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AVATARS, avatarUrl } from '../data/story';
import { GameService } from '../services/game.service';

/** Substitui login e cadastro: nome, avatar e jogar. */
@Component({
  selector: 'app-start',
  imports: [FormsModule, RouterLink],
  template: `
    <main>
      <section class="intro">
        <img class="logo" src="assets/umland/logo.svg" alt="UMLand" />
        <p>Um jogo para praticar UML. Monte diagramas, ganhe reputação e escolha os rumos da sua carreira.</p>
      </section>

      <section class="panel">
        @if (game.save(); as save) {
          <div class="saved">
            <img [src]="avatarUrl(save.avatar)" alt="" />
            <h1>Que bom te ver, {{ save.name }}!</h1>
            <a class="btn" routerLink="/umland/mapa">Continuar</a>
            <button class="btn plain" type="button" (click)="game.clear()">Começar com outro personagem</button>
          </div>
        } @else {
          <form (ngSubmit)="play()">
            <h1>Crie seu personagem</h1>
            <div class="avatars" role="radiogroup" aria-label="Personagem">
              @for (option of avatars; track option; let i = $index) {
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="avatar() === option"
                  [attr.aria-label]="'Personagem ' + (i + 1)"
                  [class.selected]="avatar() === option"
                  (click)="avatar.set(option)"
                >
                  <img [src]="avatarUrl(option)" alt="" />
                </button>
              }
            </div>
            <label for="player-name">Nome do personagem</label>
            <input id="player-name" name="name" maxlength="20" autocomplete="off" required [(ngModel)]="name" />
            <button class="btn" type="submit" [disabled]="!name().trim()">Jogar</button>
          </form>
        }
        <p class="note">O progresso fica salvo neste navegador. No computador é mais confortável de jogar.</p>
        <nav>
          <a class="back" routerLink="/umland/creditos">Créditos</a>
          <a class="back" routerLink="/">Voltar para jefadel.com</a>
        </nav>
      </section>
    </main>
  `,
  styleUrl: './start.component.css',
})
export class StartComponent {
  protected readonly game = inject(GameService);
  private readonly router = inject(Router);
  protected readonly avatars = AVATARS;
  protected readonly avatarUrl = avatarUrl;
  protected readonly name = signal('');
  protected readonly avatar = signal(AVATARS[0]);

  protected play(): void {
    const name = this.name().trim();
    if (!name) return;
    this.game.start(name, this.avatar());
    this.router.navigateByUrl('/umland/mapa');
  }
}
