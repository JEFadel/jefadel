import { Diagram, DiagramElement, DiagramLink, parseMember } from './diagram';

export interface Grade {
  /** 0 a 100. */
  accuracy: number;
  /** Nomes do gabarito mais próximo que não estão no diagrama. */
  missing: string[];
}

/**
 * Correção do diagrama, portada de `calculateGraphAccuracy` do umland-frontend.
 *
 * Diferenças em relação ao original:
 * - "standard.Link" e "custom.Association" são a mesma coisa. Os gabaritos usam o
 *   primeiro e o botão de associação cria o segundo, então a resposta certa era
 *   marcada como errada.
 * - cada ligação do jogador só pontua uma vez.
 * - devolve os elementos que faltaram. Alguns gabaritos pedem nomes que as falas não
 *   citam (ex.: "Emitir Nota" na lanchonete), e sem essa pista não dava para passar.
 */
export function gradeDiagram(user: Diagram, solutions: Diagram[]): Grade {
  return solutions
    .map((solution) => ({
      accuracy: gradeAgainst(user, solution),
      missing: missingElements(user, solution),
    }))
    .reduce((best, grade) => (grade.accuracy > best.accuracy ? grade : best));
}

function missingElements(user: Diagram, model: Diagram): string[] {
  const present = new Set(namesById(user.elements).values());
  const names = namesById(model.elements);
  return model.elements.filter((e) => !present.has(names.get(e.id)!)).map((e) => e.name);
}

function gradeAgainst(user: Diagram, model: Diagram): number {
  let total = 0;
  let correct = 0;
  let penalty = 1;

  for (const expected of model.elements) {
    total += 1 + (expected.attributes?.length ?? 0) + (expected.operations?.length ?? 0);
    const sameType = user.elements.filter((e) => e.type === expected.type);
    const match = sameType.find((e) => normalize(e.name) === normalize(expected.name));

    if (!match) {
      // Existe um elemento desse tipo, mas com outro nome: o original desconta 20% do total.
      if (sameType.length) penalty *= 0.8;
      continue;
    }

    correct += 1;
    if (expected.type === 'custom.Class') {
      correct += scoreMembers(expected.attributes, match.attributes);
      correct += scoreMembers(expected.operations, match.operations);
      const stereotype = normalize(expected.stereotype);
      if (stereotype && stereotype !== normalize(match.stereotype)) correct -= 0.2;
    }
  }

  const userNames = namesById(user.elements);
  const modelNames = namesById(model.elements);
  const available = [...user.links];
  total += model.links.length;
  for (const expected of model.links) {
    const index = available.findIndex((link) => linkMatches(link, userNames, expected, modelNames));
    if (index >= 0) {
      available.splice(index, 1);
      correct += 1;
    }
  }

  for (const [mine, theirs] of [
    [user.elements.length, model.elements.length],
    [user.links.length, model.links.length],
  ]) {
    total += Math.abs(mine - theirs);
    if (mine > theirs) correct -= mine - theirs;
  }

  return total ? Math.round((Math.max(0, correct) / total) * 100 * penalty) : 0;
}

function scoreMembers(expected: string[] = [], actual: string[] = []): number {
  const mine = actual.map(parseMember);
  let score = 0;
  for (const member of expected.map(parseMember)) {
    const found = mine.find((m) => m.name.toLowerCase() === member.name.toLowerCase());
    if (!found) continue;
    score += 1;
    if (member.visibility && found.visibility && member.visibility !== found.visibility) score -= 0.1;
    if (member.type && member.type.toLowerCase() !== found.type.toLowerCase()) score -= 0.25;
  }
  return score;
}

function linkMatches(
  link: DiagramLink,
  names: Map<string, string>,
  expected: DiagramLink,
  expectedNames: Map<string, string>,
): boolean {
  if (linkType(link.type) !== linkType(expected.type)) return false;

  const fits = (source: string, target: string, sourceMult?: string, targetMult?: string) =>
    names.get(source) === expectedNames.get(expected.source) &&
    names.get(target) === expectedNames.get(expected.target) &&
    multiplicityFits(sourceMult, expected.sourceMultiplicity) &&
    multiplicityFits(targetMult, expected.targetMultiplicity);

  if (fits(link.source, link.target, link.sourceMultiplicity, link.targetMultiplicity)) return true;
  // Associação não tem direção.
  return (
    linkType(link.type) === 'custom.Association' &&
    fits(link.target, link.source, link.targetMultiplicity, link.sourceMultiplicity)
  );
}

function multiplicityFits(actual = '', expected = ''): boolean {
  const canonical = (value: string) => (value === '0..*' ? '*' : value);
  return !expected || canonical(actual) === canonical(expected);
}

function linkType(type: string): string {
  return type === 'standard.Link' ? 'custom.Association' : type;
}

function namesById(elements: DiagramElement[]): Map<string, string> {
  return new Map(elements.map((e) => [e.id, `${e.type}|${normalize(e.name)}`]));
}

/** Ignora acentos, caixa, espaços repetidos e pontuação nas pontas. */
function normalize(value = ''): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
    .toLowerCase();
}
