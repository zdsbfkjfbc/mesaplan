import {catalog, recipes, calculate, cost, generate, compatibleRecipes, portionCost, nutrients, preferenceLabels} from './engine.js';

const $ = id => document.getElementById(id);
const state = {stock: {}, prices: {}, marketPrices: {}, checked: {}, favorites: {}, weeks: {}, week: null, config: null, plan: null, draft: null};
try { Object.assign(state, JSON.parse(localStorage.getItem('mesaplan') || '{}')); } catch {}
function save() {
  try { localStorage.setItem('mesaplan', JSON.stringify(state)); } catch {}
}
const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const money = cents => currency.format(cents / 100);
const count = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);
const markets = ['Meu mercado', 'Atacadão', 'Assaí', 'Carrefour', 'Comper', 'Outro mercado'];
const defaults = {
  goal: 'economy', people: 2, children: 0, days: 5, meals: 1,
  market: 'Meu mercado', customMarket: '', budget: 250,
  diet: 'any', time: 60, oven: 'yes', exclude: '', allergens: [], protein: 'any', style: 'any', skill: 'any', cravings: 'any'
};
const dietNames = {any: 'Como de tudo', vegetarian: 'Vegetariana', vegan: 'Vegana', pescatarian: 'Pescetariana'};
const goals = [
  ['economy', 'Gastar menos', 'Prioriza o custo da compra.'],
  ['time', 'Cozinhar mais rápido', 'Dá preferência aos pratos de menor preparo.'],
  ['variety', 'Variar o cardápio', 'Prefere repetir menos pratos.'],
  ['simplicity', 'Decidir sem complicação', 'Dá preferência às receitas com menos ingredientes.']
];
let draft = {...defaults, ...state.config, ...state.draft?.values};
const oldStepKeys = ['Prioridade', 'Sua casa', 'Mercado', 'Orçamento', 'Alimentação', 'Sua cozinha', 'Revisão'];
function restoredStep() {
  const key = state.draft?.key ?? oldStepKeys[state.draft?.step];
  if (['Sua casa', 'Refeições', 'Sua semana'].includes(key)) return 0;
  if (['Mercado', 'Orçamento', 'Sua compra'].includes(key)) return 1;
  return key ? 2 : 0;
}
let step = 0;
let day = 0;
let noticeTimer;
let nextWeek = state.draft?.week ?? null;

function weekKey(offset = 0, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7 + offset * 7);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
const weekDate = key => new Date(key + 'T12:00:00');
const shortDate = new Intl.DateTimeFormat('pt-BR', {day: 'numeric', month: 'short'});
function weekLabel(key) {
  const start = weekDate(key);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return shortDate.format(start) + ' a ' + shortDate.format(end) + ' de ' + end.getFullYear();
}

state.week ??= weekKey();

function archiveCurrent() {
  if (!state.plan) return;
  state.weeks[state.week] = {config: state.config, plan: state.plan, checked: state.checked};
}

function loadWeek(key) {
  const saved = state.weeks[key];
  if (!saved) return;
  archiveCurrent();
  Object.assign(state, saved, {week: key, draft: null});
  nextWeek = null;
  day = 0;
  save();
  showDashboard();
}

function element(tag, text, css) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (css) node.className = css;
  return node;
}

const servings = config => config.people + (config.children || 0) / 2;
const marketName = config => config.market === 'Outro mercado' ? config.customMarket.trim() : config.market || defaults.market;
function pricesFor(config) {
  const market = marketName(config);
  return market === defaults.market ? state.prices : (Object.hasOwn(state.marketPrices, market) ? state.marketPrices[market] : {});
}

function notify(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 3500);
}

function field(label, name, attrs = {}, options) {
  const wrapper = element('label', label, 'field');
  const input = element(options ? 'select' : 'input');
  Object.assign(input, {name, ...attrs});
  input.setAttribute("aria-label", label);
  if (options) for (const [value, title] of options) input.add(new Option(title, value));
  input.value = draft[name];
  wrapper.append(input);
  return wrapper;
}

