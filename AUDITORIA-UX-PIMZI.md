# Auditoria UX/UI — Pimzi

**Escopo:** fluxo público `/pt-BR/reveal`, navegado em Chrome, viewport de 1365×936 (a instância do navegador exibiu layout desktop; foco da inspeção foi sequenciamento e comportamento). O usuário solicitou prioridade mobile; dimensões reais de aparelho não puderam ser emuladas pela ferramenta durante esta visita. A experiência móvel deve ser validada com aparelho real.

## Inventário de telas e comportamento observado

| Etapa | Tela e componentes | Comportamento / notas |
|---|---|---|
| 1 | “O que mais importa para você?”; 5 cartões de prioridade e painel lateral com média de refeição, fotos e quantidade de receitas | Seleção única avança automaticamente; contador/progresso começa em 10%. Painel lateral recalcula preço/receitas conforme respostas. |
| 2 | “Você cozinha para quem?”; contadores de adultos e crianças | Botões +/−, mínimo de 1 adulto e nota de equivalência de porções. Botão Continuar. |
| 3 | “Onde você faz as compras?”; marcas de supermercados, “Mais supermercados”, “Não está no Brasil?” | Mercado escolhido altera referência de preço; em minha sessão Atacadão reduziu o custo mostrado. |
| 4 | “Quantas refeições esta semana?”; opções de 3 a 7 | Seleção única e avanço automático. |
| 5 | Orçamento semanal; slider, média de referência e economia estimada | Slider atualiza economia mostrada (“R$20 economizados por semana” no valor inicial da sessão). Continuar. |
| 6 | Preferência alimentar: onívora, flexitariana, vegetariana, vegana, pescetariana, sem porco | Seleção única, avanço automático; painel de preço permanece visível. |
| 7 | Alergias/intolerâncias; 10 caixas de seleção e ação “Nenhuma” | Seleção múltipla; texto instrui conferir rótulos de industrializados. |
| 8 | Alimentos que não gosta; 14 opções e “Nada disso” | Seleção múltipla; possibilidade de pular. |
| 9 | Prova social: avaliação 4,8/5, volume de usuários e depoimentos | Tela persuasiva entre as preferências e a conclusão do questionário. A tela exibe depoimentos internacionais apesar da interface pt-BR. |
| 10 | Proteína: equilibrado, rico em proteína, máximo de proteína | Escolha única; descrição explicita impacto de porções/compras. |
| 11 | Estilo culinário: clássicos, misto, cozinha do mundo | Escolha única e avanço automático. |
| 12 | Temas desejados: 8 categorias (afetiva, carnes, peixe, low carb, leve, fibras, batch cooking, preguiça) | Seleção múltipla; ação para deixar o app decidir. |
| 13 | Equipamentos disponíveis; 8 opções | Seleção múltipla; fogão vem marcado. Exibe contagem de aparelhos. |
| 14 | Tempo de preparo em dia de semana; 20, 30, 45 min ou sem limite | Escolha única; cardápio compatível e número de receitas diminuem em tempo real. |
| 15 | Nível na cozinha: iniciante, à vontade, apaixonado | Escolha única e avanço automático. |
| 16 | Comparação “Sem o Pimzi / Com o Pimzi” e botão “Gerar meu cardápio” | Fechamento emocional do onboarding, antes de uma etapa visual de geração. |
| 17 | Preparação do menu: lista de passos, resumo das preferências, contador de receitas, calendário semanal e ingredientes/preços | Animação/progresso percorre seleção, busca e cálculo. Em seguida, os valores de status de preço e custo são preenchidos. |
| 18 | Resultado final | Exibiu 5 refeições, custo por pessoa por receita, tempos, dia da semana, lista de ingredientes/embalagens e custo total estimado. A sessão mostrou R$145,37; foram indicados 21 preços encontrados. |

### Especificações de interação

- **Progresso e retorno:** barra superior; botão Voltar aparece após a primeira resposta. Seleções de rádio avançam sem botão intermediário; telas de múltiplas escolhas usam botões de continuar/atalhos “Nenhuma”, “Nada disso” e “deixar decidir”.
- **Personalização dinâmica:** painel persistente atualiza preço por pessoa, variação de preço e contagem de receitas após preferências de mercado, tempo, dieta e equipamentos.
- **Orçamento:** comparação de gasto médio vs. orçamento escolhido; comunica economia semanal, reforçando valor antes de mostrar o cardápio.
- **Resultado:** combina calendário, refeições, tempo e custo individual com itens de compra e total. O passo de carregamento dramatiza o cálculo e antecipa a composição.
- **Microinterações:** navegação automática de escolhas unitárias; progresso de etapas; alteração de métricas em painel; tela de geração com estados sucessivos; contadores de seleção.

