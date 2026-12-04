const fs=require('fs');const s=fs.readFileSync('/tmp/repo/index.html','utf8');
function grab(name){let i=s.indexOf('const '+name+' =');if(i<0)i=s.indexOf('const '+name+'=');if(i<0)throw name;let j=s.indexOf('=',i)+1;while(s[j]!=='['&&s[j]!=='{')j++;let d=0,q=null;const st=j;for(;j<s.length;j++){const c=s[j];if(q){if(c==='\\')j++;else if(c===q)q=null;continue}if(c==="'"||c==='"'||c==='`'){q=c;continue}if(c==='['||c==='{')d++;if(c===']'||c==='}'){d--;if(d===0){j++;break}}}return eval('('+s.slice(st,j)+')');}
const out={};for(const n of['COUNTRIES','EGYPT_GOVERNORATES','JOB_FIELDS','HOUSING_KINDS','JOB_TYPES','METHODS','PCITIES','COUNTRY_CURRENCY','QT_RAW','QT_CITIES','CITY_ALIAS','F30_DATA','F30_STEPS','COUNTRY_GUIDES','SCAM_DATA','SCAM_SIGNS','CK_TEMPLATES'])out[n]=grab(n);
for(const n of['F30_DATE','SCAM_DATE','CK_NOTE']){let i=s.indexOf('const '+n+' =');if(i<0)i=s.indexOf('const '+n+'=');i=s.indexOf('=',i)+1;while(s[i]===' ')i++;const q=s[i];const j=s.indexOf(q,i+1);out[n]=s.slice(i+1,j);}
for(const n of['JL_EN','JL_LOCAL']){const m='const '+n+' = ';const i=s.indexOf(m)+m.length;const j=s.indexOf(';\n',i);const re=eval(s.slice(i,j));out[n]={src:re.source,flags:re.flags};}
fs.writeFileSync('assets/data.json',JSON.stringify(out));
const e=fs.readFileSync('/tmp/repo/i18n-en.js','utf8');const a=e.indexOf('var D={')+6;const b=e.indexOf('};',a)+1;
fs.writeFileSync('assets/i18n_en.json',JSON.stringify(eval('('+e.slice(a,b)+')')));
console.log(Object.keys(out).map(k=>k+':'+(Array.isArray(out[k])?out[k].length:Object.keys(out[k]).length)).join(' '));
