import test from "node:test";
import assert from "node:assert/strict";
const origin="https://marcosgr33-sudo.github.io";
const token="a".repeat(64);
const uid="01234567-0123-0123-0123-012345678901";
const record={id:uid,valid_from:new Date(Date.now()-10000).toISOString(),expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,last_claim_at:null,revoked_at:null,max_uses:2,uses_count:0};
let handler,inserted,providerCalls=0,providerError=false,deviceRow=null;
let audits=[],background=[],auditFailure=false,pairRecords=null;
globalThis.EdgeRuntime={waitUntil:p=>background.push(p)};
const sessionJwt="a."+Buffer.from(JSON.stringify({session_id:uid})).toString("base64url")+".b";
const hash=async value=>Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))).toString("hex");
let gate={enabled:false,blocked:false,pending_id:null,next_command_at:"-infinity",commissioned_at:null,cycle_seconds:null};
globalThis.Deno={env:{get:k=>k==="SUPABASE_URL"?"https://test.invalid":k==="EWELINK_WEBHOOK_URL"?"https://us-apia.coolkit.cc/v2/smartscene2/webhooks/execute?id=mock-not-real":"mock-service"},serve:fn=>{handler=fn;}};
globalThis.fetch=async(url,options={})=>{
 const u=new URL(url);
 if(u.pathname==="/rest/v1/gate_attempt_events"){
   if(options.method==="POST"){if(auditFailure)throw Error("simulated audit unavailable");audits.push(JSON.parse(options.body));return Response.json([audits.at(-1)]);}
   return Response.json(audits);
 }
 if(u.pathname==="/rest/v1/gate_push_subscriptions")return Response.json([]);
 if(u.pathname==="/rest/v1/gate_live_commands")return Response.json([]);

 if(u.pathname==="/auth/v1/user")return ["Bearer authorized","Bearer "+sessionJwt].includes(options.headers.Authorization)?Response.json({id:uid}):Response.json({}, {status:401});
 if(u.pathname==="/rest/v1/gate_device_sessions"){
   if(options.method==="POST"){deviceRow=JSON.parse(options.body);return Response.json([deviceRow]);}
   if(options.method==="PATCH"){if(deviceRow)Object.assign(deviceRow,JSON.parse(options.body));return Response.json(deviceRow?[deviceRow]:[]);}
   return Response.json(deviceRow&&u.searchParams.get("token_hash")==="eq."+deviceRow.token_hash&&!deviceRow.revoked_at&&Date.parse(deviceRow.expires_at)>Date.now()?[{user_id:uid}]:[]);
 }
 if(u.pathname==="/rest/v1/gate_admins")return Response.json([{user_id:uid}]);
 if(u.pathname==="/rest/v1/gate_live_settings")return Response.json([gate]);
 if(u.pathname==="/rest/v1/rpc/gate_reserve_live_command"){
   const b=JSON.parse(options.body);
   if(pairRecords){const a=pairRecords.find(x=>x.token_hash===b.p_hash);if(!a||a.revoked_at||Date.parse(a.expires_at)<=Date.now())return Response.json({state:"invalid"});if(!gate.enabled||gate.pending_id||gate.blocked)return Response.json({state:"paused"});if(Date.parse(a.valid_from)>Date.now())return Response.json({state:"early"});if(a.uses_count>=a.max_uses)return Response.json({state:"used"});if(b.p_expected!==a.uses_count)return Response.json({state:"stale"});a.uses_count++;gate.pending_id=uid;return Response.json({state:"reserved",command_id:uid,remaining:a.max_uses-a.uses_count,uses_count:a.uses_count,max_uses:a.max_uses});}
   if(!gate.enabled||gate.pending_id||gate.blocked)return Response.json({state:"paused"});
   if(b.p_expected!==record.uses_count)return Response.json({state:"stale"});
   gate.pending_id=uid;record.uses_count++;
   return Response.json({state:"reserved",command_id:uid,remaining:2-record.uses_count,uses_count:record.uses_count,max_uses:2});
 }
 if(u.pathname==="/rest/v1/rpc/gate_finish_live_command"){
   const b=JSON.parse(options.body);gate.pending_id=null;
   if(b.p_result==="unknown"){gate.blocked=true;gate.enabled=false;}
   return Response.json({result:b.p_result,retry_after_seconds:120});
 }
 if(u.hostname==="us-apia.coolkit.cc"){
   assert.equal(options.method,"GET");assert.equal(options.redirect,"error");providerCalls++;
   return Response.json({error:providerError?1:0});
 }
 if(u.pathname==="/rest/v1/gate_access_pilot"){
  if(u.searchParams.get("live")==="eq.false"&&record.live)return Response.json([]);
  if(options.method==="DELETE")return Response.json([{id:uid}]);
  if(options.method==="POST"){inserted=JSON.parse(options.body);if(Array.isArray(inserted))pairRecords=inserted.map(x=>({...x,uses_count:0,revoked_at:null}));return Response.json([{id:uid}]);}
  if(pairRecords){if(options.method==="PATCH"&&u.searchParams.get("or")){const parent=u.searchParams.get("or").match(/id.eq.([^,]+)/)[1];const found=pairRecords.filter(a=>(a.id===parent||a.parent_id===parent)&&(!(u.searchParams.get("revoked_at")==="is.null")||!a.revoked_at)&&(!(u.searchParams.get("revoked_at")==="not.is.null")||a.revoked_at)&&(!(u.searchParams.get("archived_at")==="is.null")||!a.archived_at));found.forEach(a=>Object.assign(a,JSON.parse(options.body)));return Response.json(found);}if(u.searchParams.get("archived_at")==="is.null")return Response.json(pairRecords.filter(x=>!x.archived_at));const target=pairRecords.find(x=>u.searchParams.get("token_hash")==="eq."+x.token_hash||u.searchParams.get("id")==="eq."+x.id);return Response.json(target?[target]:[]);}
  if(options.method==="PATCH"&&u.searchParams.get("or")){Object.assign(record,JSON.parse(options.body));return Response.json([record]);}
  if(options.method==="PATCH"){
   const patch=JSON.parse(options.body), expected=Number(u.searchParams.get("uses_count")?.slice(3));
   if(record.uses_count!==expected||record.revoked_at)return Response.json([]);
   if(patch.revoked_at){record.revoked_at=patch.revoked_at;return Response.json([{id:uid}]);}
   const now=Date.parse(patch.last_claim_at), max=Number(u.searchParams.get("max_uses")?.slice(3));
   if(record.max_uses!==max||Date.parse(record.valid_from)>now||Date.parse(record.expires_at)<=now||record.uses_count>=record.max_uses)return Response.json([]);
   if(expected>0&&Date.parse(record.last_claim_at)>Date.parse(u.searchParams.get("last_claim_at")?.slice(4)))return Response.json([]);
   Object.assign(record,patch);return Response.json([{id:record.id}]);
  }
  return Response.json([{...record}]);
 }
 throw Error("Unexpected mock call");
};
await import("../supabase/functions/gate-checkin/index.ts");
const call=async(action,body={},auth,requestOrigin=origin,deviceToken)=>{
 const headers={origin:requestOrigin,"Content-Type":"application/json"};if(auth)headers.authorization="Bearer "+auth;if(deviceToken)headers["x-gate-device"]=deviceToken;
 return handler(new Request("https://test.invalid",{method:"POST",headers,body:JSON.stringify({action,...body})}));
};
const state=async(action,body={})=>await (await call(action,{token,...body})).json();
const reset=()=>Object.assign(record,{valid_from:new Date(Date.now()-120000).toISOString(),expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,last_claim_at:null,revoked_at:null,max_uses:2,uses_count:0,live:false});
test("rejects unauthorized admin, invalid tokens and origins",async()=>{
 assert.equal((await call("list")).status,403);
 assert.equal((await (await call("claim",{token:"weak"})).json()).state,"invalid");
 assert.equal((await call("status",{token},undefined,"https://unknown.invalid")).status,403);
});
test("admin can view webhook readiness without exposing the credential",async()=>{const r=await call("list",{},"authorized");assert.equal(r.status,200);const body=await r.json();assert.equal(body.webhook_configured,true);assert.equal(JSON.stringify(body).includes("mock-not-real"),false);});
test("exactly two distinct attempts; concurrent and stale duplicates cannot consume the second",async()=>{
 reset();
 assert.equal((await state("status")).remaining,2);
 const first=await Promise.all([state("claim",{expected_uses:0}),state("claim",{expected_uses:0})]);
 assert.equal(first.filter(r=>r.state==="recorded").length,1);
 assert.equal(record.uses_count,1);assert.equal((await state("status")).state,"cooldown");
 // Move the clock-relative record past the pilot wait; don't delay test execution.
 record.claimed_at=record.last_claim_at=new Date(Date.now()-31000).toISOString();
 assert.equal((await state("claim",{expected_uses:0})).state,"stale");
 assert.equal(record.uses_count,1);
 const next=await Promise.all([state("claim",{expected_uses:1}),state("claim",{expected_uses:1})]);
 assert.equal(next.filter(r=>r.state==="recorded").length,1);
 assert.equal(record.uses_count,2);assert.equal((await state("status")).state,"used");assert.equal((await state("claim",{expected_uses:2})).state,"used");
});
test("rejects expired, early and revoked claims, preserves legacy limit",async()=>{
 reset();record.expires_at=new Date(Date.now()-1000).toISOString();assert.equal((await state("claim",{expected_uses:0})).state,"invalid");
 reset();record.valid_from=new Date(Date.now()+10000).toISOString();assert.equal((await state("claim",{expected_uses:0})).state,"early");
 reset();record.revoked_at=new Date().toISOString();assert.equal((await state("claim",{expected_uses:0})).state,"invalid");
 reset();record.max_uses=1;assert.equal((await state("claim",{expected_uses:0})).remaining,0);assert.equal((await state("status")).state,"used");
});
test("arrival date enforces 13:00 to following midnight Dominican time and validates dates",async()=>{
 const day=new Date(Date.now()+86400000).toISOString().slice(0,10);
 const r=await call("create",{reservation:"TEST",room:"Prueba",arrival_date:day},"authorized");assert.equal(r.status,201);
 assert.equal(inserted.valid_from,new Date(day+"T13:00:00-04:00").toISOString());
 assert.equal(Date.parse(inserted.expires_at)-Date.parse(inserted.valid_from),11*3600000);
 assert.equal(inserted.max_uses,2);
 assert.equal((await call("create",{reservation:"TEST",room:"Prueba",arrival_date:"2026-02-30"},"authorized")).status,400);
 assert.equal((await call("create",{reservation:"TEST",room:"Prueba",arrival_date:"2020-01-01"},"authorized")).status,400);
});
test("admin may revoke the remaining second use",async()=>{
 reset();record.uses_count=1;record.claimed_at=record.last_claim_at=new Date(Date.now()-31000).toISOString();
 assert.equal((await (await call("revoke",{id:uid},"authorized")).json()).revoked,true);
 assert.equal((await state("claim",{expected_uses:1})).state,"invalid");
});

