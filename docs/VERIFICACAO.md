# Verificação do piloto

Data: 24/10/2026. Ambiente: macOS, Python 3.12, Django 5.2.18, SQLite. Dados de teste criados em banco separado em `/private/tmp`; o `db.sqlite3` original não foi modificado.

## História verificada

A equipe envia uma planilha → associa colunas → revisa a prévia → confirma → encontra o título no catálogo → empresta a um leitor → registra devolução → consulta o histórico preservado.

| Fronteira | Evidência |
| --- | --- |
| Interface | Visão geral, login, importação, associação, catálogo, detalhe, empréstimo, devolução e histórico abertos no Chrome |
| Envio e associação | CSV de teste com colunas `Tombo`, `Obra`, `Autor`, `Situacao`; nomes reconhecidos automaticamente |
| Prévia | Exibiu um exemplar novo sem gravar antecipadamente; confirmação explícita da situação exigida |
| Gravação e resposta | Mensagem `Importação concluída`; catálogo passou de 6 para 7 títulos; código `QA-100` visível |
| Empréstimo | Leitor de demonstração e prazo apresentados; resposta `Empréstimo registrado` e exemplar na lista de circulação |
| Devolução | Resposta `Devolução registrada. Exemplar disponível novamente.`; lista de empréstimos ficou vazia |
| Histórico | Registro `QA-100` preservado com leitor, data de registro, prazo e data de devolução |
| Backup | Cópia SQLite aberta separadamente; `PRAGMA integrity_check` retornou `ok`, com 7 exemplares e 1 empréstimo no histórico |

## Verificações automatizadas

`python manage.py test acervo --noinput`: **22 testes aprovados**.

Cobrem renderização das páginas, permissões e CSRF, upload e associação, prévia sem escrita, confirmação, repetição de lote, isolamento entre contas, rollback integral, códigos duplicados/conflitantes, fórmulas, situações não suportadas, ISBN inválido, XLSX com múltiplas abas, geração de códigos, criação mínima de livros e exemplares, criação da equipe, empréstimo duplicado, renovação, devolução, histórico, paginação e exportação CSV.

`python manage.py check`: sem problemas identificados.

`python manage.py makemigrations --check --dry-run`: nenhuma mudança pendente.

`git diff --check`: sem erros de whitespace.

## Alcance

O teste no Chrome usou CSV. A leitura de XLSX e seleção de múltiplas abas foram verificadas por teste automatizado. A interface foi inspecionada em desktop; não houve teste em celular físico. O iniciador Windows e a hospedagem Vercel não foram executados. A planilha real da biblioteca ainda não foi disponibilizada, portanto a migração real permanece sujeita à homologação descrita no diagnóstico.

## Etapa de infraestrutura — Docker Desktop

Também validada em 24/10/2026, em container Linux ARM64 no Docker Desktop:

- Imagem construída com Python 3.12, Django 5.2.18 e Gunicorn 26.2.0; sem serviço ou driver PostgreSQL.
- **24 testes aprovados dentro do container** (22 funcionais e 2 de saúde).
- Container saudável; HTTP 200 em `/health/`, catálogo, login e CSS, com `DEBUG=False`.
- Processo com UID 10001 e raiz somente leitura; banco e chave fora da imagem, em volume persistente.
- SQLite confirmado em modo WAL.
- Registro e chave de sessão preservados após recriar o container.
- Backup restaurado com serviço parado: registro anterior preservado e registro posterior ausente.
- Migration pendente simulada no ambiente isolado: backup automático criado antes da reaplicação.
- Ambiente de teste encerrado; instalação principal separada, sem os registros artificiais.

Procedimentos atuais: [guia Docker](DOCKER.md). Esta etapa substitui a opção anterior de PostgreSQL e a configuração Vercel legada. Não foi realizado build AMD64 nem teste de carga.

## Relatórios e demonstração — 25/10/2026

