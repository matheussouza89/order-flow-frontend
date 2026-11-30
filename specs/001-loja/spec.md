# Feature Specification: Loja

**Feature Branch**: `001-loja`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Frontend da loja do OrderFlow: vitrine pública, conta, carrinho, compra em dois passos e acompanhamento do pedido e do pagamento, sobre a API do backend. Inclui a base que o backoffice (spec 002) vai reusar: sessão, design system, tema e estados de tela."

## Context

O OrderFlow é um projeto de portfólio feito para aprender. O backend já existe
(microsserviços atrás de um gateway) e está descrito em
[`docs/backend-reference.md`](../../docs/backend-reference.md), citado aqui
como §N. O README registra cada decisão de stack, design e produto com o
porquê; esta spec junta o que a loja precisa fazer, sem repetir o README.

- **Objetivo:** um cliente consegue, sozinho, do catálogo ao pagamento
  aprovado, e quem avalia o portfólio vê decisões tomadas para este backend,
  não um modelo genérico.
- **Não objetivos:** backoffice (spec 002), "comprar agora" sem carrinho,
  busca, imagens de produto, notificações na tela, CI e deploy (definidos no
  plano).
- **Antiobjetivos:** o projeto falha, mesmo funcionando, se:
  - deslogar o cliente sem motivo, como duas abas renovando a sessão juntas;
  - criar pedido duplicado ou levar o cliente a repetir algo que já aconteceu;
  - mostrar erro técnico em inglês, vindo cru da API;
  - parecer "mais um site shadcn", sem a identidade do README;
  - pular ou piscar a tela enquanto carrega.

## Clarifications

### Session 2026-11-20

- Q: A compra confirma direto ao finalizar? → A: Não. Finalizar cria o pedido pendente e abre uma revisão com "Confirmar compra" e "Cancelar pedido". A revisão avisa se algum preço mudou.
- Q: Visitante monta carrinho sem conta? → A: Não. "Adicionar ao carrinho" sem sessão leva ao login ou ao cadastro e, na volta, adiciona o item.
- Q: Até quando o cliente cancela? → A: Só enquanto o pedido está pendente. Depois de confirmado, só o admin cancela, porque cancelar não estorna.
- Q: Com que frequência a tela consulta o pagamento? → A: A cada 1 s nos primeiros 15 s, depois a cada 3 s até 60 s. No teto, para e oferece "Verificar de novo".
- Q: Quando o status do pedido é atualizado? → A: Ao abrir a tela e quando a janela volta ao foco, sem consulta contínua.
- Q: "Comprar agora" sem carrinho entra? → A: Não nesta versão.
- Q: Modo escuro? → A: Sim, paleta "cianotipia". Segue o sistema, com escolha manual entre Sistema, Claro e Escuro.
- Q: O que a tela mostra enquanto carrega? → A: Nada nos primeiros 300 ms; depois, um esqueleto com a forma da tela.
- Q: Onde aparece um erro de leitura? → A: No bloco que falhou. Só ocupa a tela quando falha o dado principal.
- Q: Leitura que falha tenta de novo sozinha? → A: Uma vez, depois de 1 s. Ações nunca repetem sozinhas.
- Q: E quando uma ação falha sem resposta clara (503, 504, rede)? → A: A tela relê o dado e diz o que encontrou.
- Q: E sem conexão com o servidor? → A: Uma faixa só, abaixo do topo, que some quando o servidor volta.
- Q: E endereço, pedido ou produto que não existe? → A: Uma tela genérica, "Página não encontrada".
- Q: E a sessão que acabou? → A: Entrar com um aviso e, depois do login, volta à mesma tela.
- Q: Catálogo no celular? → A: Uma coluna, com o card deitado.
- Q: Navegação no celular? → A: Carrinho e Menu no topo.
- Q: Total e botão principal no celular? → A: Barra fixa no rodapé do carrinho e da revisão.

### Session 2026-11-23

