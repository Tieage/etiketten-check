// Produktdaten aus Open Food Facts (https://world.openfoodfacts.org, Lizenz ODbL).
const FIELDS='code,product_name,product_name_de,generic_name_de,brands,quantity,ingredients_text,ingredients_text_de,allergens_tags,traces_tags,additives_tags,nutriscore_grade,nova_group,image_front_small_url,nutriments,categories_tags';
const ALLERGEN={'en:gluten':'gluten','en:milk':'milch','en:eggs':'ei','en:soybeans':'soja','en:nuts':'nuss','en:peanuts':'erdnuss','en:fish':'fisch','en:crustaceans':'krebs','en:molluscs':'weich','en:celery':'sellerie','en:mustard':'senf','en:sesame-seeds':'sesam','en:sulphur-dioxide-and-sulphites':'sulfit','en:lupin':'lupine'};
const mapAl=tags=>(tags||[]).map(t=>ALLERGEN[t]).filter(Boolean);

// Prüfziffer für EAN-8, EAN-13, UPC-A (12) und GTIN-14
export function validCode(code){
 if(!/^\d{8}$|^\d{12,14}$/.test(code))return false;
 const d=[...code].map(Number),c=d.pop();
 const s=d.reverse().reduce((a,x,i)=>a+x*(i%2?1:3),0);
 return (10-s%10)%10===c;
}

export const productUrl=code=>`https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`;

// Liefert ein vereinfachtes Produkt, null wenn unbekannt; wirft bei Netzwerkfehlern.
export async function lookup(code){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),12000);
 let res;
 try{res=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`,{signal:ctl.signal})}
 finally{clearTimeout(t)}
 if(res.status===404)return null;
 if(!res.ok)throw new Error('HTTP '+res.status);
 const j=await res.json();
 if(!j||j.status===0||!j.product)return null;
 const p=j.product,n=p.nutriments||{};
 const num=k=>typeof n[k]==='number'?n[k]:(n[k]!=null&&!isNaN(parseFloat(n[k]))?parseFloat(n[k]):null);
 return {
  code:String(p.code||code),
  name:p.product_name_de||p.product_name||p.generic_name_de||'',
  brand:(p.brands||'').split(',')[0].trim(),
  quantity:p.quantity||'',
  ingredients:(p.ingredients_text_de||p.ingredients_text||'').trim(),
  ingredientsLangDe:!!p.ingredients_text_de,
  allergens:mapAl(p.allergens_tags),
  traces:mapAl(p.traces_tags),
  additives:p.additives_tags||[],
  nutriscore:/^[a-e]$/.test(p.nutriscore_grade||'')?p.nutriscore_grade:null,
  nova:[1,2,3,4].includes(+p.nova_group)?+p.nova_group:null,
  image:/^https:\/\//.test(p.image_front_small_url||'')?p.image_front_small_url:'',
  drink:(p.categories_tags||[]).includes('en:beverages'),
  cats:(p.categories_tags||[]).filter(t=>/^en:[a-z0-9-]+$/.test(t)),
  nutr:{kcal:num('energy-kcal_100g'),fat:num('fat_100g'),sat:num('saturated-fat_100g'),carbs:num('carbohydrates_100g'),sugar:num('sugars_100g'),fiber:num('fiber_100g'),protein:num('proteins_100g'),salt:num('salt_100g')},
 };
}

// Ähnliche Produkte aus derselben Kategorie mit besserem Nutri-Score (nur in Deutschland verkauft).
// Sucht zuerst in der genauesten Kategorie, dann eine Stufe allgemeiner. Höchstens 2 Anfragen.
const RANK={a:1,b:2,c:3,d:4,e:5};
export async function alternatives(p){
 const cats=(p.cats||[]).slice(-2).reverse();
 const limit=p.nutriscore?RANK[p.nutriscore]:3;
 for(const cat of cats){
  const url=`https://world.openfoodfacts.org/api/v2/search?categories_tags=${encodeURIComponent(cat)}&countries_tags=en:germany&fields=code,product_name,product_name_de,brands,nutriscore_grade,image_front_small_url&sort_by=popularity_key&page_size=50`;
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),15000);
  let j;
  try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error('HTTP '+r.status);j=await r.json()}
  finally{clearTimeout(t)}
  const list=(j.products||[])
   .filter(x=>x.code&&x.code!==p.code&&RANK[x.nutriscore_grade]&&RANK[x.nutriscore_grade]<limit&&(x.product_name_de||x.product_name))
   .map((x,i)=>({code:String(x.code),name:x.product_name_de||x.product_name,brand:(x.brands||'').split(',')[0].trim(),nutriscore:x.nutriscore_grade,image:/^https:\/\//.test(x.image_front_small_url||'')?x.image_front_small_url:'',pop:i}))
   .sort((a,b)=>RANK[a.nutriscore]-RANK[b.nutriscore]||a.pop-b.pop)
   .slice(0,5);
  if(list.length)return {cat,list};
 }
 return {cat:null,list:[]};
}