## Avaliação heurística

### Pontos fortes

- Perguntas curtas, uma decisão principal por tela e texto de apoio objetivo.
- A personalização é concreta: número de pessoas, mercado, orçamento, dieta, alergias, desgostos, rotina, equipamento e habilidade.
- Valor percebido aparece cedo por meio de preço médio e contagem de receitas.
- Seletores, contadores e slider comunicam bem sua função; há atalhos para quem não quer responder cada detalhe.
- O resultado integra plano, orçamento e compras, fechando a promessa do onboarding.

### Oportunidades / riscos de UX

- Questionário longo (16 decisões antes do resultado), com avanço automático que pode surpreender; o indicador percentual ajuda, mas os passos intermediários poderiam ser agrupados ou permitir pular categorias opcionais.
- A contagem de receitas é ampla e sofre mudanças; explicitar que é estimativa e o que significa “combina” aumentaria confiança.
- A comparação de economia depende de baseline de preço; revelar período, mercado e fonte do preço próximo do valor evitaria falsa precisão.
- Alergia alimentar é informação de segurança: não bastam exclusões de receita; deve haver alerta forte de contaminação cruzada e conferência de rótulos (há apenas nota discreta para industrializados).
- O resultado precisa separar custo do menu, custo de compra por embalagens e itens já disponíveis na despensa para que o total seja interpretável.
- A tela de geração mostrou tempos de 45–70 min apesar de seleção “até 30 min”; confirmar se o filtro só mede uma parte da receita ou se é inconsistência. Isso é uma divergência observada entre promessa e resultado.
- Alguns elementos observados tinham texto genérico (“Refeição 1”) durante geração, que deve ser substituído por nomes sem transição abrupta.
- Depoimentos e números de usuários são fortes sinais de conversão, mas devem ser verificáveis/localizados; a mistura de nomes e idioma pode reduzir credibilidade.

## Direção visual observada

- Fundo marfim quente, verdes escuros para marca/ação, cards brancos com borda bege e cantos arredondados, sombras suaves e gradiente verde claro no fundo.
- Títulos em sans arredondada, pesados, com texto de apoio cinza; valores de preço usam verde forte e escala maior.
- Imagens de pratos em mosaico e emojis como marcadores de opções; iconografia simples e orientada a comida/rotina.
- Amplo espaço negativo em desktop, cards largos e alinhamento em duas colunas (perguntas à esquerda e resumo persistente à direita).
- Em mobile, a adaptação esperada é empilhar o conteúdo e manter métricas essenciais visíveis sem cobrir opções; inspeção nesta sessão não permitiu confirmar as dimensões móveis efetivas.

## Registro visual

As capturas de tela do fluxo foram consultadas durante a navegação da sessão. O navegador remoto não oferece gravação/exportação direta de capturas nesta tarefa, então este inventário registra conteúdo, ordem e comportamento textual observados.

## Revisita a partir da página inicial

A página inicial combina uma ação para criar o cardápio, entrada pelos supermercados, exemplos com preço por pessoa, avaliações, perguntas frequentes e uma amostra da semana. Em uma aba nova na mesma sessão, a ação retomou o fluxo existente e levou à oferta de assinatura. A rota pública do questionário manteve as respostas anteriores e permitiu voltar à primeira pergunta com o botão do próprio site.

A ordem confirmada começa por objetivo, pessoas, mercado, número de refeições, orçamento e tipo de alimentação, antes das perguntas sobre restrições, preferências e cozinha. A primeira pergunta usa seleção em cartões, feedback visual e resumo lateral. Na resolução observada de 1363 × 936, o título usou Baloo a 30 px com peso 700 e os cartões usaram Nunito a 16 px, com cerca de 78 px de altura.

A prévia do plano mostra regras de orçamento, compras, receita exposta, pratos bloqueados e ações de fixar, favoritar, substituir e marcar preparo. O clique no título da receita exposta abriu a oferta de assinatura. O comportamento das ações que podem alterar dados da conta e as telas internas por assinatura não foram confirmados.