- Q: Quantas specs para o frontend? → A: Duas: esta (loja e base) e a 002 (backoffice), no formato do backend.
- Q: Como a loja trata um admin conectado, se para ele a API devolve os pedidos de todos os clientes? → A: Depois do login, o admin vai ao backoffice. Na loja, vê o catálogo, sem carrinho nem Meus pedidos.
- Q: Qual o próximo passo do cliente com pagamento recusado ou com falha? → A: Recusado: nada foi cobrado, então o pedido pode ser cancelado. Falhou: sem cancelar, porque a cobrança pode ter acontecido; o texto pede para conferir o extrato.
- Q: E se os erros do próprio gateway chegarem sem cabeçalho de CORS? → A: A primeira tarefa do plano confere. Se faltar, o gateway do backend é corrigido.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o catálogo e o produto (Priority: P1)

Um visitante, sem conta, vê os produtos em páginas, com nome, descrição e
preço, muda a ordenação e abre o detalhe de um produto.

**Why this priority**: é a porta de entrada e a única parte pública. Sozinha,
já mostra o que a loja vende.

**Independent Test**: abrir a loja sem login, trocar a ordenação e a página e
abrir um produto.

**Acceptance Scenarios**:

1. **Given** um visitante sem conta, **When** abre a loja, **Then** vê a primeira página do catálogo, dos mais novos para os mais antigos.
2. **Given** o catálogo na página 3, **When** escolhe "Menor preço", **Then** a lista se reordena e volta à página 1.
3. **Given** um produto sem descrição, **When** aparece no catálogo, **Then** o card tem a mesma altura dos outros.
4. **Given** um produto, **When** o visitante abre o detalhe, **Then** vê a descrição inteira, o preço, a quantidade e "Adicionar ao carrinho".

---

### User Story 2 - Criar conta, entrar e sair (Priority: P1)

O visitante cria uma conta ou entra, continua conectado ao recarregar e em
outras abas, e sai quando quiser.

**Why this priority**: carrinho e pedidos exigem conta.

**Independent Test**: cadastrar, recarregar a página, abrir uma segunda aba,
deixar a sessão renovar e sair.

**Acceptance Scenarios**:

1. **Given** um cadastro válido, **When** o visitante envia, **Then** entra na conta sem digitar a senha de novo e volta para onde estava.
2. **Given** um cadastro com mais de um erro, **When** envia, **Then** vê todos os erros juntos, em português, cada um junto do seu campo.
3. **Given** e-mail ou senha errados, **When** tenta entrar, **Then** vê um aviso só, sem dizer qual dos dois errou.
4. **Given** um cliente conectado, **When** recarrega a página ou abre outra aba, **Then** continua conectado, sem pedir a senha.
5. **Given** duas abas abertas, **When** a sessão é renovada, **Then** nenhuma das abas é desconectada.
6. **Given** um cliente conectado, **When** sai, **Then** a sessão termina em todas as abas deste navegador; outros aparelhos continuam conectados.

---

### User Story 3 - Montar o carrinho (Priority: P1)

O cliente adiciona produtos, muda quantidades, remove itens e vê o total.

**Why this priority**: sem carrinho não há compra; é o único caminho de
compra desta versão.

**Independent Test**: adicionar dois produtos, mudar a quantidade de um,
remover o outro e conferir o total.

**Acceptance Scenarios**:

1. **Given** um visitante sem conta, **When** clica em "Adicionar ao carrinho", **Then** vai para Entrar com um aviso do que vai acontecer e, depois de entrar ou se cadastrar, o item está no carrinho.
2. **Given** um cliente conectado, **When** adiciona um produto, **Then** vê "Adicionado ao carrinho" com "Ver carrinho", e a contagem do topo aumenta.
3. **Given** um item no carrinho, **When** muda a quantidade ou remove o item, **Then** o subtotal e o total se atualizam; o − fica desativado na quantidade 1.
4. **Given** um carrinho vazio, **When** o cliente o abre, **Then** vê que está vazio e um caminho para o catálogo.
5. **Given** um item cujo produto saiu do catálogo, **When** o cliente finaliza, **Then** a loja tira o item, avisa quantos itens saíram e espera o cliente finalizar de novo.

