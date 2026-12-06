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
| **Análise de Provas** | As 5 últimas edições de cada prova-alvo (estrutura pronta para a análise) |
| **Guia Estatístico** | O que é fundamental e o que pode ser pulado, por área |
| **Caderno de Erros** | F.A. / F.I. / F.C. (com assunto), tema, questão e observação |

## Regras do plano

- **Cronograma:** os 5 cronogramas MedCof (Extensivo 2027 R1 Acesso Direto) foram unidos.
  O Bloco N de cada área vira a Semana N: 26 semanas e 384 aulas, de 04/01 a 04/07/2027.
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
  Amarela 15, Vermelha 10, Bônus 5), multiplicada pelo peso da área nas provas principais (PSU-MG, ENARE e ENAMED).
  A soma da semana é dividida de segunda a sexta. A reta final tem 80 questões por dia útil.
  Todos os valores podem ser editados em Ajustes.

## Estrutura

```
index.html
css/style.css
js/data/aulas.js     ← 384 aulas extraídas dos PDFs (bloco, área, título, professor, prioridade)
js/data/provas.js    ← provas-alvo, anos, INCIDENCIA e ANALISE_PROVAS (a preencher)
js/dates.js          ← utilitários de data
js/store.js          ← estado salvo no navegador + backup
js/plan.js           ← motor: semanas, distribuição diária, revisões, simulados, metas
js/ui.js             ← componentes compartilhados (modal da aula, chips, listas)
js/views/*.js        ← uma tela por arquivo
js/app.js            ← roteador e menu
cronogramas-medcof/  ← PDFs originais
```

## Próximos passos

1. Analisar as últimas provas de cada concurso (5 edições; ENAMED desde 2025) e preencher `INCIDENCIA` e `ANALISE_PROVAS` em `js/data/provas.js`.
   O Guia Estatístico, as Metas e a Análise de Provas usam esses dados automaticamente.
2. Se ela for usar em mais de um aparelho, sincronizar os dados (hoje é feito por backup manual).
