const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const rates = {
  prune12: 2000, prune23: 4000, prune34: 7000, prune4: 10000,
  trim12: 1000, trim23: 3000, trim34: 6000, trim4: 9000,
  fell12: 3000, fell23: 6000, fell34: 9000, fell45: 12000, fell56: 15000, fell7: 20000,
  stump12: 4000, stump24: 10000,
  machineWeed: 300, manualWeed: 600, hedge: 1500,
  spray12: 2000, spray23: 4000, spray34: 6000, spray4: 8000,
  leveling: 200, sheet: 2000, sheetPremium: 4000, gravel: 2000, handShears: 1000
};

const heightConfig = {
  pruning: [['12','1〜2m'],['23','2〜3m'],['34','3〜4m'],['4','4m以上']],
  treeTrim: [['12','1〜2m'],['23','2〜3m'],['34','3〜4m'],['4','4m以上']],
  felling: [['12','1〜2m'],['23','2〜3m'],['34','3〜4m'],['45','4〜5m'],['56','5〜6m'],['67','6〜7m（要見積り）'],['7','7m以上']],
  stump: [['12','1〜2m'],['24','2〜4m'],['4plus','4m以上（要見積り）']],
  spray: [['12','1〜2m'],['23','2〜3m'],['34','3〜4m'],['4','4m以上']]
};

function yen(n){ return Math.round(n).toLocaleString('ja-JP') + '円〜'; }
function isHeightService(t){ return ['pruning','treeTrim','felling','stump','spray'].includes(t); }
function isAreaService(t){ return ['machineWeed','manualWeed','leveling','sheet','sheetPremium','gravel','sheetGravel','sheetGravelPremium'].includes(t); }

function updateHeightOptions(){
  const type=$('#serviceSelect')?.value;
  if(!type || !isHeightService(type)) return;
  const select=$('#treeHeight'); const current=select.value; select.innerHTML='';
  heightConfig[type].forEach(([value,label])=>{ const op=document.createElement('option'); op.value=value; op.textContent=label; select.appendChild(op); });
  if([...select.options].some(o=>o.value===current)) select.value=current;
}

function rateForHeight(type,h){
  if(type==='pruning') return rates['prune'+h];
  if(type==='treeTrim') return rates['trim'+h];
  if(type==='felling') return h==='67' ? null : rates['fell'+h];
  if(type==='stump') return h==='4plus' ? null : rates['stump'+h];
  if(type==='spray') return rates['spray'+h];
  return null;
}

// Only fields for the selected job affect its estimate.
function validateQuantity(type){
  const error = $('#calcError');
  const visible = isHeightService(type) ? ['treeCount'] :
    isAreaService(type) ? ['areaSize'] : ['hedgeHeight','hedgeLength','hedgeDepth'];
  let message = '';
  for(const field of $$('.calc-form input[type="number"]')){
    const invalid = visible.includes(field.id) &&
      (!field.validity.valid || !Number.isFinite(field.valueAsNumber));
    field.setAttribute('aria-invalid', String(invalid));
    if(invalid && !message){
      if(field.id === 'treeCount') message = '本数は1以上の整数で入力してください。';
      else if(field.id === 'areaSize') message = '施工面積は1㎡以上、0.1㎡単位で入力してください。';
      else message = '高さ・長さ・奥行きは、それぞれ0.1m以上、0.1m単位で入力してください。';
    }
  }
  error.textContent = message;
  return !message;
}

