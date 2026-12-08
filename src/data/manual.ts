export type Topico = { titulo: string; passos: string[]; dica?: string };
export type Secao = { secao: string; topicos: Topico[] };

export const MANUAL: Secao[] = [
  { secao: "1. Primeiros passos", topicos: [
    { titulo: "Acesso e aprovação da conta", passos: [
      "Na tela de entrada, toque em Cadastrar e informe nome, e-mail e senha.",
      "Sua conta fica aguardando aprovação do administrador HortaNet.",
      "Após aprovada, entre com seu e-mail e senha. O painel mostra a data de vencimento da mensalidade.",
    ], dica: "Se aparecer 'acesso bloqueado' ou 'vencido', fale com o suporte pelo botão no fim desta página." },
    { titulo: "Esqueci minha senha / alterar senha", passos: [
      "Esqueceu a senha? Na tela de entrada, toque em 'Esqueci minha senha' e fale com o suporte pelo WhatsApp.",
      "O suporte cria uma senha provisória para você.",
      "Entre com a senha provisória e vá em Menu → Alterar senha.",
      "Digite a senha atual (a provisória), a nova senha e a confirmação, e toque em Salvar nova senha.",
    ] },
    { titulo: "Minha Marca (dados e logo)", passos: [
      "Menu → Gestão → Minha Marca.",
      "Preencha nome da empresa, CNPJ/CPF, telefone, endereço e cidade.",
      "Toque em enviar logo e escolha a imagem (de preferência PNG com fundo branco ou transparente).",
      "Ative o envio por WhatsApp se quiser mandar cópia das entregas para as escolas.",
      "Toque em Salvar. Esses dados saem nos comprovantes, faturas, relatórios e fechamentos.",
    ] },
    { titulo: "Ordem recomendada dos cadastros", passos: [
      "Grupos de escolas: crie os grupos Municipal, Estadual, Particular ou outros que usar.",
      "Categorias de produtos: cadastre Frutas, Legumes, Verduras ou outras categorias.",
      "Produto: cadastre cada produto com categoria, unidade (KG, UN, MAÇO…), preço de venda e custo.",
      "Escola: cadastre as escolas com grupo escolar, nome e WhatsApp.",
      "Contrato: defina os produtos de cada escola com preço e quantidade contratada.",
    ] },
    { titulo: "Contratos por escola", passos: [
      "Menu → Cadastros → Contrato e escolha a escola.",
      "Adicione cada produto do contrato com o preço acordado e a quantidade contratada.",
      "O sistema calcula o saldo: contratado menos entregue.",
      "Na Nova Entrega, aparecem só os produtos do contrato daquela escola, já no preço do contrato.",
    ], dica: "Escola sem contrato mostra todos os produtos com o preço normal. Se passar da cota, o sistema avisa, mas não bloqueia." },
  ] },
  { secao: "2. Entregas do dia a dia", topicos: [
    { titulo: "Fazer uma nova entrega", passos: [
      "No Painel toque em Nova Entrega (ou Menu → Nova Entrega).",
      "Escolha o grupo escolar, se quiser filtrar, e a escola. Os grupos não limitam os produtos.",
      "Informe a quantidade de cada produto e adicione ao carrinho.",
      "Confira o total e toque em Salvar e imprimir.",
      "O comprovante numerado abre na tela para imprimir ou enviar.",
    ] },
    { titulo: "Imprimir comprovante (impressora térmica 80 mm)", passos: [
      "No comprovante, toque em Imprimir.",
      "No celular, escolha a impressora térmica (Bluetooth ou rede) na janela de impressão.",
      "Ajuste o papel para 80 mm e margens 'nenhuma' na primeira vez.",
    ], dica: "No Android, instale o aplicativo/serviço de impressão da sua impressora para que ela apareça na lista." },
    { titulo: "Enviar cópia pelo WhatsApp", passos: [
      "Ative o WhatsApp em Minha Marca e cadastre o número da escola.",
      "No comprovante, toque em WhatsApp: a conversa abre com a lista dos produtos.",
      "Toque em enviar no WhatsApp.",
    ] },
    { titulo: "Histórico: consultar, reimprimir e excluir", passos: [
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
    { titulo: "Entradas e saídas manuais", passos: [
      "Menu → Estoque → escolha o produto.",
      "Selecione Entrada (ex.: colheita, compra) ou Saída (perda, avaria).",
      "Informe quantidade e descrição e salve. Tudo fica no histórico de movimentações.",
    ] },
  ] },
  { secao: "4. Financeiro e faturamento", topicos: [
    { titulo: "Gerar faturas", passos: [
      "Menu → Financeiro → Gerar Faturas e escolha a escola.",
      "Marque os itens entregues que entrarão na fatura (pode ser só parte, até o valor pedido).",
      "Os itens não marcados ficam aguardando a próxima fatura.",
      "Confirme para criar a fatura pendente.",
    ] },
    { titulo: "Faturas: editar, PDF e imprimir", passos: [
      "Menu → Faturas. Faturas pendentes podem ser editadas (incluir ou retirar itens) ou excluídas.",
      "Toque em Gerar PDF para criar o documento A4 com logo, tabela, total e assinatura.",
      "Envie o PDF para a escola ou prefeitura.",
    ], dica: "Faturas recebidas (pagas) não podem ser excluídas. Para corrigir, desfaça o recebimento primeiro." },
    { titulo: "Recebimentos", passos: [
      "Menu → Recebimentos e escolha a fatura pendente.",
      "Informe a forma de pagamento (Pix, Dinheiro, Boleto…) e confirme.",
      "O valor entra automaticamente no Controle de Caixa.",
      "Se errar, use Desfazer para voltar a fatura para pendente.",
    ] },
    { titulo: "Controle de Caixa mensal", passos: [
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
    { titulo: "Despesas e categorias", passos: [
      "Menu → Despesas. Crie categorias (ex.: Combustível, Sementes, Mão de obra).",
      "Lance cada despesa com valor, data e categoria; ela sai do caixa automaticamente.",
    ] },
    { titulo: "Relatórios", passos: [
      "Menu → Relatórios e escolha o tipo (entregas por escola, produtos, saldo de contrato, fechamento etc.).",
      "Em Escolas Cadastradas escolha o grupo (municipal, estadual…) e em Produtos Cadastrados escolha a categoria.",
      "Para trocar de relatório, toque em Voltar aos relatórios.",
      "Use os atalhos Hoje, Semana, Mês ou Mês anterior, ou escolha as datas.",
      "Em Despesas, escolha Sintético (total por categoria) ou Analítico (todos os lançamentos, um por linha, com filtro de categoria).",
      "Lucro por Produto e Lucro por Escola mostram venda, custo dos produtos, lucro e margem do período; o custo vem do valor de custo do cadastro do produto.",
      "Toque em Gerar PDF ou Imprimir para o documento A4 com sua logo, ou em Excel para baixar a planilha.",
    ] },
  ] },
  { secao: "5. Minha Equipe", topicos: [
    { titulo: "Cadastrar funcionários", passos: [
      "Menu → Gestão → Minha Equipe.",
      "Informe nome, e-mail e senha do funcionário e salve.",
      "O funcionário entra com esse e-mail e vê os mesmos dados da sua conta.",
      "Para tirar o acesso, remova o funcionário da lista.",
    ] },
  ] },
  { secao: "6. Dicas e celular", topicos: [
    { titulo: "Instalar o HortaNet na tela do celular", passos: [
      "Abra o HortaNet no Chrome.",
      "Toque nos três pontinhos → Adicionar à tela inicial (ou Instalar app).",
      "O ícone do HortaNet aparece junto com seus aplicativos.",
    ] },
    { titulo: "A tela travou ou não atualizou", passos: [
      "Puxe a tela para baixo ou toque em Recarregar no navegador.",
      "Confira se a internet está ligada.",
      "Se continuar, fale com o suporte pelo botão abaixo.",
    ] },
  ] },
];
