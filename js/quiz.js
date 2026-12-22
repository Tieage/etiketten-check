// Etiketten-Quiz: 10 Fragen pro Runde, gebaut aus Lexikon, geprüften Aussagen und typischen Zuckerwerten.
import {L} from './lexikon.js';

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=v=>v.toLocaleString('de-DE',{maximumFractionDigits:1});
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const CUBE=3;

// Typische, gerundete Zuckerwerte pro 100 g bzw. 100 ml (Produkte schwanken je nach Marke)
const FOODS=[
 ['Cola',10.6,'ml'],['Orangensaft',9,'ml'],['Apfelsaft',10,'ml'],['Eistee',6,'ml'],['Energydrink',11,'ml'],
 ['Ketchup',23,'g'],['Nuss-Nougat-Creme',56,'g'],['Gummibärchen',46,'g'],['Vollmilchschokolade',55,'g'],
 ['Cornflakes',8,'g'],['Knuspermüsli',22,'g'],['Haferflocken',1,'g'],['Fruchtjoghurt',13,'g'],['Naturjoghurt',4,'g'],
 ['Banane',12,'g'],['Apfel',10,'g'],
];
// Aussagen zum Prüfen – jede durch EU-Recht, EFSA, BfR oder WHO gedeckt
const TF=[
 ['Titandioxid (E171) ist in der EU in Lebensmitteln verboten.',true,'Seit 2022. Die EFSA konnte nicht ausschließen, dass die winzigen Teilchen das Erbgut schädigen.'],
 ['„Ohne Zuckerzusatz“ heißt: Das Produkt enthält keinen Zucker.',false,'Es darf kein Zucker zugesetzt sein. Natürlicher Zucker, etwa aus Früchten oder Milch, kann trotzdem reichlich drin sein.'],
 ['Die Zutaten stehen nach Menge sortiert – die erste ist am meisten enthalten.',true,'So schreibt es die EU-Lebensmittelinformationsverordnung vor. Steht Zucker vorne, steckt viel davon drin.'],
 ['Milchsäure (E270) enthält immer Milch.',false,'Trotz des Namens wird sie meist durch Gärung aus Pflanzen gewonnen und ist in der Regel milchfrei.'],
 ['Die WHO empfiehlt höchstens 5 g Salz am Tag.',true,'Das ist etwa ein Teelöffel. Die meisten Erwachsenen essen fast doppelt so viel – vor allem über Brot, Wurst, Käse und Fertiggerichte.'],
 ['„Natürliches Aroma“ stammt immer aus der Frucht, die auf der Packung abgebildet ist.',false,'Nur bei „natürliches Erdbeeraroma“ muss es zu mindestens 95 % aus Erdbeeren stammen. „Natürliches Aroma“ allein kann aus anderen natürlichen Quellen kommen.'],
 ['Sulfite gehören zu den 14 Hauptallergenen, die auf der Packung hervorgehoben werden müssen.',true,'Ab 10 mg pro kg oder Liter. Sie stecken oft in Wein und Trockenobst und können bei Asthma Beschwerden auslösen.'],
 ['Lebensmittel mit Azofarbstoffen wie Tartrazin müssen einen Warnhinweis tragen.',true,'„Kann Aktivität und Aufmerksamkeit bei Kindern beeinträchtigen.“ Das gilt in der EU seit 2010.'],
 ['Gepökelte Wurst sollte man möglichst scharf anbraten.',false,'Beim starken Erhitzen können aus Nitrit krebserregende Nitrosamine entstehen. Gepökeltes besser nicht scharf braten oder grillen.'],
 ['Vollständig gehärtete Fette enthalten viele Transfette.',false,'Transfette entstehen vor allem bei teilweise gehärteten Fetten. Die EU begrenzt sie seit 2021.'],
 ['Glukose-Fruktose-Sirup ist eine Form von Zucker.',true,'Ja – genau wie Dextrose, Invertzucker oder Fruchtsaftkonzentrat. Hersteller verteilen Zucker gern auf mehrere Namen.'],
 ['Nach dem Mindesthaltbarkeitsdatum (MHD) muss man ein Lebensmittel wegwerfen.',false,'Viele Lebensmittel sind danach noch gut: anschauen, riechen, probieren. Anders beim Verbrauchsdatum („zu verbrauchen bis“), etwa bei Hackfleisch.'],
 ['Auf EU-Etiketten sind Ballaststoffe in den „Kohlenhydraten“ enthalten.',false,'Die LMIV zählt nur verwertbare Kohlenhydrate; Ballaststoffe werden getrennt angegeben und mit 2 kcal/g berechnet.'],
 ['Polyole werden in der EU mit 2,4 kcal/g berechnet, Erythrit mit 0 kcal/g.',true,'So legt es Anhang XIV der LMIV fest.'],
 ['Die EFSA hat 2022 eine tolerierbare Höchstmenge für zugesetzten Zucker festgelegt.',false,'Sie konnte keine sichere Obergrenze ableiten und empfiehlt, die Aufnahme so gering wie möglich zu halten.'],
 ['Die IARC hat Aspartam 2023 als „möglicherweise krebserregend“ (Gruppe 2B) eingestuft.',true,'Die JECFA hat den ADI von 40 mg/kg Körpergewicht zugleich bestätigt – Gefahr (Hazard) und Risiko sind verschiedene Bewertungen.'],
 ['Salz auf der Nährwerttabelle = Natrium × 2,5.',true,'So rechnet die LMIV. 1 g Salz entspricht also 400 mg Natrium.'],
 ['NOVA-Gruppe 4 bedeutet: Das Produkt enthält Zucker.',false,'NOVA ordnet nach dem Verarbeitungsgrad. Gruppe 4 sind industrielle Formulierungen, oft mit Zutaten, die in der Küche nicht vorkommen, etwa Emulgatoren, Aromen oder modifizierte Stärke.'],
 ['Aspartam ist für Menschen mit Phenylketonurie (PKU) gefährlich.',true,'Deshalb muss auf der Packung stehen: „enthält eine Phenylalaninquelle“.'],
];