test("same-day creation is permitted after check-in until midnight",async()=>{
 const original=Date.now;
 try {
  Date.now=()=>Date.parse("2026-12-25T23:00:00Z");
  assert.equal((await call("create",{reservation:"TEST",room:"Prueba",arrival_date:"2026-12-25"},"authorized")).status,201);
  Date.now=()=>Date.parse("2026-12-26T04:00:00Z");
  assert.equal((await call("create",{reservation:"TEST",room:"Prueba",arrival_date:"2026-12-25"},"authorized")).status,400);
 } finally {Date.now=original;}
});

test("pilot links never dispatch even when live is enabled; live links require compatible client and operational settings",async()=>{
 reset();gate={enabled:true,blocked:false,pending_id:null,next_command_at:"-infinity",commissioned_at:new Date().toISOString(),cycle_seconds:120};
 let r=await state("claim",{expected_uses:0,live_ui:1});assert.equal(r.state,"recorded");assert.equal(providerCalls,0);
 reset();record.live=true;gate.enabled=false;
 assert.equal((await state("claim",{expected_uses:0,live_ui:1})).state,"paused");gate.enabled=true;
 assert.equal((await state("claim",{expected_uses:0})).state,"paused");assert.equal(providerCalls,0);
 r=await state("claim",{expected_uses:0,live_ui:1});assert.equal(r.state,"sent");assert.equal(r.pilot,false);assert.equal(providerCalls,1);
 assert.equal((await state("claim",{expected_uses:0,live_ui:1})).state,"stale");assert.equal(providerCalls,1);
 providerError=true;
 r=await state("claim",{expected_uses:1,live_ui:1});assert.equal(r.state,"uncertain");assert.equal(providerCalls,2);assert.equal(gate.blocked,true);
 assert.equal((await state("claim",{expected_uses:1,live_ui:1})).state,"used");assert.equal(providerCalls,2);
});

