import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHandler,receipts} from './quote-worker.mjs';
const input={business:'Sample Enterprise',email:'visitor@example.test',lang:'en',entity:'enterprise',service:'yearend',token:'test',id:'143ab852-9ce7-4307-883b-1e09d790c1bd',details:'Example only'};
const origin='https://ashcore.my';
const makeRequest=(body=input,headers={},url=origin+'/api/quote')=>new Request(url,{
 method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'192.0.2.1',...headers},body:JSON.stringify(body)
});
const env={TURNSTILE_SECRET:'test',RESEND_API_KEY:'test',QUOTE_FROM:'test@example.test',QUOTE_LIMIT:{limit:async()=>({success:true})}};
function fixture({challenge={},team=200,customer=200}={}){
 const calls=[];
 const handler=makeHandler(async (url,opts)=>{
   if(url.includes('siteverify'))return Response.json({success:true,hostname:'ashcore.my',action:'quote',...challenge});
   calls.push({payload:JSON.parse(opts.body),key:opts.headers['idempotency-key']});
   return Response.json({id:'test-id'},{status:calls.length===1?team:customer});
 });
 return {handler,calls};
}
for(const lang of ['en','ms'])test('Routes '+lang+' quote and confirmation',async()=>{
 const {handler,calls}=fixture();
 const r=await handler(makeRequest({...input,lang}),env);
 assert.deepEqual(await r.json(),{received:true,confirmation:true});
 assert.equal(calls[0].payload.to[0],'ahmadsayfiqhamzi.ml@gmail.com');
 assert.equal(calls[0].payload.reply_to,input.email);
 assert.match(calls[0].payload.text,/Sample Enterprise/);
 assert.equal(calls[1].payload.to[0],input.email);
 assert.equal(calls[1].payload.subject,receipts[lang].subject);
 assert.equal(calls[1].payload.text,receipts[lang].text);
 assert.equal(calls[1].payload.text.includes(input.business),false);
 assert.notEqual(calls[0].key,calls[1].key);
});
const invalids=[
 ['foreign origin',input,{origin:'https://other.example'},env,403],
 ['invalid email',{...input,email:'bad\r\naddress@example.test'},{},env,400],
 ['bad language',{...input,lang:'abc'},{},env,400],
 ['oversized body',{...input,details:'a'.repeat(9000)},{},env,400],
 ['stale or mismatched verification',input,{},{...env,TURNSTILE_SECRET:''},503],
 ['rate limiting',input,{},{...env,QUOTE_LIMIT:{limit:async()=>({success:false})}},429]
];
for(const [title,data,headers,e,status] of invalids)test(title,async()=>{
 const {handler,calls}=fixture();
 assert.equal((await handler(makeRequest(data,headers),e)).status,status);
 assert.equal(calls.length,0);
});
test('Rejects incorrect Turnstile hostname or action',async()=>{
 for(const challenge of [{hostname:'evil.example'},{action:'other'},{success:false}]){
  const {handler,calls}=fixture({challenge});
  assert.equal((await handler(makeRequest(),env)).status,400);
  assert.equal(calls.length,0);
 }
});
test('No customer confirmation when team delivery fails',async()=>{
 const {handler,calls}=fixture({team:503});
 assert.equal((await handler(makeRequest(),env)).status,503);
 assert.equal(calls.length,1);
});
test('An accepted enquiry with failed receipt returns partial delivery',async()=>{
 const {handler,calls}=fixture({customer:503});
 assert.deepEqual(await (await handler(makeRequest(),env)).json(),{received:true,confirmation:false});
 assert.equal(calls.length,2);
});
