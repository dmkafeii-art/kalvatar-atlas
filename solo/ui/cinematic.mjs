// Presentation only. Values come from the committed turn, never from client-side RNG.
export function sceneKey(view){
 const place=view?.place;
 return place?.id?JSON.stringify([place.id,place.site?.id||null,Boolean(view.lodging?.inside)]):null;
}
export function changedScene(before,after){
 const a=sceneKey(before),b=sceneKey(after);
 return Boolean(a&&b&&a!==b);
}
export function pendingFaces(mode){return mode==='advantage'||mode==='disadvantage'?['?','?']:['?']}
export function resultFaces(check){
 if(!Array.isArray(check?.dice))return [];
 const chosen=check.dice.indexOf(check.die);
 return check.dice.map((value,index)=>({value,selected:index===chosen}));
}
export function makeDie(doc,value,{selected=false,pending=false,id}={}){
 const die=doc.createElement('span');die.className='roll-die'+(selected?' die-selected':'');
 if(id)die.id=id;die.setAttribute('aria-hidden','true');
 const face=doc.createElement('span');face.className='die-face';face.textContent=String(value);die.append(face);
 if(!pending)die.classList.add('die-revealed');
 return die;
}
export function renderPendingDice(doc,root,mode){
 root.replaceChildren(...pendingFaces(mode).map((v,i)=>makeDie(doc,v,{pending:true,id:i===0?'rollDie':undefined})));
}
export function renderResultDice(doc,root,check){
 root.replaceChildren(...resultFaces(check).map(({value,selected})=>makeDie(doc,value,{selected})));
}
