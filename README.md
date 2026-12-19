# Rotina da Marina

App pessoal de rotina (PWA): linha do tempo do dia, lista de compras, aniversários e feriados nacionais. Abra pelo GitHub Pages e use "Adicionar à Tela de Início" no iPhone.

Os dados não ficam neste repositório: cada aparelho sincroniza com um repositório privado separado (`Rotina_Marina_data`), usando uma chave de acesso guardada só no aparelho.

## Avisos das atividades

O sininho no app ativa avisos no celular antes de cada atividade com horário, mesmo com o app fechado (no iPhone, só com o app instalado na Tela de Início, iOS 16.4 ou mais novo).

- O app guarda a inscrição do aparelho em `push.json` no repositório de dados.
- A cada 5 minutos, o workflow `.github/workflows/avisos.yml` lê as atividades (`dados.json`) e manda o aviso. Ele usa o secret `DATA_TOKEN` (chave com Contents: Read and write no `Rotina_Marina_data`) e as chaves em `vapid.json` do repositório de dados.
- O agendador do GitHub pode atrasar alguns minutos.
