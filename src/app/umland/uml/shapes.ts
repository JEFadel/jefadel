import { dia, shapes } from '@joint/core';
import { Diagram } from './diagram';

const ASSETS = '/assets/umland/uml';

export class Actor extends shapes.standard.Rectangle {
  override markup = [
    { tagName: 'rect', selector: 'body' },
    { tagName: 'image', selector: 'actor' },
    { tagName: 'text', selector: 'label' },
  ];

  override defaults() {
    return {
      ...super.defaults,
      type: 'custom.Actor',
      size: { width: 48, height: 86 },
      attrs: {
        body: { width: 'calc(w)', height: 'calc(h)', fill: 'transparent', stroke: 'none' },
        actor: { 'xlink:href': `${ASSETS}/actor.svg`, width: 48, height: 86, x: 0, y: 0 },
        label: {
          text: 'Ator',
          fontSize: 16,
          fill: '#000',
          x: 'calc(0.5*w)',
          y: 'calc(h)',
          textAnchor: 'middle',
          textVerticalAnchor: 'top',
        },
      },
    };
  }
}

export class UseCase extends shapes.standard.Ellipse {}

export class ClassBox extends shapes.standard.Rectangle {
  override markup = [
    { tagName: 'rect', selector: 'body' },
    { tagName: 'rect', selector: 'header' },
    { tagName: 'rect', selector: 'attrsArea' },
    { tagName: 'rect', selector: 'opsArea' },
    { tagName: 'text', selector: 'stereotype' },
    { tagName: 'text', selector: 'title' },
    { tagName: 'text', selector: 'attrsText' },
    { tagName: 'text', selector: 'opsText' },
  ];

  override defaults() {
    const line = { refWidth: '100%', stroke: '#000', strokeWidth: 2 };
    const text = { text: '', refX: 8, refY: 6, textAnchor: 'start', textVerticalAnchor: 'top', fontSize: 12, fill: '#111' };
    return {
      ...super.defaults,
      type: 'custom.Class',
      size: { width: 220, height: 104 },
      attrs: {
        body: { refWidth: '100%', refHeight: '100%', stroke: '#000', strokeWidth: 0, fill: '#FFF7D0' },
        header: { ...line, height: 40, fill: '#FFF7D0' },
        attrsArea: { ...line, height: 32, refY: 40, fill: 'transparent' },
        opsArea: { ...line, ref: 'attrsArea', height: 32, refY: '100%', fill: 'transparent' },
        stereotype: { text: '', ref: 'header', refX: '50%', refY: 3, textAnchor: 'middle', textVerticalAnchor: 'top', fontSize: 11, fill: '#666' },
        title: { text: 'NovaClasse', ref: 'header', refX: '50%', refY: '58%', textAnchor: 'middle', textVerticalAnchor: 'middle', fontSize: 14, fontWeight: 700, fill: '#111' },
        attrsText: { ...text, ref: 'attrsArea' },
        opsText: { ...text, ref: 'opsArea' },
      },
    };
  }
}

const LINK_TYPES = [
  'Association',
  'Aggregation',
  'Composition',
  'Dependency',
  'Extend',
  'Generalization',
  'Include',
  'Realization',
] as const;
export type LinkType = (typeof LINK_TYPES)[number];
export type ElementType = 'Actor' | 'UseCase' | 'Class';

/** Tipos aceitos pelo grafo: os do JointJS e os do UMLand ("custom.*"). */
export const cellNamespace = {
  ...shapes,
  custom: {
    Actor,
    UseCase,
    Class: ClassBox,
    ...Object.fromEntries(LINK_TYPES.map((type) => [type, class extends shapes.standard.Link {}])),
  },
};

export function createElement(type: ElementType, center: dia.Point): dia.Element {
  let element: dia.Element;
  if (type === 'Actor') {
    element = new Actor();
  } else if (type === 'UseCase') {
    element = new UseCase({ type: 'custom.UseCase', size: { width: 130, height: 50 } });
    element.attr({
      body: { fill: '#FFF7D0', stroke: '#000', strokeWidth: 2 },
      label: { text: 'Caso de uso', fill: '#000', fontSize: 16 },
    });
  } else {
    element = new ClassBox();
  }
  const { width, height } = element.size();
  element.position(Math.max(0, center.x - width / 2), Math.max(0, center.y - height / 2));
  return element;
}

