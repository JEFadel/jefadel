import { AfterViewInit, Component, ElementRef, OnDestroy, computed, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import Swiper from 'swiper';
import { EffectCoverflow, Keyboard, Navigation } from 'swiper/modules';
import { HeaderComponent } from '../components/header.component';
import { MODES, PHASE_TYPES, avatarUrl } from '../data/story';
import { GameService } from '../services/game.service';

@Component({
  selector: 'app-map',
  imports: [HeaderComponent, LucideAngularModule],
  templateUrl: './map.component.html',
  styleUrl: './map.component.css',
})
export class MapComponent implements AfterViewInit, OnDestroy {
  protected readonly game = inject(GameService);
  private readonly router = inject(Router);
  protected readonly modes = MODES;
  protected readonly types = PHASE_TYPES;
  protected readonly avatarUrl = avatarUrl;

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('swiper');
  private readonly previous = viewChild.required<ElementRef<HTMLElement>>('previous');
  private readonly next = viewChild.required<ElementRef<HTMLElement>>('next');
  private swiper?: Swiper;

  protected readonly cards = computed(() =>
    this.game.path().map((phase) => ({
      phase,
      progress: this.game.progressOf(phase.id),
      done: this.game.isDone(phase),
      current: this.game.current() === phase,
      unlocked: this.game.isUnlocked(phase),
      choice: this.game.save()?.choices[phase.id],
      canChoose: this.game.canChoose(phase),
    })),
  );

  ngAfterViewInit(): void {
    const current = this.cards().findIndex((card) => card.current);
    this.swiper = new Swiper(this.container().nativeElement, {
      modules: [EffectCoverflow, Keyboard, Navigation],
      effect: 'coverflow',
      coverflowEffect: { rotate: 50, stretch: 0, depth: 100, modifier: 1, slideShadows: false },
      slidesPerView: 'auto',
      centeredSlides: true,
      spaceBetween: 64,
      grabCursor: true,
      keyboard: true,
      observer: true,
      initialSlide: current < 0 ? this.cards().length - 1 : current,
      navigation: { prevEl: this.previous().nativeElement, nextEl: this.next().nativeElement },
    });
  }

  ngOnDestroy(): void {
    this.swiper?.destroy();
  }

  protected play(phaseId: number): void {
    this.router.navigate(['/umland/fase', phaseId]);
  }

  protected choose(card: ReturnType<typeof this.cards>[number], to: number): void {
    this.game.choose(card.phase, to);
    const index = this.game.path().findIndex((phase) => phase.id === to);
    // Espera os novos cartões entrarem no DOM.
    setTimeout(() => {
      this.swiper?.update();
      this.swiper?.slideTo(index, 700);
    });
  }

  protected leave(): void {
    this.router.navigateByUrl('/umland');
  }
}