function calculate(type){
  let amount=0, detail='', quoteOnly=false;
  if(isHeightService(type)){
    const h=$('#treeHeight').value, c=$('#treeCount').valueAsNumber;
    let rate=rateForHeight(type,h); const label=$('#treeHeight option:checked').textContent;
    if(rate==null){ quoteOnly=true; detail=`${$('#serviceSelect option:checked').textContent} ${label} × ${c}本`; $('#calcCaution').textContent='この高さは作業条件による差が大きいため、現地確認後のお見積りとなります。'; }
    else {
      if(type==='pruning' && $('#pineTree').checked) rate=Math.max(rate,10000);
      amount=rate*c;
      if(type==='treeTrim' && $('#handShears').checked) amount+=rates.handShears*c;
      detail=`${$('#serviceSelect option:checked').textContent} ${label} × ${c}本`;
      if(type==='pruning' && $('#pineTree').checked) detail+='（松）';
      if(type==='treeTrim' && $('#handShears').checked) detail+='（刈込バサミ）';
    }
  } else if(type==='hedge'){
    const h=$('#hedgeHeight').valueAsNumber, l=$('#hedgeLength').valueAsNumber, d=$('#hedgeDepth').valueAsNumber;
    const area=Math.round(h*l*100)/100; amount=rates.hedge*area; detail=`生垣の刈込 高さ${h}m × 長さ${l}m × 奥行き${d}m（概算${area}㎡）`;
    $('#calcCaution').textContent='生垣は高さ×長さを概算面積として計算しています。奥行き・形状・作業量は正式見積り時に反映します。';
  } else {
    const a=$('#areaSize').valueAsNumber; let rate=0;
    if(type==='machineWeed') rate=rates.machineWeed;
    if(type==='manualWeed') rate=rates.manualWeed;
    if(type==='leveling') rate=rates.leveling;
    if(type==='sheet') rate=rates.sheet;
    if(type==='sheetPremium') rate=rates.sheetPremium;
    if(type==='gravel') rate=rates.gravel;
    if(type==='sheetGravel') rate=rates.sheet+rates.gravel;
    if(type==='sheetGravelPremium') rate=rates.sheetPremium+rates.gravel;
    if(['sheet','sheetPremium','sheetGravel','sheetGravelPremium'].includes(type)){
      $('#calcCaution').textContent='防草シートの種類によって金額が変わります。整地・除草が必要な場合は別途となります。';
    }
    amount=rate*a; detail=`${$('#serviceSelect option:checked').textContent} ${a}㎡`;
  }
  const disposalValue=$('#disposalSelect').value;
  const disposalQuoteOnly=disposalValue==='small';
  if(disposalQuoteOnly){
    detail+='＋処分費（少量・別途お見積り）';
    $('#calcCaution').textContent+=($('#calcCaution').textContent?' ':'')+'少量の処分費は固定料金では計算せず、別途お見積りします。';
  }else if(disposalValue==='15000' || disposalValue==='30000'){
    const disposalFee=Number(disposalValue);
    amount+=disposalFee;
    detail+=disposalValue==='15000'?'＋処分費（軽トラ満載・軽量物）':'＋処分費（軽トラ満載・丸太など重量物）';
    $('#calcCaution').textContent+=($('#calcCaution').textContent?' ':'')+'処分料金は軽トラック1台・満載時の目安です。種類・重量・量や搬出条件によって変わります。';
  }
  amount=Math.round(amount);
  if(!Number.isSafeInteger(amount)){
    $('#calcError').textContent='数量が大きすぎるため試算できません。入力した値をご確認ください。';
    return null;
  }
  return {amount,detail,quoteOnly,disposalQuoteOnly};
}

const estimateItems = [];
let currentEstimate = null;

function refreshEstimate(){
  const type = $('#serviceSelect').value;
  $('#heightFields').classList.toggle('hidden', !isHeightService(type));
  $('#areaFields').classList.toggle('hidden', !isAreaService(type));
  $('#hedgeFields').classList.toggle('hidden', type !== 'hedge');
  $('#handShearsWrap').classList.toggle('hidden', type !== 'treeTrim');
  $('#pineWrap').classList.toggle('hidden', type !== 'pruning');
  $('#checkRate').href = 'price.html#rate-' + type;
  const label = $('#serviceSelect option:checked').textContent;
  $('#serviceName').hidden = label.length < 15;
  $('#serviceName').textContent = label;
  $('#calcCaution').textContent = '';
  $('#addFeedback').textContent = '';
  currentEstimate = validateQuantity(type) ? calculate(type) : null;
  $('#estimatePrice').textContent = currentEstimate ? estimatePriceLabel(currentEstimate) : '—';
  $('#estimateDetail').textContent = currentEstimate ? currentEstimate.detail : '入力内容をご確認ください。';
  $('#useEstimate').disabled = !currentEstimate;
  updateEstimateExport();
}

function estimatePriceLabel(item){
  if(item.quoteOnly && item.disposalQuoteOnly){
    return item.amount>0?`${yen(item.amount)} ＋ 作業費・処分費要お見積り`:'要お見積り';
  }
  if(item.quoteOnly){
    return item.amount>0?`${yen(item.amount)} ＋ 作業費要お見積り`:'要お見積り';
  }
  if(item.disposalQuoteOnly){
    return `${yen(item.amount)} ＋ 処分費要お見積り`;
  }
  return yen(item.amount);
}

function totalLabel(items){
  const known = items.reduce((total,item) => total+item.amount,0);
  const unpriced = items.some(item => item.quoteOnly || item.disposalQuoteOnly);
  if(!unpriced) return yen(known);
  return known ? yen(known)+' ＋ 要お見積り' : '要お見積り';
}