- **39 testes aprovados localmente e dentro do container**: inclui filtros inválidos, limites inclusivos de datas no fuso de São Paulo, meses sem movimento, divisão por zero, devoluções de retiradas anteriores ao período, gêneros sem duplicar rankings, acesso por permissão e exportações sem truncar resultados.
- Carga fictícia executada em `bibliotecapi-demo`, no volume independente `bibliotecapi-demo_demonstracao_dados`: 8 autores, 6 gêneros, 3 idiomas, 24 títulos, 72 exemplares, 30 leitores, 210 empréstimos, 2 importações e 2 contas de acesso.
- Reexecução da carga confirmou que não houve duplicação nem sobrescrita.
- HTTP real, com autenticação e CSRF: as oito exportações retornaram 200. CSV de empréstimos com 210 linhas; devoluções, 192; atrasos, 9; títulos, 24; leitores, 30; circulação mensal, 7; composição do acervo, 7; resumo, 22.
- Conta de atendente recebeu 403 tanto na tela quanto no CSV de resumo. Conta de gestor acessou os relatórios.
- No Chrome desktop, conferidos os cards, gráficos mensais e tabelas; a prévia de impressão ocultou navegação e controles e manteve os dados legíveis. Nenhum arquivo ou impressão física foi gerado nessa conferência.
- Intervalo de outubro conferido no navegador: 15 retiradas, nenhuma devolução e “—” para pontualidade e duração média, mantendo os 72 exemplares e 9 atrasos atuais.
- Instalação principal atualizada em `localhost:8000`; não contém contas ou registros da demonstração. Demonstração em `localhost:8001`; ambas saudáveis.
- Nenhuma migration pendente de geração, e `git diff --check` sem problemas.

Critérios, acessos fictícios e reprodução: [relatórios e demonstração](RELATORIOS_E_DEMONSTRACAO.md). A conferência visual foi feita no desktop; não houve teste em celular físico nem teste de carga.

## Gestão de usuários e perfis — 28/10/2026

- **61 testes locais aprovados**, incluindo os 39 anteriores e 22 testes de gestão de acessos. A suíte também é executada na imagem Docker final.
- Matriz de gestor, atendente e consulta validada no servidor, incluindo bloqueios de gestão, relatórios, dados de leitores e exportação do acervo.
- Cadastro com senha temporária, validação de senha, hash, troca obrigatória e preservação da sessão atual após a troca.
- Desativação/reativação sem recuperar sessões antigas; mudanças de perfil encerram os acessos anteriores na próxima requisição.
- Proteção de contas técnicas, do próprio perfil e do último gestor ativo; versão de conta evita sobrescritas por formulários antigos.
- Simulada alteração de cadastro ou desativação durante uma troca de senha: a operação rejeitou os dados antigos, sem reativar a conta nem sobrescrever o cadastro.
- Histórico de contas conferido sem senhas em seus dados; não há exclusão de usuários na interface.
- Migração dos grupos conhecidos preserva o hash de senha, registros de negócio e contas técnicas. As contagens do banco principal foram comparadas antes e depois da atualização, sem diferenças em livros, exemplares, leitores, empréstimos, importações e usuários.
- Demonstração complementada com `consulta_demo` e `inativo_demo`, mantendo os dados e senhas fictícios anteriores.
- HTTP real com autenticação e CSRF: gestor acessa a lista e o formulário de contas; atendente e consulta são bloqueados com 403; a conta inativa não autentica. A alteração da própria senha está acessível aos três perfis ativos.
- No Chrome desktop, conferidos o novo menu, os perfis, a lista de quatro contas e o formulário de cadastro. Criações, redefinições e alterações de acesso foram verificadas pela suíte automatizada; não foram cadastradas contas reais na conferência visual.
- Ambos os ambientes usam SQLite em volumes distintos. A disponibilidade da planilha real não é pré-requisito desta entrega.

Guia: [usuários e perfis](USUARIOS_E_PERFIS.md). As contas fictícias continuam restritas à demonstração local. Não houve teste em aparelho móvel nem ensaio de carga concorrente.

## Ficha individual do leitor — 29/10/2026