test("special arrival accepts custom dates/times across midnight, enforces 36 hours and future expiry",async()=>{
 const day=new Date(Date.now()+86400000).toISOString().slice(0,10);
 const next=new Date(Date.parse(day+"T00:00:00Z")+86400000).toISOString().slice(0,10);
 const later=new Date(Date.parse(day+"T00:00:00Z")+3*86400000).toISOString().slice(0,10);
 const spec={reservation:"TEST",room:"Prueba",arrival_date:day,arrival_time:"10:00",special:true,expiration_date:next,expiration_time:"02:00"};
 const r=await call("create",spec,"authorized");
 assert.equal(r.status,201);assert.equal(inserted.valid_from,new Date(day+"T10:00:00-04:00").toISOString());assert.equal(inserted.expires_at,new Date(next+"T02:00:00-04:00").toISOString());assert.equal(inserted.max_uses,2);
 for(const patch of [{expiration_time:"24:00"},{expiration_date:"2026-02-30"},{expiration_date:day,expiration_time:"09:00"},{expiration_date:later}]){
   assert.equal((await call("create",{...spec,...patch},"authorized")).status,400);
 }
});
test("remember device session is scoped, hashed, expiring and revocable; it cannot mint another session",async()=>{
 const r=await call("remember_device",{},sessionJwt);
 assert.equal(r.status,201);
 const data=await r.json(),device=data.device_token;
 assert.match(device,/^npj_device_[a-f0-9]{64}$/);assert.equal(deviceRow.token_hash,await hash(device));assert.equal(deviceRow.auth_session_id,uid);
 assert.equal((await call("list",{},undefined,origin,device)).status,200);
 assert.equal((await call("remember_device",{},undefined,origin,device)).status,403);
 assert.equal((await call("list",{},undefined,origin,"npj_device_"+"f".repeat(64))).status,403);
 assert.equal((await call("forget_device",{},undefined,origin,device)).status,200);
 assert.equal((await call("list",{},undefined,origin,device)).status,403);
});
test("deletion only allows inactive pilot links; real links retain history",async()=>{
 reset();assert.equal((await (await call("delete_test",{id:uid},"authorized")).json()).deleted,false);
 record.revoked_at=new Date().toISOString();record.live=true;assert.equal((await (await call("delete_test",{id:uid},"authorized")).json()).deleted,false);
 record.live=false;assert.equal((await (await call("delete_test",{id:uid},"authorized")).json()).deleted,true);
});