function renderEstimateItems(){
  const wrap = $('#estimateItems');
  wrap.replaceChildren();
  const count = estimateItems.length;
  $('#multiEstimate').hidden = count === 0;
  $('#listHeading').textContent = '追加した作業（'+count+'件）';
  estimateItems.forEach((item,index) => {
    const row=document.createElement('div');
    row.className='estimate-item';
    row.innerHTML='<span class="estimate-item-detail"></span><strong class="estimate-item-price"></strong><button class="estimate-item-remove" type="button">削除</button>';
    row.querySelector('.estimate-item-detail').textContent=item.detail;
    row.querySelector('.estimate-item-price').textContent=estimatePriceLabel(item);
    const remove=row.querySelector('button');
    remove.setAttribute('aria-label', (index+1)+'件目の'+item.detail+'を削除');
    remove.addEventListener('click',()=>{
      estimateItems.splice(index,1);
      renderEstimateItems();
      const buttons=$$('.estimate-item-remove');
      (buttons[Math.min(index,buttons.length-1)] || $('#useEstimate:not(:disabled)') || $('#serviceSelect')).focus();
    });
    wrap.appendChild(row);
  });
  $('#estimateTotal').textContent=totalLabel(estimateItems);
  $('#addFeedback').textContent = count ? '追加済み '+count+'件　合計 '+$('#estimateTotal').textContent : '';
  updateEstimateExport();
}

// A single estimate can be used immediately. Once there is a list, only
// entries deliberately added to it go into the draft (no double counting).
function updateEstimateExport(){
  const count=estimateItems.length;
  const items=count ? estimateItems : currentEstimate ? [currentEstimate] : [];
  const panel=$('#estimateExport');
  const mail=$('#mailEstimate');
  const preview=$('#estimateExportText');
  $('#estimateExportStatus').textContent='';
  panel.hidden=!items.length;
  if(!items.length){
    preview.value='';
    mail.removeAttribute('href');
    return;
  }
  $('#estimateExportTitle').textContent=count ? '追加した'+count+'件で相談する' : 'この作業について相談する';
  $('#estimateScope').textContent=count
    ? '一覧の作業だけをメールに含めます。入力中の作業も含める場合は、先に追加してください。'
    : 'このまま1件で相談できます。複数の作業をまとめる場合は、1件ずつ見積もりに追加してください。';
  const lines=['【庭のお手入れ・概算】'];
  items.forEach((item,i)=>{
    lines.push((i+1)+'. '+item.detail+'　'+estimatePriceLabel(item));
  });
  lines.push('合計目安　'+totalLabel(items));
  if(items.some(item=>item.disposalQuoteOnly || item.quoteOnly)){
    lines.push('※要お見積りの費用は合計に含みません。');
  }
  lines.push('※正式な料金は現地の状況や作業条件により変わります。');
  preview.value=lines.join('\n');
  const subject='mailto:underbeech0601@gmail.com?subject='+encodeURIComponent('庭のお手入れの見積もり相談');
  const body=['以下の内容で見積もりを相談したいです。','','作業場所（市区町村）　','希望時期　','お名前　','',...lines].join('\r\n');
  const url=subject+'&body='+encodeURIComponent(body);
  // Avoid truncating long estimates in mail clients. Always offer a full copy.
  const fits=url.length<=1900;
  mail.href=fits ? url : subject;
  $('#mailLabel').textContent=fits ? 'メールの下書きを作る' : 'メールアプリを開く';
  $('#mailHelp').textContent=(fits
    ? 'メールアプリに内訳が入ります。市区町村と希望時期を記入し、写真があれば添付してください。'
    : '内訳が長いため、先に「見積もり内容をコピー」を押してからメール本文に貼り付けてください。')+'自動送信はされません。';
}

async function copyEstimate(){
  const field=$('#estimateExportText');
  if(!field.value) return;
  let copied=false;
  if(navigator.clipboard && window.isSecureContext){
    try{ await navigator.clipboard.writeText(field.value); copied=true; }catch(error){}
  }
  if(!copied){
    $('#copyPreview').open=true;
    field.focus();
    field.select();
    try{ copied=document.execCommand('copy'); }catch(error){}
  }
  $('#estimateExportStatus').textContent=copied
    ? 'コピーしました。メールなどに貼り付けてご利用ください。'
    : '下の内訳を選択してコピーしてください。';
  if(copied) sendAnalyticsEvent('estimate_copy',{tool:'price_estimator'});
}

