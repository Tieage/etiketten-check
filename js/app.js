// Oberfläche des Etiketten-Checks: Ansichten Start, Ergebnis, Lexikon, Profil.
import {L,STAT,AL,prepAl} from './lexikon.js';
import {W,STUFE,stufe} from './wirkung.js';
import {initQuiz} from './quiz.js';
// Belegstufe an jeden Eintrag hängen; Stoffe mit Risiko-Hinweis nicht grün anzeigen
for(const e of L){e.h=stufe(e);if(e.h&&e.h!=='u'&&e.s==='ok')e.s='info'}
import {analyze,alName} from './analyse.js';
import {lookup,validCode,productUrl,alternatives} from './off.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const icon=id=>`<svg width="18" height="18" class="${id==='chev'?'chev':''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

// In der Claude-Vorschau sind Kamera und Internetabfragen gesperrt.
const IN_CLAUDE=!!window.claude;
let S=null;            // Claude (nur in der Vorschau)
let prod=null;         // aktuelles Produkt aus Open Food Facts
let text='';           // aktuelle Zutatenliste
let last=null;         // letztes Analyse-Ergebnis

// ---------- Ansichten ----------
const VIEWS={home:'#v-home',ergebnis:'#v-result',lexikon:'#v-lex',quiz:'#v-quiz',profil:'#v-prof'};
function view(){
 let v=location.hash.slice(1);
 if(!VIEWS[v]||(v==='ergebnis'&&!text&&!prod))v='home';
 for(const [k,s] of Object.entries(VIEWS))$(s).hidden=k!==v;
 document.querySelectorAll('.nav [data-go]').forEach(b=>b.toggleAttribute('aria-current',b.dataset.go===(v==='ergebnis'?'home':v)));
 document.querySelectorAll('.nav [data-go]').forEach(b=>{if(b.hasAttribute('aria-current'))b.setAttribute('aria-current','page')});
 if(v==='lexikon')lex();
 if(v==='quiz')QUIZ.open();
 if(v==='ergebnis')render();
 return v;
}
const go=v=>{const h=v==='home'?'':'#'+v;if(location.hash!==h){if(h)location.hash=h;else history.pushState(null,'',location.pathname+location.search)}view();scrollTo(0,0)};
addEventListener('hashchange',view);
addEventListener('popstate',view);
document.querySelector('.nav').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
$('#home').addEventListener('click',()=>go('home'));
$('#back').addEventListener('click',()=>go('home'));

// ---------- Profil ----------
const PROF={al:AL.map(a=>[a[0],a[1]]),di:[['vegan','Vegan'],['vegi','Vegetarisch']],si:[['k','Für Kinder'],['a','Asthma / Sulfit-empfindlich'],['n','Nierenerkrankung'],['p','Phenylketonurie (PKU)'],['s','Schwanger / stillend']]};
const prof=store.get('ec-prof',{});
const QUIZ=initQuiz($('#quiz'),store);
const tg=(id,lab)=>`<label class="tg"><input type="checkbox" id="p-${id}"${prof[id]?' checked':''}><span>${esc(lab)}</span></label>`;
$('#pAl').innerHTML=PROF.al.map(p=>tg(p[0],p[1])).join('');
$('#pDi').innerHTML=PROF.di.map(p=>tg(p[0],p[1])).join('');
$('#pSi').innerHTML=PROF.si.map(p=>tg(p[0],p[1])).join('');
$('#v-prof').addEventListener('change',e=>{
 if(!e.target.id.startsWith('p-'))return;
 prof[e.target.id.slice(2)]=e.target.checked;
 store.set('ec-prof',prof);
});
const profNames=()=>[...PROF.al,...PROF.di,...PROF.si].filter(p=>prof[p[0]]).map(p=>p[1]);

// ---------- Einträge ----------
const TAG={b:'Risiko belegt',d:'Wird diskutiert'};
function wirkung(e){
 const w=W[e.n];
 if(!w)return e.h==='u'?`<p class="hw-u"><span class="st st-u">${STUFE.u[0]}</span>${e.t==='e'?STUFE.u[1]:'Bei üblichen Mengen keine besonderen Gesundheitsrisiken bekannt.'}</p>`:'';
 const src=w.q.map(([t,u])=>u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t)).join(' · ');
 return `<div class="hw"><p class="hh">Mögliche Wirkung</p><ul>${w.p.map(([s,t])=>`<li><span class="st st-${s}">${STUFE[s][0]}</span>${esc(t)}</li>`).join('')}</ul><p class="src">Quellen: ${src}</p></div>`;
}
function item(e,{open=false,ai=false}={}){
 const code=e.c&&e.c.length?esc(e.c[0])+(e.c.length>1?'–'+esc(e.c[e.c.length-1]).slice(1):''):'';
 const tag=e.s==='ban'?['ban',STAT.ban[0]]:W[e.n]?.m?['m','Auf Menge achten']:TAG[e.h]?[e.h,TAG[e.h]]:null;
 return `<details class="item s-${e.s}" data-id="${e.i}"${open?' open':''}><summary><span class="sm"><i class="dot"></i><span class="nm"><b>${esc(e.n)}</b>${e.f&&e.f!==e.n?`<span>${esc(e.f)}</span>`:''}</span>${tag?`<span class="tag t-${tag[0]}">${tag[1]}</span>`:code?`<span class="cd">${code}</span>`:''}</span></summary><div class="body"><p>${esc(e.x)}</p>${wirkung(e)}${code&&tag?`<p class="fn">${code}</p>`:''}${ai?'<p class="fn">KI-Erklärung von Claude – nicht redaktionell geprüft.</p>':''}</div></details>`;
}
const stufenInfo=()=>`<details class="more stufen"><summary>Was bedeuten „Risiko belegt“ und „Wird diskutiert“?</summary><ul class="fine">${['b','d','u'].map(s=>`<li><span class="st st-${s}">${STUFE[s][0]}</span>${STUFE[s][1]}</li>`).join('')}<li><b>Auf Menge achten</b> – z. B. bei Zucker und Salz: Die Wirkung ist belegt, kommt aber auf die Menge an, die man insgesamt isst.</li></ul><p class="fine">Die Texte fassen Bewertungen von EFSA, BfR, WHO und EU-Recht zusammen. Sie ersetzen keine ärztliche Beratung.</p></details>`;
const RANK=e=>e.s==='ban'?0:e.h==='b'?(W[e.n].m?2:1):e.h==='d'?3:4+STAT[e.s][1];
const legend=()=>`<div class="legend">${['warn','info','ok'].map(s=>`<span class="s-${s}">${STAT[s][0]}</span>`).join('')}</div>`;

