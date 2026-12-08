(function(){
var b=document.querySelector('[data-cite]');if(!b)return;
var m=document.querySelector('.pmsg');
function say(t){if(!m)return;m.textContent=t;setTimeout(function(){m.textContent='';},3000);}
b.addEventListener('click',function(){
  var h=document.querySelector('h1');
  var t=(h?h.textContent:document.title).replace(/\s+/g,' ').trim();
  var c=document.querySelector('link[rel=canonical]');
  var u=c?c.getAttribute('href'):location.href;
  var am=document.querySelector('.am');
  var d='',mm=am?am.textContent.match(/\u062a\u062d\u062f\u064a\u062b\s+([^\u00b7]+)/):null;
  if(mm)d=mm[1].trim();
  var s='\u0627\u0644\u0645\u0633\u062a\u0634\u0627\u0631 \u062e\u0627\u0644\u062f \u0639\u0628\u062f\u0627\u0644\u0646\u0627\u0635\u0631 \u2014 \u00ab'+t+'\u00bb \u2014 khaledlegal.surge.sh'+(d?' \u2014 \u0622\u062e\u0631 \u062a\u062d\u062f\u064a\u062b '+d:'')+' \u2014 '+u;
  function ok(){say('\u0646\u064f\u0633\u062e \u0627\u0644\u0627\u0642\u062a\u0628\u0627\u0633');}
  function bad(){say('\u0627\u0646\u0633\u062e \u0627\u0644\u0631\u0627\u0628\u0637 \u0645\u0646 \u0634\u0631\u064a\u0637 \u0627\u0644\u0639\u0646\u0648\u0627\u0646');}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s).then(ok,bad);return;}
  var a=document.createElement('textarea');a.value=s;a.setAttribute('readonly','');a.style.position='fixed';a.style.top='-1000px';
  document.body.appendChild(a);a.select();try{document.execCommand('copy');ok();}catch(e){bad();}document.body.removeChild(a);
});
})();