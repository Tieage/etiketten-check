// Barcode-Erkennung: eingebauter BarcodeDetector (Chrome/Android) oder zxing-wasm als Ersatz (z. B. iPhone).
import {validCode} from './off.js';

const FORMATS=['ean_13','ean_8','upc_a','upc_e'];
let det=null;

async function detector(){
 if(det)return det;
 if('BarcodeDetector' in window){
  try{
   const f=await window.BarcodeDetector.getSupportedFormats();
   if(f.includes('ean_13'))return det=new window.BarcodeDetector({formats:FORMATS});
  }catch(e){}
 }
 const m=await import('../vendor/barcode-detector/ponyfill.js');
 const wasm=new URL('../vendor/barcode-detector/zxing_reader.wasm',import.meta.url).href;
 m.prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?wasm:pre+p}});
 return det=new m.BarcodeDetector({formats:FORMATS});
}

// UPC-E/UPC-A in die 13-stellige Form bringen, wie Open Food Facts sie meist führt
function norm(raw){
 const c=String(raw).replace(/\D/g,'');
 if(c.length===12)return '0'+c;
 return c;
}
const pick=codes=>codes.map(b=>norm(b.rawValue)).find(c=>validCode(c)||validCode(c.replace(/^0/,'')));

export const cameraAvailable=()=>!!navigator.mediaDevices?.getUserMedia;

// Barcode in einem Foto suchen
export async function decodeFile(file){
 const d=await detector();
 const bmp=await createImageBitmap(file);
 try{return pick(await d.detect(bmp))||null}finally{bmp.close?.()}
}

// Kamera-Scan. ui = {video, status(text)}; liefert ein Objekt mit stop(); onCode wird einmal aufgerufen.
export async function startScan(ui,onCode){
 ui.status('Kamera wird gestartet …');
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
 let stopped=false,timer=0;
 const stop=()=>{stopped=true;clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());ui.video.srcObject=null};
 ui.video.srcObject=stream;
 ui.video.setAttribute('playsinline','');ui.video.muted=true;
 await ui.video.play();
 ui.status('Lade Barcode-Leser …');
 const d=await detector();
 if(stopped)return {stop};
 ui.status('Halte den Strichcode in den Rahmen');
 let last='',same=0;
 const tick=async()=>{
  if(stopped)return;
  try{
   if(ui.video.readyState>=2){
    const c=pick(await d.detect(ui.video));
    // zweimal hintereinander derselbe Code = sicher gelesen
    if(c){same=c===last?same+1:1;last=c;if(same>=2){navigator.vibrate?.(60);stop();onCode(c);return}}
   }
  }catch(e){}
  timer=setTimeout(tick,180);
 };
 tick();
 return {stop};
}
