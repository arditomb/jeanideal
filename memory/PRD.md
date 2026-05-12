# Controle de Imóveis — PRD

## Visão geral
App Expo (mobile + web) em pt-BR para controle de custos fixos de múltiplos imóveis com BRL (R$).

## Tela inicial / Funcionalidades
- **Dashboard** (/) — Total do mês, somas por status (Pago/Pendente/Atrasado), gráfico donut por imóvel, próximos vencimentos.
- **Imóveis** (/properties) — Lista visual de imóveis com fotos, totais e barra de progresso de pagamentos. Botão "+ adicionar imóvel".
- **Detalhe do imóvel** (/property/[id]) — Header com foto, seletor de mês, abas Particulares/Flutuantes, lista de despesas com chip de status, exportar PDF/CSV, excluir imóvel.
- **Nova/editar despesa** (/expense/[id]) — Imóvel, categoria, título, valor, vencimento, tipo (particular/flutuante), recorrente, status, observações, anexar comprovante (câmera ou galeria).
- **Histórico** (/history) — Consulta por mês com filtros (imóvel, status).
- **Categorias** (/categories) — Padrão (9) + criar personalizadas com cor da paleta suave.

## Backend
- FastAPI + MongoDB. Endpoints `/api/properties`, `/api/categories`, `/api/expenses` (CRUD), `/api/expenses/{id}/pay`, `/api/stats/summary`, `/api/expenses/export/csv`.
- Imóveis padrão seedados: AP Palmares, AP Praia, AP Sorocaba, Casa, Galpão.
- Status auto: pendente → atrasado se passou da data. "Pago" manual.

## Notificações
- Locais via expo-notifications: agendadas no dia do vencimento (09:00) e 1 dia antes.

## Paleta
- Tons suaves: azul (#5B8DB8), verde (#7AAE8C), vermelho (#D08B8B), branco/cinza fundo (#F7F9FB).

## Status
✅ MVP completo. Sem autenticação (uso pessoal).
