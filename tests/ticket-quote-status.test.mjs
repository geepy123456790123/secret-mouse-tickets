import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
const compiled = await build({entryPoints:['app/api/ticket-quote/route.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{
  name:'status-fixtures',setup(build) {
    build.onResolve({filter:/^(cloudflare:workers|@\/db)$/},args=>({path:args.path,namespace:'fixture'}));
    build.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:args.path==='cloudflare:workers'
      ? 'export const env={TICKET_QUOTES:{get:async()=>({status:async()=>({status:globalThis.quoteFixture.status})})}};'
      : 'export const ensureDatabase=async()=>{};export const getRawDb=()=>({prepare:()=>({bind(){return this},first:async()=>globalThis.quoteFixture.rows.shift(),all:async()=>({results:globalThis.quoteFixture.stages??[]})})});'}));
  }
}]});
const {GET}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const request=()=>new Request('https://example.com/api/ticket-quote?leadId=12345678-1234-1234-1234-123456789abc');
const lead=()=>({ticket_comparison_json:null,created_at:new Date().toISOString().slice(0,19).replace('T',' ')});
test('pending jobs remain pending; failed jobs expose no prices',async()=>{
  for(const [status,expected] of [['running','pending'],['queued','pending'],['errored','unavailable'],['terminated','unavailable']]) {
    globalThis.quoteFixture={status,rows:[lead()]};
    const response=await GET(request());
    assert.equal(response.headers.get('cache-control'),'no-store');
    const payload=await response.json();
    assert.equal(payload.quoteStatus,expected); assert.equal(payload.comparison,null);
  }
});
test('progress reports collection milestones and automatic retry',async()=>{
  globalThis.quoteFixture={status:'running',rows:[lead()],stages:[{source:'regular',stage:'Price verified'},{source:'group',stage:'Start date selected'}]};
  assert.equal((await (await GET(request())).json()).progress,88);
  globalThis.quoteFixture={status:'running',rows:[lead()],stages:[{source:'group',stage:'Retrying Disney connection'}]};
  assert.match((await (await GET(request())).json()).progressLabel,/Retrying automatically/);
});
test('completion racing the first database read returns saved prices',async()=>{
  const comparison={expiresAt:new Date(Date.now()+60000).toISOString(),netSavingsCents:100};
  globalThis.quoteFixture={status:'complete',rows:[lead(),{ticket_comparison_json:JSON.stringify(comparison)}]};
  assert.deepEqual(await (await GET(request())).json(),{quoteStatus:'ready',comparison});
});
test('expired comparisons and abandoned jobs do not remain pending',async()=>{
  for(const row of [{...lead(),ticket_comparison_json:JSON.stringify({expiresAt:'2000-01-01'})},{...lead(),created_at:'2000-01-01 00:00:00'}]) {
    globalThis.quoteFixture={status:'running',rows:[row]};
    assert.equal((await (await GET(request())).json()).quoteStatus,'unavailable');
  }
});
