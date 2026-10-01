import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['app/api/checkout/route.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{
  name:'checkout-fixtures',setup(build){
    build.onResolve({filter:/^(cloudflare:workers|@\/db|@\/lib\/coupons|@\/lib\/meta-conversions)$/},args=>({path:args.path,namespace:'fixture'}));
    build.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:args.path==='cloudflare:workers' ? 'export const env={};' : args.path==='@/db' ? 'export const ensureDatabase=async()=>{};export const getRawDb=()=>globalThis.checkoutFixture.db;' : args.path==='@/lib/coupons' ? 'export const priceForCoupon=async()=>2900;' : 'export const getClientIpAddress=()=>null;export const sendMetaConversionEvent=async()=>{};'}));
  }
}]});
const {POST}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
function fixture(comparison,firstParkDate='2027-03-21'){
  const writes=[];
  const lead={lead_id:'test-lead',email:'',theme_park_days:5,event_id:1,first_park_date:firstParkDate,ticket_comparison_json:comparison===null?null:JSON.stringify(comparison)};
  globalThis.checkoutFixture={db:{prepare(sql){let values;return {bind(...args){values=args;return this;},async first(){return sql.includes('FROM leads')?lead:{count:0};},async run(){writes.push({sql,values});}};}}};
  return writes;
}
const request=(body={})=>new Request('https://example.com/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({leadId:'test-lead',email:'test@example.com',...body})});
test('new searches cannot enter checkout without a fresh positive comparison',async()=>{
  for(const q of [null,{expiresAt:'invalid',netSavingsCents:500},{expiresAt:new Date(Date.now()-1000).toISOString(),netSavingsCents:500},{expiresAt:new Date(Date.now()+60000).toISOString(),netSavingsCents:0}]){
    const writes=fixture(q);const response=await POST(request());assert.equal(response.status,409);assert.equal(writes.length,0);
  }
});
test('email is required only when continuing and checkout keeps the $29 fee',async()=>{
  let writes=fixture({expiresAt:new Date(Date.now()+60000).toISOString(),netSavingsCents:64110});
  assert.equal((await POST(request({email:''}))).status,400);assert.equal(writes.length,0);
  writes=fixture({expiresAt:new Date(Date.now()+60000).toISOString(),netSavingsCents:64110});
  const response=await POST(request());assert.equal(response.status,200);
  assert.equal(writes.find(w=>w.sql.startsWith('INSERT INTO orders')).values[3],2900);
  assert.equal(writes.find(w=>w.sql.startsWith('UPDATE leads')).values[0],'test@example.com');
});
