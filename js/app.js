// Oberfläche des Etiketten-Checks.
import {L,STAT,AL} from './lexikon.js';
import {analyze,alName} from './analyse.js';
import {lookup,validCode,productUrl,alternatives} from './off.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// In der Claude-Vorschau sind Kamera und Internetabfragen gesperrt.
const IN_CLAUDE=!!window.claude;

// ---------- Profil ----------
const PROF={al:AL.map(a=>[a[0],a[1]]),di:[['vegan','Vegan'],['vegi','Vegetarisch']],si:[['k','Für Kinder'],['a','Asthma / Sulfit-empfindlich'],['n','Nierenerkrankung'],['p','Phenylketonurie (PKU)'],['s','Schwanger / stillend']]};
const prof=store.get('ec-prof',{});
const chip=(id,lab)=>`<label class="chk"><input type="checkbox" id="p-${id}"${prof[id]?' checked':''}><span>${esc(lab)}</span></label>`;
$('#pAl').innerHTML=PROF.al.map(p=>chip(p[0],p[1])).join('');
$('#pDi').innerHTML=PROF.di.map(p=>chip(p[0],p[1])).join('');
$('#pSi').innerHTML=PROF.si.map(p=>chip(p[0],p[1])).join('');
if(Object.values(prof).some(Boolean))$('#profBox').open=true;
$('#profBox').addEventListener('change',e=>{
 if(!e.target.id.startsWith('p-'))return;
 prof[e.target.id.slice(2)]=e.target.checked;
 store.set('ec-prof',prof);
 run();
});

// ---------- Beispiele ----------
const EX=[
['Schokokeks','Zutaten: Weizenmehl, Zucker, Palmfett, Kakaomasse, Kakaobutter, Glukose-Fruktose-Sirup, Vollmilchpulver, Süßmolkenpulver, Emulgatoren (Lecithine (Soja), Mono- und Diglyceride von Speisefettsäuren), Backtriebmittel (Natriumhydrogencarbonat, Diphosphate), Salz, Aroma. Kann Spuren von Haselnüssen und Ei enthalten.'],
['Cola light','Wasser, Kohlensäure, Farbstoff E150d, Säuerungsmittel Phosphorsäure, Süßungsmittel (Aspartam, Acesulfam K), Aroma, Säureregulator Natriumcitrate, Koffein. Enthält eine Phenylalaninquelle.'],
['Salami','Schweinefleisch, Speck, Nitritpökelsalz (Speisesalz, Konservierungsstoff: Natriumnitrit), Dextrose, Gewürze, Antioxidationsmittel: Natriumascorbat, Knoblauch, Reifekulturen, Raucharoma.'],
['Fruchtgummi','Glukosesirup, Zucker, Gelatine, Dextrose, Fruchtsaftkonzentrat (Apfel, Erdbeere), Säuerungsmittel: Citronensäure, Aroma, pflanzliche Konzentrate (Färberdistel, Spirulina), Überzugsmittel: Bienenwachs, Carnaubawachs, Farbstoff: E120.'],
];
$('#exs').innerHTML=EX.map((x,i)=>`<button class="ex" data-ex="${i}">${esc(x[0])}</button>`).join('');
$('#exs').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(!b)return;prod=null;$('#zt').value=EX[+b.dataset.ex][1];run();});

// ---------- Darstellung ----------
function card(e,ai){
 const st=STAT[e.s]||STAT.info;
 const code=e.c&&e.c.length?`<span class="code">${esc(e.c[0])}${e.c.length>1?'–'+esc(e.c[e.c.length-1]).slice(1):''}</span>`:'';
 return `<article class="card s-${e.s}"><div class="hd">${code}<b>${esc(e.n)}</b><span class="st">${st[0]}</span></div><div class="fn">${esc(e.f)}</div><p>${esc(e.x)}</p>${ai?'<div class="ai">KI-Erklärung von Claude – nicht redaktionell geprüft.</div>':''}</article>`;
}

