import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHandler} from './quote-worker.mjs';
const input={business:'Sample Enterprise',email:'visitor@example.test',lang:'en',entity:'enterprise',service:'yearend',token:'test',id:'143ab852-9ce7-4307-883b-1e09d790c1bd',details:'Example only'};
const origin='https://ashcore.my';
const makeRequest=(body=input,headers={},url=origin+'/api/quote')=>new Request(url,{
 method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'192.0.2.1',...headers},body:JSON.stringify(body)
});
const env={TURNSTILE_SECRET:'test',QUOTE_MAIL:{send:async()=>({messageId:'test-id'})},QUOTE_FROM:'test@example.test',QUOTE_LIMIT:{limit:async()=>({success:true})}};
function fixture({challenge={},fail=false}={}){
 const calls=[];
 const handler=makeHandler(async url=>{
   assert.match(url,/\/turnstile\/v0\/siteverify$/);
   return Response.json({success:true,hostname:'ashcore.my',action:'quote',...challenge});
 });
 const bind={...env,QUOTE_MAIL:{send:async payload=>{
   calls.push(payload);
   if(fail)throw new Error('email service unavailable');
   return {messageId:'test-id'};
 }}};
 return {handler,calls,bind};
}
for(const lang of ['en','ms'])test('Sends '+lang+' enquiry to Gmail only',async()=>{
 const {handler,calls,bind}=fixture();
 const r=await handler(makeRequest({...input,lang}),bind);
 assert.deepEqual(await r.json(),{received:true});
 assert.equal(calls.length,1);
 assert.equal(calls[0].to,'ahmadsayfiqhamzi.ml@gmail.com');
 assert.equal(calls[0].replyTo,input.email);
 assert.match(calls[0].text,/Sample Enterprise/);
 assert.match(calls[0].text,new RegExp('Language: '+lang));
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
 const {handler,calls,bind}=fixture();
 assert.equal((await handler(makeRequest(data,headers),{...e,QUOTE_MAIL:bind.QUOTE_MAIL})).status,status);
 assert.equal(calls.length,0);
});
test('Rejects incorrect Turnstile hostname or action',async()=>{
 for(const challenge of [{hostname:'evil.example'},{action:'other'},{success:false}]){
  const {handler,calls,bind}=fixture({challenge});
  assert.equal((await handler(makeRequest(),bind)).status,400);
  assert.equal(calls.length,0);
 }
});
test('Email service failure does not show a success response',async()=>{
 const {handler,calls,bind}=fixture({fail:true});
 assert.equal((await handler(makeRequest(),bind)).status,503);
 assert.equal(calls.length,1);
});
