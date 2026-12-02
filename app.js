import {catalog, recipes, calculate, cost, generate} from './engine.js';

const $ = id => document.getElementById(id);
const state = {stock: {}, prices: {}, marketPrices: {}, checked: {}, config: null, plan: null, draft: null};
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
  diet: 'any', time: 60, oven: 'yes', exclude: ''
};
const dietNames = {any: 'Como de tudo', vegetarian: 'Vegetariana', vegan: 'Vegana'};
const goals = [
  ['economy', 'Gastar menos', 'Prioriza o custo da compra.'],
  ['time', 'Cozinhar mais rápido', 'Dá preferência aos pratos de menor preparo.'],
  ['variety', 'Variar o cardápio', 'Prefere repetir menos pratos.']
];
let draft = {...defaults, ...state.config, ...state.draft?.values};
let step = Math.min(6, Math.max(0, state.draft?.step || 0));
let day = 0;
let noticeTimer;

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
const steps = [
  ['Prioridade', 'O que facilita sua semana?', 'Escolha o que deve pesar mais na hora de montar seu cardápio.',
    () => [options('goal', goals, 'Prioridade do cardápio')]],
  ['Sua casa', 'Para quem você vai cozinhar?', 'Cada criança conta como meia porção de adulto.',
    () => [
      columns(field('Adultos', 'people', integer(1, 10)), field('Crianças', 'children', integer(0, 10))),
      columns(field('Dias', 'days', integer(1, 7)), field('Refeições por dia', 'meals', {}, [[1, 'Jantar'], [2, 'Almoço e jantar']]))
    ]],
  ['Mercado', 'Onde você costuma comprar?', 'Os preços são estimativas até você editar os valores na despensa. Cada mercado tem sua própria tabela.',
    () => [field('Mercado', 'market', {}, markets.map(name => [name, name])), customMarketField()]],
  ['Orçamento', 'Quanto quer gastar na compra?', 'O limite vale para as refeições escolhidas nesta semana.',
    () => [field('Limite em reais', 'budget', {...integer(1, 999999), step: 0.01})]],
  ['Alimentação', 'Como você prefere comer?', 'Escolha o tipo de alimentação e indique ingredientes do catálogo que quer evitar.',
    () => [
      options('diet', Object.entries(dietNames), 'Tipo de alimentação'),
      field('Ingredientes a excluir', 'exclude', {placeholder: 'Ex.: frango, queijo', maxLength: 400}),
      element('p', 'Separe os nomes por vírgula. Para alergias, confira ingredientes, rótulos e risco de contaminação cruzada.', 'muted')
    ]],
  ['Sua cozinha', 'Quanto tempo você tem para cozinhar?', 'O tempo inclui preparo e cozimento.',
    () => [field('Tempo máximo em minutos', 'time', integer(10, 999)), options('oven', [['yes', 'Tenho forno'], ['no', 'Prefiro receitas sem forno']], 'Disponibilidade de forno')]],
  ['Revisão', 'Confira sua semana', 'Você pode voltar e editar suas escolhas antes de montar o cardápio.',
    () => [makePreview(true)]]
];

function customMarketField() {
  const wrapper = field('Nome do mercado', 'customMarket', {maxLength: 70, placeholder: 'Ex.: Mercado do bairro'});
  const input = wrapper.querySelector('input');
  wrapper.hidden = draft.market !== 'Outro mercado';
  input.disabled = wrapper.hidden;
  input.required = !wrapper.hidden;
  return wrapper;
}

function makePreview(full = false) {
  const preview = element('div');
  const rows = [
    ['Refeições', count(draft.days * draft.meals, 'refeição', 'refeições')],
    ['Porções por refeição', servings(draft).toLocaleString('pt-BR')],
    ['Mercado', marketName(draft) || 'A definir'],
    ['Limite de compras', money(draft.budget * 100)],
    ['Alimentação', dietNames[draft.diet]],
    ['Tempo máximo', draft.time + ' min']
  ];
  if (full) rows.push(['Forno', draft.oven === 'yes' ? 'Disponível' : 'Sem forno'], ['Ingredientes a excluir', draft.exclude || 'Nenhum']);
  for (const [label, value] of rows) {
    const row = element('div', undefined, 'preview-row');
    row.append(element('span', label), element('strong', value));
    preview.append(row);
  }
  return preview;
}

function syncDraft() {
  const form = $('quiz-form');
  for (const [name, value] of new FormData(form)) {
    const input = form.elements.namedItem(name);
    if (typeof defaults[name] === 'number') {
      if (input.validity.valid && value !== '') draft[name] = Number(value);
    } else {
      draft[name] = value;
    }
  }
  state.draft = {step, values: draft};
  save();
}