function columns(...fields) {
  const wrapper = element('div', undefined, 'field-grid');
  wrapper.append(...fields);
  return wrapper;
}

function options(name, items, title) {
  const group = element('fieldset', undefined, 'options');
  group.setAttribute('aria-label', title);
  for (const [value, label, description] of items) {
    const option = element('label', undefined, 'option');
    const input = element('input');
    Object.assign(input, {type: 'radio', name, value, checked: draft[name] === value, required: true});
    const copy = element('span');
    copy.append(element('strong', label));
    if (description) copy.append(element('small', description));
    option.append(input, copy);
    group.append(option);
  }
  return group;
}

const integer = (min, max) => ({type: 'number', min, max, required: true});
function optionalSettings() {
  const details = element('details', undefined, 'advanced');
  details.append(element('summary', 'Personalizar mais'));
  const panel = element('div', undefined, 'advanced-fields');
  const choices = [
    ['Prioridade', options('goal', goals, 'Prioridade do cardápio')],
    ['Proteína por porção', options('protein', preferenceLabels.protein, 'Meta de proteína')],
    ['Estilo culinário', options('style', preferenceLabels.style, 'Estilo culinário')],
    ['Preferência da semana', options('cravings', preferenceLabels.cravings, 'Preferência da semana')],
    ['Equipamento e tempo', columns(field('Forno', 'oven', {}, [['yes', 'Tenho forno'], ['no', 'Sem forno']]), field('Tempo máximo (min)', 'time', integer(10, 999)))],
    ['Nível de preparo', options('skill', preferenceLabels.skill, 'Nível de preparo')]
  ];
  for (const [label, control] of choices) {
    const group = element('div');
    group.append(element('p', label, 'caption'), control);
    panel.append(group);
  }
  details.append(panel);
  return details;
}

const steps = [
  ['Sua semana', 'Quantos vão sentar à mesa?', 'Escolha para quantas pessoas e quantos dias quer cozinhar.',
    () => [
      columns(field('Adultos', 'people', integer(1, 10)), field('Crianças', 'children', integer(0, 10))),
      columns(field('Dias', 'days', integer(1, 7)), field('Refeições por dia', 'meals', {}, [[1, 'Jantar'], [2, 'Almoço e jantar']])),
      element('p', 'Cada criança conta como meia porção de adulto.', 'muted')
    ]],
  ['Sua compra', 'Quanto quer gastar?', 'O total inclui as embalagens que você precisa comprar. Os preços do catálogo são estimativas.',
    () => [field('Mercado', 'market', {}, markets.map(name => [name, name])), customMarketField(), ...budgetFields()]],
  ['Seu gosto', 'O que pode ir no prato?', 'Você pode montar agora ou ajustar os detalhes antes.',
    () => [
      field('Tipo de alimentação', 'diet', {}, Object.entries(dietNames)),
      field('Ingredientes a excluir', 'exclude', {placeholder: 'Ex.: frango, queijo', maxLength: 400}),
      allergenOptions(),
      element('p', 'Em caso de alergia, confira rótulos e contaminação cruzada.', 'muted'),
      optionalSettings()
    ]]
];

const allergens = [['gluten', 'Massas com trigo'], ['dairy', 'Leite e derivados'], ['eggs', 'Ovos'], ['fish', 'Peixe']];

function allergenOptions() {
  const group = element('fieldset', undefined, 'options');
  group.setAttribute('aria-label', 'Ingredientes a evitar');
  for (const [value, name] of allergens) {
    const label = element('label', undefined, 'option');
    const input = element('input');
    Object.assign(input, {type: 'checkbox', name: 'allergens', value, checked: draft.allergens.includes(value)});
    label.append(input, element('span', name));
    group.append(label);
  }
  return group;
}