// ---------- Ergebnis ----------
const NS={a:'Sehr günstig',b:'Günstig',c:'Mittel',d:'Eher ungünstig',e:'Ungünstig'};
const NOVA={1:'Unverarbeitet',2:'Küchenzutat',3:'Verarbeitet',4:'Hochverarbeitet'};
// Ampel-Schwellen der britischen Food Standards Agency, pro 100 g bzw. 100 ml (Getränke)
const AMP={food:{fat:[3,17.5],sat:[1.5,5],sugar:[5,22.5],salt:[0.3,1.5]},drink:{fat:[1.5,8.75],sat:[0.75,2.5],sugar:[2.5,11.25],salt:[0.3,0.75]}};
const NUT=[['kcal','Energie','kcal'],['fat','Fett','g'],['sat','ges. Fettsäuren','g'],['carbs','Kohlenhydrate','g'],['sugar','Zucker','g'],['fiber','Ballaststoffe','g'],['protein','Eiweiß','g'],['salt','Salz','g']];
const fmt=v=>v.toLocaleString('de-DE',{maximumFractionDigits:v<10?1:0});
const FL={k:'für Kinder',a:'bei Asthma / Sulfit-Empfindlichkeit',n:'bei Nierenerkrankung',p:'bei Phenylketonurie',s:'in Schwangerschaft und Stillzeit'};

function nutrition(p){
 const t=p.drink?AMP.drink:AMP.food;
 const rows=NUT.filter(([k])=>p.nutr[k]!=null).map(([k,lab,u])=>{
  const v=p.nutr[k],th=t[k];
  let lv='',w=0;
  if(th){lv=v<=th[0]?'niedrig':v>th[1]?'hoch':'mittel';w=Math.max(3,Math.min(100,v/(th[1]*1.4)*100))}
  return `<div class="r ${lv?'lv-'+lv:''}"><span>${lab}</span><span>${th?`<span class="bar" title="${lv}"><i style="width:${w.toFixed(0)}%"></i></span>`:''}</span><span class="v">${fmt(v)} ${u}</span></div>`;
 }).join('');
 return rows?`<h2 class="sec">Nährwerte pro ${p.drink?'100 ml':'100 g'}</h2><div class="nut">${rows}</div><p class="fine">Farbe: niedrig, mittel oder hoch nach den Schwellen der britischen Food Standards Agency.</p>`:'';
}

// Zusammensetzung pro 100 g als geteilter Balken; Farbe gehört fest zum Nährstoff
const COMP={fat:['Fett',1],sugar:['Zucker',2],kh:['Kohlenhydrate',3],protein:['Eiweiß',4],fiber:['Ballaststoffe',5],rest:['Wasser & Sonstiges',0]};
function composition(p){
 const n=p.nutr;if(n.fat==null||n.carbs==null||n.protein==null)return '';
 const sug=n.sugar!=null&&n.sugar<=n.carbs;
 let parts=[['fat',n.fat],...(sug?[['sugar',n.sugar],['kh',n.carbs-n.sugar]]:[['kh',n.carbs]]),['protein',n.protein],['fiber',n.fiber||0]];
 const sum=parts.reduce((a,x)=>a+x[1],0)+(n.salt||0);
 if(sum>100)parts=parts.map(([k,v])=>[k,v*100/sum]);
 parts=parts.filter(x=>x[1]>0);
 const rest=Math.max(0,100-Math.max(sum,0));if(rest>=0.5)parts.push(['rest',rest]);
 const name=k=>k==='kh'&&sug?'Übrige Kohlenhydrate':COMP[k][0];
 const u=p.drink?'100 ml':'100 g';
 return `<h2 class="sec">Was steckt in ${u}?</h2><div class="comp" id="comp">
 <div class="cbar" role="img" aria-label="${esc(parts.map(([k,v])=>name(k)+' '+fmt(v)+' g').join(', '))}">${parts.map(([k,v])=>`<i data-k="${k}" class="c${COMP[k][1]}" style="flex-grow:${v.toFixed(2)}" title="${esc(name(k))}: ${fmt(v)} g"></i>`).join('')}</div>
 <ul class="clist">${parts.map(([k,v])=>`<li data-k="${k}"><i class="c${COMP[k][1]}"></i><span>${esc(name(k))}</span><b>${fmt(v)} g</b></li>`).join('')}</ul></div>
 <p class="fine">Gramm pro ${u}. Salz steckt in „Wasser &amp; Sonstiges“${n.salt!=null?` (${fmt(n.salt)} g)`:''}. Zucker zählt zu den Kohlenhydraten.</p>`;
}

