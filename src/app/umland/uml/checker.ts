import { Diagram, parseMember } from './diagram';

export interface Inconsistency {
  elementId: string;
  message: string;
}

const TYPE_NAMES: Record<string, string> = {
  'custom.Actor': 'ator',
  'custom.UseCase': 'caso de uso',
  'custom.Class': 'classe',
};

/** Aponta erros de sintaxe do diagrama, sem revelar o gabarito. */
export function findInconsistencies(diagram: Diagram): Inconsistency[] {
  const found: Inconsistency[] = [];
  const classNames = new Set<string>();

  for (const element of diagram.elements) {
    const add = (message: string) => found.push({ elementId: element.id, message });
    const name = element.name.trim();
    const label = name || 'sem nome';

    if (!name) add(`Há um elemento do tipo ${TYPE_NAMES[element.type] ?? 'desconhecido'} sem nome.`);
    if (!diagram.links.some((l) => l.source === element.id || l.target === element.id)) {
      add(`"${label}" não está conectado a nenhum outro elemento.`);
    }
    if (element.type !== 'custom.Class') continue;

    if (name && classNames.has(name)) add(`A classe "${name}" aparece mais de uma vez.`);
    classNames.add(name);

    for (const [kind, noType, lines] of [
      ['Atributo', 'sem tipo', element.attributes ?? []],
      ['Operação', 'sem tipo de retorno', element.operations ?? []],
    ] as const) {
      const seen = new Set<string>();
      for (const member of lines.map(parseMember)) {
        if (!member.name) add(`${kind} sem nome na classe "${label}".`);
        else if (!member.type) add(`${kind} "${member.name}" ${noType} na classe "${label}".`);
        if (member.name && seen.has(member.name)) add(`${kind} "${member.name}" repetido na classe "${label}".`);
        seen.add(member.name);
      }
    }
  }
  return found;
}