function budgetFields() {
  const exact = field('Limite em reais', 'budget', {...integer(1, 999999), step: 0.01});
  const rangeLabel = element('label', 'Ajustar limite', 'field');
  const range = element('input');
  Object.assign(range, {type: 'range', id: 'budget-range', min: 1, max: Math.max(1000, Math.ceil(draft.budget)), step: 1, value: Math.round(draft.budget)});
  rangeLabel.append(range);
  const perMeal = element('p', budgetPerMeal(), 'muted');
  perMeal.id = 'budget-per-meal';
  return [exact, rangeLabel, perMeal];
}

function budgetPerMeal() {
  return money(draft.budget * 100 / (draft.days * draft.meals * servings(draft))) + ' de limite por porção planejada';
}

function customMarketField() {
  const wrapper = field('Nome do mercado', 'customMarket', {maxLength: 70, placeholder: 'Ex.: Mercado do bairro'});
  const input = wrapper.querySelector('input');
  wrapper.hidden = draft.market !== 'Outro mercado';
  input.disabled = wrapper.hidden;
  input.required = !wrapper.hidden;
  return wrapper;
}

let previewTimer;
function updatePreview() {
  clearTimeout(previewTimer);
  const prices = pricesFor(draft);
  const people = servings(draft);
  const pins = !nextWeek && state.config?.meals === draft.meals ? state.plan?.pins : {};
  const plan = generate({...draft, people, pins}, state.stock, prices);
  const preview = element('div');
  let announcement = 'Nenhuma receita compatível.';
  if (plan) {
    const total = cost(plan.ids, people, state.stock, prices);
    const head = element('div', undefined, 'preview-total');
    head.append(element('span', count(plan.ids.length, 'refeição', 'refeições') + ' · compra estimada', 'caption'), element('strong', money(total), 'amount'));
    preview.append(head);
    const limit = Math.round(draft.budget * 100);
    if (total > limit) preview.append(element('p', money(total - limit) + ' acima do limite', 'warning'));
    const recipe = recipes[plan.ids[0]];
    announcement = 'Compra estimada: ' + money(total) + '. Primeiro prato: ' + recipe.name + '.';
    const sample = element('div', undefined, 'preview-meal');
    const body = element('div');
    body.append(element('span', 'Um prato da sua semana', 'caption'), element('strong', recipe.name));
    sample.append(...recipePhoto(recipe), body);
    preview.append(sample);
  } else {
    preview.append(element('p', 'Nenhuma receita combina com essas escolhas.', 'warning'));
  }
  $('preview').replaceChildren(preview);
  if ($('preview-update').textContent !== announcement) $('preview-update').textContent = announcement;
}
function queuePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(updatePreview, 160);
}

function syncDraft() {
  const form = $('quiz-form');
  const data = new FormData(form);
  if (form.querySelector('[name=allergens]')) draft.allergens = data.getAll('allergens');
  for (const [name, value] of data) {
    if (name === 'allergens') continue;
    const input = form.elements.namedItem(name);
    if (typeof defaults[name] === 'number') {
      if (input.validity.valid && value !== '') draft[name] = Number(value);
    } else {
      draft[name] = value;
    }
  }
  state.draft = {key: steps[step][0], values: draft, week: nextWeek};
  save();
}

function renderStep(focus = true) {
  const [label, title, hint, fields] = steps[step];
  $('step-label').textContent = label;
  $('step-count').textContent = (step + 1) + ' de ' + steps.length;
  $('progress').max = steps.length;
  $('progress').value = step + 1;
  $('question').textContent = title;
  $('hint').textContent = hint;
  $('fields').replaceChildren(...fields());
  updatePreview();
  $('next').textContent = step === steps.length - 1 ? 'Montar meu cardápio →' : 'Continuar →';
  $('back').textContent = step === 0 && !state.plan ? '← Início' : '← Voltar';
  $('back').style.visibility = step === 0 && state.plan ? 'hidden' : '';
  $('error').hidden = true;
  if (focus) {
    window.scrollTo(0, 0);
    $('question').focus({preventScroll: true});
  }
}

