/** Representação simples de um diagrama, independente do JointJS. */
export interface DiagramElement {
  id: string;
  type: string;
  name: string;
  stereotype?: string;
  /** Linhas no formato "- nome: tipo". */
  attributes?: string[];
  /** Linhas no formato "+ assinatura(): retorno". */
  operations?: string[];
}

export interface DiagramLink {
  type: string;
  source: string;
  target: string;
  sourceMultiplicity?: string;
  targetMultiplicity?: string;
}

export interface Diagram {
  elements: DiagramElement[];
  links: DiagramLink[];
}

export interface ParsedMember {
  visibility: string;
  name: string;
  type: string;
}

export const MULTIPLICITIES = ['1', '0..1', '0..*', '*', '1..*'];

/** "- nome: tipo" -> { visibility: '-', name: 'nome', type: 'tipo' } */
export function parseMember(line: string): ParsedMember {
  const text = line.trim();
  const visibility = /^[+#\-~]/.test(text) ? text[0] : '';
  const [name, ...type] = (visibility ? text.slice(1) : text).split(':');
  return { visibility, name: name.trim(), type: type.join(':').trim() };
}