---

### User Story 4 - Finalizar e confirmar a compra (Priority: P1)

O cliente finaliza o carrinho, revisa o pedido pendente com o total congelado
e confirma ou cancela.

**Why this priority**: é a compra. Fecha o fluxo principal da loja.

**Independent Test**: finalizar um carrinho, confirmar na revisão e chegar ao
pedido com o pagamento em andamento; repetir cancelando na revisão.

**Acceptance Scenarios**:

1. **Given** um carrinho com itens, **When** o cliente finaliza, **Then** vê a revisão do pedido pendente, com o total congelado e "Nada foi cobrado ainda".
2. **Given** um preço que mudou entre o carrinho e o pedido, **When** a revisão abre, **Then** avisa a mudança e mostra o preço antigo riscado.
3. **Given** a revisão, **When** o cliente confirma, **Then** vai para o pedido, com o pagamento em andamento.
4. **Given** a revisão, **When** o cliente cancela, **Then** o pedido fica cancelado, e nada é cobrado.
5. **Given** a confirmação sem resposta clara (503, 504 ou rede), **When** a tela relê o pedido, **Then** diz se ele continua pendente, com "Confirmar compra" de volta, ou se já foi confirmado.
6. **Given** o finalizar sem resposta clara, **When** o cliente tenta de novo sem mudar o carrinho, **Then** recebe o mesmo pedido, sem duplicar.

---

### User Story 5 - Acompanhar o pedido e o pagamento (Priority: P2)

O cliente vê o andamento do pedido, os itens com o preço congelado e o
resultado do pagamento, que se atualiza sozinho.

**Why this priority**: dá retorno depois da compra, mas depende de a compra
existir.

**Independent Test**: confirmar um pedido e ver o pagamento passar de
"Processando" a "Aprovado" sem recarregar; com mocks, ver recusado, falhou,
indisponível e sem resposta.

**Acceptance Scenarios**:

1. **Given** um pedido confirmado, **When** o cliente o abre, **Then** vê "Processando", que se atualiza sozinho até aprovado, recusado ou falhou.
2. **Given** 60 s sem resultado, **When** o teto chega, **Then** a consulta para e a tela mostra "Sem resposta ainda" com "Verificar de novo".
3. **Given** um pagamento recusado, **When** aparece, **Then** o motivo vem traduzido para o português; **Given** um pagamento que falhou, **Then** o texto não promete que não houve cobrança.
4. **Given** o serviço de pagamento fora, **When** o pedido abre, **Then** só o bloco de pagamento fica indisponível, com "Tentar de novo".
5. **Given** o admin mudou o status em outra aba, **When** o cliente volta à janela do pedido, **Then** vê o status novo.
6. **Given** um pedido confirmado com pagamento processando, aprovado ou com falha, **When** o cliente o abre, **Then** não há "Cancelar pedido", e uma linha explica por quê.
7. **Given** um pedido confirmado com pagamento recusado, **When** o cliente o abre, **Then** vê "Cancelar pedido", porque nada foi cobrado, e ao cancelar o pedido fica cancelado.
8. **Given** um pedido, **When** o cliente usa "Copiar número", **Then** o número inteiro vai para a área de transferência, e um aviso confirma.

---

### User Story 6 - Ver meus pedidos (Priority: P2)

O cliente vê a lista dos seus pedidos, do mais novo para o mais antigo, e abre
qualquer um.

**Why this priority**: é como o cliente volta a um pedido depois de fechar a
tela.

**Independent Test**: com três pedidos em status diferentes, abrir a lista,
paginar e abrir cada um.

**Acceptance Scenarios**:

