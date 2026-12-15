import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fetchRetry,fetchJSON} from '../fetchRetry.mjs';

const ok=body=>({ok:true,status:200,json:async()=>body});
const quiet=()=>{};

test('retries after a timeout and returns the next good response', async () => {
  let n=0;
  const fetchFn=async(u,{signal})=>{n++;if(n===1){await new Promise((res,rej)=>signal.addEventListener('abort',()=>rej(signal.reason)));}return ok({n});};
  const j=await fetchJSON('https://x.test/a',{fetchFn,timeoutMs:20,waits:[1,1],log:quiet});
  assert.equal(n,2);
  assert.deepEqual(j,{n:2});
});

test('gives up after 3 attempts and throws (build fails loudly)', async () => {
  let n=0;
  const fetchFn=async()=>{n++;return {ok:false,status:503};};
  await assert.rejects(fetchRetry('https://x.test/b',{fetchFn,waits:[1,1],log:quiet}),/x\.test\/b 503/);
  assert.equal(n,3);
});

test('a timeout on every attempt throws a timeout error', async () => {
  const fetchFn=(u,{signal})=>new Promise((res,rej)=>signal.addEventListener('abort',()=>rej(signal.reason)));
  await assert.rejects(fetchRetry('https://x.test/c',{fetchFn,timeoutMs:10,waits:[1,1],log:quiet}),/timed out after 10 ms/);
});

test('a 404 is not retried', async () => {
  let n=0;
  const fetchFn=async()=>{n++;return {ok:false,status:404};};
  await assert.rejects(fetchRetry('https://x.test/d',{fetchFn,waits:[1,1],log:quiet}),/404/);
  assert.equal(n,1);
});

test('defaults are 15 s timeout and 2 s / 5 s backoff', async () => {
  const {RETRY}=await import('../fetchRetry.mjs');
  assert.deepEqual(RETRY,{timeoutMs:15000,waits:[2000,5000]});
});
