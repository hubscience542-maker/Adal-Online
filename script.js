(function(){
  // highlight the current page in the menu
  var here=location.pathname.split('/').pop()||'index.html';
  document.querySelectorAll('nav a:not(.btn)').forEach(function(a){
    if(a.getAttribute('href')===here){a.style.fontWeight='700';a.style.textDecoration='underline';a.setAttribute('aria-current','page');}
  });
  // subject filter
  var chips=document.querySelectorAll('.chip'),cards=document.querySelectorAll('[data-levels]'),msg=document.getElementById('count-msg');
  chips.forEach(function(c){c.addEventListener('click',function(){
    chips.forEach(function(x){x.setAttribute('aria-pressed','false');});
    c.setAttribute('aria-pressed','true');
    var f=c.dataset.filter,n=0;
    cards.forEach(function(card){
      var show=f==='all'||card.dataset.levels.split(' ').indexOf(f)>-1;
      card.classList.toggle('hide',!show);if(show)n++;
    });
    if(msg)msg.textContent='Showing '+n+' entr'+(n===1?'y':'ies');
  });});
  // open a subject from a link like subjects.html#physics
  if(location.hash&&!/^#(login|signup)$/.test(location.hash)){var t=document.querySelector(location.hash);if(t){t.style.outline='4px solid #ffd84d';}}
  // count-up numbers
  var nums=document.querySelectorAll('.count');
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;io.unobserve(e.target);
      var el=e.target,end=+el.dataset.to,i=0;
      var t=setInterval(function(){i++;el.textContent=i;if(i>=end)clearInterval(t);},300);
    });});
    nums.forEach(function(n){n.textContent='0';io.observe(n);});
  }
})();

// forms: sent with Netlify Forms, then the learner is taken to a thank-you page
(function(){
  var params=new URLSearchParams(location.search),pre=params.get('subject'),ty=params.get('type');
  if(ty){document.querySelectorAll('input[name="School type"]').forEach(function(r){if(r.value===ty)r.checked=true;});}
  if(pre){document.querySelectorAll('input[name="Subjects"]').forEach(function(b){if(b.value===pre)b.checked=true;});}
  function h2(t,x){var e=document.createElement(t);e.textContent=x;return e;}
  document.querySelectorAll('form[data-mail]').forEach(function(form){
    var status=form.querySelector('.status');
    function say(t,err){status.textContent=t;status.className='status show'+(err?' err':'');}
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var chosen=form.querySelectorAll('input[name="Subjects"]:checked');
      if(form.querySelector('input[name="Subjects"]')&&!chosen.length){say('Please choose at least one subject.',true);return;}
      var sc=form.querySelector('input[name="Subjects chosen"]');
      if(sc)sc.value=Array.prototype.map.call(chosen,function(c){return c.value;}).join(', ');
      if(form.querySelector('.hp input').value)return;
      var fd=new FormData(form),body=new URLSearchParams(),lines=[],seen={};
      fd.forEach(function(v,k){body.append(k,v);if(k==='form-name'||k==='bot-field'||k==='Subjects chosen')return;seen[k]=seen[k]?seen[k]+', '+v:v;});
      Object.keys(seen).forEach(function(k){lines.push(k+': '+seen[k]);});
      var subject=form.dataset.mail,kind=form.dataset.kind||'contact';
      var to=(kind==='contact'||kind==='help')?(window.SCHOOL_CONTACT_EMAIL||'hubscience542@gmail.com'):(window.SCHOOL_EMAIL||'mahdiyussuf11@gmail.com');
      function wa(){
        var n=window.waNumber?window.waNumber():'';if(!n)return;
        var a=h2('a','Send these details on WhatsApp too');a.className='btn wa';a.target='_blank';a.rel='noopener';
        a.href='https://wa.me/'+n+'?text='+encodeURIComponent(subject+'\n'+lines.join('\n'));
        status.appendChild(document.createElement('br'));status.appendChild(a);
      }
      var btn=form.querySelector('button[type=submit]');btn.disabled=true;say('Sending...');
      var ctl=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(ctl)ctl.abort();},15000);
      fetch(form.getAttribute('action')||'/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString(),signal:ctl?ctl.signal:undefined})
        .then(function(r){
          if(!r.ok)throw new Error('http '+r.status);
          try{sessionStorage.setItem('adal_sent',JSON.stringify({kind:kind,subject:subject,lines:lines}));}catch(x){}
          location.href='thank-you.html?for='+encodeURIComponent(kind);
        })
        .catch(function(){
          say('We could not send this online. Your email app will open with your details ready: please press send. If it does not open, email '+to+'.',true);wa();
          location.href='mailto:'+to+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'));
        })
        .then(function(){clearTimeout(timer);btn.disabled=false;});
    });
  });
})();

