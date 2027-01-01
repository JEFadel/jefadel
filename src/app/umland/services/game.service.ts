import { Injectable, computed, signal } from '@angular/core';
import { FIRST_PHASE, ItemKey, PHASES, Phase } from '../data/story';

export const PASS_ACCURACY = 40;
const STORAGE_KEY = 'umland';

interface PhaseProgress {
  /** Melhor resultado; null enquanto a fase não foi entregue. */
  accuracy: number | null;
  reputation: number;
  /** Diagrama em andamento, no formato do JointJS. */
  diagram: object | null;
}

export interface Save {
  name: string;
  avatar: string;
  coins: number;
  reputation: number;
  inventory: Partial<Record<ItemKey, number>>;
  phases: Record<number, PhaseProgress>;
  /** Decisão -> fase escolhida. */
  choices: Record<number, number>;
}

export interface PhaseResult {
  accuracy: number;
  reputation: number;
  coins: number;
  passed: boolean;
  isFinal: boolean;
}

/** Faz o papel do backend do TCC: guarda jogador e progresso no localStorage. */
@Injectable({ providedIn: 'root' })
export class GameService {
  private readonly state = signal<Save | null>(this.load());
  readonly save = this.state.asReadonly();

  /** Fases do caminho do jogador, até a próxima decisão ainda não tomada. */
  readonly path = computed<Phase[]>(() => {
    const choices = this.state()?.choices ?? {};
    const path: Phase[] = [];
    let phase = PHASES.get(FIRST_PHASE);
    while (phase) {
      path.push(phase);
      const next: number | undefined = phase.nodeType === 'DECISION' ? choices[phase.id] : phase.next[0]?.to;
      phase = next === undefined ? undefined : PHASES.get(next);
    }
    return path;
  });

  /** Primeira fase pendente do caminho; undefined quando o jogo acabou. */
  readonly current = computed(() => this.path().find((phase) => !this.isDone(phase)));

  /** Todo caminho completo tem 8 atividades. */
  readonly progress = computed(() => {
    const done = this.path().filter((p) => p.nodeType === 'ACTIVITY' && this.isDone(p)).length;
    return Math.round((done / 8) * 100);
  });

  start(name: string, avatar: string): void {
    this.commit({ name, avatar, coins: 100, reputation: 100, inventory: {}, phases: {}, choices: {} });
  }

  /** Recomeça a história com o mesmo personagem. */
  restart(): void {
    const save = this.state();
    if (save) this.start(save.name, save.avatar);
  }

  clear(): void {
    this.commit(null);
  }

  progressOf(phaseId: number): PhaseProgress {
    return this.state()?.phases[phaseId] ?? { accuracy: null, reputation: 0, diagram: null };
  }

  isDone(phase: Phase): boolean {
    if (phase.nodeType === 'DECISION') return this.state()?.choices[phase.id] !== undefined;
    return (this.progressOf(phase.id).accuracy ?? 0) >= PASS_ACCURACY;
  }

  isUnlocked(phase: Phase): boolean {
    const path = this.path();
    const index = path.indexOf(phase);
    return index >= 0 && path.slice(0, index).every((previous) => this.isDone(previous));
  }

  /** Uma decisão só pode ser refeita depois do fim do jogo. */
  canChoose(decision: Phase): boolean {
    return this.isUnlocked(decision) && (!this.isDone(decision) || !this.current());
  }

  choose(decision: Phase, to: number): void {
    if (this.canChoose(decision)) {
      this.update((save) => ({ choices: { ...save.choices, [decision.id]: to } }));
    }
  }

  saveDiagram(phaseId: number, diagram: object | null): void {
    this.updatePhase(phaseId, { diagram });
  }

  finish(phase: Phase, accuracy: number, doubleReputation: boolean): PhaseResult {
    const factor = doubleReputation ? 2 : 1;
    const base = reputationFor(accuracy);
    const reputation = base > 0 ? base * factor : base;
    const coins = accuracy * factor;
    const previous = this.progressOf(phase.id);
    if (previous.accuracy === null || accuracy > previous.accuracy) {
      this.updatePhase(phase.id, { accuracy, reputation });
    }
    this.update((save) => ({ coins: save.coins + coins, reputation: save.reputation + reputation }));
    const passed = accuracy >= PASS_ACCURACY;
    return { accuracy, reputation, coins, passed, isFinal: passed && phase.next.length === 0 };
  }

  buy(item: ItemKey, price: number): boolean {
    const save = this.state();
    if (!save || save.coins < price) return false;
    const inventory = { ...save.inventory, [item]: (save.inventory[item] ?? 0) + 1 };
    this.update(() => ({ coins: save.coins - price, inventory }));
    return true;
  }

  useItem(item: ItemKey): boolean {
    const quantity = this.state()?.inventory[item] ?? 0;
    if (!quantity) return false;
    this.update((save) => ({ inventory: { ...save.inventory, [item]: quantity - 1 } }));
    return true;
  }

  private updatePhase(phaseId: number, changes: Partial<PhaseProgress>): void {
    const phase = { ...this.progressOf(phaseId), ...changes };
    this.update((save) => ({ phases: { ...save.phases, [phaseId]: phase } }));
  }

  private update(change: (save: Save) => Partial<Save>): void {
    const save = this.state();
    if (save) this.commit({ ...save, ...change(save) });
  }

  private commit(save: Save | null): void {
    this.state.set(save);
    try {
      if (save) localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Sem localStorage (ex.: modo privado) o jogo continua, só não guarda o progresso.
    }
  }

  private load(): Save | null {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}

/** Mesma tabela do TCC: de -25 (0%) a +50 (100%). */
export function reputationFor(accuracy: number): number {
  if (accuracy >= 80) return Math.floor(40 + (accuracy - 80) * 0.5);
  if (accuracy >= 60) return Math.floor(10 + (accuracy - 60) * 1.45);
  if (accuracy >= 40) return Math.floor(-10 + (accuracy - 40) * 0.95);
  return Math.floor(-25 + accuracy * 0.35);
}
