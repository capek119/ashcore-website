const ORIGIN = 'https://ashcore.my';
const enquiries = 'ahmadsayfiqhamzi.ml@gmail.com';
const type = {enterprise:'Enterprise', sdn:'Sdn Bhd'};
const scope = {monthly:'Monthly reporting',catchup:'Catch-up work',yearend:'Year-end preparation',other:'Not sure yet'};
const owns = (obj,key) => Object.hasOwn(obj,key);
const send = (body, status=200) => Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const eok = /^(?=.{3,160}$)[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
export const receipts = {
  en: {subject:'We received your quote enquiry | Ashcore', text:'Hello,\n\nThank you for contacting Ashcore. We’ve received your quote enquiry and will be in touch to discuss what your business needs.\n\nKind regards,\nThe Ashcore team'},
  ms: {subject:'Pertanyaan sebut harga anda telah diterima | Ashcore', text:'Salam sejahtera,\n\nTerima kasih kerana menghubungi Ashcore. Kami telah menerima pertanyaan anda dan akan menghubungi anda untuk membincangkan keperluan perniagaan anda.\n\nSalam hormat,\nPasukan Ashcore'}
};
async function boundedJson(req){
  const reader=req.body.getReader();
  let size=0, str='';
  const d=new TextDecoder('utf-8',{fatal:true});
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>8192){await reader.cancel();throw new Error('size');}
    str+=d.decode(value,{stream:true});
  }
  return JSON.parse(str+d.decode());
}
export function makeHandler(call=fetch){
  return async (req,env) => {
    if(new URL(req.url).pathname!=='/api/quote')return send({error:'not_found'},404);
    if(req.method!=='POST')return send({error:'method'},405);
    if(req.headers.get('origin')!==ORIGIN)return send({error:'origin'},403);
    if(!req.headers.get('content-type')?.match(/^application\/json(?:\s*;|$)/i))return send({error:'format'},415);
    if(!env?.QUOTE_LIMIT||!env.TURNSTILE_SECRET||!env.RESEND_API_KEY||!env.QUOTE_FROM)return send({error:'unavailable'},503);
    const ip=req.headers.get('cf-connecting-ip');
    if(!ip)return send({error:'unavailable'},503);
    try{
      const {success}=await env.QUOTE_LIMIT.limit({key:ip});
      if(!success)return send({error:'limit'},429);
      let d;
      try{d=await boundedJson(req);}catch{return send({error:'invalid'},400);}
      if(!d||typeof d!=='object'||Array.isArray(d))return send({error:'invalid'},400);
      const field=(k)=>typeof d[k]==='string'?d[k].trim():'';
      const business=field('business'), email=field('email').toLowerCase(), lang=field('lang'), id=field('id');
      const entity=field('entity'), service=field('service'), details=field('details'), token=field('token');
      if(!business||business.length>100||/[\r\n\x00-\x1f]/.test(business)||!eok.test(email)||email.includes('..')||
        !owns(type,entity)||!owns(scope,service)||!owns(receipts,lang)||details.length>600||
        !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)||
        !token||token.length>2048||field('companyWebsite'))return send({error:'invalid'},400);
      const v=await call('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
        method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:ip}),signal:AbortSignal.timeout(5000)
      });
      if(!v.ok)return send({error:'unavailable'},503);
      const check=await v.json();
      if(!check.success||check.hostname!=='ashcore.my'||check.action!=='quote')return send({error:'challenge'},400);
      const notify=async (key,payload)=>{
        const r=await call('https://api.resend.com/emails',{
          method:'POST',headers:{'authorization':'Bearer '+env.RESEND_API_KEY,'content-type':'application/json','idempotency-key':'ashcore-quote/'+key+'/'+id},
          body:JSON.stringify({from:env.QUOTE_FROM,...payload}),signal:AbortSignal.timeout(6500)
        });
        return r.ok && Boolean((await r.json()).id);
      };
      const team=await notify('team',{
        to:[enquiries], reply_to:email, subject:'New quote enquiry | Ashcore',
        text:['Business: '+business,'Email: '+email,'Type: '+type[entity],'Service: '+scope[service],'Language: '+lang,'Reference: '+id,'','Details:',details||'Not provided'].join('\n')
      });
      if(!team)return send({error:'unavailable'},503);
      let confirmation=false;
      try{confirmation=await notify('customer',{...receipts[lang],to:[email],reply_to:enquiries});}catch{}
      return send({received:true,confirmation});
    }catch{
      return send({error:'unavailable'},503);
    }
  };
}
export default {fetch:makeHandler()};
