// Loads editable content from /content/*.json (managed in /admin), then starts script.js
(function(){
  window.waNumber=function(){var n=String(window.SCHOOL_WHATSAPP||'').replace(/\D/g,'');if(/^0\d{9}$/.test(n))n='254'+n.slice(1);return(n.length>=10&&!/0{9}$/.test(n))?n:'';};
  function get(n){return fetch('content/'+n+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return null;});}
  function h(t,x,a){var e=document.createElement(t);if(x!=null)e.textContent=x;for(var k in(a||{}))e.setAttribute(k,a[k]);return e;}
  function q(s){return document.querySelector(s);}
  function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
  function slug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  function safe(u){return /^(https?:\/\/|\/|mailto:)/i.test(u||'')?u:'';}
  function pic(src,alt){var s=safe(src);return s?h('img',null,{src:s,alt:alt||'','class':'thumb',loading:'lazy'}):null;}
  var L={cambridge:{label:'Cambridge IGCSE',short:'Cambridge'},edexcel:{label:'Edexcel IGCSE',short:'Edexcel'},gcse:{label:'GCSE',short:'GCSE'}};
  function enrol(s,l){return 'enrol.html?subject='+encodeURIComponent(s.title)+(l?'&type='+encodeURIComponent(L[l].label):'');}

  function site(d){
    window.SCHOOL_EMAIL=d.email||undefined;
    window.SCHOOL_CONTACT_EMAIL=d.contact_email||'hubscience542@gmail.com';
    window.SCHOOL_WHATSAPP=d.whatsapp||d.phone;
    qa('[data-wa]').forEach(function(a){var n=window.waNumber();if(n){a.href='https://wa.me/'+n;a.hidden=false;var k=a.closest('.card');if(k)k.hidden=false;}});
    var n=d.school_name;
    if(n&&n!=='Adal Online'){document.title=document.title.replace('Adal Online',n);
      qa('.logo span,footer strong,.fgrid>div:last-child').forEach(function(e){e.textContent=e.textContent.replace('Adal Online',n);});}
    var ce=window.SCHOOL_CONTACT_EMAIL;
    qa('[data-email]').forEach(function(a){a.href='mailto:'+ce;a.textContent=ce;});
    if(d.phone)qa('[data-phone]').forEach(function(a){a.href='tel:'+d.phone.replace(/[^+\d]/g,'');a.textContent=d.phone;});
    ['facebook','tiktok','youtube'].forEach(function(k){
      if(d[k]===undefined)return;
      qa('[data-social="'+k+'"]').forEach(function(a){var u=safe(d[k]);if(u)a.href=u;else a.hidden=true;});
    });
  }

  function subjects(subs){
    subs.forEach(function(s){s.slug=slug(s.title);s.levels=s.levels||[];});
    var g=q('#subject-grid');
    if(g){g.textContent='';subs.forEach(function(s){
      var a=h('article',null,{'class':'card',id:s.slug,'data-levels':s.levels.join(' ')});
      a.appendChild(h('h3',s.title));
      var ul=h('ul',null,{'class':'tags'});s.levels.forEach(function(l){if(L[l])ul.appendChild(h('li',L[l].short));});
      a.appendChild(ul);a.appendChild(h('p',s.description));a.appendChild(h('a','Enrol',{'class':'more',href:enrol(s)}));g.appendChild(a);});
      var m=q('#count-msg');if(m)m.textContent='Showing '+subs.length+' subject'+(subs.length===1?'':'s');}
    var hg=q('#home-subjects');
    if(hg){hg.textContent='';subs.forEach(function(s){var c=h('div',null,{'class':'card'});c.appendChild(h('h3',s.title));c.appendChild(h('p',s.description));c.appendChild(h('a','View course',{'class':'more',href:'subjects.html#'+s.slug}));hg.appendChild(c);});}
    qa('fieldset[data-subjects]').forEach(function(f){
      qa('fieldset[data-subjects] .opt').forEach(function(o){o.remove();});
      subs.forEach(function(s){var l=h('label',null,{'class':'opt'});var i=h('input',null,{type:'checkbox',name:'Subjects',value:s.title});l.appendChild(i);l.appendChild(document.createTextNode(' '+s.title));f.appendChild(l);});});
    var dd=q('nav>.dd');
    if(dd){
      var bt=function(t){return h('button',t,{'class':'dd-btn',type:'button','aria-expanded':'false'});};
      var grp=function(l){var li=h('li',null,{'class':'dd sub'}),ul=h('ul',null,{'class':'menu'});
        subs.filter(function(s){return s.levels.indexOf(l)>-1;}).forEach(function(s){var x=h('li');x.appendChild(h('a',s.title,{href:enrol(s,l)}));ul.appendChild(x);});
        li.appendChild(bt(L[l].short));li.appendChild(ul);return li;};
      var m=h('ul',null,{'class':'menu'}),ig=h('li',null,{'class':'dd sub'}),iu=h('ul',null,{'class':'menu'});
      iu.appendChild(grp('edexcel'));iu.appendChild(grp('cambridge'));ig.appendChild(bt('IGCSE'));ig.appendChild(iu);
      var all=h('li');all.appendChild(h('a','All courses',{href:'courses.html'}));m.appendChild(all);m.appendChild(ig);m.appendChild(grp('gcse'));dd.textContent='';dd.appendChild(bt('Courses'));dd.appendChild(m);
    }
  }

  function faq(items){
    var w=q('#faq .wrap');if(!w)return;
    qa('#faq details').forEach(function(x){x.remove();});
    items.forEach(function(f){var d=h('details');d.appendChild(h('summary',f.question));d.appendChild(h('p',f.answer));w.appendChild(d);});
  }

  function courses(items){
    var g=q('#course-grid');if(!g)return;g.textContent='';
    items.forEach(function(c){
      var lv=c.levels||[],a=h('article',null,{'class':'card','data-levels':lv.join(' ')}),im=pic(c.image,c.title);
      if(im)a.appendChild(im);
      a.appendChild(h('h3',c.title));
      var ul=h('ul',null,{'class':'tags'});lv.forEach(function(l){if(L[l])ul.appendChild(h('li',L[l].short));});a.appendChild(ul);
      a.appendChild(h('p',c.description));
      if(c.details)a.appendChild(h('p',c.details,{'class':'meta'}));
      a.appendChild(h('a','Enrol',{'class':'more',href:'enrol.html?subject='+encodeURIComponent(c.subject||c.title)+(lv.length===1&&L[lv[0]]?'&type='+encodeURIComponent(L[lv[0]].label):'')}));
      g.appendChild(a);});
    var m=q('#count-msg');if(m)m.textContent='Showing '+items.length+' course'+(items.length===1?'':'s');
    if(!items.length)g.appendChild(h('p','No courses have been added yet.'));
  }

  function updates(items){
    var g=q('#update-grid');if(!g)return;g.textContent='';
    items.slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''));}).forEach(function(p){
      var a=h('article',null,{'class':'card'}),im=pic(p.image,p.title);
      if(im)a.appendChild(im);
      if(p.type){var ul=h('ul',null,{'class':'tags'});ul.appendChild(h('li',p.type));a.appendChild(ul);}
      a.appendChild(h('h3',p.title));
      var meta=[];if(p.date){var d=new Date(p.date);if(!isNaN(d))meta.push(d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));}
      if(p.author)meta.push(p.author);
      if(meta.length)a.appendChild(h('p',meta.join(' | '),{'class':'meta'}));
      a.appendChild(h('p',p.summary));
      var u=safe(p.file)||safe(p.link);
      if(u)a.appendChild(h('a',safe(p.file)?'Download':'Read more',{'class':'more',href:u,target:'_blank',rel:'noopener'}));
      g.appendChild(a);});
    if(!items.length)g.appendChild(h('p','No updates have been posted yet. Please check again soon.'));
  }

  function papers(items){
    var g=q('#pp-grid');if(!g)return;
    var fq=q('#pp-q'),fs=q('#pp-s'),fy=q('#pp-y'),m=q('#count-msg');
    items=items.slice().sort(function(a,b){return (b.year||0)-(a.year||0);});
    var subs={},yrs={};items.forEach(function(p){if(p.subject)subs[p.subject]=1;if(p.year)yrs[p.year]=1;});
    Object.keys(subs).sort().forEach(function(s){fs.appendChild(h('option',s,{value:s}));});
    Object.keys(yrs).sort(function(a,b){return b-a;}).forEach(function(y){fy.appendChild(h('option',y,{value:y}));});
    g.textContent='';
    items.forEach(function(p){
      var a=h('article',null,{'class':'card','data-q':p.qualification||'','data-s':p.subject||'','data-y':String(p.year||'')});
      var ul=h('ul',null,{'class':'tags'});if(L[p.qualification])ul.appendChild(h('li',L[p.qualification].short));if(p.subject)ul.appendChild(h('li',p.subject));a.appendChild(ul);
      a.appendChild(h('h3',p.title||((p.subject||'Past paper')+' '+(p.year||''))));
      var meta=[p.year,p.session].filter(Boolean).join(' | ');if(meta)a.appendChild(h('p',meta,{'class':'meta'}));
      var row=h('p',null,{'class':'links'}),qp=safe(p.question_paper)||safe(p.link),ms=safe(p.mark_scheme);
      if(qp)row.appendChild(h('a','Question paper',{'class':'btn alt',href:qp,target:'_blank',rel:'noopener'}));
      if(ms)row.appendChild(h('a','Mark scheme',{'class':'btn alt',href:ms,target:'_blank',rel:'noopener'}));
      a.appendChild(row);g.appendChild(a);});
    function apply(){var n=0;qa('#pp-grid .card').forEach(function(c){var ok=(!fq.value||c.dataset.q===fq.value)&&(!fs.value||c.dataset.s===fs.value)&&(!fy.value||c.dataset.y===fy.value);c.classList.toggle('hide',!ok);if(ok)n++;});if(m)m.textContent=n?'Showing '+n+' paper'+(n===1?'':'s'):'No papers match your choices.';}
    [fq,fs,fy].forEach(function(s){s.addEventListener('change',apply);});
    if(!items.length){g.appendChild(h('p','Past papers will be added here very soon. Please check again shortly.'));if(m)m.textContent='';}else apply();
  }

  Promise.all([get('site'),get('subjects'),get('courses'),get('updates'),get('pastpapers'),get('faq')]).then(function(d){
    try{
      if(d[0])site(d[0]);
      if(d[1]&&d[1].items)subjects(d[1].items);
      if(d[2]&&d[2].items)courses(d[2].items);
      if(d[3]&&d[3].items)updates(d[3].items);
      if(d[4]&&d[4].items)papers(d[4].items);
      if(d[5]&&d[5].items)faq(d[5].items);
    }catch(e){console.error('Content error',e);}
    var s=document.createElement('script');s.src='script.js';document.body.appendChild(s);
  });
})();
