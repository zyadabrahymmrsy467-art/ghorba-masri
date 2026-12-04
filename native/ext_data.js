const fs=require('fs');const s=fs.readFileSync('/tmp/repo/index.html','utf8');
function grab(name){const m='const '+name+' =';const i=s.indexOf(m);if(i<0)throw name;let j=i+m.length;while(s[j]!=='['&&s[j]!=='{')j++;let d=0,q=null;const st=j;for(;j<s.length;j++){const c=s[j];if(q){if(c==='\\')j++;else if(c===q)q=null;continue}if(c==="'"||c==='"'||c==='`'){q=c;continue}if(c==='['||c==='{')d++;if(c===']'||c==='}'){d--;if(d===0){j++;break}}}return eval('('+s.slice(st,j)+')');}
const out={};for(const n of['COUNTRIES','EGYPT_GOVERNORATES','JOB_FIELDS','HOUSING_KINDS','JOB_TYPES','METHODS','PCITIES','COUNTRY_CURRENCY'])out[n]=grab(n);
fs.writeFileSync('assets/data.json',JSON.stringify(out));
const e=fs.readFileSync('/tmp/repo/i18n-en.js','utf8');const a=e.indexOf('var D={')+6;const b=e.indexOf('};',a)+1;
fs.writeFileSync('assets/i18n_en.json',JSON.stringify(eval('('+e.slice(a,b)+')')));
console.log(Object.keys(out).map(k=>k+':'+(Array.isArray(out[k])?out[k].length:Object.keys(out[k]).length)).join(' '));