// Energieverteilung und Kennzahlen für Fachpublikum
// Atwater-Faktoren nach LMIV Anhang XIV: Fett 9, Kohlenhydrate 4, Eiweiß 4, Ballaststoffe 2 kcal/g
const pct=v=>v.toLocaleString('de-DE',{maximumFractionDigits:v<10?1:0})+' %';
function metrics(p){
 const n=p.nutr;if(n.fat==null||n.carbs==null||n.protein==null)return '';
 const sug=n.sugar!=null&&n.sugar<=n.carbs?n.sugar:null;
 const e={fat:n.fat*9,sugar:(sug||0)*4,kh:(n.carbs-(sug||0))*4,protein:n.protein*4,fiber:(n.fiber||0)*2};
 const tot=Object.values(e).reduce((a,b)=>a+b,0);if(tot<5)return '';
 const kcal=n.kcal??tot,u=p.drink?'100 ml':'100 g';
 const parts=Object.entries(e).filter(x=>x[1]>0);
 const name=k=>k==='kh'&&sug!=null?'Übrige Kohlenhydrate':COMP[k][0];
 const lv=(v,lo,hi)=>v==null?'':v<=lo?'lv-niedrig':v>hi?'lv-hoch':'lv-mittel';
 const rows=[
  ['Energiedichte',fmt(kcal/100)+(p.drink?' kcal/ml':' kcal/g'),p.drink?'Skala nach Rolls gilt nur für feste Lebensmittel':'niedrig < 1,5 · hoch > 4 (Rolls)',p.drink?'':lv(kcal/100,1.5,4)],
  sug!=null&&['Zucker',pct(e.sugar/tot*100)+' der Energie','WHO: freie Zucker < 10 % En, besser < 5 %',lv(e.sugar/tot*100,5,10)],
  n.sat!=null&&['Gesättigte Fettsäuren',pct(n.sat*9/tot*100)+' der Energie','WHO, DGE: < 10 % En',lv(n.sat*9/tot*100,7,10)],
  ['Eiweiß',fmt(n.protein/kcal*100)+' g/100 kcal · '+pct(e.protein/tot*100)+' En','',''],
  n.fiber!=null&&['Ballaststoffdichte',fmt(n.fiber/kcal*1000)+' g/1000 kcal','Referenz ≥ 14 g/1000 kcal (IOM)',n.fiber/kcal*1000>=14?'lv-niedrig':n.fiber/kcal*1000>=7?'lv-mittel':'lv-hoch'],
  n.salt!=null&&['Natrium',fmt(n.salt*400)+' mg/'+u,'Salz = Natrium × 2,5 · WHO: < 2 g Na/Tag',''],
 ].filter(Boolean);
 const off=n.kcal!=null&&Math.abs(n.kcal-tot)/n.kcal>.15;
 return `<h2 class="sec">Energieverteilung</h2><div class="comp energy">
 <div class="cbar" role="img" aria-label="${esc(parts.map(([k,v])=>name(k)+' '+pct(v/tot*100)).join(', '))}">${parts.map(([k,v])=>`<i class="c${COMP[k][1]}" style="flex-grow:${v.toFixed(2)}" title="${esc(name(k))}: ${pct(v/tot*100)}"></i>`).join('')}</div>
 <ul class="clist">${parts.map(([k,v])=>`<li><i class="c${COMP[k][1]}"></i><span>${esc(name(k))}</span><b>${pct(v/tot*100)}</b></li>`).join('')}</ul>
 <table class="kz"><tbody>${rows.map(r=>`<tr class="${r[3]}"><th>${r[0]}</th><td><b>${r[1]}</b>${r[2]?`<small>${r[2]}</small>`:''}</td></tr>`).join('')}</tbody></table></div>
 <p class="fine">Anteile berechnet mit Atwater-Faktoren nach LMIV (Fett 9, Kohlenhydrate und Eiweiß 4, Ballaststoffe 2 kcal/g)${off?`; weicht um mehr als 15 % von den deklarierten ${fmt(n.kcal)} kcal ab, etwa durch Polyole, Alkohol oder Rundung`:''}. Der Zuckerwert umfasst alle Mono- und Disaccharide, nicht nur freie Zucker. Referenzwerte gelten für die Gesamtkost, nicht für ein einzelnes Lebensmittel.</p>`;
}
// Überblick: alle Zutaten in Reihenfolge der Packung, gefärbt nach Belegstufe
const CAT=e=>!e?'u':e.s==='ban'?'ban':W[e.n]?.m?'m':e.h==='b'?'b':e.h==='d'?'d':'u';
const CLAB={ban:['In der EU verboten','ban'],b:['Risiko belegt','warn'],m:['Auf Menge achten','info'],d:['Wird diskutiert','info'],u:['Ohne bekanntes Risiko','ok']};
const nice=t=>t.replace(/\b[A-ZÄÖÜ]{3,}\b/g,w=>w[0]+w.slice(1).toLowerCase()).replace(/(\d)\s?%/g,'$1 %');
function glance(r){
 if(!r.all.length)return '';
 const c={ban:0,b:0,m:0,d:0,u:0};
 const chips=r.all.map(([lab,id])=>{
  const e=id!=null?L[id]:null,k=CAT(e);c[k]++;
  if(e&&/^e\s?\d{3}/i.test(lab))lab=`${e.n} (${lab.toUpperCase()})`;
  const al=AL.some(a=>a[2].test(prepAl(lab.toLowerCase())));
  return `<li class="s-${CLAB[k][1]} k-${k}${al?' al':''}">${e?`<button data-open="${id}">`:'<span>'}<i></i>${esc(nice(lab))}${al?'<small>Allergen</small>':''}${e?'</button>':'</span>'}</li>`;
 }).join('');
 const rows=Object.keys(CLAB).filter(k=>c[k]).map(k=>`<li class="s-${CLAB[k][1]} g-${k}"><b>${c[k]}</b><span>${CLAB[k][0]}</span></li>`).join('');
 return `<div class="glance"><p class="gh">Auf einen Blick<span>${r.all.length} Zutaten</span></p><ul class="gcount">${rows}</ul>
 <p class="gh2">Alle Zutaten – die erste ist am meisten enthalten</p><ul class="gall">${chips}</ul></div>`;
}