const unit=f=>f[2]==='ml'?'100 ml':'100 g';
const cubes=(n,cls='')=>`<span class="qcubes ${cls}">${'<i></i>'.repeat(Math.min(n,20))}${n>20?`<b>+${n-20}</b>`:''}</span>`;

function qCompare(){
 let a,b;do{[a,b]=shuffle(FOODS)}while(Math.abs(a[1]-b[1])<3);
 const win=a[1]>b[1]?0:1;
 return {kind:'cmp',q:'Was hat mehr Zucker?',sub:`pro ${a[2]===b[2]?unit(a):'100 g bzw. 100 ml'}`,opts:[a[0],b[0]],ok:win,
  ex:[a,b].map(f=>`<p class="qrow"><b>${esc(f[0])}</b> etwa ${fmt(f[1])} g ${cubes(Math.round(f[1]/CUBE))}</p>`).join('')+'<p class="fine">Typische, gerundete Werte – je nach Marke etwas anders.</p>'};
}
function qCubes(){
 const can=Math.random()<.4;
 const f=can?FOODS[0]:pick(FOODS.filter(x=>x[1]>=8&&x[0]!=='Cola'));
 const amount=can?330:100,g=f[1]*amount/100,n=Math.round(g/CUBE);
 const opts=shuffle([...new Set([n,Math.max(1,Math.round(n/2)),Math.round(n*1.6)+1,Math.round(n*2.4)+2])]).slice(0,4);
 if(!opts.includes(n))opts[0]=n;
 return {kind:'mc',q:`Wie viele Würfel Zucker stecken in ${can?'einer Dose Cola (330 ml)':`100 ${f[2]} ${f[0]}`}?`,sub:'1 Würfel ≈ 3 g',opts:opts.map(String),ok:opts.indexOf(n),
  ex:`<p class="qrow">Etwa <b>${fmt(g)} g</b> Zucker = <b>${n} Würfel</b></p>${cubes(n,'big')}<p class="fine">Typischer, gerundeter Wert.</p>`};
}
function qCode(){
 const adds=L.filter(e=>e.t==='e'&&e.c.length&&e.c.length<4);
 const e=pick(adds),others=shuffle(adds.filter(x=>x!==e&&x.f!==e.f)).slice(0,3);
 const opts=shuffle([e,...others]);
 return {kind:'mc',q:`Was verbirgt sich hinter ${esc(e.c[0])}?`,sub:'',opts:opts.map(x=>x.n),ok:opts.indexOf(e),
  ex:`<p class="qrow"><b>${esc(e.c[0])} = ${esc(e.n)}</b> · ${esc(e.f)}</p><p>${esc((e.x.match(/^.*?[a-zäöüß)]\.(\s|$)/)||[e.x])[0])}</p>`};
}
function qTF(used){
 const t=pick(TF.filter(x=>!used.has(x[0])))||pick(TF);used.add(t[0]);
 return {kind:'tf',q:'Stimmt das?',sub:t[0],opts:['Stimmt','Stimmt nicht'],ok:t[1]?0:1,ex:`<p>${esc(t[2])}</p>`};
}
function round(){
 const used=new Set();
 return shuffle([qCompare(),qCompare(),qCompare(),qCubes(),qCubes(),qCode(),qCode(),qTF(used),qTF(used),qTF(used)]);
}

const BADGES=[[10,'Etiketten-Profi','Alles richtig! Dir macht keine Zutatenliste etwas vor.'],[8,'Durchblicker','Stark – du erkennst die meisten Tricks auf der Packung.'],[5,'Auf gutem Weg','Schon einiges gewusst. Noch eine Runde?'],[0,'Neugierig','Jetzt weißt du mehr als vorher – probier es gleich nochmal.']];

