// calculadora-script.js
// Código responsável por fazer toda a lógica da calculadora funcionar.
// Escrito para ser fácil de entender, modificar e crescer conforme você precisar.

// --- Funções Úteis ---
// Formata números para o padrão de moeda brasileiro.
const fmt = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
// Atalho para selecionar elementos.
const qs = (sel) => document.querySelector(sel);

// Pegando elementos importantes da página
const serviceType = qs('#serviceType');
const interpretationFields = qs('#interpretationFields');
const translationFields = qs('#translationFields');
const calculateBtn = qs('#calculateBtn');
const resetBtn = qs('#resetBtn');
const resultDiv = qs('#result');
const form = qs('#budgetForm');

// Campos da parte de Interpretação
const eventMinutes = qs('#eventMinutes');
const eventType = qs('#eventType');
const recorded = qs('#recorded');

// Campos da parte de Tradução
const videoMinutes = qs('#videoMinutes');
const materialType = qs('#materialType');
const captioning = qs('#captioning');

// Efeito visual quando o usuário clica em um campo
form.addEventListener('focusin', (e) => {
  const el = e.target.closest('input,select,textarea');
  if (el) el.classList.add('focused');
});
form.addEventListener('focusout', (e) => {
  const el = e.target.closest('input,select,textarea');
  if (el) el.classList.remove('focused');
});

// Criando um efeito de clique (ripple) para deixar a experiência mais viva
function ripple(e){
  const btn = e.currentTarget;
  const circle = document.createElement('span');
  circle.className = 'ripple';
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  circle.style.width = circle.style.height = size + 'px';
  circle.style.left = (e.clientX - rect.left - size/2) + 'px';
  circle.style.top = (e.clientY - rect.top - size/2) + 'px';
  btn.appendChild(circle);
  setTimeout(()=> circle.remove(), 600);
}
calculateBtn.addEventListener('click', ripple);
resetBtn.addEventListener('click', ripple);

// Alterna entre os dois tipos de formulários
serviceType.addEventListener('change', () => {
  if (serviceType.value === 'interpretacao'){
    interpretationFields.classList.remove('hidden');
    translationFields.classList.add('hidden');
  } else {
    interpretationFields.classList.add('hidden');
    translationFields.classList.remove('hidden');
  }
  hideResult();
});

serviceType.dispatchEvent(new Event('change'));

// ----------- Cálculos de Interpretação -----------
function calculateInterpretation(){
  const minutes = Number(eventMinutes.value) || 0;
  const type = eventType.value;
  const isRecorded = recorded.value === 'sim';

  // Valor base dependendo do tipo do evento
  const hourlyRate = (type === 'artistico') ? 192 : 144;

  // Regras de quantidade de intérpretes
  let interpreters = 1;
  if (minutes > 60) interpreters = 2;

  const totalHours = minutes / 60;
  const valueHours = hourlyRate * interpreters * totalHours;

  // Direito de imagem só entra se o cliente marcar
  const imagePct = isRecorded ? 0.10 : 0;
  const imageFee = valueHours * imagePct;
  const totalToPay = valueHours + imageFee;
  const tax = totalToPay * 0.155;

  return {
    hourlyRate, interpreters, totalHours, valueHours,
    imagePct, imageFee, totalToPay, tax, minutes
  };
}

// ----------- Cálculos de Tradução -----------
function calculateTranslation(){
  const minutes = Number(videoMinutes.value) || 0;
  const type = materialType.value;
  const hasCaption = captioning.value === 'sim';

  // Definindo valor por minuto de acordo com o material
  let perMinute = 60;
  if (type === 'propaganda') perMinute = 250;
  else perMinute = hasCaption ? 96 : 60;

  const valueBase = perMinute * minutes;
  const imagePct = 0.30;
  const imageFee = valueBase * imagePct;
  const totalToPay = valueBase + imageFee;
  const tax = totalToPay * 0.155;

  return { perMinute, minutes, valueBase, imagePct, imageFee, totalToPay, tax };
}

// Limpa a área de resultado
function hideResult(){
  resultDiv.classList.add('hidden');
  resultDiv.innerHTML = '';
}

// Pequeno aviso bonitinho no canto
function showToast(message){
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(()=> t.classList.add('visible'), 20);
  setTimeout(()=> t.classList.remove('visible'), 2500);
  setTimeout(()=> t.remove(), 3000);
}

// Guardando últimos orçamentos só pra ajudar em revisões futuras
function pushHistory(item){
  try{
    const key = 'budgetHistory_v1';
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift({ts: Date.now(), ...item});
    if (arr.length > 10) arr.splice(10);
    localStorage.setItem(key, JSON.stringify(arr));
  }catch(e){ console.warn('Não foi possível salvar no histórico', e); }
}