// ---------- Salz in Teelöffeln ----------
// 1 Teelöffel ≈ 5 g = WHO-Höchstmenge pro Tag
const SPOON=`<svg viewBox="0 0 60 104" aria-hidden="true"><defs><clipPath id="§"><ellipse cx="30" cy="30" rx="23" ry="27"/></clipPath></defs><rect class="hd" x="25.5" y="54" width="9" height="48" rx="4.5"/><ellipse class="bw" cx="30" cy="30" rx="23" ry="27"/><g clip-path="url(#§)"><rect class="salt" x="5" y="2" width="50" height="56"/><circle class="gr" cx="20" cy="40" r="2"/><circle class="gr" cx="34" cy="48" r="1.6"/><circle class="gr" cx="42" cy="36" r="1.8"/><circle class="gr" cx="26" cy="24" r="1.5"/><circle class="gr" cx="38" cy="18" r="1.4"/></g><ellipse class="rim" cx="30" cy="30" rx="23" ry="27"/></svg>`;
function saltViz(p){
 const g=p.nutr?.salt;if(g==null)return '';
 const pack=packAmount(p.quantity),u=p.drink?'ml':'g';
 return `<h2 class="sec">Salz in Teelöffeln</h2><div class="salty" id="salt" data-g="${g}" data-pack="${pack||''}" data-u="${u}">
 ${pack?`<div class="seg" role="group" aria-label="Menge"><button data-st="100" aria-pressed="true">100 ${u}</button><button data-st="pack" aria-pressed="false">Packung · ${fmt(pack)} ${u}</button></div>`:''}
 <p class="sbig" aria-live="polite"></p><div class="spoons" aria-hidden="true"></div><div class="smeter"><i></i></div>
 </div><p class="fine">1 Teelöffel ≈ 5 g Salz – so viel empfiehlt die WHO höchstens für einen ganzen Tag.</p>`;
}
function drawSalt(mode){
 const box=$('#salt');if(!box)return;
 const g100=+box.dataset.g,pack=+box.dataset.pack||0,u=box.dataset.u;
 const g=mode==='pack'&&pack?g100*pack/100:g100,pct=Math.round(g/5*100);
 box.querySelectorAll('[data-st]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.st===mode));
 const big=box.querySelector('.sbig');
 big.innerHTML=`<b class="cnt">0</b><b>%</b> der WHO-Tagesmenge <span>= ${fmt(g)} g Salz ${mode==='pack'?'in der ganzen Packung':'in 100 '+u}</span>`;
 countUp(big.querySelector('.cnt'),pct);
 const full=Math.floor(g/5),part=g/5-full,n=Math.min(full+(part>0.02?1:0),8);
 box.querySelector('.spoons').innerHTML=Array.from({length:Math.max(n,1)},(_,i)=>{const f=i<full?1:part;return `<span class="spoon${g/5>1&&i>=1?' over':''}" style="--f:${Math.max(f,g<0.05?0:.04).toFixed(3)};animation-delay:${i*180}ms">${SPOON.replaceAll('§','sp'+mode+i)}</span>`}).join('')+(full+1>8?`<span class="more">+ ${Math.ceil(g/5)-8}</span>`:'');
 const m=box.querySelector('.smeter');m.className='smeter'+(pct>100?' hi':pct>=30?' mid':'');m.firstElementChild.style.setProperty('--w',Math.min(pct,100)+'%');
}
document.addEventListener('click',e=>{const b=e.target.closest('#salt [data-st]');if(b)drawSalt(b.dataset.st)});

// ---------- Zucker in Würfeln (spielerisch) ----------
const CUBE=3; // 1 Stück Würfelzucker ≈ 3 g
const RM=matchMedia('(prefers-reduced-motion: reduce)');
// Packungsinhalt in g/ml aus "500 g", "1,5 l", "6 x 330 ml"
function packAmount(q){
 const s=String(q||'').toLowerCase().replace(',', '.');
 const m=/(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(s);if(!m)return null;
 const f={kg:1000,g:1,l:1000,cl:10,ml:1}[m[3]];const v=(m[1]?+m[1]:1)*parseFloat(m[2])*f;
 return v>0&&v<20000?v:null;
}
function sugarViz(p){
 const g=p.nutr?.sugar;if(g==null)return '';
 const pack=packAmount(p.quantity),u=p.drink?'ml':'g';
 return `<h2 class="sec">Zucker in Würfeln</h2><div class="sugar" id="sugar" data-g="${g}" data-pack="${pack||''}" data-u="${u}">
 ${pack?`<div class="seg" role="group" aria-label="Menge"><button data-sv="100" aria-pressed="true">100 ${u}</button><button data-sv="pack" aria-pressed="false">Packung · ${fmt(pack)} ${u}</button></div>`:''}
 <p class="sbig" aria-live="polite"></p><div class="cubes" aria-hidden="true"></div>
 <ul class="skey"><li class="k1"><i></i>bis 25 g: WHO-Wunschwert pro Tag</li><li class="k2"><i></i>bis 50 g: WHO-Höchstwert</li><li class="k3"><i></i>darüber</li></ul>
 </div><p class="fine">1 Würfel ≈ 3 g. Die WHO empfiehlt höchstens 50 g freien Zucker am Tag, besser unter 25 g. Der Wert auf der Packung zählt auch natürlichen Zucker mit, z. B. aus Milch oder Obst.</p>`;
}
function countUp(el,to,suffix=''){
 if(RM.matches){el.textContent=fmt(to)+suffix;return}
 const t0=performance.now(),d=700;
 const step=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);el.textContent=fmt(Math.round(to*e*10)/10)+suffix;if(k<1)requestAnimationFrame(step)};
 requestAnimationFrame(step);
}
function drawSugar(mode){
 const box=$('#sugar');if(!box)return;
 const g100=+box.dataset.g,pack=+box.dataset.pack||0,u=box.dataset.u;
 const grams=mode==='pack'&&pack?g100*pack/100:g100;
 const n=Math.round(grams/CUBE),show=Math.min(n,60);
 box.querySelectorAll('[data-sv]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sv===mode));
 const big=box.querySelector('.sbig');
 if(!n){big.innerHTML='<b>0</b> Würfel – praktisch kein Zucker.';box.querySelector('.cubes').innerHTML='';return}
 big.innerHTML=`<b class="cnt">0</b> Würfel Zucker <span>= ${fmt(grams)} g${mode==='pack'?' in der ganzen Packung':' in 100 '+u}</span>`;
 countUp(big.querySelector('.cnt'),n);
 const step=Math.min(45,1400/Math.max(show,1));
 box.querySelector('.cubes').innerHTML=Array.from({length:show},(_,i)=>{const gr=(i+1)*CUBE;return `<i class="${gr<=25?'k1':gr<=50?'k2':'k3'}" style="animation-delay:${Math.round(i*step)}ms"></i>`}).join('')+(n>show?`<span class="more">+ ${n-show}</span>`:'');
}
document.addEventListener('click',e=>{const b=e.target.closest('#sugar [data-sv]');if(b)drawSugar(b.dataset.sv)});

// Ergebnis lebendig machen: Zahlen zählen hoch, Inhalte erscheinen nacheinander
function animateResult(){
 const R=$('#res');
 R.querySelectorAll('.gcount b,.fact .big').forEach(b=>{const v=parseFloat(b.textContent);if(!isNaN(v))countUp(b,v)});
 R.querySelectorAll('.gall li').forEach((li,i)=>li.style.animationDelay=Math.min(i*40,800)+'ms');
 if($('#sugar')){
  const go=()=>drawSugar('100');
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();go()}},{threshold:.3});io.observe($('#sugar'))}else go();
 }
 if($('#salt')){
  const go=()=>drawSalt('100');
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();go()}},{threshold:.3});io.observe($('#salt'))}else go();
 }
}