$('quiz-form').addEventListener('input', event => {
  if (event.target.id === 'budget-range') $('quiz-form').elements.budget.value = event.target.value;
  syncDraft();
  if ($('budget-per-meal')) {
    $('budget-range').max = Math.max(1000, Math.ceil(draft.budget));
    $('budget-range').value = Math.round(draft.budget);
    $('budget-per-meal').textContent = budgetPerMeal();
  }
  if (event.target.name === 'market') {
    $('quiz-form').elements.customMarket.closest('label').replaceWith(customMarketField());
  }
  queuePreview();
});

$('back').onclick = () => {
  syncDraft();
  if (step === 0) {
    $('onboarding').hidden = true;
    $('welcome').hidden = false;
    $('start').focus();
    return;
  }
  state.draft.key = steps[--step][0];
  save();
  renderStep();
};

const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
function generationStatus(message) {
  $('generation-status').hidden = !message;
  $('generation-status').textContent = message;
  for (const id of ['next', 'back', 'resume']) $(id).disabled = !!message;
}

$('quiz-form').onsubmit = async event => {
  event.preventDefault();
  if ($('next').disabled) return;
  syncDraft();
  if (step < steps.length - 1) {
    if (steps[step][0] === 'Sua compra' && !marketName(draft)) {
      const input = $('quiz-form').elements.customMarket;
      input.value = '';
      input.reportValidity();
      return;
    }
    state.draft.key = steps[++step][0];
    save();
    renderStep();
    return;
  }
  const config = {...draft};
  const pins = !nextWeek && state.config?.meals === config.meals ? state.plan?.pins : {};
  generationStatus('Conferindo as receitas compatíveis…');
  await paint();
  const candidates = compatibleRecipes(config);
  if (candidates.length) {
    generationStatus('Montando a semana e calculando as compras…');
    await paint();
  }
  const plan = candidates.length ? generate({...config, people: servings(config), pins}, state.stock, pricesFor(config)) : null;
  generationStatus('');
  if (!plan) {
    $('error').textContent = 'Nenhuma receita combina com essas escolhas. Volte e revise a meta de proteína, os ingredientes ou o tempo de preparo.';
    $('error').hidden = false;
    return;
  }
  plan.pins = Object.fromEntries(Object.entries(pins ?? {}).filter(([slot, id]) => plan.ids[slot] === id));
  if (nextWeek) archiveCurrent();
  Object.assign(state, {config, plan, checked: {}, draft: null, week: nextWeek ?? state.week});
  nextWeek = null;
  save();
  day = 0;
  showDashboard();
};

function openWizard() {
  $('welcome').hidden = true;
  $('dashboard').hidden = true;
  $('onboarding').hidden = false;
  $('resume').hidden = !state.plan;
  $('resume').textContent = nextWeek ? 'Voltar à semana salva' : 'Ver semana salva';
  renderStep();
}
$('edit').onclick = () => {
  nextWeek = null;
  const editingCurrent = state.draft && !state.draft.week;
  draft = {...defaults, ...state.config, ...(editingCurrent ? state.draft.values : {})};
  step = editingCurrent ? restoredStep() : 0;
  openWizard();
};
$('resume').onclick = () => showDashboard();

const shoppingRows = () => calculate(state.plan.ids, servings(state.config), state.stock, pricesFor(state.config)).filter(row => row.packs);
const sum = rows => rows.reduce((total, row) => total + row.cents, 0);

