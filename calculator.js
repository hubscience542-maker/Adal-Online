// Scientific calculator: full page (calculator.html) or floating widget (past papers page)
(function(){
  // ---- safe expression evaluator (no eval)
  function evaluate(src,deg,ans){
    var s=String(src).replace(/\u00d7/g,'*').replace(/\u00f7/g,'/').replace(/\u2212/g,'-').replace(/\u03c0/g,'pi').replace(/\u221a/g,'sqrt').replace(/\s+/g,''),i=0;
    function err(m){throw new Error(m||'Syntax error');}
    function peek(){return s.charAt(i);}
    function isStart(c){return c!==''&&/[0-9.(a-z]/.test(c);}
    function fact(n){if(n<0||n!==Math.floor(n)||n>170)err('Math error');var r=1;for(var k=2;k<=n;k++)r*=k;return r;}
    function snap(v){return Math.abs(v)<1e-12?0:v;}
    function fn(n,a){
      var r=deg?Math.PI/180:1;
      switch(n){
        case 'sin':return snap(Math.sin(a*r));
        case 'cos':return snap(Math.cos(a*r));
        case 'tan':if(Math.abs(Math.cos(a*r))<1e-12)err('Math error');return snap(Math.tan(a*r));
        case 'asin':return Math.asin(a)/r;
        case 'acos':return Math.acos(a)/r;
        case 'atan':return Math.atan(a)/r;
        case 'sqrt':return Math.sqrt(a);
        case 'ln':return Math.log(a);
        case 'log':return Math.log10(a);
        case 'abs':return Math.abs(a);
      }
      err();
    }
    function expr(){var v=term();for(;;){var c=peek();if(c==='+'){i++;v+=term();}else if(c==='-'){i++;v-=term();}else return v;}}
    function term(){var v=unary();for(;;){var c=peek();if(c==='*'){i++;v*=unary();}else if(c==='/'){i++;v/=unary();}else return v;}}
    function unary(){var c=peek();if(c==='-'){i++;return -unary();}if(c==='+'){i++;return unary();}return prod();}
    function prod(){var v=power();while(isStart(peek()))v*=power();return v;}
    function power(){var b=post();if(peek()==='^'){i++;return Math.pow(b,unary());}return b;}
    function post(){var v=prim();for(;;){var c=peek();if(c==='!'){i++;v=fact(v);}else if(c==='%'){i++;v=v/100;}else return v;}}
    function close(){if(peek()===')')i++;else if(i<s.length)err();}
    function prim(){
      var c=peek();
      if(c==='('){i++;var v=expr();close();return v;}
      var m=/^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/.exec(s.slice(i));
      if(m){i+=m[0].length;return parseFloat(m[0]);}
      m=/^[a-z]+/.exec(s.slice(i));
      if(m){
        var n=m[0];i+=n.length;
        if(n==='pi')return Math.PI;
        if(n==='e')return Math.E;
        if(n==='ans')return ans||0;
        if(peek()!=='(')err();
        i++;var a=expr();close();return fn(n,a);
      }
      err();
    }
    if(!s)return 0;
    var out=expr();
    if(i<s.length)err();
    if(!isFinite(out))err('Math error');
    return out;
  }
  function fmt(v){
    var r=+v.toPrecision(12),a=Math.abs(r);
    if(a!==0&&(a>=1e12||a<1e-7))return r.toExponential().replace('e+','E').replace('e','E');
    return String(r);
  }
  var api={evaluate:evaluate,format:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document==='undefined')return;
  window.AdalCalc=api;

  // ---- interface
  var KEYS=[
    ['sin','sin(','fn'],['cos','cos(','fn'],['tan','tan(','fn'],['ln','ln(','fn'],['log','log(','fn'],
    ['sin\u207b\u00b9','asin(','fn'],['cos\u207b\u00b9','acos(','fn'],['tan\u207b\u00b9','atan(','fn'],['\u221a','sqrt(','fn'],['x\u00b2','^2','fn'],
    ['(','(','fn'],[')',')','fn'],['x\u02b8','^','fn'],['\u03c0','pi','fn'],['e','e','fn'],
    ['7','7',''],['8','8',''],['9','9',''],['\u00f7','/','op'],['DEL','del','ac'],
    ['4','4',''],['5','5',''],['6','6',''],['\u00d7','*','op'],['AC','ac','ac'],
    ['1','1',''],['2','2',''],['3','3',''],['\u2212','-','op'],['Ans','ans','fn'],
    ['0','0',''],['.','.',''],['EXP','E','fn'],['+','+','op'],['=','=','eq']
  ];
  var SHOW={'*':'\u00d7','/':'\u00f7','-':'\u2212','pi':'\u03c0','asin(':'sin\u207b\u00b9(','acos(':'cos\u207b\u00b9(','atan(':'tan\u207b\u00b9(','sqrt(':'\u221a(','^2':'\u00b2','^':'^','E':'\u00d710^'};
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}

  function build(root){
    var tokens=[],deg=true,ans=0,done=false;
    var wrap=el('div','calc');wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Scientific calculator');
    var screen=el('div','calc-screen'),ex=el('div','calc-expr'),res=el('div','calc-res','0');
    res.setAttribute('aria-live','polite');screen.appendChild(ex);screen.appendChild(res);wrap.appendChild(screen);
    var bar=el('div','calc-bar'),mode=el('button','ck fn','DEG');mode.type='button';mode.style.minHeight='34px';mode.style.padding='6px 14px';
    bar.appendChild(el('span',null,'Angle mode:'));bar.appendChild(mode);wrap.appendChild(bar);
    var grid=el('div','calc-keys');wrap.appendChild(grid);root.appendChild(wrap);
    function show(){ex.textContent=tokens.map(function(t){return SHOW[t]||t;}).join('');}
    function setRes(t){res.textContent=t;}
    function press(k){
      if(k==='ac'){tokens=[];done=false;ex.textContent='';setRes('0');return;}
      if(k==='del'){if(done){tokens=[];done=false;}tokens.pop();show();return;}
      if(k==='='){
        try{var v=evaluate(tokens.join(''),deg,ans);ans=v;setRes(fmt(v));ex.textContent=tokens.map(function(t){return SHOW[t]||t;}).join('')+' =';done=true;}
        catch(e){setRes(e.message==='Math error'?'Math error':'Syntax error');done=false;}
        return;
      }
      if(done){
        var cont=(k==='+'||k==='-'||k==='*'||k==='/'||k==='^'||k==='^2'||k==='!'||k==='%');
        tokens=cont?['ans']:[];done=false;
      }
      tokens.push(k);show();
    }
    KEYS.forEach(function(k){
      var b=el('button','ck '+k[2],k[0]);b.type='button';b.setAttribute('data-k',k[1]);
      b.addEventListener('click',function(){press(k[1]);});grid.appendChild(b);
    });
    mode.addEventListener('click',function(){deg=!deg;mode.textContent=deg?'DEG':'RAD';});
    return {press:press,root:wrap};
  }
  var KEYMAP={'Enter':'=','=':'=','Backspace':'del','Delete':'ac'};
  function typed(e,calc){
    var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT'||(e.target&&e.target.isContentEditable))return false;
    if(e.ctrlKey||e.metaKey||e.altKey)return false;
    var k=e.key,m=KEYMAP[k];
    if(!m&&/^[0-9.+\-*\/^()%!]$/.test(k))m=k;
    if(!m&&k==='p')m='pi';
    if(!m&&k==='e')m='e';
    if(!m)return false;
    e.preventDefault();calc.press(m);return true;
  }

  var page=document.getElementById('calc-page');
  if(page){var c=build(page);document.addEventListener('keydown',function(e){typed(e,c);});return;}

  // floating widget
  var fab=el('button','btn calc-fab','Calculator');fab.type='button';fab.setAttribute('aria-expanded','false');
  var panel=null,calc=null;
  function openPanel(){
    if(!panel){
      panel=el('div','calc-panel');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Calculator');
      var head=el('div','calc-head'),title=el('b',null,'Calculator'),pop=el('button',null,'Pop out'),close=el('button',null,'Close');
      pop.type='button';close.type='button';head.appendChild(title);head.appendChild(pop);head.appendChild(close);panel.appendChild(head);
      calc=build(panel);document.body.appendChild(panel);
      close.addEventListener('click',closePanel);
      pop.addEventListener('click',function(){window.open('calculator.html','adal-calculator','width=400,height=720');closePanel();});
      var drag=false,dx=0,dy=0;
      head.addEventListener('pointerdown',function(e){if(e.target.tagName==='BUTTON')return;var r=panel.getBoundingClientRect();dx=e.clientX-r.left;dy=e.clientY-r.top;drag=true;head.setPointerCapture(e.pointerId);panel.style.right='auto';panel.style.bottom='auto';panel.style.left=r.left+'px';panel.style.top=r.top+'px';});
      head.addEventListener('pointermove',function(e){if(!drag)return;panel.style.left=Math.max(0,Math.min(window.innerWidth-panel.offsetWidth,e.clientX-dx))+'px';panel.style.top=Math.max(0,Math.min(window.innerHeight-60,e.clientY-dy))+'px';});
      head.addEventListener('pointerup',function(){drag=false;});
    }
    panel.hidden=false;fab.setAttribute('aria-expanded','true');
  }
  function closePanel(){if(panel)panel.hidden=true;fab.setAttribute('aria-expanded','false');}
  fab.addEventListener('click',function(){if(panel&&!panel.hidden)closePanel();else openPanel();});
  document.addEventListener('keydown',function(e){if(panel&&!panel.hidden){if(e.key==='Escape'){closePanel();return;}typed(e,calc);}});
  document.body.appendChild(fab);
})();