function render(){
 const R=$('#res');
 if(!text&&!prod){R.innerHTML='';return}
 const extra=prod?{additives:prod.additives,allergens:prod.allergens,traces:prod.traces}:{};
 const r=analyze(text,extra);last=r;
 const adds=r.hits.filter(i=>L[i].t==='e');
 // Hinweise passend zum Profil
 const msg=[];
 for(const k of r.al)if(prof[k])msg.push(`Enthält <b>${esc(alName(k))}</b>`);
 for(const k of r.tr)if(prof[k])msg.push(`Kann Spuren von <b>${esc(alName(k))}</b> enthalten`);
 if(text){
  if(prof.vegan&&r.vegan==='no')msg.push(`Nicht vegan: ${esc(r.why.join(', '))}`);
  if(prof.vegan&&r.vegan==='maybe')msg.push(`Vielleicht nicht vegan: ${esc(r.maybe.join(', '))}`);
  if(prof.vegi&&!r.vegi)msg.push('Nicht vegetarisch');
 }
 for(const id of r.hits){const e=L[id];for(const f of 'kanps')if(prof[f]&&e.g.includes(f))msg.push(`<b>${esc(e.n)}</b> – wichtig ${FL[f]}`)}
 const sorted=[...r.hits].sort((a,b)=>RANK(L[a])-RANK(L[b]));
 const vegan=!text?null:{yes:['Vegan','keine tierischen Zutaten erkannt'],maybe:['Vegan?','unklar: '+r.maybe.join(', ')],no:['Nicht vegan',r.why.join(', ')]}[r.vegan];
 const p=prod;
 const img=p?.image&&!IN_CLAUDE?`<img src="${esc(p.image)}" alt="" referrerpolicy="no-referrer" data-fallback>`:`<span class="ph">${icon('box')}</span>`;
 const ps=profNames();
 const facts=[];
 if(p?.nutriscore)facts.push(`<div class="fact f-ns-${p.nutriscore}"><small>Nutri-Score</small><span class="val"><span class="ns ns-${p.nutriscore}">${p.nutriscore.toUpperCase()}</span><strong>${NS[p.nutriscore]}</strong></span></div>`);
 if(p?.nova)facts.push(`<div class="fact f-nova-${p.nova}"><small>Verarbeitung</small><strong>${NOVA[p.nova]}</strong></div>`);
 if(vegan)facts.push(`<div class="fact f-veg-${r.vegan}"><small>Ernährung</small><strong>${vegan[0]}</strong></div>`);
 facts.push(`<div class="fact f-add"><small>Zusatzstoffe</small><span class="big">${adds.length}</span></div>`);
 facts.push(`<div class="fact f-al"><small>Allergene</small><span class="big">${r.al.length}</span></div>`);

 R.innerHTML=`
 <div class="phead">${p?img:''}<div><h1>${esc(p?(p.name||'Unbenanntes Produkt'):'Deine Zutatenliste')}</h1><div class="meta">${p?esc([p.brand,p.quantity].filter(Boolean).join(' · ')||p.code):`${r.n} Zutaten`}</div></div></div>
 ${msg.length?`<div class="alert"><b class="h">Für dich wichtig</b><ul>${msg.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''}
 ${text?glance(r):''}
 <p class="profsum">${ps.length?`Geprüft für: ${esc(ps.join(', '))} · `:''}<button class="link" data-go2="profil">${ps.length?'Profil ändern':'Profil anlegen für persönliche Hinweise'}</button></p>
 <div class="facts">${facts.slice(0,3).join('')}</div>
 ${p?composition(p)+metrics(p)+sugarViz(p)+saltViz(p):''}

 ${p&&!text?`<h2 class="sec">Zutaten</h2><p class="none">Für dieses Produkt ist noch keine Zutatenliste hinterlegt. <button class="link" id="addText">Zutaten abtippen</button> oder bei <a href="${esc(productUrl(p.code))}" target="_blank" rel="noopener">Open Food Facts ergänzen</a>.</p>`:''}
 ${text?`<h2 class="sec">Zutaten &amp; Zusatzstoffe · ${sorted.length}</h2>${legend()}
 <div class="list">${sorted.map(i=>item(L[i],{open:L[i].s==='warn'||L[i].s==='ban'})).join('')||'<p class="none">Keine Einträge aus dem Lexikon erkannt.</p>'}</div>${sorted.length?stufenInfo():''}
 ${r.unk.length?`<div class="unk">Nicht im Lexikon: ${r.unk.map(esc).join(', ')}${S?`<div class="row"><button class="ghost" id="aiBtn">Von Claude erklären lassen</button></div><p class="msgline" id="aiMsg"></p><div class="list" id="aiOut"></div>`:''}</div>`:''}`:''}

 <h2 class="sec">Allergene</h2>
 ${r.al.length||r.tr.length?`<div class="chips">${r.al.map(k=>`<span class="chip">${esc(alName(k))}</span>`).join('')}${r.tr.map(k=>`<span class="chip tr">Spuren: ${esc(alName(k))}</span>`).join('')}</div>`:'<p class="none">Keines der 14 Hauptallergene erkannt.</p>'}

 ${p?nutrition(p):''}

 ${p&&p.cats?.length&&!IN_CLAUDE&&p.nutriscore!=='a'?`<h2 class="sec">Bessere Alternativen</h2><div id="altBox"><button class="ghost" id="altBtn">Alternativen suchen</button><p class="msgline" id="altMsg"></p><ul class="list" id="altList" hidden></ul></div>`:''}

 ${text?`<details class="more" style="margin-top:22px"><summary>Zutatenliste${p?' laut Open Food Facts':''}</summary><p class="ingr">${esc(text)}</p><div class="row"><button class="ghost" id="editText">Bearbeiten</button></div></details>`:''}
 ${r.cls.length?`<details class="more"><summary>Was bedeuten ${esc(r.cls.map(i=>L[i].n).join(', '))}?</summary><div class="list">${r.cls.map(i=>item(L[i])).join('')}</div></details>`:''}
 ${p?`<p class="fine" style="margin-top:18px">Daten: <a href="${esc(productUrl(p.code))}" target="_blank" rel="noopener">Open Food Facts</a> · Barcode ${esc(p.code)} · von Freiwilligen gepflegt, bitte mit der Packung vergleichen.</p>`:''}`;
 animateResult();
}

// Zutat im Überblick antippen: Eintrag in der Liste öffnen und hinscrollen
$('#res').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;const d=$(`#res .list .item[data-id="${b.dataset.open}"]`);if(!d)return;d.open=true;d.scrollIntoView({behavior:'smooth',block:'center'})});
// Zusammensetzung: Antippen hebt einen Teil hervor
$('#res').addEventListener('click',e=>{const t=e.target.closest('#comp [data-k]');if(!t)return;const c=$('#comp');c.dataset.sel=c.dataset.sel===t.dataset.k?'':t.dataset.k;c.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x.dataset.k===c.dataset.sel))});

