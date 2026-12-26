// Pilot only: NO physical action or webhook dispatch exists in this build.
// Public requests authenticate by a 256-bit bearer token, checked by hash.
// Admin actions require a valid Supabase access token AND explicit gate_admins membership.
// Safe dry run only; verify_jwt=false because each action authenticates itself.
// The private provider URL may be checked for format, but is never called or returned.
const ROOT=Deno.env.get("SUPABASE_URL")!;
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
function webhookConfigured(){
  try{
    const u=new URL(Deno.env.get("EWELINK_WEBHOOK_URL")||"");
    return u.protocol==="https:" && /^([a-z]{2})-apia\.coolkit\.cc$/.test(u.hostname) && !u.username && !u.password && !u.port && !u.hash && u.pathname==="/v2/smartscene2/webhooks/execute" && Boolean(u.searchParams.get("id"));
  }catch{return false;}
}
const ORIGIN="https://marcosgr33-sudo.github.io";
const tokenPattern=/^[a-f0-9]{64}$/;
const hex=(buf:ArrayBuffer|Uint8Array)=>Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf),x=>x.toString(16).padStart(2,"0")).join("");
const sha=async(s:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const common={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"content-type, authorization, apikey","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
const json=(body:Record<string,unknown>,status=200)=>Response.json({pilot:true,...body},{status,headers:common});
async function rest(path:string,method="GET",body?:unknown){
  const res=await fetch(ROOT+"/rest/v1/"+path,{method,headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});
  if(!res.ok)throw Error("database");
  return await res.json();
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
function getState(row:any,now:number){if(!row||row.revoked_at||Date.parse(row.expires_at)<=now)return "invalid";if(row.claimed_at)return "used";if(Date.parse(row.valid_from)>now)return "early";return "valid";}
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
      if(typeof body.token!=="string"||!tokenPattern.test(body.token))return json({state:"invalid"});
      const hash=await sha(body.token), now=new Date(), iso=encodeURIComponent(now.toISOString());
      const field="gate_access_pilot?token_hash=eq."+hash;
      const read=async()=>{const rows=await rest(field+"&select=valid_from,expires_at,claimed_at,revoked_at");return getState(rows[0],Date.now());};
      if(body.action==="status")return json({state:await read()});
      // One atomic guarded update; exactly one caller can claim the token.
      const rows=await rest(field+"&claimed_at=is.null&revoked_at=is.null&valid_from=lte."+iso+"&expires_at=gt."+iso+"&select=id","PATCH",{claimed_at:now.toISOString()});
      return json({state:rows.length===1?"recorded":await read()});
    }
    const actor=await admin(req);if(!actor)return json({error:"forbidden"},403);
    if(body.action==="list")return json({webhook_configured:webhookConfigured(),rows:await rest("gate_access_pilot?select=id,reservation,room,valid_from,expires_at,claimed_at,revoked_at&order=created_at.desc&limit=100")});
    if(body.action==="create"){
      const reservation=typeof body.reservation==="string"?body.reservation.trim():"",room=typeof body.room==="string"?body.room.trim():"";
      const start=Date.parse(body.valid_from),end=Date.parse(body.expires_at);
      if(!reservation||reservation.length>80||!room||room.length>40||!Number.isFinite(start)||!Number.isFinite(end)||end<=Date.now()||end<=start||end-start>36*3600000||start<Date.now()-3600000||start>Date.now()+7*86400000)return json({error:"validation"},400);
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));const token_hash=await sha(token);
      await rest("gate_access_pilot","POST",{reservation,room,token_hash,valid_from:new Date(start).toISOString(),expires_at:new Date(end).toISOString(),created_by:actor});
      return json({token},201);
    }
    if(body.action==="revoke"){
      if(typeof body.id!=="string"||!/^[a-f0-9-]{36}$/.test(body.id))return json({error:"validation"},400);
      const rows=await rest("gate_access_pilot?id=eq."+encodeURIComponent(body.id)+"&revoked_at=is.null&claimed_at=is.null&select=id","PATCH",{revoked_at:new Date().toISOString()});
      return json({revoked:rows.length===1});
    }
    return json({error:"action"},400);
  }catch{return json({error:"request failed"},500);}
});
