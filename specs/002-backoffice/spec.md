# Feature Specification: Backoffice

**Feature Branch**: `002-backoffice`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Backoffice do OrderFlow para o administrador da loja: pedidos com detalhe, envio, entrega e cancelamento; produtos; vendas; notificações. No mesmo app da loja, sobre a base da spec 001, com as telas já desenhadas no README."

## Context

O OrderFlow é um projeto de portfólio feito para aprender. A loja (spec 001) já
existe e deixou a base que esta spec reusa: sessão, design system, tema,
estados de tela e layout de celular. A API está descrita em
[`docs/backend-reference.md`](../../docs/backend-reference.md), citada aqui
como §N. O README registra as decisões com o porquê; esta spec junta o que o
backoffice precisa fazer, sem repetir o README.

As telas seguem os mockups aprovados, guardados fora do repositório em
`.superpowers/brainstorm/` (`telas-restantes.html`, `celular.html` e
`modo-escuro.html`): textos e layout vêm deles, como na spec 001. O detalhe do
pedido e o diálogo de cancelar não têm mockup: seguem o pedido da loja, e os
textos deles estão nesta spec.

- **Objetivo:** o admin opera a loja sozinho, do produto cadastrado ao pedido
  entregue, e lê as vendas e os e-mails que não saíram. Quem avalia o
  portfólio vê as lacunas da API tratadas na tela: o pagamento conferido antes
  do envio, os números de vendas que chegam com atraso e as notificações que
  só podem ser lidas.
- **Não objetivos:**
  - gestão de usuários, troca de papel e dados do cliente no pedido (a API não
    tem, §10);
  - filtro e busca de pedidos e produtos (a API não tem);
  - reenvio de notificação e estorno (a API não tem);
  - criar ou confirmar pedido pelo admin;
  - painel de resumo, exportação de planilha e imagem de produto.
- **Antiobjetivos:** o backoffice falha, mesmo funcionando, se:
  - deixar enviar um pedido sem pagamento aprovado sem o admin perceber;
  - excluir um produto ou cancelar um pedido pago sem o admin entender o
    efeito;
  - mostrar números de vendas como definitivos, quando chegam com atraso e
    mudam para trás;
  - parecer outro produto, sem a identidade da loja;
  - baixar o código do backoffice para quem não é admin.

## Clarifications

### Session 2026-11-20

- Q: Onde fica o backoffice? → A: No mesmo app da loja, com as rotas de admin carregadas sob demanda, só para quem tem o papel ADMIN.
- Q: "Marcar enviado" confere o pagamento? → A: Sim. Só fica ativo com o pagamento aprovado, porque a API não confere (§5.4).
- Q: Como é o backoffice no celular? → A: Abaixo de 1024px, a barra lateral vira o Menu do topo. No celular, cada linha de tabela vira um card, com botões de 44px.
- Q: Como é o gráfico de vendas? → A: Barras cobalto, uma por dia, inclusive os dias sem venda.
- Q: O admin age sobre uma notificação? → A: Não. A tela só lê, porque a API não tem reenvio.

### Session 2026-11-23

- Q: Para onde vai o admin depois do login? → A: Para o backoffice. Na loja, vê o catálogo, sem carrinho nem Meus pedidos (spec 001, FR-042).

### Session 2026-11-30

- Q: O que o admin faz com um pedido? → A: Abre o detalhe, com etapas, itens e pagamento, e pode marcar enviado, marcar entregue e cancelar. Cancelar um pedido confirmado avisa que o valor cobrado não volta sozinho, porque a API não estorna.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entrar no backoffice (Priority: P1)

O admin entra e cai na lista de pedidos, com a barra lateral para as quatro
áreas. Quem não é admin não entra nem baixa o código.

**Why this priority**: é a porta de todas as outras histórias.

**Independent Test**: entrar como admin e percorrer as quatro áreas; abrir
`/admin` como cliente e como visitante.

**Acceptance Scenarios**:

1. **Given** um admin, **When** entra, **Then** vai à lista de pedidos do backoffice.
2. **Given** um cliente conectado, **When** abre um endereço do backoffice, **Then** vê "Esta área é só para administradores" com "Voltar à loja".
3. **Given** um visitante, **When** abre um endereço do backoffice, **Then** vai a Entrar com um aviso e, se entrar como admin, volta ao mesmo endereço.
4. **Given** um admin no backoffice, **When** usa "Ver loja", **Then** vê o catálogo, com um caminho de volta ao backoffice no topo.

