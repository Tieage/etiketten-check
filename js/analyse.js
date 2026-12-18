// Zerlegt eine Zutatenliste und gleicht sie mit dem Lexikon ab.
import {L,ALIAS,CODE,AL,prepAl,MEAT,ANIMAL} from './lexikon.js';

const STOP=/^(und|von|aus|mit|enthält|enthalten|zutaten|sowie|teilweise|ganz|in|unterschiedlichen|anteilen|veränderlichen|gewichtsanteilen|speisefettsäuren|eine|phenylalaninquelle|k|i|ii|iii|der|die|das|zum|teil|vom|fettarmer|fettarmes|fettarm|stark|entölt|entöltes|gemahlen|gemahlene|geröstet|geröstete|getrocknet|getrocknete|gehackt|gehackte|frisch|frische|pflanzlich|pflanzliche|natürlich|natürliches|natürliche|bio|aus|kontrolliert|ökologischem|anbau|konzentrat|pulver|extrakt|anteil|mind|mindestens)$/;

export const alName=k=>AL.find(a=>a[0]===k)?.[1]||k;

// extra (optional, z. B. aus Open Food Facts): {additives:['e322',…], allergens:['milch',…], traces:[…]}
export function analyze(text,extra={}){
 const orig=String(text||'').replace(/_/g,''),low=orig.toLowerCase();
 const sp=low.search(/kann\s+spuren/);
 const main=sp>=0?low.slice(0,sp):low, trace=sp>=0?low.slice(sp):'';
 // Komma zwischen Ziffern (8,7 %) trennt keine Zutaten
 const cut=x=>x.replace(/\n/g,',').split(/,(?!\d)|[;()\[\]]|:|\.(?=\s|$)/).map(t=>t.trim()).filter(Boolean);
 const toks=cut(main),otoks=cut(orig.slice(0,main.length));
 const all=[];
 const hits=[],seen=new Set(),unk=[],cls=[];let n=0;
 const addHit=id=>{if(!seen.has(id)){seen.add(id);hits.push(id)}};
 toks.forEach((tok,ti)=>{
  let th=null;
  let w=' '+tok.replace(/\*|\d+([.,]\d+)?\s?%/g,' ').replace(/\s+/g,' ')+' ';
  let found=false,onlyCls=true;
  w=w.replace(/e\s?-?(\d{3,4})\s?([a-f](?![a-zäöüß]))?/g,(m,d,l)=>{
   const id=CODE['e'+d+(l||'')]??CODE['e'+d];
   if(id!=null){addHit(id);th??=id}else unk.push('E'+d+(l||''));
   found=true;onlyCls=false;return ' ';
  });
  for(const [a,id] of ALIAS){
   if(!w.includes(a))continue;
   w=w.split(a).join(' ');found=true;
   if(id<0){onlyCls=false;continue}
   if(L[id].t==='k'){if(!cls.includes(id))cls.push(id);continue}
   onlyCls=false;addHit(id);th??=id;
  }
  const rest=w.replace(/[^a-zäöüß\s-]/g,' ').split(/\s+/).filter(x=>x.length>2&&!STOP.test(x)&&!/^-+$/.test(x));
  if(rest.length&&(!found||rest.join('').length>3)){unk.push(rest.join(' '));onlyCls=false}
  if(!onlyCls){n++;const lab=(otoks[ti]||tok).replace(/\*/g,'').replace(/\s+/g,' ').trim();all.push([lab.charAt(0).toUpperCase()+lab.slice(1),th])}
 });
 // Zusatzstoffe, die Open Food Facts erkannt hat (z. B. "en:e322i")
 for(const t of extra.additives||[]){
  const m=/e(\d{3,4})([a-f])?/.exec(String(t).toLowerCase());if(!m)continue;
  const id=CODE['e'+m[1]+(m[2]||'')]??CODE['e'+m[1]];
  if(id!=null)addHit(id);else unk.push('E'+m[1]+(m[2]||''));
 }
 // Zusatzstoffe, die nur Open Food Facts kennt, hinten anhängen
 for(const id of hits)if(!all.some(x=>x[1]===id))all.push([L[id].n,id]);
 const pm=prepAl(main),pt=prepAl(trace);
 const al=[...new Set([...AL.filter(a=>a[2].test(pm)).map(a=>a[0]),...(extra.allergens||[])])];
 const tr=[...new Set([...AL.filter(a=>a[2].test(pt)).map(a=>a[0]),...(extra.traces||[])])].filter(k=>!al.includes(k));
 const why=[],maybe=[];
 const vegi=!MEAT.test(pm);
 if(MEAT.test(pm.replace(/gelatine|karmin|cochenille|e ?120/g,' ')))why.push('Fleisch oder Fisch');
 for(const k of ['milch','ei','fisch','krebs','weich'])if(al.includes(k))why.push(alName(k));
 if(ANIMAL.test(pm))why.push('Honig');
 for(const id of hits){const e=L[id];if(e.g.includes('v-'))why.push(e.n);if(e.g.includes('v?'))maybe.push(e.n)}
 if(!vegi&&!why.length)why.push('tierische Zutaten');
 return {all,hits,cls,unk:[...new Set(unk)].slice(0,30),al,tr,n,vegan:why.length?'no':maybe.length?'maybe':'yes',vegi,why:[...new Set(why)],maybe};
}
