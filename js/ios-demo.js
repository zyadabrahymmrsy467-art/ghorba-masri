(function(){
try{
var ua=navigator.userAgent||"";
var q=/[?&]iosdemo/.test(location.search);
var ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
var safari=ios&&/Safari/.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
var standalone=window.navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);
var seen=false;try{seen=localStorage.getItem("gm_ios_hint")==="1";}catch(e){}
if(!q&&(!safari||standalone||seen))return;
var el=document.getElementById("gmIos");if(!el)return;
var en=false;try{en=localStorage.getItem("gm_lang")==="en";}catch(e){}
el.setAttribute("dir",en?"ltr":"rtl");
var shareSvg='<svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>';
var T=en?{t:"Install Ghorba Masri on your iPhone",a:"Tap the Share button (the square with an arrow pointing up) ",b:"Choose Add to Home Screen",c:"Tap Add"}:
{t:"\u062b\u0628\u0651\u062a \u063a\u0631\u0628\u0629 \u0645\u0635\u0631\u064a \u0639\u0644\u0649 \u0627\u0644\u0622\u064a\u0641\u0648\u0646",a:"اضغط زر المشاركة (المربع اللي فيه سهم لفوق) ",b:"\u0627\u062e\u062a\u0627\u0631 \u00ab\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u00bb",c:"\u0627\u0636\u063a\u0637 \u00ab\u0625\u0636\u0627\u0641\u0629\u00bb"};
el.innerHTML='<div class="gi-top"><div class="gi-t">'+T.t+'</div><button class="gi-x" type="button" aria-label="Close">\u00d7</button></div><ol><li><b>1</b><span>'+T.a+shareSvg+'</span></li><li><b>2</b><span>'+T.b+'</span></li><li><b>3</b><span>'+T.c+'</span></li></ol>';
el.querySelector(".gi-x").onclick=function(){el.hidden=true;try{localStorage.setItem("gm_ios_hint","1");}catch(e){}};
function show(){var sp=document.getElementById("gmSplash"),w=document.getElementById("gmWelcome");
if(sp||(w&&!w.hidden)){setTimeout(show,1500);return;}el.hidden=false;try{localStorage.setItem("gm_ios_hint","1");}catch(e){}}
setTimeout(show,3500);
}catch(e){}
})();