// Exibição dos resultados de Interpretação
function renderInterpretation(r){
  resultDiv.innerHTML = '';
  const title = document.createElement('h3');
  title.textContent = 'Resultado — Interpretação';
  resultDiv.appendChild(title);

  const lines = [
    ['Valor da hora por intérprete', fmt(r.hourlyRate)],
    ['Intérpretes necessários', r.interpreters],
    ['Tempo total (horas)', Number(r.totalHours.toFixed(2)) + ' h'],
    ['Valor total das horas', fmt(r.valueHours)],
    ['Acréscimo por direito de imagem', (r.imagePct*100) + '%'],
    ['Valor do direito de imagem', fmt(r.imageFee)],
    ['Total a pagar', fmt(r.totalToPay)],
    ['Imposto (15,5%)', fmt(r.tax)],
  ];

  lines.forEach(([k,v]) => {
    const p = document.createElement('p');
    p.innerHTML = `<strong>${k}:</strong> <span class="mono">${v}</span>`;
    resultDiv.appendChild(p);
  });

  resultDiv.classList.remove('hidden');
  resultDiv.classList.add('slide-up');

  pushHistory({type: 'interpretacao', minutes: r.minutes, total: r.totalToPay});
}

// Exibição dos resultados de Tradução
function renderTranslation(r){
  resultDiv.innerHTML = '';
  const title = document.createElement('h3');
  title.textContent = 'Resultado — Tradução';
  resultDiv.appendChild(title);

  const lines = [
    ['Valor por minuto', fmt(r.perMinute)],
    ['Duração total', r.minutes + ' min'],
    ['Valor base', fmt(r.valueBase)],
    ['Acréscimo por direito de imagem', (r.imagePct*100) + '%'],
    ['Valor do direito de imagem', fmt(r.imageFee)],
    ['Total a pagar', fmt(r.totalToPay)],
    ['Imposto (15,5%)', fmt(r.tax)],
  ];

  lines.forEach(([k,v]) => {
    const p = document.createElement('p');
    p.innerHTML = `<strong>${k}:</strong> <span class="mono">${v}</span>`;
    resultDiv.appendChild(p);
  });

  resultDiv.classList.remove('hidden');
  resultDiv.classList.add('slide-up');

  pushHistory({type: 'traducao', minutes: r.minutes, total: r.totalToPay});
}

// Verificações simples antes de calcular
function validate(){
  if (serviceType.value === 'interpretacao'){
    if ((Number(eventMinutes.value) || 0) <= 0){
      showToast('Por favor, informe um tempo válido para o evento.');
      return false;
    }
  } else {
    if ((Number(videoMinutes.value) || 0) <= 0){
      showToast('Informe um tempo de vídeo maior que zero.');
      return false;
    }
  }
  return true;
}

// Botão principal: realiza os cálculos
calculateBtn.addEventListener('click', (e) => {
  e.preventDefault();
  if(!validate()) return;

  if (serviceType.value === 'interpretacao') renderInterpretation(calculateInterpretation());
  else renderTranslation(calculateTranslation());

  resultDiv.scrollIntoView({behavior:'smooth', block:'center'});
});

// Botão de reset limpa tudo
resetBtn.addEventListener('click', () => {
  // pequena pausa para garantir que o reset do formulário do browser tenha acontecido
  setTimeout(() => {
    // esconder resultado e limpar HTML interno
    hideResult();

    // resetar selects para o padrão (interpretação) e forçar o toggle
    serviceType.value = 'interpretacao';
    serviceType.dispatchEvent(new Event('change'));

    // limpar campos manualmente (caso o reset nativo não cubra tudo)
    qs('#client').value = '';
    qs('#eventName').value = '';
    qs('#address').value = '';
    qs('#eventMinutes').value = 60;
    qs('#recorded').value = 'nao';
    qs('#eventType').value = 'juridico';

    qs('#materialTitle').value = '';
    qs('#videoMinutes').value = 1;
    qs('#captioning').value = 'nao';
    qs('#materialType').value = 'videobook';
    qs('#editing').value = 'simples';
    qs('#description').value = '';

    // feedback visual
    showToast('Formulário reiniciado. Tudo limpo!');
  }, 40);
});

// Accessibility: garantir que o resultado seja anunciado por leitores de tela
if(!resultDiv.hasAttribute('role')){
  resultDiv.setAttribute('role', 'status');
  resultDiv.setAttribute('aria-live', 'polite');
}

