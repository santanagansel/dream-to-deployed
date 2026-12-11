/** `tela`: foto da tela em public/manual/<tela>.jpg, usada no manual em PDF. */
export type Topico = { titulo: string; passos: string[]; dica?: string; tela?: string };
export type Secao = { secao: string; topicos: Topico[] };

export const MANUAL: Secao[] = [
  { secao: "1. Primeiros passos", topicos: [
    { titulo: "Acesso e aprovação da conta", tela: "login", passos: [
      "Na tela de entrada, toque em Cadastrar e informe nome, e-mail e senha.",
      "Sua conta fica aguardando aprovação do administrador HortaNet.",
      "Após aprovada, entre com seu e-mail e senha. O painel mostra a data de vencimento da mensalidade.",
    ], dica: "Se aparecer 'acesso bloqueado' ou 'vencido', fale com o suporte pelo botão no fim desta página." },
    { titulo: "Painel (tela inicial)", tela: "painel", passos: [
      "Os cartões mostram o valor a receber e o que já foi recebido no mês.",
      "Entregas de hoje resume quantas entregas foram feitas no dia e o total.",
      "Use Nova Entrega para lançar uma entrega e Lançar Despesa para registrar um gasto na hora.",
      "Os atalhos levam direto a Faturas, Caixa e Histórico; abaixo ficam as últimas entregas.",
    ] },
    { titulo: "Menu lateral", tela: "menu", passos: [
      "Toque nas três linhas no canto superior para abrir o menu.",
      "Operacional: Nova Entrega, Histórico e Estoque.",
      "Financeiro: Gerar Faturas, Faturas, Recebimentos, Controle de Caixa, Despesas e Relatórios.",
      "Gestão: Cadastros (toque no + para abrir Grupos, Categorias, Produto, Escola e Contrato), Minha Marca, Minha Equipe, Vídeos e Ajuda.",
      "O botão Sair, em vermelho, encerra o acesso e volta para a tela de entrada.",
    ] },
    { titulo: "Esqueci minha senha / alterar senha", passos: [
      "Esqueceu a senha? Na tela de entrada, toque em 'Esqueci minha senha' e fale com o suporte pelo WhatsApp.",
      "O suporte cria uma senha provisória para você.",
      "Entre com a senha provisória e vá em Menu → Alterar senha.",
      "Digite a senha atual (a provisória), a nova senha e a confirmação, e toque em Salvar nova senha.",
    ] },
    { titulo: "Minha Marca (dados e logo)", tela: "marca", passos: [
      "Menu → Gestão → Minha Marca.",
      "Preencha nome da empresa, CNPJ/CPF, telefone, endereço e cidade.",
      "Toque em enviar logo e escolha a imagem (de preferência PNG com fundo branco ou transparente).",
      "Ative o envio por WhatsApp se quiser mandar cópia das entregas para as escolas.",
      "Toque em Salvar. Esses dados saem nos comprovantes, faturas, relatórios e fechamentos.",
    ] },
    { titulo: "Ordem recomendada dos cadastros", tela: "grupos", passos: [
      "Grupos de escolas: crie os grupos Municipal, Estadual, Particular ou outros que usar.",
      "Categorias de produtos: cadastre Frutas, Legumes, Verduras ou outras categorias.",
      "Produto: cadastre cada produto com categoria, unidade (KG, UN, MAÇO…), preço de venda e custo.",
      "Escola: cadastre as escolas com grupo escolar, nome e WhatsApp.",
      "Contrato: defina os produtos de cada escola com preço e quantidade contratada.",
    ] },
    { titulo: "Cadastrar produtos", tela: "produtos", passos: [
      "Menu → Cadastros → Produto.",
      "Informe nome, categoria, unidade (KG, UN, CX, MAÇO), valor de custo e valor de venda.",
      "Toque em Cadastrar. Use o lápis para corrigir e a lixeira para excluir.",
    ], dica: "Preencha o valor de custo: é ele que alimenta os relatórios de lucro." },
    { titulo: "Cadastrar escolas", tela: "escolas", passos: [
      "Menu → Cadastros → Escola.",
      "Informe nome, grupo, CNPJ, endereço, cidade e WhatsApp da escola.",
      "Toque em Cadastrar. Os dados da escola saem no comprovante e na fatura.",
    ] },
    { titulo: "Contratos por escola", tela: "contratos", passos: [
      "Menu → Cadastros → Contrato e escolha a escola.",
      "Adicione cada produto do contrato com o preço acordado e a quantidade contratada.",
      "O sistema calcula o saldo: contratado menos entregue.",
      "Na Nova Entrega, aparecem só os produtos do contrato daquela escola, já no preço do contrato.",
    ], dica: "Escola sem contrato mostra todos os produtos com o preço normal. Se passar da cota, o sistema avisa, mas não bloqueia." },
  ] },
  { secao: "2. Entregas do dia a dia", topicos: [
    { titulo: "Fazer uma nova entrega", tela: "entrega", passos: [
      "No Painel toque em Nova Entrega (ou Menu → Nova Entrega).",
      "Escolha o grupo escolar, se quiser filtrar, e a escola. Os grupos não limitam os produtos.",
      "Informe a quantidade de cada produto e adicione ao carrinho.",
      "Confira o total e toque em Salvar e imprimir.",
      "O comprovante numerado abre na tela para imprimir ou enviar.",
    ] },
    { titulo: "Imprimir comprovante (impressora térmica 80 mm)", tela: "comprovante", passos: [
      "No comprovante, toque em Imprimir.",
      "No celular, escolha a impressora térmica (Bluetooth ou rede) na janela de impressão.",
      "Ajuste o papel para 80 mm e margens 'nenhuma' na primeira vez.",
    ], dica: "No Android, instale o aplicativo/serviço de impressão da sua impressora para que ela apareça na lista." },
    { titulo: "Enviar cópia pelo WhatsApp", tela: "whatsapp", passos: [
      "Ative o WhatsApp em Minha Marca e cadastre o número da escola.",
      "No comprovante, toque em WhatsApp: o sistema abre direto a conversa oficial da escola cadastrada.",
      "A mensagem já vai preenchida com os produtos entregues, o total e o link do Portal da Escola.",
      "Confira e toque em enviar para a escola acompanhar o comprovante detalhado e o saldo do contrato.",
    ] },
    { titulo: "Histórico: consultar, reimprimir e excluir", tela: "historico", passos: [
      "Menu → Histórico. Filtre por período e escola.",
      "Toque em visualizar para ver e reimprimir o comprovante.",
      "Excluir só é permitido para entregas ainda não faturadas; o estoque volta automaticamente.",
    ] },
    { titulo: "Editar uma entrega", passos: [
      "No Histórico ou nas Últimas entregas do Painel, toque em Editar.",
      "Altere as quantidades ou retire produtos e toque em Salvar.",
      "Estoque e saldo do contrato são ajustados sozinhos. Reimprima o comprovante corrigido.",
    ], dica: "Entregas já faturadas não podem ser alteradas, para proteger a fatura emitida." },
  ] },
  { secao: "3. Estoque", topicos: [
    { titulo: "Baixa automática", passos: [
      "Cada entrega salva desconta os produtos do estoque.",
      "Editar ou excluir a entrega ajusta o estoque de volta.",
    ] },
    { titulo: "Entradas e saídas manuais", tela: "estoque", passos: [
      "Menu → Estoque → escolha o produto.",
      "Selecione Entrada (ex.: colheita, compra) ou Saída (perda, avaria).",
      "Informe quantidade e descrição e salve. Tudo fica no histórico de movimentações.",
    ] },
  ] },
  { secao: "4. Financeiro e faturamento", topicos: [
    { titulo: "Gerar faturas", tela: "gerar", passos: [
      "Menu → Financeiro → Gerar Faturas e escolha a escola.",
      "Marque os itens entregues que entrarão na fatura (pode ser só parte, até o valor pedido).",
      "Os itens não marcados ficam aguardando a próxima fatura.",
      "Confirme para criar a fatura pendente.",
    ] },
    { titulo: "Faturas: editar, PDF e imprimir", tela: "faturas", passos: [
      "Menu → Faturas. Faturas pendentes podem ser editadas (incluir ou retirar itens) ou excluídas.",
      "Toque em Gerar PDF para criar o documento A4 com logo, tabela, total e assinatura.",
      "Envie o PDF para a escola ou prefeitura.",
    ], dica: "Faturas recebidas (pagas) não podem ser excluídas. Para corrigir, desfaça o recebimento primeiro." },
    { titulo: "Recebimentos", tela: "recebimentos", passos: [
      "Menu → Recebimentos e escolha a fatura pendente.",
      "Informe a forma de pagamento (Pix, Dinheiro, Boleto…) e confirme.",
      "O valor entra automaticamente no Controle de Caixa.",
      "Se errar, use Desfazer para voltar a fatura para pendente.",
    ] },
    { titulo: "Controle de Caixa mensal", tela: "caixa", passos: [
      "Menu → Controle de Caixa. Abre no mês atual; use as setas para trocar de mês.",
      "Saldo anterior: tudo que sobrou dos meses passados.",
      "Saldo em caixa = saldo anterior + entradas − saídas do mês.",
      "Lance entradas e saídas avulsas pelo botão de novo lançamento.",
    ], dica: "Se corrigir um mês antigo, os saldos dos meses seguintes se atualizam sozinhos." },
    { titulo: "Fechamento do mês", passos: [
      "No Controle de Caixa, toque em Fechamento do mês.",
      "Confira entradas por forma de pagamento e despesas por categoria.",
      "Toque em Gerar PDF (A4) para arquivar ou Imprimir 80 mm para cupom térmico.",
    ] },
    { titulo: "Lançar despesa pelo Painel", tela: "lancar-despesa", passos: [
      "No Painel, toque em Lançar Despesa.",
      "Informe o valor, a categoria (combustível, pedágio, manutenção…) e a forma de pagamento.",
      "Se quiser, escreva uma descrição e ajuste a data.",
      "Toque em Salvar despesa: ela entra como saída no Controle de Caixa.",
    ], dica: "Lance as despesas durante a rota, na hora em que acontecem, para o caixa fechar certo." },
    { titulo: "Despesas e categorias", tela: "despesas", passos: [
      "Menu → Despesas. Crie categorias (ex.: Combustível, Sementes, Mão de obra).",
      "Lance cada despesa com valor, data e categoria; ela sai do caixa automaticamente.",
    ] },
    { titulo: "Relatórios", tela: "relatorios", passos: [
      "Menu → Relatórios e escolha o tipo (entregas por escola, produtos, saldo de contrato, fechamento etc.).",
      "Em Escolas Cadastradas escolha o grupo (municipal, estadual…) e em Produtos Cadastrados escolha a categoria.",
      "Para trocar de relatório, toque em Voltar aos relatórios.",
      "Use os atalhos Hoje, Semana, Mês ou Mês anterior, ou escolha as datas.",
      "Em Despesas, escolha Sintético (total por categoria) ou Analítico (todos os lançamentos, um por linha, com filtro de categoria).",
      "Lucro por Produto e Lucro por Escola mostram venda, custo dos produtos, lucro e margem do período; o custo vem do valor de custo do cadastro do produto.",
      "Toque em Gerar PDF ou Imprimir para o documento A4 com sua logo, ou em Excel para baixar a planilha.",
    ] },
    { titulo: "Relatórios de lucro", tela: "relatorio-lucro", passos: [
      "Em Relatórios, escolha Lucro por Produto ou Lucro por Escola.",
      "Defina o período e, se quiser, a escola.",
      "O relatório mostra total vendido, custo dos produtos, lucro e margem.",
      "Imprima, gere o PDF ou exporte para Excel.",
    ] },
  ] },
  { secao: "5. Minha Equipe e Portal da Escola", topicos: [
    { titulo: "Cadastrar funcionários", tela: "equipe", passos: [
      "Menu → Gestão → Minha Equipe.",
      "Informe nome, e-mail e senha do funcionário e salve.",
      "O funcionário entra com esse e-mail e vê os mesmos dados da sua conta.",
      "Para tirar o acesso, remova o funcionário da lista.",
    ] },
    { titulo: "Portal da Escola", tela: "portal", passos: [
      "Menu → Cadastros → Escola e toque no ícone Acesso ao Portal da Escola, na linha da escola.",
      "Informe o e-mail e uma senha (mínimo 6 caracteres) e toque em Criar acesso ao portal.",
      "Passe o e-mail e a senha ao responsável: ele entra pela mesma tela de entrada do sistema.",
      "A escola vê só os próprios dados: entregas com comprovante, faturas em aberto e pagas e o saldo do contrato.",
      "No portal, a escola escolhe o mês e pode imprimir ou gerar PDF dos documentos.",
    ], dica: "No mesmo lugar você troca a senha ou remove o acesso da escola." },
  ] },
  { secao: "6. Dicas e celular", topicos: [
    { titulo: "Instalar o HortaNet na tela do celular", tela: "ajuda", passos: [
      "Abra o HortaNet no Chrome.",
      "Toque nos três pontinhos → Adicionar à tela inicial (ou Instalar app).",
      "O ícone do HortaNet aparece junto com seus aplicativos.",
    ] },
    { titulo: "Vídeos de treinamento e downloads", passos: [
      "Menu → Vídeos de Treinamento mostra as aulas em vídeo, separadas por assunto.",
      "Em Ajuda & Manual, a aba Downloads traz os aplicativos de apoio, como o da impressora.",
      "Toque em baixar, abra o arquivo e siga as instruções de instalação.",
    ] },
    { titulo: "A tela travou ou não atualizou", passos: [
      "Puxe a tela para baixo ou toque em Recarregar no navegador.",
      "Confira se a internet está ligada.",
      "Se continuar, fale com o suporte pelo botão abaixo.",
    ] },
  ] },
];
