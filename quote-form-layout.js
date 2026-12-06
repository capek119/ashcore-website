(() => {
  'use strict';
  const sitekey='0x4AAAAAAGixOVX1u-Ub55lA';
  const copy = {
    en:{
      heading:'Request a quote', fallback:'Prefer to get in touch directly?', business:'Business name', email:'Email address', type:'Business type', scope:'What do you need help with?', details:'Anything else? (optional)', select:'Choose an option', types:['Enterprise','Sdn Bhd'], scopes:['Monthly reporting','Catch-up work','Year-end preparation','Not sure yet'],
      privacy:'We use these details to answer your enquiry. Please don’t include financial records, tax IDs or other sensitive information.',
      submit:'Send quote request', sending:'Sending…', wait:'Please complete the spam check.', success:'Enquiry received. We’ll be in touch.', error:'We couldn’t confirm receipt. Try again or contact us by email or WhatsApp.', limit:'Too many attempts. Wait a minute and try again.'
    },
    ms:{
      heading:'Minta sebut harga', fallback:'Ingin hubungi kami terus?', business:'Nama perniagaan', email:'Alamat e-mel', type:'Jenis perniagaan', scope:'Apakah bantuan yang anda perlukan?', details:'Maklumat tambahan (jika ada)', select:'Sila pilih', types:['Enterprise','Sdn Bhd'], scopes:['Pelaporan bulanan','Pengemaskinian rekod','Persediaan akhir tahun','Belum pasti'],
      privacy:'Kami menggunakan maklumat ini untuk menjawab pertanyaan anda. Jangan sertakan rekod kewangan, nombor cukai atau maklumat sulit.',
      submit:'Hantar permintaan', sending:'Sedang menghantar…', wait:'Sila lengkapkan semakan keselamatan.', success:'Pertanyaan anda telah diterima. Kami akan menghubungi anda.', error:'Kami tidak dapat mengesahkan penerimaan pertanyaan anda. Cuba lagi atau hubungi kami melalui e-mel atau WhatsApp.', limit:'Terlalu banyak percubaan. Tunggu seminit dan cuba lagi.'
    }
  };
  const el = (tag, value='') => {const node=document.createElement(tag);node.textContent=value;return node;};
  const add = (form,text,control) => {const label=el('label',text);label.append(control);form.append(label);return label;};
  const input = (name,type,max) => Object.assign(el('input'),{name,type,maxLength:max,required:true});
  const pick = (name,labels,values,c) => {
    const select=Object.assign(el('select'),{name,required:true});
    [c.select,...labels].forEach((label,i)=>{const o=el('option',label);o.value=i?values[i-1]:'';select.append(o);});
    return select;
  };
  let widget;
  function render(){
    if(!window.turnstile)return;
    if(widget!==undefined){try{turnstile.remove(widget);}catch{}widget=undefined;}
    const target=document.querySelector('#quote .quote-contact');
    if(!target)return;
    const lang=document.documentElement.lang.startsWith('ms')?'ms':'en', c=copy[lang];
    const form=el('form');form.className='quote-live-form';form.setAttribute('aria-label',c.heading);
    form.append(el('h3',c.heading));
    const fields=el('div');fields.className='quote-fields-grid';form.append(fields);
    const business=input('business','text',100);business.autocomplete='organization';add(fields,c.business,business);
    const email=input('email','email',160);email.autocomplete='email';add(fields,c.email,email);
    add(fields,c.type,pick('entity',c.types,['enterprise','sdn'],c));
    add(fields,c.scope,pick('service',c.scopes,['monthly','catchup','yearend','other'],c));
    add(fields,c.details,Object.assign(el('textarea'),{name:'details',maxLength:600,rows:2})).className='quote-wide';
    const privacy=el('p',c.privacy);privacy.className='quote-form-note';form.append(privacy);
    const challenge=el('div');challenge.className='quote-challenge';form.append(challenge);
    const button=el('button',c.submit);button.className='btn';button.type='submit';form.append(button);
    const status=el('p');status.setAttribute('role','status');status.className='quote-form-note';form.append(status);
    const card=el('div');card.className='quote-form-card';
    target.before(card);card.append(form);
    try{widget=turnstile.render(challenge,{sitekey,action:'quote',language:lang,appearance:'interaction-only',size:matchMedia('(max-width: 380px)').matches?'compact':'flexible'});}
    catch{card.remove();return;}
    const prompt=el('p',c.fallback);prompt.className='quote-fallback-label';
    target.prepend(prompt);card.append(target);
    let busy=false, id;
    form.addEventListener('input',()=>{if(!busy)id=undefined;});
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(busy || !form.reportValidity())return;
      const token=turnstile.getResponse(widget);
      if(!token){status.textContent=c.wait;return;}
      const fields=Object.fromEntries(new FormData(form));
      delete fields['cf-turnstile-response'];
      id ||= crypto.randomUUID();
      busy=true;
      const controls=[...form.querySelectorAll('input,select,textarea,button'),...document.querySelectorAll('[data-lang-switch]')];
      const prior=controls.map(x=>x.disabled);
      controls.forEach(x=>x.disabled=true);button.textContent=c.sending;status.textContent='';
      try{
        const res=await fetch('/api/quote',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,lang,token,id}),
          signal:AbortSignal.timeout(22000)
        });
        const out=await res.json();
        if(!res.ok||out.received!==true){status.textContent=res.status===429?c.limit:c.error;return;}
        status.textContent=c.success;
        form.reset();id=undefined;
      }catch{status.textContent=c.error;}
      finally{
        busy=false;controls.forEach((x,i)=>x.disabled=prior[i]);button.textContent=c.submit;
        turnstile.reset(widget);
      }
    });
  }
  if(sitekey.startsWith('CONFIGURE_'))return;
  // Initialise only after the approved spam-check service is available; contact links remain usable if it is not.
  window.ashcoreQuoteReady=()=>{
    render();
    document.querySelectorAll('[data-lang-switch]').forEach(b=>b.addEventListener('click',e=>{
      if(e.currentTarget.getAttribute('aria-pressed')==='true' && !document.querySelector('.quote-live-form'))render();
    }));
  };
  const script=el('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=ashcoreQuoteReady&render=explicit';
  script.async=true;document.head.append(script);
})();
