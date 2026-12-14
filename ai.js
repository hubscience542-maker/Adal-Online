// Ask AI page: chat interface, with a website-search fallback when the AI service is offline
(function(){
  var form=document.getElementById('ask');if(!form)return;
  var box=document.getElementById('msgs'),input=document.getElementById('q'),send=form.querySelector('button[type=submit]');
  var statusEl=document.getElementById('ai-status'),KEY='adal_chat_v1',hist=[],busy=false,docs=null;
  var GREETING='Hello, I am the Adal Online assistant. How may I help you today?';
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}

  // ---- safe text formatting (bold, links, bullet and numbered lists)
  function inline(p,text){
    var re=/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g,last=0,m;
    while((m=re.exec(text))){
      if(m.index>last)p.appendChild(document.createTextNode(text.slice(last,m.index)));
      var t=m[0];
      if(t.indexOf('**')===0)p.appendChild(el('strong',null,t.slice(2,-2)));
      else{var a=el('a',null,t);a.href=t;a.target='_blank';a.rel='noopener';p.appendChild(a);}
      last=m.index+t.length;
    }
    if(last<text.length)p.appendChild(document.createTextNode(text.slice(last)));
  }
  function format(text){
    var wrap=el('div','fmt'),list=null,ordered=false;
    String(text).split('\n').forEach(function(raw){
      var line=raw.replace(/\s+$/,''),ul=line.match(/^\s*[-*\u2022]\s+(.*)$/),ol=line.match(/^\s*\d+[.)]\s+(.*)$/);
      if(ul||ol){var want=!!ol;if(!list||ordered!==want){list=el(want?'ol':'ul');ordered=want;wrap.appendChild(list);}var li=el('li');inline(li,(ul||ol)[1]);list.appendChild(li);return;}
      list=null;if(!line.trim())return;
      var p=el('p');inline(p,line.replace(/^#{1,6}\s*/,''));wrap.appendChild(p);
    });
    return wrap;
  }
  function add(role,text,extra){
    var me=role==='user',row=el('div','msg '+(me?'me':'ai')),b=el('div','bub '+(me?'me':'ai'));
    if(me)b.textContent=text;else b.appendChild(format(text));
    row.appendChild(b);
    if(!me){
      var c=el('button','copy','Copy');c.type='button';
      c.addEventListener('click',function(){var ok=function(){c.textContent='Copied';setTimeout(function(){c.textContent='Copy';},1500);};if(navigator.clipboard)navigator.clipboard.writeText(text).then(ok,function(){});else ok();});
      row.appendChild(c);
      if(extra&&extra.sources&&extra.sources.length){
        var so=el('div','sources');so.appendChild(document.createTextNode('Sources: '));
        extra.sources.forEach(function(s,i){if(!/^https?:\/\//.test(s.url))return;if(i)so.appendChild(document.createTextNode(' \u00b7 '));var a=el('a',null,(s.title||s.url).slice(0,48));a.href=s.url;a.target='_blank';a.rel='noopener';so.appendChild(a);});
        row.appendChild(so);
      }else if(extra&&extra.web===false){row.appendChild(el('div','sources','Web search was unavailable, so this answer uses the assistant\u2019s built-in knowledge.'));}
    }
    box.appendChild(row);box.scrollTop=box.scrollHeight;return row;
  }
  function typing(){var r=el('div','msg ai'),b=el('div','bub ai typing');for(var i=0;i<3;i++)b.appendChild(el('span','dot'));r.appendChild(b);box.appendChild(r);box.scrollTop=box.scrollHeight;return r;}
  function setStatus(on,extra){
    statusEl.textContent=on?'AI assistant online. It uses our website and general knowledge.':'AI assistant offline'+(extra?' ('+extra+')':'')+'. Answers come from our website and Wikipedia.';
    statusEl.className='ai-status '+(on?'on':'off');
  }
  function hint(status,code){var c=code||status;return c===401?'API key rejected':c===429?'out of credit or busy':c==='no_key'?'API key missing':(c===502||c===504||c===500||!c)?'the AI service did not respond in time':'error '+c;}
  function save(){try{sessionStorage.setItem(KEY,JSON.stringify(hist.slice(-20)));}catch(e){}}
  function restore(){try{var s=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(s.length){box.textContent='';s.forEach(function(m){hist.push(m);add(m.role,m.content,m);});}}catch(e){}}

  // ---- offline helper: answers from our own content, then Wikipedia, then trusted study sites
  var LV={cambridge:'Cambridge IGCSE',edexcel:'Edexcel IGCSE',gcse:'GCSE'};
  function lv(a){return (a||[]).map(function(x){return LV[x]||x;}).join(', ');}
  function J(p){return fetch(p,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
  var raw=null;
  function loadRaw(){
    if(raw)return Promise.resolve(raw);
    return Promise.all([J('data/subjects.json'),J('data/courses.json'),J('data/updates.json'),J('data/pastpapers.json'),J('content/faq.json'),J('content/site.json')]).then(function(r){
      raw={subjects:(r[0]&&r[0].items)||[],courses:(r[1]&&r[1].items)||[],updates:(r[2]&&r[2].items)||[],papers:(r[3]&&r[3].items)||[],faq:(r[4]&&r[4].items)||[],site:r[5]||{}};
      return raw;
    });
  }
  function studyLinks(t){
    var q=encodeURIComponent(t);
    return '\n\nMore study resources:\n- Oak National Academy: https://www.google.com/search?q='+q+'+site%3Athenational.academy\n- CCEA: https://www.google.com/search?q='+q+'+site%3Accea.org.uk\n- BBC Bitesize: https://www.google.com/search?q='+q+'+site%3Abbc.co.uk%2Fbitesize';
  }
  function localSite(q,R){
    var s=q.toLowerCase(),site=R.site||{},out;
    var realPhone=site.phone&&!/0{9}$/.test(String(site.phone).replace(/\D/g,''));
    if(/\b(contact|e-?mail|phone|call you|whatsapp|reach you)\b/.test(s))
      return 'From our website:\nYou can reach us at '+(site.contact_email||site.email||'the Contact page')+(realPhone?' or on '+site.phone:'')+'. The Contact page also has a message form.';
    if(/\b(price|fees?|cost|how much|payment|pay)\b/.test(s))
      return 'From our website:\nFees are not listed on the website. Please send us a message on the Contact page and we will advise you.';
    if(/\b(enrol|enroll|register|sign ?up|join|apply|create (an )?account)\b/.test(s))
      return 'From our website:\n1. Open the Account menu and choose Sign up free, or open the Courses menu and choose a subject.\n2. Fill in the form with the learner\'s details.\n3. Our team reviews it, sets up the account and contacts you with the login details.';
    if(/\b(log ?in|password|my account)\b/.test(s))
      return 'From our website:\nOpen the Account menu and choose Log in. Use the email and password for your learner account. If you cannot get in, use "Can\'t log in? Ask us for help" on the Account page.';
    if(/\bcalculator\b/.test(s))
      return 'From our website:\nA scientific calculator is available from the Calculator button at the bottom of the Subjects, Courses and Past Papers pages, and as its own page in the menu.';
    if(/\b(past papers?|exam papers?|mark schemes?)\b/.test(s)){
      var p=R.papers.slice(0,5);
      return 'From our website:\nThe Past Papers page lets you filter papers by qualification, subject and year.'+(p.length?'\nLatest papers:\n'+p.map(function(x){return '- '+x.year+' '+(x.subject||'')+' '+(x.title||'')+' ('+lv([x.qualification])+')';}).join('\n'):'\nNo papers have been added yet, but more are coming soon.');
    }
    if(/\b(updates?|news|announce\w*|reports?|insights?|articles?)\b/.test(s)){
      var u=R.updates.slice(0,3);
      return 'From our website:\n'+(u.length?'Latest updates:\n'+u.map(function(x){return '- '+(x.date||'')+' '+x.title+(x.category?' ('+x.category+')':'');}).join('\n'):'No updates have been posted yet.')+'\nSee the Updates page for everything.';
    }
    if(/\b(courses?|subjects?|offer|teach|classes|lessons)\b/.test(s)){
      var c=R.courses.map(function(x){return '- '+x.title+' ['+(x.status||'Open')+'] ('+lv(x.levels)+')';});
      var sb=R.subjects.filter(function(x){return x.offered!==false;}).map(function(x){return x.title;});
      return 'From our website:\n'+(sb.length?'Subjects: '+sb.join(', ')+'.\n':'')+(c.length?'Courses:\n'+c.join('\n'):'')+'\nWe teach Cambridge IGCSE, Edexcel IGCSE and GCSE.';
    }
    var qw=s.replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(function(w){return w.length>3;}),best=null,bs=0;
    R.faq.forEach(function(f){var t=(f.question+' '+f.answer).toLowerCase(),n=0;qw.forEach(function(w){if(t.indexOf(w)>-1)n++;});if(n>bs){bs=n;best=f;}});
    if(best&&bs>=2)return 'From our website:\n'+best.question+'\n'+best.answer;
    return null;
  }
  function topic(q){
    return q.replace(/[?!.,]/g,' ').replace(/^\s*(please\s+)?(can you\s+)?(tell me|explain|describe|define|what is|what are|what's|who is|who was|who are|where is|how does|how do|why is|why do|give me|show me)\s+(about\s+)?/i,'')
      .replace(/\b(simply|briefly|in detail|please)\b/ig,'').replace(/^\s*(a|an|the)\s+/i,'').replace(/\s+/g,' ').trim();
  }
  function wiki(q){
    var t=topic(q);if(t.length<2)return Promise.resolve(null);
    return fetch('https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch='+encodeURIComponent(t)+'&srlimit=1&format=json&origin=*')
      .then(function(r){return r.json();})
      .then(function(d){
        var hit=d.query&&d.query.search&&d.query.search[0];if(!hit)return null;
        return fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(hit.title.replace(/ /g,'_'))).then(function(r){return r.json();}).then(function(x){
          if(!x||!x.extract||x.type==='disambiguation')return null;
          var ex=x.extract;if(ex.length>700)ex=ex.slice(0,700).replace(/\s+\S*$/,'')+'...';
          return {title:x.title,text:ex,url:(x.content_urls&&x.content_urls.desktop&&x.content_urls.desktop.page)||''};
        });
      }).catch(function(){return null;});
  }
  function local(q){
    return loadRaw().then(function(R){
      var a=localSite(q,R);if(a)return a;
      return wiki(q).then(function(w){
        var t=topic(q)||q;
        if(w)return 'From Wikipedia ('+w.title+'):\n'+w.text+(w.url?'\n\nRead more: '+w.url:'')+studyLinks(t);
        return 'I could not find a reliable answer to that on our website or on Wikipedia, and the AI assistant is not connected right now. These trusted study sites may help:'+studyLinks(t).replace('\n\nMore study resources:','');
      });
    });
  }

  // ---- asking
  function ask(text){
    text=text.trim();if(!text||busy)return;
    busy=true;send.disabled=true;add('user',text);hist.push({role:'user',content:text});input.value='';
    var wait=typing(),ctl=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(ctl)ctl.abort();},45000);
    fetch('/.netlify/functions/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist.slice(-8)}),signal:ctl?ctl.signal:undefined})
      .then(function(r){return r.json().catch(function(){return {};}).then(function(d){return {ok:r.ok,status:r.status,d:d};});})
      .then(function(x){
        if(x.ok&&x.d.answer){setStatus(true);return {ok:true,text:x.d.answer,sources:x.d.sources||[],web:x.d.web};}
        if(x.status===429||x.status===400)return {ok:false,text:x.d.error||'Please try again.'};
        setStatus(false,hint(x.status,x.d&&x.d.code));
        return local(text).then(function(a){return {ok:true,text:a};});
      })
      .catch(function(){setStatus(false);return local(text).then(function(a){return {ok:true,text:a};});})
      .then(function(res){
        clearTimeout(timer);if(wait.parentNode)wait.parentNode.removeChild(wait);
        add('assistant',res.text,res);
        if(res.ok){hist.push({role:'assistant',content:res.text,sources:res.sources,web:res.web});save();}else hist.pop();
        busy=false;send.disabled=false;input.focus();
      });
  }
  form.addEventListener('submit',function(e){e.preventDefault();ask(input.value);});
  input.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(input.value);}});
  document.querySelectorAll('[data-ask]').forEach(function(c){c.addEventListener('click',function(){ask(c.dataset.ask);});});
  document.getElementById('new-chat').addEventListener('click',function(){hist=[];try{sessionStorage.removeItem(KEY);}catch(e){}box.textContent='';var r=el('div','msg ai'),b=el('div','bub ai',GREETING);r.appendChild(b);box.appendChild(r);input.focus();});
  restore();
  fetch('/.netlify/functions/ask').then(function(r){return r.json();}).then(function(d){setStatus(!!d.configured,d.configured?'':'API key missing');}).catch(function(){setStatus(false);});
})();
