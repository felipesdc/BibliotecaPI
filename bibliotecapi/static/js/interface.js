/* Melhoria progressiva: navegação e formulários funcionam também sem JavaScript. */
(() => {
  'use strict';
  const botao = document.getElementById('alternar-menu');
  const menu = document.getElementById('menu-biblioteca');
  if (botao && menu) {
    const pequeno = window.matchMedia('(max-width: 760px)');
    let aberto = false;
    const atualizar = () => {
      const visivel = !pequeno.matches || aberto;
      const focoNoMenu = menu.contains(document.activeElement);
      const focoNoBotao = document.activeElement === botao;
      botao.hidden = !pequeno.matches;
      menu.hidden = !visivel;
      // Nunca deixe o foco em um item ocultado ao mudar de tamanho.
      if (!visivel && focoNoMenu) botao.focus();
      if (!pequeno.matches && focoNoBotao) menu.querySelector('a')?.focus();
      botao.setAttribute('aria-expanded', String(visivel));
      botao.textContent = visivel ? 'Fechar menu' : 'Menu';
    };
    botao.addEventListener('click', () => { aberto = !aberto; atualizar(); });
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && pequeno.matches && aberto &&
          (menu.contains(document.activeElement) || document.activeElement === botao)) {
        evento.preventDefault();
        aberto = false;
        atualizar();
        botao.focus();
      }
    });
    pequeno.addEventListener('change', () => { aberto = false; atualizar(); });
    atualizar();
  }
  document.querySelectorAll('[data-imprimir]').forEach((botao) => {
    botao.addEventListener('click', () => window.print());
  });
  const tabelas = document.querySelectorAll('.table-wrap');
  const prepararTabelas = () => tabelas.forEach((tabela) => {
    if (tabela.scrollWidth > tabela.clientWidth) {
      tabela.tabIndex = 0;
      tabela.setAttribute('role', 'region');
      tabela.setAttribute('aria-label', tabela.querySelector('caption')?.textContent.trim() || 'Tabela com rolagem horizontal');
    } else {
      tabela.removeAttribute('tabindex');
      tabela.removeAttribute('role');
      tabela.removeAttribute('aria-label');
    }
  });
  prepararTabelas();
  window.addEventListener('resize', prepararTabelas);
  // Instruções e associações preservam a validação nativa dos formulários.
  document.querySelectorAll('form').forEach((formulario, indice) => {
    const obrigatorios = formulario.querySelectorAll('input[required]:not([type=hidden]), select[required], textarea[required]');
    if (!obrigatorios.length || formulario.method.toLowerCase() !== 'post') return;
    const instrucoes = document.createElement('p');
    instrucoes.className = 'form-instructions';
    instrucoes.id = `instrucoes-formulario-${indice}`;
    instrucoes.textContent = 'Preencha os campos obrigatórios indicados abaixo.';
    formulario.prepend(instrucoes);
    obrigatorios.forEach((campo) => {
      const label = campo.id && document.querySelector(`label[for="${CSS.escape(campo.id)}"]`);
      if (label && !label.querySelector('.required-label')) {
        const aviso = document.createElement('span');
        aviso.className = 'required-label';
        aviso.textContent = ' (obrigatório)';
        label.insertBefore(aviso, label.querySelector('input, select, textarea'));
      }
      const ids = new Set((campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      ids.add(instrucoes.id);
      campo.setAttribute('aria-describedby', [...ids].join(' '));
    });
  });
  const erros = document.querySelector('[data-foco-erros]');
  if (erros) erros.focus();
  else {
    const parametros = new URLSearchParams(window.location.search);
    const busca = parametros.get('busca_leitor') || parametros.get('busca_exemplar');
    const resultado = document.querySelector('.operation-result');
    if (resultado) resultado.focus();
    else if (busca) document.querySelector('[data-foco-resultados]')?.focus();
  }
})();