const serviceSelect=$('#serviceSelect');
if(serviceSelect){
  const requested=new URLSearchParams(window.location.search).get('service');
  if([...serviceSelect.options].some(option=>option.value===requested)) serviceSelect.value=requested;
  serviceSelect.addEventListener('change',()=>{
    updateHeightOptions();
    $('#handShears').checked=false;
    $('#pineTree').checked=false;
    refreshEstimate();
  });
  $$('.calc-form input, .calc-form select:not(#serviceSelect)').forEach(field=>field.addEventListener('input',refreshEstimate));
  $('#useEstimate').addEventListener('click',()=>{
    refreshEstimate();
    if(!currentEstimate) return;
    if(!Number.isSafeInteger(estimateItems.reduce((sum,item)=>sum+item.amount,currentEstimate.amount))){
      $('#calcError').textContent='合計額が大きすぎるため追加できません。数量をご確認ください。';
      return;
    }
    estimateItems.push(currentEstimate);
    renderEstimateItems();
    sendAnalyticsEvent('estimate_check',{tool:'price_estimator'});
  });
  $('#clearEstimateItems').addEventListener('click',()=>{
    estimateItems.length=0;
    renderEstimateItems();
    serviceSelect.focus();
  });
  $('#copyEstimateDetails').addEventListener('click',copyEstimate);
  updateHeightOptions();
  refreshEstimate();
  $('#calculator').hidden=false;
}

// Keep the price list collapsed until a visitor selects a specific service.
if($('#treePrice')){
  function revealRate(){
    const target=document.getElementById(window.location.hash.slice(1));
    if(!target?.matches('details.rate-accordion, details.price-conditions')) return;
    target.open=true;
    target.scrollIntoView({block:'start', behavior:'instant'});
  }
  window.addEventListener('hashchange',revealRate);
  $('.rate-jumps a[href="#priceConditions"]')?.addEventListener('click',()=>{
    $('#priceConditions').open=true;
  });
  revealRate();
}

const mobileMenu=$('#mobileMenu');
const menuBtn=$('#menuBtn');
const menuClose=$('#menuClose');
let menuReturnFocus=null;

function setMenu(open,{restoreFocus=true}={}){
  if(!mobileMenu) return;
  mobileMenu.classList.toggle('open',open);
  mobileMenu.setAttribute('aria-hidden',String(!open));
  menuBtn?.setAttribute('aria-expanded',String(open));
  document.body.classList.toggle('menu-open',open);
  if(open){
    menuReturnFocus=document.activeElement;
    requestAnimationFrame(()=>menuClose?.focus());
  }else if(restoreFocus && menuReturnFocus instanceof HTMLElement){
    menuReturnFocus.focus();
  }
}
function closeMenu(options){ setMenu(false,options); }
menuBtn?.addEventListener('click',()=>setMenu(true));
menuClose?.addEventListener('click',()=>closeMenu());
$$('#mobileMenu a').forEach(a=>a.addEventListener('click',()=>closeMenu({restoreFocus:false})));
mobileMenu?.addEventListener('click',e=>{ if(e.target===mobileMenu) closeMenu(); });
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && mobileMenu?.classList.contains('open')) closeMenu();
  if(e.key==='Tab' && mobileMenu?.classList.contains('open')){
    const focusables=[...mobileMenu.querySelectorAll('a,button')].filter(el=>!el.disabled);
    if(!focusables.length) return;
    const first=focusables[0], last=focusables[focusables.length-1];
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});
window.addEventListener('resize',()=>{ if(window.innerWidth>950 && mobileMenu?.classList.contains('open')) closeMenu({restoreFocus:false}); });

const headerEl=$('.header'); const navItems=$$('[data-nav-target]');
const tracked=$$('main section[id], footer[id]').filter(section=>navItems.some(link=>link.dataset.navTarget===section.id));
function refreshHeader(){
  if(headerEl) headerEl.classList.toggle('scrolled',window.scrollY>24);
  let current=null; const offset=(headerEl?.offsetHeight||80)+50;
  tracked.forEach(s=>{ if(s.getBoundingClientRect().top<=offset) current=s.id; });
  navItems.forEach(a=>a.classList.toggle('active',a.dataset.navTarget===current));
}
window.addEventListener('scroll',refreshHeader,{passive:true}); window.addEventListener('resize',refreshHeader); refreshHeader();


