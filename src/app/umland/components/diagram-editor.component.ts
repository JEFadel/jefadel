import {
  AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, computed, inject, input, output, signal, viewChild,
} from '@angular/core';
import { dia } from '@joint/core';
import { LucideAngularModule } from 'lucide-angular';
import { Inconsistency } from '../uml/checker';
import { Diagram, MULTIPLICITIES, parseMember } from '../uml/diagram';
import {
  ElementType, LinkType, cellNamespace, createElement, createLink, fitClass, getName, setMultiplicity, setName, toDiagram,
} from '../uml/shapes';

type Tool =
  | { kind: 'element'; type: ElementType; label: string; icon: string }
  | { kind: 'link'; type: LinkType; label: string; icon: string };

const ASSOCIATION: Tool = { kind: 'link', type: 'Association', label: 'Associação', icon: 'association' };
const TOOLS: Record<'USE_CASE' | 'CLASS', Tool[]> = {
  USE_CASE: [
    { kind: 'element', type: 'Actor', label: 'Ator', icon: 'actor' },
    { kind: 'element', type: 'UseCase', label: 'Caso de uso', icon: 'use_case' },
    ASSOCIATION,
    { kind: 'link', type: 'Include', label: 'Include', icon: 'include' },
    { kind: 'link', type: 'Extend', label: 'Extend', icon: 'extend' },
    { kind: 'link', type: 'Dependency', label: 'Dependência', icon: 'dependency' },
  ],
  CLASS: [
    { kind: 'element', type: 'Class', label: 'Classe', icon: 'class' },
    ASSOCIATION,
    { kind: 'link', type: 'Aggregation', label: 'Agregação', icon: 'aggregation' },
    { kind: 'link', type: 'Composition', label: 'Composição', icon: 'composition' },
    { kind: 'link', type: 'Generalization', label: 'Herança', icon: 'generalization' },
    { kind: 'link', type: 'Realization', label: 'Realização', icon: 'realization' },
  ],
};

interface Member {
  visibility: string;
  name: string;
  type: string;
}
type MemberList = 'attributes' | 'operations';
const MEMBER_TEXT: Record<MemberList, string> = { attributes: 'attrsText/text', operations: 'opsText/text' };

const BOARD_SIZE = 2000;

/** Quadro onde o jogador monta o diagrama (JointJS). */
@Component({
  selector: 'app-diagram-editor',
  imports: [LucideAngularModule],
  templateUrl: './diagram-editor.component.html',
  styleUrl: './diagram-editor.component.css',
})
export class DiagramEditorComponent implements AfterViewInit, OnDestroy {
  readonly diagramType = input.required<'USE_CASE' | 'CLASS'>();
  /** Diagrama no formato do JointJS; lido uma única vez, na abertura. */
  readonly initial = input<object | null>(null);
  readonly changed = output<object>();

  private readonly zone = inject(NgZone);
  private readonly board = viewChild.required<ElementRef<HTMLElement>>('board');
  private readonly paperElement = viewChild.required<ElementRef<HTMLElement>>('paper');

  protected readonly tools = computed(() => TOOLS[this.diagramType()]);
  protected readonly multiplicities = MULTIPLICITIES;
  protected readonly tool = signal<Tool | null>(null);
  protected readonly linkSource = signal<dia.Element | null>(null);
  protected readonly zoom = signal(1);
  protected readonly selected = signal<dia.Cell | null>(null);
  /** Posição da célula selecionada, em pixels do quadro. */
  protected readonly box = signal({ x: 0, y: 0, width: 0, height: 0 });
  /** Botões acima da célula, ou logo no topo do quadro se não couber. */
  protected readonly toolsTop = computed(() => {
    const { y, height } = this.box();
    // Nas ligações, no meio da linha.
    return this.selected()?.isLink() ? y + height / 2 - 17 : Math.max(4, y - 40);
  });
  readonly inspecting = computed(() => ['class', 'class-link'].includes(this.selection() ?? ''));
  protected readonly renaming = signal(false);
  protected readonly name = signal('');
  protected readonly stereotype = signal('');
  protected readonly attributes = signal<Member[]>([]);
  protected readonly operations = signal<Member[]>([]);
  protected readonly multiplicity = signal({ source: '', target: '' });

  protected readonly selection = computed<'class' | 'element' | 'class-link' | 'link' | null>(() => {
    const cell = this.selected();
    if (!cell) return null;
    if (cell.isElement()) return cell.get('type') === 'custom.Class' ? 'class' : 'element';
    const ends = [(cell as dia.Link).getSourceElement(), (cell as dia.Link).getTargetElement()];
    return ends.every((end) => end?.get('type') === 'custom.Class') ? 'class-link' : 'link';
  });

  protected readonly hint = computed(() => {
    const tool = this.tool();
    if (!tool) return '';
    if (tool.kind === 'element') return `${tool.label}: clique no quadro para adicionar.`;
    const step = this.linkSource() ? 'agora clique no destino' : 'clique no elemento de origem';
    return `${tool.label}: ${step}.`;
  });