const label = (text: string) => ({
  attrs: { text: { text, fontSize: 14, fill: '#000' }, rect: { fill: '#fff' } },
  position: { distance: 0.5 },
});
const diamond = (name: string) => ({
  type: 'image',
  'xlink:href': `${ASSETS}/${name}.png`,
  width: 24,
  height: 24,
  y: -12,
});
const triangle = { type: 'path', d: 'M 16 -9 0 0 16 9 Z', fill: '#fff', stroke: '#000', 'stroke-width': 2 };

const LINK_LINES: Record<LinkType, Record<string, unknown>> = {
  Association: { targetMarker: { type: 'path', d: '' } },
  Aggregation: { targetMarker: diamond('aggregation') },
  Composition: { targetMarker: diamond('composition') },
  Dependency: {},
  Extend: { strokeDasharray: '5,5' },
  Include: { strokeDasharray: '5,5' },
  Generalization: { targetMarker: triangle },
  Realization: { strokeDasharray: '5,5', targetMarker: triangle },
};

export function createLink(type: LinkType, source: dia.Element, target: dia.Element): dia.Link {
  const link = new shapes.standard.Link({ type: `custom.${type}` });
  link.source(source);
  link.target(target);
  link.attr({ line: { stroke: '#000', ...LINK_LINES[type] } });
  if (type === 'Extend' || type === 'Include') link.labels([label(`<<${type.toLowerCase()}>>`)]);
  return link;
}

export function setMultiplicity(link: dia.Link, side: 'source' | 'target', value: string): void {
  const uml = { ...link.get('uml'), [`${side}Multiplicity`]: value };
  link.set('uml', uml);
  const end = (text: string, distance: number) => ({
    attrs: { text: { text, fontSize: 12, fill: '#333' }, rect: { fill: 'transparent' } },
    position: { distance, offset: -10 },
  });
  link.labels([end(uml.sourceMultiplicity ?? '', 0.1), end(uml.targetMultiplicity ?? '', 0.9)]);
}

export function getName(element: dia.Element): string {
  return element.attr(nameAttribute(element)) ?? '';
}

export function setName(element: dia.Element, name: string): void {
  element.attr(nameAttribute(element), name);
  if (element.get('type') === 'custom.UseCase') {
    element.resize(Math.max(100, name.length * 8.5 + 40), 50);
  }
}

function nameAttribute(element: dia.Element): string {
  return element.get('type') === 'custom.Class' ? 'title/text' : 'label/text';
}

/** Ajusta a caixa da classe à quantidade de atributos e operações. */
export function fitClass(element: dia.Element): void {
  const lines = (name: string) => String(element.attr(`${name}/text`) ?? '').split('\n');
  const area = (name: string) => Math.max(32, lines(name).length * 15 + 12);
  const attrs = area('attrsText');
  const ops = area('opsText');
  const longest = Math.max(...lines('attrsText').concat(lines('opsText')).map((l) => l.length));
  element.attr({ attrsArea: { height: attrs }, opsArea: { height: ops } });
  element.resize(Math.max(220, longest * 7 + 24), 40 + attrs + ops);
}

export function toDiagram(graph: dia.Graph): Diagram {
  const lines = (element: dia.Element, attribute: string): string[] =>
    String(element.attr(attribute) ?? '')
      .split('\n')
      .filter((line) => line.trim());

  return {
    elements: graph.getElements().map((element) => ({
      id: String(element.id),
      type: element.get('type'),
      name: getName(element),
      stereotype: element.attr('stereotype/text') ?? '',
      attributes: lines(element, 'attrsText/text'),
      operations: lines(element, 'opsText/text'),
    })),
    links: graph
      .getLinks()
      .filter((link) => link.source().id && link.target().id)
      .map((link) => ({
        type: link.get('type'),
        source: String(link.source().id),
        target: String(link.target().id),
        ...link.get('uml'),
      })),
  };
}