1. **Given** um cliente com pedidos, **When** abre Meus pedidos, **Then** vê código, data, itens resumidos, status e total de cada um.
2. **Given** um pedido pendente na lista, **When** o cliente o abre, **Then** vai para a revisão, com "Confirmar compra" e "Cancelar pedido".
3. **Given** um cliente sem pedidos, **When** abre Meus pedidos, **Then** vê que ainda não há pedidos e um caminho para o catálogo.

---

### User Story 7 - Manter a conta (Priority: P3)

O cliente troca o nome, o e-mail ou a senha, um de cada vez.

**Why this priority**: útil, mas fora do caminho da compra.

**Independent Test**: trocar o nome, depois o e-mail, depois a senha, e entrar
com o e-mail e a senha novos.

**Acceptance Scenarios**:

1. **Given** a tela Conta, **When** o cliente salva só o nome, **Then** só o nome muda, e um aviso confirma.
2. **Given** a troca de e-mail, **When** o cliente salva, **Then** o texto já avisava que vale na hora, para o próximo login e para os avisos de pedido.
3. **Given** a troca de senha, **When** o cliente salva, **Then** o texto já avisava que aparelhos conectados continuam conectados.

---

### Edge Cases

- **Um serviço fora, o resto funcionando:** com o catálogo fora, Meus pedidos e Pedido continuam abrindo (§7.9). A falha fica no bloco ou na tela que depende do serviço.
- **Servidor inteiro fora:** uma faixa abaixo do topo diz que não há conexão e some quando o servidor volta; as telas leem de novo o que falhou.
- **Serviço de contas fora:** a sessão não cai; 503 ou 504 na renovação não é sessão perdida (§4.5). Entrar, cadastrar e Conta mostram o erro no lugar.
- **Sessão que acaba no meio do uso:** a pessoa vai para Entrar com um aviso e volta à mesma tela depois. O que estava digitado num formulário se perde.
- **Pedido de outra conta ou inexistente:** "Página não encontrada" (§9.3, item 17).
- **Pagamento que nunca termina:** o teto de 60 s para a consulta; "Verificar de novo" recomeça.
- **Pedido cancelado:** o bloco de pagamento trata a ausência de pagamento como "sem pagamento", não como erro (§9.8, item 47).
- **Clique duplo em ação:** o botão fica desativado durante o envio; nenhuma ação sai duas vezes.
- **Pedido abandonado na revisão:** fica pendente e aparece em Meus pedidos, de onde a revisão reabre.
- **Produto de pedido antigo que saiu do catálogo:** o item continua no pedido, sem link para o produto (§9.7, item 45).
- **Admin conectado na loja:** para ele, a API devolve os pedidos de todos os clientes (§5.4). Por isso o admin não tem carrinho nem Meus pedidos na loja.
- **Finalizar sem resposta clara depois de recarregar:** a trava do carrinho se perde. Se o pedido tinha sido criado, editar e finalizar de novo devolve o pedido antigo e apaga o carrinho editado (§5.3). O pedido antigo aparece na revisão e pode ser cancelado; o risco é aceito.

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo**

- **FR-001**: A loja DEVE mostrar o catálogo em páginas, sem exigir conta, com nome, descrição de até duas linhas e preço de cada produto.
- **FR-002**: A loja DEVE oferecer só as ordenações que a API aceita: mais novos (padrão), menor preço, maior preço e nome de A a Z. Trocar a ordenação DEVE voltar à primeira página.
- **FR-003**: Cada produto DEVE ter uma página de detalhe com a descrição inteira, o preço, a quantidade e "Adicionar ao carrinho".
- **FR-004**: No lugar da foto, que a API não tem, cada produto DEVE ser representado pelo quadro quadriculado descrito no README (seção "Identidade visual").

**Conta e sessão**