  private graph!: dia.Graph;
  private paper!: dia.Paper;
  private highlighted: dia.CellView | null = null;

  ngAfterViewInit(): void {
    this.graph = new dia.Graph({}, { cellNamespace });
    const initial = this.initial();
    if (initial) this.graph.fromJSON(structuredClone(initial) as dia.Graph.JSON);
    this.mark([]);

    this.zone.runOutsideAngular(() => {
      this.paper = new dia.Paper({
        el: this.paperElement().nativeElement,
        model: this.graph,
        cellViewNamespace: cellNamespace,
        width: BOARD_SIZE,
        height: BOARD_SIZE,
        gridSize: 10,
        drawGrid: true,
        clickThreshold: 5,
        linkPinning: false,
        // Deixa o dedo rolar o quadro quando o toque é no fundo.
        preventDefaultBlankAction: false,
        defaultConnectionPoint: { name: 'boundary' },
        restrictTranslate: true,
      });
    });

    const on = (event: string, handler: (...args: any[]) => void) =>
      this.paper.on(event, (...args: any[]) => this.zone.run(() => handler(...args)));
    on('blank:pointerclick', (_event, x: number, y: number) => this.onBlankClick({ x, y }));
    on('element:pointerclick', (view: dia.ElementView) => this.onElementClick(view));
    on('link:pointerclick', (view: dia.LinkView) => this.select(view.model));
    on('element:pointerdblclick', (view: dia.ElementView) => {
      this.select(view.model);
      this.startRenaming();
    });

    this.graph.on('change:position change:size change:source change:target', () =>
      this.zone.run(() => this.updateBox()),
    );
    this.graph.on('add remove change', () => this.changed.emit(this.graph.toJSON()));

    setTimeout(() => this.fit());
  }

  ngOnDestroy(): void {
    this.paper?.remove();
  }

  /** Estado atual, para a correção. */
  diagram(): Diagram {
    return toDiagram(this.graph);
  }

