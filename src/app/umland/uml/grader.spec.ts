import { PHASES } from '../data/story';
import { Diagram } from './diagram';
import { gradeDiagram } from './grader';

describe('gradeDiagram', () => {
  const solution: Diagram = {
    elements: [
      { id: 'a', type: 'custom.Actor', name: 'Usuário' },
      { id: 'b', type: 'custom.UseCase', name: 'Emprestar Livro' },
    ],
    links: [{ type: 'standard.Link', source: 'a', target: 'b' }],
  };

  it('dá 100% para cada gabarito da história', () => {
    for (const phase of PHASES.values()) {
      for (const answer of phase.solutions) {
        expect(gradeDiagram(answer, phase.solutions)).withContext(phase.title).toEqual({ accuracy: 100, missing: [] });
      }
    }
  });

  it('aceita a associação da barra, em qualquer direção e sem acentos', () => {
    const user: Diagram = {
      elements: [
        { id: '1', type: 'custom.Actor', name: 'usuario' },
        { id: '2', type: 'custom.UseCase', name: 'emprestar livro' },
      ],
      links: [{ type: 'custom.Association', source: '2', target: '1' }],
    };
    expect(gradeDiagram(user, [solution]).accuracy).toBe(100);
  });

  it('lista os elementos que faltaram', () => {
    const user: Diagram = { elements: [solution.elements[0]], links: [] };
    const grade = gradeDiagram(user, [solution]);
    expect(grade.missing).toEqual(['Emprestar Livro']);
    expect(grade.accuracy).toBeLessThan(40);
  });
});
