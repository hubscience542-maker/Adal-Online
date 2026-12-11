// Loads editable content from /content/*.json (managed in /admin), then starts script.js
(function(){
  function get(n){return fetch('content/'+n+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return null;});}
  function h(t,x,a){var e=document.createElement(t);if(x!=null)e.textContent=x;for(var k in(a||{}))e.setAttribute(k,a[k]);return e;}
  function q(s){return document.querySelector(s);}
  function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
  function slug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  var L={cambridge:{label:'Cambridge IGCSE',short:'Cambridge'},edexcel:{label:'Edexcel IGCSE',short:'Edexcel'},gcse:{label:'GCSE',short:'GCSE'}};
  function enrol(s,l){return 'enrol.html?subject='+encodeURIComponent(s.title)+(l?'&type='+encodeURIComponent(L[l].label):'');}

  function site(d){
    window.SCHOOL_EMAIL=d.email||undefined;
    var n=d.school_name;
    if(n){document.title=document.title.replace('Your School Name',n);
      qa('.logo,footer strong,.fgrid>div:last-child').forEach(function(e){e.textContent=e.textContent.replace('Your School Name',n);});}
    if(d.email)qa('[data-email]').forEach(function(a){a.href='mailto:'+d.email;a.textContent=d.email;});
    if(d.phone)qa('[data-phone]').forEach(function(a){a.href='tel:'+d.phone.replace(/[^+\d]/g,'');a.textContent=d.phone;});
    var b=q('[data-teacher-bio]');
    if(b&&d.teacher_bio){b.textContent='';d.teacher_bio.split(/\n\s*\n/).forEach(function(p){if(p.trim())b.appendChild(h('p',p.trim()));});}
    var t=q('[data-teacher-title]');if(t&&d.teacher_name)t.textContent='Meet '+d.teacher_name;
    var p=q('[data-teacher-photo]');
    if(p&&d.teacher_photo){p.textContent='';p.style.padding='0';var i=h('img',null,{src:d.teacher_photo,alt:d.teacher_name||'Teacher'});i.style.cssText='width:100%;height:100%;object-fit:cover';p.appendChild(i);}
    var hs=q('#highlights'),hl=q('#home-highlights');
    if(hs&&hl&&d.highlights&&d.highlights.length){
      hs.style.display='';hl.textContent='';
      d.highlights.forEach(function(item){var c=h('div',null,{'class':'card'});c.appendChild(h('h3',item.title));c.appendChild(h('p',item.description));hl.appendChild(c);});
    }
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
      m.appendChild(ig);m.appendChild(grp('gcse'));dd.textContent='';dd.appendChild(bt('Courses'));dd.appendChild(m);
    }
  }

  function timetable(rows){
    var tb=q('#timetable-body');if(!tb)return;tb.textContent='';
    rows.forEach(function(r){var tr=h('tr');[r.subject,r.day,r.time].forEach(function(v){tr.appendChild(h('td',v));});tb.appendChild(tr);});
  }
  function faq(items){
    var w=q('#faq .wrap');if(!w)return;
    qa('#faq details').forEach(function(x){x.remove();});
    items.forEach(function(f){var d=h('details');d.appendChild(h('summary',f.question));d.appendChild(h('p',f.answer));w.appendChild(d);});
  }
  function news(items){
    var ns=q('#news'),ng=q('#home-news');if(!ns||!ng)return;
    if(!items||!items.length){ns.style.display='none';return;}
    ns.style.display='';ng.textContent='';
    items.forEach(function(n){
      var c=h('article',null,{'class':'card'});
      if(n.image){var img=h('img',null,{src:n.image,alt:n.title||''});img.style.cssText='width:100%;height:180px;object-fit:cover;border-radius:8px;margin-bottom:12px';c.appendChild(img);}
      if(n.date){var dt=new Date(n.date);if(!isNaN(dt))c.appendChild(h('small',dt.toLocaleDateString(),{style:'color:var(--ink2);display:block;margin-bottom:4px'}));}
      c.appendChild(h('h3',n.title));
      if(n.summary)c.appendChild(h('p',n.summary));
      ng.appendChild(c);
    });
  }

  Promise.all([get('site'),get('subjects'),get('timetable'),get('faq'),get('news')]).then(function(d){
    try{
      if(d[0])site(d[0]);
      if(d[1]&&d[1].items)subjects(d[1].items);
      if(d[2]&&d[2].items)timetable(d[2].items);
      if(d[3]&&d[3].items)faq(d[3].items);
      if(d[4]&&d[4].items)news(d[4].items);
    }catch(e){console.error('Content error',e);}
    var s=document.createElement('script');s.src='script.js';document.body.appendChild(s);
  });
})();