---

### User Story 2 - Levar pedidos até a entrega (Priority: P1)

O admin vê todos os pedidos, abre qualquer um, marca enviado os que têm
pagamento aprovado e marca entregue os enviados.

**Why this priority**: é o trabalho do dia a dia e fecha o ciclo da compra que
a loja começa.

**Independent Test**: com pedidos em cada status, marcar enviado um pago,
marcar entregue um enviado e conferir que o envio fica bloqueado nos que não
têm pagamento aprovado.

**Acceptance Scenarios**:

1. **Given** pedidos de vários clientes, **When** o admin abre Pedidos, **Then** vê código, data, status, pagamento e total de cada um, dos mais novos para os mais antigos.
2. **Given** um pedido confirmado com pagamento aprovado, **When** o admin usa "Marcar enviado", **Then** o pedido fica enviado e um aviso confirma.
3. **Given** um pedido confirmado com pagamento processando, recusado, com falha ou indisponível, **When** aparece, **Then** "Marcar enviado" fica desativado, com uma linha que diz por quê.
4. **Given** um pedido enviado, **When** o admin usa "Marcar entregue", **Then** o pedido fica entregue.
5. **Given** um pedido na lista, **When** o admin o abre, **Then** vê o número inteiro com "Copiar número", as etapas, os itens com o preço congelado, o total, o pagamento e as mesmas ações da linha.
6. **Given** um pedido que outra aba ou outro admin já mudou, **When** o admin age sobre ele, **Then** a tela relê o pedido e diz o que encontrou, sem repetir a ação.

---

### User Story 3 - Cancelar um pedido (Priority: P2)

No detalhe, o admin cancela pedidos pendentes ou confirmados, sabendo se houve
cobrança.

**Why this priority**: é a saída para o pedido confirmado que o cliente já não
pode cancelar, mas é raro.

**Independent Test**: cancelar um pedido pendente, um confirmado com pagamento
recusado e um confirmado com pagamento aprovado, lendo o diálogo de cada um.

**Acceptance Scenarios**:

1. **Given** um pedido pendente ou confirmado com pagamento recusado, **When** o admin usa "Cancelar pedido", **Then** o diálogo diz que nada foi cobrado.
2. **Given** um pedido confirmado com pagamento aprovado, processando, com falha ou indisponível, **When** o admin usa "Cancelar pedido", **Then** o diálogo diz que, se houve cobrança, o valor não volta sozinho e o estorno é feito fora do OrderFlow.
3. **Given** o diálogo aberto, **When** aparece, **Then** o foco está em "Manter pedido".
4. **Given** o cancelamento confirmado no diálogo, **When** dá certo, **Then** o pedido fica cancelado, e um aviso confirma.
5. **Given** um pedido enviado, entregue ou cancelado, **When** o admin o abre, **Then** não há "Cancelar pedido".

---

### User Story 4 - Manter o catálogo (Priority: P1)

O admin cria, edita e exclui produtos.

**Why this priority**: sem produtos não há loja.

**Independent Test**: criar um produto, vê-lo na loja, mudar o preço, conferir
o preço novo na loja e excluí-lo.

**Acceptance Scenarios**:

1. **Given** a lista de produtos, **When** o admin a abre, **Then** vê nome, preço e data da última alteração de cada um, dos mais novos para os mais antigos.
2. **Given** "Novo produto", **When** o admin envia nome, descrição e preço válidos, **Then** o produto é criado, a lista volta, e um aviso confirma.
3. **Given** um formulário com mais de um erro, **When** o admin envia, **Then** vê todos os erros juntos, em português, cada um junto do seu campo.
4. **Given** um produto, **When** o admin edita e salva, **Then** os três campos são gravados juntos.
5. **Given** um formulário com alterações não salvas, **When** o admin tenta sair, **Then** a tela pede confirmação.
6. **Given** um produto, **When** o admin usa "Excluir", **Then** um diálogo diz que o produto sai dos carrinhos, que os pedidos antigos não mudam e que não há como desfazer, com o foco em "Manter produto".

---

### User Story 5 - Ler as vendas (Priority: P2)

O admin vê as vendas de um período, dia a dia, e os produtos mais vendidos, e
refaz o relatório quando os números parecem errados.

**Why this priority**: é leitura; a loja funciona sem ela.

