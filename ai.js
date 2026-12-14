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
    statusEl.textContent=on?'AI assistant online. It uses our website and general knowledge.':'AI assistant offline'+(extra?' ('+extra+')':'')+'. Answers come from our website only.';
    statusEl.className='ai-status '+(on?'on':'off');
  }
  function hint(status,code){var c=code||status;return c===401?'API key rejected':c===429?'out of credit or busy':c==='no_key'?'API key missing':(c===502||c===504||c===500||!c)?'the AI service did not respond in time':'error '+c;}
  function save(){try{sessionStorage.setItem(KEY,JSON.stringify(hist.slice(-20)));}catch(e){}}
  function restore(){try{var s=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(s.length){box.textContent='';s.forEach(function(m){hist.push(m);add(m.role,m.content,m);});}}catch(e){}}

  // ---- website search fallback
  var STOP={the:1,and:1,for:1,are:1,you:1,what:1,how:1,can:1,does:1,with:1,this:1,that:1,have:1,your:1,our:1,which:1,about:1,when:1,where:1,who:1,why:1,please:1,tell:1,give:1,show:1,any:1,from:1,there:1,latest:1,available:1};
  var LV={cambridge:'Cambridge IGCSE',edexcel:'Edexcel IGCSE',gcse:'GCSE'};
  function words(s){return String(s||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(function(w){return w.length>2&&!STOP[w];}).map(function(w){return w.length>3&&w.slice(-1)==='s'?w.slice(0,-1):w;});}
  function lv(a){return (a||[]).map(function(x){return LV[x]||x;}).join(', ');}
  function J(p){return fetch(p,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
  function T(p){return fetch(p).then(function(r){return r.ok?r.text():'';}).then(function(t){var m=t.match(/<main>([\s\S]*?)<\/main>/i);return (m?m[1]:t).replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();}).catch(function(){return '';});}
  function load(){
    if(docs)return Promise.resolve(docs);
    return Promise.all([J('data/subjects.json'),J('data/courses.json'),J('data/updates.json'),J('data/pastpapers.json'),J('content/faq.json'),J('content/site.json'),T('about.html'),T('index.html'),T('past-papers.html')]).then(function(r){
      var d=[];
      ((r[0]&&r[0].items)||[]).forEach(function(s){d.push({t:s.title,x:(s.excerpt||s.description||'')+' '+lv(s.levels),w:'Subjects page'});});
      ((r[1]&&r[1].items)||[]).forEach(function(c){d.push({t:c.title,x:(c.status||'Open')+' course. '+(c.excerpt||'')+' '+(c.details||'')+' '+lv(c.levels),w:'Courses page'});});
      ((r[2]&&r[2].items)||[]).forEach(function(u){d.push({t:u.title,x:(u.category||u.type||'')+' '+(u.date||'')+' '+(u.excerpt||u.summary||''),w:'Updates page'});});
      ((r[3]&&r[3].items)||[]).forEach(function(p){d.push({t:(p.year||'')+' '+(p.subject||'')+' '+(p.title||''),x:(LV[p.qualification]||'')+' '+(p.session||'')+' past paper',w:'Past Papers page'});});
      ((r[4]&&r[4].items)||[]).forEach(function(f){d.push({t:f.question,x:f.answer,w:'FAQ'});});
      if(r[5])d.push({t:'Contact details',x:'Email '+(r[5].contact_email||r[5].email||'')+(r[5].phone&&!/0{9}$/.test(String(r[5].phone).replace(/\D/g,''))?'. Phone '+r[5].phone:'')+'',k:'contact email phone reach message',w:'Contact page'});
      d.push({t:'How to enrol or sign up',x:'Open the Courses menu and choose a subject and qualification to reach the enrolment form. To create a free account, open the Account menu and choose Sign up free.',k:'enrol enrolment register join signup account',w:'Account page'});
      [['About page',r[6]],['Home page',r[7]],['Past Papers page',r[8]]].forEach(function(pg){
        (pg[1]||'').match(/[^.!?]+[.!?]?/g)||[];
        var sents=(pg[1]||'').match(/[^.!?]+[.!?]+/g)||[],buf='';
        sents.forEach(function(s){buf+=s;if(buf.length>260){d.push({t:pg[0],x:buf.trim(),w:pg[0]});buf='';}});
        if(buf.trim())d.push({t:pg[0],x:buf.trim(),w:pg[0]});
      });
      docs=d;return d;
    });
  }
  function local(q){
    return load().then(function(d){
      var qw=words(q);
      var scored=d.map(function(x){var t=x.t.toLowerCase(),b=(x.t+' '+x.x+' '+(x.k||'')).toLowerCase(),s=0;qw.forEach(function(w){if(t.indexOf(w)>-1)s+=3;if(b.indexOf(w)>-1)s+=1;});return {x:x,s:s};})
        .filter(function(o){return o.s>0;}).sort(function(a,b){return b.s-a.s;}).slice(0,3);
      if(!qw.length||!scored.length)return 'I could not find that on our website, and the AI assistant is offline at the moment, so I cannot answer general questions right now. Please try again later or use the Contact page.';
      var out='From our website:\n';
      scored.forEach(function(o){var txt=o.x.x.replace(/\s+/g,' ').trim();if(txt.length>240)txt=txt.slice(0,237).replace(/\s+\S*$/,'')+'...';out+='\n- **'+o.x.t.trim()+'**: '+txt+' ('+o.x.w+')';});
      return out;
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