test("audit and history are isolated from gate dispatch; admin only",async()=>{
 await Promise.all(background.splice(0));audits=[];reset();record.live=true;record.reservation="Mock guest";record.room="Sunset";gate={enabled:true,blocked:false,pending_id:null,next_command_at:"-infinity",commissioned_at:new Date().toISOString(),cycle_seconds:60};providerError=false;
 const before=providerCalls;
 assert.equal((await state("status",{live_ui:1})).state,"valid");
 assert.equal((await state("claim",{expected_uses:0,live_ui:1})).state,"sent");
 await Promise.all(background.splice(0));
 assert.equal(audits.length,1);assert.equal(audits[0].reservation,"Mock guest");assert.equal(audits[0].room,"Sunset");assert.equal(audits[0].result,"sent");assert.equal(audits[0].attempt,1);assert.equal(providerCalls,before+1);
 assert.equal((await state("claim",{expected_uses:0,live_ui:1})).state,"stale");
 await Promise.all(background.splice(0));assert.equal(audits.at(-1).result,"stale");assert.equal(providerCalls,before+1);
 assert.equal((await call("history")).status,403);
 assert.equal((await call("push_config",{},"authorized")).status,403);
 assert.equal((await call("push_subscribe",{})).status,403);
 const history=await (await call("history",{},"authorized")).json();assert.equal(history.history.length,2);
 auditFailure=true;
 assert.equal((await state("claim",{expected_uses:1,live_ui:1})).state,"sent");await Promise.all(background.splice(0));assert.equal(providerCalls,before+2);auditFailure=false;
});