- Adicionada ficha em `/acervo/leitores/<id>/`, com contato, indicadores e histórico filtrado e paginado (20 registros).
- Quatro novos testes com dados fictícios cobrem isolamento entre leitores, totais independentes do filtro, vencimento hoje, filtros, permissões, leitor inativo, ausência de registros, ID inexistente e paginação.
- Suíte local completa: **65 testes aprovados** (`manage.py test acervo bibliotecapi`).
- `manage.py check`, `makemigrations --check --dry-run` e `git diff --check` aprovados. Sem alteração de esquema ou novas dependências.
- Esta etapa não incluiu nova verificação visual em navegador nem reconstrução da imagem Docker.

## Regras de circulação — 29/10/2026

- Configuração global persistida: prazo sugerido, limite por leitor e bloqueio opcional por atraso. Padrões preservam a operação anterior (14 dias, sem limite, sem bloqueio).
- Migração `0010` adiciona configuração e concede permissão aos gestores existentes; novos gestores recebem a mesma permissão pelo configurador de grupos.
- Serviço transacional valida leitor ativo, limite, atrasos (incluindo exemplares legados vinculados ao leitor) e disponibilidade antes de criar o histórico. A escrita inicial serializa operações SQLite antes da contagem.
- Seis novos testes cobrem padrões, prazo sugerido, limite, ausência de gravação em rejeições, liberação após devolução, vencimento hoje, atraso legado, inatividade, manutenção, isolamento entre leitores, permissões e validação/persistência da configuração. Não foi executado teste de estresse concorrente.
- **71 testes aprovados localmente e na imagem Docker**. `check`, `makemigrations --check --dry-run` e `git diff --check` aprovados.
- Demonstração reconstruída e saudável em `http://localhost:8001`. Verificação pelo cliente Django no container: gestor acessa regras e ficha (200), atendente acessa ficha (200) e recebe 403 nas regras. Não houve nova inspeção visual em navegador.

## Central de atendimento — 01/11/2026

- Nova tela `/acervo/atendimento/`, com busca de leitor por nome/número, busca de exemplar por código/título/ISBN, resumo de pendências e empréstimo, renovação e devolução sem sair do atendimento.
- Busca limitada a 20 resultados visíveis com indicação para refinar; nenhum GET altera registros de negócio. Seleção do leitor mantida após confirmação; datas preenchidas são preservadas em erros.
- As regras de circulação permanecem no serviço de empréstimo. Renovação e devolução foram extraídas para serviços transacionais compartilhados com as telas anteriores.
- Renovação/devolução na central exigem confirmação assinada com validade de uma hora, vinculada a exemplar, leitor, prazo e registro aberto. Impede aplicar uma confirmação antiga sobre empréstimo devolvido e reaberto.
- Oito novos testes com dados fictícios cobrem buscas, seleção, ciclo completo e feedback, bloqueios, datas inválidas, isolamento, estado desatualizado, empréstimo legado, leitor inativo, permissões, CSRF, IDs inválidos, limites de resultados e expiração de confirmação.
- **79 testes aprovados localmente e na imagem Docker**. `check`, `makemigrations --check --dry-run` e `git diff --check` aprovados. Sem nova migração ou dependência.
- Demonstração reconstruída e saudável na porta 8001. Revisão em Chrome desktop com `atendente_demo`: login, pesquisa e seleção de leitor, resumo de pendências, pesquisa de exemplares e formulários de atendimento. As gravações completas foram verificadas nos testes, sem alterar os empréstimos fictícios pela interface. Layout móvel não foi testado em aparelho físico.

## Painel inicial por perfil — 01/11/2026

- Visão geral adaptada às permissões efetivas: atendimento com prioridades e acesso à central; gestão com movimento mensal, acervo e leitores ativos; consulta/visitantes com descoberta do catálogo.
- Até cinco prioridades, com ordenação estável por prazo e identificador, carregando livro/leitor/conta em uma consulta. Dados individuais não são consultados nem enviados ao template sem ambas as permissões de atendimento.
- Indicadores usam a data local: atraso anterior a hoje, vencimento hoje separado e aviso para empréstimos sem prazo. A propriedade de atraso do exemplar também passou a usar a data local para manter consistência.
- Cartões de atraso e vencimento abrem a lista filtrada; também há filtro para empréstimos sem prazo. Paginação preserva os parâmetros pelo template compartilhado.
- Seis novos testes fictícios cobrem atendimento, gestão e movimento mensal com empréstimos anteriores, consulta/visitantes, permissões personalizadas e superusuário, limite/ordenação/estado vazio das prioridades e filtros de destino protegidos.
- **85 testes aprovados localmente e na imagem Docker**. Verificações Django e ausência de migrações pendentes aprovadas; `git diff --check` sem erros. Sem novas dependências ou mudanças de esquema.
- Demonstração reconstruída e saudável em `http://localhost:8001`. Painel do atendente revisado visualmente no Chrome desktop. Gestão e consulta verificadas nos testes automatizados; sem teste em aparelho móvel físico.

