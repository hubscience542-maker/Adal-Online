// Loads editable content from /content/*.json (managed in /admin), then starts script.js
(function(){
  window.waNumber=function(){var n=String(window.SCHOOL_WHATSAPP||'').replace(/\D/g,'');if(/^0\d{9}$/.test(n))n='254'+n.slice(1);return(n.length>=10&&!/0{9}$/.test(n))?n:'';};
  function get(n){var dir=({subjects:1,courses:1,updates:1,pastpapers:1})[n]?'data/':'content/';return fetch(dir+n+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return null;});}
  function h(t,x,a){var e=document.createElement(t);if(x!=null)e.textContent=x;for(var k in(a||{}))e.setAttribute(k,a[k]);return e;}
  function q(s){return document.querySelector(s);}
  function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
  function slug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  function safe(u){return /^(https?:\/\/|\/|mailto:)/i.test(u||'')?u:'';}
  function normImg(u){u=String(u||'').trim();if(/^https?:\/\//i.test(u)||u.charAt(0)==='/')return u;if(/^(\.\/)?images\//i.test(u))return '/'+u.replace(/^\.\//,'');return '';}
  function pic(src,alt){var s=normImg(src);if(!s)return null;var i=h('img',null,{src:s,alt:alt||'','class':'thumb',loading:'lazy',decoding:'async'});i.addEventListener('error',function(){i.classList.add('broken');});return i;}
  function fixImgs(root){if(!root.querySelectorAll)return;Array.prototype.forEach.call(root.querySelectorAll('img'),function(i){var n=normImg(i.getAttribute('src'));if(n)i.setAttribute('src',n);i.addEventListener('error',function(){i.classList.add('broken');});});}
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
    window.SCHOOL_INTROS={maths_intro:d.maths_intro,chemistry_intro:d.chemistry_intro};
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
    if(o.data)for(var k in o.data)a.setAttribute('data-'+k,o.data[k]);
    var im=pic(o.image,o.title);if(im)a.appendChild(im);
    var meta=h('div',null,{'class':'prose-meta'});
    if(o.status)meta.appendChild(h('span',o.status,{'class':'prose-badge status '+o.status.toLowerCase()}));
    meta.appendChild(h('span',o.cat||'Article',{'class':'prose-badge'}));
    (o.tags||[]).forEach(function(t){meta.appendChild(h('span',t,{'class':'prose-tag'}));});
    var dt=fmtDate(o.date);if(dt)meta.appendChild(h('span',dt,{'class':'prose-date'}));
    a.appendChild(meta);
    a.appendChild(h('h3',o.title,{'class':'prose-title'}));
    var b=h('div',null,{'class':'prose-body'});
    if(o.html){b.innerHTML=o.html;fixImgs(b);}else b.textContent=o.text||'';
    a.appendChild(b);
    if(o.extra)a.appendChild(h('p',o.extra,{'class':'meta'}));
    if(o.link)a.appendChild(h('a',o.linkText,{'class':'more',href:o.link,target:'_blank',rel:'noopener'}));
    return a;
  }
  function lvTags(lv,first){var t=first?[first]:[];(lv||[]).forEach(function(l){if(L[l])t.push(L[l].short);});return t;}

  var SUBJECTS=[
    {name:'Mathematics',key:'maths_intro',intro:'Number, algebra, geometry, trigonometry and statistics. We rebuild the basics first, then work up to exam-style problems with every step shown.'},
    {name:'Chemistry',key:'chemistry_intro',intro:'Atoms, bonding, reactions and organic chemistry, taught one idea at a time, including the calculations that trip learners up.'}
  ];
  function intro(s){return (window.SCHOOL_INTROS&&window.SCHOOL_INTROS[s.key])||s.intro;}
  function plural(n){return n+' entr'+(n===1?'y':'ies');}

  // Works out which subject dropdown an entry belongs in, even if its "subject" field is missing
  function subjOf(s){
    var v=String(s.subject||s.branch||'').toLowerCase().trim(),t=(String(s.title||'')+' '+String(s.excerpt||'')).toLowerCase(),i,k;
    for(i=0;i<SUBJECTS.length;i++){k=SUBJECTS[i].name.toLowerCase();if(v&&(v===k||v.indexOf(k.slice(0,4))===0))return SUBJECTS[i].name;}
    if(!v){for(i=0;i<SUBJECTS.length;i++){if(t.indexOf(SUBJECTS[i].name.toLowerCase().slice(0,4))>-1)return SUBJECTS[i].name;}}
    return null;
  }
  function subjects(subs,failed){
    subs=subs||[];
    subs.forEach(function(s){s.levels=s.levels||[];s._sj=subjOf(s);});
    var box=q('#subject-branches');
    if(box){
      box.textContent='';var total=0;
      SUBJECTS.forEach(function(sj,i){
        var list=latestFirst(subs.filter(function(s){return s._sj===sj.name;}));total+=list.length;
        var d=h('details',null,{'class':'branch',id:slug(sj.name)});
        if(i===0)d.setAttribute('open','');
        var sm=h('summary');sm.appendChild(h('span',sj.name,{'class':'branch-title'}));sm.appendChild(h('span',plural(list.length),{'class':'branch-count'}));d.appendChild(sm);
        d.appendChild(h('p',intro(sj),{'class':'branch-intro'}));
        var sheet=h('div',null,{'class':'prose-sheet'});
        list.forEach(function(s){sheet.appendChild(prose({levels:s.levels,cat:s.category||'Article',tags:lvTags(s.levels),date:s.date,title:s.title,image:s.image,html:s.body_html,text:s.description}));});
        if(!list.length)sheet.appendChild(h('p',failed?'The entries could not be loaded just now. Please refresh the page.':'No entries yet. New '+sj.name+' entries will appear here.',{'class':'note'}));
        d.appendChild(sheet);box.appendChild(d);
      });
      var rest=latestFirst(subs.filter(function(s){return !s._sj;}));
      if(rest.length){
        total+=rest.length;
        var dm=h('details',null,{'class':'branch',id:'more-posts'}),sm2=h('summary');
        sm2.appendChild(h('span','More posts',{'class':'branch-title'}));sm2.appendChild(h('span',plural(rest.length),{'class':'branch-count'}));dm.appendChild(sm2);
        var sh2=h('div',null,{'class':'prose-sheet'});
        rest.forEach(function(s){sh2.appendChild(prose({levels:s.levels,cat:s.category||'Article',tags:lvTags(s.levels),date:s.date,title:s.title,image:s.image,html:s.body_html,text:s.description}));});
        dm.appendChild(sh2);box.appendChild(dm);
      }
      var m=q('#count-msg');if(m)m.textContent='Showing '+plural(total);
      if(location.hash){var t=q(location.hash);if(t&&t.tagName==='DETAILS')t.setAttribute('open','');}
    }
    var hg=q('#home-subjects');
    if(hg){hg.textContent='';SUBJECTS.forEach(function(sj){var c=h('div',null,{'class':'card'});c.appendChild(h('h3',sj.name));c.appendChild(h('p',intro(sj)));c.appendChild(h('a','Read more',{'class':'more',href:'subjects.html#'+slug(sj.name)}));hg.appendChild(c);});}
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
        var lv=x.levels||[],tags=lvTags(lv,x.subject);
        if(x.status==='Incoming'&&x.start_date)tags.unshift('Starts '+fmtDate(x.start_date));
        box.appendChild(prose({data:{q:lv.join(' '),s:x.subject||''},cat:x.category||'Article',status:x.status==='Incoming'?'Incoming':'Open',tags:tags,date:x.date,title:x.title,image:x.image,html:x.body_html,text:x.description,extra:x.details}));
      });
      if(!list.length)box.appendChild(h('p',empty,{'class':'note'}));
    }
    fill(open,o,'No courses are open for enrolment at the moment.');
    fill(inc,n,'No incoming courses have been announced yet.');
    var fq=q('#cf-q'),fs=q('#cf-s'),m=q('#count-msg');
    function apply(){
      var cnt=0;qa('#course-open .prose-entry, #course-incoming .prose-entry').forEach(function(e){
        var ok=(!fq||!fq.value||(e.dataset.q||'').split(' ').indexOf(fq.value)>-1)&&(!fs||!fs.value||e.dataset.s===fs.value);
        e.classList.toggle('hide',!ok);if(ok)cnt++;});
      if(m)m.textContent='Showing '+plural(cnt);
    }
    [fq,fs].forEach(function(s){if(s)s.addEventListener('change',apply);});
    apply();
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
      subjects(d[1]&&d[1].items,!(d[1]&&d[1].items));
      if(d[2]&&d[2].items)courses(d[2].items);
      if(d[3]&&d[3].items)updates(d[3].items);
      if(d[4]&&d[4].items)papers(d[4].items);
      if(d[5]&&d[5].items)faq(d[5].items);
    }catch(e){console.error('Content error',e);}
    var s=document.createElement('script');s.src='script.js';document.body.appendChild(s);
  });
})();