function renderStep(focus = true) {
  const [label, title, hint, fields] = steps[step];
  $('step-label').textContent = label;
  $('step-count').textContent = (step + 1) + ' de ' + steps.length;
  $('progress').value = step + 1;
  $('question').textContent = title;
  $('hint').textContent = hint;
  $('fields').replaceChildren(...fields());
  $('preview').replaceChildren(makePreview());
  $('preview').closest('aside').hidden = step === steps.length - 1;
  $('next').textContent = step === steps.length - 1 ? 'Montar meu cardápio →' : 'Continuar →';
  $('back').style.visibility = step === 0 ? 'hidden' : '';
  $('error').hidden = true;
  if (focus) {
    window.scrollTo(0, 0);
    $('question').focus({preventScroll: true});
  }
}

$('quiz-form').addEventListener('input', event => {
  syncDraft();
  if (event.target.name === 'market') {
    $('quiz-form').elements.customMarket.closest('label').replaceWith(customMarketField());
  }
  $('preview').replaceChildren(makePreview());
});

$('back').onclick = () => {
  syncDraft();
  state.draft.step = --step;
  save();
  renderStep();
};

$('quiz-form').onsubmit = event => {
  event.preventDefault();
  syncDraft();
  if (step < steps.length - 1) {
    if (step === 2 && !marketName(draft)) {
      const input = $('quiz-form').elements.customMarket;
      input.value = '';
      input.reportValidity();
      return;
    }
    state.draft.step = ++step;
    save();
    renderStep();
    return;
  }
  const config = {...draft};
  const plan = generate({...config, people: servings(config)}, state.stock, pricesFor(config));
  if (!plan) {
    $('error').textContent = 'Nenhuma receita combina com essas escolhas. Volte e revise os ingredientes, o tipo de alimentação ou o tempo de preparo.';
    $('error').hidden = false;
    return;
  }
  Object.assign(state, {config, plan, checked: {}, draft: null});
  save();
  day = 0;
  showDashboard();
};

function openWizard() {
  $('dashboard').hidden = true;
  $('onboarding').hidden = false;
  $('resume').hidden = !state.plan;
  renderStep();
}
$('edit').onclick = () => {
  draft = {...defaults, ...state.config, ...state.draft?.values};
  step = state.draft?.step || 0;
  openWizard();
};
$('resume').onclick = () => showDashboard();

const shoppingRows = () => calculate(state.plan.ids, servings(state.config), state.stock, pricesFor(state.config)).filter(row => row.packs);
const sum = rows => rows.reduce((total, row) => total + row.cents, 0);

function renderPlan() {
  const {config, plan} = state;
  const prices = pricesFor(config);
  const total = sum(shoppingRows());
  const budget = Math.round(config.budget * 100);
  const savedFromStock = cost(plan.ids, servings(config), {}, prices) - total;
  $('plan-meta').textContent = count(plan.ids.length, 'refeição', 'refeições') + ' · ' + marketName(config);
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
    const button = element('button', 'Dia ' + (i + 1));
    button.setAttribute('aria-pressed', String(i === day));
    button.onclick = () => {
      day = i;
      renderPlan();
      days.children[i].focus();
    };
    days.append(button);
  }
  $('cards').replaceChildren();
  plan.ids.slice(day * config.meals, (day + 1) * config.meals).forEach((id, i) => {
    const recipe = recipes[id];
    const card = element('article', undefined, 'recipe');
    const meal = config.meals === 2 && i === 0 ? 'Almoço' : 'Jantar';
    card.append(element('p', meal + ' · ' + recipe.time + ' min', 'caption'), element('h2', recipe.name));
    const details = element('details');
    const ingredients = element('ul');
    for (const [name, quantity] of Object.entries(recipe.items)) ingredients.append(element('li', name + ' · ' + (quantity * servings(config)).toLocaleString('pt-BR') + ' g'));
    details.append(element('summary', 'Ingredientes e preparo'), ingredients, element('p', recipe.method));
    const swap = element('button', 'Trocar refeição', 'quiet');
    swap.setAttribute('aria-label', 'Trocar refeição de ' + meal.toLowerCase());
    swap.onclick = () => {
      const index = day * config.meals + i;
      const alternatives = plan.allowed.filter(other => other !== id).map(other => {
        const ids = [...plan.ids];
        ids[index] = other;
        return {ids, total: cost(ids, servings(config), state.stock, prices)};
      }).filter(other => other.total <= Math.max(budget, total)).sort((a, b) => a.total - b.total);
      if (!alternatives.length) {
        notify('Nenhuma substituição mantém o custo dentro do limite atual.');
        return;
      }
      plan.ids = alternatives[0].ids;
      state.checked = {};
      save();
      renderPlan();
      $('cards').children[i].querySelector('button').focus({preventScroll: true});
      notify('Refeição trocada. Lista de compras atualizada.');
    };
    card.append(details, swap);
    $('cards').append(card);
  });
}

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
  const renderers = {plan: renderPlan, shop: renderShopping, stock: renderStock};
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

if (state.plan && !state.draft) showDashboard(false);
else {
  $('resume').hidden = !state.plan;
  renderStep(false);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