## Filtros de empréstimos e continuidade do atendimento — 01/11/2026

- Busca por nome/número do leitor, título, código, ISBN e nomes de contas legadas, combinada com situação, período de vencimento inclusivo e ordenação por prazo/título/leitor.
- Acrescentada situação de próximos sete dias (amanhã até hoje + 7). Exemplares sem prazo ficam por último ao ordenar por prazo e recebem indicação específica na tabela.
- Formulário valida datas, período invertido, busca de até 100 caracteres, ordenação permitida e combinação incompatível de datas com “sem prazo”. Filtros inválidos não produzem resultados parciais.
- Total e intervalo exibidos; estados vazios orientam a refinar/limpar a busca. Paginação mantém todos os parâmetros e se ajusta quando a página deixa de existir após uma operação.
- Renovação e devolução retornam à lista filtrada; somente o caminho interno exato da lista é aceito como destino. Renovação recebeu formulário visual consistente e seletor de data.
- Sete novos testes fictícios cobrem buscas, legado, situações e datas limítrofes, combinação/validação, ordenação, paginação e redução de resultados, retorno após operações, rejeição de destinos externos, permissões e ausência de gravações em GET.
- **92 testes aprovados localmente e na imagem Docker**. `check`, `makemigrations --check --dry-run` e `git diff --check` aprovados. Sem migração nova ou dependência.
- Demonstração reconstruída na porta 8001; formulário, busca por leitor e contagem conferidos visualmente no Chrome desktop. Não houve validação em aparelho móvel físico.

## Resumo visual das operações — 01/11/2026

- Cartão compartilhado pela central e pelas telas de circulação após empréstimo, renovação e devolução bem-sucedidos, com livro, exemplar, leitor, prazo, data/hora e operador.
- Na devolução, preserva identificação e prazo anterior; informa a disponibilidade. Renovação usa o exemplar retornado pelo serviço, refletindo a operação efetiva.
- Resumo temporário na sessão, vinculado à conta e ao destino, consumido uma vez em GET e com expiração de dez minutos. Não é um comprovante permanente; histórico continua sendo a fonte persistente. Permissões dos atalhos verificadas no template, sem ampliar acesso às rotas.
- Sete novos testes fictícios cobrem conteúdo/atalhos, novo prazo, identificação na devolução, repetição/erros sem falso sucesso, destino/expiração/isolamento, contas legadas, escape HTML e integração com a central.
- Verificação no Chrome desktop: empréstimo e devolução de `DEMO-001-1` para a leitora fictícia Ana, com conta `atendente_demo`. Ambos os cartões apareceram; o exemplar voltou à disponibilidade e a operação fechada permanece no histórico da demonstração. A instalação principal não foi alterada. Não houve teste em aparelho móvel físico.
- **99 testes aprovados localmente e na imagem Docker final**. `check`, `makemigrations --check --dry-run` e `git diff --check` aprovados. Sem novas dependências ou migrações.

## Navegação e acessibilidade — 01/11/2026