// Fehlendes Produktbild durch Platzhalter ersetzen
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.hasAttribute('data-fallback')){const s=document.createElement('span');s.className='ph';s.innerHTML=icon('box');i.replaceWith(s)}},true);

function openPaste(val){
 $('#pasteBox').hidden=false;$('#pasteBtn').setAttribute('aria-expanded','true');
 if(val!=null)$('#zt').value=val;
 go('home');$('#zt').focus();
}

$('#res').addEventListener('click',async e=>{
 const t=e.target.closest('button,[data-alt]');if(!t)return;
 if(t.dataset.go2){go(t.dataset.go2);return}
 if(t.id==='editText'){openPaste(text);return}
 if(t.id==='addText'){openPaste('');return}
 if(t.dataset.alt){show(t.dataset.alt);return}
 if(t.id==='altBtn'&&prod){
  const m=$('#altMsg');t.disabled=true;m.innerHTML='<span class="spin"></span>Suche ähnliche Produkte …';
  try{
   const {list}=await alternatives(prod);
   if(!list.length){m.textContent='Keine Produkte mit besserem Nutri-Score in dieser Kategorie gefunden.';return}
   t.hidden=true;m.textContent='Gleiche Kategorie, besserer Nutri-Score. Antippen zum Prüfen:';
   const ul=$('#altList');ul.hidden=false;
   ul.innerHTML=list.map(x=>`<li><button class="li" data-alt="${esc(x.code)}"><span class="ns ns-${esc(x.nutriscore)}">${esc(x.nutriscore.toUpperCase())}</span><span class="t"><b>${esc(x.name)}</b><span>${esc(x.brand)}</span></span>${icon('chev')}</button></li>`).join('');
  }catch(err){m.textContent='Die Suche hat nicht geklappt. Bitte später noch einmal.';t.disabled=false}
  return;
 }
 if(t.id==='aiBtn'&&S&&last)explainUnknown(t);
});

