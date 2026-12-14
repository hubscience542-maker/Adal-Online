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

// enrolment and contact forms: send to the school email
(function(){
  var TO=window.SCHOOL_EMAIL||'mahdiyussuf11@gmail.com';
  var params=new URLSearchParams(location.search),pre=params.get('subject');
  var ty=params.get('type');
  if(ty){document.querySelectorAll('input[name="School type"]').forEach(function(r){if(r.value===ty)r.checked=true;});}
  if(pre){document.querySelectorAll('input[name="Subjects"]').forEach(function(b){if(b.value===pre)b.checked=true;});}
  function h2(t,x){var e=document.createElement(t);e.textContent=x;return e;}
  document.querySelectorAll('form[data-mail]').forEach(function(form){
    var status=form.querySelector('.status');
    function say(t,err){status.textContent=t;status.className='status show'+(err?' err':'');}
    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(form.querySelector('input[name="Subjects"]')&&!form.querySelector('input[name="Subjects"]:checked')){say('Please choose at least one subject.',true);return;}
      if(form.querySelector('.hp input').value)return;
      var data={},lines=[],fd=new FormData(form);
      fd.forEach(function(v,k){if(k==='_honey')return;data[k]=data[k]?data[k]+', '+v:v;});
      Object.keys(data).forEach(function(k){lines.push(k+': '+data[k]);});
      var subject=form.dataset.mail;
      var to=form.dataset.to==='contact'?(window.SCHOOL_CONTACT_EMAIL||'hubscience542@gmail.com'):TO;
      data._subject=subject;data._template='table';data._captcha='false';
      function wa(){
        var n=window.waNumber?window.waNumber():'';if(!n)return;
        var a=h2('a','Also send on WhatsApp');a.className='btn wa';a.target='_blank';a.rel='noopener';
        a.href='https://wa.me/'+n+'?text='+encodeURIComponent(subject+'\n'+lines.join('\n'));
        status.appendChild(document.createElement('br'));status.appendChild(a);
      }
      var btn=form.querySelector('button[type=submit]');btn.disabled=true;say('Sending...');
      fetch('https://formsubmit.co/ajax/'+to,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        .then(function(r){return r.json();})
        .then(function(d){
          if(d.success!=='true'&&d.success!==true)throw new Error('failed');
          form.reset();say('Thank you. We have received your details and will contact you soon.');wa();
        })
        .catch(function(){
          location.href='mailto:'+to+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'));
          say('Your email app should open with your details ready. Press send to finish. If it does not open, email us at '+to+'.',true);wa();
        })
        .then(function(){btn.disabled=false;});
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

// login page
(function(){
  var f=document.getElementById('login');if(!f)return;
  var st=f.querySelector('.status'),pw=f.querySelector('input[name=pwd]'),user=f.querySelector('input[name=log]');
  var caps=document.getElementById('caps'),sb=f.querySelector('.showpw'),btn=f.querySelector('button[type=submit]');
  function say(t,err){st.textContent=t;st.className='status show'+(err?' err':'');}
  var rem=document.getElementById('rem');
  try{var k=localStorage.getItem('school_user');if(k&&rem){user.value=k;rem.checked=true;}}catch(e){}
  sb.addEventListener('click',function(){var h=pw.type==='password';pw.type=h?'text':'password';sb.textContent=h?'Hide':'Show';});
  pw.addEventListener('keyup',function(e){caps.style.display=(e.getModifierState&&e.getModifierState('CapsLock'))?'block':'none';});
  if(/login=failed/.test(location.search))say('Wrong email, username or password. Please try again.',true);
  f.addEventListener('submit',function(e){
    if(!user.value.trim()||!pw.value){e.preventDefault();say('Please enter your email or username and your password.',true);(user.value.trim()?pw:user).focus();return;}
    try{if(rem&&rem.checked)localStorage.setItem('school_user',user.value.trim());else localStorage.removeItem('school_user');}catch(e){}
    btn.textContent='Signing in...';btn.disabled=true;say('Signing you in...');
  });
  window.addEventListener('pageshow',function(){btn.textContent='Log in';btn.disabled=false;});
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