const NS={a:'Sehr günstige Nährwerte',b:'Günstige Nährwerte',c:'Mittlere Nährwerte',d:'Eher ungünstige Nährwerte',e:'Ungünstige Nährwerte'};
const NOVA={1:'Unverarbeitet oder kaum verarbeitet',2:'Verarbeitete Küchenzutat',3:'Verarbeitetes Lebensmittel',4:'Hochverarbeitetes Lebensmittel'};
// Ampel-Schwellen der britischen Food Standards Agency, pro 100 g bzw. 100 ml (Getränke)
const AMP={food:{fat:[3,17.5],sat:[1.5,5],sugar:[5,22.5],salt:[0.3,1.5]},drink:{fat:[1.5,8.75],sat:[0.75,2.5],sugar:[2.5,11.25],salt:[0.3,0.75]}};
const NUT=[['kcal','Energie','kcal'],['fat','Fett','g'],['sat','davon gesättigt','g'],['carbs','Kohlenhydrate','g'],['sugar','davon Zucker','g'],['fiber','Ballaststoffe','g'],['protein','Eiweiß','g'],['salt','Salz','g']];
const fmt=v=>v.toLocaleString('de-DE',{maximumFractionDigits:v<10?1:0});

function prodHtml(p){
 const img=p.image&&!IN_CLAUDE?`<img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="ph">kein Bild</div>';
 const badges=[];
 if(p.nutriscore)badges.push(`<span class="ns ns-${p.nutriscore}"><b>${p.nutriscore.toUpperCase()}</b>Nutri-Score: ${NS[p.nutriscore]}</span>`);
 if(p.nova)badges.push(`<span class="nova"><b>${p.nova}</b>${NOVA[p.nova]}</span>`);
 const t=p.drink?AMP.drink:AMP.food,unit=p.drink?'100 ml':'100 g';
 const rows=NUT.filter(([k])=>p.nutr[k]!=null).map(([k,lab,u])=>{
  const v=p.nutr[k],th=t[k];
  let lv='',w=0;
  if(th){lv=v<=th[0]?'niedrig':v>th[1]?'hoch':'mittel';w=Math.min(100,v/(th[1]*1.4)*100)}
  return `<div class="r ${lv?'lv-'+lv:''}"><span>${lab}</span><span>${th?`<span class="bar"><i style="width:${w.toFixed(0)}%"></i></span>`:''}</span><span class="v">${fmt(v)} ${u}${lv?`<br><span class="lv">${lv}</span>`:''}</span></div>`;
 }).join('');
 return `<div class="prod">${img}<div><h2>${esc(p.name||'Unbenanntes Produkt')}</h2><div class="meta">${esc([p.brand,p.quantity].filter(Boolean).join(' · '))}${p.brand||p.quantity?' · ':''}${esc(p.code)}</div>${badges.length?`<div class="badges">${badges.join('')}</div>`:''}<div class="src">Daten von <a href="${esc(productUrl(p.code))}" target="_blank" rel="noopener">Open Food Facts</a> – von Freiwilligen gepflegt, bitte mit der Packung vergleichen.</div></div></div>
 ${p.cats?.length&&!IN_CLAUDE&&p.nutriscore!=='a'?`<div class="alt" id="altBox"><button class="btn alt" id="altBtn">Bessere Alternativen finden</button><span class="small" id="altMsg"></span><div id="altList"></div></div>`:''}
 ${rows?`<h2>Nährwerte pro ${unit}</h2><div class="nut">${rows}</div><div class="small" style="margin:-10px 0 14px">Ampel nach den Schwellenwerten der britischen Food Standards Agency.</div>`:''}`;
}

let prod=null,last=null;
function run(){
 const txt=$('#zt').value.trim();
 const R=$('#res');
 if(!txt&&!prod){R.innerHTML='<div class="msg"><h2>Noch nichts zu prüfen</h2><p>Scanne einen Barcode, füge eine Zutatenliste ein oder wähle ein Beispiel.</p></div>';last=null;return}
 const extra=prod?{additives:prod.additives,allergens:prod.allergens,traces:prod.traces}:{};
 const r=analyze(txt,extra);last=r;
 const add=r.hits.filter(i=>L[i].t==='e').length;
 const msg=[];
 for(const k of r.al)if(prof[k])msg.push(`Enthält <b>${esc(alName(k))}</b>.`);
 for(const k of r.tr)if(prof[k])msg.push(`Kann Spuren von <b>${esc(alName(k))}</b> enthalten.`);
 if(txt){
  if(prof.vegan&&r.vegan==='no')msg.push(`Nicht vegan: ${esc(r.why.join(', '))}.`);
  if(prof.vegan&&r.vegan==='maybe')msg.push(`Möglicherweise nicht vegan: ${esc(r.maybe.join(', '))} kann tierischen Ursprungs sein.`);
  if(prof.vegi&&!r.vegi)msg.push('Nicht vegetarisch: enthält Fleisch, Fisch, Gelatine oder Karmin.');
 }
 const FL={k:'für Kinder',a:'bei Asthma / Sulfit-Empfindlichkeit',n:'bei Nierenerkrankung',p:'bei Phenylketonurie',s:'in Schwangerschaft und Stillzeit'};
 for(const id of r.hits){const e=L[id];for(const f of 'kanps')if(prof[f]&&e.g.includes(f))msg.push(`<b>${esc(e.n)}</b> – wichtig ${FL[f]}.`)}
 const sorted=[...r.hits].sort((a,b)=>STAT[L[a].s][1]-STAT[L[b].s][1]);
 const vegTxt={yes:'Keine tierischen Zutaten erkannt',maybe:'Vegan: unklar – '+r.maybe.join(', '),no:'Nicht vegan – '+r.why.join(', ')}[r.vegan];
 R.innerHTML=`${prod?prodHtml(prod):''}
 ${prod&&!txt?`<div class="msg"><h2>Zutatenliste fehlt</h2><p>Bei Open Food Facts ist für dieses Produkt noch keine Zutatenliste hinterlegt. Tippe sie von der Packung ab${S?' oder fotografiere sie':''} – oder ergänze sie direkt bei <a href="${esc(productUrl(prod.code))}" target="_blank" rel="noopener">Open Food Facts</a>, dann hilft es allen.</p></div>`:''}
 ${prod&&txt&&!prod.ingredientsLangDe?'<div class="small" style="margin-bottom:10px">Hinweis: Die Zutatenliste liegt nur in einer anderen Sprache vor – die Erkennung ist dann ungenauer.</div>':''}
 ${txt?`<div class="sum"><div><b>${r.n}</b><span>Zutaten</span></div><div><b>${add}</b><span>Zusatzstoffe</span></div><div><b>${r.al.length}</b><span>Allergene</span></div></div>
 <div class="veg">${esc(vegTxt)}</div>`:''}
 ${msg.length?`<div class="alert"><h3>Für dich wichtig</h3><ul>${msg.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''}
 ${r.al.length||r.tr.length?`<div class="small">Allergene laut ${prod?'Packung und Open Food Facts':'Zutatenliste'}</div><div class="alg">${r.al.map(k=>`<span>${esc(alName(k))}</span>`).join('')}${r.tr.map(k=>`<span class="tr">Spuren: ${esc(alName(k))}</span>`).join('')}</div>`:''}
 ${sorted.length||txt?`<h2>Was steckt drin?</h2>
 <div class="legend">${['ban','warn','info','ok'].map(s=>`<span class="s-${s}"><i></i>${STAT[s][0]}</span>`).join('')}</div>
 <div class="cards">${sorted.map(i=>card(L[i])).join('')||'<p class="small">Keine Einträge aus dem Lexikon erkannt.</p>'}</div>`:''}
 ${r.cls.length?`<details class="cls"><summary>Was bedeuten die Funktionsangaben? (${r.cls.map(i=>esc(L[i].n)).join(', ')})</summary><dl>${r.cls.map(i=>`<dt>${esc(L[i].n)}</dt><dd>${esc(L[i].x)}</dd>`).join('')}</dl></details>`:''}
 ${r.unk.length?`<div class="unk"><b>Nicht im Lexikon</b><div class="chips">${r.unk.map(u=>`<span>${esc(u)}</span>`).join('')}</div><button class="btn alt" id="aiBtn" ${S?'':'hidden'}>Von Claude erklären lassen</button><span class="small" id="aiMsg"></span><div class="cards" id="aiOut" style="margin-top:10px"></div></div>`:''}`;
}

// ---------- Alternativen ----------
$('#res').addEventListener('click',async e=>{
 const pick=e.target.closest('[data-alt]');
 if(pick){show(pick.dataset.alt);return}
 if(e.target.id!=='altBtn'||!prod)return;
 const b=e.target,m=$('#altMsg');b.disabled=true;m.innerHTML=' <span class="spin"></span> Suche ähnliche Produkte …';
 try{
  const {cat,list}=await alternatives(prod);
  if(!list.length){m.textContent=' In dieser Kategorie wurden keine Produkte mit besserem Nutri-Score gefunden.';return}
  b.hidden=true;m.textContent='';
  $('#altList').innerHTML=`<div class="small" style="margin:4px 0 8px">Gleiche Produktkategorie, besserer Nutri-Score – laut Open Food Facts. Antippen zum Prüfen:</div>`+list.map(x=>`<button class="altp" data-alt="${esc(x.code)}"><span class="ns ns-${esc(x.nutriscore)}"><b>${esc(x.nutriscore.toUpperCase())}</b></span><span><b>${esc(x.name)}</b><br><span class="small">${esc(x.brand)}</span></span></button>`).join('');
 }catch(err){m.textContent=' Die Suche hat nicht geklappt – Open Food Facts ist gerade langsam. Bitte später noch einmal.';b.disabled=false}
});

// ---------- Barcode & Open Food Facts ----------
const hist=store.get('ec-verlauf',[]);
function drawHist(){
 $('#histBox').hidden=!hist.length||IN_CLAUDE;
 $('#hist').innerHTML=hist.map((h,i)=>`<button data-h="${i}" title="${esc(h.code)}">${esc(h.name||h.code)}</button>`).join('');
}
$('#hist').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)show(hist[+b.dataset.h].code)});