- **FR-005**: A loja DEVE permitir criar conta com nome, e-mail e senha, mostrando todos os erros de validação juntos, em português. Depois do cadastro, DEVE entrar na conta sem pedir a senha de novo.
- **FR-006**: A loja DEVE permitir entrar com e-mail e senha. Erro de credencial DEVE ser um aviso único, sem dizer qual campo errou.
- **FR-007**: A sessão DEVE sobreviver a recarregar a página e valer em todas as abas do navegador.
- **FR-008**: Duas ou mais abas NÃO DEVEM desconectar o cliente ao renovar a sessão ao mesmo tempo (§4.5).
- **FR-009**: 503 na renovação de sessão DEVE manter a sessão: o serviço de contas não recebeu o pedido, e a renovação pode ser tentada de novo depois. Depois de 504, tempo esgotado ou erro de rede, a renovação NÃO DEVE ser repetida na hora; todas as abas DEVEM ficar sabendo, e só a próxima necessidade, pelo menos 5 s depois, tenta uma vez com o mesmo token. Se o primeiro envio já tinha girado o token, o novo se perdeu e a sessão já acabou: o 401 leva a Entrar. Se não tinha, a sessão continua. Isso se afasta de propósito da letra do §4.5, item 3: repetir depois de esperar não piora nenhum dos dois casos.
- **FR-010**: Sair DEVE encerrar a sessão em todas as abas deste navegador.
- **FR-011**: Quando a sessão acabar, a loja DEVE levar a Entrar com o aviso "Sua sessão terminou" e, depois do login, voltar à tela em que a pessoa estava.

**Carrinho**

- **FR-012**: "Adicionar ao carrinho" sem sessão DEVE levar a Entrar ou Criar conta e, depois, adicionar o item pedido, na quantidade pedida.
- **FR-013**: O carrinho DEVE permitir mudar a quantidade (mínimo 1) e remover itens, mostrando subtotal por item e o total devolvido pelo servidor.
- **FR-014**: Mudar a quantidade NÃO DEVE somar quantidades por engano: o valor mostrado é o valor gravado (§9.6, item 31).
- **FR-015**: Quando finalizar esbarrar em item cujo produto saiu do catálogo, a loja DEVE tirar esses itens, avisar quantos saíram e esperar o cliente finalizar de novo (§9.6, item 33). A API só devolve os ids desses itens, sem o nome, e eles já não aparecem na leitura do carrinho.
- **FR-016**: O topo DEVE mostrar a quantidade de itens do carrinho.

**Compra**

- **FR-017**: Finalizar DEVE criar o pedido pendente e abrir a revisão, sem cobrar.
- **FR-018**: A revisão DEVE mostrar itens, preços e total congelados e oferecer "Confirmar compra" e "Cancelar pedido". Se algum preço mudou desde o carrinho, DEVE avisar item a item, com o preço antigo riscado, e dizer a diferença no total. Para isso, os preços do carrinho DEVEM ser guardados no navegador ao finalizar, por pedido, até o pedido sair de pendente ou por 7 dias, para que o aviso apareça também ao recarregar ou ao reabrir pela lista. Em outro aparelho, não há aviso.
- **FR-019**: Depois de finalizar sem resposta clara (503 de pedidos, 504 ou erro de rede), o carrinho DEVE ficar travado para edição e oferecer "Tentar de novo", que repete o finalizar e recebe o mesmo pedido (§5.3, §9.6, item 37). Se o carrinho já não existir, a loja DEVE abrir a revisão do pedido pendente mais novo do cliente criado depois do clique. A trava vale nesta aba até a resposta; recarregar a solta (ver Edge Cases).
- **FR-020**: O cliente DEVE poder cancelar pedidos pendentes e pedidos confirmados com pagamento recusado, em que nada foi cobrado. Pedido confirmado com pagamento processando, aprovado ou com falha NÃO DEVE oferecer cancelamento.
- **FR-021**: Toda ação (finalizar, confirmar, cancelar, salvar) DEVE ficar desativada enquanto está em envio e NÃO DEVE ser repetida automaticamente.
- **FR-022**: Depois de 503, 504 ou erro de rede numa ação, a loja DEVE reler o dado e dizer o que encontrou, em vez de só pedir para tentar de novo.

