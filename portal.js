(() => {
  'use strict';
  const endpoint='https://script.google.com/macros/s/AKfycbytSPGjaN_qcYk8bIISegWFPRZTqpLbDNRm09muxT0AA4kSJblCG_9_091ZvJUszTrMKQ/exec';
  const params=new URLSearchParams(location.search);
  const key=params.get('g')||params.get('invite')||'';
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
  const requests=new Map();
  let peer=null,peerOrigin='',frame=null,contextTimer;
  let resolveContext,rejectContext;
  const context=new Promise((resolve,reject)=>{resolveContext=resolve;rejectContext=reject;});
  const form=document.getElementById('guest-form');
  form.inert=true;
  function validGoogleOrigin(origin){return /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/.test(origin);}
  window.addEventListener('message',event=>{
    const message=event.data;
    if(!validGoogleOrigin(event.origin)||!message||message.channel!=='wedding-portal-v1'||message.nonce!==nonce)return;
    if(message.type==='ready'){
      if(peer&&event.source!==peer)return;
      if(!message.context||message.context.live!==true||!Array.isArray(message.context.guests)||!message.context.guests.length){rejectContext(new Error('Приглашение не найдено'));return;}
      peer=event.source;peerOrigin=event.origin;clearTimeout(contextTimer);form.inert=false;resolveContext(message.context);return;
    }
    if(message.type==='error'&&!peer){clearTimeout(contextTimer);rejectContext(new Error('Не удалось открыть приглашение'));return;}
    if(event.source!==peer||event.origin!==peerOrigin||message.type!=='result')return;
    const request=requests.get(message.id);if(!request)return;
    clearTimeout(request.timer);requests.delete(message.id);
    if(message.ok===true&&message.value?.ok===true)request.resolve(message.value);
    else request.reject(new Error('Ответ не сохранён'));
  });
  function save(payload){
    if(!peer)return Promise.reject(new Error('Связь с таблицей недоступна'));
    const id=crypto.randomUUID();
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{requests.delete(id);reject(new Error('Не удалось подтвердить сохранение'));},60000);
      requests.set(id,{resolve,reject,timer});
      peer.postMessage({channel:'wedding-portal-v1',nonce,type:'save',id,payload},peerOrigin);
    });
  }
  function showError(){
    form.hidden=true;
    document.querySelectorAll('.review-note,.preview-bottom,.wishes-bottom .fine').forEach(element=>{element.hidden=true;});
    const card=document.createElement('div');card.className='portal-status';card.setAttribute('role','status');
    const copy=document.createElement('p');copy.textContent=key?'Не удалось загрузить вашу анкету. Проверьте соединение и попробуйте ещё раз.':'Для подтверждения участия откройте персональную ссылку, которую мы вам прислали.';
    card.append(copy);
    if(key){const button=document.createElement('button');button.type='button';button.className='button';button.textContent='Повторить загрузку';button.addEventListener('click',()=>location.reload());card.append(button);}
    document.querySelector('.form-area').prepend(card);
    return null;
  }
  window.weddingPortal=Object.freeze({context,save,showError});
  if(!/^[A-Za-z0-9_-]{12,24}$/.test(key)){rejectContext(new Error('Нужна персональная ссылка'));return;}
  const src=new URL(endpoint);src.searchParams.set('bridge','1');src.searchParams.set('key',key);src.searchParams.set('origin',location.origin);src.searchParams.set('nonce',nonce);
  frame=document.createElement('iframe');frame.src=src.href;frame.title='Связь с анкетой';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.style.cssText='position:fixed;left:-100px;top:-100px;width:1px;height:1px;border:0;pointer-events:none;opacity:0';
  contextTimer=setTimeout(()=>rejectContext(new Error('Не удалось загрузить анкету')),35000);
  document.body.append(frame);
})();