- Seção atual indicada por rota nas listas e telas filhas: `aria-current="page"` na lista e `location` nos detalhes/edição. Título da aba e texto do cabeçalho identificam a seção. Ícones decorativos ficam ocultos de leitores de tela.
- Menu compacto abaixo de 761 px, com botão, `aria-controls`, estado expandido, fechamento por Escape e retorno de foco. Ao redimensionar, o foco não permanece em item oculto. Sem JavaScript, o menu continua visível. O link de importação também está disponível na navegação desktop.
- Foco visível, controles com altura mínima de 44 px, ajustes de contraste e legibilidade. Razões calculadas contra branco para as cores revisadas: texto secundário 4,85:1; rótulos 5,70:1; bordas 3,59:1; foco azul 6,58:1. Esses cálculos são pontuais e não constituem auditoria integral de contraste.
- Resumo de erros com links aos campos em formulários e filtros; foco automático no resumo. A central mantém seu próprio resumo com o mesmo comportamento. Tabelas com overflow horizontal ganham região rotulada e foco para navegação por teclado.
- Cinco novos testes verificam seção atual em listas/detalhes/edição, estrutura acessível e fallback sem JS, links do resumo/identificação de campos inválidos, foco único em filtros/central, títulos e preservação das restrições dos menus.
- **104 testes aprovados localmente e na imagem Docker**. Sintaxe de `interface.js` validada com `node --check`. Verificações Django, ausência de migrações pendentes e `git diff --check` aprovadas. Sem nova dependência ou alteração de esquema.
- Revisão manual no Chrome: emulação responsiva de **390 px**, abrir menu e fechar por Escape com foco no botão; retorno à visualização desktop; navegação a filtro inválido com foco automático no resumo de erros. Navegador devolvido ao modo desktop. Sem ensaio em dispositivo físico, leitor de tela ou auditoria completa de acessibilidade.

## Histórico pesquisável — 15/11/2026

- Histórico com busca por leitor (nome/número), título, código, ISBN e nomes de contas legadas; filtros combináveis por situação e período de registro do empréstimo, inclusive na data local.
- Contagem total, intervalo visível, 25 registros por página e ordenação estável dos mais recentes. Paginação mantém a busca; estados vazios e erros orientam a correção. Filtros inválidos não apresentam resultados parciais.
- Cinco novos testes fictícios cobrem buscas e combinações, registros legados, limites do período à meia-noite e fim do dia, validação, estados vazios, paginação, acesso e ausência de alterações em GET.
- Verificações Django, ausência de migrações pendentes e `git diff --check` aprovadas. Sem mudança de esquema ou novas dependências. Demonstração reconstruída e saudável na porta 8001; não houve nova inspeção visual em navegador nesta etapa.
- **109 testes aprovados localmente e na imagem Docker**, incluindo os cinco novos testes do histórico.

## Gestão completa e padronização — 22/11/2026

- Backup pelo painel do gestor: criação consistente com a API SQLite, verificação `quick_check`, arquivos privados, registro de responsável/data/tamanho, download autenticado por UUID sem cache e tratamento de falhas/arquivos ausentes. CLI e painel compartilham o gerador. Sem exclusão ou restauração pela interface.
- Etiquetas: busca e seleção de até 60 exemplares, limite validado no servidor, códigos completos em texto e identificação abreviada do título. Folha A4 com etiquetas 62 × 35 mm; a impressão remove a navegação e o aviso da demonstração. Sem novas bibliotecas ou código de barras.
- Reservas por título: uma ativa por leitor/título, fila por leitores ativos e ordem estável, prioridade proporcional às cópias disponíveis, suspensão de inativos, cancelamento auditado e encerramento automático vinculado ao empréstimo. Regras aplicadas na central e nas telas antigas, incluindo bloqueio da renovação quando outro leitor aguarda. A lista e o resumo da devolução permitem conferir quem deve retirar.
- Identidade única configurável pelo gestor, contatos e orientações públicas, versão contra sobrescrita concorrente. Migração `0011` cria estruturas e amplia os grupos existentes sem alterar acervo/contas.
- Consistência visual: formulários com ações/cancelamento padronizados, componentes compartilhados de situação/obras, detalhes e confirmações de exclusão alinhados. Exemplares emprestados ou no estado reservado legado não podem ser excluídos antes de regularização.
- Histórico pesquisável preservado. Workflow `.github/workflows/verificacao.yml` adicionado para push/PR/acionamento manual: checks, migrações, testes, JavaScript, build e testes no Docker; somente `contents: read`. YAML validado com Ruby/Psych e comandos equivalentes verificados localmente. A execução no GitHub depende do próximo envio do arquivo e do Actions habilitado; nenhuma execução remota foi alegada nesta etapa.
- 19 novos testes: fila/prioridade/suspensão/cancelamento/renovação, múltiplas cópias e excedentes, consistência entre rotas, permissões e CSRF, backup real em arquivo privado e limpeza de cópia parcial, bloqueio de caminhos/links, geração/download/ausência/falha, configuração/concorrência/escape HTML e etiquetas/limites. **128 testes aprovados localmente e na imagem Docker final.** Sem teste de estresse concorrente.
- Migração exercitada sobre a demonstração existente; a inicialização gerou o backup automático antes de migrar. Carga fictícia complementada com configuração e quatro reservas, preservando acervo e contas. Instalação principal não foi alterada.
- Chrome desktop: login de `gestor_demo`, geração real de backup pelo painel com data/arquivo disponíveis, seleção de duas etiquetas, prévia de impressão em uma página contendo ambos os códigos, lista de posições da fila e configuração pública. Impressão cancelada após conferir; sem ensaio em impressora física. Backup da demonstração conferido por SQLite (`quick_check`, migração e contagens de oito estruturas) e download protegido testado no container.

