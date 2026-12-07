# Residência · Lu

Planner de estudos para a residência médica (provas a partir de setembro de 2027).
É um site estático em HTML, CSS e JavaScript puro, sem etapa de build e sem dependências.

## Como abrir

- **No computador:** dê dois cliques em `index.html`.
- **Na internet (para usar no celular):** ative o GitHub Pages no repositório (Settings → Pages → branch `main`, pasta `/`).

Os dados ficam salvos no navegador (localStorage). Cada aparelho tem os próprios dados:
use **Ajustes → Exportar/Importar backup** para levar o progresso de um aparelho para outro.

> Para testar como o plano fica em outra data, abra com `?hoje=AAAA-MM-DD`,
> por exemplo `index.html?hoje=2027-03-10#/hoje`.

## Telas

| Menu | O que faz |
|---|---|
| **Hoje** | Aulas do dia, atrasadas, revisões do dia, simulado, ritmo e contagem regressiva |
| **Cronograma** | 35 semanas (04/01 → prova). Visão geral + cada semana dia a dia. Botão de pausa para semanas perdidas |
| **Revisões** | Agenda e mapa completo das revisões 7-14-28 (flashcards MedCof) |
| **Simulados** | 32 sábados com nota, evolução, troca de prova e lista reserva |
| **Metas** | Meta de questões diária, semanal e total, por área e semana a semana |
| **Análise de Provas** | As últimas edições de cada prova-alvo, analisadas questão por questão: áreas e temas que mais caem em cada prova |
| **Guia Estatístico** | Prioridade MedCof + incidência real (%) de cada tema e especialidade nas provas-alvo |
| **Caderno de Erros** | F.A. / F.I. / F.C. (com assunto), tema, questão e observação |

## Regras do plano

- **Cronograma:** os 5 cronogramas MedCof (Extensivo 2027 R1 Acesso Direto) foram unidos.
  O Bloco N de cada área vira a Semana N: 26 semanas e 383 aulas, de 04/01 a 04/07/2027.
  As aulas da semana são intercaladas por área e distribuídas de segunda a sexta.
  Sábado é dia de simulado e domingo fica livre. Sobram 9 semanas de folga até a prova.
- **Pausas:** marcar uma semana como "não vou conseguir estudar" empurra todo o restante uma semana.
- **Revisões:** 7, 14 e 28 dias **a partir da data em que a aula foi assistida**.
  Antes disso, aparecem como previsão.
- **Simulados:** todo sábado. Em janeiro (adaptação) é um sábado sim, outro não, e o último é uma semana antes da prova.
  Os 9 simulados Acesso Direto da MedCof ficam espalhados no ano. As provas antigas são escolhidas
  pela ordem de preferência (PSU-MG → ENARE = ENAMED → Santa Casa MG → FELUMA → IPSEMG → SUS-SP)
  e feitas da mais antiga para a mais recente. O último simulado é o PSU-MG 2026.
- **Metas de questões:** meta por aula conforme a prioridade MedCof (Diamante 40, Verde 25,
  Amarela 15, Vermelha 10, Bônus 5), multiplicada pelo peso da área nas provas principais (PSU-MG e a categoria ENARE / ENAMED).
  A soma da semana é dividida de segunda a sexta. A reta final tem 80 questões por dia útil.
  Todos os valores podem ser editados em Ajustes.
- **Incidência:** cada questão das provas foi ligada a uma aula do cronograma. Incidência de um tema numa prova =
  questões do tema ÷ questões válidas da edição, na média das edições. A incidência geral pondera as provas por
  `PESOS_PROVAS` (PSU-MG 25, ENARE / ENAMED 40, Santa Casa 13, FELUMA 9, IPSEMG 8, SUS-SP 5). ENARE e ENAMED
  formam uma categoria só, com o mesmo peso para as duas provas dentro dela. Anuladas ficam de fora. O modal de cada aula mostra a % e a lista de questões que já caíram.

## Estrutura

```
index.html
css/style.css
js/data/aulas.js     ← 384 aulas extraídas dos PDFs (bloco, área, título, professor, prioridade)
js/data/provas.js    ← provas-alvo, edições e pesos de cada prova
js/data/incidencia.js← GERADO: incidência por área, especialidade e tema; análise de cada edição
js/dates.js          ← utilitários de data
js/store.js          ← estado salvo no navegador + backup
js/plan.js           ← motor: semanas, distribuição diária, revisões, simulados, metas
js/ui.js             ← componentes compartilhados (modal da aula, chips, listas)
js/views/*.js        ← uma tela por arquivo
js/app.js            ← roteador e menu
cronogramas-medcof/  ← PDFs originais da MedCof
analise/
  edicoes.json         ← edições de cada prova que entram na análise
  classificacao/*.json ← cada questão → aula do cronograma (+ anuladas). Sem texto das provas
  especialidades.json  ← aula → pequena área (especialidade)
  scripts/             ← extrair.py (PDF → questoes.json), compacto.py, estatisticas.js
  CURADORIA.md         ← GERADO: relatório completo do que mais cai
provas/              ← PDFs, gabaritos e questoes.json extraído de cada prova
```

Para refazer as estatísticas depois de mudar uma classificação: `node analise/scripts/estatisticas.js`.

## Próximos passos

1. Se as provas da Santa Casa de BH aparecerem: classificar, rodar `node analise/scripts/estatisticas.js` e rever os pesos.
2. Se ela for usar em mais de um aparelho, sincronizar os dados (hoje é feito por backup manual).
