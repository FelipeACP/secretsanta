# Configuração do Google Apps Script (Planilha de Sugestões)

Como o site roda de forma estática no **GitHub Pages**, a chave pública da API do Google Sheets permite apenas leitura. Para habilitar **adicionar, editar e excluir** presentes diretamente pelo site mantendo a planilha atual gratuitamente, usamos um pequeno **Web App no Google Apps Script** vinculado à própria planilha.

## Passo a passo (leva ~2 minutos)

1. Abra a sua planilha atual no Google Sheets (`1mCsBWYX3pDcCxBiHGf3L_FNtzQbXEDqBKUjb3cwhI3w`, aba `secretsanta`).
2. No menu superior da planilha, clique em **Extensões** → **Apps Script**.
3. Apague qualquer código existente no arquivo `Código.gs` (ou `Code.gs`) e cole todo o conteúdo do arquivo [`Code.gs`](./Code.gs).
4. Clique no ícone de **Salvar** (disquete).
5. No canto superior direito, clique em **Implantar** → **Nova implantação**.
6. Clique no ícone de engrenagem ao lado de *"Selecione o tipo"* e escolha **App da Web**.
7. Preencha as opções assim:
   - **Descrição**: `API Sugestões Secret Santa`
   - **Executar como**: **Eu** (seu e-mail)
   - **Quem pode acessar**: **Qualquer pessoa** *(essencial para funcionar para todos os participantes sem exigir login Google)*
8. Clique em **Implantar** e autorize as permissões da sua conta Google quando solicitado (caso apareça o aviso de app não verificado, clique em *Avançado* → *Acessar ... (não seguro)* → *Permitir*).
9. Copie a **URL do App da Web** gerada (algo como `https://script.google.com/macros/s/AKfycb.../exec`).

## Conectando a URL no projeto

Você pode configurar a URL de qualquer uma destas formas:

1. **Direto no código**: cole a URL na constante `DEFAULT_APPS_SCRIPT_URL` em `src/utils/googleSheets.ts`.
2. **Variável de ambiente (local ou GitHub Actions)**: defina `VITE_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec` em um arquivo `.env` local e/ou nas variáveis de ambiente do workflow `.github/workflows/deploy.yml`.
3. **Pela própria interface do site** (para testar na hora sem rebuild): caso `DEFAULT_APPS_SCRIPT_URL` ainda esteja vazia, o modal de configuração na página de Sugestões permite colar a URL do Apps Script diretamente no navegador.

> **Compatibilidade com dados antigos do Google Forms:** O script preserva todas as linhas já existentes nas colunas `A:E` e preenche automaticamente um `ID` único na coluna `F` na primeira leitura, permitindo editar ou apagar normalmente até os presentes antigos enviados pelo Forms.