// ---------- Eingaben ----------
function check(newText,newProd){
 text=(newText||'').trim();prod=newProd||null;
 go('ergebnis');
}
$('#pasteBtn').addEventListener('click',()=>{
 const open=$('#pasteBox').hidden;
 $('#pasteBox').hidden=!open;$('#pasteBtn').setAttribute('aria-expanded',open);
 if(open)$('#zt').focus();
});
$('#go').addEventListener('click',()=>{
 const v=$('#zt').value.trim();
 if(!v){$('#zt').focus();return}
 check(v,null);
});
$('#zt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('#go').click()});

const EX=[
['Schokokeks','Zutaten: Weizenmehl, Zucker, Palmfett, Kakaomasse, Kakaobutter, Glukose-Fruktose-Sirup, Vollmilchpulver, Süßmolkenpulver, Emulgatoren (Lecithine (Soja), Mono- und Diglyceride von Speisefettsäuren), Backtriebmittel (Natriumhydrogencarbonat, Diphosphate), Salz, Aroma. Kann Spuren von Haselnüssen und Ei enthalten.'],
['Cola light','Wasser, Kohlensäure, Farbstoff E150d, Säuerungsmittel Phosphorsäure, Süßungsmittel (Aspartam, Acesulfam K), Aroma, Säureregulator Natriumcitrate, Koffein. Enthält eine Phenylalaninquelle.'],
['Salami','Schweinefleisch, Speck, Nitritpökelsalz (Speisesalz, Konservierungsstoff: Natriumnitrit), Dextrose, Gewürze, Antioxidationsmittel: Natriumascorbat, Knoblauch, Reifekulturen, Raucharoma.'],
['Fruchtgummi','Glukosesirup, Zucker, Gelatine, Dextrose, Fruchtsaftkonzentrat (Apfel, Erdbeere), Säuerungsmittel: Citronensäure, Aroma, pflanzliche Konzentrate (Färberdistel, Spirulina), Überzugsmittel: Bienenwachs, Carnaubawachs, Farbstoff: E120.'],
];
$('#exs').innerHTML=EX.map((x,i)=>`<button data-ex="${i}">${esc(x[0])}</button>`).join('');
$('#exs').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)check(EX[+b.dataset.ex][1],null)});

// ---------- Barcode & Open Food Facts ----------
const hist=store.get('ec-verlauf',[]);
function drawHist(){
 $('#histBox').hidden=!hist.length||IN_CLAUDE;
 $('#hist').innerHTML=hist.map((h,i)=>`<li><button class="li" data-h="${i}">${h.p?.nutriscore?`<span class="ns ns-${esc(h.p.nutriscore)}">${esc(h.p.nutriscore.toUpperCase())}</span>`:''}<span class="t"><b>${esc(h.name||'Unbenanntes Produkt')}</b><span>${esc(h.p?.brand||h.code)}</span></span>${icon('chev')}</button></li>`).join('');
}
$('#hist').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)show(hist[+b.dataset.h].code)});

let busyCode=false;
async function show(code){
 code=String(code).replace(/\D/g,'');
 const m=$('#scanMsg');
 if(!validCode(code)){go('home');m.textContent='Diese Nummer ist kein gültiger Barcode. Bitte noch einmal prüfen.';return}
 if(busyCode)return;busyCode=true;
 m.innerHTML='<span class="spin"></span>Suche Produkt …';
 try{
  let p;
  try{p=await lookup(code)}
  catch(err){
   p=hist.find(h=>h.code===code)?.p;
   if(!p){go('home');m.textContent=navigator.onLine===false?'Keine Internetverbindung. Du kannst die Zutatenliste trotzdem einfügen.':'Die Produktdatenbank ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.';return}
  }
  if(!p){
   go('home');
   m.innerHTML=`Produkt ${esc(code)} ist noch nicht in der Datenbank. <button class="link" id="addNew">Zutaten einfügen</button> oder <a href="${esc(productUrl(code))}" target="_blank" rel="noopener">bei Open Food Facts eintragen</a>.`;
   return;
  }
  m.textContent='';$('#code').value='';
  const i=hist.findIndex(h=>h.code===code);if(i>=0)hist.splice(i,1);
  hist.unshift({code,name:p.name,p});hist.length=Math.min(hist.length,8);
  store.set('ec-verlauf',hist);drawHist();
  check(p.ingredients,p);
 }finally{busyCode=false}
}
$('#scanMsg').addEventListener('click',e=>{if(e.target.id==='addNew')openPaste('')});
$('#codeForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#code').value.trim();if(v)show(v);else $('#code').focus()});

$('#bcPhoto').addEventListener('change',async e=>{
 const f=e.target.files?.[0];e.target.value='';if(!f)return;
 const m=$('#scanMsg');m.innerHTML='<span class="spin"></span>Suche den Barcode im Foto …';
 try{
  const {decodeFile}=await import('./scanner.js');
  const c=await decodeFile(f);
  if(c)show(c);else m.textContent='Kein Barcode im Foto gefunden. Versuch es näher, gerade und mit gutem Licht.';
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
  $('#scanMsg').textContent=err?.name==='NotAllowedError'?'Kein Kamerazugriff. Erlaube die Kamera in den Browser-Einstellungen – oder gib die Nummer unter dem Strichcode ein.':'Die Kamera konnte nicht gestartet werden. Gib die Nummer unter dem Strichcode ein.';
 }
});

if(IN_CLAUDE){
 $('#codeBox').hidden=true;$('#bcPhotoWrap').hidden=true;$('#scanNote').hidden=false;
 $('#pasteBox').hidden=false;$('#pasteBtn').hidden=true;
}else{
 $('#scanBtn').hidden=!(navigator.mediaDevices?.getUserMedia&&isSecureContext);
}
drawHist();

