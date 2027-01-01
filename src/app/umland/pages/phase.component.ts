import { Component, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CarouselComponent } from '../components/carousel.component';
import { DiagramEditorComponent } from '../components/diagram-editor.component';
import { HeaderComponent } from '../components/header.component';
import { ItemKey, MODES, PHASES, PHASE_TYPES, Phase, TIPS } from '../data/story';
import { GameService, PhaseResult } from '../services/game.service';
import { ToastService } from '../services/toast.service';
import { findInconsistencies } from '../uml/checker';
import { gradeDiagram } from '../uml/grader';

/** Verificações de inconsistência por dificuldade, como no TCC. */
const CHECKS = { BASIC: Infinity, INTERMEDIATE: 3, ADVANCED: 0 };

@Component({
  selector: 'app-phase',
  imports: [CarouselComponent, DiagramEditorComponent, HeaderComponent, LucideAngularModule],
  templateUrl: './phase.component.html',
  styleUrl: './phase.component.css',
})
export class PhaseComponent implements OnInit, OnDestroy {
  protected readonly game = inject(GameService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);
  protected readonly editor = viewChild(DiagramEditorComponent);
  private readonly header = viewChild(HeaderComponent);

  protected readonly phase = signal<Phase | null>(null);
  protected readonly diagram = signal<object | null>(null);
  /** Muda para recriar o editor ao jogar de novo. */
  protected readonly attempt = signal(1);
  protected readonly dialog = signal<'intro' | 'confirm' | 'exit' | 'result' | null>('intro');
  protected readonly bubble = signal<'speech' | 'tips' | null>(null);
  protected readonly inconsistencies = signal<string[]>([]);
  protected readonly checksLeft = signal(0);
  protected readonly result = signal<PhaseResult | null>(null);
  protected readonly missing = signal<string[]>([]);
  protected readonly types = PHASE_TYPES;
  protected readonly modes = MODES;
  protected readonly tips = [...TIPS].sort(() => Math.random() - 0.5).slice(0, 10);

  protected readonly secondsLeft = signal(0);
  protected readonly frozen = signal(false);
  protected readonly doubleReputation = signal(false);
  protected readonly clock = computed(() => {
    const seconds = this.secondsLeft();
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  });
  private timer?: ReturnType<typeof setInterval>;
  private saveTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    const phase = PHASES.get(Number(this.route.snapshot.paramMap.get('id')));
    if (!phase || phase.nodeType !== 'ACTIVITY' || !this.game.isUnlocked(phase)) {
      this.router.navigateByUrl('/umland/mapa');
      return;
    }
    this.phase.set(phase);
    this.diagram.set(this.game.progressOf(phase.id).diagram ?? phase.initial);
    this.reset(phase);
    this.timer = setInterval(() => this.tick(), 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    clearTimeout(this.saveTimer);
  }

  private reset(phase: Phase): void {
    this.secondsLeft.set(phase.maxTime);
    this.checksLeft.set(CHECKS[phase.mode]);
    this.frozen.set(false);
    this.doubleReputation.set(false);
    this.inconsistencies.set([]);
  }

  private tick(): void {
    // O tempo não corre com o jogo pausado ou com uma janela da fase aberta.
    if (this.header()?.open() === 'pause' || this.frozen() || this.dialog() || !this.secondsLeft()) return;
    this.secondsLeft.update((seconds) => seconds - 1);
    if (!this.secondsLeft()) {
      this.toasts.show('error', 'O tempo acabou! O diagrama foi entregue como estava.');
      this.submit();
    }
  }

  protected begin(): void {
    this.dialog.set(null);
    this.bubble.set('speech');
  }

  protected toggle(bubble: 'speech' | 'tips'): void {
    this.bubble.update((open) => (open === bubble ? null : bubble));
  }

  protected onChange(diagram: object): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.game.saveDiagram(this.phase()!.id, diagram), 400);
  }

  protected check(): void {
    if (!this.checksLeft()) {
      this.toasts.show('error', 'Você não tem mais verificações nesta fase.');
      return;
    }
    const editor = this.editor()!;
    const found = findInconsistencies(editor.diagram());
    editor.mark(found);
    this.checksLeft.update((left) => left - 1);
    this.inconsistencies.set(found.map((i) => i.message));
    if (!found.length) this.toasts.show('success', 'Nenhuma inconsistência encontrada no diagrama.');
  }

  protected clearProblems(): void {
    this.inconsistencies.set([]);
    this.editor()!.mark([]);
  }

  protected submit(): void {
    const phase = this.phase()!;
    const { accuracy, missing } = gradeDiagram(this.editor()!.diagram(), phase.solutions);
    this.clearProblems();
    this.missing.set(missing);
    this.result.set(this.game.finish(phase, accuracy, this.doubleReputation()));
    this.bubble.set(null);
    this.dialog.set('result');
  }

  /** Continua do diagrama atual ou recomeça do inicial. */
  protected retry(fromScratch: boolean): void {
    if (this.leaveIfOver()) return;
    const phase = this.phase()!;
    this.reset(phase);
    if (fromScratch) {
      clearTimeout(this.saveTimer);
      this.game.saveDiagram(phase.id, null);
      this.diagram.set(phase.initial);
      this.attempt.update((attempt) => attempt + 1);
    }
    this.begin();
  }

  protected leave(): void {
    if (this.leaveIfOver()) return;
    this.router.navigateByUrl(this.result()?.isFinal ? '/umland/creditos' : '/umland/mapa');
  }

  private leaveIfOver(): boolean {
    const over = this.game.save()!.reputation < 0;
    if (over) this.router.navigateByUrl('/umland/fim-de-jogo');
    return over;
  }

  protected useItem(item: ItemKey): void {
    if (item === 'watch') this.secondsLeft.update((seconds) => seconds + 60);
    if (item === '2xtime') this.secondsLeft.update((seconds) => seconds * 2);
    if (item === 'ice') this.frozen.set(true);
    if (item === '2xrepu') this.doubleReputation.set(true);
    this.toasts.show('success', 'Item ativado nesta fase.');
  }
}