export function initQuiz(root,store){
 let qs=[],i=0,score=0,streak=0,best=store.get('ec-quiz',0),locked=false;
 const start=()=>{
  root.innerHTML=`<div class="qstart"><div class="qhero"><svg viewBox="0 0 120 120" aria-hidden="true" class="qart"><g class="c1"><rect x="14" y="58" width="30" height="30" rx="6"/></g><g class="c2"><rect x="46" y="40" width="30" height="30" rx="6"/></g><g class="c3"><rect x="78" y="62" width="30" height="30" rx="6"/></g><text x="61" y="62" text-anchor="middle" class="qm">?</text></svg>
   <h1>Etiketten-Quiz</h1><p class="lead">10 Fragen zu Zusatzstoffen, Kennzeichnungsrecht und Nährwerten.</p>
   <button class="primary" id="qGo">Quiz starten</button>
   ${best?`<p class="qbest">Dein Rekord: <b>${best} von 10</b></p>`:''}</div></div>`;
 };
 const show=()=>{
  const q=qs[i];locked=false;
  root.innerHTML=`<div class="qtop"><div class="qprog">${qs.map((_,k)=>`<i class="${k<i?'done':k===i?'now':''}"></i>`).join('')}</div>
   <div class="qstat"><span>Frage ${i+1} von ${qs.length}</span><span class="qscore">${score} Punkte${streak>1?` · <b class="qfire">Serie ${streak}</b>`:''}</span></div></div>
  <div class="qcard qin"><h2 class="qq">${esc(q.q)}</h2>${q.sub?`<p class="qsub">${esc(q.sub)}</p>`:''}
   <div class="qopts q-${q.kind}">${q.opts.map((o,k)=>`<button data-a="${k}">${q.kind==='cmp'?`<span class="qini">${esc(o[0])}</span>`:''}<span>${esc(o)}</span></button>`).join('')}</div>
   <div class="qfb" hidden></div></div>`;
 };
 const burst=btn=>{
  if(RM.matches)return;
  const r=btn.getBoundingClientRect(),box=root.getBoundingClientRect();
  for(let k=0;k<12;k++){const s=document.createElement('i');s.className='qbit';const a=k/12*Math.PI*2;
   s.style.cssText=`left:${r.left-box.left+r.width/2}px;top:${r.top-box.top+r.height/2}px;--x:${Math.cos(a)*(60+Math.random()*40)}px;--y:${Math.sin(a)*(50+Math.random()*40)}px;--r:${Math.random()*360}deg;animation-delay:${Math.random()*60}ms`;
   root.appendChild(s);setTimeout(()=>s.remove(),900)}
 };
 const answer=k=>{
  if(locked)return;locked=true;
  const q=qs[i],right=k===q.ok,btns=root.querySelectorAll('.qopts button');
  btns.forEach((b,j)=>{b.disabled=true;if(j===q.ok)b.classList.add('ok');else if(j===k)b.classList.add('no')});
  if(right){score++;streak++;burst(btns[k]);navigator.vibrate?.(30)}else{streak=0;navigator.vibrate?.([40,40,40])}
  const fb=root.querySelector('.qfb');fb.hidden=false;fb.className='qfb '+(right?'good':'bad');
  fb.innerHTML=`<p class="qverdict">${right?pick(['Richtig!','Genau!','Stimmt!','Super!']):'Leider nicht.'}</p>${q.ex}<button class="primary" id="qNext">${i<qs.length-1?'Weiter':'Ergebnis ansehen'}</button>`;
  root.querySelector('.qscore').innerHTML=`${score} Punkte${streak>1?` · <b class="qfire">Serie ${streak}</b>`:''}`;
  fb.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'nearest'});
 };
 const end=()=>{
  const nb=score>best;if(nb){best=score;store.set('ec-quiz',best)}
  const b=BADGES.find(x=>score>=x[0]);
  root.innerHTML=`<div class="qend qin"><div class="qmedal" style="--p:${score*10}"><b>${score}</b><span>von 10</span></div>
   <h1>${b[1]}</h1><p class="lead">${b[2]}</p>${nb?'<p class="qnew">Neuer Rekord!</p>':`<p class="qbest">Dein Rekord: <b>${best} von 10</b></p>`}
   <button class="primary" id="qGo">Nochmal spielen</button></div>`;
 };
 root.addEventListener('click',e=>{
  if(e.target.closest('#qGo')){qs=round();i=0;score=0;streak=0;show();return}
  if(e.target.closest('#qNext')){i++;if(i<qs.length)show();else end();scrollTo({top:0,behavior:'smooth'});return}
  const a=e.target.closest('[data-a]');if(a)answer(+a.dataset.a);
 });
 return {open(){if(!qs.length||i>=qs.length)start()}};
}
