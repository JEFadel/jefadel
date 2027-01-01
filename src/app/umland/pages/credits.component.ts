import { Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameService } from '../services/game.service';

/** Créditos originais do TCC: frase, logo sumindo no espaço e texto subindo inclinado. */
@Component({
  selector: 'app-credits',
  imports: [RouterLink],
  templateUrl: './credits.component.html',
  styleUrl: './credits.component.css',
})
export class CreditsComponent implements OnInit, OnDestroy {
  protected readonly game = inject(GameService);
  private readonly crawl = viewChild<ElementRef<HTMLElement>>('crawl');
  /** Quem pede menos movimento recebe o texto parado. */
  protected readonly reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  protected readonly stage = signal<'quote' | 'logo' | 'crawl' | 'end'>(this.reduced ? 'crawl' : 'quote');
  private timer?: ReturnType<typeof setTimeout>;
  private frame = 0;

  ngOnInit(): void {
    if (this.reduced) return;
    this.timer = setTimeout(() => {
      this.stage.set('logo');
      this.timer = setTimeout(() => {
        this.stage.set('crawl');
        this.frame = requestAnimationFrame((now) => this.roll(now));
      }, 6000);
    }, 6000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
  }

  /** Sobe a 45 px/s e ganha 8 px/s a cada 5 segundos, como no original. */
  private roll(start: number): void {
    const element = this.crawl()!.nativeElement;
    const view = window.innerHeight;
    const fadeStart = -(element.scrollHeight - view * 0.3);
    const end = -(element.scrollHeight + view * 0.5);
    let position = view * 0.8;
    let last = start;
    const step = (now: number) => {
      // Com a aba em segundo plano não há quadros; o limite evita um salto na volta.
      const elapsed = Math.min(now - last, 100) / 1000;
      last = now;
      position -= (45 + 8 * Math.floor((now - start) / 5000)) * elapsed;
      if (position <= end) {
        this.stage.set('end');
        return;
      }
      element.style.transform = `translate3d(0, ${position}px, 0)`;
      element.style.opacity = String(Math.min(1, (position - end) / (fadeStart - end)));
      this.frame = requestAnimationFrame(step);
    };
    step(start);
  }
}