**Pedido e pagamento**

- **FR-023**: Pedidos DEVEM aparecer pelo código curto (os 8 primeiros caracteres do número) em toda a loja; o detalhe DEVE mostrar o número inteiro e "Copiar número".
- **FR-024**: O pedido DEVE mostrar as etapas Pendente, Confirmado, Enviado e Entregue, os itens com o preço congelado e o total.
- **FR-025**: O pagamento de um pedido confirmado DEVE ser consultado a cada 1 s nos primeiros 15 s e a cada 3 s até 60 s, parando ao chegar em aprovado, recusado ou falhou. No teto, DEVE mostrar "Sem resposta ainda" com "Verificar de novo", que recomeça o ciclo.
- **FR-026**: O motivo de recusa DEVE aparecer traduzido, com texto padrão para códigos desconhecidos. O motivo de falha NÃO DEVE aparecer, e o texto de falha NÃO DEVE prometer que não houve cobrança (§9.8).
- **FR-027**: O pedido DEVE ser relido ao abrir a tela e quando a janela volta ao foco.

**Meus pedidos e Conta**

- **FR-028**: Meus pedidos DEVE listar os pedidos do cliente em páginas, do mais novo para o mais antigo, com código, data, itens resumidos, status e total. A lista NÃO DEVE mostrar o pagamento, que custaria uma consulta por pedido.
- **FR-029**: Abrir um pedido pendente DEVE levar à revisão; os demais abrem o pedido.
- **FR-030**: A tela Conta DEVE permitir trocar nome, e-mail e senha separadamente, cada um com seu botão, e avisar antes que o e-mail troca na hora e que a troca de senha não desconecta outros aparelhos (§9.2, item 14).

**Estados de tela**

- **FR-031**: Enquanto carrega, a tela NÃO DEVE mostrar nada nos primeiros 300 ms; depois, DEVE mostrar um esqueleto com a forma da tela. Ao trocar de página, os dados antigos DEVEM ficar visíveis, esmaecidos, até os novos chegarem.
- **FR-032**: Leitura que falhar com 503, 504 ou erro de rede DEVE ser repetida uma vez, depois de 1 s, antes de mostrar o erro.
- **FR-033**: O erro de leitura DEVE aparecer no bloco que falhou, com "Tentar de novo". Só quando falhar o dado principal da tela o erro DEVE ocupar a área da tela, mantendo topo e menu.
- **FR-034**: Erro de rede DEVE abrir uma faixa única abaixo do topo, que confere o servidor a cada 10 s e some quando ele volta.
- **FR-035**: Endereço, pedido ou produto inexistente DEVE mostrar "Página não encontrada", com "Ir para o catálogo".
- **FR-036**: Nenhuma mensagem vinda da API DEVE aparecer crua: cada erro conhecido tem texto em português, e o desconhecido tem um texto padrão (§9.3, item 15).
- **FR-037**: Toast DEVE ser usado só para confirmar ação que deu certo; erro NÃO DEVE ir para toast.

**Aparência, tema e celular**

- **FR-038**: A loja DEVE seguir a identidade, os tokens, a tipografia, os botões, o foco e o movimento descritos no README (seções "Identidade visual" e "Modo escuro").
- **FR-039**: A loja DEVE seguir o tema do sistema e permitir escolher Sistema, Claro ou Escuro; a escolha DEVE persistir no navegador, e a página NÃO DEVE abrir no tema errado e trocar em seguida.
- **FR-040**: Até 639px de largura, a loja DEVE usar o layout de celular descrito no README (seção "Celular"): catálogo em uma coluna, Carrinho e Menu no topo, e barra fixa com total e botão principal no carrinho e na revisão.
- **FR-041**: Toda a loja DEVE ser usável só com teclado, com foco visível, e cumprir WCAG 2.2 nível AA.

**Admin na loja**

