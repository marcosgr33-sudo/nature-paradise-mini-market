// Live dispatch is opt-in per link and globally locked until commissioning. Never exposes provider credentials.
const ROOT=Deno.env.get("SUPABASE_URL")!;
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGIN="https://marcosgr33-sudo.github.io";
const COOLDOWN_MS=30_000; // Pilot only: prevents a quick duplicate tap from consuming both uses.
const tokenPattern=/^[a-f0-9]{64}$/;
const hex=(buf:ArrayBuffer|Uint8Array)=>Array.from(buf instanceof Uint8Array?buf:new Uint8Array(buf),x=>x.toString(16).padStart(2,"0")).join("");
const sha=async(s:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const common={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"content-type, authorization, apikey","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
const json=(body:Record<string,unknown>,status=200)=>Response.json({pilot:true,...body},{status,headers:common});
function webhookURL(){
  try{
    const u=new URL(Deno.env.get("EWELINK_WEBHOOK_URL")||"");
    return u.protocol==="https:" && /^([a-z]{2})-apia\.coolkit\.cc$/.test(u.hostname) && !u.username && !u.password && !u.port && !u.hash && u.pathname==="/v2/smartscene2/webhooks/execute" && Boolean(u.searchParams.get("id")) ? u : null;
  }catch{return null;}
}
class DatabaseError extends Error {status:number; constructor(status:number){super("database");this.status=status;}}
async function rest(path:string,method="GET",body?:unknown){
  const res=await fetch(ROOT+"/rest/v1/"+path,{method,headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});
  if(!res.ok)throw new DatabaseError(res.status);
  return await res.json();
}
const webhookConfigured=()=>Boolean(webhookURL());
async function settings(){return (await rest("gate_live_settings?id=eq.1&select=enabled,blocked,pending_id,next_command_at,commissioned_at,cycle_seconds,last_result,test_permitted_until"))[0];}
function operational(s:any){return Boolean(s?.enabled&&s?.commissioned_at&&s?.cycle_seconds&&!s.blocked&&!s.pending_id&&webhookConfigured());}
async function dispatch(reservation:any,url:URL){
  let result="unknown";
  try{
    const r=await fetch(url,{method:"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000),headers:{Accept:"application/json"}});
    if(r.ok){const response=await r.json();if(response?.error===0)result="accepted";}
  }catch{/* no automatic retry: the physical command may already have been sent */}
  try{
    const finish=await rest("rpc/gate_finish_live_command","POST",{p_command:reservation.command_id,p_result:result});
    return {pilot:false,state:result==="accepted"?"sent":"uncertain",remaining:reservation.remaining,uses_count:reservation.uses_count,max_uses:reservation.max_uses,retry_after_seconds:finish.retry_after_seconds};
  }catch{return {pilot:false,state:"uncertain",remaining:reservation.remaining,uses_count:reservation.uses_count,max_uses:reservation.max_uses};}
}
async function admin(req:Request){
  const header=req.headers.get("authorization");
  if(!header?.startsWith("Bearer "))return null;
  const auth=await fetch(ROOT+"/auth/v1/user",{headers:{apikey:SERVICE,Authorization:header}});
  if(!auth.ok)return null;
  const {id}=await auth.json();
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/.test(id))return null;
  const rows=await rest("gate_admins?select=user_id&user_id=eq."+encodeURIComponent(id));
  return rows.length===1?id:null;
}
function arrivalWindow(date:unknown){
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const start=Date.parse(date+"T13:00:00-04:00");
  if(!Number.isFinite(start)||new Date(start).toISOString().slice(0,10)!==date)return null;
  return {start,end:start+11*3600000};
}
function getState(row:any,now:number,cooldown=COOLDOWN_MS){
  if(!row||row.revoked_at||Date.parse(row.expires_at)<=now)return {state:"invalid",remaining:0};
  const used=row.uses_count, max=row.max_uses;
  if(!Number.isInteger(used)||!Number.isInteger(max)||max<1||max>2||used<0||used>max)return {state:"invalid",remaining:0};
  const remaining=max-used;
  const base={remaining,uses_count:used,max_uses:max};
  if(remaining===0)return {state:"used",...base};
  if(Date.parse(row.valid_from)>now)return {state:"early",...base};
  const wait=used>0?Math.max(0,Math.ceil((Date.parse(row.last_claim_at)+cooldown-now)/1000)):0;
  if(wait>0)return {state:"cooldown",...base,retry_after_seconds:wait};
  return {state:"valid",...base};
}
Deno.serve(async(req:Request)=>{
  if(req.headers.get("origin")!==ORIGIN)return json({error:"origin"},403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:common});
  if(req.method!=="POST")return json({error:"method"},405);
  if(!ROOT||!SERVICE)return json({error:"configuration"},503);
  try{
    if(Number(req.headers.get("content-length")||0)>4096)return json({error:"request"},413);
    const raw=await req.text();if(raw.length>4096)return json({error:"request"},413);
    const body=JSON.parse(raw);if(!body||typeof body!=="object")return json({error:"request"},400);
    if(body.action==="status"||body.action==="claim"){
      if(typeof body.token!=="string"||!tokenPattern.test(body.token))return json({state:"invalid",remaining:0});
      const hash=await sha(body.token), field="gate_access_pilot?token_hash=eq."+hash;
      const read=async()=>{const rows=await rest(field+"&select=valid_from,expires_at,claimed_at,revoked_at,last_claim_at,max_uses,uses_count,live");return rows[0];};
      const row=await read(), now=new Date(), current=getState(row,now.getTime(),row?.live?0:COOLDOWN_MS);
      if(row?.live){
        if(body.live_ui!==1)return json({state:"paused",pilot:false});
        if(current.state!=="valid")return json({...current,pilot:false});
        const s=await settings(),url=webhookURL();
        if(!operational(s)||!url)return json({...current,state:"paused",pilot:false});
        const wait=Math.max(0,Math.ceil((Date.parse(s.next_command_at)-Date.now())/1000));
        if(wait>0)return json({...current,state:"cooldown",retry_after_seconds:wait,pilot:false});
        if(body.action==="status")return json({...current,pilot:false});
        if(!Number.isInteger(body.expected_uses)||body.expected_uses!==row.uses_count)return json({...current,state:"stale",pilot:false});
        const reserved=await rest("rpc/gate_reserve_live_command","POST",{p_kind:"guest",p_hash:hash,p_expected:body.expected_uses,p_actor:null});
        if(reserved.state!=="reserved")return json({...current,...reserved,pilot:false});
        return json(await dispatch(reserved,url));
      }
      if(body.action==="status"||current.state!=="valid")return json(current);
      // Compare-and-swap AND expected count: a stale retry can never consume the next use.
      // Older pilot links had 1 use. Their old client may omit expected_uses, but not 2-use links.
      const expected=body.expected_uses===undefined&&row.max_uses===1?0:body.expected_uses;
      if(!Number.isInteger(expected)||expected!==row.uses_count)return json({...current,state:"stale"});
      const iso=encodeURIComponent(now.toISOString());
      let guard=field+"&uses_count=eq."+expected+"&max_uses=eq."+row.max_uses+"&revoked_at=is.null&valid_from=lte."+iso+"&expires_at=gt."+iso;
      if(expected>0)guard+="&last_claim_at=lte."+encodeURIComponent(new Date(now.getTime()-COOLDOWN_MS).toISOString());
      const patch:Record<string,unknown>={uses_count:expected+1,last_claim_at:now.toISOString()};
      if(expected===0)patch.claimed_at=now.toISOString();
      const rows=await rest(guard+"&select=id","PATCH",patch);
      if(rows.length!==1)return json(getState(await read(),Date.now()));
      const remaining=row.max_uses-expected-1;
      return json({state:"recorded",remaining,uses_count:expected+1,max_uses:row.max_uses,retry_after_seconds:remaining>0?COOLDOWN_MS/1000:0});
    }
    const actor=await admin(req);if(!actor)return json({error:"forbidden"},403);
    if(body.action==="list"){
      const s=await settings();
      return json({webhook_configured:webhookConfigured(),live_enabled:operational(s),test_armed:Boolean(s?.test_permitted_until&&Date.parse(s.test_permitted_until)>Date.now()&&!s.enabled&&!s.blocked&&!s.pending_id&&webhookConfigured()),live_paused:Boolean(s?.blocked||s?.pending_id),last_result:s?.last_result,rows:await rest("gate_access_pilot?select=id,reservation,room,valid_from,expires_at,claimed_at,revoked_at,max_uses,uses_count,last_claim_at,live&order=created_at.desc&limit=100")});
    }
    if(body.action==="pause_live"){
      await rest("gate_live_settings?id=eq.1","PATCH",{enabled:false,test_permitted_until:null});
      return json({paused:true});
    }
    if(body.action==="test_gate"&&body.supervised===true){
      const url=webhookURL();if(!url)return json({error:"configuration"},503);
      const reserved=await rest("rpc/gate_reserve_live_command","POST",{p_kind:"test",p_hash:null,p_expected:null,p_actor:actor});
      if(reserved.state!=="reserved")return json({...reserved,pilot:false});
      return json(await dispatch(reserved,url));
    }
    if(body.action==="create"){
      const reservation=typeof body.reservation==="string"?body.reservation.trim():"",room=typeof body.room==="string"?body.room.trim():"";
      const window=arrivalWindow(body.arrival_date);
      if(!window)return json({error:"arrival_date"},400);
      if(window.end<=Date.now())return json({error:"expired_date"},400);
      if(!reservation||reservation.length>80||!room||room.length>40)return json({error:"validation"},400);
      const live=body.live_ui===1&&body.live===true;
      if(live&&!operational(await settings()))return json({error:"live_paused"},409);
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));const token_hash=await sha(token);
      try{
        await rest("gate_access_pilot","POST",{reservation,room,token_hash,valid_from:new Date(window.start).toISOString(),expires_at:new Date(window.end).toISOString(),max_uses:2,created_by:actor,live});
      }catch(e){if(e instanceof DatabaseError&&e.status===409)return json({error:"duplicate"},409);throw e;}
      return json({pilot:!live,token,max_uses:2,valid_from:new Date(window.start).toISOString(),expires_at:new Date(window.end).toISOString()},201);
    }
    if(body.action==="revoke"){
      if(typeof body.id!=="string"||!/^[a-f0-9-]{36}$/.test(body.id))return json({error:"validation"},400);
      // Revocation remains possible after the first use.
      const list=await rest("gate_access_pilot?select=uses_count,max_uses,revoked_at&id=eq."+encodeURIComponent(body.id));
      const row=list[0];if(!row||row.revoked_at||row.uses_count>=row.max_uses)return json({revoked:false});
      const rows=await rest("gate_access_pilot?id=eq."+encodeURIComponent(body.id)+"&revoked_at=is.null&uses_count=eq."+row.uses_count+"&select=id","PATCH",{revoked_at:new Date().toISOString()});
      return json({revoked:rows.length===1});
    }
    return json({error:"action"},400);
  }catch{return json({error:"request failed"},500);}
});
