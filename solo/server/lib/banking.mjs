// Exact, save-local Reckoners deposits and coin change. The integer Bits ledger
// remains authoritative; individual coin counts must always add up to it.
export const COIN_VALUES=Object.freeze({orsals:1000,anchors:100,tides:10,bits:1});
const names=Object.keys(COIN_VALUES),ascending=[...names].reverse();
const integer=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const pair=(en,es)=>({en,es});
export function coinTotal(coins,limit=1e9){
 if(!coins||typeof coins!=='object'||Array.isArray(coins)||Object.keys(coins).length!==names.length||!names.every(k=>Object.hasOwn(coins,k)&&integer(coins[k],limit)))return null;
 const total=names.reduce((sum,k)=>sum+coins[k]*COIN_VALUES[k],0);
 return integer(total,limit)?total:null;
}
export function coinsForBits(bits){
 const coins={};
 for(const k of names){const v=COIN_VALUES[k];coins[k]=Math.floor(bits/v);bits%=v}
 return coins;
}
export function changeCoins(coins,delta){
 const next={...coins};
 if(delta>=0){
  const gain=coinsForBits(delta);
  for(const k of names)next[k]+=gain[k];
  return next;
 }
 let needed=-delta;
 if(coinTotal(next)<needed)throw new TypeError('Insufficient purse');
 // Spend small coins first; break one larger coin and return exact change if needed.
 for(const k of ascending){const v=COIN_VALUES[k],take=Math.min(next[k],Math.floor(needed/v));next[k]-=take;needed-=take*v}
 if(needed>0){
  const k=ascending.find(k=>next[k]>0&&COIN_VALUES[k]>needed);
  if(!k)throw new TypeError('Cannot make exact change');
  next[k]--;const back=coinsForBits(COIN_VALUES[k]-needed);
  for(const key of names)next[key]+=back[key];
 }
 return next;
}
export function reconcilePurseCoins(before,after){
 if(!before.purse.coins)return;
 after.purse.coins=changeCoins(before.purse.coins,after.purse.bits-before.purse.bits);
}
// Last check of a turn: the Bits ledger is the authority. A charge that forgot the individual coins is put
// right from the coins the turn began with, instead of refusing the player's whole turn.
export function settlePurseCoins(before,after){
 if(!after.purse.coins||coinTotal(after.purse.coins)===after.purse.bits)return;
 after.purse.coins=before.purse.coins&&coinTotal(before.purse.coins)===before.purse.bits?changeCoins(before.purse.coins,after.purse.bits-before.purse.bits):coinsForBits(after.purse.bits);
}
export function validateBanking(s,limits){
 if(s.purse.coins!=null&&coinTotal(s.purse.coins,limits.bits)!==s.purse.bits)throw new TypeError('Invalid state: purse coin denominations');
 const a=s.reckonersAccount;
 if(a!=null&&(!a||a.institution!=='reckoners-hall'||!integer(a.balanceBits,limits.bits)||!integer(a.openedTurn,s.history.turns)||a.openedTurn<1||!integer(a.lastTurn,s.history.turns)||a.lastTurn<a.openedTurn))throw new TypeError('Invalid state: Reckoners account');
 // Registration only until the Atlas supplies authorized investment products.
 // The strict shape prevents a narrator or stale save from inventing a position.
 const i=s.reckonersInvestmentAccount;
 if(i!=null&&(!i||typeof i!=='object'||Array.isArray(i)||Object.keys(i).length!==2||i.institution!=='reckoners-hall'||!integer(i.registeredTurn,s.history.turns)||i.registeredTurn<1))throw new TypeError('Invalid state: Reckoners investment registration');
}
export const bankChoice=id=>typeof id==='string'&&id.startsWith('bank:');
export function bankAccess(world,s){
 return s.status==='active'&&!s.pendingCheck&&s.location.placeId==='goldwind'&&s.location.siteId==='banking-quarter'&&!s.lodging?.inside&&!(s.personalPlaces||[]).some(p=>p.inside)&&Boolean(world.entry('reckoners-hall'));
}
export function bankView(world,s){
 return {available:bankAccess(world,s),opened:Boolean(s.reckonersAccount),balanceBits:s.reckonersAccount?.balanceBits||0,coins:s.purse.coins||coinsForBits(s.purse.bits),tracked:Boolean(s.purse.coins),investment:{registered:Boolean(s.reckonersInvestmentAccount),investedBits:0,subscriptionsAvailable:false}};
}
const coinMoney=(bits,lang)=>[...Object.entries(coinsForBits(bits))].filter(([,n])=>n).map(([k,n])=>n+' '+(lang==='es'?({orsals:n===1?'Orsal':'Orsales',anchors:n===1?'Ancla':'Anclas',tides:n===1?'Marea':'Mareas',bits:n===1?'Ola':'Olas'})[k]:({orsals:n===1?'Orsal':'Orsals',anchors:n===1?'Anchor':'Anchors',tides:n===1?'Tide':'Tides',bits:n===1?'Bit':'Bits'})[k])).join(' · ')||(lang==='es'?'0 Olas':'0 Bits');
export function applyBanking(world,s,id,turn,limits){
 if(!bankAccess(world,s))return {error:'bank_unavailable'};
 // No funding, redemption, profit, loss or charge until approved Atlas terms
 // have been mapped into deterministic rules. Registration changes no money.
 if(id==='bank:investment:register'){
  if(s.reckonersInvestmentAccount)return {error:'bank_investment_already_registered'};
  s.reckonersInvestmentAccount={institution:'reckoners-hall',registeredTurn:turn};
  return {label:pair('Register investment account','Registra una cuenta de inversión'),fact:pair('Your investment account is registered separately from savings. No capital has been invested or deducted. Investment terms are not yet available.','Tu cuenta de inversión queda registrada por separado de los ahorros. No se ha invertido ni descontado capital. Las condiciones de inversión aún no están disponibles.')};
 }
 if(id.startsWith('bank:investment:'))return {error:'bank_investment_terms_pending'};
 const transfer=/^bank:(deposit|withdraw):(\d{1,10})$/u.exec(id);
 const exchange=/^bank:change:(\d{1,10}):(\d{1,10}):(\d{1,10}):(\d{1,10})$/u.exec(id);
 if(exchange){
  const coins=Object.fromEntries(names.map((k,i)=>[k,Number(exchange[i+1])]));
  if(coinTotal(coins,limits.bits)!==s.purse.bits)return {error:'bank_invalid_change'};
  s.purse.coins=coins;
  const en=names.map(k=>coins[k]+' '+k).join(', '),es=names.map((k,i)=>coins[k]+' '+['orsales','anclas','mareas','olas'][i]).join(', ');
  return {label:pair('Exchange purse coins','Cambia las monedas de tu bolsa'),fact:pair('The Reckoners exchange your purse into '+en+'. Its total value is unchanged.','Los Tesoreros cambian tu bolsa por '+es+'. Su valor total no cambia.')};
 }
 if(!transfer)return {error:'bank_invalid_amount'};
 const op=transfer[1],amount=Number(transfer[2]),account=s.reckonersAccount,balance=account?.balanceBits||0;
 if(!integer(amount,limits.bits)||amount===0)return {error:'bank_invalid_amount'};
 if(op==='deposit'&&(amount>s.purse.bits||amount+balance>limits.bits)||op==='withdraw'&&(!account||amount>balance||s.purse.bits+amount>limits.bits))return {error:'bank_insufficient_funds'};
 const change=op==='deposit'?-amount:amount;
 s.purse.coins=changeCoins(s.purse.coins||coinsForBits(s.purse.bits),change);
 s.purse.bits+=change;
 s.reckonersAccount={institution:'reckoners-hall',balanceBits:balance-change,openedTurn:account?.openedTurn||turn,lastTurn:turn};
 const amountEn=coinMoney(amount,'en'),amountEs=coinMoney(amount,'es'),netEn=coinMoney(s.reckonersAccount.balanceBits,'en'),netEs=coinMoney(s.reckonersAccount.balanceBits,'es');
 return {label:op==='deposit'?pair('Deposit '+amountEn+' at the Reckoners','Deposita '+amountEs+' en los Tesoreros'):pair('Withdraw '+amountEn+' from the Reckoners','Retira '+amountEs+' de los Tesoreros'),
 fact:op==='deposit'?pair((account?'The Reckoners record your deposit. ':'The Reckoners open your personal savings account. ')+'Deposited: '+amountEn+'. Savings principal: '+netEn+'. The money is no longer in your purse.',(account?'Los Tesoreros registran tu depósito. ':'Los Tesoreros abren tu cuenta personal de ahorro. ')+'Depositado: '+amountEs+'. Capital ahorrado: '+netEs+'. El dinero ya no está en tu bolsa.'):pair('The Reckoners return '+amountEn+' to your purse. Savings principal: '+netEn+'.','Los Tesoreros devuelven '+amountEs+' a tu bolsa. Capital ahorrado: '+netEs+'.')};
}