let busyCode=false;
async function show(code){
 code=String(code).replace(/\D/g,'');
 const m=$('#scanMsg');
 if(!validCode(code)){m.textContent='Diese Nummer ist kein gültiger Barcode (EAN). Bitte noch einmal prüfen.';return}
 if(busyCode)return;busyCode=true;
 $('#code').value=code;
 m.innerHTML='<span class="spin"></span> Suche bei Open Food Facts …';
 try{
  let p;
  try{p=await lookup(code)}
  catch(err){
   const cached=hist.find(h=>h.code===code)?.p;
   if(!cached){m.textContent=navigator.onLine===false?'Keine Internetverbindung. Du kannst die Zutatenliste trotzdem abtippen.':'Open Food Facts ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.';return}
   p=cached;m.textContent='Offline – zeige die gespeicherten Daten.';
  }
  if(!p){
   m.innerHTML=`Produkt ${esc(code)} ist noch nicht bei Open Food Facts. Tippe die Zutaten unten ab – oder <a href="${esc(productUrl(code))}" target="_blank" rel="noopener">trage es dort ein</a>.`;
   return;
  }
  prod=p;
  $('#zt').value=p.ingredients;
  if(m.textContent.trim().startsWith('Suche'))m.textContent='';
  const i=hist.findIndex(h=>h.code===code);if(i>=0)hist.splice(i,1);
  hist.unshift({code,name:p.name,p});hist.length=Math.min(hist.length,8);
  store.set('ec-verlauf',hist);drawHist();
  run();
  if(matchMedia('(max-width:860px)').matches)$('#res').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 }finally{busyCode=false}
}
$('#codeForm').addEventListener('submit',e=>{e.preventDefault();show($('#code').value)});

