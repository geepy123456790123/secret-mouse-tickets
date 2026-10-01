import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
async function load(path) {
  const r=await build({entryPoints:[path],bundle:true,write:false,platform:'node',format:'esm'});
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
}
const {compareTicketQuotes,QUOTE_MAX_AGE_MS}=await load('lib/ticket-quotes.ts');
const {parseEligibilityInput}=await load('lib/eligibility.ts');
const now=Date.parse('2027-01-01T12:00:00Z');
const input={startDate:'2027-03-21',ticketDays:5,adults:2,children:2};
const regular={...input,source:'disney_retail',sourceUrl:'https://disneyworld.disney.go.com/admission/tickets/theme-parks/',collectedAt:new Date(now).toISOString(),currency:'USD',ticketType:'one_park_per_day',adultUnitCents:79634,childUnitCents:77669,subtotalCents:314606,taxCents:20448,totalCents:335054,validThrough:'2027-03-28'};
const group={...regular,source:'disney_group',sourceUrl:'https://disneyworld.disney.go.com/reservations/bolt_wdw_conv_00001/admission/tickets/myw-fun-new/',adultUnitCents:70000,childUnitCents:68000,subtotalCents:276000,taxCents:17940,totalCents:293940};

test('compares exact party totals including tax and deducts the $29 service fee',()=>{
  const q=compareTicketQuotes(regular,group,input,now);
  assert.equal(q.savingsCents,41114); assert.equal(q.netSavingsCents,38214);
  assert.equal(q.serviceFeeCents,2900);
});
test('rejects stale, future, mismatched, non-USD and unreconciled prices',()=>{
  for(const patch of [
    {collectedAt:new Date(now-QUOTE_MAX_AGE_MS).toISOString()},
    {collectedAt:new Date(now+120000).toISOString()},
    {adults:3},{ticketDays:4},{startDate:'2027-03-22'},
    {currency:'CAD'},{ticketType:'park_hopper'},
    {totalCents:1},{adultUnitCents:null},{subtotalCents:NaN},
    {sourceUrl:'https://example.com/'},{validThrough:'2027-03-20'},
  ]) assert.equal(compareTicketQuotes(regular,{...group,...patch},input,now),null,JSON.stringify(patch));
});
test('reports non-positive net savings without fabricating a discount',()=>{
  const q=compareTicketQuotes(regular,{...regular,source:group.source,sourceUrl:group.sourceUrl},input,now);
  assert.equal(q.savingsCents,0); assert.equal(q.netSavingsCents,-2900);
});
test('search does not require email and validates dates and party size',()=>{
  const trip={visitStartDate:'2028-03-21',visitEndDate:'2028-03-29',firstParkDate:'2028-03-22',themeParkDays:5,guests10Plus:2,guests3To9:2};
  assert.equal(parseEligibilityInput(trip).ok,true);
  for(const patch of [{firstParkDate:'2028-03-20'},{themeParkDays:11},{themeParkDays:9},{guests10Plus:0,guests3To9:0},{guests3To9:11},{email:'invalid'},{visitStartDate:'2028-02-30'}]) assert.equal(parseEligibilityInput({...trip,...patch}).ok,false);
});
