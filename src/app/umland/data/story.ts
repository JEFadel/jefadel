import { Diagram } from '../uml/diagram';
import story from './story.json';

/** História principal do UMLand, exportada do banco do TCC (umland-backend). */
export interface Phase {
  id: number;
  title: string;
  description: string;
  type: 'BUILD' | 'FIX' | 'COMPLETE';
  mode: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  /** Tempo da fase, em segundos. */
  maxTime: number;
  nodeType: 'ACTIVITY' | 'DECISION';
  diagramType: 'USE_CASE' | 'CLASS' | null;
  character: { name: string; image: string };
  dialogues: string[];
  next: { to: number; text: string | null }[];
  /** Diagrama inicial no formato do JointJS. */
  initial: object | null;
  solutions: Diagram[];
}

export const PHASES = new Map((story.phases as Phase[]).map((phase) => [phase.id, phase]));
export const FIRST_PHASE = 2;
export const TIPS: string[] = story.tips;

export const PHASE_TYPES = {
  BUILD: {
    title: 'Construa do zero',
    description:
      'Você começa com um espaço em branco. Leia as falas do personagem e monte o diagrama completo, com todos os elementos e relações.',
  },
  FIX: {
    title: 'Corrija o diagrama',
    description:
      'Este diagrama está parcialmente construído e tem erros. Encontre e corrija elementos e relações, seguindo as falas do personagem.',
  },
  COMPLETE: {
    title: 'Complete o diagrama',
    description:
      'O diagrama já tem uma base. Adicione os elementos e as relações que estão faltando, seguindo as falas do personagem.',
  },
};

export const MODES = { BASIC: 'Fácil', INTERMEDIATE: 'Intermediário', ADVANCED: 'Avançado' };

export const AVATARS = ['homem1', 'mulher1', 'homem2', 'mulher2', 'homem3', 'robo1'];
export const avatarUrl = (avatar: string) => `assets/umland/avatares/${avatar}.webp`;

export type ItemKey = 'watch' | 'ice' | '2xtime' | '2xrepu';
export interface Item {
  key: ItemKey;
  title: string;
  description: string;
  price: number;
  image: string;
}
export const ITEMS: Item[] = [
  { key: 'watch', title: 'Tempo extra', description: 'Adiciona 60 segundos à fase atual.', price: 21, image: 'assets/umland/loja/watch.webp' },
  { key: 'ice', title: 'Congelamento', description: 'Congela o tempo até o fim da fase atual.', price: 200, image: 'assets/umland/loja/ice.webp' },
  { key: '2xtime', title: 'Tempo duplicado', description: 'Duplica o tempo que resta na fase atual.', price: 100, image: 'assets/umland/loja/2xtime.webp' },
  { key: '2xrepu', title: 'Reputação em dobro', description: 'Dobra a reputação ganha ao concluir a fase.', price: 300, image: 'assets/umland/loja/2xrepu.webp' },
];
