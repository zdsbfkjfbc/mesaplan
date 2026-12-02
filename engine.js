export const catalog={arroz:[5000,25],feijão:[1000,8],frango:[1000,20],carne:[500,19],ovo:[600,12],batata:[1000,6],cenoura:[1000,6],tomate:[1000,8],cebola:[1000,5],macarrão:[500,5],lentilha:[500,9],abobrinha:[1000,7],repolho:[1000,5],creme:[200,4],queijo:[200,10],óleo:[900,8],alho:[100,4],sal:[1000,3],mandioca:[1000,8],sardinha:[125,6]};
const raw=[
["Frango acebolado",35,{frango:150,cebola:40,arroz:70,feijão:50},"Refogue a cebola e doure o frango até cozinhar completamente. Sirva com arroz e feijão."],
["Omelete com legumes",20,{ovo:120,cenoura:60,tomate:60,arroz:70},"Bata os ovos, junte os legumes picados e cozinhe dos dois lados. Sirva com arroz."],
["Carne moída com batatas",40,{carne:130,batata:180,cebola:40,arroz:60},"Refogue a carne e a cebola, acrescente batatas em cubos e água. Cozinhe até amaciar."],
["Macarrão ao tomate",25,{macarrão:100,tomate:150,cebola:30,queijo:20},"Cozinhe a massa. Refogue tomate e cebola até formar molho. Finalize com queijo."],
["Lentilha com arroz",40,{lentilha:80,arroz:70,cenoura:60,cebola:30},"Cozinhe a lentilha com cenoura e cebola. Sirva com arroz."],
["Frango cremoso",35,{frango:150,creme:60,arroz:70,tomate:50},"Doure o frango, acrescente tomate e cozinhe. Junte creme e sirva com arroz."],
["Sardinha com batatas",30,{sardinha:125,batata:200,tomate:70,cebola:30},"Cozinhe as batatas e refogue com tomate, cebola e sardinha."],
["Abobrinha recheada",40,{abobrinha:250,carne:100,queijo:30,arroz:60},"Retire parte do miolo, recheie com carne previamente cozida e queijo. Asse até amaciar."],
["Feijão com ovos",45,{feijão:80,ovo:100,arroz:70,cebola:30},"Cozinhe o feijão até ficar macio, prepare os ovos e sirva com arroz."],
["Frango com mandioca",50,{frango:150,mandioca:200,cebola:40},"Cozinhe a mandioca até amaciar. Refogue o frango e cozinhe completamente com cebola."],
["Macarrão com sardinha",25,{macarrão:100,sardinha:125,tomate:100},"Cozinhe a massa e misture com sardinha e molho de tomate refogado."],
["Repolho com carne",30,{repolho:180,carne:120,arroz:70},"Refogue a carne até cozinhar, acrescente repolho fatiado e sirva com arroz."],
["Batata gratinada",45,{batata:250,creme:60,queijo:40,ovo:60},"Cozinhe batatas, cubra com creme, ovo batido e queijo. Asse até firmar."],
["Arroz com frango e cenoura",35,{arroz:90,frango:130,cenoura:80},"Doure o frango, junte cenoura, arroz e água. Cozinhe até tudo ficar pronto."],
["Ensopado de lentilha",45,{lentilha:90,batata:150,tomate:80,cebola:40},"Cozinhe todos os ingredientes em água até a lentilha e a batata amaciarem."],
["Ovos ao molho",25,{ovo:120,tomate:180,cebola:40,arroz:70},"Refogue tomate e cebola, quebre os ovos no molho e cozinhe até firmarem."],
["Macarrão à bolonhesa",35,{macarrão:100,carne:120,tomate:150},"Cozinhe a massa e sirva com molho de carne bem cozida e tomate."],
["Frango com repolho",30,{frango:150,repolho:180,arroz:70},"Doure o frango até cozinhar, refogue o repolho e sirva com arroz."],
["Arroz com legumes e ovo",25,{arroz:90,ovo:100,cenoura:70,abobrinha:80},"Cozinhe arroz, refogue legumes e misture com ovos mexidos."],
["Escondidinho de mandioca",55,{mandioca:250,carne:130,queijo:30},"Faça purê de mandioca, recheie com carne cozida e gratine com queijo."]
];
export const recipes=raw.map(([name,time,items,method],id)=>({id,name,time,items:{...items,óleo:8,alho:3,sal:2},method}));
// TACO 4ª ed., tabela 1. Energia, proteína, carboidrato e gordura por 100 g.
const composition = {
  arroz: [358, 7.2, 78.8, 0.3], feijão: [329, 20, 61.2, 1.3],
  frango: [119, 21.5, 0, 3], carne: [137, 19.4, 0, 5.9], ovo: [143, 13, 1.6, 8.9],
  batata: [64, 1.8, 14.7, 0], cenoura: [34, 1.3, 7.7, 0.2],
  tomate: [15, 1.1, 3.1, 0.2], cebola: [39, 1.7, 8.9, 0.1],
  macarrão: [371, 10, 77.9, 1.3], lentilha: [339, 23.2, 62, 0.8],
  abobrinha: [19, 1.1, 4.3, 0.1], repolho: [17, 0.9, 3.9, 0.1],
  creme: [221, 1.5, 4.5, 22.5], queijo: [330, 22.6, 3, 25.2],
  óleo: [884, 0, 0, 100], alho: [113, 7, 23.9, 0.2], sal: [0, 0, 0, 0],
  mandioca: [151, 1.1, 36.2, 0.3], sardinha: [285, 15.9, 0, 24]
};
const brazilian = new Set([0, 2, 5, 8, 9, 13, 19]);
const international = new Set([3, 10, 15, 16]);
const advanced = new Set([7, 12, 19]);
export function nutrients(recipe) {
  const totals = [0, 0, 0, 0];
  for (const [ingredient, grams] of Object.entries(recipe.items)) {
    for (const [index, value] of composition[ingredient].entries()) totals[index] += value * grams / 100;
  }
  const [energy, protein, carbs, fat] = totals;
  return {energy, protein, carbs, fat};
}