**Independent Test**: confirmar um pedido na loja, abrir Vendas, atualizar até
ele aparecer no dia de hoje e mudar o período.

**Acceptance Scenarios**:

1. **Given** o admin abre Vendas, **When** a tela carrega, **Then** mostra os últimos 30 dias até hoje, no fuso de São Paulo, com o total, os dias com venda, o melhor dia e o gráfico.
2. **Given** um período escolhido, **When** o admin recarrega a página ou compartilha o endereço, **Then** o período continua o mesmo.
3. **Given** um período de mais de 366 dias ou com o início depois do fim, **When** o admin tenta aplicar, **Then** vê o erro no campo, sem chamar o servidor.
4. **Given** a tela aberta, **When** o admin usa "Atualizar", **Then** os números são relidos, e "Lido às" mostra a hora nova.
5. **Given** "Mais vendidos", **When** aparece, **Then** diz que conta unidades desde o início da loja, sem seguir o período.
6. **Given** "Refazer relatório", **When** o admin usa, **Then** o botão fica travado até a resposta, e a tela diz quantos pedidos foram regravados, inclusive zero, e relê os números.

---

### User Story 6 - Conferir as notificações (Priority: P3)

O admin vê os e-mails de pedido por estado, abre o pedido de cada um e importa
os contatos uma vez.

**Why this priority**: é diagnóstico; nada nesta tela muda um pedido.

**Independent Test**: com o servidor de e-mail parado, mudar o status de um
pedido, esperar a falha e achá-la em Notificações, com o link para o pedido.

**Acceptance Scenarios**:

1. **Given** o admin abre Notificações, **When** a tela carrega, **Then** está em "Falhou", e cada estado mostra a sua contagem.
2. **Given** uma notificação, **When** aparece, **Then** mostra o pedido pelo código curto, o aviso (confirmado, enviado, entregue ou cancelado), as tentativas, o último erro e a data.
3. **Given** uma notificação, **When** o admin usa o código do pedido, **Then** abre o detalhe do pedido no backoffice; "Copiar número" copia o número inteiro.
4. **Given** "Importar contatos", **When** o admin usa, **Then** o texto já dizia quando usar, o botão fica travado até a resposta, e a tela diz quantos contatos entraram, inclusive zero.

---

### Edge Cases

- **Pagamento ainda não registrado:** um pedido recém-confirmado pode dar 404 na consulta do pagamento por alguns segundos (§5.5). Na lista e no detalhe ele aparece como processando, e o envio fica bloqueado.
- **Serviço de pagamento fora:** a coluna de pagamento e o bloco de pagamento mostram "Indisponível", e o envio fica bloqueado com a explicação. O resto do pedido continua (§7.9).
- **Serviço de vendas fora:** só a tela Vendas falha, cada bloco no seu lugar; Pedidos, Produtos e Notificações continuam.
- **Serviço de notificações fora:** só a tela Notificações falha.
- **Serviço de contas fora:** a importação de contatos falha com o texto do 503 ou do 504; o resto do backoffice continua com a sessão que já existe (§7.9).
- **Refazer relatório ou importar contatos que demora:** o gateway desiste em 4,5 s com 504, mas o serviço pode continuar trabalhando (§5.6, §5.7). A tela diz que pode ainda estar rodando e sugere atualizar em instantes.
- **Produto excluído em outra aba:** abrir a edição dá "Página não encontrada"; salvar uma edição já aberta diz que o produto foi excluído e oferece voltar à lista.
- **Dois admins editando o mesmo produto:** a última gravação vence (§5.2). O risco é aceito.
- **Cancelamento que tira venda de um dia passado:** os números de Vendas mudam para trás (§5.6). O texto da tela avisa que pedidos recentes e cancelamentos levam alguns segundos para aparecer.
- **Notificações em fila durante o envio:** paginar "Na fila" enquanto os e-mails saem pode pular ou repetir linhas (§9.9, item 55). O risco é aceito.
- **Último erro numa notificação já enviada:** é histórico, não erro atual; a coluna só aparece em "Falhou" e "Na fila".
- **Papel trocado depois do login:** a API pode responder 403 a um token antigo com ADMIN. A tela mostra o aviso de sem acesso no bloco que falhou, sem derrubar a sessão.
- **Sessão que acaba no meio do uso:** como na loja, Entrar com aviso e volta ao mesmo endereço. O que estava digitado num formulário de produto se perde.

