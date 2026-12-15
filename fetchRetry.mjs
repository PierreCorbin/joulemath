// Shared build-time fetch with retry (BACKLOG Week of Dec 14 #3). The Dec 9 scheduled deploy failed on one mempool.space timeout.
// Each attempt gets its own timeout (AbortSignal.timeout); 3 attempts with 2 s then 5 s backoff; after the last one it throws,
// so the build still fails loudly instead of printing stale or invented numbers. A 4xx other than 429 fails at once.
export const RETRY={timeoutMs:15000,waits:[2000,5000]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function fetchRetry(url,{timeoutMs=RETRY.timeoutMs,waits=RETRY.waits,fetchFn=globalThis.fetch,log=console.warn}={}){
  let last;
  for(let i=0;i<=waits.length;i++){
    let r=null;
    // Own controller + ref'd timer: on Node 20 AbortSignal.timeout is unref'd and can let the event loop exit mid-wait.
    const ac=new AbortController();const t=setTimeout(()=>ac.abort(new DOMException('timeout','TimeoutError')),timeoutMs);
    try{r=await fetchFn(url,{signal:ac.signal});}
    catch(e){last=new Error(`${url} ${e&&e.name==='TimeoutError'?'timed out after '+timeoutMs+' ms':(e&&e.message)||e}`);}
    finally{clearTimeout(t);}
    if(r){if(r.ok)return r;last=new Error(`${url} ${r.status}`);if(r.status<500&&r.status!==429)throw last;}
    if(i<waits.length){log(`fetch retry ${i+1}/${waits.length}: ${last.message}`);await sleep(waits[i]);}
  }
  throw last;
}
export const fetchJSON=async(url,opts)=>(await fetchRetry(url,opts)).json();
