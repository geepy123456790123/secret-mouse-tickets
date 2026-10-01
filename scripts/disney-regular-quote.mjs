/** Exact, tax-inclusive Disney quotes. Only configures tickets; never adds to cart. */
export async function collectRegularDisneyQuote(input, token) {
  return collectDisneyQuote(input, token);
}

export async function collectDisneyQuote(input, token, offer, onProgress = () => {}) {
  if (!token) throw new Error('BROWSERLESS_API_TOKEN is required.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ||
      !Number.isInteger(input.ticketDays) || input.ticketDays < 2 || input.ticketDays > 10 ||
      ![input.adults, input.children].every(n => Number.isInteger(n) && n >= 0 && n <= 9) ||
      input.adults + input.children < 1) throw new Error('Invalid quote inputs.');
  const base = 'https://production-sfo.browserless.io/stealth/bql';
  let endpoint = base;
  let opening = `goto(url:"https://disneyworld.disney.go.com/admission/tickets/theme-parks/",waitUntil:domContentLoaded,timeout:30000){status}`;
  if (offer) {
    const event = new URL(offer.eventPageUrl);
    const booking = new URL(offer.ticketBookingUrl);
    if (event.protocol !== 'https:' || event.hostname !== 'disneyevent.com' ||
        booking.protocol !== 'https:' || booking.hostname !== 'disneyworld.disney.go.com' ||
        !/^\/reservations\/bolt_wdw_conv_\d+\/?$/.test(booking.pathname)) throw new Error('Unsupported Disney offer.');
    const product = `${booking.origin}${booking.pathname.replace(/\/$/,'')}/admission/tickets/myw-fun-new/`;
    const admission = await bql(base, token, `mutation {
      viewport(width:1440,height:1000,mobile:false){width height}
      event:goto(url:${JSON.stringify(event.href)},waitUntil:networkIdle,timeout:30000){status}
      referral:waitForSelector(selector:"a[href*='disneyworld.disney.go.com/reservations/']",timeout:15000){time}
      sameTab:evaluate(content:${JSON.stringify(`document.querySelectorAll("a[href*='disneyworld.disney.go.com/reservations/']").forEach(a=>a.target='_self')`)}){value}
      open:click(selector:"a[href*='disneyworld.disney.go.com/reservations/']",visible:true,timeout:15000){time}
      continue:evaluate(content:${JSON.stringify(`(async()=>{${deep.toString()};for(let i=0;i<150;i++){if(location.pathname.includes('/admission'))return 'Already admitted';const e=deep().find(e=>(e.id==='continue'||(e.tagName==='BUTTON'&&e.textContent.trim()==='Continue'))&&e.getBoundingClientRect().width>0);if(e){e.click();return 'Continued';}await new Promise(r=>setTimeout(r,200));}throw new Error('Disney admission did not become ready');})()`)}){value}
      admissionNavigation:waitForSelector(selector:"< a[href$='/admission/tickets/']",visible:true,timeout:30000){time}
      admissionReady:evaluate(content:${JSON.stringify(waitScript("find(e=>e.tagName==='A'&&e.getAttribute('href')?.endsWith('/admission/tickets/'))?.getAttribute('href')", 100))}){value}
      reconnect(timeout:30000){browserQLEndpoint}
    }`);
    endpoint = admission.reconnect?.browserQLEndpoint;
    await onProgress('Convention admission opened');
    opening = `product:goto(url:${JSON.stringify(product)},waitUntil:domContentLoaded,timeout:30000){status}`;
  }
  const first = await bql(endpoint, token, `mutation {
    viewport(width:1440,height:1000,mobile:false){width height}
    ${opening}
    days:click(selector:${JSON.stringify(`< #radio-${input.ticketDays}`)},visible:true,timeout:30000){time}
    calendar:evaluate(content:${JSON.stringify(waitScript("find(e=>e.tagName==='WDAT-DATE'&&e.getBoundingClientRect().width>0&&e.getAttribute('aria-label')?.includes('USD')) && find(e=>e.id==='navMonthYear'&&e.getBoundingClientRect().width>0)?.textContent.trim()"))}){value}
    reconnect(timeout:30000){browserQLEndpoint}
  }`);
  await onProgress('Calendar loaded');
  const calendar = first.calendar?.value?.replace(/\s+/g,' ').trim();
  const current = new Date(`${calendar} 1 12:00:00 GMT`);
  const start = new Date(`${input.startDate}T12:00:00Z`);
  const months = (start.getUTCFullYear()-current.getUTCFullYear())*12 + start.getUTCMonth()-current.getUTCMonth();
  await onProgress(`Advancing ${months} months from ${calendar}`);
  if (!Number.isInteger(months) || months < 0 || months > 24) throw new Error('Start date is outside Disney’s calendar.');
  const steps=[];
  for(let i=1;i<=months;i++) {
    const expected=new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth()+i,1)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
    steps.push(`month${i}:evaluate(content:${JSON.stringify(clickScript("e.id==='nextArrow'"))}){value}`);
    steps.push(`ready${i}:evaluate(content:${JSON.stringify(waitScript(`find(e=>e.id==='navMonthYear'&&e.getBoundingClientRect().width>0)?.textContent.replace(/\\s+/g,' ').trim()===${JSON.stringify(expected)}`))}){value}`);
  }
  steps.push(`date:evaluate(content:${JSON.stringify(clickScript(`e.getAttribute('date')===${JSON.stringify(input.startDate)}&&e.getAttribute('aria-disabled')==='false'`))}){value}`);
  steps.push(`dateReady:evaluate(content:${JSON.stringify(waitScript(`find(e=>e.getAttribute('date')===${JSON.stringify(input.startDate)}&&e.hasAttribute('selected')) ? 'selected' : null`))}){value}`);
  const dates = await bql(first.reconnect?.browserQLEndpoint,token,`mutation {${steps.join('\n')} reconnect(timeout:30000){browserQLEndpoint}}`);
  await onProgress('Start date selected');
  steps.length=0;
  steps.push(`type:evaluate(content:${JSON.stringify(clickScript("e.tagName==='DPRD-HTML'&&e.textContent.trim()==='1 Park Per Day'"))}){value}`);
  for (const [age,count] of [['10+',input.adults],['3-9',input.children]]) {
    for(let i=0;i<count;i++) steps.push(`guest${age==='10+'?'A':'C'}${i}:evaluate(content:${JSON.stringify(clickScript(`e.getAttribute('title')===${JSON.stringify(`adds one ages ${age} ticket`)}`))}){value}`);
  }
  steps.push(`quote:evaluate(content:${JSON.stringify(`(${extractQuote.toString()})(${JSON.stringify({...input,source:offer?'disney_group':'disney_retail'})})`)}){value}`);
  const second = await bql(dates.reconnect?.browserQLEndpoint,token,`mutation {${steps.join('\n')}}`);
  const quote=JSON.parse(second.quote?.value ?? 'null');
  if (!quote || quote.error) throw new Error(quote?.error ?? 'Disney did not return a complete quote.');
  return quote;
}

async function bql(endpoint,token,query) {
  const url=new URL(endpoint);
  if(url.protocol!=='https:' || url.hostname!=='production-sfo.browserless.io') throw new Error('Invalid browser session.');
  url.searchParams.set('token',token);url.searchParams.set('timeout','120000');url.searchParams.set('humanlike','true');
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(115000),body:JSON.stringify({query})});
  const p=await response.json().catch(()=>null);
  if(!p) throw new Error(`Browser service returned HTTP ${response.status}.`);
  if(!response.ok || p.errors?.length) {
    // Only stage identifiers are included; never echo session URLs or credentials.
    const detail=String(p.errors?.[0]?.message ?? '').replace(/https?:\/\/[^\s]+/g,'[URL]').replace(/token[=:][^\s]+/gi,'[redacted]').slice(0,350);
    throw new Error(`Disney quote collection failed at ${p.errors?.[0]?.path?.[0] ?? 'request'} (HTTP ${response.status}): ${detail}`);
  }
  return p.data;
}
function deep(root=document) {
  const out=[...root.querySelectorAll('*')];
  for(const element of [...out]) if(element.shadowRoot) out.push(...deep(element.shadowRoot));
  return out;
}
function clickScript(predicate) {
  return `(async()=>{${deep.toString()};for(let i=0;i<100;i++){const e=deep().find(e=>(${predicate})&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden');if(e){e.click();await new Promise(r=>setTimeout(r,300));return 'clicked';}await new Promise(r=>setTimeout(r,200));}throw new Error('Ticket control unavailable');})()`;
}
function waitScript(expression, attempts = 100) {
  return `(async()=>{${deep.toString()};const find=p=>deep().find(p);for(let i=0;i<${attempts};i++){const v=(${expression});if(v)return String(v);await new Promise(r=>setTimeout(r,200));}throw new Error('Ticket control did not finish loading');})()`;
}
async function extractQuote(input) {
  function deep(root=document) {
    const out=[...root.querySelectorAll('*')];
    for(const e of [...out]) if(e.shadowRoot) out.push(...deep(e.shadowRoot));
    return out;
  }
  function money(e) {
    const m=e?.getAttribute('aria-label')?.match(/^([\d,]+(?:\.\d{1,2})?) USD$/);
    if(!m) throw new Error('Missing exact USD price.');
    return Math.round(Number(m[1].replaceAll(',',''))*100);
  }
  try {
    let root;
    for(let i=0;i<100;i++) {
      root=deep().find(e=>e.id==='currentSelections'&&e.getBoundingClientRect().width>0)?.shadowRoot;
      if(root?.querySelector('#subtotal dprd-price[aria-label]')) {
        try {
          const adult=input.adults?money(root.querySelector('.adult dprd-price')):0;
          const child=input.children?money(root.querySelector('.child dprd-price')):0;
          if(adult*input.adults+child*input.children===money(root.querySelector('.line-total dprd-price'))) break;
        } catch { /* Disney is still updating the party total. */ }
      }
      await new Promise(r=>setTimeout(r,200));
    }
    const subtotalCents=money(root?.querySelector('.line-total dprd-price'));
    const taxCents=money(root?.querySelector('#tax dprd-price'));
    const totalCents=money(root?.querySelector('#subtotal dprd-price'));
    const adultUnitCents=input.adults?money(root.querySelector('.adult dprd-price')):null;
    const childUnitCents=input.children?money(root.querySelector('.child dprd-price')):null;
    if(subtotalCents+taxCents!==totalCents || (adultUnitCents??0)*input.adults+(childUnitCents??0)*input.children!==subtotalCents) throw new Error('Disney’s family total did not reconcile.');
    function composedText(node) {
      return [...node.childNodes].map(n => n.nodeType===3 ? n.textContent :
        n.nodeType===1 && !['STYLE','SCRIPT','TEMPLATE'].includes(n.tagName) ? composedText(n.shadowRoot ?? n) : '').join(' ');
    }
    const summaryText=composedText(root).replace(/\s+/g,' ').trim();
    const validity=summaryText.match(/Valid any (\d+) days from\s*(?:\w{3},\s*)?(\w{3}\s+\d{1,2},\s*\d{4})/);
    if (!validity || Number(validity[1])!==input.ticketDays || new Date(`${validity[2]} 12:00:00 GMT`).toISOString().slice(0,10)!==input.startDate || !/(?:One|1) Park Per Day/i.test(summaryText)) throw new Error('Disney’s final ticket selection did not match the search.');
    const end=summaryText.match(/(?:–|through|\s-\s)\s*(?:\w{3},\s*)?(\w{3}\s+\d{1,2},\s*\d{4})/);
    if(!end) throw new Error('Could not confirm the ticket expiration date.');
    const validThrough=new Date(`${end[1]} 12:00:00 GMT`).toISOString().slice(0,10);
    return JSON.stringify({...input,sourceUrl:location.href,collectedAt:new Date().toISOString(),currency:'USD',ticketType:'one_park_per_day',adultUnitCents,childUnitCents,subtotalCents,taxCents,totalCents,validThrough});
  }catch(error){return JSON.stringify({error:error.message});}
}
