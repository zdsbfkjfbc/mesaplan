# MesaPlan
Planejador alimentar independente, local-first, sem API paga. MVP com 20 receitas, almoço/jantar, orçamento, despensa, preços editáveis, substituições e lista exportável.

## Executar
```sh
python -m http.server 8000
```
Abra http://localhost:8000. Ou use Docker: `docker build -t mesaplan . && docker run --rm -p 8000:80 mesaplan`.

## Testes
Node 20+: `npm test`.

## Limitações
Preços ilustrativos por embalagem, não cotações reais. Busca heurística beam search, não garante ótimo global nem prova inviabilidade. Dados locais por navegador; sem sincronização, login, histórico ou favoritos. Exclusões por nome exato, não adequadas para alergias sem conferência humana. Receitas não constituem plano nutricional. PWA requer HTTPS ou localhost; instalação depende do navegador. Próximos passos: ampliar catálogo, café da manhã, histórico, favoritos, testes E2E e preços regionais.

## Estimativas por porção

Energia, proteínas, carboidratos e gorduras são calculados a partir do peso dos ingredientes cadastrados por porção. Foram usados alimentos de referência da [Tabela Brasileira de Composição de Alimentos, TACO, 4ª edição](https://nepa.unicamp.br/publicacoes/). Os valores variam com o corte de carne, as marcas, o preparo e o tamanho real da porção. As metas de proteína filtram o catálogo pela estimativa antes do arredondamento.