$('#bcPhoto').addEventListener('change',async e=>{
 const f=e.target.files?.[0];e.target.value='';if(!f)return;
 const m=$('#scanMsg');m.innerHTML='<span class="spin"></span> Suche den Barcode im Foto …';
 try{
  const {decodeFile}=await import('./scanner.js');
  const c=await decodeFile(f);
  if(c)show(c);else m.textContent='Im Foto wurde kein Barcode gefunden. Versuch es näher, gerade und mit gutem Licht.';
 }catch(err){m.textContent='Das Foto konnte nicht gelesen werden.'}
});

let scan=null;
function closeCam(){scan?.stop();scan=null;$('#cam').hidden=true;document.body.style.overflow=''}
$('#camClose').addEventListener('click',closeCam);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cam').hidden)closeCam()});
$('#scanBtn').addEventListener('click',async()=>{
 $('#cam').hidden=false;document.body.style.overflow='hidden';
 const status=t=>{$('#camStatus').textContent=t};
 try{
  const {startScan}=await import('./scanner.js');
  scan=await startScan({video:$('#camVideo'),status},code=>{closeCam();show(code)});
 }catch(err){
  closeCam();
  $('#scanMsg').textContent=err?.name==='NotAllowedError'?'Kein Kamerazugriff. Erlaube die Kamera in den Browser-Einstellungen – oder tippe die Nummer unter dem Strichcode ein.':'Die Kamera konnte nicht gestartet werden. Tippe die Nummer unter dem Strichcode ein.';
 }
});