## Requirements *(mandatory)*

### Functional Requirements

**Acesso e navegação**

- **FR-001**: As telas do backoffice DEVEM existir só para quem tem o papel ADMIN, e o código delas DEVE ser carregado sob demanda: visitante e cliente NÃO DEVEM baixá-lo.
- **FR-002**: Visitante que abre um endereço do backoffice DEVE ir a Entrar com aviso e voltar ao mesmo endereço depois do login. Cliente conectado DEVE ver "Esta área é só para administradores" com "Voltar à loja".
- **FR-003**: Depois do login, o admin DEVE ir à lista de pedidos do backoffice. Isso substitui a frase final da spec 001, FR-042 ("Até a spec 002 existir, vai ao catálogo").
- **FR-004**: O backoffice DEVE ter uma barra lateral azul-marinho com Pedidos, Produtos, Vendas e Notificações, mais "Ver loja", o tema e Sair. Na loja, o topo DEVE mostrar ao admin um caminho de volta ao backoffice.
- **FR-005**: Um 403 numa chamada do backoffice DEVE mostrar o aviso de sem acesso no bloco que falhou, sem encerrar a sessão (§9.9, item 51).

**Pedidos**

- **FR-006**: A lista de pedidos DEVE mostrar todos os pedidos em páginas de 20, dos mais novos para os mais antigos, com código curto, data, status, pagamento, total e a ação da linha. DEVE permitir ordenar também por status. A lista NÃO DEVE prometer filtro nem cliente, que a API não tem (§5.4).
- **FR-007**: O pagamento DEVE ser consultado só para os pedidos confirmados da página, uma consulta por pedido. Os demais status NÃO DEVEM gerar consulta.
- **FR-008**: "Marcar enviado" DEVE ficar ativo só em pedido confirmado com pagamento aprovado. Nos outros casos de pedido confirmado, DEVE ficar desativado com uma linha que diz por quê: "Liberado quando o pagamento for aprovado" (processando), "Pagamento não aprovado" (recusado ou com falha) e "Pagamento indisponível agora" (serviço fora). "Marcar entregue" DEVE aparecer só em pedido enviado.
- **FR-009**: Cada pedido DEVE ter um detalhe no backoffice com o número inteiro e "Copiar número", a data, as etapas, os itens com o preço congelado, o total, o bloco de pagamento e as ações. O bloco de pagamento DEVE seguir a consulta da loja (spec 001, FR-025), com textos para o admin, não para o cliente:
  - aprovado: "Aprovado", com a referência do gateway;
  - recusado: "Recusado: {motivo traduzido}. Nada foi cobrado.";
  - com falha: "Falhou. A cobrança pode ter acontecido: confira no gateway de pagamento antes de cancelar.";
  - processando, sem resposta e indisponível: os mesmos da loja.
- **FR-010**: O detalhe DEVE oferecer "Cancelar pedido" em pedido pendente e em pedido confirmado, sempre com diálogo de confirmação, com o foco inicial em "Manter pedido". O diálogo DEVE dizer que nada foi cobrado quando o pedido está pendente ou o pagamento foi recusado; nos outros casos, DEVE dizer que, se houve cobrança, o valor não volta sozinho e o estorno é feito fora do OrderFlow (§5.4).
- **FR-011**: O backoffice NÃO DEVE oferecer "Confirmar" pedido: confirmar inicia a cobrança do cliente, e a decisão é dele.
- **FR-012**: Depois de 409, 503, 504 ou erro de rede numa ação sobre pedido, a tela DEVE reler o pedido e dizer o que encontrou, sem repetir a ação: se a ação já tinha acontecido, "Este pedido já tinha sido {enviado, entregue, cancelado}"; se o pedido mudou para outro status, "O pedido mudou enquanto você agia. Agora está {status}."; se nada mudou, "A ação não chegou. O pedido continua {status}. Tente de novo."
- **FR-013**: A lista e o detalhe DEVEM ser relidos quando a janela volta ao foco.

**Produtos**

