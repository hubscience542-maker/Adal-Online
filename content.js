// Loads editable content from /content/*.json (managed in /admin), then starts script.js
(function(){
  window.waNumber=function(){var n=String(window.SCHOOL_WHATSAPP||'').replace(/\D/g,'');if(/^0\d{9}$/.test(n))n='254'+n.slice(1);return(n.length>=10&&!/0{9}$/.test(n))?n:'';};
  function get(n){var dir=({subjects:1,courses:1,updates:1,pastpapers:1})[n]?'data/':'content/';return fetch(dir+n+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return null;});}
  function h(t,x,a){var e=document.createElement(t);if(x!=null)e.textContent=x;for(var k in(a||{}))e.setAttribute(k,a[k]);return e;}
  function q(s){return document.querySelector(s);}
  function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
  function slug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  function safe(u){return /^(https?:\/\/|\/|mailto:)/i.test(u||'')?u:'';}
  function pic(src,alt){var s=safe(src);return s?h('img',null,{src:s,alt:alt||'','class':'thumb',loading:'lazy'}):null;}
  var L={cambridge:{label:'Cambridge IGCSE',short:'Cambridge'},edexcel:{label:'Edexcel IGCSE',short:'Edexcel'},gcse:{label:'GCSE',short:'GCSE'}};
  function enrol(s,l){return 'enrol.html?subject='+encodeURIComponent(s.title)+(l?'&type='+encodeURIComponent(L[l].label):'');}

  // Sorts newest on top: by date if provided, otherwise reverses list order so newest entries appear first
  function latestFirst(arr){
    return arr.map(function(item,idx){return {item:item,idx:idx};}).sort(function(a,b){
      var da=String(a.item.date||''),db=String(b.item.date||'');
      if(da&&db&&da!==db)return db.localeCompare(da);
      if(da&&!db)return -1;
      if(!da&&db)return 1;
      return b.idx-a.idx;
    }).map(function(x){return x.item;});
  }

  function fmtDate(dStr){
    if(!dStr)return '';
    var d=new Date(dStr);
    return isNaN(d)?dStr:d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  }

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

  // One reusable "prose sheet" entry: label badges, date, title and full text (no boxes, no buttons)
  function prose(o){
    var a=h('article',null,{'class':'prose-entry card-plain'});
    if(o.id)a.id=o.id;
    if(o.levels)a.setAttribute('data-levels',o.levels.join(' '));
    if(o.cat)a.setAttribute('data-cat',o.cat);
    var im=pic(o.image,o.title);if(im)a.appendChild(im);
    var meta=h('div',null,{'class':'prose-meta'});
    if(o.status)meta.appendChild(h('span',o.status,{'class':'prose-badge status '+o.status.toLowerCase()}));
    meta.appendChild(h('span',o.cat||'Article',{'class':'prose-badge'}));
    (o.tags||[]).forEach(function(t){meta.appendChild(h('span',t,{'class':'prose-tag'}));});
    var dt=fmtDate(o.date);if(dt)meta.appendChild(h('span',dt,{'class':'prose-date'}));
    a.appendChild(meta);
    a.appendChild(h('h3',o.title,{'class':'prose-title'}));
    var b=h('div',null,{'class':'prose-body'});
    if(o.html)b.innerHTML=o.html;else b.textContent=o.text||'';
    a.appendChild(b);
    if(o.extra)a.appendChild(h('p',o.extra,{'class':'meta'}));
    if(o.link)a.appendChild(h('a',o.linkText,{'class':'more',href:o.link,target:'_blank',rel:'noopener'}));
    return a;
  }
  function lvTags(lv,first){var t=first?[first]:[];(lv||[]).forEach(function(l){if(L[l])t.push(L[l].short);});return t;}

  function subjects(subs){
    subs.forEach(function(s){s.levels=s.levels||[];s.anchor=slug(s.title);});
    var sorted=latestFirst(subs);
    var offered=sorted.filter(function(s){return s.offered!==false;});
    var g=q('#subject-grid');
    if(g){
      g.classList.add('prose-sheet');g.textContent='';
      sorted.forEach(function(s){g.appendChild(prose({id:s.anchor,levels:s.levels,cat:s.category||'Article',tags:lvTags(s.levels),date:s.date,title:s.title,image:s.image,html:s.body_html,text:s.description}));});
      if(!sorted.length)g.appendChild(h('p','No entries have been added yet.'));
      var m=q('#count-msg');if(m)m.textContent='Showing '+sorted.length+' entr'+(sorted.length===1?'y':'ies');
    }
    var hg=q('#home-subjects');
    if(hg){hg.textContent='';offered.forEach(function(s){var c=h('div',null,{'class':'card'});c.appendChild(h('h3',s.title));c.appendChild(h('p',s.excerpt||s.description||''));c.appendChild(h('a','Read more',{'class':'more',href:'subjects.html#'+s.anchor}));hg.appendChild(c);});}
    qa('fieldset[data-subjects]').forEach(function(f){
      qa('fieldset[data-subjects] .opt').forEach(function(o){o.remove();});
      offered.forEach(function(s){var l=h('label',null,{'class':'opt'});var i=h('input',null,{type:'checkbox',name:'Subjects',value:s.title});l.appendChild(i);l.appendChild(document.createTextNode(' '+s.title));f.appendChild(l);});});
    var dd=q('nav>.dd');
    if(dd){
      var bt=function(t){return h('button',t,{'class':'dd-btn',type:'button','aria-expanded':'false'});};
      var grp=function(l){var li=h('li',null,{'class':'dd sub'}),ul=h('ul',null,{'class':'menu'});
        offered.filter(function(s){return s.levels.indexOf(l)>-1;}).forEach(function(s){var x=h('li');x.appendChild(h('a',s.title,{href:enrol(s,l)}));ul.appendChild(x);});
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
    var open=q('#course-open'),inc=q('#course-incoming');
    if(!open&&!inc)return;
    var sorted=latestFirst(items),o=[],n=[];
    sorted.forEach(function(x){(x.status==='Incoming'?n:o).push(x);});
    function fill(box,list,empty){
      if(!box)return;box.classList.add('prose-sheet');box.textContent='';
      list.forEach(function(x){
        var tags=lvTags(x.levels,x.subject);
        if(x.status==='Incoming'&&x.start_date)tags.unshift('Starts '+fmtDate(x.start_date));
        box.appendChild(prose({levels:x.levels||[],cat:x.category||'Article',status:x.status==='Incoming'?'Incoming':'Open',tags:tags,date:x.date,title:x.title,image:x.image,html:x.body_html,text:x.description,extra:x.details}));
      });
      if(!list.length)box.appendChild(h('p',empty,{'class':'note'}));
    }
    fill(open,o,'No courses are open for enrolment at the moment.');
    fill(inc,n,'No incoming courses have been announced yet.');
    var m=q('#count-msg');if(m)m.textContent='Showing '+sorted.length+' entr'+(sorted.length===1?'y':'ies');
  }

  function updates(items){
    var g=q('#update-grid');if(!g)return;
    g.classList.add('prose-sheet');g.textContent='';
    var sorted=latestFirst(items);
    sorted.forEach(function(p){
      var u=safe(p.file)||safe(p.link);
      g.appendChild(prose({cat:p.category||p.type||'Article',tags:p.author?[p.author]:[],date:p.date,title:p.title,image:p.image,html:p.body_html,text:p.summary,link:u,linkText:safe(p.file)?'Download document':'Read full document'}));
    });
    if(!sorted.length)g.appendChild(h('p','No updates have been posted yet. Please check again soon.'));
    var tabs=qa('.tab'),msg=q('#update-count');
    function apply(cat){
      var n=0;qa('#update-grid .prose-entry').forEach(function(e){var ok=cat==='all'||e.dataset.cat===cat;e.classList.toggle('hide',!ok);if(ok)n++;});
      if(msg)msg.textContent=sorted.length?'Showing '+n+' entr'+(n===1?'y':'ies'):'';
    }
    tabs.forEach(function(t){t.addEventListener('click',function(){tabs.forEach(function(x){x.setAttribute('aria-pressed','false');});t.setAttribute('aria-pressed','true');apply(t.dataset.cat);});});
    apply('all');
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
