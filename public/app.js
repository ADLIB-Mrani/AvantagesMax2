'use strict';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
function url(s){try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
function link(title,u){const n=el('a',title);if(url(u))n.href=url(u);n.target='_blank';n.rel='noopener noreferrer';return n}
const euro=x=>x.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}),num=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:2}),dh=x=>num(x)+' DH';
const date=d=>d?d.split('-').reverse().join('/'):'—';
const strip=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const age=a=>({'today':'le jour du relevé','yesterday':'la veille','last week':'la semaine précédente','last month':'le mois précédent'}[a]||String(a||'non datée').replace(/(\d+) days? ago/,'$1 j avant').replace(/(\d+) weeks? ago/,'$1 sem. avant').replace(/(\d+) months? ago/,'$1 mois avant'));
const defaults={budget:400,goal:30,cut:15,fees:10,tax:20,vat:0,rate:11.08,frCut:15,frFees:10};
let db,products=[],perks=[],visible=[],shown=[],lastUpdate,market='both';
function config(){
  return Object.fromEntries(Object.keys(defaults).map(k=>{
    const f=$(k), v=f.valueAsNumber;
    return [k,Math.min(f.max===''?Infinity:+f.max, Math.max(+f.min,Number.isFinite(v)?v:defaults[k]))];
  }));
}
const cents=n=>Math.round((n+1e-9)*100)/100;
const floorCent=n=>Math.floor(n*100+1e-7)/100;
const parisDay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
function current(d,today){
  const ageDays=(Date.parse(today)-Date.parse(d))/86400000;
  return /^\d{4}-\d{2}-\d{2}$/.test(d)&&ageDays>=0&&ageDays<=14;
}
function scenario(buy,sale,c){
  const noDuty=sale-buy-c.fees-c.vat,net=noDuty-c.tax;
  const maxBuy=duty=>Math.min(c.budget,floorCent(sale-c.fees-c.vat-duty-c.goal));
  return {noDuty,net,target:maxBuy(c.tax),freeTarget:maxBuy(0)};
}
function frenchOffer(p,today){
  for(const [kind,r] of [['annonce',p.frMarket],['reprise',p.resale]]){
    if(r&&Number.isFinite(r.value)&&r.value>0&&url(r.url)&&
       current(r.seen??(kind==='reprise'?p.seen:null),today)&&(!r.validUntil||today<=r.validUntil)){
      return {...r,kind,seen:r.seen||p.seen};
    }
  }
  return null;
}
function france(buy,sale,c){
  if(!Number.isFinite(sale))return {frSale:null,frNet:null,frTarget:null};
  return {frSale:sale,frNet:cents(sale-buy-c.frFees),frTarget:Math.min(c.budget,floorCent(sale-c.frFees-c.goal))};
}
function calc(p,c,today=parisDay()){
  const buy=cents(p.fr+p.shipping+(p.buyerFee??0));
  const offer=frenchOffer(p,today);
  const saleFR=offer?floorCent(offer.value*(offer.kind==='reprise'?1:1-c.frCut/100)):null;
  const basis=Math.min(p.ma,p.maLimit??p.ma);
  const saleDH=floorCent(basis*(1-c.cut/100)),sale=saleDH/c.rate;
  const stale=!current(p.seen,today)||(p.validUntil&&today>p.validUntil);
  return {...p,buy,saleDH,sale,offer,...france(buy,saleFR,c),...scenario(buy,sale,c),
    state:stale&&p.state==='À étudier'?'Ancien':p.state};
}
const cap=x=>x>0?euro(x):'—';
const goalMet=(n,c)=>Number.isFinite(n)&&n+1e-8>=c.goal;
const positive=x=>Number.isFinite(x)&&cents(x)>0;
const gain=x=>Number.isFinite(x)?(positive(x)?'+':'')+euro(cents(x)):'—';
const tone=(x,c)=>!Number.isFinite(x)?'missing':positive(x)?(goalMet(x,c)?'pos goal':'pos'):'neg';
const byMarket={both:p=>p.frNet===null?null:Math.min(p.frNet,p.net),fr:p=>p.frNet,ma:p=>p.net,free:p=>p.noDuty};
function qualifies(p,c,key,goalOnly=false){
  if(p.state!=='À étudier'||!Number.isFinite(p.buy)||p.buy<=0||p.buy>Math.min(c.budget,400))return false;
  const result=byMarket[key](p);
  return positive(result)&&(!goalOnly||goalMet(result,c));
}
function tag(t){return el('span',t,'tag '+(t==='À étudier'?'ok':''))}
function choose(key){
  market=key;
  const u=new URL(location.href);
  u.searchParams.delete('selection');u.searchParams.set('marche',key);
  history.replaceState(null,'',u);render();
}
function render(){
  const c=config(),today=parisDay(),all=products.map(p=>calc(p,c,today));
  for(const btn of document.querySelectorAll('[data-market]')){
    const key=btn.dataset.market;
    btn.setAttribute('aria-pressed',String(market===key));
    btn.querySelector('b').textContent=all.filter(p=>qualifies(p,c,key)).length;
  }
  const eligible=all.filter(p=>qualifies(p,c,market));
  const hits=eligible.filter(p=>qualifies(p,c,market,true)).length;
  $('summary').textContent='Budget '+euro(c.budget)+' · Objectif '+euro(c.goal);
  $('alert').textContent=(market==='both'?'Gain positif exigé dans les deux pays, avec droits au Maroc. ':'Seul le marché sélectionné doit être bénéficiaire. ')+
    (c.vat===0?'TVA et taxes marocaines non chiffrées. ':'')+'Prix indicatifs, sans acheteur garanti. Vérifie le coût du trajet et du port.';
  const f=$('filter').value, q=strip($('q').value.trim());
  visible=eligible.filter(p=>(!$('cat').value||$('cat').value===p.category)&&
    strip(p.name+' '+p.category+' '+(p.pickup||'')).includes(q)&&
    ({all:true,goal:qualifies(p,c,market,true),new:p.batch==='extension-1'||p.batch==='occasion-2'||p.seen>db.date,
      used:p.condition==='Seconde main',shipped:!p.pickup}[f]));
  const mode=$('sort').value;
  const score={ready:byMarket[market],frNet:p=>p.frNet,frSale:p=>p.frSale,margin:p=>p.net,free:p=>p.noDuty,buy:p=>-p.buy}[mode];
  visible.sort((a,b)=>mode==='name'?a.name.localeCompare(b.name,'fr'):mode==='recent'?b.seen.localeCompare(a.seen):
    (score(b)??-Infinity)-(score(a)??-Infinity)||a.buy-b.buy);
  $('found').textContent=visible.length+' résultat'+(visible.length===1?'':'s')+' · '+hits+' sur '+eligible.length+' à l’objectif avant filtres';
  $('hint').textContent='« Cible » indique l’achat maximal pour atteindre ton objectif. Ouvre une fiche pour voir les sources.';
  $('empty').hidden=!!visible.length;$('export').disabled=!visible.length;$('rows').replaceChildren();
  for(const p of visible){
    const tr=el('tr',null,'row'),name=el('td'),btn=el('button',p.name,'text');
    btn.type='button';name.append(btn,el('small',p.category+' · '+p.condition));
    const cell=(label,v,cls)=>{const n=el('td',v,cls);n.dataset.label=label;return n};
    const price=cell('Achat FR',euro(p.buy));
    if(p.pickup)price.append(el('small','Retrait · '+p.pickup,'local'));
    else if(p.shipping)price.append(el('small','Port dès '+euro(p.shipping)));
    else price.append(el('small','Port à confirmer'));
    const ceiling={both:Math.min(p.target,p.frTarget??0),fr:p.frTarget,ma:p.target,free:p.freeTarget}[market];
    price.append(el('small','Cible ≤ '+cap(ceiling),'ceiling'));
    const frPrice=cell('Vente France',p.offer?euro(p.frSale):'—','frcol');
    frPrice.append(el('small',p.offer?(p.offer.kind==='annonce'?'Après décote':'Reprise indicative'):'Sans référence'));
    const maPrice=cell('Vente Maroc',dh(p.saleDH));
    maPrice.append(el('small','≈ '+euro(p.sale)));
    const amount=(label,n,cls='')=>cell(label,gain(n),tone(n,c)+' amount '+cls);
    tr.append(name,price,frPrice,amount('Gain France',p.frNet,'frcol'),maPrice,amount('Gain MA avec droits',p.net),
      amount('Gain MA sans droits',p.noDuty),el('td','Voir ›','pos'));
    tr.onclick=()=>openProduct(p,c);$('rows').append(tr);
  }
}
function openProduct(p,c){
  const box=$('detailbody');box.replaceChildren();
  const top=el('div',null,'between');top.append(el('h2',p.name),tag(p.state));
  box.append(top,el('small',p.condition+' · Prix relevés le '+date(p.seen)+(p.validUntil?' · Masquage après le '+date(p.validUntil):'')));
  const sources=el('div',null,'sources');
  for(const [country,src,price] of [['Achat France',p.frSource,euro(p.fr)],['Repère Maroc',p.maSource,dh(p.ma)]]){
    const x=el('div',null,'source');
    x.append(el('small',country),el('b',price),link(src.host+' ↗',src.url),el('small',src.stock),el('small','Indexation · '+age(src.age)));
    sources.append(x);
  }
  box.append(sources,el('p',p.note,'alert'));
  const purchase='Achat estimé à '+euro(p.buy)+' dont '+euro(p.buyerFee||0)+' de frais d’achat identifiés. ';
  box.append(el('p',purchase+(p.pickup?'Retrait à '+p.pickup+'. Ajoute le trajet au coût.':p.shipping?'Livraison dès '+euro(p.shipping)+' incluse.':'Port à confirmer au panier.')));
  if(p.maLimit)box.append(el('small','Par prudence, le calcul au Maroc applique la décote sur '+dh(p.maLimit)+' au maximum.'));
  box.append(el('h3','Prix de revente en France'));
  if(p.offer){
    const x=p.offer;
    box.append(link((x.kind==='reprise'?'Reprise conditionnelle':'Repère de marché')+' · '+euro(x.value)+' ↗',x.url),
      el('small','Relevé le '+date(x.seen)+' · '+(x.kind==='reprise'?'Sous réserve du contrôle par le repreneur.':'Décote de '+num(c.frCut)+' % appliquée avant revente.')));
    if(x.note)box.append(el('p',x.note));
  }else box.append(el('p','Aucun prix français récent et comparable. Tu peux tester une offre dans le simulateur.'));
  if(p.checks?.length){
    const extra=el('details',null,'checks');extra.append(el('summary','Sources complémentaires ('+p.checks.length+')'));
    for(const item of p.checks)if(item?.label&&url(item.url))extra.append(link(item.label+' ↗',item.url));
    box.append(extra);
  }
  const sim=el('div',null,'sim'),fields=el('div',null,'trio');
  sim.append(el('h3','Tester un prix négocié'));
  function field(lbl,v){
    const a=el('label',lbl),n=el('input');n.type='number';n.step='0.01';n.min=0;
    n.value=Number.isFinite(v)?v.toFixed(2):'';n.placeholder='À renseigner';
    a.append(n);fields.append(a);return n;
  }
  const buy=field('Achat total (€)',p.buy),fr=field('Vente France (€)',p.frSale),ma=field('Vente Maroc (DH)',p.saleDH);
  const output=el('div',null,'trio'),minimum=el('small');
  output.setAttribute('aria-live','polite');
  function recalc(){
    const b=buy.valueAsNumber,s=ma.valueAsNumber,v=fr.valueAsNumber;output.replaceChildren();
    if(!(b>0)||s<0||v<0){minimum.textContent='Vérifie les montants saisis.';return}
    const {net,noDuty,target,freeTarget}=scenario(b,s/c.rate,c);
    const {frNet,frTarget}=france(b,v,c);
    for(const [label,value,limit] of [['France',frNet,frTarget],['MA avec droits',net,target],['MA sans droits',noDuty,freeTarget]]){
      const cell=el('div',null,'source');
      cell.append(el('small',label),el('b',gain(value),tone(value,c)),el('small','Achat max. '+cap(limit)));
      output.append(cell);
    }
    const min=duty=>dh(Math.ceil((b+c.fees+c.vat+duty+c.goal)*c.rate-1e-7));
    minimum.textContent=(b>c.budget?'Budget dépassé. ':'')+'Pour viser '+euro(c.goal)+', encaisser au moins '+euro(b+c.frFees+c.goal)+
      ' en France, ou au Maroc '+min(c.tax)+' avec droits et '+min(0)+' sans droits. Les plafonds d’achat incluent les frais connus.';
  }
  buy.oninput=fr.oninput=ma.oninput=recalc;recalc();
  sim.append(fields,output,minimum,el('small','Saisis directement les ventes après négociation. Frais France '+euro(c.frFees)+' · Frais Maroc '+euro(c.fees)+
    ' · Droits simulés '+euro(c.tax)+' · '+(c.vat?'TVA et taxes Maroc '+euro(c.vat):'TVA et taxes Maroc non chiffrées')+'.'));
  box.append(sim,el('small','La simulation reste locale. Contrôle le produit, son numéro de série, les accessoires, le prix final et l’acheteur avant de payer.'));
  $('detail').showModal();$('detail').scrollTop=0;
}
function renderPerks(){shown=perks.filter(p=>(!$('acat').value||p.categorie===$('acat').value)&&(!$('cost').value||($('cost').value==='free')===(p.prix==='0 €'))&&strip(p.nom+' '+p.categorie+' '+p.type).includes(strip($('aq').value.trim())));
$('acount').textContent=shown.length+' offre'+(shown.length===1?'':'s');$('offers').replaceChildren();
for(const p of shown){let n=el('article',null,'offer'),t=el('div',null,'between');t.append(el('span',p.categorie,'tag ok'),el('b',p.prix));n.append(t,el('h3',p.nom),el('small',p.unite+' · '+date(p.date_controle)),el('p',p.eligibilite),el('p',p.conditions));if(p.probleme_connu)n.append(el('small',p.probleme_connu));n.append(link('Vérifier sur le site officiel ↗',p.source));$('offers').append(n)}}
function tab(){const page=['produits','avantages','tendances'].includes(location.hash.slice(1))?location.hash.slice(1):'produits';for(const a of document.querySelectorAll('nav a')){const id=a.hash.slice(1);$(id).hidden=page!==id;if(page===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}window.scrollTo(0,0)}
function csv(name,lines){const q=v=>{let s=typeof v==='number'?v.toFixed(2).replace('.',','):String(v??'');if(typeof v==='string'&&/^\s*[=@+\-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};let u=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=el('a');a.href=u;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$('export').onclick=()=>{
  const c=config();
  const title={both:'Deux pays',fr:'France',ma:'Maroc avec droits',free:'Maroc sans droits'}[market];
  csv('AvantageMax-produits',[
    ['Marché','Modèle','État','Date','Prix FR EUR','Port connu EUR','Frais achat EUR','Achat total EUR','Retrait local','Repère FR EUR','Type FR','Date FR','Décote FR %','Vente FR EUR','Frais FR EUR','Gain FR EUR','Achat max FR EUR','Repère MA DH','Limite MA DH','Vente MA DH','Change','Décote MA %','Frais MA EUR','Droits de douane EUR','TVA et taxes saisies EUR','Gain avec droits EUR','Gain sans droits EUR','Objectif EUR','Plafond avec droits EUR','Plafond sans droits EUR','Note','Source achat','Source MA','Source revente FR','Réserve FR'],
    ...visible.map(p=>[title,p.name,p.condition,p.seen,p.fr,p.shipping,p.buyerFee||0,p.buy,p.pickup,p.offer?.value,p.offer?.kind,p.offer?.seen,p.offer?.kind==='annonce'?c.frCut:null,p.frSale,c.frFees,p.frNet,p.frTarget>0?p.frTarget:null,p.ma,p.maLimit,p.saleDH,c.rate,c.cut,c.fees,c.tax,c.vat,cents(p.net),cents(p.noDuty),c.goal,p.target>0?p.target:null,p.freeTarget>0?p.freeTarget:null,p.note,p.frSource.url,p.maSource.url,p.offer?.url,p.offer?.note])
  ]);
};
$('aexport').onclick=()=>csv('AvantageMax-etudiants',[['Nom','Catégorie','Tarif','Unité','Public','Conditions','Réserve','Date du relevé','Source'],...shown.map(p=>[p.nom,p.categorie,p.prix,p.unite,p.eligibilite,p.conditions,p.probleme_connu,p.date_controle,p.source])]);
$('close').onclick=()=>$('detail').close();
$('reset').onclick=()=>{for(const k in defaults)$(k).value=defaults[k];render()};
function options(id,values){for(const s of [...new Set(values)].sort((a,b)=>a.localeCompare(b,'fr')))$(id).add(new Option(s,s))}
async function read(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path);return r.json()}
function merge(a,b){return [...new Map([...a,...b].map(x=>[x.id,x])).values()]}
async function start(){
let initial,feed;[db,initial,feed]=await Promise.all([read('market.json'),read('avantages.json'),read('veille.json')]);
const updates=Array.isArray(feed.products)?feed.products.filter(p=>p&&p.id&&typeof p.name==='string'&&p.category&&typeof p.seen==='string'&&p.fr>0&&p.ma>0&&[p.fr,p.ma,p.shipping].every(Number.isFinite)&&p.shipping>=0&&Number.isFinite(p.buyerFee??0)&&(p.buyerFee??0)>=0&&(!('maLimit' in p)||(Number.isFinite(p.maLimit)&&p.maLimit>0))&&url(p.frSource?.url)&&url(p.maSource?.url)):[];
products=merge(db.products,updates);perks=merge(initial,Array.isArray(feed.avantages)?feed.avantages.filter(x=>x?.id&&x.nom&&x.categorie&&url(x.source)):[]);
lastUpdate=feed.checked||db.date;$('date').textContent='Dernière recherche du '+date(lastUpdate)+' · '+products.length+' produits suivis';
$('ainfo').textContent=perks.length+' offres distinctes · un doublon du catalogue initial retiré';
defaults.rate=feed.rate>0&&Number.isFinite(feed.rate)?feed.rate:db.rate;$('rate').value=defaults.rate;$('exchange').href=url(feed.rateUrl)||db.rateUrl;
options('cat',products.map(p=>p.category));options('acat',perks.map(p=>p.categorie));
const t=db.trends;$('period').textContent='Google Trends via Apify · '+t.period;$('trendslink').href=t.url;
for(const s of t.stats.slice().sort((a,b)=>b.avg-a.avg)){let n=el('div',null,'barrow'),track=el('div',null,'track'),b=el('div',null,'bar');b.style.width=s.avg+'%';track.append(b);n.append(el('span',s.term),track,el('b',num(s.avg)),el('small',s.days+' / '+t.total+' jours de données'));$('bars').append(n)}
for(const id of [...Object.keys(defaults),'q','cat','sort','filter'])$(id).addEventListener('input',render);
for(const id of Object.keys(defaults))$(id).addEventListener('change',()=>{$(id).value=config()[id];render()});
for(const id of ['aq','acat','cost'])$(id).addEventListener('input',renderPerks);
const params=new URLSearchParams(location.search),view=params.get('selection'),key=params.get('marche');
market=Object.hasOwn(byMarket,key)?key:({resale:'fr',goal:'ma',freeGoal:'free',fr:'fr',both:'both'}[view]||'both');
if(!Object.hasOwn(byMarket,market))market='both';
if(['new','used','shipped'].includes(view))$('filter').value=view;
if(['goal','freeGoal'].includes(view))$('filter').value='goal';
for(const btn of document.querySelectorAll('[data-market]'))btn.onclick=()=>choose(btn.dataset.market);
$('clear').onclick=()=>{$('filter').value='all';$('cat').value='';$('q').value='';render()};
window.addEventListener('focus',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
render();renderPerks();$('loading').hidden=true;tab();window.addEventListener('hashchange',tab)
}
start().catch(e=>{$('loading').textContent='Impossible de charger le catalogue. Actualise la page ou consulte les données sur GitHub.';console.error(e)});