- **FR-014**: A lista de produtos DEVE mostrar os produtos em páginas de 20, dos mais novos para os mais antigos, com nome, preço, data da última alteração, "Editar" e "Excluir", e um botão "Novo produto".
- **FR-015**: Novo produto e Editar DEVEM usar o mesmo formulário, numa página própria, com nome (obrigatório, até 150 caracteres), descrição (opcional, até 1000, com contador) e preço (maior que zero, até duas casas, com mensagem própria para zero e para vazio). Os erros DEVEM aparecer todos juntos, em português (§8). O preço DEVE aceitar vírgula como separador decimal.
- **FR-016**: Salvar DEVE enviar os três campos juntos, porque a edição substitui o produto inteiro (§5.2). Espaços no começo e no fim do nome e da descrição DEVEM ser tirados antes do envio, porque a API não os tira.
- **FR-017**: Sair do formulário com alterações não salvas, pela navegação do app ou fechando a aba, DEVE pedir confirmação.
- **FR-018**: "Excluir" DEVE abrir um diálogo que diz que o produto sai dos carrinhos em que está, que os pedidos antigos não mudam e que não há como desfazer, com o foco inicial em "Manter produto" (§5.2).

**Vendas**

- **FR-019**: Vendas DEVE abrir nos últimos 30 dias até hoje, com "hoje" calculado no fuso de São Paulo. O período DEVE ficar no endereço da página.
- **FR-020**: O período DEVE ser validado antes da chamada: início e fim obrigatórios, início até o fim e no máximo 366 dias contando os dois extremos (§5.6).
- **FR-021**: A tela DEVE mostrar o total do período, os dias com venda, o melhor dia (data e valor) e um gráfico com uma barra por dia, inclusive os dias sem venda, seguindo o README (seção "Identidade visual", gráfico de vendas). As setas do teclado DEVEM percorrer os dias do gráfico.
- **FR-022**: "Mais vendidos" DEVE mostrar os 10 produtos com mais unidades vendidas desde o início da loja, com o nome da época da compra, e dizer que não segue o período escolhido (§9.9, item 52).
- **FR-023**: A tela DEVE mostrar "Lido às" com a hora da última leitura e "Atualizar", que relê o período e os mais vendidos. Um texto DEVE avisar que pedidos recentes e cancelamentos levam alguns segundos para aparecer e que cancelamentos podem mudar dias passados.
- **FR-024**: "Refazer relatório" DEVE vir com a explicação de quando usar, ficar travado até a resposta, dizer quantos pedidos foram regravados (zero é sucesso) e reler os números. 504 DEVE virar "Pode ainda estar rodando. Atualize em instantes."; 503 DEVE dizer que o serviço de pedidos não respondeu e que nada se perdeu (§9.9, item 54).

**Notificações**

- **FR-025**: Notificações DEVE ter um botão por estado (Falhou, Na fila, Enviada, Sem destinatário, Substituída), cada um com a sua contagem, e abrir em Falhou. O estado escolhido DEVE ficar no endereço da página.
- **FR-026**: A tabela DEVE mostrar, em páginas de 20, o pedido pelo código curto com link para o detalhe no backoffice e "Copiar número", o aviso traduzido, as tentativas e a data. O último erro DEVE aparecer só em Falhou e Na fila, como o serviço de e-mail o registrou, em fonte mono, como no mockup: é diagnóstico para o admin e a única exceção à regra de texto em português (FR-028). A tela NÃO DEVE oferecer ação sobre uma notificação (§5.7).
- **FR-027**: "Importar contatos" DEVE vir com a explicação de quando usar (uma vez, ao começar a operar; só ajuda e-mails ainda na fila, §2.4), ficar travado até a resposta, dizer quantos contatos entraram (zero é sucesso) e reler as contagens. 503 e 504 seguem a regra do FR-024.

**Estados de tela, aparência e celular**

- **FR-028**: O backoffice DEVE seguir os estados de tela da loja (spec 001, FR-031 a FR-037): esqueleto depois de 300 ms, erro no bloco que falhou, uma repetição de leitura depois de 1 s, faixa de sem conexão, "Página não encontrada", texto em português para todo erro e toast só para ação que deu certo.
- **FR-029**: O backoffice DEVE seguir a identidade e o modo escuro da loja, com a barra lateral azul-marinho, tabelas densas e botões de linha de 36px (README, seção "Identidade visual").
- **FR-030**: Abaixo de 1024px, a barra lateral DEVE virar o Menu do topo. Até 639px, cada linha de tabela DEVE virar um card, com botões de 44px, e o gráfico de vendas DEVE rolar de lado, aberto no dia mais recente (README, seção "Celular").
- **FR-031**: Todo botão desativado DEVE ter, perto dele, uma linha que diz por quê.
- **FR-032**: Todo o backoffice DEVE ser usável só com teclado, com foco visível, diálogos que prendem o foco e cumprir WCAG 2.2 nível AA.

