import { Component, OnDestroy, computed, input, linkedSignal, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Falas do personagem e dicas, uma por vez. */
@Component({
  selector: 'app-carousel',
  imports: [LucideAngularModule],
  template: `
    <p aria-live="polite">{{ text() }}</p>
    <div class="controls">
      <button type="button" aria-label="Anterior" [disabled]="index() === 0" (click)="move(-1)">
        <lucide-icon name="chevron-left" />
      </button>
      <span>{{ index() + 1 }} de {{ items().length }}</span>
      @if (canSpeak) {
        <button type="button" [class.on]="speaking()" aria-label="Ouvir" title="Ouvir" (click)="speak()">
          <lucide-icon name="volume-2" />
        </button>
      }
      <button type="button" aria-label="Próxima" [disabled]="index() === items().length - 1" (click)="move(1)">
        <lucide-icon name="chevron-right" />
      </button>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 12px; }
    p { min-height: 96px; line-height: 1.5; font-weight: 500; }
    .controls { display: flex; align-items: center; justify-content: space-between; font-size: 14px; }
    button { display: flex; padding: 6px; border: 0; border-radius: 50%; background: transparent; }
    button:hover:not(:disabled), button.on { background: rgba(128, 128, 128, 0.3); }
    button:disabled { opacity: 0.3; }
  `,
})
export class CarouselComponent implements OnDestroy {
  readonly items = input.required<string[]>();
  protected readonly index = linkedSignal({ source: this.items, computation: () => 0 });
  protected readonly text = computed(() => this.items()[this.index()] ?? '');
  protected readonly canSpeak = 'speechSynthesis' in globalThis;
  protected readonly speaking = signal(false);

  protected move(step: number): void {
    this.stop();
    this.index.update((index) => index + step);
  }

  protected speak(): void {
    if (this.speaking()) return this.stop();
    const utterance = new SpeechSynthesisUtterance(this.text());
    utterance.lang = 'pt-BR';
    utterance.voice = speechSynthesis.getVoices().find((voice) => voice.lang.startsWith('pt')) ?? null;
    utterance.onend = utterance.onerror = () => this.speaking.set(false);
    this.speaking.set(true);
    speechSynthesis.speak(utterance);
  }

  private stop(): void {
    if (this.speaking()) speechSynthesis.cancel();
    this.speaking.set(false);
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
