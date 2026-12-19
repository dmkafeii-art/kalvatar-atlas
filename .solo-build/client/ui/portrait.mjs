// Optional private, device-local character portraits. Only decoded, resized raster images are stored.
// No upload, character data transmission or paid generation; the prompt is explicitly user-copyable.
const PREFIX='kalvatar-solo-portrait-v1:';
const SAFE_ID=/^s_[0-9a-f]{32}$/;
export const validPortrait=value=>typeof value==='string'&&value.length<=200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
export function loadPortrait(id,storage=null){if(!SAFE_ID.test(id||''))return null;try{const v=(storage||globalThis.localStorage).getItem(PREFIX+id);return validPortrait(v)?v:null}catch{return null}}
export function storePortrait(id,value,storage=null){if(!SAFE_ID.test(id||'')||(value!==null&&!validPortrait(value)))return false;try{storage=storage||globalThis.localStorage;if(value===null)storage.removeItem(PREFIX+id);else storage.setItem(PREFIX+id,value);return true}catch{return false}}
export async function preparePortrait(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('portrait_file');
 const bitmap=await createImageBitmap(file);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>24000000)throw new Error('portrait_file');
  const canvas=document.createElement('canvas');canvas.width=360;canvas.height=450;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('portrait_file');
  ctx.fillStyle='#10272c';ctx.fillRect(0,0,360,450);
  // Fit, not crop: players keep the framing of their chosen art.
  const scale=Math.min(360/bitmap.width,450/bitmap.height),w=bitmap.width*scale,h=bitmap.height*scale;
  ctx.drawImage(bitmap,(360-w)/2,(450-h)/2,w,h);
  let data=canvas.toDataURL('image/jpeg',.84);if(!validPortrait(data))data=canvas.toDataURL('image/jpeg',.65);
  if(!validPortrait(data))throw new Error('portrait_file');return data;
 }finally{bitmap.close()}
}
export function portraitPrompt(character,profession,language='en'){
 const c=character||{},name=String(c.name||'').trim().slice(0,60),ancestry=String(c.ancestry||'').trim().slice(0,80),appearance=String(c.appearance||'').trim().slice(0,600),job=String(profession||'').trim().slice(0,80);
 const es=language==='es';
 return [es?'Retrato original de personaje de fantasía de Kalvatar. Ilustración vertical 4:5, encuadre de hombros y rostro, luz cinematográfica natural, estilo pictórico semirrealista, ropa y detalles de un archipiélago de fantasía marítima. No texto ni marcas de agua.':'Original fantasy character portrait for Kalvatar. Vertical 4:5, head-and-shoulders framing, natural cinematic lighting, semi-realistic painterly rendering, clothing and details appropriate to a maritime fantasy archipelago. No text or watermarks.',name&&(es?'Nombre: ':'Name: ')+name,ancestry&&(es?'Linaje: ':'Ancestry: ')+ancestry,job&&(es?'Profesión: ':'Profession: ')+job,appearance&&(es?'Apariencia: ':'Appearance: ')+appearance].filter(Boolean).join('\n');
}
