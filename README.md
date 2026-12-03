# MesaPlan
Planejador alimentar independente, local-first, sem API paga. Cardápio semanal com 20 receitas, almoço e jantar, orçamento, despensa, substituições, favoritos, histórico local e lista de compras exportável. A jornada principal tem três etapas e uma prévia da compra conforme as escolhas.

## Executar
```sh
python -m http.server 8000
```
Abra http://localhost:8000. Ou use Docker: `docker build -t mesaplan . && docker run --rm -p 8000:80 mesaplan`.

## Testes
Node 20+: `npm test`.

## Limitações
Preços ilustrativos por embalagem, não cotações reais. Busca heurística beam search, não garante ótimo global nem prova inviabilidade. Dados locais por navegador; sem sincronização entre dispositivos ou login. Exclusões por nome exato, não adequadas para alergias sem conferência humana. Receitas não constituem plano nutricional. PWA requer HTTPS ou localhost; instalação depende do navegador. Próximos passos: ampliar catálogo, café da manhã, testes E2E e preços regionais.

## Estimativas por porção

Energia, proteínas, carboidratos e gorduras são calculados a partir do peso dos ingredientes cadastrados por porção. Foram usados alimentos de referência da [Tabela Brasileira de Composição de Alimentos, TACO, 4ª edição](https://nepa.unicamp.br/publicacoes/). Os valores variam com o corte de carne, as marcas, o preparo e o tamanho real da porção. As metas de proteína filtram o catálogo pela estimativa antes do arredondamento.

## Imagens

As imagens de receitas em `fotos/` são ilustrações geradas para o MesaPlan e mostram sugestões de apresentação.
