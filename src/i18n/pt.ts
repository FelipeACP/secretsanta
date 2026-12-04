import { Translations } from "./config";

export const pt: Translations = {
  language: {
    flag: "🇧🇷",
    name: "Português",
  },
  errors: {
    needMoreParticipants: "É necessário ter pelo menos 2 participantes!",
    invalidPairs:
      "Não foi possível gerar pares válidos com as regras atuais. Verifique as regras e tente novamente.",
    multipleMustRules: "Múltiplas regras MUST encontradas",
    conflictingRules: "Uso conflitante de uma regra MUST e uma regra MUST NOT",
    emptyName: "Nome vazio",
    duplicateName: "Nome duplicado: {{name}}",
    invalidRuleFormat: "Formato de regra inválido: {{rule}}",
    unknownParticipant: "Participante desconhecido na regra: {{name}}",
    noValidReceivers:
      "Não há destinatários válidos restantes para este participante",
    line: "Linha {{number}}",
  },
  home: {
    vanity: "Projeto iniciado no inverno de 2015 por Maël",
    sponsor: "Apoie-me no GitHub",
    title: "Planejador de Amigo Secreto",
    explanation: [
      "Bem-vindo! Esta ferramenta ajudará a organizar suas trocas de presentes. Basta listar todos os participantes e nós atribuíremos pares aleatoriamente conforme as regras que você definir.",
      "Você receberá um link único para cada participante, que deverá compartilhar você mesmo (por e‑mail, Slack, etc). [<exampleLink>Link de exemplo</exampleLink>]",
      "Sem contas, sem e‑mails, sem complicação, e tudo hospedado no <githubLink>GitHub Pages</githubLink> sem backend!",
    ]
      .map((line) => `<p>${line}</p>`)
      .join(""),
    exampleLink: "Link de exemplo",
  },
  pairing: {
    title: "Seu Amigo Secreto",
    assignment:
      "Bem-vindo, <name/>! Você foi escolhido para dar um presente para:",
    loading: "Carregando...",
    error: "Falha ao descriptografar a mensagem. O link pode ser inválido.",
    startYourOwn: "Iniciar um Amigo Secreto!",
    viewReceiverGifts: "Ver sugestões de {{name}}",
    addMyGifts: "Adicionar minhas sugestões",
  },
  participants: {
    title: "Participantes",
    generationWarning:
      "Importante: Qualquer alteração na lista de participantes ou nas configurações exigirá a criação de novos pares. Os links existentes não serão modificados retroativamente.",
    addPerson: "Adicionar Pessoa",
    generatePairs: "Gerar Pareamentos",
    enterName: "Digite o nome do participante",
    editRules: "Editar regras",
    removeParticipant: "Remover participante",
    rulesCount_one: "{{count}} conjunto de regras",
    rulesCount_other: "{{count}} conjuntos de regras",
    switchToFormView: "Alternar para a visualização em formulário",
    switchToTextView: "Alternar para a visualização em texto",
  },
  rules: {
    title: "Regras para {{name}}",
    mustBePairedWith: "Deve ser pareado com",
    mustNotBePairedWith: "Não deve ser pareado com",
    selectParticipant: "Selecione outro participante",
    removeRule: "Remover regra",
    addMustRule: "Forçar um pareamento",
    addMustNotRule: "Impedir um pareamento",
    cancel: "Cancelar",
    saveRules: "Salvar regras",
    hintLabel: "Sugestão de presente",
    hintPlaceholder:
      "Digite uma dica sobre preferências de presente (opcional)",
  },
  links: {
    title: "Links para Compartilhar",
    warningParticipantsChanged:
      "Aviso: Participantes ou regras foram alterados desde a última vez que esses links foram gerados.",
    resetAssignments: "Regenerar Atribuições",
    shareInstructions:
      "Compartilhe apenas esses links com o doador correspondente",
    exportCSV: "Exportar como CSV",
    copySecretLink: "Copiar link secreto",
    linkCopied: "Copiado para a área de transferência!",
    for: "para",
  },
  settings: {
    title: "Configurações",
    instructions: "Instruções adicionais",
    instructionsPlaceholder: "ex.: orçamento, data, local...",
    instructionsHelp:
      "Serão exibidas para todos os participantes na página de atribuição. Mantenha curto: aumenta o tamanho dos links.",
  },
  giftSuggestions: {
    menuTitle: "Sugestões de Presentes",
    backToHome: "Voltar ao Início",
    pageTitle: "Sugestões de Presentes",
    pageSubtitle:
      "Veja o que cada participante gostaria de ganhar ou cadastre suas próprias ideias de presente.",
    loading: "Carregando sugestões...",
    error: "Erro ao carregar as sugestões. Tente novamente mais tarde.",
    retryButton: "Tentar Novamente",
    refreshButton: "Atualizar lista",
    emptyList:
      "Nenhuma sugestão de presente cadastrada ainda. Que tal adicionar a primeira?",
    emptyForPerson: "{{name}} ainda não cadastrou sugestões de presente.",
    showAllPeople: "Ver todas as pessoas",
    allFilter: "Todos",
    addButton: "Adicionar Presente",
    addMoreForPerson: "Adicionar outro",
    editButton: "Editar",
    deleteButton: "Apagar",
    tablePerson: "Pessoa",
    tableGift: "Presente",
    tableDetails: "Detalhes",
    tableLink: "Link",
    buyButton: "Ver / Comprar",
    viewLink: "Ver Link",
    searchPlaceholder: "Buscar por pessoa ou presente...",
    noResults: "Nenhum resultado encontrado para sua busca.",
    giftsCount_one: "{{count}} sugestão",
    giftsCount_other: "{{count}} sugestões",
    modalAddTitle: "Nova Sugestão de Presente",
    modalEditTitle: "Editar Sugestão de Presente",
    personLabel: "Para quem é o presente?",
    personPlaceholder: "Ex.: seu nome",
    giftLabel: "Qual é o presente?",
    giftPlaceholder: "Ex.: Livro Duna, Camiseta preta...",
    detailsLabel: "Detalhes / Preferências (opcional)",
    detailsPlaceholder: "Ex.: Tamanho M, cor azul, edição capa dura...",
    linkLabel: "Link de referência ou loja (opcional)",
    linkPlaceholder: "https://...",
    cancelButton: "Cancelar",
    saveButton: "Salvar Presente",
    savingButton: "Salvando...",
    saveError:
      "Não foi possível salvar na planilha. Verifique sua conexão ou a configuração do Apps Script.",
    requiredFieldsError:
      "Preencha pelo menos o nome da pessoa e o presente.",
    deleteConfirmTitle: "Apagar sugestão?",
    deleteConfirmMessage:
      'Tem certeza que deseja apagar "{{gift}}" da lista de {{person}}?',
    deletingButton: "Apagando...",
    deleteError: "Não foi possível apagar a sugestão. Tente novamente.",
    setupBannerTitle: "Integração de escrita pendente",
    setupBannerDescription:
      "Para adicionar, editar ou apagar presentes pelo site, publique o Google Apps Script na planilha (veja google-apps-script/README.md) e informe a URL do App da Web.",
    setupUrlButton: "Configurar URL",
    setupModalTitle: "Conectar Google Apps Script",
    setupModalHelp:
      "Cole abaixo a URL do App da Web gerada ao implantar o arquivo google-apps-script/Code.gs na sua planilha (terminada em /exec). Para deixá-la fixa para todos no site publicado, defina DEFAULT_APPS_SCRIPT_URL em src/utils/googleSheets.ts ou a variável VITE_GOOGLE_APPS_SCRIPT_URL.",
    setupUrlPlaceholder: "https://script.google.com/macros/s/.../exec",
    setupSaveButton: "Salvar URL",
  },
};