### Key Entities

- **Pedido, visto pelo admin**: o mesmo da loja (número, status, itens congelados, total, datas), de qualquer cliente, sem dizer quem é o cliente.
- **Pagamento**: um por pedido confirmado; processando, aprovado, recusado ou com falha. Decide se o envio é liberado.
- **Produto**: nome, descrição opcional e preço; criado, substituído inteiro na edição e excluído sem volta.
- **Venda do dia**: data no fuso de São Paulo e total das vendas confirmadas naquele dia; muda para trás com cancelamentos.
- **Mais vendido**: produto (nome da época da compra) e unidades desde o início.
- **Notificação**: o e-mail de uma mudança de status de um pedido; estado, tentativas, último erro e data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Num teste ponta a ponta contra o backend local, o admin cria um produto e o vê na loja, muda o preço e vê o preço novo, e o exclui e ele some.
- **SC-002**: Num teste ponta a ponta contra o backend local, um pedido pago é marcado enviado e entregue pelo backoffice, e os dois e-mails chegam ao Mailpit.
- **SC-003**: Com mocks, "Marcar enviado" nunca fica ativo para pedido confirmado sem pagamento aprovado: processando, 404 do pagamento, recusado, com falha e 503.
- **SC-004**: Um visitante e um cliente navegando pela loja não baixam nenhum arquivo de código do backoffice.
- **SC-005**: Criar um produto e marcar um pedido enviado são feitos do começo ao fim só com teclado, e a verificação automática de acessibilidade não acusa violação séria ou crítica em nenhuma tela do backoffice, nos dois temas.
- **SC-006**: A 360px de largura, nenhuma tela do backoffice rola na horizontal, exceto o gráfico de vendas, que rola dentro do próprio bloco.
- **SC-007**: Com o serviço de vendas parado, Pedidos, Produtos e Notificações abrem; com o serviço de pagamento parado, Pedidos abre e só o pagamento aparece indisponível.

## Assumptions

- O backend roda pelo Compose completo, como na spec 001, e cria o admin na primeira subida (`admin@orderflow.local`, §2.3).
- A base da spec 001 está pronta e é reusada sem mudança de comportamento: sessão, cliente HTTP, estados de tela, tema, toasts, blocos de pedido e de pagamento.
- TanStack Table, react-day-picker e Recharts entram como dependências, como o README já registra.
- Localmente todo pagamento sai aprovado (§9.8, item 50); os outros casos do envio bloqueado são exercitados com mocks.
- A importação de contatos já foi feita ou será feita uma vez pelo admin (§2.4); o backoffice não a dispara sozinho.
- Interface só em português do Brasil, valores em reais e datas no fuso de São Paulo.
- A regra de que o admin lê o pagamento de qualquer pedido vem só do código do backend, sem teste (§11, item 33). A primeira tarefa do plano confere com a stack no ar. Se faltar, o backend é corrigido no repositório dele, como na spec 001 com o CORS; sem isso, nenhum pedido poderia ser enviado (FR-008).

## Builder Decisions

Decididas na escrita desta spec, sem pergunta ao dono do produto. O plano pode
rever.

- `/admin` abre em Pedidos, a tela de trabalho do dia a dia.
- 20 itens por página em todas as listas do backoffice, o padrão da API.
- Pedidos ordenam por "Mais novos" (padrão) ou "Por status".
- O admin não confirma pedidos (FR-011).
- Novo produto e Editar numa página própria, porque a descrição de 1000 caracteres não cabe bem num diálogo; salvar volta à lista com um aviso.
- Nome e descrição aparados antes do envio; preço com vírgula (FR-015, FR-016).
- Vendas abre nos últimos 30 dias; "Mais vendidos" mostra 10.
- O código do pedido em Notificações leva ao detalhe do pedido no backoffice.
- O último erro de uma notificação aparece só em Falhou e Na fila, cru, como no mockup (FR-026).
- Textos do bloco de pagamento do admin, do envio bloqueado e da releitura depois de uma ação (FR-008, FR-009, FR-012), que os mockups não cobrem.
- Listas vazias: "Nenhum pedido ainda", "Nenhum produto ainda" com "Novo produto", e "Nenhuma notificação em {estado}". Um período sem vendas mostra zeros, sem tela vazia.
