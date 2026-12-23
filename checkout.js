import {hostWhatsApp} from './guest-messages.js?v=20261218';
import {productName} from './catalog-translations.js';

const copy={
 add:['Añadir al carrito','Add to cart','Ajouter au panier','In den Warenkorb'],
 now:['Comprar ahora','Buy now','Acheter maintenant','Jetzt kaufen'],
 view:['Ir al carrito','View cart','Voir le panier','Zum Warenkorb'],
 title:['Tu compra','Your cart','Votre panier','Dein Warenkorb'],
 keep:['Seguir comprando','Continue shopping','Continuer mes achats','Weiter einkaufen'],
 remove:['Quitar','Remove','Retirer','Entfernen'],
 empty:['Tu carrito está vacío','Your cart is empty','Votre panier est vide','Dein Warenkorb ist leer'],
 name:['Nombre de la reserva','Name on the reservation','Nom de la réservation','Name der Buchung'],
 room:['Dormitorio','Room','Chambre','Zimmer'],
 floor:['Piso completo','Entire floor','Étage entier','Gesamte Etage'],
 pay:['¿Cómo deseas pagar?','How would you like to pay?','Comment souhaitez-vous payer ?','Wie möchtest du bezahlen?'],
 charge:['Cargar a mi dormitorio y pagar antes de mi salida','Charge my room and pay before checkout','Ajouter à ma note et régler avant mon départ','Auf mein Zimmer schreiben und vor der Abreise bezahlen'],
 transfer:['Deseo realizar una transferencia','I’d like to pay by bank transfer','Je souhaite faire un virement','Ich möchte per Überweisung bezahlen'],
 cash:['Ya pagué en efectivo al personal','I’ve already paid the staff in cash','J’ai déjà payé le personnel en espèces','Ich habe bereits beim Personal bar bezahlt'],
 send:['Confirmar y notificar compra','Confirm and notify host','Confirmer et prévenir l’hôte','Kauf bestätigen und Gastgeber informieren'],
 note:["Al confirmar, tu compra quedará registrada y se abrirá WhatsApp. Por favor, pulsa «Enviar» para avisarnos. El mensaje ya incluye todos los datos que necesitamos. No tienes que editarlo.","When you confirm, your purchase will be recorded and WhatsApp will open. Please tap “Send” to let us know. The message already includes everything we need. You don’t need to edit it.","Une fois votre achat confirmé, il sera enregistré et WhatsApp s’ouvrira. Appuyez sur « Envoyer » pour nous prévenir. Le message contient déjà toutes les informations nécessaires. Vous n’avez rien à modifier.","Sobald du bestätigst, wird dein Einkauf erfasst und WhatsApp öffnet sich. Tippe bitte auf „Senden“, um uns zu benachrichtigen. Die Nachricht enthält bereits alle nötigen Angaben. Du musst nichts ändern."],
 ok:['Compra registrada','Purchase recorded','Achat enregistré','Kauf erfasst'],
 reopen:['Abrir WhatsApp de nuevo','Reopen WhatsApp','Rouvrir WhatsApp','WhatsApp erneut öffnen'],
 sent:['Pulsa Enviar en WhatsApp. Si no se abrió, usa el botón. Tu compra ya está registrada.','Tap Send in WhatsApp. If it didn’t open, use the button. Your purchase is already recorded.','Appuyez sur Envoyer dans WhatsApp. Si nécessaire, utilisez le bouton. Votre achat est déjà enregistré.','Tippe in WhatsApp auf Senden. Falls nötig, nutze die Schaltfläche. Dein Kauf ist bereits erfasst.'],
 stock:['Unidades no disponibles. Reduce la cantidad o quita el producto.','Insufficient stock. Reduce the quantity or remove the item.','Stock insuffisant. Réduisez la quantité ou retirez le produit.','Nicht genug auf Lager. Menge reduzieren oder Artikel entfernen.'],
 price:['El precio cambió. Revisa el total antes de confirmar.','Price changed. Check the new total before confirming.','Prix modifié. Vérifiez le total avant de confirmer.','Preis geändert. Prüfe den neuen Gesamtbetrag.'],
 err:['No se completó la compra. Consulta al personal.','Purchase not completed. Please ask the staff.','Achat non finalisé. Contactez le personnel.','Kauf nicht abgeschlossen. Bitte das Personal fragen.'],
 retry:['Conexión interrumpida. Reintenta para comprobar esta misma compra.','Connection interrupted. Retry to check the same purchase.','Connexion interrompue. Réessayez pour vérifier ce même achat.','Verbindung unterbrochen. Erneut versuchen, um diesen Kauf zu prüfen.'],
 busy:['Registrando…','Saving…','Enregistrement…','Wird gespeichert…'],
 ask:['¿Dudas sobre la tienda?','Shop questions?','Une question sur la boutique ?','Fragen zum Shop?'],
 total:['Total','Total','Total','Gesamt'],
 limit:['Máximo 20 productos distintos por compra.','Up to 20 different products per purchase.','20 produits différents par achat au maximum.','Maximal 20 verschiedene Artikel pro Einkauf.'],
 qty:['Cantidad','Quantity','Quantité','Menge'],
 done:['Listo','Done','Terminé','Fertig'],
 valid:['Escribe el nombre de la reserva sin símbolos especiales.','Enter the booking name without special symbols.','Indiquez le nom de réservation sans caractères spéciaux.','Buchungsnamen ohne Sonderzeichen eingeben.']
};
const payments={room:'charge',transfer:'transfer',cash:'cash'};
const roomLabel=r=>({Fresca:'Fresca (C)',Japonesa:'Japonesa (B)',Twins:'Twins (A)'})[r]||r;
const rooms=['Sunset','Breeze','Fresca','Japonesa','Twins','Piso completo'];
const rd=n=>'RD$'+Number(n).toLocaleString('es-DO',{maximumFractionDigits:2});
const el=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e};
function button(txt,fn,cls=''){const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b}
const id=key=>document.getElementById(key);
function stepper(n,fn,label){
 const box=el('div','','np-count'),num=el('output',n);
 const change=d=>{n+=d;num.textContent=n;minus.disabled=n<=1;plus.disabled=n>=50;fn(n)};
 const minus=button('−',()=>change(-1)),plus=button('+',()=>change(1));
 for(const b of [minus,plus])b.setAttribute('aria-label',label+' '+b.textContent);
 minus.disabled=n<=1;plus.disabled=n>=50;box.append(minus,num,plus);return box;
}
export function setupCheckout(db,language,products,refresh){
 const t=k=>copy[k][['es','en','fr','de'].indexOf(language())]||copy[k][0];
 const cache='np-cart-1';
 let data={items:[]},busy=false,contact='',receipt=null;
 try{data=JSON.parse(sessionStorage.getItem(cache))||data}catch{}
 const save=()=>{try{sessionStorage.setItem(cache,JSON.stringify(data))}catch{}};
 const dialog=el('dialog','','np-dialog'),bar=button('',open,'np-bar'),notice=el('p','','np-warn');
 bar.setAttribute('aria-live','polite');notice.setAttribute('role','alert');
 id('catalog').append(bar);document.body.append(dialog);
 dialog.oncancel=e=>{if(busy)e.preventDefault()};
 const total=()=>data.items.reduce((s,p)=>s+p.units*p.price,0);
 function update(){
   id('shopContact').textContent=t('ask');
   bar.hidden=!data.items.length&&!receipt;
   bar.textContent=receipt?'✓ '+t('ok'):'🛒 '+t('view')+' ('+data.items.reduce((s,p)=>s+p.units,0)+')  ·  '+rd(total());
   id('catalog').classList.toggle('with-cart',!bar.hidden);
   save();
 }
 function attach(container,p){
   const wrap=el('div','','np-actions');let units=1;
   function add(now){
     if(data.pending||busy)return open();
     const row=data.items.find(x=>x.id===p.id);
     if(!row&&data.items.length>=20)return alert(t('limit'));
     if((row?.units||0)+units>50)return alert(t('qty')+' ≤ 50');
     if(row)row.units+=units;
     else data.items.push({id:p.id,name:p.name,units,price:Number(p.price)});
     receipt=null;contact='';update();units=1;draw();
     if(now)open();
     else {bar.animate?.([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:220});}
   }
   function draw(){
    wrap.replaceChildren(stepper(units,n=>units=n,t('qty')+' '+p.name),
      button(t('add'),()=>add(false)),button(t('now'),()=>add(true),'secondary'));
   }
   draw();container.append(wrap);
 }
 function open(){
   if(!dialog.open)dialog.showModal();
   dialog.setAttribute('aria-label',t('title'));
   if(receipt)return success();
   notice.textContent='';render();dialog.scrollTop=0;
 }
 function success(){
   const link=el('a',t('reopen'),'buy');link.href=contact;link.target='_blank';link.rel='noopener noreferrer';
   dialog.replaceChildren(el('h2','✓ '+t('ok')),el('strong',receipt.code+' · '+rd(receipt.total)),el('p',t('sent')),link,
    button(t('done'),()=>{receipt=null;contact='';dialog.close();dialog.replaceChildren();update()},'secondary'));
   dialog.scrollTop=0;
 }
 function render(){
   const top=el('div','','np-row'),close=button('×',()=>dialog.close(),'secondary');
   close.setAttribute('aria-label',t('keep'));top.append(el('h2',t('title')),close);
   const form=el('form'),sum=el('strong','','np-sum'),fields=el('fieldset');
   const recalc=()=>{sum.textContent=t('total')+'   '+rd(total());update()};
   fields.disabled=!!data.pending;
   dialog.replaceChildren(top,form);form.append(fields);
   for(const p of data.items){
    const name=productName(p.name,language()),line=el('div','','np-line'),subtotal=el('strong',rd(p.units*p.price));
    const row=el('div','','np-row'),controls=el('div','','np-row');
    row.append(el('strong',name),subtotal);
    controls.append(stepper(p.units,n=>{p.units=n;subtotal.textContent=rd(n*p.price);recalc()},t('qty')+' '+name),
     el('span',rd(p.price)+' × 1','muted'),button(t('remove'),()=>{data.items=data.items.filter(x=>x!==p);notice.textContent='';update();render()},'np-remove'));
    line.append(row,controls);fields.append(line);
   }
   if(!data.items.length){fields.append(el('p',t('empty')),button(t('keep'),()=>dialog.close()));return}
   recalc();fields.append(sum,button(t('keep'),()=>dialog.close(),'secondary'));
   const input=el('input'),select=el('select');
   input.required=true;input.maxLength=80;input.minLength=2;input.autocomplete='name';
   select.required=true;select.add(new Option('—',''));
   rooms.forEach(r=>select.add(new Option(r===rooms.at(-1)?t('floor'):roomLabel(r),r)));
   for(const [field,key,word] of [[input,'guest','name'],[select,'room','room']]){
    const label=el('label',t(word));label.append(field);fields.append(label);
    field.value=data[key]||'';field.oninput=()=>{data[key]=field.value;if(field===input)field.setCustomValidity('')};
   }
   fields.append(el('h3',t('pay')));
   for(const [key,word] of Object.entries(payments)){
    const label=el('label','','np-choice'),radio=el('input');
    radio.type='radio';radio.name='payment';radio.value=key;radio.required=true;
    radio.checked=data.method===key;radio.onchange=()=>data.method=key;
    label.append(radio,el('span',t(word)));fields.append(label);
   }
   const submit=el('button',t('send'),'np-submit');submit.type='submit';
   submit.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" focusable="false" width="28" height="28" viewBox="0 0 32 32">
     <path fill="#25D366" stroke="white" stroke-width="1.5" d="M1.6 30.4 3.7 23A14 14 0 1 1 9 28.3Z"/>
     <path fill="white" d="M11.8 8.3c-.4-.9-.8-.9-1.3-.9h-.9c-.5 0-1 .2-1.4.7-1.1 1.2-1.7 2.5-1.5 4.1.3 3 4 7.9 8.1 10 3.9 2 6.2 2.3 8.1.9 1.1-.8 1.6-2.4 1.4-3.2-.1-.3-.5-.5-.9-.7l-3.3-1.6c-.5-.2-.8-.2-1.1.3l-1.5 1.8c-.3.3-.6.4-1 .2-2.6-1.1-4.2-2.6-5.5-4.8-.3-.4-.1-.7.2-1l1.1-1.3c.3-.4.4-.7.2-1.1z"/>
   </svg>`);
   form.append(el('p',t('note'),'muted'),notice,submit);
   if(data.pending)notice.textContent=t('retry');
   form.onsubmit=async e=>{
     e.preventDefault();if(busy)return;
     if(!data.pending){
       const name=input.value.trim();
       if(name.length<2||/[\x00-\x1f*_~`<>]/.test(name)){input.setCustomValidity(t('valid'));input.reportValidity();return}
       data.guest=name;data.room=select.value;data.method=form.elements.payment.value;
       data.pending=crypto.randomUUID();save();
     }
     busy=true;fields.disabled=close.disabled=submit.disabled=true;submit.textContent=t('busy');notice.textContent='';
     let popup=null;
     try{popup=window.open('about:blank','_blank');if(popup){popup.opener=null;popup.document.body.textContent=t('busy')}}catch{}
     let result;
     try{
       result=await db.rpc('np_checkout',{k:data.pending,guest_name:data.guest,bedroom:data.room,method:data.method,cart:data.items.map(({id,units,price})=>({id,units,price}))}).abortSignal(AbortSignal.timeout?.(20000)||new AbortController().signal);
     }catch{result={error:{}}}
     busy=false;
     if(result.error||!result.data){
       popup?.close();
       const msg=result.error?.message||'';
       if(result.error?.code&&!msg.includes('AbortError')){
         delete data.pending;
         const p=data.items.find(x=>msg.includes(x.id));
         if(msg.includes('NP_STOCK'))notice.textContent=(p?.name||'')+' · '+t('stock');
         else if(msg.includes('NP_PRICE')){
           await refresh();for(const row of data.items){const fresh=products().find(x=>x.id===row.id);if(fresh)row.price=Number(fresh.price)}
           notice.textContent=t('price');
         }else notice.textContent=t('err');
       }else notice.textContent=t('retry');
       update();render();notice.scrollIntoView({block:'center'});return;
     }
     receipt=result.data;
     const when=new Date(receipt.at).toLocaleString('es-DO',{timeZone:'America/Santo_Domingo'});
     contact=hostWhatsApp({language:language(),paragraphs:[
       '*Mini Market · '+receipt.code+'*\n'+when,
       'Soy '+data.guest+'. He realizado una compra en la tienda.',
       '*Dormitorio:* '+roomLabel(data.room),
       '*Detalle de la compra*\n'+receipt.lines.map(x=>'• '+x.units+' × '+x.name+' — '+rd(x.price*x.units)).join('\n'),
       '*Total:* '+rd(receipt.total),
       '*Pago:* '+({room:'Por favor, cárguenlo a mi dormitorio. Pagaré antes de mi salida.',transfer:'Deseo realizar una transferencia. ¿Me envían los datos, por favor?',cash:'Ya pagué en efectivo al personal.'})[data.method]
     ]});
     data={items:[]};update();success();refresh();
     if(popup&&!popup.closed)popup.location.replace(contact);
     else window.open(contact,'_blank','noopener,noreferrer');
   };
 }
 return {update,attach};
}