const foodPhotos = [
  'frango-acebolado', 'omelete-legumes', 'carne-batatas', 'macarrao-tomate',
  'lentilha-arroz', 'frango-cremoso', 'sardinha-batatas', 'abobrinha-recheada',
  'feijao-ovos', 'frango-mandioca', 'macarrao-sardinha', 'repolho-carne',
  'batata-gratinada', 'arroz-frango-cenoura', 'ensopado-lentilha', 'ovos-molho',
  'macarrao-bolonhesa', 'frango-repolho', 'arroz-legumes-ovo', 'escondidinho-mandioca'
];
function recipePhoto(recipe, eager = false) {
  if (!foodPhotos[recipe.id]) return [];
  const img = element('img', undefined, 'recipe-photo');
  Object.assign(img, {src: 'fotos/' + foodPhotos[recipe.id] + '.webp', alt: '', width: 480, height: 480, loading: eager ? 'eager' : 'lazy', decoding: 'async'});
  return [img];
}

function renderExamples() {
  for (const id of [0, 16, 14]) {
    const recipe = recipes[id];
    const card = element('article', undefined, 'example-dish');
    const body = element('div');
    body.append(element('h3', recipe.name), element('p', money(portionCost(recipe, {})) + ' / pessoa', 'dish-price'));
    card.append(...recipePhoto(recipe, true), body);
    $('example-dishes').append(card);
  }
}

function renderPlan() {
  const {config, plan} = state;
  const prices = pricesFor(config);
  const rows = shoppingRows();
  const total = sum(rows);
  const checked = rows.filter(row => state.checked[row.name]).length;
  $('shopping-shortcut').textContent = rows.length
    ? 'Compras · ' + checked + ' de ' + rows.length + ' marcados'
    : 'Compras · despensa suficiente';
  const budget = Math.round(config.budget * 100);
  const savedFromStock = cost(plan.ids, servings(config), {}, prices) - total;
  $('plan-meta').textContent = weekLabel(state.week) + ' · ' + count(plan.ids.length, 'refeição', 'refeições') + ' · ' + marketName(config);
  const summary = $('summary');
  summary.replaceChildren();
  const metrics = [
    ['Compra estimada', total, 'Por embalagens, com preços editáveis'],
    ['Limite semanal', budget, total <= budget ? money(budget - total) + ' disponíveis' : money(total - budget) + ' acima do limite'],
    ['Economia com a despensa', savedFromStock, 'Comparada à mesma compra sem estoque']
  ];
  for (const [label, value, description] of metrics) {
    const metric = element('div');
    metric.append(element('p', label, 'caption'), element('strong', money(value), 'amount'),
      element('p', description, label === 'Limite semanal' && total > budget ? 'warning' : 'muted'));
    summary.append(metric);
  }
  const days = $('days');
  days.replaceChildren();
  for (let i = 0; i < config.days; i++) {
    const date = weekDate(state.week);
    date.setDate(date.getDate() + i);
    const name = date.toLocaleDateString('pt-BR', {weekday: 'short'}).replace('.', '');
    const dayRecipes = plan.ids.slice(i * config.meals, (i + 1) * config.meals).map(id => recipes[id]);
    const button = element('button', undefined, 'week-day');
    button.append(element('span', name, 'day-name'), element('span', dayRecipes.map(r => r.name).join(' · '), 'day-dishes'));
    button.setAttribute('aria-pressed', String(i === day));
    button.onclick = () => {
      day = i;
      renderPlan();
      days.children[i].focus({preventScroll: true});
      days.children[i].scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
    };
    days.append(button);
  }
  $('cards').replaceChildren();
  plan.ids.slice(day * config.meals, (day + 1) * config.meals).forEach((id, i) => {
    const recipe = recipes[id];
    const card = element('article', undefined, 'recipe');
    const meal = config.meals === 2 && i === 0 ? 'Almoço' : 'Jantar';
    const index = day * config.meals + i;
    const title = element('button', recipe.name, 'recipe-title');
    title.onclick = () => openRecipe(recipe, servings(config));
    const heading = element('h2');
    heading.append(title);
    const costLabel = money(portionCost(recipe, prices)) + ' / porção em ingredientes';
    card.append(...recipePhoto(recipe), element('p', meal + ' · ' + recipe.time + ' min', 'caption'), heading, element('p', costLabel, 'muted'));
    const tools = element('div', undefined, 'toolbar');
    const swap = element('button', 'Trocar', 'quiet');
    swap.onclick = () => showSwaps(index, total, budget, prices);
    const pin = toggleButton('Fixar', plan.pins?.[index] === id, active => {
      plan.pins ??= {};
      if (active) plan.pins[index] = id;
      else delete plan.pins[index];
    });
    const cooked = toggleButton('Já cozinhei', plan.cooked?.[index] === id, active => {
      plan.cooked ??= {};
      if (active) plan.cooked[index] = id;
      else delete plan.cooked[index];
      card.classList.toggle('is-cooked', active);
    });
    card.classList.toggle('is-cooked', plan.cooked?.[index] === id);
    tools.append(swap, pin, favoriteButton(id), cooked);
    card.append(nutritionStrip(recipe), tools);
    $('cards').append(card);
  });
}