// dropdown menus
(function(){
  var dds=document.querySelectorAll('nav .dd');
  function shut(d){d.classList.remove('open');d.querySelector('.dd-btn').setAttribute('aria-expanded','false');}
  dds.forEach(function(d){
    var b=d.querySelector(':scope>.dd-btn');
    b.addEventListener('click',function(e){
      e.stopPropagation();
      var open=!d.classList.contains('open');
      d.parentElement.querySelectorAll(':scope>.dd.open').forEach(function(x){if(x!==d)shut(x);});
      d.classList.toggle('open',open);b.setAttribute('aria-expanded',open);
    });
  });
  document.addEventListener('click',function(){dds.forEach(shut);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')dds.forEach(shut);});
})();

// login page: uses Netlify Identity
(function(){
  var box=document.getElementById('login');if(!box)return;
  var st=box.querySelector('.status'),inn=document.getElementById('login-in'),out=document.getElementById('login-out'),who=document.getElementById('who');
  function say(t,err){st.textContent=t;st.className='status show'+(err?' err':'');}
  function dest(u){var r=(u&&u.app_metadata&&u.app_metadata.roles)||[];return(r.indexOf('admin')>-1||r.indexOf('editor')>-1)?'/admin/':'dashboard.html';}
  function wait(cb){var n=0;(function t(){if(window.netlifyIdentity)return cb(window.netlifyIdentity);if(++n>40)return cb(null);setTimeout(t,150);})();}
  wait(function(id){
    if(!id){say('The login service is not available right now. Please try again later, or use "Can\'t log in? Ask us for help".',true);return;}
    function view(u){inn.hidden=!!u;out.hidden=!u;if(u)who.textContent=(u.user_metadata&&u.user_metadata.full_name)||u.email;}
    id.on('init',view);
    id.on('login',function(u){id.close();location.href=dest(u);});
    id.on('logout',function(){view(null);});
    id.on('error',function(){say('Something went wrong. Please check your details and try again.',true);});
    view(id.currentUser());
    document.getElementById('open-login').addEventListener('click',function(){id.open('login');});
    document.getElementById('logout').addEventListener('click',function(){id.logout();});
  });
})();

// login / sign up switcher
(function(){
  var sel=document.getElementById('mode');if(!sel)return;
  var P={login:document.getElementById('panel-login'),signup:document.getElementById('panel-signup')};
  function show(m){if(!P[m])m='login';sel.value=m;for(var k in P)P[k].hidden=(k!==m);}
  sel.addEventListener('change',function(){show(sel.value);history.replaceState(null,'','#'+sel.value);});
  function fromHash(){show(location.hash==='#signup'?'signup':'login');}
  window.addEventListener('hashchange',fromHash);fromHash();
})();

// mobile menu
(function(){
  var hd=document.querySelector('header'),bt=document.querySelector('.menu-toggle');if(!hd||!bt)return;
  function set(o){hd.classList.toggle('nav-open',o);bt.setAttribute('aria-expanded',o?'true':'false');bt.querySelector('.mt-label').textContent=o?'Close':'Menu';}
  bt.addEventListener('click',function(e){e.stopPropagation();set(!hd.classList.contains('nav-open'));});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false);});
  document.addEventListener('click',function(e){if(hd.classList.contains('nav-open')&&!hd.contains(e.target))set(false);});
  window.addEventListener('resize',function(){if(window.innerWidth>900)set(false);});
  hd.querySelectorAll('nav a').forEach(function(a){a.addEventListener('click',function(){set(false);});});
})();