export const preferenceLabels = {
  protein: [['any', 'Sem meta de proteína'], ['30', 'Pelo menos 30 g por porção'], ['40', 'Pelo menos 40 g por porção']],
  style: [['any', 'Variar entre estilos'], ['home', 'Clássicos caseiros'], ['world', 'Inspiração internacional']],
  skill: [['any', 'Qualquer nível'], ['easy', 'Quero preparos simples']],
  cravings: [['any', 'Sem preferência'], ['quick', 'Pratos rápidos'], ['meatless', 'Pratos sem carne'], ['onepot', 'Uma panela']]
};

function preferencePenalty(recipe, config) {
  const style = config.style === 'home' && !brazilian.has(recipe.id) ||
    config.style === 'world' && !international.has(recipe.id);
  const craving = config.cravings === 'quick' && recipe.time > 30 ||
    config.cravings === 'meatless' && animal.some(name => name in recipe.items) ||
    config.cravings === 'onepot' && ![2, 6, 13, 14].includes(recipe.id);
  return (style ? 550 : 0) + (craving ? 550 : 0);
}

export function calculate(plan,people,stock,prices){const totals={};for(const id of plan)for(const [k,q] of Object.entries(recipes[id].items))totals[k]=(totals[k]||0)+q*people;return Object.entries(totals).map(([name,qty])=>{const [pack,base]=catalog[name];const need=Math.max(0,qty-(stock[name]||0));const packs=Math.ceil(need/pack);return {name,qty,need,packs,pack,cents:packs*Math.round((prices[name]??base)*100)}})}
export const cost=(...args)=>calculate(...args).reduce((s,r)=>s+r.cents,0);
const animal = ['frango', 'carne', 'sardinha'];
const animalProducts = [...animal, 'ovo', 'creme', 'queijo'];
const allergenIngredients = {gluten: ['macarrão'], dairy: ['queijo', 'creme'], eggs: ['ovo'], fish: ['sardinha']};
const ovenRecipes = new Set(['Abobrinha recheada', 'Batata gratinada', 'Escondidinho de mandioca']);

export function compatibleRecipes(config) {
  const normalize = name => name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const excluded = new Set((config.exclude || '').split(',').map(normalize).filter(Boolean));
  const groupExclusions = (config.allergens || []).flatMap(group => allergenIngredients[group] ?? []);
  const dietExclusions = config.diet === 'vegan' ? animalProducts : config.diet === 'vegetarian' ? animal : config.diet === 'pescatarian' ? ['frango', 'carne'] : [];
  return recipes.filter(recipe =>
    recipe.time <= config.time &&
    (config.skill !== 'easy' || !advanced.has(recipe.id)) &&
    nutrients(recipe).protein >= (Number(config.protein) || 0) &&
    (config.oven !== 'no' || !ovenRecipes.has(recipe.name)) &&
    !Object.keys(recipe.items).some(name => dietExclusions.includes(name) || groupExclusions.includes(name) || excluded.has(normalize(name)))
  );
}

export function portionCost(recipe, prices) {
  return Object.entries(recipe.items).reduce((total, [name, quantity]) => {
    const [pack, base] = catalog[name];
    return total + quantity * (prices[name] ?? base) * 100 / pack;
  }, 0);
}

export function generate(config, stock, prices) {
  const allowed = compatibleRecipes(config);
  if (!allowed.length) return null;

  const repeatWeight = config.goal === 'variety' ? 2200 : config.goal === 'economy' ? 350 : 600;
  const limit = Math.round(config.budget * 100);
  let beam = [{ids: [], cents: 0, penalty: 0, score: 0}];
  for (let i = 0; i < config.days * config.meals; i++) {
    const candidates = [];
    for (const current of beam) {
      const pinned = allowed.find(recipe => recipe.id === config.pins?.[i]);
      for (const recipe of pinned ? [pinned] : allowed) {
        const ids = [...current.ids, recipe.id];
        const cents = cost(ids, config.people, stock, prices);
        const repeats = current.ids.filter(id => id === recipe.id).length;
        const repeatPenalty = repeats * repeatWeight + (current.ids.at(-1) === recipe.id ? 1200 : 0);
        const timePenalty = config.goal === 'time' ? recipe.time * 45 : 0;
        const ingredientPenalty = config.goal === 'simplicity' ? Object.keys(recipe.items).length * 325 : 0;
        const penalty = current.penalty + repeatPenalty + timePenalty + ingredientPenalty + preferencePenalty(recipe, config);
        candidates.push({ids, cents, penalty, score: cents + penalty});
      }
    }
    beam = candidates.sort((a, b) => {
      const aOver = a.cents > limit;
      const bOver = b.cents > limit;
      return Number(aOver) - Number(bOver) || (aOver ? a.cents - b.cents : a.score - b.score);
    }).slice(0, 35);
  }
  return {ids: beam[0].ids, allowed: allowed.map(recipe => recipe.id)};
}