function toggleButton(label, selected, update) {
  const button = element('button', label, 'quiet');
  button.setAttribute('aria-pressed', String(selected));
  button.onclick = () => {
    const active = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(active));
    update(active);
    save();
  };
  return button;
}

function favoriteButton(id, onUpdate = () => {}) {
  return toggleButton('Favoritar', !!state.favorites[id], active => {
    if (active) state.favorites[id] = true;
    else delete state.favorites[id];
    onUpdate();
  });
}

function openDialog(title, ...content) {
  $('dialog-title').textContent = title;
  $('dialog-content').replaceChildren(...content);
  $('recipe-dialog').showModal();
}

function nutritionStrip(recipe) {
  const {energy, protein, carbs, fat} = nutrients(recipe);
  const group = element('dl', undefined, 'nutrition');
  group.setAttribute('aria-label', 'Estimativa por porção');
  for (const [label, amount] of [['Energia', Math.round(energy) + ' kcal'], ['Proteína', Math.round(protein) + ' g'], ['Carboidrato', Math.round(carbs) + ' g'], ['Gordura', Math.round(fat) + ' g']]) {
    const item = element('div');
    item.append(element('dt', label), element('dd', amount));
    group.append(item);
  }
  return group;
}

function openRecipe(recipe, people) {
  const list = element('ul');
  for (const [name, quantity] of Object.entries(recipe.items)) {
    list.append(element('li', name + ' · ' + (quantity * people).toLocaleString('pt-BR') + ' g'));
  }
  openDialog(recipe.name,
    ...recipePhoto(recipe), element('p', recipe.time + ' min · ' + people.toLocaleString('pt-BR') + ' porções', 'caption'),
    nutritionStrip(recipe), element('p', 'Estimativas por porção com base na composição dos ingredientes (TACO). Marcas e preparo podem alterar os valores.', 'muted'),
    element('h3', 'Ingredientes'), list, element('h3', 'Modo de preparo'), element('p', recipe.method));
}

