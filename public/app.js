'use strict';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
function url(s){try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
function link(title,u){const n=el('a',title);if(url(u))n.href=url(u);n.target='_blank';n.rel='noopener noreferrer';return n}
const euro=x=>x.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}),num=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:2}),dh=x=>num(x)+' DH';
const date=d=>d?d.split('-').reverse().join('/'):'—';
const strip=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const age=a=>({'today':'le jour du relevé','yesterday':'la veille','last week':'la semaine précédente','last month':'le mois précédent'}[a]||String(a||'non datée').replace(/(\d+) days? ago/,'$1 j avant').replace(/(\d+) weeks? ago/,'$1 sem. avant').replace(/(\d+) months? ago/,'$1 mois avant'));
const defaults={budget:400,goal:30,cut:15,fees:10,tax:20,vat:0,rate:11.08};
let db,products=[],perks=[],selected,visible=[],shown=[],lastUpdate;
function config(){return Object.fromEntries(Object.keys(defaults).map(k=>[k,Math.min($(k).max===''?Infinity:+$(k).max,Math.max(+$(k).min,$(k).value===''?defaults[k]:Number($(k).value)))]))}
function scenario(buy,sale,c){
  const noDuty=sale-buy-c.fees-c.vat,net=noDuty-c.tax;
  const maxBuy=duty=>Math.min(c.budget,Math.floor((sale-c.fees-c.vat-duty-c.goal)*100+1e-7)/100);
  return {noDuty,net,target:maxBuy(c.tax),freeTarget:maxBuy(0)};
}
function calc(p,c){
  const buy=p.fr+p.shipping,eu=p.ma/c.rate,sale=eu*(1-c.cut/100);
  const expired=p.validUntil&&new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'})>p.validUntil;
  const stale=expired||(Date.now()-Date.parse(p.seen+'T23:59:59Z'))>14*86400000;
  return {...p,buy,eu,sale,...scenario(buy,sale,c),state:stale&&p.state==='À étudier'?'Ancien':p.state};
}
const cap=x=>x>0?euro(x):'—';
const goalMet=(n,c)=>n+1e-8>=c.goal;
function tone(x,c){return goalMet(x,c)?'pos':x<0?'neg':''}
function metric(a,b,c){const m=el('div',null,'metric');m.append(el('span',a),el('b',b),el('small',c));return m}
function tag(t){return el('span',t,'tag '+(t==='À étudier'?'ok':['Rupture','Écarté'].includes(t)?'off':''))}
function render(){
const c=config(),all=products.map(p=>calc(p,c)).filter(p=>p.buy<=c.budget);
const active=all.filter(p=>p.state==='À étudier'),hits=active.filter(p=>goalMet(p.net,c)),noDutyHits=active.filter(p=>goalMet(p.noDuty,c));
$('metrics').replaceChildren(metric('Références',all.length,'Dans le budget'),metric('À étudier',active.length,'À confirmer avant achat'),metric('Objectif avec droits',hits.length,'Sur tout le catalogue'),metric('Objectif sans droits',noDutyHits.length,'Sur tout le catalogue'));
$('alert').textContent=(c.vat===0?'TVA et autres taxes non chiffrées. ':'')+'Les prix marocains sont des tarifs affichés. Aucun bénéfice ni délai de vente n’est garanti. Le scénario sans droits suppose que ces droits sont réellement nuls.';
const f=$('filter').value;
visible=all.filter(p=>(!$('cat').value||$('cat').value===p.category)&&strip(p.name+' '+p.category).includes(strip($('q').value.trim()))&&({all:true,watch:p.state==='À étudier',goal:p.state==='À étudier'&&goalMet(p.net,c),freeGoal:p.state==='À étudier'&&goalMet(p.noDuty,c),new:p.batch==='extension-1'||p.seen>db.date,resale:!!p.resale,used:p.condition==='Seconde main',flag:p.state!=='À étudier'}[f]));
const mode=$('sort').value;
visible.sort((a,b)=>mode==='free'?b.noDuty-a.noDuty:mode==='buy'?a.buy-b.buy:mode==='name'?a.name.localeCompare(b.name,'fr'):mode==='recent'?b.seen.localeCompare(a.seen):mode==='ready'?Number(b.state==='À étudier')-Number(a.state==='À étudier')||b.net-a.net:b.net-a.net);
$('found').textContent=visible.length+' résultat'+(visible.length===1?'':'s');$('empty').hidden=!!visible.length;$('rows').replaceChildren();
for(const p of visible){
const tr=el('tr',null,'row'),name=el('td'),btn=el('button',p.name,'text');btn.type='button';name.append(btn,el('small',p.category+' · '+p.condition));
const cell=(label,v,cls)=>{const n=el('td',v,cls);n.dataset.label=label;return n};
let price=cell('Achat FR',euro(p.buy));if(p.shipping)price.append(el('small','dont port '+euro(p.shipping)));
const state=el('td');state.append(tag(p.state));tr.append(name,price,cell('Prix MA',dh(p.ma)),cell('Gain avec droits',euro(p.net),tone(p.net,c)),cell('Gain sans droits de douane',euro(p.noDuty),tone(p.noDuty,c)+' dutyfree'),cell('Achat max. avec droits',cap(p.target)),state,el('td','Détails ›','pos'));
tr.onclick=()=>openProduct(p,c);$('rows').append(tr)}
}
function openProduct(p,c){
selected=p;const box=$('detailbody');box.replaceChildren();let top=el('div',null,'between');top.append(el('h2',p.name),tag(p.state));box.append(top,el('small',p.condition+' · Relevé du '+date(p.seen)));
let sources=el('div',null,'sources');for(const [country,src,price] of [['France',p.frSource,euro(p.fr)],['Maroc',p.maSource,dh(p.ma)]]){
const x=el('div',null,'source');x.append(el('small',country),el('b',price),link(src.host+' ↗',src.url),el('small',src.stock),el('small','Indexation · '+age(src.age)));sources.append(x)}
box.append(sources,el('p',p.note,'alert'),el('p',p.shipping?'Le coût d’achat de '+euro(p.buy)+' inclut '+euro(p.shipping)+' de livraison.':'Aucun port français ajouté. Vérifie le total au panier.'),el('small','Les avis affichés ne sont pas authentifiés. Seuls les contrôles d’images indiqués dans la fiche ont été effectués.'));
if(Array.isArray(p.checks)&&p.checks.length){
 const extra=el('details',null,'checks');extra.append(el('summary','Sources complémentaires ('+p.checks.length+')'));
 for(const item of p.checks)if(item?.label&&url(item.url))extra.append(link(item.label+' ↗',item.url));
 box.append(extra);
}
let sim=el('div',null,'sim');sim.append(el('h3','Tester un prix négocié'));let duo=el('div',null,'duo');
function field(lbl,v){let a=el('label',lbl),n=el('input');n.type='number';n.step='0.01';n.min=0;n.value=v.toFixed(2);a.append(n);duo.append(a);return n}
const buy=field('Achat avec port (€)',p.buy),sale=field('Vente après décote (DH)',p.ma*(1-c.cut/100));const output=el('div',null,'duo'),minimum=el('small');
const recalc=()=>{
 const b=+buy.value,s=+sale.value;
 output.replaceChildren();
 if(!buy.value||!sale.value||b<0||s<0){minimum.textContent='Saisis deux prix positifs.';return}
 const {net,noDuty,target,freeTarget}=scenario(b,s/c.rate,c);
 for(const [label,value,limit] of [['Avec droits',net,target],['Sans droits de douane',noDuty,freeTarget]]){
   const cell=el('div',null,'source');
   cell.append(el('small',label),el('b',euro(value),tone(value,c)),el('small','Achat max. '+cap(limit)));
   output.append(cell)
 }
 const min=duty=>dh(Math.ceil((b+c.fees+c.vat+duty+c.goal)*c.rate-1e-7));
 minimum.textContent=(b>c.budget?'Budget dépassé. ':'')+'Pour viser '+euro(c.goal)+', encaisser au moins '+min(c.tax)+' avec droits ou '+min(0)+' sans droits.';
};
buy.oninput=sale.oninput=recalc;recalc();
sim.append(duo,output,minimum,el('small','Frais de '+euro(c.fees)+' dans les deux cas. '+(c.vat>0?'TVA et taxes déduites dans les deux cas à hauteur de '+euro(c.vat)+'. ':'TVA et autres taxes non chiffrées. ')+'Droits simulés de '+euro(c.tax)+'.'));box.append(sim);
box.append(el('h3','Revente en France'));if(p.resale){box.append(link('Estimation conditionnelle de '+euro(p.resale.value)+' ↗',p.resale.url),el('p','Écart avant frais par rapport au coût d’achat initial de la fiche · '+euro(p.resale.value-p.buy)+'. Le repreneur doit encore contrôler le produit.'))}else{box.append(el('p','Aucun montant de reprise vérifié pour ce modèle.'))}
box.append(el('small','Avant achat, confirme la référence sur facture, le numéro de série, les photos datées, les conditions de retour et le prix accepté par un acheteur.'));$('detail').showModal();$('detail').scrollTop=0;
}
function renderPerks(){shown=perks.filter(p=>(!$('acat').value||p.categorie===$('acat').value)&&(!$('cost').value||($('cost').value==='free')===(p.prix==='0 €'))&&strip(p.nom+' '+p.categorie+' '+p.type).includes(strip($('aq').value.trim())));
$('acount').textContent=shown.length+' offre'+(shown.length===1?'':'s');$('offers').replaceChildren();
for(const p of shown){let n=el('article',null,'offer'),t=el('div',null,'between');t.append(el('span',p.categorie,'tag ok'),el('b',p.prix));n.append(t,el('h3',p.nom),el('small',p.unite+' · '+date(p.date_controle)),el('p',p.eligibilite),el('p',p.conditions));if(p.probleme_connu)n.append(el('small',p.probleme_connu));n.append(link('Vérifier sur le site officiel ↗',p.source));$('offers').append(n)}}
function tab(){const page=['produits','avantages','tendances'].includes(location.hash.slice(1))?location.hash.slice(1):'produits';for(const a of document.querySelectorAll('nav a')){const id=a.hash.slice(1);$(id).hidden=page!==id;if(page===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}window.scrollTo(0,0)}
function csv(name,lines){const q=v=>{let s=typeof v==='number'?v.toFixed(2).replace('.',','):String(v??'');if(typeof v==='string'&&/^\s*[=@+\-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};let u=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=el('a');a.href=u;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$('export').onclick=()=>{const c=config();csv('AvantageMax-produits',[['Modèle','État','Date','Prix FR EUR','Port connu EUR','Prix MA DH','Change','Décote %','Autres frais EUR','Droits de douane EUR','TVA et autres taxes EUR','Gain estimé avec droits EUR','Gain estimé sans droits de douane EUR','Objectif EUR','Plafond avec droits EUR','Plafond sans droits EUR','Statut','Note','Source FR','Source MA','Reprise indicative EUR','Source de reprise'],...visible.map(p=>[p.name,p.condition,p.seen,p.fr,p.shipping,p.ma,c.rate,c.cut,c.fees,c.tax,c.vat,p.net,p.noDuty,c.goal,p.target>0?p.target:'',p.freeTarget>0?p.freeTarget:'',p.state,p.note,p.frSource.url,p.maSource.url,p.resale?.value,p.resale?.url])])};
$('aexport').onclick=()=>csv('AvantageMax-etudiants',[['Nom','Catégorie','Tarif','Unité','Public','Conditions','Réserve','Date du relevé','Source'],...shown.map(p=>[p.nom,p.categorie,p.prix,p.unite,p.eligibilite,p.conditions,p.probleme_connu,p.date_controle,p.source])]);
$('close').onclick=()=>$('detail').close();
$('reset').onclick=()=>{for(const k in defaults)$(k).value=defaults[k];render()};
function options(id,values){for(const s of [...new Set(values)].sort((a,b)=>a.localeCompare(b,'fr')))$(id).add(new Option(s,s))}
async function read(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path);return r.json()}
function merge(a,b){return [...new Map([...a,...b].map(x=>[x.id,x])).values()]}
async function start(){
let initial,feed;[db,initial,feed]=await Promise.all([read('market.json'),read('avantages.json'),read('veille.json').catch(()=>({}))]);
const updates=Array.isArray(feed.products)?feed.products.filter(p=>p&&p.id&&typeof p.name==='string'&&p.category&&typeof p.seen==='string'&&p.fr>0&&p.ma>0&&[p.fr,p.ma,p.shipping].every(Number.isFinite)&&p.shipping>=0&&url(p.frSource?.url)&&url(p.maSource?.url)):[];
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
const view=new URLSearchParams(location.search).get('selection');
if(['new','goal','watch','freeGoal','resale'].includes(view))$('filter').value=view;
render();renderPerks();$('loading').hidden=true;tab();window.addEventListener('hashchange',tab)
}
start().catch(e=>{$('loading').textContent='Impossible de charger le catalogue. Actualise la page ou consulte les données sur GitHub.';console.error(e)});
