import test from "node:test";
import assert from "node:assert/strict";
const origin="https://marcosgr33-sudo.github.io";
const token="a".repeat(64);
const uid="01234567-0123-0123-0123-012345678901";
const record={id:uid,valid_from:new Date(Date.now()-10000).toISOString(),expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,last_claim_at:null,revoked_at:null,max_uses:2,uses_count:0};
let handler,inserted;
globalThis.Deno={env:{get:k=>k==="SUPABASE_URL"?"https://test.invalid":k==="EWELINK_WEBHOOK_URL"?"https://us-apia.coolkit.cc/v2/smartscene2/webhooks/execute?id=mock-not-real":"mock-service"},serve:fn=>{handler=fn;}};
globalThis.fetch=async(url,options={})=>{
 const u=new URL(url);
 if(u.pathname==="/auth/v1/user")return options.headers.Authorization==="Bearer authorized"?Response.json({id:uid}):Response.json({}, {status:401});
 if(u.pathname==="/rest/v1/gate_admins")return Response.json([{user_id:uid}]);
 if(u.pathname==="/rest/v1/gate_access_pilot"){
  if(options.method==="POST"){inserted=JSON.parse(options.body);return Response.json([{id:uid}]);}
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
 throw Error("Unexpected mock call; physical actions must not exist");
};
await import("../supabase/functions/gate-checkin/index.ts");
const call=async(action,body={},auth,requestOrigin=origin)=>{
 const headers={origin:requestOrigin,"Content-Type":"application/json"};if(auth)headers.authorization="Bearer "+auth;
 return handler(new Request("https://test.invalid",{method:"POST",headers,body:JSON.stringify({action,...body})}));
};
const state=async(action,body={})=>await (await call(action,{token,...body})).json();
const reset=()=>Object.assign(record,{valid_from:new Date(Date.now()-120000).toISOString(),expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,last_claim_at:null,revoked_at:null,max_uses:2,uses_count:0});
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