function showSwaps(index, total, budget, prices) {
  const {plan, config} = state;
  const choices = plan.allowed.filter(id => id !== plan.ids[index]).map(id => {
    const ids = [...plan.ids];
    ids[index] = id;
    return {id, ids, total: cost(ids, servings(config), state.stock, prices)};
  }).filter(choice => choice.total <= Math.max(budget, total)).sort((a, b) => a.total - b.total);

  const list = element('div');
  for (const choice of choices) {
    const row = element('div', undefined, 'swap-choice');
    const description = element('div');
    const diff = choice.total - total;
    const impact = diff < 0 ? 'Economiza ' + money(-diff) : diff > 0 ? '+' + money(diff) + ' na compra' : 'Mesmo total';
    description.append(element('strong', recipes[choice.id].name),
      element('p', impact, 'swap-impact' + (diff < 0 ? ' saving' : '')),
      element('p', 'Novo total: ' + money(choice.total), 'muted'));
    const select = element('button', 'Escolher', 'quiet');
    select.setAttribute('aria-label', 'Escolher ' + recipes[choice.id].name);
    select.onclick = () => {
      plan.ids = choice.ids;
      if (plan.pins) delete plan.pins[index];
      if (plan.cooked) delete plan.cooked[index];
      state.checked = {};
      save();
      $('recipe-dialog').close();
      renderPlan();
      $('cards').children[index % config.meals]?.querySelector('button').focus();
      notify('Troca feita. ' + impact + '. Novo total: ' + money(choice.total) + '.');
    };
    row.append(...recipePhoto(recipes[choice.id]), description, select);
    list.append(row);
  }
  openDialog('Trocar refeição', choices.length ? list : element('p', 'Nenhuma substituição mantém o custo dentro do limite atual.'));
}

function renderLibrary() {
  const search = $('recipe-search').value.trim().toLocaleLowerCase('pt-BR');
  const favoriteOnly = $('only-favorites').getAttribute('aria-pressed') === 'true';
  const list = $('library-list');
  list.replaceChildren();
  for (const recipe of recipes.filter(r => r.name.toLocaleLowerCase('pt-BR').includes(search) && (!favoriteOnly || state.favorites[r.id]))) {
    const card = element('article', undefined, 'recipe');
    const title = element('button', recipe.name, 'recipe-title');
    title.onclick = () => openRecipe(recipe, servings(state.config));
    card.append(title, element('p', recipe.time + ' min', 'caption'), favoriteButton(recipe.id, () => { if (favoriteOnly) renderLibrary(); }));
    list.append(card);
  }
  if (!list.children.length) list.append(element('p', favoriteOnly && !search ? 'Suas receitas favoritas aparecem aqui.' : 'Nenhuma receita encontrada.', 'muted'));
}

$('recipe-search').oninput = renderLibrary;
$('only-favorites').onclick = event => {
  const button = event.currentTarget;
  button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  renderLibrary();
};

const departments = {
  'Hortifruti': ['batata', 'cenoura', 'tomate', 'cebola', 'abobrinha', 'repolho', 'alho', 'mandioca'],
  'Carnes, ovos e laticínios': ['frango', 'carne', 'ovo', 'creme', 'queijo'],
  'Mercearia': ['arroz', 'feijão', 'macarrão', 'lentilha', 'óleo', 'sal', 'sardinha']
};

function renderShopping() {
  const rows = shoppingRows();
  const updateProgress = () => {
    const done = rows.filter(row => state.checked[row.name]).length;
    $('shopping-progress').textContent = rows.length ? done + ' de ' + rows.length + ' itens marcados' : 'Sua despensa já cobre este cardápio';
  };
  $('export').disabled = !rows.length;
  $('shopping').replaceChildren();
  updateProgress();
  for (const [section, names] of Object.entries(departments)) {
    const items = rows.filter(row => names.includes(row.name));
    if (!items.length) continue;
    const group = element('section', undefined, 'buy-group');
    group.append(element('h2', section));
    for (const row of items) {
      const label = element('label', undefined, 'buy-row');
      const checkbox = element('input');
      Object.assign(checkbox, {type: 'checkbox', checked: !!state.checked[row.name]});
      checkbox.onchange = () => {
        state.checked[row.name] = checkbox.checked;
        save();
        updateProgress();
      };
      const description = element('span');
      description.append(element('span', row.name, 'item-name'), element('small', row.packs + ' × ' + row.pack + ' g'));
      label.append(checkbox, description, element('strong', money(row.cents)));
      group.append(label);
    }
    $('shopping').append(group);
  }
}