## Correção da validação do GitHub Actions — 25/11/2026

- A execução `45719883534` do commit `d2b8235` falhou antes de criar jobs. O workflow usava `runner.temp` em `jobs.validar.env`, onde o contexto `runner` não é permitido.
- O erro foi reproduzido com o validador oficial `actionlint 1.7.12`: `context "runner" is not allowed here`. A validação YAML anterior conferia sintaxe, mas não as restrições das expressões do GitHub Actions.
- O caminho `SQLITE_PATH` passou a ser definido em uma etapa Bash usando `RUNNER_TEMP` e `GITHUB_ENV`, antes dos comandos da aplicação. O banco continua isolado no diretório temporário da execução.
- `actionlint .github/workflows/verificacao.yml` aprovado; comando Bash exercitado em diretório temporário e conteúdo de ambiente conferido. Referências `v7` das duas ações oficiais confirmadas existentes na API do GitHub. Nenhuma alteração no código da aplicação ou no banco.

## Revisão visual e de acessibilidade — 02/12/2026

- Tipografia de tela ampliada: corpo e campos de 16 px, rótulos e textos auxiliares de 14 px, situações de 13 px. Estilos físicos de impressão preservados em regras próprias.
- Menu organizado em Acervo, Atendimento, Gestão e Minha conta, com ícones SVG locais decorativos e permissões preservadas. Retirado o segundo convite de importação repetido no menu.
- Catálogo com títulos mais legíveis, hierarquia de títulos corrigida e uma coluna nos celulares estreitos. Indicadores de atraso com destaque adicional e leitor selecionado destacado na central.
- Empréstimos da central apresentados como cartões até 760 px, sem duplicar formulários ou identificadores. Tabela mantém cabeçalhos, legenda e papéis semânticos explícitos.
- Campos obrigatórios recebem indicação textual e instrução associada com JavaScript; a validação nativa e os formulários continuam funcionando sem JavaScript. Erros de prazo na central associados ao campo da operação. Foco prioriza erros, resultado de circulação e resultados de busca, nessa ordem.
- Cabeçalhos das tabelas com `scope`; região de rolagem usa a legenda da tabela quando disponível. Suporte adicional a cores forçadas.

Verificações: suíte de 128 testes, incluindo navegação por perfil e semântica da tabela da central; `manage.py check`, sintaxe do JavaScript e `git diff --check`. Conferência no Chrome com banco SQLite temporário e dados fictícios: login, painel do gestor, central com leitor selecionado, cartões em viewport de 390 px, ausência de mensagens de erro no console dessa tela, link de pular ao conteúdo e foco por Tab com ampliação do navegador. Zoom e modo de dispositivo restaurados depois.

A confirmação manual de devolução foi bloqueada pela revisão automática e não executada. As operações de circulação foram verificadas pela suíte automatizada. Não foi realizada auditoria com VoiceOver/NVDA, aparelho físico ou certificação de conformidade WCAG.
