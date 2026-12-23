const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
const btn=(text,fn)=>{const b=node('button',text,'secondary');b.type='button';b.onclick=fn;return b};
export function ordersPanel(db,refresh){
 const panel=document.createElement('details');panel.className='panel np-orders';
 const summary=node('summary','Compras de huéspedes'),filters=node('div','','np-row'),filter=node('select'),list=node('div'),status=node('p');
 status.setAttribute('role','status');filter.setAttribute('aria-label','Filtrar compras');
 const states={pending:'Pendiente',verify:'Por verificar',paid:'Pagado',void:'Anulado'};
 const payment={room:'Cargar al dormitorio',transfer:'Solicita transferencia',cash:'Declara pago en efectivo al personal'};
 for(const [k,v] of Object.entries({all:'Todas las compras',open:'Por cobrar o verificar',...states}))filter.add(new Option(v,k));
 let page=0,version=0;
 const reload=btn('Actualizar',()=>load());
 filters.append(filter,reload);panel.append(summary,filters,status,list);
 document.getElementById('managePanel').prepend(panel);
 panel.ontoggle=()=>{if(panel.open)load()};
 filter.onchange=()=>{page=0;load()};
 function clear(){version++;list.replaceChildren();panel.open=false;status.textContent='';page=0;filter.value='all'}
 async function change(r,action,card){
   let note=null;
   if(action==='paid'&&!confirm('¿Confirmas que recibiste RD$'+r.total+' de '+r.guest+' · '+r.room+'?'))return;
   if(action==='void'){
     note=prompt('Anular '+r.code+' y devolver las unidades al inventario. Solo si los artículos están en la tienda. Esta acción no devuelve dinero. Escribe el motivo.');
     if(note===null)return;
     if(note.trim().length<3||note.length>200)return alert('Escribe un motivo de 3 a 200 caracteres.');
   }
   card.querySelectorAll('button').forEach(b=>b.disabled=true);
   const {error}=await db.rpc('np_manage_orders',{action,receipt:r.code,note});
   if(error)alert(error.message?.includes('NP_REMOVED')?'Un producto fue eliminado. Revisa el inventario.':'No se pudo confirmar el cambio. Revisa el estado de la compra.');
   if(!error&&action==='void')await refresh();
   await load();
 }
 async function load(){
   const run=++version;status.textContent='Cargando compras…';list.replaceChildren();
   const {data,error}=await db.rpc('np_manage_orders',{action:'list',filter_state:filter.value,page_start:page*30});
   if(run!==version)return;
   if(error){status.textContent='No se pudieron cargar las compras.';return}
   if(!data.length&&page){page--;return load()}
   status.textContent=data.length?'Página '+(page+1)+' · '+data.length+' compras · RD$'+data.reduce((a,x)=>a+(x.state==='void'?0:Number(x.total)),0).toFixed(2)+' sin anuladas en esta página':'Sin compras para este filtro.';
   for(const r of data){
     const card=node('article','','np-order'),top=node('div','','np-row');
     const date=new Date(r.created_at).toLocaleString('es-DO',{timeZone:'America/Santo_Domingo'});
     top.append(node('strong',r.room+' · '+r.guest),node('strong',states[r.state],'np-'+r.state));
     card.append(top,node('p',date+' · '+r.code,'muted'),node('p',payment[r.payment]));
     const ul=node('ul');
     for(const x of r.lines)ul.append(node('li',x.units+' × '+x.name+' · RD$'+(x.units*x.price).toFixed(2)));
     card.append(ul,node('strong','Total RD$'+r.total));
     const actions=node('div','','np-row');
     if(['pending','verify'].includes(r.state))actions.append(btn('Confirmar cobro',()=>change(r,'paid',card)));
     if(r.state!=='void')actions.append(btn('Anular compra',()=>change(r,'void',card)));
     else card.append(node('p','Motivo · '+r.reason));
     card.append(actions);list.append(card);
   }
   if(page)list.append(btn('Anterior',()=>{page--;load()}));
   if(data.length===30)list.append(btn('Siguiente',()=>{page++;load()}));
 }
 return {clear};
}