// v28: Google Analytics 4 イベント計測（個人情報・フォーム入力値は送信しない）
function sendAnalyticsEvent(name, params={}){
  if(typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}

/* v44: Latest five施工事例, from works/cases.json, with static HTML fallback. */
(() => {
  'use strict';
  const section = document.getElementById('works');
  const rail = document.getElementById('recentWorkRail');
  const previous = document.getElementById('recentWorkPrev');
  const next = document.getElementById('recentWorkNext');
  const count = document.getElementById('recentWorkCount');
  if (!section || !rail || !previous || !next || !count) return;

  const getCards = () => Array.from(rail.querySelectorAll('.recent-work-card'));
  const add = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  };

  function makeFigure(entry, kind) {
    const figure = document.createElement('figure');
    figure.append(add('span', '', kind === 'before' ? '施工前' : '施工後'));
    const image = document.createElement('img');
    const responsive = entry.responsive?.[kind];
    if (responsive) {
      const { width, height, src, srcset } = responsive;
      Object.assign(image, { width, height, loading: 'lazy', decoding: 'async', sizes: '(max-width:700px) 43vw, 458px', srcset, src });
    } else {
    const prefix = entry[kind].replace(/\.webp$/, '');
    const thumb = (entry.has320 ? prefix + '-320.webp 320w, ' : '') +
      (entry.has480 ? prefix + '-480.webp 480w, ' : '');
    image.width = entry.imageWidth || 1200;
    image.height = entry.imageHeight || 900;
    image.loading = 'lazy';
    image.fetchPriority = 'low';
    image.decoding = 'async';
    image.sizes = 'auto, (max-width:700px) 43vw, (max-width:1100px) 41vw, 458px';
    image.srcset = thumb + prefix + '-640.webp 640w, ' + prefix + '-960.webp 960w, ' + entry[kind] + ' 1200w';
    image.src = prefix + '-640.webp';
    }
    image.alt = `${entry.place} ${entry.service} ${kind === 'before' ? '施工前' : '施工後'}`;
    figure.append(image);
    return figure;
  }

  function makeCard(entry) {
    const link = add('a', 'recent-work-card');
    link.dataset.workId = entry.id;
    link.href = entry.url;
    const photos = add('div', 'recent-work-images');
    if (entry.before && entry.after) {
      photos.append(makeFigure(entry, 'before'), makeFigure(entry, 'after'));
    } else {
      photos.classList.add('is-pending');
      const placeholder = add('div', 'work-photo-placeholder');
      placeholder.append(add('strong', '', entry.service), add('span', '', '施工写真準備中'));
      photos.append(placeholder);
    }
    const body = add('div', 'recent-work-body');
    const meta = add('div', 'recent-work-meta');
    meta.append(add('span', '', entry.place), add('span', '', entry.service));
    const more = add('span', 'recent-work-more', '施工内容を見る');
    body.append(meta, add('h3', '', entry.title), add('p', '', entry.summary), more);
    link.append(photos, body);
    return link;
  }

  let observer;
  const updateButtons = () => {
    const maximum = Math.max(0, rail.scrollWidth - rail.clientWidth);
    previous.disabled = maximum < 4 || rail.scrollLeft < 3;
    next.disabled = maximum < 4 || rail.scrollLeft > maximum - 3;
    count.textContent = `最新${getCards().length}件を表示`;
  };

  const move = direction => {
    const cards = getCards();
    if (!cards.length) return;
    const step = cards[0].getBoundingClientRect().width +
      parseFloat(getComputedStyle(rail).gap || 0);
    const maximum = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const target = Math.min(maximum, Math.max(0, rail.scrollLeft + direction * step));
    rail.scrollTo({ left: target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  rail.addEventListener('scroll', updateButtons, { passive: true });
  window.addEventListener('resize', updateButtons, { passive: true });
  section.dataset.carouselReady = 'true';
  updateButtons();

  // The static carousel remains usable if JSON cannot be loaded.
  fetch('works/cases.json?v=9abe7c09')
    .then(response => {
      if (!response.ok) throw new Error('List unavailable');
      return response.json();
    })
    .then(items => {
      if (!Array.isArray(items)) return;
      const latest = items.filter(item => item && item.id && item.url && item.place && item.title)
        .sort((a, b) => String(b.datePublished || '').localeCompare(String(a.datePublished || '')))
        .slice(0, 5);
      if (!latest.length) return;
      const current = getCards().map(node => node.dataset.workId).join('|');
      const target = latest.map(item => item.id).join('|');
      if (target !== current) {
        const fragment = document.createDocumentFragment();
        latest.forEach(item => fragment.append(makeCard(item)));
        rail.replaceChildren(fragment);
        rail.scrollLeft = 0;
      }
      updateButtons();
    })
    .catch(() => {
      // Keep server-rendered cards if the connection fails or is offline.
      updateButtons();
    });
})();
