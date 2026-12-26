import test from "node:test";
import assert from "node:assert/strict";
const origin="https://marcosgr33-sudo.github.io";
const token="a".repeat(64);
const uid="01234567-0123-0123-0123-012345678901";
const record={id:uid,valid_from:new Date(Date.now()-10000).toISOString(),expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,revoked_at:null};
let handler;
globalThis.Deno={env:{get:k=>k==="SUPABASE_URL"?"https://test.invalid":k==="EWELINK_WEBHOOK_URL"?"https://us-apia.coolkit.cc/v2/smartscene2/webhooks/execute?id=mock-not-real":"mock-service"},serve:fn=>{handler=fn;}};
globalThis.fetch=async(url,options={})=>{
  const u=new URL(url);
  if(u.pathname==="/auth/v1/user")return options.headers.Authorization==="Bearer authorized"?Response.json({id:uid}):Response.json({}, {status:401});
  if(u.pathname==="/rest/v1/gate_admins")return Response.json([{user_id:uid}]);
  if(u.pathname==="/rest/v1/gate_access_pilot"){
    if(options.method==="PATCH"){
      const now=Date.parse(JSON.parse(options.body).claimed_at);
      if(record.claimed_at||record.revoked_at||Date.parse(record.valid_from)>now||Date.parse(record.expires_at)<=now)return Response.json([]);
      record.claimed_at=JSON.parse(options.body).claimed_at;return Response.json([{id:record.id}]);
    }
    return Response.json([record]);
  }
  throw Error("Unexpected mock call; physical actions must not exist");
};
await import("../supabase/functions/gate-checkin/index.ts");
const call=async(action,body={},auth,requestOrigin=origin)=>{
 const headers={origin:requestOrigin,"Content-Type":"application/json"};if(auth)headers.authorization="Bearer "+auth;
 return handler(new Request("https://test.invalid",{method:"POST",headers,body:JSON.stringify({action,...body})}));
};
test("rejects unauthorized admin and invalid token, never sends a gate instruction",async()=>{
 assert.equal((await call("list")).status,403);
 assert.equal((await (await call("claim",{token:"weak"})).json()).state,"invalid");
 assert.equal((await call("status",{token},undefined,"https://unknown.invalid")).status,403);
});
test("accepts an authorized pilot admin and checks secret format without leaking it",async()=>{const r=await call("list",{},"authorized");assert.equal(r.status,200);const body=await r.json();assert.equal(body.webhook_configured,true);assert.equal(JSON.stringify(body).includes("mock-not-real"),false);});
test("allows one recorded pilot claim, never moves a gate",async()=>{
 assert.equal((await (await call("status",{token})).json()).state,"valid");
 const responses=await Promise.all([call("claim",{token}),call("claim",{token})]);
 const states=await Promise.all(responses.map(async r=>(await r.json()).state));
 assert.deepEqual(states.sort(),["recorded","used"]);
});
test("rejects expired, early and revoked guest claims",async()=>{
 record.claimed_at=null;record.expires_at=new Date(Date.now()-1000).toISOString();
 assert.equal((await (await call("claim",{token})).json()).state,"invalid");
 record.valid_from=new Date(Date.now()+10000).toISOString();record.expires_at=new Date(Date.now()+600000).toISOString();
 assert.equal((await (await call("claim",{token})).json()).state,"early");
 record.valid_from=new Date(Date.now()-1000).toISOString();record.revoked_at=new Date().toISOString();
 assert.equal((await (await call("claim",{token})).json()).state,"invalid");
});