  /** Marca em vermelho os elementos com inconsistência. */
  mark(inconsistencies: Inconsistency[]): void {
    const wrong = new Set(inconsistencies.map((i) => i.elementId));
    for (const element of this.graph.getElements()) {
      const isActor = element.get('type') === 'custom.Actor';
      const marked = wrong.has(String(element.id));
      element.attr({
        body: { stroke: marked ? '#ff0000' : isActor ? 'none' : '#000', strokeWidth: marked ? 3 : 2 },
      });
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onKey(event: KeyboardEvent): void {
    if (event.target instanceof HTMLElement && event.target.matches('input, select, textarea')) return;
    if (event.key === 'Escape') {
      this.setTool(null);
      this.select(null);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      if (!this.selected()) return;
      event.preventDefault();
      this.remove();
    }
  }

  // Ferramentas

  protected toggleTool(tool: Tool): void {
    this.select(null);
    this.setTool(this.tool() === tool ? null : tool);
  }

  protected linkFromSelected(): void {
    const element = this.selected() as dia.Element;
    this.select(null);
    this.setTool(ASSOCIATION);
    this.setLinkSource(element);
  }

  protected onDragStart(event: DragEvent, tool: Tool): void {
    if (tool.kind === 'element') event.dataTransfer?.setData('text/plain', tool.type);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    const type = event.dataTransfer?.getData('text/plain');
    const tool = this.tools().find((t) => t.kind === 'element' && t.type === type);
    if (tool) this.add(tool.type as ElementType, this.paper.clientToLocalPoint(event.clientX, event.clientY));
  }

  private onBlankClick(point: { x: number; y: number }): void {
    const tool = this.tool();
    if (tool?.kind === 'element') this.add(tool.type, point);
    else this.select(null);
  }

  private onElementClick(view: dia.ElementView): void {
    const tool = this.tool();
    if (tool?.kind !== 'link') {
      this.select(view.model);
      return;
    }
    const source = this.linkSource();
    if (!source) {
      this.setLinkSource(view.model);
    } else if (source !== view.model) {
      this.setTool(null);
      this.graph.addCell(createLink(tool.type, source, view.model));
    }
  }

  private add(type: ElementType, point: { x: number; y: number }): void {
    this.setTool(null);
    const element = createElement(type, point as dia.Point);
    this.graph.addCell(element);
    this.select(element);
    this.startRenaming();
  }

  private setTool(tool: Tool | null): void {
    this.setLinkSource(null);
    this.tool.set(tool);
  }

  private setLinkSource(element: dia.Element | null): void {
    this.highlighted?.unhighlight();
    this.highlighted = element && this.paper.findViewByModel(element);
    this.highlighted?.highlight();
    this.linkSource.set(element);
  }

  // Seleção

  private select(cell: dia.Cell | null): void {
    this.renaming.set(false);
    this.selected.set(cell);
    if (!cell) return;
    if (cell.isElement()) {
      this.name.set(getName(cell));
      this.stereotype.set(String(cell.attr('stereotype/text') ?? '').replace(/^<<|>>$/g, ''));
      this.attributes.set(this.readMembers(cell, 'attributes'));
      this.operations.set(this.readMembers(cell, 'operations'));
    } else {
      const uml = cell.get('uml') ?? {};
      this.multiplicity.set({ source: uml.sourceMultiplicity ?? '', target: uml.targetMultiplicity ?? '' });
    }
    this.updateBox();
  }

  private updateBox(): void {
    const cell = this.selected();
    if (!cell) return;
    const { x, y, width, height } = cell.getBBox();
    const zoom = this.zoom();
    this.box.set({ x: x * zoom, y: y * zoom, width: width * zoom, height: height * zoom });
  }

  protected remove(): void {
    this.selected()?.remove();
    this.select(null);
  }

  protected startRenaming(): void {
    // Classes são renomeadas no painel.
    if (this.selection() === 'element') this.renaming.set(true);
    this.focusName();
  }

  protected focusName(): void {
    setTimeout(() => {
      const field = this.board().nativeElement.parentElement?.querySelector<HTMLInputElement>('[data-name]');
      field?.focus({ preventScroll: true });
      field?.select();
    });
  }

  protected rename(name: string): void {
    this.name.set(name);
    setName(this.selected() as dia.Element, name);
  }

  // Classes

  protected setStereotype(value: string): void {
    this.stereotype.set(value);
    (this.selected() as dia.Element).attr('stereotype/text', value ? `<<${value}>>` : '');
  }

  protected addMember(list: MemberList): void {
    const member =
      list === 'attributes'
        ? { visibility: '-', name: 'atributo', type: 'string' }
        : { visibility: '+', name: 'operacao()', type: 'void' };
    this.writeMembers(list, [...this[list](), member]);
  }

  protected editMember(list: MemberList, index: number, change: Partial<Member>): void {
    this.writeMembers(list, this[list]().map((member, i) => (i === index ? { ...member, ...change } : member)));
  }

  protected removeMember(list: MemberList, index: number): void {
    this.writeMembers(list, this[list]().filter((_, i) => i !== index));
  }

  private readMembers(element: dia.Element, list: MemberList): Member[] {
    return String(element.attr(MEMBER_TEXT[list]) ?? '')
      .split('\n')
      .filter((line) => line.trim())
      .map(parseMember);
  }

  private writeMembers(list: MemberList, members: Member[]): void {
    this[list].set(members);
    const element = this.selected() as dia.Element;
    const text = members.map((m) => `${m.visibility} ${m.name}${m.type ? `: ${m.type}` : ''}`.trim()).join('\n');
    element.attr(MEMBER_TEXT[list], text);
    fitClass(element);
  }

  protected changeMultiplicity(side: 'source' | 'target', value: string): void {
    this.multiplicity.update((multiplicity) => ({ ...multiplicity, [side]: value }));
    setMultiplicity(this.selected() as dia.Link, side, value);
  }

  protected endName(side: 'source' | 'target'): string {
    const link = this.selected() as dia.Link;
    const end = side === 'source' ? link.getSourceElement() : link.getTargetElement();
    return end ? getName(end) : '';
  }

  // Zoom

  protected zoomBy(step: number): void {
    const { nativeElement: board } = this.board();
    const before = this.zoom();
    this.setZoom(before + step);
    const ratio = this.zoom() / before;
    const center = { x: board.clientWidth / 2, y: board.clientHeight / 2 };
    board.scrollTo((board.scrollLeft + center.x) * ratio - center.x, (board.scrollTop + center.y) * ratio - center.y);
  }

  protected onWheel(event: WheelEvent): void {
    // Pinça no touchpad ou Ctrl + rolagem.
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    this.zoomBy(event.deltaY < 0 ? 0.05 : -0.05);
  }

  private setZoom(zoom: number): void {
    this.zoom.set(Math.min(2, Math.max(0.35, zoom)));
    this.paper.scale(this.zoom());
    this.paper.setDimensions(BOARD_SIZE * this.zoom(), BOARD_SIZE * this.zoom());
    this.updateBox();
  }

  /** Enquadra o diagrama inicial. */
  private fit(): void {
    const { nativeElement: board } = this.board();
    const bounds = this.graph.getBBox();
    if (!bounds) return this.setZoom(1);
    const margin = 40;
    const zoom = Math.min(
      1,
      board.clientWidth / (bounds.width + margin * 2),
      board.clientHeight / (bounds.height + margin * 2),
    );
    this.setZoom(Math.max(0.5, zoom));
    board.scrollTo((bounds.x - margin) * this.zoom(), (bounds.y - margin) * this.zoom());
  }
}