function renderStock() {
  const market = marketName(state.config);
  $('stock-hint').textContent = 'Preços por embalagem em ' + market + '. Os valores iniciais são ilustrativos. O estoque é compartilhado entre mercados.';
  $('ingredients').replaceChildren();
  for (const [name, [pack, base]] of Object.entries(catalog)) {
    const row = element('div', undefined, 'stock-row');
    row.append(element('strong', name + ' · ' + pack + ' g'));
    const fields = columns();
    for (const [key, caption, increment] of [['stock', 'Estoque (g)', 1], ['prices', 'Preço (R$)', .01]]) {
      const label = element('label', caption, 'field');
      const input = element('input');
      Object.assign(input, {type: 'number', min: 0, step: increment, required: true});
      input.setAttribute('aria-label', caption + ' de ' + name);
      input.value = key === 'stock' ? state.stock[name] ?? 0 : pricesFor(state.config)[name] ?? base;
      input.onchange = () => {
        if (!input.reportValidity()) return;
        if (key === 'stock') state.stock[name] = Number(input.value);
        else if (market === defaults.market) state.prices[name] = Number(input.value);
        else state.marketPrices = {...state.marketPrices, [market]: {...pricesFor(state.config), [name]: Number(input.value)}};
        state.checked = {};
        save();
      };
      label.append(input);
      fields.append(label);
    }
    row.append(fields);
    $('ingredients').append(row);
  }
}

function openTab(tab, focus = true) {
  const renderers = {plan: renderPlan, shop: renderShopping, stock: renderStock, library: renderLibrary};
  for (const id of Object.keys(renderers)) $(id).hidden = id !== tab;
  for (const button of document.querySelectorAll('[data-tab]')) {
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  renderers[tab]();
  if (focus) {
    window.scrollTo(0, 0);
    $(tab).querySelector('h1').focus({preventScroll: true});
  }
}

function showDashboard(focus = true) {
  $('onboarding').hidden = true;
  $('resume').hidden = true;
  $('dashboard').hidden = false;
  openTab('plan', focus);
}

for (const button of document.querySelectorAll('[data-tab]')) button.onclick = () => openTab(button.dataset.tab);

$('export').onclick = () => {
  const text = shoppingRows().map(row => row.name + ': ' + row.packs + ' × ' + row.pack + ' g - ' + money(row.cents)).join('\n');
  const link = element('a');
  link.href = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
  link.download = 'compras.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

$('weeks').onclick = () => {
  const history = element('div', undefined, 'toolbar');
  for (const key of [...new Set([state.week, ...Object.keys(state.weeks)])].sort().reverse()) {
    const button = element('button', weekLabel(key), 'quiet');
    button.disabled = key === state.week;
    button.onclick = () => { $('recipe-dialog').close(); loadWeek(key); };
    history.append(button);
  }
  openDialog('Semanas salvas', history);
};

$('next-week').onclick = () => {
  const target = weekKey(1, weekDate(state.week));
  if (state.weeks[target]) {
    loadWeek(target);
    return;
  }
  nextWeek = target;
  draft = {...defaults, ...state.config, ...(state.draft?.week === target ? state.draft.values : {})};
  step = state.draft?.week === target ? restoredStep() : 0;
  state.draft = {key: steps[step][0], values: draft, week: nextWeek};
  save();
  openWizard();
};

$('shopping-shortcut').onclick = () => openTab('shop');
$('start').onclick = () => { step = 0; openWizard(); };
for (const market of markets.slice(1)) {
  const button = element('button', market, 'quiet');
  button.onclick = () => {
    draft.market = market;
    step = 0;
    state.draft = {key: steps[step][0], values: draft, week: nextWeek};
    save();
    openWizard();
  };
  $('market-shortcuts').append(button);
}
renderExamples();
if (state.draft) {
  step = restoredStep();
  openWizard();
} else if (state.plan) showDashboard(false);
else $('welcome').hidden = false;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