test("paired stay has independent two-entry and one-exit permissions, distinct dates and notifications",async()=>{
 await Promise.all(background.splice(0));audits=[];reset();gate={enabled:true,blocked:false,pending_id:null,next_command_at:"-infinity",commissioned_at:new Date().toISOString(),cycle_seconds:60};providerError=false;
 const original=Date.now;
 try{
  Date.now=()=>Date.parse("2026-12-26T18:00:00Z");
  const created=await call("create",{reservation:"Mock",room:"Sunset",arrival_date:"2026-12-26",departure_date:"2026-12-29",departure_cutoff:"12:00",live:true,live_ui:1},"authorized");
  assert.equal(created.status,201);const body=await created.json();assert.equal(pairRecords.length,2);assert.equal(pairRecords[1].token_hash,await hash("checkout:"+body.token));assert.equal(pairRecords[1].parent_id,pairRecords[0].id);assert.equal(pairRecords[1].max_uses,1);assert.equal(pairRecords[1].expires_at,"2026-12-29T16:00:00.000Z");
  const ask=async(action,phase,expected_uses=0)=>(await (await call(action,{token:body.token,phase,expected_uses,live_ui:1})).json());
  // Date.now and new Date() use different clocks under this mock, so set windows relative to real clock for dispatch simulation.
  const now=original();pairRecords[0].valid_from=new Date(now-1000).toISOString();pairRecords[0].expires_at=new Date(now+100000).toISOString();pairRecords[1].valid_from=new Date(now+200000).toISOString();pairRecords[1].expires_at=new Date(now+300000).toISOString();Date.now=original;
  const before=providerCalls;assert.equal((await ask("status","checkout")).state,"early");assert.equal((await ask("claim","checkout")).state,"early");assert.equal(providerCalls,before);
  assert.equal((await ask("claim","checkin")).state,"sent");assert.equal((await ask("claim","checkin",1)).state,"sent");assert.equal(pairRecords[0].uses_count,2);assert.equal(pairRecords[1].uses_count,0);
  pairRecords[1].valid_from=new Date(now-1000).toISOString();pairRecords[0].expires_at=new Date(now-1).toISOString();
  const exit=await ask("status","checkout");assert.equal(exit.state,"valid");assert.equal(exit.checkout,true);
  assert.equal((await ask("claim","checkout")).state,"sent");assert.equal((await ask("claim","checkout")).state,"used");assert.equal(providerCalls,before+3);assert.equal(pairRecords[1].uses_count,1);
  await Promise.all(background.splice(0));assert.ok(audits.some(a=>a.phase==="checkout"&&a.result==="sent"));
  assert.equal((await call("revoke_stay",{id:pairRecords[0].id},"authorized")).status,200);assert.ok(pairRecords.every(x=>x.revoked_at));
 }finally{Date.now=original;pairRecords=null;}
});


test("archive is admin-only, revokes and removes both permissions from listing, preserves audit",async()=>{
 await Promise.all(background.splice(0));audits=[];reset();gate={enabled:true,blocked:false,pending_id:null,next_command_at:"-infinity",commissioned_at:new Date().toISOString(),cycle_seconds:60};providerError=false;
 const day=new Date(Date.now()+86400000).toISOString().slice(0,10),dep=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
 const created=await call("create",{reservation:"Archive Test",room:"Sunset",arrival_date:day,departure_date:dep,live:true,live_ui:1},"authorized");assert.equal(created.status,201);const data=await created.json();
 try{
  const before=providerCalls,entry=pairRecords[0],exit=pairRecords[1],prior=new Date(Date.now()-60000).toISOString();
  entry.revoked_at=prior;audits=[{id:uid,reservation:"Archive Test",phase:"checkin",result:"sent"}];
  assert.equal((await call("archive_stay",{id:entry.id})).status,403);
  assert.equal((await (await call("list",{},"authorized")).json()).rows.length,2);
  const archived=await (await call("archive_stay",{id:exit.id},"authorized")).json();assert.equal(archived.archived,true);
  assert.ok(pairRecords.every(x=>x.archived_at&&x.revoked_at));assert.equal(entry.revoked_at,prior);
  assert.equal((await (await call("list",{},"authorized")).json()).rows.length,0);
  assert.equal((await (await call("status",{token:data.token,phase:"checkout",live_ui:1})).json()).state,"invalid");
  assert.equal(providerCalls,before);assert.equal((await (await call("history",{},"authorized")).json()).history[0].reservation,"Archive Test");
 }finally{pairRecords=null;}
});