// ---------- Claude (nur in der Claude-Vorschau) ----------
const ERR=c=>({not_granted:'Claude ist für diese Seite nicht freigegeben.',rate_limited:'Gerade zu viele Anfragen – bitte später noch einmal.',image_rejected:'Dieses Bild ging nicht – bitte ein anderes Foto (JPEG/PNG).',invalid_json:'Die Antwort war unvollständig – bitte noch einmal versuchen.'}[c]||'Das hat nicht geklappt – bitte noch einmal versuchen.');
(async()=>{
 try{S=await window.claude?.use?.('sample')}catch(e){S=null}
 if(!S)return;
 if(!$('#v-result').hidden)render();
 const lim=await S.limits().catch(()=>null);
 if(lim?.images){$('#photoWrap').hidden=false;$('#photo').accept=lim.images.mediaTypes.join(',')}
})();

let busyAi=false;
async function explainUnknown(b){
 if(busyAi)return;busyAi=true;b.disabled=true;
 const m=$('#aiMsg');m.innerHTML='<span class="spin"></span>Claude denkt nach …';
 try{
  const list=last.unk.slice(0,15);
  const out=await S.json(`Du erklärst Zutaten von deutschen Lebensmitteletiketten für ein Fachpublikum mit Vorwissen in Ernährungswissenschaft. Erkläre jede der folgenden Angaben in 1–2 präzisen, sachlichen Sätzen mit Fachbegriffen (chemische Natur, technologische Funktion, ggf. ADI und Bewertung), Stand EU-Recht und Bewertungen von EFSA/BfR. Keine Panikmache. Wenn du dir unsicher bist oder es kein Lebensmittelbegriff ist, sag das ehrlich.\n\nAngaben:\n${list.map(x=>'- '+x).join('\n')}\n\nAntworte nur mit einem JSON-Array, ein Objekt pro Angabe: [{"name":"…","funktion":"z. B. Zutat, Verdickungsmittel","erklaerung":"…","status":"ok|info|warn"}]`);
  const arr=Array.isArray(out)?out:[];
  $('#aiOut').innerHTML=arr.map(o=>item({n:String(o.name||''),f:String(o.funktion||''),x:String(o.erklaerung||''),s:['ok','info','warn'].includes(o.status)?o.status:'info',c:[]},{ai:true,open:true})).join('');
  m.textContent='';b.hidden=true;
 }catch(err){m.textContent=ERR(err?.code);b.disabled=false;if(err?.code==='not_granted')b.hidden=true}
 busyAi=false;
}

$('#photo').addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f||!S)return;
 const m=$('#photoMsg');m.innerHTML='<span class="spin"></span>Claude liest das Etikett …';
 try{
  const out=await S.json('Das Foto zeigt die Verpackung eines Lebensmittels. Schreibe die Zutatenliste wortgetreu ab, inklusive Hinweisen wie „Kann Spuren von … enthalten“. Antworte nur mit JSON: {"produkt": "Name oder null", "zutaten": "die Zutatenliste oder null, falls keine lesbar ist"}',{images:[f]});
  if(out&&typeof out.zutaten==='string'&&out.zutaten.trim()){
   $('#zt').value=out.zutaten.trim();
   $('#zt').dispatchEvent(new Event('input',{bubbles:true}));
   m.textContent='';
   check(out.zutaten,null);
  }else m.textContent='Auf dem Foto war keine Zutatenliste lesbar. Versuch es näher und mit gutem Licht.';
 }catch(err){m.textContent=ERR(err?.code)}
 e.target.value='';
});

// ---------- Lexikon ----------
const LF=[['all','Alle'],['b','Risiko belegt'],['d','Wird diskutiert'],['e','Zusatzstoffe'],['z','Zutaten'],['k','Funktionen'],['w','Etikett-Wissen']];
let lf='all';
$('#lexF').innerHTML=LF.map(f=>`<button data-f="${f[0]}" aria-pressed="${f[0]==='all'}">${f[1]}</button>`).join('');
const lexRows=()=>{const q=$('#q').value.trim().toLowerCase().replace(/\s/g,'');return L.filter(e=>(lf==='all'||e.t===lf||e.h===lf)&&(!q||(e.n+e.f+e.c.join('')+e.a.join('')+e.x).toLowerCase().replace(/\s/g,'').includes(q)))};
function lex(){
 const r=lexRows();
 $('#lexCount').textContent=r.length===1?'1 Eintrag':r.length+' Einträge';
 $('#lex').innerHTML=r.map(e=>item(e)).join('')||'<p class="none" style="padding:14px 0">Nichts gefunden. Probiere einen anderen Begriff.</p>';
 document.querySelectorAll('#lexF [data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===lf));
}
$('#lexF').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;lf=b.dataset.f;lex()});
$('#q').addEventListener('input',lex);
$('#lexCount').insertAdjacentHTML('beforebegin',stufenInfo());
addEventListener('claude:export',e=>e.detail.setRows('#lex',lexRows().map(x=>({Code:x.c.join(', '),Name:x.n,Funktion:x.f,Bewertung:STAT[x.s][0],Belegstufe:x.h?STUFE[x.h][0]:'',Erklärung:x.x,Wirkung:(W[x.n]?.p||[]).map(p=>STUFE[p[0]][0]+': '+p[1]).join(' | ')}))));

// ---------- Start ----------
// Aufruf mit ?code=4008… öffnet direkt ein Produkt (z. B. als Lesezeichen)
const qcode=new URLSearchParams(location.search).get('code');
view();
if(qcode&&!IN_CLAUDE)show(qcode);

// Offline-Fähigkeit als installierbare App (nicht in der Claude-Vorschau)
if(!IN_CLAUDE&&'serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});

window.__ec={analyze,L,show};