if(IN_CLAUDE){
 $('#codeBox').hidden=true;$('#scanNote').hidden=false;
}else{
 $('#scanBtn').hidden=!(navigator.mediaDevices?.getUserMedia&&isSecureContext);
}
drawHist();

// ---------- Claude (nur in der Claude-Ansicht) ----------
let S=null,busy=false;
(async()=>{
 try{S=await window.claude?.use?.('sample')}catch(e){S=null}
 if(!S)return;
 const b=$('#aiBtn');if(b)b.hidden=false;
 const lim=await S.limits().catch(()=>null);
 if(lim?.images){$('#photoWrap').hidden=false;$('#photo').accept=lim.images.mediaTypes.join(',')}
})();
const ERR=c=>({not_granted:'Claude ist für diese Seite nicht freigegeben.',rate_limited:'Gerade zu viele Anfragen – bitte später noch einmal.',image_rejected:'Dieses Bild ging nicht – bitte ein anderes Foto (JPEG/PNG).',invalid_json:'Die Antwort war unvollständig – bitte noch einmal versuchen.'}[c]||'Das hat nicht geklappt – bitte noch einmal versuchen.');

$('#res').addEventListener('click',async e=>{
 if(e.target.id!=='aiBtn'||!S||!last||busy)return;
 busy=true;const b=e.target;b.disabled=true;$('#aiMsg').innerHTML=' <span class="spin"></span> Claude denkt nach …';
 try{
  const list=last.unk.slice(0,15);
  const out=await S.json(`Du erklärst Zutaten von deutschen Lebensmitteletiketten für Laien. Erkläre jede der folgenden Angaben in 1–2 kurzen, sachlichen Sätzen in einfacher Sprache, Stand EU-Recht und Bewertungen von EFSA/BfR. Keine Panikmache. Wenn du dir unsicher bist oder es kein Lebensmittelbegriff ist, sag das ehrlich.\n\nAngaben:\n${list.map(x=>'- '+x).join('\n')}\n\nAntworte nur mit einem JSON-Array, ein Objekt pro Angabe: [{"name":"…","funktion":"z. B. Zutat, Verdickungsmittel","erklaerung":"…","status":"ok|info|warn"}]`);
  const arr=Array.isArray(out)?out:[];
  $('#aiOut').innerHTML=arr.map(o=>card({n:String(o.name||''),f:String(o.funktion||''),x:String(o.erklaerung||''),s:['ok','info','warn'].includes(o.status)?o.status:'info',c:[]},true)).join('');
  $('#aiMsg').textContent='';b.hidden=true;
 }catch(err){$('#aiMsg').textContent=' '+ERR(err?.code);b.disabled=false;if(err?.code==='not_granted')b.hidden=true}
 busy=false;
});