- **FR-042**: Um admin conectado NÃO DEVE ter carrinho nem Meus pedidos na loja: "Adicionar ao carrinho", Carrinho e Meus pedidos não aparecem para ele, e essas rotas o levam ao backoffice. Depois do login, o admin DEVE ir ao backoffice. Até a spec 002 existir, vai ao catálogo.

### Key Entities

- **Produto**: nome, descrição opcional (até 1000 caracteres) e preço vivo. Sem imagem, estoque ou categoria.
- **Carrinho**: um por cliente, no servidor, com itens (produto, quantidade, preço vivo) e total. Some ao finalizar ou expirar.
- **Pedido**: número (UUID), código curto (8 primeiros caracteres), status (pendente, confirmado, enviado, entregue, cancelado), itens com nome e preço congelados, total, datas de criação e de atualização.
- **Pagamento**: um por pedido confirmado; status (processando, aprovado, recusado, falhou) e motivo de recusa.
- **Sessão**: o cliente conectado (id e papel), renovada sem interação enquanto houver uso.
- **Preferência de tema**: Sistema, Claro ou Escuro, guardada no navegador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O fluxo inteiro (cadastro, carrinho, finalizar, confirmar e pagamento aprovado na tela) passa num teste ponta a ponta contra o backend local, no celular e no computador.
- **SC-002**: Em teste com duas abas e várias renovações de sessão seguidas, nenhuma aba é desconectada.
- **SC-003**: No caminho feliz local, o pagamento aprovado aparece em até 3 s depois de "Confirmar compra".
- **SC-004**: Com o catálogo parado, Meus pedidos e Pedido abrem; com o pagamento parado, o pedido abre e só o bloco de pagamento fica indisponível.
- **SC-005**: O fluxo de compra é feito do começo ao fim só com teclado, e a verificação automática de acessibilidade não acusa violação séria ou crítica em nenhuma tela, nos dois temas.
- **SC-006**: A 360px de largura, nenhuma tela da loja rola na horizontal.
- **SC-007**: Respostas em menos de 300 ms não mostram esqueleto, e nenhuma tela pula ao carregar (deslocamento de layout acumulado abaixo de 0,1).
- **SC-008**: Num celular médio com 4G simulado, o catálogo mostra os produtos em até 2,5 s.

## Assumptions

- O backend roda pelo Compose completo, com o gateway em `http://localhost:8080` e CORS liberado para `http://localhost:5173` (§2, §3.2).
- Interface só em português do Brasil, valores em reais e datas no fuso de São Paulo.
- A stack, a estrutura do código, a identidade visual, os estados de tela e o layout de celular já estão decididos no README; o `plan.md` parte deles.
- Localmente todo pagamento sai aprovado (§9.8, item 50); recusado, falhou, indisponível e sem resposta são exercitados com mocks.
- O e-mail de cada mudança de status sai pelo backend; a loja não mostra notificações.
- Não se sabe se os erros gerados pelo próprio gateway (404, 503, 504) levam cabeçalho de CORS (§11, item 20). Sem ele, o navegador vê um serviço fora como erro de rede, e a faixa "Sem conexão" abre por engano. A primeira tarefa do plano confere; se faltar, o gateway do backend é corrigido, no repositório dele.

## Builder Decisions

Decididas na escrita e na revisão desta spec, sem pergunta ao dono do produto.
O plano pode rever.

- 12 produtos por página no catálogo e 10 em Meus pedidos.
- "Sair" fica na tela Conta e no Menu do celular.
- Item que saiu do catálogo: a loja tira o item, avisa e espera o cliente finalizar de novo, sem repetir sozinha (FR-015).
- Renovação de sessão incerta: uma tentativa depois de 5 s, com todas as abas avisadas (FR-009).
- Finalizar incerto: carrinho travado nesta aba e, se o carrinho sumiu, busca do pedido pendente mais novo (FR-019).
- Aviso de preço: preços do carrinho guardados no navegador por pedido, comparação item a item e no total (FR-018).
