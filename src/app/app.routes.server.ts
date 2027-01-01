import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    // Gera uma página por fase, para que recarregar funcione também em hospedagem estática.
    path: 'umland/fase/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => {
      const { PHASES } = await import('./umland/data/story');
      return [...PHASES.values()]
        .filter((phase) => phase.nodeType === 'ACTIVITY')
        .map((phase) => ({ id: String(phase.id) }));
    }
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