$('#photo').addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f||!S)return;
 const m=$('#photoMsg');m.innerHTML='<span class="spin"></span> Claude liest das Etikett …';
 try{
  const out=await S.json('Das Foto zeigt die Verpackung eines Lebensmittels. Schreibe die Zutatenliste wortgetreu ab, inklusive Hinweisen wie „Kann Spuren von … enthalten“. Antworte nur mit JSON: {"produkt": "Name oder null", "zutaten": "die Zutatenliste oder null, falls keine lesbar ist"}',{images:[f]});
  if(out&&typeof out.zutaten==='string'&&out.zutaten.trim()){
   $('#zt').value=out.zutaten.trim();
   $('#zt').dispatchEvent(new Event('input',{bubbles:true}));
   m.textContent=(out.produkt&&out.produkt!=='null'?String(out.produkt)+' – ':'')+'Zutaten erkannt. Bitte kurz mit der Packung vergleichen.';
   run();
  }else m.textContent='Auf dem Foto war keine Zutatenliste lesbar. Versuch es näher und mit gutem Licht.';
 }catch(err){m.textContent=ERR(err?.code)}
 e.target.value='';
});

$('#go').addEventListener('click',run);
$('#clear').addEventListener('click',()=>{$('#zt').value='';prod=null;$('#code').value='';$('#scanMsg').textContent='';run();$('#zt').focus()});
$('#zt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))run()});
let deb;$('#zt').addEventListener('input',()=>{clearTimeout(deb);deb=setTimeout(run,400)});

// ---------- Lexikon ----------
const LF=[['all','Alle'],['e','Zusatzstoffe'],['z','Zutaten'],['k','Funktionen'],['w','Etikett-Wissen']];
let lf='all';
$('#lexF').innerHTML=LF.map(f=>`<button class="ex" data-f="${f[0]}" aria-pressed="${f[0]==='all'}">${f[1]}</button>`).join('');
const lexRows=()=>{const q=$('#q').value.trim().toLowerCase().replace(/\s/g,'');return L.filter(e=>(lf==='all'||e.t===lf)&&(!q||(e.n+e.f+e.c.join('')+e.a.join('')+e.x).toLowerCase().replace(/\s/g,'').includes(q)))};
function lex(){
 const r=lexRows();
 $('#lex').innerHTML=r.map(e=>card(e)).join('')||'<p>Nichts gefunden. Probiere einen anderen Begriff.</p>';
 document.querySelectorAll('#lexF [data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===lf));
}
$('#lexF').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;lf=b.dataset.f;lex()});
$('#q').addEventListener('input',lex);
addEventListener('claude:export',e=>e.detail.setRows('#lex',lexRows().map(x=>({Code:x.c.join(', '),Name:x.n,Funktion:x.f,Bewertung:STAT[x.s][0],Erklärung:x.x}))));

// ---------- Tabs ----------
function tab(t){
 const c=t==='check';
 $('#t-check').setAttribute('aria-selected',c);$('#t-lex').setAttribute('aria-selected',!c);
 $('#v-check').hidden=!c;$('#v-lex').hidden=c;
 if(!c)lex();
 if(location.hash!==(c?'':'#lexikon'))history.replaceState(null,'',c?location.pathname+location.search:'#lexikon');
}
$('#t-check').addEventListener('click',()=>tab('check'));
$('#t-lex').addEventListener('click',()=>tab('lex'));
addEventListener('hashchange',()=>tab(location.hash==='#lexikon'?'lex':'check'));

// ---------- Start ----------
// Aufruf mit ?code=4008… öffnet direkt ein Produkt (z. B. als Lesezeichen)
const qcode=new URLSearchParams(location.search).get('code');
if(!$('#zt').value&&!qcode)$('#zt').value=EX[0][1];
tab(location.hash==='#lexikon'?'lex':'check');
run();
if(qcode&&!IN_CLAUDE)show(qcode);

// Offline-Fähigkeit als installierbare App (nicht in der Claude-Vorschau)
if(!IN_CLAUDE&&'serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});

window.__ec={analyze,L,show};
