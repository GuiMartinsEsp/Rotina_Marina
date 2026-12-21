# Rotina da Marina

App pessoal de rotina (PWA): linha do tempo do dia, lista de compras, aniversários e feriados nacionais. Abra pelo GitHub Pages e use "Adicionar à Tela de Início" no iPhone.

Os dados não ficam neste repositório: cada aparelho sincroniza com um repositório privado separado (`Rotina_Marina_data`), usando uma chave de acesso guardada só no aparelho.

## Avisos das atividades

O sininho no app ativa avisos no celular antes de cada atividade com horário, mesmo com o app fechado (no iPhone, só com o app instalado na Tela de Início, iOS 16.4 ou mais novo).

- O app guarda a inscrição do aparelho em `push.json` no repositório de dados.
- A cada 5 minutos, o workflow `.github/workflows/avisos.yml` lê as atividades (`dados.json`) e manda o aviso. Ele usa o secret `DATA_TOKEN` (chave com Contents: Read and write no `Rotina_Marina_data`) e as chaves em `vapid.json` do repositório de dados.
- O agendador do GitHub pode atrasar alguns minutos.

## Widgets no iPhone (Scriptable)

Dois widgets na pasta `widget/`, para o app gratuito Scriptable:

- `dia-inteiro.js` (tamanho médio): os itens de dia inteiro de hoje, com o número de pendentes.
- `programacao.js` (médio ou grande): a programação do dia a partir de agora, com contagem regressiva da atividade em andamento e a hora de descansar.

Para instalar: no Scriptable, toque em +, cole o conteúdo do arquivo e dê um nome. Rode o script uma vez dentro do Scriptable para colar a chave do GitHub (a mesma do app, ou uma só com Contents: Read-only no `Rotina_Marina_data`). Depois segure a Tela de Início, adicione um widget do Scriptable e escolha o script em "Script". Em "When Interacting", deixe "Open URL" para o toque abrir o app.

Os widgets pedem ao iPhone para se atualizar a cada 5 minutos e sempre leem o `dados.json` mais recente, que o app salva poucos segundos depois de cada mudança. Quem decide o momento exato é o iOS, então a mudança costuma aparecer em alguns minutos.
