import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-credits',
  imports: [RouterLink],
  template: `
    <main>
      <img src="assets/umland/logo.svg" alt="UMLand" />
      <h1>Um jogo para praticar UML</h1>
      <p>
        Trabalho de Conclusão de Curso da equipe <b>Matrix</b>, do curso de Engenharia de Software da Pontifícia
        Universidade Católica do Paraná (PUCPR), 2025.
      </p>
      <p><b>Desenvolvedores</b><br />Ângelo Dela Vedova Brocca<br />João Elias Fadel<br />Sidnei Henrique Reis dos Santos</p>
      <p><b>Orientação</b><br />Prof. Tiago Adelino Navarro</p>
      <p>Esta é uma versão reduzida, que roda inteira no navegador.</p>
      <p><i>Que sua jornada pelo mundo da UML seja repleta de descobertas, desafios e conquistas!</i></p>
      <nav>
        <a class="btn" routerLink="/umland/mapa">Voltar ao mapa</a>
        <a class="btn plain" routerLink="/">Ir para jefadel.com</a>
      </nav>
    </main>
  `,
  styles: `
    main { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; min-height: 100%; padding: 32px 16px; background: var(--black); color: #ffcc00; line-height: 1.6; text-align: center; }
    img { width: min(420px, 80%); filter: invert(1); }
    p { max-width: 560px; }
    nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
  `,
})
export class CreditsComponent {}
