
/* =========================================================
   غربة مصري — ملف واحد متكامل يعمل محليًا 100%
   ========================================================= */

const EGYPT_GOVERNORATES = ["القاهرة","الجيزة","الإسكندرية","الدقهلية","الشرقية","القليوبية","المنوفية","الغربية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
const COUNTRIES = ["مصر","السعودية","الإمارات","الكويت","قطر","البحرين","عمان","الأردن","لبنان","سوريا","العراق","فلسطين","اليمن","السودان","ليبيا","تونس","الجزائر","المغرب","موريتانيا","الصومال","جيبوتي","جزر القمر","تركيا","ألمانيا","فرنسا","إيطاليا","إسبانيا","البرتغال","المملكة المتحدة","أيرلندا","هولندا","بلجيكا","سويسرا","النمسا","السويد","النرويج","الدنمارك","فنلندا","بولندا","التشيك","رومانيا","اليونان","روسيا","أوكرانيا","الولايات المتحدة","كندا","المكسيك","البرازيل","الأرجنتين","تشيلي","كولومبيا","بيرو","أستراليا","نيوزيلندا","اليابان","الصين","كوريا الجنوبية","الهند","باكستان","بنغلاديش","إندونيسيا","ماليزيا","سنغافورة","تايلاند","الفلبين","فيتنام","جنوب أفريقيا","نيجيريا","كينيا","إثيوبيا","غانا","تنزانيا","أوغندا","أخرى"];
const JOB_FIELDS = ["غير محدد","المطاعم والكافيهات","المصانع","البناء والتشييد","النظافة","التوصيل","المحلات والمبيعات","الحرف والمهن الفنية","الوظائف المتخصصة","العمل اليومي والمؤقت"];
const HOUSING_KINDS = ["شقة للإيجار","غرفة","سكن مشترك","سكن قريب من العمل"];
const JOB_TYPES = ["دوام كامل","دوام جزئي","عمل يومي","عمل مؤقت","عقد دائم"];

const CURRENCIES = ["ريال","درهم","جنيه","يورو","ليرة","دينار","دولار"];
const COUNTRY_CURRENCY = {"السعودية":"ريال","قطر":"ريال","عمان":"ريال","الإمارات":"درهم","مصر":"جنيه","تركيا":"ليرة","الكويت":"دينار","البحرين":"دينار","الأردن":"دينار","ليبيا":"دينار","تونس":"دينار","الولايات المتحدة":"دولار","كندا":"دولار","أستراليا":"دولار","ألمانيا":"يورو","فرنسا":"يورو","إيطاليا":"يورو","إسبانيا":"يورو","هولندا":"يورو","النمسا":"يورو","اليونان":"يورو","البرتغال":"يورو","بلجيكا":"يورو","أيرلندا":"يورو","فنلندا":"يورو"};
function priceCurrency(str){ str = str || ''; for(const c of CURRENCIES){ if(str.indexOf(c) !== -1) return c; } return ''; }
function defaultCurrency(){ return (data.profile && COUNTRY_CURRENCY[data.profile.country]) || 'ريال'; }

/* inline SVG icon set (offline, currentColor) */
const ICONS = {
map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
building:'<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M14 9h5a1 1 0 0 1 1 1v11M2 21h20M8 8h2M8 12h2M8 16h2"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
settings:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
moon:'<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 14h.01M15 14h.01M2 13v3M22 13v3"/>',
news:'<path d="M4 5h13v14a1 1 0 0 0 1 1H6a2 2 0 0 1-2-2V5zM17 9h3v9a2 2 0 0 1-2 2M8 9h5M8 13h5M8 16h3"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
coins:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2 0 0 0-2.5-1.5c-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2A2.5 2 0 0 1 9.5 15M12 6v1.5M12 16.5V18"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
tag:'<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1"/>',
heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
message:'<path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.2-4.5A8 8 0 1 1 21 12z"/>',
alert:'<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18h.01"/>',
ban:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
back:'<path d="M5 12h14M13 6l6 6-6 6"/>',
refresh:'<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
bookmark:'<path d="M6 3h12v18l-6-4-6 4V3z"/>',
eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
thumb:'<path d="M7 11v9H3v-9h4zM7 11l4-8c1.7 0 2.5 1.2 2.2 3L12.7 9H19a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 17.6 20H7"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
send:'<path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/>',
flag:'<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
tools:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M3 13h18M11 13v2h2v-2"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
server:'<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2zM10 21h4"/>',
db:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.2-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
filter:'<path d="M3 5h18l-7 8v6l-4 2v-8L3 5z"/>',
list:'<path d="M9 6h12M9 12h12M9 18h12M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.3 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01"/>',
okc:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
warnc:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
circle:'<circle cx="12" cy="12" r="9"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
logout:'<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
chat:'<path d="M4 5h16v11H9l-5 4V5z"/>',
speaker:'<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'
};
const ART = {checklist:1,home:1,jobs:1,housing:1,community:1,news:1,messages:1,assistant:1,world:1,country:1,tools:1,saved:1,advsearch:1,groups:1,settings:1,privacy:1,notif:1,expenses:1,tasks:1,savedlist:1,support:1,map:1,more:1,user:1,apps:1,scams:1,prayer:1,docs:1,cities:1};
/* ---- Ghorba icon set v2: hand-drawn monoline, 24px grid, 1.8 stroke ---- */
const GI = {
  home:'<path d="M3.4 11.5 12 4.6l8.6 6.9"/><path d="M5.8 10.1v8.7c0 .7.6 1.3 1.3 1.3h3V16c0-.6.5-1.1 1.1-1.1h1.6c.6 0 1.1.5 1.1 1.1v4.1h3c.7 0 1.3-.6 1.3-1.3v-8.7"/>',
  jobs:'<rect x="3" y="7.4" width="18" height="12.6" rx="2.8"/><path d="M8.8 7.4V6.2c0-.9.7-1.6 1.6-1.6h3.2c.9 0 1.6.7 1.6 1.6v1.2"/><path d="M3 12.4h5.4M15.6 12.4H21"/><circle cx="12" cy="13.6" r="1.5"/>',
  housing:'<path d="M4.4 20.2V5.6c0-.8.7-1.5 1.5-1.5h6c.8 0 1.5.7 1.5 1.5v14.6"/><path d="M13.4 10.4h4.7c.8 0 1.5.7 1.5 1.5v8.3"/><path d="M2.6 20.2h18.8"/><path d="M7.6 8h.01M11 8h.01M7.6 11.7h.01M11 11.7h.01M7.6 15.4h.01M11 15.4h.01M16.4 14h.01M16.4 17.7h.01"/>',
  map:'<path d="M9.2 4.9 3.6 6.8c-.4.1-.6.4-.6.8v11.1c0 .5.5.9 1 .7l5.2-1.8 5.6 2c.2.1.4.1.6 0l5-1.8c.4-.1.6-.4.6-.8V6c0-.5-.5-.9-1-.7l-5.2 1.8-5.6-2a1 1 0 0 0-.6 0z"/><path d="M9.2 4.9v12.9M14.8 7.1V20"/>',
  community:'<circle cx="9.1" cy="8.6" r="3.4"/><path d="M2.8 19.6c0-3.3 2.8-5.8 6.3-5.8s6.3 2.5 6.3 5.8"/><path d="M15.7 5.7a3.3 3.3 0 0 1 0 6"/><path d="M17.5 14.3c2.2.6 3.7 2.5 3.7 5.3"/>',
  more:'<circle cx="5.8" cy="12" r="1.45"/><circle cx="12" cy="12" r="1.45"/><circle cx="18.2" cy="12" r="1.45"/>',
  news:'<path d="M4.2 5.4h12.6c.5 0 .9.4.9.9v11.6c0 .9.7 1.6 1.6 1.6h.2c.9 0 1.5-.7 1.5-1.6V9.2h-4.2"/><path d="M4.2 5.4c-.5 0-.9.4-.9.9v11.6c0 .9.7 1.6 1.6 1.6h13.6"/><path d="M6.9 8.6h6.4M6.9 12.1h6.4M6.9 15.6h4.2"/>',
  messages:'<path d="M4 6.4h11.4c.9 0 1.6.7 1.6 1.6v5.6c0 .9-.7 1.6-1.6 1.6H8.6L5.2 18v-2.8H4c-.9 0-1.6-.7-1.6-1.6V8c0-.9.7-1.6 1.6-1.6z"/><path d="M20.4 9.6h.6c.9 0 1.6.7 1.6 1.6v4.6c0 .9-.7 1.6-1.6 1.6h-.6v2.4l-3-2.4"/>',
  assistant:'<path d="M4.4 6.6h11c.9 0 1.6.7 1.6 1.6v6.4c0 .9-.7 1.6-1.6 1.6H9.2l-3.6 3v-3H4.4c-.9 0-1.6-.7-1.6-1.6V8.2c0-.9.7-1.6 1.6-1.6z"/><path d="M18.6 4.4l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9z"/>',
  world:'<circle cx="12" cy="12" r="8.6"/><path d="M3.5 12h17M12 3.4c2.6 2.6 2.6 14.6 0 17.2M12 3.4c-2.6 2.6-2.6 14.6 0 17.2"/>',
  country:'<path d="M5.6 21V3.8"/><path d="M5.6 4.6h11.6l-1.8 3.9 1.8 3.9H5.6"/>',
  tools:'<rect x="3.2" y="8.4" width="17.6" height="11.6" rx="2.6"/><path d="M8.8 8.4V5.9c0-.8.6-1.4 1.4-1.4h3.6c.8 0 1.4.6 1.4 1.4v2.5"/><path d="M3.2 13h17.6"/><path d="M10.4 13v2.4h3.2V13"/>',
  saved:'<path d="M6.6 3.8h10.8c.6 0 1 .4 1 1v15.6l-6.4-4.2-6.4 4.2V4.8c0-.6.4-1 1-1z"/>',
  advsearch:'<circle cx="10.8" cy="10.8" r="6.6"/><path d="M20.4 20.4l-4.6-4.6"/><path d="M8.2 9h5.2M9.6 12.2h2.4"/>',
  groups:'<circle cx="7.6" cy="8.4" r="3"/><circle cx="16.4" cy="8.4" r="3"/><path d="M2.4 19.4c0-2.8 2.3-5 4.9-5 1.2 0 2.2.4 3 1.1"/><path d="M11.6 15.5c.8-.7 1.9-1.1 3.1-1.1 2.7 0 4.9 2.2 4.9 5"/><path d="M12 12.6c1.2 0 2.2.9 2.2 2s-1 2-2.2 2-2.2-.9-2.2-2 1-2 2.2-2z"/>',
  settings:'<path d="M4 6.6h7.6M16 6.6h4M4 12h3.4M11.8 12H20M4 17.4h9.6M18 17.4h2"/><circle cx="13.8" cy="6.6" r="2.2"/><circle cx="9.6" cy="12" r="2.2"/><circle cx="15.8" cy="17.4" r="2.2"/>',
  privacy:'<path d="M12 3.4 5 6.2v5.9c0 4.1 2.9 7.4 7 8.7 4.1-1.3 7-4.6 7-8.7V6.2L12 3.4z"/><path d="M9.2 12.1l2 2 3.6-3.9"/>',
  notif:'<path d="M6.4 16.6V11a5.6 5.6 0 0 1 11.2 0v5.6l1.9 2.1H4.5l1.9-2.1z"/><path d="M10.2 21c.4.7 1 1.1 1.8 1.1s1.4-.4 1.8-1.1"/>',
  expenses:'<rect x="3.2" y="6.6" width="17.6" height="12.2" rx="2.8"/><path d="M3.2 11h17.6"/><circle cx="16.8" cy="15" r="1.3"/><path d="M6.6 6.6V5.2c0-.7.5-1.2 1.2-1.2h8.4"/>',
  tasks:'<path d="M4.2 6.6l1.7 1.7 3-3.2"/><path d="M4.2 13.2l1.7 1.7 3-3.2"/><path d="M4.2 19.8l1.7 1.7 3-3.2"/><path d="M12.2 6.8h7.6M12.2 13.4h7.6M12.2 20h7.6"/>',
  savedlist:'<path d="M5.4 4.2h9.2c.7 0 1.2.5 1.2 1.2v15.4l-5.8-3.8-5.8 3.8V5.4c0-.7.5-1.2 1.2-1.2z"/><path d="M18.6 7.2h1.2c.7 0 1.2.5 1.2 1.2v13.4"/>',
  support:'<path d="M4.2 15.2v-2.8a7.8 7.8 0 0 1 15.6 0v2.8"/><rect x="2.2" y="13.8" width="4.4" height="6.4" rx="2.2"/><rect x="17.4" y="13.8" width="4.4" height="6.4" rx="2.2"/><path d="M19.6 20.2c0 1.2-1 2.2-2.2 2.2h-2.8"/>',
  user:'<circle cx="12" cy="8.2" r="3.8"/><path d="M4.4 20.6c0-4.1 3.4-7.1 7.6-7.1s7.6 3 7.6 7.1"/>',
  apps:'<rect x="5" y="4.4" width="14" height="16.4" rx="2.6"/><path d="M9 4.4V3.2c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2v1.2"/><path d="M8.8 12.4l2.2 2.2 4.2-4.6"/>',
  scams:'<path d="M12 3.2 4.8 6v6c0 4.2 3 7.4 7.2 8.8 4.2-1.4 7.2-4.6 7.2-8.8V6L12 3.2z"/><path d="M12 8.8v4.4M12 15.8h.01"/>',
  prayer:'<path d="M3.4 20.4v-7.1c0-1.1.5-2.1 1.5-2.7L12 6l7.1 4.6c1 .6 1.5 1.6 1.5 2.7v7.1"/><path d="M2 20.4h20"/><path d="M12 6V3.2"/><path d="M9.4 20.4v-4.6c0-1.4 1.2-2.6 2.6-2.6s2.6 1.2 2.6 2.6v4.6"/>',
  docs:'<path d="M6.2 3.4h6.9L18.4 8.7V20c0 .8-.7 1.4-1.5 1.4H6.2c-.8 0-1.5-.6-1.5-1.4V4.8c0-.8.7-1.4 1.5-1.4z"/><path d="M12.9 3.4v5.4h5.4"/><path d="M8.2 12.6h6.6M8.2 16.1h4.4"/>',
  cities:'<path d="M2.6 20.4V9.8l4.8-2.4v13"/><path d="M7.4 20.4V4.6l6 2.6v13.2"/><path d="M13.4 20.4V11l7 2.8v6.6"/><path d="M1.6 20.4h20.8"/>',
  checklist:'<rect x="3.4" y="3.8" width="17.2" height="16.4" rx="3"/><path d="M7.4 9.2l1.6 1.6 2.6-2.9"/><path d="M7.4 15.4l1.6 1.6 2.6-2.9"/><path d="M14 9.4h3.2M14 15.6h3.2"/>',
  idcard:'<rect x="2.8" y="5" width="18.4" height="14" rx="2.8"/><circle cx="8.6" cy="11" r="1.9"/><path d="M5.6 16.2c.5-1.3 1.6-2 3-2s2.5.7 3 2"/><path d="M14.6 10.4h4.2M14.6 13.6h3"/>',
  family:'<circle cx="8" cy="7.6" r="2.9"/><circle cx="16.6" cy="9" r="2.1"/><path d="M2.8 19.8c0-2.9 2.3-5.2 5.2-5.2s5.2 2.3 5.2 5.2"/><path d="M14.4 19.8c0-2.1 1-3.8 2.6-4.4"/>',
  receipt:'<path d="M6 20.8V4.4c0-.5.4-.8.9-.8h10.2c.5 0 .9.3.9.8v16.4l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.4h6M9 12h6"/>',
  health:'<path d="M12 20.2S3.8 15.4 3.8 9.6A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.2 2.8c0 5.8-8.2 10.6-8.2 10.6z"/><path d="M6.6 11.8h2.8l1.5-2.5 2 4.8 1.4-2.3h3.1"/>',
  car:'<path d="M4.6 16.4h14.8v-3.3l-1.7-4.2c-.2-.6-.8-1-1.4-1H7.7c-.6 0-1.2.4-1.4 1l-1.7 4.2v3.3z"/><path d="M4.6 13.1h14.8"/><circle cx="7.8" cy="17.8" r="1.6"/><circle cx="16.2" cy="17.8" r="1.6"/>',
  translate:'<path d="M3.4 5.4h8.4M7.6 3.4v2"/><path d="M10 5.4c-.4 4.1-2.7 7.1-6.6 8.9"/><path d="M4.6 9.4c1 2.5 2.9 4.2 5.6 5"/><path d="M12.4 20.4l3.6-8.8 3.6 8.8"/><path d="M13.8 17.2h4.4"/>',
  homecheck:'<path d="M3.6 11.4 12 4.8l8.4 6.6"/><path d="M5.8 10v8.9c0 .7.6 1.2 1.3 1.2h9.8c.7 0 1.3-.5 1.3-1.2V10"/><path d="M9.2 14.6l2 2 3.8-4"/>',
  cv:'<rect x="4.4" y="3.4" width="15.2" height="17.2" rx="2.4"/><circle cx="9.2" cy="9.2" r="1.8"/><path d="M6.6 14.8c.4-1.2 1.4-1.9 2.6-1.9s2.2.7 2.6 1.9"/><path d="M13.8 8.8h3.2M13.8 12.2h3.2M13.8 15.6h3.2"/>',
  wave:'<path d="M8.6 12.6V6.2a1.5 1.5 0 0 1 3 0v5.4"/><path d="M11.6 11.4V5.2a1.5 1.5 0 0 1 3 0v6.2"/><path d="M14.6 11.8V7.4a1.5 1.5 0 0 1 3 0v7.2c0 3.5-2.5 6.4-6 6.4-2.9 0-5.2-2-6.2-4.9l-1-2.7a1.5 1.5 0 0 1 2.8-1l1 2.5"/>',
  clock:'<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
  euro:'<circle cx="12" cy="12" r="8.6"/><path d="M15.2 9.1a3.9 3.9 0 0 0-6 .5c-.9 1.3-.9 3.7 0 5a3.9 3.9 0 0 0 6 .5"/><path d="M7.4 10.8h5.2M7.4 13.2h5.2"/>',
  cart:'<circle cx="9.6" cy="19.4" r="1.5"/><circle cx="17.4" cy="19.4" r="1.5"/><path d="M2.8 4.4h2.3l2.4 10.5h10.2l1.9-7.3H6.1"/>',
  bus:'<rect x="3.8" y="4.4" width="16.4" height="12.6" rx="2.8"/><path d="M3.8 10.4h16.4"/><path d="M7.6 13.6h.01M16.4 13.6h.01"/><path d="M6.8 17v2.6M17.2 17v2.6"/>',
  hospital:'<rect x="4.2" y="5.2" width="15.6" height="14.8" rx="2.8"/><path d="M12 9v6M9 12h6"/>',
  fork:'<path d="M7 3.6v7.1a2.4 2.4 0 0 0 4.8 0V3.6"/><path d="M9.4 10.7v9.7"/><path d="M16.6 20.4V3.6c1.9 0 3.1 1.9 3.1 4.3s-1.2 4.3-3.1 4.3"/>',
  columns:'<path d="M3.2 9.2 12 4.2l8.8 5"/><path d="M5.8 10.6v7.4M10 10.6v7.4M14 10.6v7.4M18.2 10.6v7.4"/><path d="M2.8 20.4h18.4"/>',
  banknote:'<rect x="2.6" y="6.4" width="18.8" height="11.2" rx="2.2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.2 9.8v4.4M17.8 9.8v4.4"/>',
  shirt:'<path d="M9 4.2 4.2 6.6l1.6 3.7 2.4-1v9.4c0 .6.4 1 1 1h5.6c.6 0 1-.4 1-1V9.3l2.4 1 1.6-3.7L15 4.2a3 3 0 0 1-6 0z"/>',
  train:'<rect x="5" y="3.6" width="14" height="13.6" rx="3"/><path d="M5 10.2h14"/><path d="M9 13.9h.01M15 13.9h.01"/><path d="M8.4 17.2 6.4 20.4M15.6 17.2l2 3.2"/>',
  stethoscope:'<path d="M6 3.6v5.2a4 4 0 0 0 8 0V3.6"/><path d="M10 12.8v2.4a3.6 3.6 0 0 0 7.2 0v-1.1"/><circle cx="17.2" cy="12" r="2"/>',
  key:'<circle cx="8.4" cy="8.4" r="3.6"/><path d="M11 11l8.4 8.4M16.6 16.6l2-2M14.4 14.4l2-2"/>',
  handshake:'<path d="M2.8 11.2 6.4 7.6l3.6 3.4"/><path d="M21.2 11.2 17.6 7.6l-3.6 3.4"/><path d="M10 11 8 13c-.5.5-.5 1.3 0 1.8s1.3.5 1.8 0l1.6-1.6 1.6 1.6c.5.5 1.3.5 1.8 0s.5-1.3 0-1.8L12 11"/>',
  bowl:'<path d="M3.2 11.4h17.6c0 4.9-3.9 8.8-8.8 8.8s-8.8-3.9-8.8-8.8z"/><path d="M8 8.2c0-1.4 1-2 1-3.3M12 8.2c0-1.4 1-2 1-3.3M16 8.2c0-1.4 1-2 1-3.3"/>'
};
const GI_ALIAS = {
  'a-home':'home','a-jobs':'jobs','a-housing':'housing','a-map':'map','a-community':'community','a-more':'more',
  'a-news':'news','a-messages':'messages','a-assistant':'assistant','a-world':'world','a-country':'country',
  'a-tools':'tools','a-saved':'saved','a-advsearch':'advsearch','a-groups':'groups','a-settings':'settings',
  'a-privacy':'privacy','a-notif':'notif','a-expenses':'expenses','a-tasks':'tasks','a-savedlist':'savedlist',
  'a-support':'support','a-user':'user','a-apps':'apps','a-scams':'scams','a-prayer':'prayer','a-docs':'docs',
  'a-cities':'cities','a-checklist':'checklist','a-guides':'guides'
};
const SVC_ICONS = {
  'residence-permit':'idcard','family-reunification':'family','tax-id':'receipt','codice-fiscale':'receipt',
  'health-insurance':'health','health-ssn':'health','driving-licence':'car','translation':'translate',
  'anmeldung':'homecheck','residency':'homecheck','cv':'cv'
};
function svcIconName(id){
  var k = String(id || '').replace(/^(de|it)-/, '');
  return SVC_ICONS[k] || 'checklist';
}
const LNG_ICONS = {'👋':'wave','⏰':'clock','💶':'euro','🛒':'cart','🚌':'bus','🏥':'hospital','🏠':'home','💼':'jobs',
  '🍽️':'fork','🏛️':'columns','👨‍👩‍👧':'family','📅':'calendar','🏦':'banknote','👕':'shirt','🚆':'train','🩺':'stethoscope',
  '🔑':'key','🤝':'handshake','🍝':'bowl','📄':'docs'};
function lngIcoName(emoji){ return LNG_ICONS[String(emoji || '').trim()] || ''; }
GI.guides='<path d="M12 6.5c-1.8-1.3-4.3-1.8-7.2-1.6v13.3c2.9-.2 5.4.3 7.2 1.6 1.8-1.3 4.3-1.8 7.2-1.6V4.9c-2.9-.2-5.4.3-7.2 1.6z"/><path d="M12 6.5v13.3"/>';
GI.calendar='<rect x="3.6" y="5.6" width="16.8" height="14.8" rx="2.8"/><path d="M3.6 10.2h16.8M8.4 3.6v4M15.6 3.6v4"/>';

function ic(name, cls){
  var gk = (name.indexOf('a-') === 0) ? (GI_ALIAS[name] || name.slice(2)) : name;
  if(GI[gk]) return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + GI[gk] + '</svg>';
  if(name.indexOf('a-') === 0){
    var k = name.slice(2);
    return ART[k] ? '<img class="ic-art' + (cls ? ' ' + cls : '') + '" src="icons/art/' + k + '.webp?v=90" alt="" width="128" height="128" decoding="async">' : '';
  }
  const p = ICONS[name === 'heartfill' ? 'heart' : name];
  if(!p) return '';
  return '<svg class="ic' + (name === 'heartfill' ? ' ic-fill' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>';
}
const ACTION_ICONS = {
  openJobDetail:'eye', openHousingDetail:'eye', interestJob:'thumb', interestHousing:'thumb',
  saveJob:'bookmark', saveHousing:'bookmark', unsaveItem:'bookmark', reportJob:'flag', reportHousing:'flag', reportThread:'flag',
  blockThread:'ban', unblockThread:'check', unblockPostAuthor:'check', deleteThread:'trash', deleteExpense:'trash', deleteTask:'trash',
  openAddJob:'plus', openAddHousing:'plus', openCreateGroup:'plus', openCreatePost:'plus', newDemoThread:'plus',
  resetJobFilter:'refresh', resetHousingFilter:'refresh', clearAssistantChat:'trash', closeModal:'x',
  confirmDeleteProfile:'trash', deleteProfileFinal:'trash', editProfile:'edit', changeRegion:'pin', testApi:'server',
  joinGroup:'users', saveNews:'bookmark', savePost:'bookmark', saveWorld:'bookmark', openWorldPost:'plus', openAddNews:'plus', refreshNews:'refresh', resetAdv:'refresh'
};
const TEXT_ICONS = [['ابدأ','check'],['بحث','search'],['تطبيق','filter'],['إرسال','send'],['نشر','send'],['إنشاء','plus'],['إضافة','plus'],['حفظ','check'],['تغيير الموقع','pin']];
const HEAD_ICONS = [['من كل العالم','a-world'],['دليل الدولة','a-country'],['أول 30 يوم','a-checklist'],['المحفوظات','a-saved'],['بحث شامل','a-advsearch'],['بحث متقدم','a-advsearch'],['الدعم','a-support'],['وظائف محفوظة','a-savedlist'],['سكن محفوظ','a-savedlist'],['وظائف','a-jobs'],['الوظائف','a-jobs'],['سكن','a-housing'],['السكن','a-housing'],['المجتمع','a-community'],['المجموعات','a-groups'],['المنشورات','message'],['أخبار بلدي','a-news'],['اسأل','a-assistant'],['الأدوات','a-tools'],['الرسائل','a-messages'],['المزيد','more'],['الملف الشخصي','user'],['الإعدادات','a-settings'],['النتائج','list'],['الخادم','server'],['المظهر','palette'],['الخصوصية','a-privacy'],['الإشعارات','a-notif'],['البيانات','db'],['نصائح','info'],['إضافة مصروف','a-expenses'],['إجمالي المصروفات','a-expenses'],['إضافة مهمة','a-tasks'],['إرسال الاهتمام','thumb'],['إبلاغ','flag'],['منشور جديد','plus'],['مجموعة جديدة','plus'],['إضافة إعلان','plus'],['تغيير منطقة','pin'],['تعديل الملف','edit'],['حذف الملف','trash'],['احذر النصب','alert']];
let _decorating = false;
function decorateIcons(root){
  if(_decorating) return; _decorating = true;
  try {
    (root || document).querySelectorAll('[data-ic]').forEach(function(el){ if(!el.firstChild) el.innerHTML = ic(el.dataset.ic); });
    (root || document).querySelectorAll('button').forEach(function(b){
      if(b.querySelector('svg,.ic-art') || b.classList.contains('icon-btn') || b.closest('.tabs')) return;
      var name = b.dataset.action && ACTION_ICONS[b.dataset.action];
      var txt = (b.textContent || '').trim();
      if(b.dataset.action === 'saveJob' || b.dataset.action === 'saveHousing') name = 'bookmark';
      if(!name && !b.dataset.view){ for(var i=0;i<TEXT_ICONS.length;i++){ if(txt.indexOf(TEXT_ICONS[i][0]) === 0){ name = TEXT_ICONS[i][1]; break; } } }
      if(name && txt) b.insertAdjacentHTML('afterbegin', ic(name));
    });
    (root || document).querySelectorAll('h1,h2,h3').forEach(function(h){
      if(h.querySelector('svg,.ic-art') || h.closest('.hero') && h.tagName === 'H1' && h.textContent.indexOf('أهلاً') === 0) { return; }
      var t = h.textContent.trim();
      for(var i=0;i<HEAD_ICONS.length;i++){ if(t.indexOf(HEAD_ICONS[i][0]) === 0){ h.insertAdjacentHTML('afterbegin', ic(HEAD_ICONS[i][1], 'ic-h')); break; } }
    });
  } finally { _decorating = false; }
}
new MutationObserver(function(){ decorateIcons(); }).observe(document.documentElement, {childList:true, subtree:true});
document.addEventListener('DOMContentLoaded', function(){ decorateIcons(); });

const DB_NAME = 'ghorba_db';
const DB_VERSION = 3;
const STORES = ['profile','settings','jobs','housing','news','posts','comments','groups','saved','reports','interests','tasks','expenses','messages','blocked','world','feedback','ext','docs','cityposts','checklists'];
let db = null;
let useLS = false;

function openDB(){
  return new Promise((resolve) => {
    if(!('indexedDB' in window)){ useLS = true; return resolve(); }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); }
    catch(e){ useLS = true; return resolve(); }
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      STORES.forEach(s => { if(!d.objectStoreNames.contains(s)) d.createObjectStore(s, {keyPath:'id'}); });
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(); };
    req.onerror = () => { useLS = true; resolve(); };
  });
}
function lsGetArr(store){ try { return JSON.parse(localStorage.getItem('ghorba_'+store) || '[]'); } catch(e){ return []; } }
function lsSetArr(store, arr){ try { localStorage.setItem('ghorba_'+store, JSON.stringify(arr)); } catch(e){} }

function storeGetAll(store){
  return new Promise((resolve) => {
    if(useLS || !db){ return resolve(lsGetArr(store)); }
    try {
      const tx = db.transaction(store,'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve(lsGetArr(store));
    } catch(e){ resolve(lsGetArr(store)); }
  });
}
function storeGet(store, key){
  return new Promise((resolve) => {
    if(useLS || !db){ const arr = lsGetArr(store); return resolve(arr.find(x => x.id === key) || null); }
    try {
      const tx = db.transaction(store,'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch(e){ resolve(null); }
  });
}
function storePut(store, value){
  if(!value.id) value.id = 'id_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);
  return new Promise((resolve) => {
    if(useLS || !db){
      const arr = lsGetArr(store);
      const idx = arr.findIndex(x => x.id === value.id);
      if(idx >= 0) arr[idx] = value; else arr.push(value);
      lsSetArr(store, arr);
      return resolve(value);
    }
    try {
      const tx = db.transaction(store,'readwrite');
      tx.objectStore(store).put(value);
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => {
        const arr = lsGetArr(store);
        const idx = arr.findIndex(x => x.id === value.id);
        if(idx >= 0) arr[idx] = value; else arr.push(value);
        lsSetArr(store, arr);
        resolve(value);
      };
    } catch(e){
      const arr = lsGetArr(store);
      const idx = arr.findIndex(x => x.id === value.id);
      if(idx >= 0) arr[idx] = value; else arr.push(value);
      lsSetArr(store, arr);
      resolve(value);
    }
  });
}
function storeDelete(store, key){
  return new Promise((resolve) => {
    if(useLS || !db){
      lsSetArr(store, lsGetArr(store).filter(x => x.id !== key));
      return resolve();
    }
    try {
      const tx = db.transaction(store,'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => { lsSetArr(store, lsGetArr(store).filter(x => x.id !== key)); resolve(); };
    } catch(e){ lsSetArr(store, lsGetArr(store).filter(x => x.id !== key)); resolve(); }
  });
}

const SEED_JOBS = [];
const SEED_HOUSING = [];
const SEED_NEWS = [];
const SEED_GROUPS = [];
const SEED_POSTS = [];

const data = {
  profile:null, settings:null,
  jobs:[], housing:[], news:[], posts:[], comments:[], groups:[],
  saved:[], reports:[], interests:[], tasks:[], expenses:[], messages:[], blocked:[], world:[], feedback:[]
};
const state = {
  view:'home',
  jobFilter:{q:'',country:'',city:'',field:'',type:''},
  housingFilter:{q:'',country:'',city:'',kind:'',maxPrice:'',currency:''},
  newsTab:'region',
  toolsTab:'expenses',
  assistantChat:[],
  assistantBusy:false,
  openComments:{},
  openThreadId:null
};

const apiConfig = { url:'', connected:false };
let messagePollerId = null;

function loadApiConfig(){
  try { apiConfig.url = (localStorage.getItem('ghorba_api_url') || '').trim(); }
  catch(e){ apiConfig.url = ''; }
}
function saveApiConfig(url){
  apiConfig.url = (url || '').trim().replace(/\/+$/,'');
  try { localStorage.setItem('ghorba_api_url', apiConfig.url); } catch(e){}
}
function updateApiDot(){
  const el = document.getElementById('apiDot');
  if(!el) return;
  if(!apiConfig.url){ el.style.display = 'none'; return; }
  el.style.display = 'inline-block';
  el.style.background = apiConfig.connected ? '#22c55e' : '#ef4444';
  el.title = apiConfig.connected ? 'متصل بالخادم' : 'غير متصل بالخادم';
}
async function apiRequest(path, method, body){
  if(!apiConfig.url) throw new Error('API غير مهيأ');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(apiConfig.url + path, {
      method: method || 'GET',
      headers: {'Content-Type':'application/json'},
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal
    });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}
async function testApiConnection(){
  if(!apiConfig.url){ apiConfig.connected = false; return {ok:false, message:'لم يتم تعيين عنوان الخادم'}; }
  try {
    const h = await apiRequest('/api/health');
    apiConfig.connected = true;
    return {ok:true, message:'متصل: ' + (h.name || 'server')};
  } catch(e){
    apiConfig.connected = false;
    return {ok:false, message:'فشل الاتصال: ' + e.message};
  }
}
function startMessagePolling(){
  stopMessagePolling();
  if(!apiConfig.connected) return;
  messagePollerId = setInterval(async () => {
    if(!apiConfig.connected) return;
    try {
      const threads = await apiRequest('/api/messages');
      let changed = false;
      for(const t of (threads || [])){
        const local = data.messages.find(x => x.id === t.id);
        if(local){
          if((t.updatedAt||0) > (local.updatedAt||0)){
            local.messages = t.messages || [];
            local.lastMessage = t.lastMessage || '';
            local.updatedAt = t.updatedAt || local.updatedAt;
            changed = true;
          }
        } else {
          data.messages.push(t);
          changed = true;
        }
      }
      if(changed && (state.view === 'messages')) render();
    } catch(e){}
  }, 5000);
}
function stopMessagePolling(){
  if(messagePollerId){ clearInterval(messagePollerId); messagePollerId = null; }
}
async function fetchServerData(){
  if(!apiConfig.connected) return;
  try {
    const [rJobs, rHousing, rPosts, rGroups, rMessages] = await Promise.all([
      apiRequest('/api/jobs').catch(()=>[]),
      apiRequest('/api/housing').catch(()=>[]),
      apiRequest('/api/posts').catch(()=>[]),
      apiRequest('/api/groups').catch(()=>[]),
      apiRequest('/api/messages').catch(()=>[])
    ]);
    (rJobs||[]).forEach(j => { if(!data.jobs.some(x => x.id === j.id)) data.jobs.push(j); });
    (rHousing||[]).forEach(h => { if(!data.housing.some(x => x.id === h.id)) data.housing.push(h); });
    (rPosts||[]).forEach(p => { if(!data.posts.some(x => x.id === p.id)) data.posts.push(p); });
    (rGroups||[]).forEach(g => { if(!data.groups.some(x => x.id === g.id)) data.groups.push(g); });
    (rMessages||[]).forEach(m => { if(!data.messages.some(x => x.id === m.id)) data.messages.push(m); });
  } catch(e){ console.warn('fetchServerData', e); }
}

function escapeHtml(s){
  if(s === null || s === undefined) return '';
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fmtDate(d){
  if(!d) return '';
  try {
    const dt = new Date(d);
    if(isNaN(dt.getTime())) return d;
    return dt.toLocaleDateString('ar-EG', {year:'numeric', month:'short', day:'numeric'});
  } catch(e){ return d; }
}
function timeAgo(ts){
  if(!ts) return '';
  const diff = Date.now() - ts;
  const m = Math.floor(diff/60000);
  if(m < 1) return 'الآن';
  if(m < 60) return 'منذ ' + m + ' دقيقة';
  const h = Math.floor(m/60);
  if(h < 24) return 'منذ ' + h + ' ساعة';
  const d = Math.floor(h/24);
  if(d < 30) return 'منذ ' + d + ' يوم';
  return fmtDate(new Date(ts));
}
function toast(msg, type){
  const t = document.createElement('div');
  t.className = 'toast' + (type ? ' ' + type : '');
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}
function showModal(html){
  const m = document.getElementById('modal');
  m.innerHTML = '<div class="modal-content">' + html + '</div>';
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  const m = document.getElementById('modal');
  m.classList.remove('open');
  m.innerHTML = '';
  document.body.style.overflow = '';
}
function navigate(view){
  /* In-app back: every real view change gets its own history entry, so the phone's back gesture
     walks back through the screens instead of closing the app. Popstate-driven changes do not push. */
  const prevView = state.view;
  state.view = view;
  state.openThreadId = null;
  closeModal();
  if(!window.__gmHistNav && prevView !== view){
    try { history.pushState({ gmView: view }, '', location.pathname + location.search); } catch(e){}
  }
  render();
  window.scrollTo(0,0);
}
window.addEventListener('popstate', function(e){
  const v = (e.state && e.state.gmView) || 'home';
  window.__gmHistNav = true;
  try { navigate(v); } catch(err) { console.warn('popstate', err); } finally { window.__gmHistNav = false; }
});
try { history.replaceState({ gmView: state.view || 'home' }, '', location.href); } catch(e){}

async function purgeDemoData(){
  /* Earlier versions stored sample content on devices. Remove it once, so only real content remains. */
  try {
    const st = await storeGet('settings','main');
    if(st && st.demoPurged === 2) return;
    const gone = [];
    for(const store of ['jobs','housing','news','groups','posts','world','cityposts','comments']){
      const all = await storeGetAll(store);
      for(const x of all){
        if(x.isDemo || x.source === 'محتوى تجريبي' || x.source === 'إعلان تجريبي' || x.author === 'مستخدم تجريبي' || x.author === 'أخبار تجريبية'){
          gone.push(x.id); await storeDelete(store, x.id);
        }
      }
    }
    for(const sv of await storeGetAll('saved')){ if(gone.indexOf(sv.itemId) !== -1) await storeDelete('saved', sv.id); }
    for(const c of await storeGetAll('comments')){ if(gone.indexOf(c.postId) !== -1) await storeDelete('comments', c.id); }
    const st2 = await storeGet('settings','main');
    if(st2){ st2.demoPurged = 2; await storePut('settings', st2); data.settings = st2; }
  } catch(e){ console.warn(e); }
}
async function init(){
  await openDB();
  loadApiConfig();
  data.profile = await storeGet('profile','main');
  data.settings = await storeGet('settings','main');
  if(!data.settings){
    data.settings = {id:'main', showVillage:false, showHomeCity:true, notifications:{jobs:true, housing:true, news:true, messages:false}};
    await storePut('settings', data.settings);
  }
  if(apiConfig.url){
    const r = await testApiConnection();
    if(r.ok) startMessagePolling();
  }
  await purgeDemoData();
  await loadAll();
  render();
  if(window.handleAuthRedirect){ try { handleAuthRedirect(); } catch(e){} }
  if(window.jaHandleUnsubLink) jaHandleUnsubLink();
  setTimeout(function(){ try { gmOpenDeepLink(); } catch(e){} }, 900);
}

async function loadAll(){
  data.jobs = await storeGetAll('jobs');
  data.housing = await storeGetAll('housing');
  data.news = await storeGetAll('news');
  data.posts = await storeGetAll('posts');
  data.comments = await storeGetAll('comments');
  data.groups = await storeGetAll('groups');
  data.saved = await storeGetAll('saved');
  data.reports = await storeGetAll('reports');
  data.interests = await storeGetAll('interests');
  data.tasks = await storeGetAll('tasks');
  data.expenses = await storeGetAll('expenses');
  data.messages = await storeGetAll('messages');
  data.blocked = await storeGetAll('blocked');
  data.world = await storeGetAll('world');
  data.feedback = await storeGetAll('feedback');
  if(window.EXT) await EXT.load();
  await fetchServerData();
}

function render(){
  /* The boot screen is static markup that paints before this file arrives; the first real render replaces it. */
  const boot = document.getElementById('gmBoot');
  if(boot) boot.parentNode.removeChild(boot);
  document.documentElement.classList.remove('gm-booting');
  const app = document.getElementById('app');
  const topbar = document.querySelector('.topbar');
  const nav = document.querySelector('.bottomnav');
  if(!data.profile){
    topbar.style.display = 'none';
    nav.style.display = 'none';
    app.innerHTML = renderOnboarding();
    return;
  }
  topbar.style.display = 'flex';
  nav.style.display = 'flex';
  let html = '';
  switch(state.view){
    case 'home': html = renderHome(); break;
    case 'jobs': html = renderJobs(); break;
    case 'housing': html = renderHousing(); break;
    case 'community': state.view = 'cities'; html = EXT.views.cities(); break;
    case 'news': html = renderNews(); break;
    case 'assistant': html = renderAssistant(); break;
    case 'tools': html = renderTools(); break;
    case 'messages': html = renderMessages(); break;
    case 'profile': html = renderProfile(); break;
    case 'settings': html = renderSettings(); break;
    case 'more': html = renderMore(); break;
    case 'world': html = renderWorld(); break;
    case 'country': html = renderCountry(); break;
    case 'first30': html = renderFirst30(); break;
    case 'saved': html = renderSaved(); break;
    case 'search': html = renderAdvSearch(); break;
    case 'support': html = renderSupport(); break;
    default: html = (window.EXT && EXT.views[state.view]) ? EXT.views[state.view]() : renderHome();
  }
  app.innerHTML = html;
  if(state.view === 'map' && window.GMMAP && GMMAP.afterRender){ try { GMMAP.afterRender(); } catch(e){ console.error(e); } }
  updateNav();
  updateApiDot();
  if(state.view === 'assistant'){
    if(typeof asstFit === 'function') asstFit();
    renderAssistantChat();
    const input = document.getElementById('assistantInput');
    if(input && window.innerWidth > 720) input.focus();
  }
  if(state.view === 'messages' && state.openThreadId){
    const el = document.getElementById('threadBody');
    if(el) el.scrollTop = el.scrollHeight;
  }
}
function updateNav(){
  document.querySelectorAll('.bottomnav button').forEach(b => {
    const moreViews = ['news','assistant','tools','messages','profile','settings','more','world','country','first30','saved','search','support'].concat((window.EXT && EXT.moreViews) || []);
    const cur = state.view === 'cities' ? 'community' : (moreViews.indexOf(state.view) !== -1 ? 'more' : state.view);
    b.classList.toggle('active', b.dataset.view === cur);
  });
  if(window.jaUpdateBadge) jaUpdateBadge();
}

/* ===== First run: two questions, then the app shapes itself around the answer ===== */
const OB_GOALS = [
  {id:'work',      ic:'a-jobs',      ar:'شغل',        en:'Work',    sar:'وظيفة أو دخل ثابت',          sen:'A job or a steady income'},
  {id:'housing',   ic:'a-housing',   ar:'سكن',        en:'Housing', sar:'أوضة أو شقة أقعد فيها',      sen:'A room or a flat'},
  {id:'papers',    ic:'a-guides',    ar:'أوراق',      en:'Papers',  sar:'إقامة، رقم ضريبي، تأمين',    sen:'Permit, tax number, insurance'},
  {id:'community', ic:'a-community', ar:'ناس ومجتمع', en:'People',  sar:'مصريين أسألهم وأتعرف عليهم', sen:'Egyptians to ask and meet'}
];
function obState(){ if(!state.ob) state.ob = {country:'', city:'', goal:'', name:''}; return state.ob; }
function obDots(step){
  return '<div class="ob-dots">' + [1,2,3].map(function(n){ return '<span class="' + (n <= step ? 'on' : '') + '"></span>'; }).join('') + '</div>';
}
function renderQuickStart(){
  const s = obState();
  const step = state.obStep || 1;
  const en = gmEn();
  if(step === 1){
    return `
  <div class="onboarding">
    <div class="hero">
      <img class="hero-logo" src="icons/icon-192.png" alt="غربة مصري" width="96" height="96">
      <h1>${en ? 'Welcome to Ghorba Masri' : 'مرحبًا بك في غربة مصري'}</h1>
      <p class="muted">${en ? 'Two quick questions, then the app shapes itself around you.' : 'سؤالين على السريع، وبعدها التطبيق يظبط نفسه على حالك.'}</p>
    </div>
    ${obDots(1)}
    <div class="card">
      <h3 class="ob-q">${en ? 'Where are you now?' : 'إنت فين دلوقتي؟'}</h3>
      <label class="field"><span>${en ? 'Country' : 'الدولة'}</span>
        <input id="obCountry" list="countriesList" autocomplete="off" placeholder="${en ? 'Type or pick your country' : 'اكتب أو اختر الدولة'}" value="${escapeHtml(s.country)}">
        <datalist id="countriesList">${COUNTRIES.map(function(c){ return '<option value="' + escapeHtml(c) + '"></option>'; }).join('')}</datalist>
      </label>
      <label class="field"><span>${en ? 'City' : 'المدينة'}</span><input id="obCity" maxlength="60" autocomplete="off" placeholder="${en ? 'For example: Milan' : 'مثال: ميلانو'}" value="${escapeHtml(s.city)}"></label>
      <button class="btn btn-primary btn-block" type="button" data-action="obStep1">${en ? 'Next' : 'التالي'}</button>
      <button class="btn btn-ghost btn-block" type="button" data-action="obFull" style="margin-top:8px">${en ? 'I would rather fill in everything now' : 'أفضّل أكتب كل بياناتي من الأول'}</button>
    </div>
  </div>`;
  }
  if(step === 2){
    return `
  <div class="onboarding">
    <div class="hero">
      <h1>${en ? 'What do you need most right now?' : 'إيه أهم حاجة محتاجها دلوقتي؟'}</h1>
      <p class="muted">${en ? 'Pick one. Everything else is still in the app, we just start with what matters to you.' : 'اختار واحدة. الباقي كله موجود، إحنا بس بنبدأ باللي يهمك.'}</p>
    </div>
    ${obDots(2)}
    <div class="card">
      <div class="ob-goals">${OB_GOALS.map(function(g){
        return '<button class="ob-goal" type="button" data-action="obGoal" data-goal="' + g.id + '"><span data-ic="' + g.ic + '"></span><b>' + (en ? g.en : g.ar) + '</b><small>' + (en ? g.sen : g.sar) + '</small></button>';
      }).join('')}</div>
      <button class="btn btn-ghost btn-block" type="button" data-action="obBack" style="margin-top:10px">${en ? 'Back' : 'رجوع'}</button>
    </div>
  </div>`;
  }
  return `
  <div class="onboarding">
    <div class="hero">
      <h1>${en ? 'What should we call you?' : 'نناديك إيه؟'}</h1>
      <p class="muted">${en ? 'Your name or any name you like. Optional, and you can change it later.' : 'اسمك أو أي اسم تحبه. اختياري، وتقدر تغيّره بعدين.'}</p>
    </div>
    ${obDots(3)}
    <div class="card">
      <label class="field"><span>${en ? 'Name' : 'الاسم'}</span><input id="obName" maxlength="60" autocomplete="off" value="${escapeHtml(s.name)}"></label>
      <div class="row" style="gap:8px">
        <button class="btn btn-ghost" type="button" data-action="obBack">${en ? 'Back' : 'رجوع'}</button>
        <button class="btn btn-primary" type="button" data-action="obFinish" style="flex:1">${en ? "Let's start" : 'يلا نبدأ'}</button>
      </div>
      <p class="muted small" style="margin:10px 0 0">${en ? 'Your answers stay on your device. You can edit or delete them any time.' : 'بياناتك محفوظة على جهازك، وتقدر تعدّلها أو تمسحها في أي وقت.'}</p>
    </div>
  </div>`;
}
function renderOnboarding(){ return state.obFull ? renderFullOnboarding() : renderQuickStart(); }

/* the name shown on screen: the default placeholder follows the interface language */
function gmDisplayName(p){
  const n = p && p.name ? String(p.name).trim() : '';
  if(!n || n === 'صاحب الغربة' || n === 'Friend') return T2('صاحب الغربة','Friend');
  return n;
}
/* ===== The first-step card: the user's own focus, in order, with real destinations ===== */
function goalCard(p){
  const en = gmEn();
  const J = function(ar, e){ return en ? e : ar; };
  const c = p.country || '';
  const city = p.city || '';
  const g = p.goal || (p.lookingForJob ? 'work' : (p.lookingForHousing ? 'housing' : ''));
  if(!g){
    return '<div class="card goal-card"><h3 class="ob-q">' + J('خطوتك الأولى','Your first step') + '</h3>' +
      '<p class="muted small" style="margin:0 0 10px">' + J('قول لنا أهم حاجة محتاجها دلوقتي، ونرتّب لك الرئيسية عليها.','Tell us what matters most right now and we will put it first.') + '</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="x_goalPick">' + J('اختار هدفك','Pick your focus') + '</button></div>';
  }
  const label = {work:J('شغل','Work'), housing:J('سكن','Housing'), papers:J('أوراق','Papers'), community:J('ناس ومجتمع','People')}[g] || '';
  let steps = [];
  if(g === 'work') steps = [
    {act:'goalGo', kind:'jobs', t:J('وظائف في ' + c, 'Jobs in ' + c), s:J('إعلانات محدّثة كل يوم من مصادر حقيقية','Fresh ads every day from real sources')},
    {v:'country', t:J('أوراق الشغل والتصاريح','Work papers and permits'), s:J('الخطوات والجهة والورق المطلوب','The steps, the office, the paperwork')},
    {act:'x_watchCity', t:J('نبّهني على شغل جديد في ' + (city || 'مدينتي'), 'Notify me about new work in ' + (city || 'my city')), s:J('إشعار على الموبايل أول ما ينزل جديد','A phone alert when something new lands')}
  ];
  else if(g === 'housing') steps = [
    {act:'goalGo', kind:'housing', t:J('سكن في ' + c,'Housing in ' + c), s:J('إعلانات الأعضاء ومصادر الإيجار في بلدك','Member posts and rental sources in your country')},
    {v:'map', t:J('أماكن المصريين على الخريطة','Egyptian places on the map'), s:J('مساجد ومحلات وأماكن الناس بتتجمع فيها','Mosques, shops and the places people gather')},
    {act:'x_watchCity', t:J('نبّهني على سكن جديد في ' + (city || 'مدينتي'), 'Notify me about new housing in ' + (city || 'my city')), s:J('إشعار على الموبايل أول ما ينزل جديد','A phone alert when something new lands')}
  ];
  else if(g === 'papers') steps = [
    {v:'country', t:J('دليل ' + c + ': الأوراق والخطوات','The ' + c + ' guide: papers and steps'), s:J('الإقامة والرقم الضريبي والتأمين الصحي','Residence, tax number, health cover')},
    {v:'first30', t:J('أول ٣٠ يوم بعد الوصول','Your first 30 days'), s:J('ترتيب الخطوات من أول يوم','The order to do things in')},
    {v:'docs', t:J('مستنداتي وتواريخ الانتهاء','My documents and expiry dates'), s:J('ننبّهك قبل ما أي ورقة تخلص','We warn you before a paper runs out')}
  ];
  else steps = [
    {v:'cities', t:J('اسأل المصريين','Ask Egyptians'), s:J('أسئلة وأجوبة من ناس عايشة في بلدك','Questions and answers from people living there')},
    {v:'map', t:J('خريطة المصريين','The Egyptians map'), s:J('أماكن ومساجد ومحلات قريبة منك','Places, mosques and shops near you')},
    {v:'news', t:J('أخبار مصر','News from Egypt'), s:J('آخر أخبار البلد من مصادر حقيقية','The latest from real sources')}
  ];
  return '<div class="card goal-card">' +
    '<div class="section-header" style="margin:0 0 6px"><h3 class="ob-q" style="margin:0">' + J('خطوتك الأولى','Your first step') + '</h3><button type="button" data-action="x_goalPick">' + J('تغيير','Change') + '</button></div>' +
    '<p class="muted small" style="margin:0 0 10px">' + J('أهم حاجة عندك دلوقتي: ','Your focus right now: ') + '<b>' + label + '</b></p>' +
    '<div class="goal-steps">' + steps.map(function(st, i){
      const attr = st.v ? 'data-view="' + st.v + '"' : ('data-action="' + st.act + '"' + (st.kind ? ' data-kind="' + st.kind + '"' : ''));
      return '<button class="goal-step" type="button" ' + attr + '><span class="goal-n">' + (i + 1) + '</span><span class="goal-t"><b>' + escapeHtml(st.t) + '</b><small>' + escapeHtml(st.s) + '</small></span></button>';
    }).join('') + '</div></div>';
}

/* ===== Shareable links: every item opens on its own, and the link survives a reload ===== */
function gmItemUrl(type, id){ return location.origin + location.pathname + '?i=' + type + ':' + encodeURIComponent(id); }
async function gmShareLink(url, title){
  const text = (title || '') + (gmEn() ? ' - Ghorba Masri' : ' - غربة مصري');
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  if(navigator.share && touch){
    try { await navigator.share({title:text, text:text, url:url}); return; } catch(e){ if(e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast(T2('اتنسخ اللينك، ابعته لأي حد.','Link copied. Send it to anyone.'), 'success'); }
  catch(e){ toast(url, 'success'); }
}
function gmShare(type, id, title){ return gmShareLink(gmItemUrl(type, id), title); }
async function gmOpenDeepLink(){
  if(!data.profile || state.__deepDone) return;
  const m = location.search.match(/[?&]i=(job|housing):([^&]+)/);
  if(!m) return;
  state.__deepDone = true;
  const type = m[1], id = decodeURIComponent(m[2]);
  const kind = type === 'job' ? 'jobs' : 'housing';
  const nap = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  let item = null;
  for(let i = 0; i < 25 && !item; i++){
    const l = (window.EXT && EXT.sb) ? EXT.sb.slList(kind) : null;
    if(l && l.length){ item = l.find(function(x){ return x.id === id; }) || null; if(!item) break; }
    if(!item) await nap(400);
  }
  if(!item && window.EXT && EXT.sb){
    try {
      if(type === 'job' && id.indexOf('imp-') === 0){
        const r = await EXT.sb.sbFetch('/rest/v1/imported_jobs?id=eq.' + encodeURIComponent(id.slice(4)) + '&select=id,source_name,country,city,title,company,job_type,salary,remote,url,posted_at,fetched_at&limit=1');
        const row = r.ok && Array.isArray(r.json) ? r.json[0] : null;
        if(row && window.slMapImp){ item = window.slMapImp(row); const l = EXT.sb.slList('jobs'); if(l && !l.find(function(x){ return x.id === item.id; })) l.unshift(item); }
      } else if(type === 'housing'){
        const r = await EXT.sb.sbFetch('/rest/v1/housing?id=eq.' + encodeURIComponent(id) + '&select=' + encodeURIComponent(SL_COLS.housing) + '&limit=1');
        const row = r.ok && Array.isArray(r.json) ? r.json[0] : null;
        if(row && window.slMap){ item = window.slMap(row); const l = EXT.sb.slList('housing'); if(l && !l.find(function(x){ return x.id === item.id; })) l.unshift(item); }
      }
    } catch(e){}
  }
  if(!item){ toast(T2('الإعلان ده مش موجود أو اتشال.','That listing is gone or was removed.'), 'warn'); return; }
  if(type === 'job'){ state.view = 'jobs'; render(); showJobDetail(item.id); }
  else { state.view = 'housing'; render(); showHousingDetail(item.id); }
}

function renderFullOnboarding(){
  const sess = (window.EXT && EXT.sb && EXT.sb.SH) ? EXT.sb.SH.session : null;
  const sname = sess && sess.name && sess.name !== 'عضو' ? sess.name : '';
  const GBTN = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  const authBlock = (window.EXT && EXT.sb) ? (sess
    ? '<div class="card" style="border-inline-start:4px solid var(--primary)"><b>✅ تم تسجيل دخولك' + (sname ? ' باسم ' + escapeHtml(sname) : '') + '</b><p class="muted small" style="margin:4px 0 0">أكمل الدولة والمدينة للبدء. باقي البيانات اختيارية.</p></div>'
    : '<div class="card"><button class="btn btn-ghost btn-block" type="button" data-action="x_sGoogle" style="gap:10px;min-height:46px">' + GBTN + 'المتابعة بحساب جوجل</button>'
      + '<div class="row" style="margin-top:8px;justify-content:center"><button class="btn btn-ghost btn-sm" type="button" data-action="x_sAuth" data-mode="login">تسجيل الدخول بالبريد</button><button class="btn btn-ghost btn-sm" type="button" data-action="x_sAuth" data-mode="signup">حساب جديد بالبريد</button></div>'
      + '<p class="muted small" style="text-align:center;margin:10px 0 0">أو أدخل بياناتك يدويًا بالأسفل بدون حساب</p></div>') : '';
  const optOpen = sess ? '<details class="x-fold" style="margin:0 0 12px"><summary>بيانات إضافية (اختياري)</summary><div style="padding:0 14px 6px">' : '';
  const optClose = sess ? '</div></details>' : '';
  return `
  <div class="onboarding">
    <div class="hero">
      <img class="hero-logo" src="icons/icon-192.png" alt="غربة مصري" width="120" height="120">
      <h1>مرحبًا بك في غربة مصري</h1>
      <p class="muted">قريب من بلدك، أينما كنت — منصة للمصريين في كل أنحاء العالم.</p>
    </div>
    ${authBlock}
    <div class="card">
      <p class="muted">اكتب بياناتك. تقدر تغيّرها بعدين. بياناتك محفوظة على جهازك.</p>
      <form data-form="onboard">
        <label class="field"><span>الاسم أو الاسم المستعار *</span><input name="name" required maxlength="60" value="${escapeHtml(sname)}"></label>
        <label class="field"><span>الدولة الحالية *</span>
          <input name="country" list="countriesList" required placeholder="اكتب أو اختر الدولة" autocomplete="off">
          <datalist id="countriesList">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
        </label>
        <label class="field"><span>المدينة الحالية *</span><input name="city" required maxlength="60"></label>
        ${optOpen}
        <label class="field"><span>المحافظة المصرية (اختياري)</span>
          <select name="homeGovernorate">
            <option value="">— بدون —</option>
            ${EGYPT_GOVERNORATES.map(g => '<option value="' + escapeHtml(g) + '">' + escapeHtml(g) + '</option>').join('')}
          </select>
        </label>
        <label class="field"><span>المدينة/المركز المصري (اختياري)</span><input name="homeCity" maxlength="60"></label>
        <label class="field"><span>القرية/المنطقة (اختياري)</span><input name="homeVillage" maxlength="60"></label>
        <label class="field"><span>مجال العمل أو المهنة</span>
          <select name="jobField">${JOB_FIELDS.map(f => '<option value="' + escapeHtml(f) + '">' + escapeHtml(f) + '</option>').join('')}</select>
        </label>
        <label class="field"><span>هل تبحث عن عمل؟</span>
          <select name="lookingForJob"><option value="no">لا</option><option value="yes">نعم</option></select>
        </label>
        <label class="field"><span>هل تبحث عن سكن؟</span>
          <select name="lookingForHousing"><option value="no">لا</option><option value="yes">نعم</option></select>
        </label>
        <label class="field"><span>اللغة المفضلة للمساعد</span>
          <select name="assistantLang"><option value="ar">العربية</option><option value="en">English</option></select>
        </label>
        ${optClose}
        <button type="submit" class="btn btn-primary btn-block">ابدأ الاستخدام</button>
      </form>
    </div>
  </div>`;
}

function suggestedJobs(){
  if(!data.profile) return [];
  const p = data.profile;
  const sh = window.EXT && EXT.sb ? EXT.sb.slList('jobs') : null;
  const pool = (sh && sh.length) ? sh : data.jobs;
  let list = pool.filter(j => j.country === p.country || (p.city && j.city === p.city));
  if(list.length < 2) list = pool.slice(0, 4);
  if(p.jobField && p.jobField !== 'غير محدد'){
    list = list.slice().sort((a,b) => (b.field === p.jobField ? 1 : 0) - (a.field === p.jobField ? 1 : 0));
  }
  return list.slice(0, 4);
}
function suggestedHousing(){
  if(!data.profile) return [];
  const p = data.profile;
  const sh = window.EXT && EXT.sb ? EXT.sb.slList('housing') : null;
  const pool = (sh && sh.length) ? sh : data.housing;
  let list = pool.filter(h => h.country === p.country || (p.city && h.city === p.city));
  if(list.length < 2) list = pool.slice(0, 4);
  return list.slice(0, 4);
}
function getRegionNews(){
  if(!data.profile) return [];
  const gov = data.profile.homeGovernorate;
  if(!gov) return data.news.filter(n => n.scope === 'region');
  return data.news.filter(n => n.scope === 'region' && (!n.gov || n.gov === gov));
}
function homeLiveNews(){
  const out = [];
  try { feedsForView().forEach(f => { const e = live.cache[f.key]; if(e) e.items.forEach(i => out.push(i)); }); } catch(e){}
  /* اليومية اللي بيجددها الريبو كل يوم (live/news.json) كانت بتتعرض في شاشة الأخبار بس،
     فالصفحة الرئيسية كانت بتفضل على كاش الـRSS القديم. بنضمها هنا كمان. */
  try {
    const srv = (window.GM_LIVE_NEWS && window.GM_LIVE_NEWS.items) || [];
    srv.forEach(n => out.push({id:'srv-' + (n.link || n.title), kind:'news', scope:'egypt', country:'', gov:'', title:n.title, content:n.summary || '', source:n.source, ts:n.ts || 0, link:n.link, live:true, srv:true}));
  } catch(e){}
  const seen = {};
  const uniq = out.filter(i => { const t = i.title || ''; if(!t || seen[t]) return false; seen[t] = 1; return true; });
  return uniq.sort((a,b) => newsTs(b) - newsTs(a)).slice(0, 3);
}
function renderHome(){
  const p = data.profile;
  if(window.EXT && EXT.sb){ EXT.sb.slEnsure('jobs'); EXT.sb.slEnsure('housing'); }
  setTimeout(() => { try { loadLiveNews(false); } catch(e){} }, 0);
  const jobs = suggestedJobs();
  const housing = suggestedHousing();
  let regionNews = getRegionNews().slice(0,3);
  if(!regionNews.length) regionNews = homeLiveNews();
  const jobsHtml = `<div class="section-header"><h2>${p.lookingForJob ? 'وظائف مقترحة لك' : 'وظائف'}</h2><button type="button" data-view="jobs">عرض الكل</button></div>
    ${jobs.length ? jobs.map(jobCardBrief).join('') : '<div class="empty">' + ((window.EXT && EXT.sb && EXT.sb.SL && (EXT.sb.SL.jobsLoading || !EXT.sb.SL.jobsAt)) ? T2('جارٍ تحميل الوظائف...','Loading jobs...') : 'لا توجد وظائف مقترحة حاليًا. استعرض قسم الوظائف.') + '</div>'}`;
  const housingHtml = `<div class="section-header"><h2>${p.lookingForHousing ? 'سكن مقترح لك' : 'سكن'}</h2><button type="button" data-view="housing">عرض الكل</button></div>
    ${housing.length ? housing.map(housingCardBrief).join('') : '<div class="empty">' + ((window.EXT && EXT.sb && EXT.sb.SL && (EXT.sb.SL.housingLoading || !EXT.sb.SL.housingAt)) ? T2('جارٍ تحميل السكن...','Loading housing...') : 'لا يوجد سكن مقترح حاليًا. استعرض قسم السكن.') + '</div>'}`;
  const housingFirst = p.lookingForHousing && !p.lookingForJob;
  return `
  <div class="container">
    <div class="hero">
      <div class="hero-row">
        <div class="hero-id">
          <h1>أهلاً ${escapeHtml(gmDisplayName(p))}</h1>
          <p class="muted">${escapeHtml(p.country)} — ${escapeHtml(p.city)}${p.homeGovernorate ? ' | الأصل: ' + escapeHtml(p.homeGovernorate) : ''}</p>
        </div>
        <div class="hero-ava" aria-hidden="true">${escapeHtml(String(gmDisplayName(p) || 'غ').trim().charAt(0) || 'غ')}</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-view="profile" type="button">تغيير الموقع أو البيانات</button>
    </div>
    ${gmSyncNudge()}
    ${gmSigninNudge()}
    ${goalCard(p)}
    ${window.EXT ? EXT.homeTop() : ''}
    <form class="search-box" data-form="homeSearch">
      <input name="q" placeholder="${T2('ابحث في كل التطبيق: وظائف، سكن، أدلة، نصائح…','Search everything…')}" autocomplete="off" enterkeyhint="search" aria-label="${T2('بحث شامل','Global search')}">
      <button type="submit">بحث</button>
    </form>
    <div class="shortcuts home6">
      <button data-view="map" type="button"><span data-ic="a-map"></span><span>الخريطة</span></button>
      <button data-view="jobs" type="button"><span data-ic="a-jobs"></span><span>الوظائف</span></button>
      <button data-view="housing" type="button"><span data-ic="a-housing"></span><span>السكن</span></button>
      <button data-view="news" type="button"><span data-ic="a-news"></span><span>أخبار بلدي</span></button>
      <button data-view="services" type="button"><span data-ic="a-guides"></span><span>الخدمات</span></button>
      <button data-view="cities" type="button"><span data-ic="a-community"></span><span>المجتمع</span></button>
    </div>
    ${housingFirst ? housingHtml + jobsHtml : jobsHtml + housingHtml}
    <div class="section-header"><h2>أخبار بلدي</h2><button type="button" data-view="news">عرض الكل</button></div>
    ${gmEn() ? '<p class="muted small" data-no-i18n>Headlines are live from Egyptian news sources and appear as published, in Arabic or English, not translated.</p>' : ''}
    ${regionNews.length ? regionNews.map(n => (n.url || n.link) && typeof newsItemCard === 'function' ? newsItemCard(n) : newsCard(n)).join('') : '<div class="empty">لا توجد أخبار لمنطقتك حاليًا.</div>'}
  </div>`;
}
function jobCardBrief(job){
  const isRemote = !job.isDemo && !!apiConfig.connected;
  return `
  <div class="card job-card">
    <div class="job-title"><span data-no-i18n>${escapeHtml(job.title)}</span> ${isRemote ? '<span class="badge badge-remote">من الخادم</span>' : ''} ${state._jaNewIds && state._jaNewIds.indexOf(job.id) !== -1 ? '<span class="badge badge-new">جديد</span>' : ''}</div>
    <div class="job-meta">
      <span>${ic('pin')} ${escapeHtml(job.country)}${job.city ? ' - ' + escapeHtml(job.city) : ''}</span>
      <span>${ic('coins')} ${escapeHtml(job.salary || 'غير محدد')}</span>
    </div>
    ${job.imported ? '' : `<div class="job-meta">
      <span>${ic('clock')} ${escapeHtml(job.hours || 'غير محدد')}</span>
      <span>${ic('tag')} ${escapeHtml(job.field || 'غير محدد')}</span>
    </div>`}
    ${job.imported ? `<div class="job-meta"><span>${ic('briefcase')} ${escapeHtml(job.company || 'شركة غير مذكورة')}</span><span>${escapeHtml(timeAgo(job.createdAt))}</span></div>
      <div class="job-meta"><span class="badge badge-remote">مستورد من ${escapeHtml(job.source)}</span>${job.remote ? '<span class="badge">عن بعد</span>' : ''}</div>`
      : (job.shared ? `<div class="job-meta"><span>${ic('user')} ${escapeHtml(job.author)}</span><span>${escapeHtml(timeAgo(job.createdAt))}</span></div><div class="job-meta"><span class="badge badge-verified">نشره مستخدم</span></div>` : '')}
    <div class="job-actions">
      <button class="btn btn-primary btn-sm" type="button" data-action="openJobDetail" data-id="${escapeHtml(job.id)}">التفاصيل</button>
      ${job.imported ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer nofollow">الإعلان الأصلي</a>` : `<button class="btn btn-ghost btn-sm" type="button" data-action="interestJob" data-id="${escapeHtml(job.id)}">أنا مهتم</button>`}
      <button class="btn btn-ghost btn-sm" type="button" data-action="saveJob" data-id="${escapeHtml(job.id)}">حفظ</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="x_apFromJob" data-id="${escapeHtml(job.id)}">سجّلت تقديمي</button>
    </div>
  </div>`;
}
function housingCardBrief(h){
  const isRemote = !h.isDemo && !!apiConfig.connected;
  return `
  <div class="card job-card">
    ${h.photos && h.photos.length ? '<img class="gm-phcard" loading="lazy" decoding="async" alt="" src="' + escapeHtml(gmPhotoUrl(h.photos[0])) + '">' : ''}
    <div class="job-title"><span data-no-i18n>${escapeHtml(h.title)}</span> ${h.shared ? '<span class="badge badge-remote">' + T2('إعلان عضو','Member\'s listing') + '</span>' : ''}</div>
    <div class="job-meta">
      <span>${ic('pin')} ${escapeHtml(h.country)} - ${escapeHtml(h.city)}</span>
      <span>${ic('coins')} ${escapeHtml(h.price || 'غير محدد')}</span>
    </div>
    <div class="job-meta"><span>${ic('home')} ${escapeHtml(h.kind)}</span>${houseFacts(h).map(f => '<span>' + escapeHtml(f) + '</span>').join('')}${h.availableFrom ? '<span>' + escapeHtml(T2('متاح من ','Available ') + h.availableFrom) + '</span>' : ''}${(h.lat != null && h.lon != null) ? '<span>' + escapeHtml(T2('موقع دقيق على الخريطة','Exact map pin')) + '</span>' : ''}</div>
    ${h.shared ? `<div class="job-meta"><span>${ic('user')} ${h.byTeam ? '<span data-no-i18n>' + T2('فريق التطبيق','App team') + '</span>' : escapeHtml(h.author)}</span><span>${escapeHtml(timeAgo(h.createdAt))}</span></div>` : ''}
    ${h.shared && h.phone ? gmContactBtns(h) : ''}
    <div class="job-actions">
      <button class="btn btn-primary btn-sm" type="button" data-action="openHousingDetail" data-id="${escapeHtml(h.id)}">التفاصيل</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="interestHousing" data-id="${escapeHtml(h.id)}">أنا مهتم</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="saveHousing" data-id="${escapeHtml(h.id)}">حفظ</button>
    </div>
  </div>`;
}
function newsCard(n){
  return `
  <div class="card">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
      <strong>${escapeHtml(n.title)}</strong>
      
    </div>
    <p class="muted small">${escapeHtml(n.source || '')}${n.date ? ' — ' + escapeHtml(fmtDate(n.date)) : ''}</p>
    <p>${escapeHtml(n.content)}</p>
    <div class="row">${saveBtn('saveNews', n.id, 'news')}</div>
  </div>`;
}

const CITY_ALIAS = {'munich':['münchen'],'cologne':['köln'],'vienna':['wien'],'rome':['roma'],'milan':['milano'],'naples':['napoli'],'turin':['torino'],'prague':['praha'],'copenhagen':['københavn'],'gothenburg':['göteborg'],'seville':['sevilla'],'the hague':['den haag'],'florence':['firenze']};
function cityMatch(cityVal, want){
  const c = String(cityVal||'').toLowerCase(), w = String(want||'').toLowerCase();
  if(c.indexOf(w) !== -1) return true;
  return (CITY_ALIAS[w] || []).some(a => c.indexOf(a) !== -1);
}
/* Search inside imported-job descriptions on the server, only when the user searches (descriptions are not downloaded with the list). */
let _dsTok = 0;
async function descSearch(q){
  const tok = ++_dsTok;
  q = String(q || '');
  if(!q.trim()){ state.descHits = null; return; }
  try {
    const cols = ['title','company','city','country','description'];
    const clean = s => String(s).replace(/[^\p{L}\p{N} \-]/gu, '').trim();
    const groups = qGroups(q).map(g => g.map(clean).filter(a => a.length >= 2)).filter(g => g.length);
    if(!groups.length) return;
    const andv = '(' + groups.map(g => 'or(' + g.map(a => cols.map(c => c + '.ilike.*' + a + '*').join(',')).join(',') + ')').join(',') + ')';
    const r = await EXT.sb.sbFetch('/rest/v1/imported_jobs?select=id&and=' + encodeURIComponent(andv) + '&limit=1000');
    if(tok !== _dsTok || !r.ok || !Array.isArray(r.json)) return;
    state.descHits = {q: q, ids: new Set(r.json.map(x => String(x.id)))};
    if(state.view === 'jobs' && state.jobFilter && state.jobFilter.q === q) render();
  } catch(e){}
}

/* لغة الإعلان: تقدير من نص العنوان فقط (مش شرط اللغة المطلوبة). الوصف الكامل مش موجود في القائمة. */
const JL_EN = /\b(engineer|manager|developer|assistant|driver|sales|worker|nurse|technician|specialist|cook|chef|cleaner|warehouse|operator|analyst|designer|consultant|officer|coordinator|supervisor|representative|administrator|accountant|mechanic|electrician|welder|teacher|agent|associate|executive|director|lead|senior|junior|support|service|customer|team|full[- ]?time|part[- ]?time|remote|driver|delivery|security|receptionist|barista|waiter|waitress|kitchen|production|logistics|maintenance|construction|labou?rer|helper|cashier|and|the|for|with|of|in|intern|internship|marketing|content|community|recovery|heavy|truck|required|data|platform|product|account|executive|art|software|cooks?|drivers?)\b/i;
const JL_LOCAL = /[äöüßéèêàùçîôâœñ¿¡]|\b(und|für|mit|bei|als|oder|sie|wir|gesucht|mitarbeiter|fachkraft|helfer|stelle|vollzeit|teilzeit|monteur|kraft|m\/w\/d|w\/m\/d|w\/d\/m|m\/f\/d|f\/m\/x|h\/f|hf|di|della|del|per|con|presso|addetto|addetta|operaio|autista|magazziniere|cuoco|camerie?re|de|du|des|pour|chez|avec|ouvrier|cariste|chauffeur|vendeur|vendeuse|el|la|los|las|para|con|en|una|un)\b/i;
function jobTitleLang(job){
  const t = String((job && job.title) || '');
  if(/[\u0600-\u06FF]/.test(t)) return 'ar';
  const t2 = t.replace(/\(\s*[mwdx*]\s*[\/|*]\s*[mwdx*](?:\s*[\/|*]\s*[mwdx*])?\s*\)/ig, ' ').replace(/\b[mwd]\/[mwd](?:\/[mwd])?\b/ig, ' ');
  const loc = JL_LOCAL.test(t2), en = JL_EN.test(t2);
  if(en && !loc) return 'en';
  if(loc && !en) return 'local';
  return '';
}
function filteredJobs(src){
  const f = state.jobFilter;
  return (src || data.jobs).filter(j => {
    if(f.q){
      const hay = normAr((j.title||'')+' '+(j.company||'')+' '+(j.country||'')+' '+(j.city||'')+' '+(j.field||'')+' '+(j.description||''));
      if(!qMatch(hay, qGroups(f.q))){
        const dh = state.descHits;
        if(!(j.imported && dh && dh.q === f.q && dh.ids.has(String(j.id).replace(/^imp-/, '')))) return false;
      }
    }
    if(f.country && j.country !== f.country) return false;
    if(f.city && !cityMatch(j.city, f.city)) return false;
    if(f.field && j.field !== f.field) return false;
    if(f.type && j.type !== f.type) return false;
    if(f.lang){ const jl = jobTitleLang(j);
      if(f.lang === 'en' && jl !== 'en') return false;
      if(f.lang === 'ar' && jl !== 'ar') return false;
      if(f.lang === 'enar' && jl !== 'en' && jl !== 'ar') return false;
      if(f.lang === 'local' && jl !== 'local') return false; }
    if(f.origin === 'user' && j.imported) return false;
    if(f.origin === 'imported' && !j.imported) return false;
    return true;
  });
}
function jobsSourcesNote(f){
  const SL = EXT.sb.SL, st0 = Array.isArray(SL.status) ? SL.status : [];
  const st = window.slSrcOk ? st0.filter(window.slSrcOk) : st0;   /* المصادر اللي اتشالت ما تظهرش في السطر ده */
  const okSrc = st.filter(x => x.ok && x.last_ok);
  const bad = st.filter(x => x.ok === false);
  let h = '';
  if(okSrc.length){
    const grp = {}; okSrc.forEach(x => { (grp[x.source_name] = grp[x.source_name] || []); if(grp[x.source_name].indexOf(x.country) === -1) grp[x.source_name].push(x.country); });
    const euC = (window.GM_LOCALSRC && GM_LOCALSRC.euresCountries) ? GM_LOCALSRC.euresCountries() : [];
    if(euC.length) grp['EURES'] = euC;
    const names = Object.keys(grp).map(n => n + ' (' + (grp[n].length > 3 ? grp[n].length + ' دولة' : grp[n].join('، ')) + ')');
    const last = Math.max(Math.max.apply(null, okSrc.map(x => Date.parse(x.last_ok) || 0)), SL.liveJobsAt || 0);
    h += '<p class="muted small">وظائف مستوردة من مصادر خارجية: ' + names.map(escapeHtml).join('، ') + '. كل إعلان مستورد عليه اسم مصدره ورابط الإعلان الأصلي، والتقديم يتم على موقع المصدر. آخر تحديث ' + escapeHtml(timeAgo(last)) + '.' + (grp['Adzuna'] ? ' وظائف Adzuna من <a href="https://www.adzuna.com" target="_blank" rel="noopener noreferrer">Adzuna</a>.' : '') + '</p>';
  }
  if(bad.length) h += '<p class="muted small">تعذّر آخر تحديث من: ' + bad.map(x => escapeHtml(x.source_name + ' (' + x.country + ')')).slice(0, 6).join('، ') + '. تظهر آخر نسخة محفوظة.</p>';
  if(SL.impFailed) h += '<p class="muted small">تعذّر تحميل الوظائف المستوردة الآن.</p>';
  if(f.country && f.country !== 'عن بعد' && !okSrc.some(x => x.country === f.country) && !(window.GM_LOCALSRC && GM_LOCALSRC.ok(f.country)))
    h += '<p class="muted small">لا يوجد مصدر وظائف مستورد شغّال لـ ' + escapeHtml(f.country) + ' حتى الآن.</p>';
  return h;
}
function quickChips(kind, f){
  const p = data.profile || {};
  const c = p.country || '', city = p.city || '';
  const J = function(ar, e){ return gmEn() ? e : ar; };
  const inCountry = !!(c && f.country === c && !f.city);
  const inCity = !!(city && f.city === city);
  let h = '<div class="chips">';
  h += '<button type="button" class="' + ((!f.country && !f.city) ? 'active' : '') + '" data-action="quickFilter" data-kind="' + kind + '" data-scope="all">' + J('الكل','All') + '</button>';
  if(c) h += '<button type="button" class="' + (inCountry ? 'active' : '') + '" data-action="quickFilter" data-kind="' + kind + '" data-scope="country">' + escapeHtml(J('في ','In ') + c) + '</button>';
  if(city) h += '<button type="button" class="' + (inCity ? 'active' : '') + '" data-action="quickFilter" data-kind="' + kind + '" data-scope="city">' + escapeHtml(J('في ','In ') + city) + '</button>';
  h += '<button type="button" data-action="x_watchCity">' + J('نبّهني على الجديد','Alert me about new ones') + '</button>';
  return h + '</div>';
}
function gmLoadingBlock(kind){
  /* first open has to pull thousands of listings, so the screen shows shape and progress instead of one grey line */
  const en = gmEn();
  const msg = kind === 'housing'
    ? (en ? 'Bringing the rental listings...' : 'بنجيب إعلانات السكن...')
    : (en ? 'Bringing the job listings...' : 'بنجيب إعلانات الوظائف...');
  const sub = en ? 'The first load on a slow connection can take a few seconds. This screen fills in by itself.'
                 : 'أول تحميل على شبكة بطيئة بياخد كام ثانية. الشاشة بتتعبّى لوحدها.';
  let sk = '';
  for(let i = 0; i < 3; i++){
    sk += '<div class="card gm-skel"><span class="gm-skel-l w70"></span><span class="gm-skel-l w45"></span><span class="gm-skel-l w55"></span></div>';
  }
  return '<div class="gm-loading" role="status" aria-live="polite"><div class="gm-spin" aria-hidden="true"></div>'
    + '<div><b>' + msg + '</b><div class="muted small" style="margin-top:2px">' + sub + '</div></div></div>' + sk;
}
function renderJobs(){
  /* أول ما تفتح الوظائف، الفلتر يبدأ على دولة المستخدم بدل ما يعرض كل الدول.
     لو مسحها بنفسه (أو ضغط إعادة تعيين) ما نرجّعهاش تلقائيًا. */
  if(!state.jobCountryInit && data.profile && data.profile.country){
    state.jobCountryInit = 1;
    if(!state.jobFilter.country && !state.jobFilter.q) state.jobFilter.country = data.profile.country;
  }
  const f = state.jobFilter;
  const sbx = window.EXT && EXT.sb ? EXT.sb : null;
  if(sbx) sbx.slEnsure('jobs');
  const shared = sbx ? sbx.slList('jobs') : null;
  if(sbx && !shared && !EXT.sb.SL.jobsFailed) return '<div class="container"><h1>الوظائف</h1>' + gmLoadingBlock('jobs') + '</div>';
  const list = shared ? filteredJobs(shared) : filteredJobs();
  const jaC = (window.jaCountry ? window.jaCountry() : '');
  /* Compute the new set once per country and keep it sticky across re-renders;
     mark the country seen a few seconds after the list is actually on screen. */
  if(shared && window.jaNotifOn && window.jaNotifOn()){
    if(state._jaFor !== jaC){ state._jaFor = jaC; state._jaNewIds = window.jaNewList(jaC).map(j => j.id); }
  } else { state._jaNewIds = []; }
  const jaBanner = state._jaNewIds.length
    ? '<div class="demo-banner" style="border-color:#16a34a">🔔 عندك <b>' + state._jaNewIds.length + '</b> وظيفة جديدة في ' + escapeHtml(jaC) + ' منذ آخر زيارة. الجديد عليه علامة خضراء.</div>'
    : '';
  if(shared && jaC && window.jaMarkSeen){
    clearTimeout(state._jaT);
    state._jaT = setTimeout(function(){ window.jaMarkSeen(jaC); }, 8000);
  }
  const banner = shared && !EXT.sb.SL.jobsFailed
    ? 'إعلانات مشتركة: ما تنشره بعد تسجيل الدخول يراه كل مستخدمي التطبيق مع اسمك الظاهر. لا تتم مراجعة الإعلانات قبل ظهورها، والإعلان الذي يبلّغ عنه 5 أشخاص يختفي. <a href="#" data-action="x_sPrivacy">ملاحظة الخصوصية</a>'
    : (shared
      ? 'لا يوجد اتصال الآن. تعرض آخر نسخة محفوظة على جهازك، والنشر غير متاح حتى يعود الاتصال.'
      : 'تعذّر الاتصال بالخادم المشترك. لا توجد إعلانات لعرضها الآن، وأي إعلان تضيفه سيبقى على جهازك فقط حتى يعود الاتصال. <button class="btn btn-ghost btn-sm" type="button" data-action="x_slRetry" data-kind="jobs">' + T2('جرّب تاني', 'Try again') + '</button>');
  return `
  <div class="container">
    <h1>الوظائف</h1>
    <div class="demo-banner">${banner}</div>
    ${EXT.sb.shAuthBar()}
    ${quickChips('jobs', f)}
    <form class="card" data-form="jobFilter">
      <label class="field"><span>بحث</span><input name="q" value="${escapeHtml(f.q)}" placeholder="اسم الوظيفة أو الوصف" autocomplete="off"></label>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>الدولة</span>
          <input name="country" list="countriesList2" value="${escapeHtml(f.country)}" placeholder="أي دولة" autocomplete="off">
          <datalist id="countriesList2">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>المدينة</span><input name="city" value="${escapeHtml(f.city)}" placeholder="أي مدينة" autocomplete="off"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>المجال</span>
          <select name="field">
            <option value="">الكل</option>
            ${JOB_FIELDS.map(x => '<option value="' + escapeHtml(x) + '"' + (x === f.field ? ' selected' : '') + '>' + escapeHtml(x) + '</option>').join('')}
          </select>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>نوع العمل</span>
          <select name="type">
            <option value="">الكل</option>
            ${JOB_TYPES.map(x => '<option value="' + escapeHtml(x) + '"' + (x === f.type ? ' selected' : '') + '>' + escapeHtml(x) + '</option>').join('')}
          </select>
        </label>
      </div>
      <label class="field"><span>مصدر الإعلان</span>
        <select name="origin">
          <option value="">الكل</option>
          <option value="user"${f.origin === 'user' ? ' selected' : ''}>نشرها مستخدمو التطبيق</option>
          <option value="imported"${f.origin === 'imported' ? ' selected' : ''}>مستوردة من مواقع وظائف</option>
        </select>
      </label>
      <label class="field"><span>${T2('لغة الإعلان','Listing language')}</span>
        <select name="lang">
          <option value="">${T2('الكل','All')}</option>
          <option value="enar"${f.lang === 'enar' ? ' selected' : ''}>${T2('إنجليزي أو عربي','English or Arabic')}</option>
          <option value="en"${f.lang === 'en' ? ' selected' : ''}>${T2('إعلان بالإنجليزي','Written in English')}</option>
          <option value="ar"${f.lang === 'ar' ? ' selected' : ''}>${T2('إعلان بالعربي','Written in Arabic')}</option>
          <option value="local"${f.lang === 'local' ? ' selected' : ''}>${T2('بلغة البلد','Written in the local language')}</option>
        </select>
        <small class="muted">${T2('الإنجليزي أو العربي غالبًا معناه مش محتاج لغة البلد، لكن ده تقدير من عنوان الإعلان بس. اقرأ الوصف الكامل وتأكد قبل التقديم.','English or Arabic usually means no local language is needed, but this is estimated from the listing title only. Read the full description and confirm before applying.')}</small>
      </label>
      <div class="row">
        <button type="submit" class="btn btn-primary">تطبيق</button>
        <button type="button" class="btn btn-ghost" data-action="resetJobFilter">إعادة تعيين</button>
        <button type="button" class="btn btn-ghost" data-action="openAddJob">إضافة إعلان</button>
      </div>
    </form>
    ${window.renderJobAlertsCard ? renderJobAlertsCard() : ''}
    ${jaBanner}
    ${(window.GM_LOCALSRC && f.country) ? GM_LOCALSRC.html(f.country) : ''}
    <div class="section-header"><h2>النتائج (${list.length})</h2></div>
    ${shared ? jobsSourcesNote(f) : ''}
    ${list.length ? list.slice(0, state.jobLimit || 40).map(jobCardBrief).join('') + (list.length > (state.jobLimit || 40) ? '<button type="button" class="btn btn-ghost" data-action="moreJobs" style="width:100%;margin-top:8px">عرض المزيد (' + (list.length - (state.jobLimit || 40)) + ')</button>' : '') : (shared ? '<div class="empty">' + ((f.q || f.country || f.city || f.field || f.type || f.origin) ? 'لا توجد وظائف مطابقة للفلاتر.' : 'لا توجد إعلانات وظائف بعد. كن أول من ينشر.') + '</div>' : '<div class="empty">لا توجد وظائف مطابقة للفلاتر.</div>')}
    ${(window.GM_REMOTE ? GM_REMOTE.html((data.profile && data.profile.country) || '') : '')}
  </div>`;
}

function filteredHousing(src){
  const f = state.housingFilter;
  return (src || data.housing).filter(h => {
    if(f.q){
      const q = f.q.toLowerCase();
      const hay = ((h.title||'')+' '+(h.country||'')+' '+(h.city||'')+' '+(h.kind||'')+' '+(h.description||'')).toLowerCase();
      if(hay.indexOf(q) === -1) return false;
    }
    if(f.country && h.country !== f.country) return false;
    if(f.city && (h.city||'').indexOf(f.city) === -1) return false;
    if(f.kind && h.kind !== f.kind) return false;
    if(f.maxPrice){
      const cur = f.currency || defaultCurrency();
      const num = parseFloat((h.price||'').replace(/[^0-9.]/g, ''));
      if(isNaN(num)) return false;
      const hc = priceCurrency(h.price);
      if(hc && hc !== cur) return false;
      if(num > parseFloat(f.maxPrice)) return false;
    }
    return true;
  });
}
function renderHousing(){
  const f = state.housingFilter;
  const sbx = window.EXT && EXT.sb ? EXT.sb : null;
  if(sbx) sbx.slEnsure('housing');
  const shared = sbx ? sbx.slList('housing') : null;
  if(sbx && !shared && !EXT.sb.SL.housingFailed) return '<div class="container"><h1>السكن</h1>' + gmLoadingBlock('housing') + (window.GM_HOUSING_LINKS ? GM_HOUSING_LINKS.html(f.country || data.profile.country) : '') + '</div>';
  const list = shared ? filteredHousing(shared) : filteredHousing();
  const banner = shared && !EXT.sb.SL.housingFailed
    ? 'إعلانات مشتركة: ما تنشره بعد تسجيل الدخول يراه كل مستخدمي التطبيق مع اسمك الظاهر. لا تتم مراجعة الإعلانات قبل ظهورها، والإعلان الذي يبلّغ عنه 5 أشخاص يختفي. <a href="#" data-action="x_sPrivacy">ملاحظة الخصوصية</a>'
    : (shared
      ? 'لا يوجد اتصال الآن. تعرض آخر نسخة محفوظة على جهازك، والنشر غير متاح حتى يعود الاتصال.'
      : 'تعذّر الاتصال بالخادم المشترك. لا توجد إعلانات لعرضها الآن، وأي إعلان تضيفه سيبقى على جهازك فقط حتى يعود الاتصال. <button class="btn btn-ghost btn-sm" type="button" data-action="x_slRetry" data-kind="housing">' + T2('جرّب تاني', 'Try again') + '</button>');
  return `
  <div class="container">
    <h1>السكن</h1>
    <div class="demo-banner">${banner}</div>
    ${EXT.sb.shAuthBar()}
    <form class="card" data-form="housingFilter">
      <label class="field"><span>بحث</span><input name="q" value="${escapeHtml(f.q)}" placeholder="كلمة بحث" autocomplete="off"></label>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>الدولة</span>
          <input name="country" list="countriesList3" value="${escapeHtml(f.country)}" placeholder="أي دولة" autocomplete="off">
          <datalist id="countriesList3">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>المدينة</span><input name="city" value="${escapeHtml(f.city)}" placeholder="أي مدينة" autocomplete="off"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>نوع السكن</span>
          <select name="kind">
            <option value="">الكل</option>
            ${HOUSING_KINDS.map(x => '<option value="' + escapeHtml(x) + '"' + (x === f.kind ? ' selected' : '') + '>' + escapeHtml(x) + '</option>').join('')}
          </select>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>الحد الأقصى للسعر</span><input name="maxPrice" type="number" min="0" value="${escapeHtml(f.maxPrice)}" placeholder="مثال: 2000" autocomplete="off"></label>
        <label class="field" style="flex:1;min-width:100px"><span>العملة</span>
          <select name="currency">${CURRENCIES.map(c => '<option value="' + c + '"' + (c === (f.currency || defaultCurrency()) ? ' selected' : '') + '>' + T2(c, ({'ريال':'SAR','درهم':'AED','جنيه':'EGP','يورو':'EUR','ليرة':'TRY','دينار':'KWD','دولار':'USD'})[c] || c) + '</option>').join('')}</select>
        </label>
      </div>
      <div class="row">
        <button type="submit" class="btn btn-primary">تطبيق</button>
        <button type="button" class="btn btn-ghost" data-action="resetHousingFilter">إعادة تعيين</button>
        <button type="button" class="btn btn-ghost" data-action="openAddHousing">إضافة إعلان</button>
      </div>
    </form>
    <div class="section-header"><h2>النتائج (${list.length})</h2></div>
    ${list.length ? list.map(housingCardBrief).join('') : (shared ? '<div class="empty">لا توجد إعلانات سكن مشتركة بعد. كن أول من ينشر.</div>' : '<div class="empty">لا يوجد سكن مطابق.</div>')}
    ${window.GM_HOUSING_LINKS ? GM_HOUSING_LINKS.html(f.country || data.profile.country) : ''}
  </div>`;
}

function renderPost(p){
  const comments = data.comments.filter(c => c.postId === p.id);
  const isOpen = !!state.openComments[p.id];
  const isBlocked = data.blocked.some(b => b.name === p.author);
  const isMine = /\(أنت\)\s*$/.test(p.author || '');
  const isRemote = !p.isDemo && apiConfig.connected;
  if(isBlocked && !isMine){
    return `
  <div class="post-card">
    <div class="post-head">
      <div>
        <div class="post-author">${escapeHtml(p.author)} <span class="badge badge-demo">محظور</span></div>
        <div class="post-time">تم إخفاء هذا المنشور لأنك حظرت صاحبه.</div>
      </div>
    </div>
    <div class="post-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-action="unblockPostAuthor" data-id="${escapeHtml(p.id)}">إلغاء الحظر</button>
    </div>
  </div>`;
  }
  return `
  <div class="post-card">
    <div class="post-head">
      <div>
        <div class="post-author">${escapeHtml(p.author)} ${isRemote ? '<span class="badge badge-remote">من الخادم</span>' : ''}</div>
        <div class="post-time">${escapeHtml(timeAgo(p.createdAt))}</div>
      </div>
      ${isBlocked ? '<span class="badge badge-demo">محظور</span>' : ''}
    </div>
    <div class="post-body">${escapeHtml(p.body)}</div>
    <div class="post-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-action="likePost" data-id="${escapeHtml(p.id)}">${ic(p.likedByMe ? 'heartfill' : 'heart')} ${p.likes || 0}</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="toggleComments" data-id="${escapeHtml(p.id)}">${ic('message')} تعليقات (${comments.length})</button>
      ${saveBtn('savePost', p.id, 'post')}
      <button class="btn btn-ghost btn-sm" type="button" data-action="reportPost" data-id="${escapeHtml(p.id)}">${ic('alert')} إبلاغ</button>
      ${!isMine ? '<button class="btn btn-ghost btn-sm" type="button" data-action="blockPostAuthor" data-id="' + p.id + '">' + ic('ban') + ' حظر</button>' : ''}
    </div>
    ${isOpen ? `
      <div class="comments">
        ${comments.map(c => `
          <div class="comment">
            <div class="comment-author">${escapeHtml(c.author)}</div>
            <div>${escapeHtml(c.body)}</div>
          </div>
        `).join('')}
        <form data-form="addComment" data-post-id="${escapeHtml(p.id)}" style="display:flex;gap:6px;margin-top:8px">
          <input name="body" placeholder="اكتب تعليقًا..." required maxlength="300" style="flex:1;padding:8px;border:1px solid var(--border);border-radius:8px">
          <button type="submit" class="btn btn-primary btn-sm">إرسال</button>
        </form>
      </div>
    ` : ''}
  </div>`;
}

function asstEn(){ try { if(localStorage.getItem('gm_lang') === 'en') return true; } catch(e){} return !!(data.profile && data.profile.assistantLang === 'en'); }
function asstFit(){
  const sc = document.getElementById('asstScreen');
  if(!sc) return;
  const top = document.querySelector('.topbar');
  const nav = document.querySelector('.bottomnav');
  const th = (top && top.offsetHeight) || 0;
  const nh = (nav && nav.offsetHeight) || 0;
  sc.style.height = Math.max(340, window.innerHeight - th - nh) + 'px';
}
if(!window.__asstFitBound){
  window.__asstFitBound = 1;
  window.addEventListener('resize', function(){ if(document.getElementById('asstScreen')) asstFit(); });
  window.addEventListener('orientationchange', function(){ setTimeout(function(){ if(document.getElementById('asstScreen')) asstFit(); }, 250); });
}
function renderAssistant(){
  const en = asstEn();
  const chips = en
    ? ['Residence permit steps','Tax ID number in my country','How do I find housing?','Emergency numbers']
    : ['خطوات تصريح الإقامة','الرقم الضريبي في بلدي','ألاقي سكن إزاي؟','أرقام الطوارئ'];
  return `
  <div class="asst-screen" id="asstScreen">
    <div class="asst-head">
      <div class="asst-ava"><span data-ic="a-assistant"></span></div>
      <div class="asst-ttl">
        <b>${en ? 'Ask Ghorba Masri' : 'اسأل غربة مصري'}</b>
        <span>${en ? 'Knows the app guides, jobs and housing' : 'عارف أدلة الخدمات والوظايف والسكن'}</span>
      </div>
      <button class="asst-clear" type="button" data-action="clearAssistantChat">${en ? 'Clear' : 'مسح'}</button>
    </div>
    <div class="asst-msgs" id="assistantChat"></div>
    <div class="asst-foot">
      <div class="asst-chips">${chips.map(c => '<button type="button" data-action="assistantChip" data-q="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>').join('')}</div>
      <form class="asst-form" data-form="assistantAsk">
        <input name="q" id="assistantInput" placeholder="${en ? 'Type your question...' : 'اكتب سؤالك...'}" autocomplete="off" required maxlength="600">
        <button type="submit" aria-label="${en ? 'Send' : 'إرسال'}">↑</button>
      </form>
      <details class="asst-disc">
        <summary>${en ? 'About this assistant' : 'عن المساعد'}</summary>
        <p>${en
          ? 'AI assistant. It can be wrong and it is not legal or official advice, so check the official sources. Do not type your national ID, passport number or bank details. Your question is sent to Google Gemini to be answered, and on the free plan Google may use it to improve its products.'
          : 'مساعد ذكاء اصطناعي. ممكن يغلط، ومش نصيحة قانونية أو رسمية، فتحقق دائمًا من الجهات الرسمية. متكتبش رقمك القومي أو رقم الجواز أو بياناتك البنكية. سؤالك بيتبعت لخدمة Google Gemini عشان يترد عليه، ولو المفتاح على الخطة المجانية ممكن جوجل تستخدمه لتحسين خدماتها.'}</p>
      </details>
    </div>
  </div>`;
}
function assistantLinkify(t){
  return t.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}
function asstBidi(html){
  return String(html).split(/(<[^>]+>)/).map(function(seg){
    if(seg.charAt(0) === '<') return seg;
    return seg
      .replace(/([A-Za-z0-9])[.](?=[\s]|$)/g, '$1\u200E.')
      .replace(/([A-Za-z0-9])([,;!?])/g, '$1\u200E$2');
  }).join('');
}
function renderAssistantChat(){
  const el = document.getElementById('assistantChat');
  if(!el) return;
  const en = asstEn();
  if(state.assistantChat.length === 0){
    el.innerHTML = '<div class="msg bot">' + (en
      ? 'Hi. Ask me about a service in the guides (residence permit, tax ID, health insurance, driving licence, translation, CV), about housing or jobs, or about any section of the app.'
      : 'أهلاً. اسألني عن أي خدمة في أدلة الخدمات (الإقامة، الرقم الضريبي، التأمين الصحي، رخصة القيادة، الترجمة، السيرة الذاتية)، أو عن السكن والوظايف، أو عن أي قسم في التطبيق.') + '</div>';
    return;
  }
  el.innerHTML = state.assistantChat.map(m => {
    if(m.nokey) return '<div class="asst-fallback" data-no-i18n dir="auto"><b>' + (en ? 'The assistant is not switched on yet' : 'المساعد الذكي لسه مش متفعّل') + '</b>'
      + (en ? 'The AI key is not set up, so I cannot answer questions here right now. The app guides work without it.' : 'مفتاح الذكاء الاصطناعي لسه ما اتحطش، فمش قادر أرد على الأسئلة هنا دلوقتي. أدلة الخدمات شغالة عادي من غير المفتاح.')
      + '<div class="row"><button type="button" class="btn btn-primary btn-sm" data-view="svc">' + (en ? 'Open the service guides' : 'افتح أدلة الخدمات') + '</button>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-view="country">' + (en ? 'Country guide' : 'دليل الدولة') + '</button></div></div>';
    return '<div class="msg ' + m.role + '" data-no-i18n dir="auto">' + (m.role === 'bot' ? asstBidi(assistantLinkify(escapeHtml(m.text))) : escapeHtml(m.text)) + (m.err ? ' <button type="button" class="btn btn-ghost btn-sm" data-action="assistantRetry">' + (en ? 'Try again' : 'حاول تاني') + '</button>' : '') + '</div>';
  }).join('')
    + (state.assistantBusy ? '<div class="msg bot muted">...</div>' : '');
  el.scrollTop = el.scrollHeight;
}
function assistantErrorText(r){
  const en = asstEn();
  const code = (r && r.code) || '';
  const scope = (r && r.scope) || '';
  if(code === 'rate_limited' && scope === 'ip') return en ? 'You reached the daily question limit. Try again tomorrow.' : 'وصلت للحد اليومي من الأسئلة. جرّب تاني بكرة.';
  if(code === 'rate_limited' || code === 'busy') return en ? 'The assistant is busy right now. Try again in a little while.' : 'المساعد مشغول دلوقتي. جرّب تاني بعد شوية.';
  if(code === 'not_configured') return en ? 'The AI assistant is not switched on right now.' : 'المساعد الذكي مش متفعّل حاليًا.';
  if(code === 'blocked') return en ? 'I cannot answer that one. Try wording it differently.' : 'مش قادر أرد على السؤال ده. جرّب تصيغه بطريقة تانية.';
  if(code === 'offline') return en ? 'No internet connection. Try again.' : 'مفيش اتصال بالإنترنت. جرّب تاني.';
  return en ? 'Could not reach the assistant right now. Try again.' : 'تعذّر الوصول للمساعد دلوقتي. جرّب تاني.';
}
async function assistantAskServer(q){
  const en = asstEn();
  const sbx = window.EXT && EXT.sb ? EXT.sb : null;
  if(!sbx || !sbx.SB) return {ok:false, code:'offline'};
  const history = state.assistantChat.slice(0, -1).slice(-6).filter(m => !m.err).map(m => ({role: m.role === 'user' ? 'user' : 'bot', text: m.text}));
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
  try {
    const res = await fetch(sbx.SB.url + '/functions/v1/assistant', {
      method:'POST',
      headers:{apikey:sbx.SB.key, Authorization:'Bearer ' + sbx.SB.key, 'Content-Type':'application/json'},
      body: JSON.stringify({q:q, lang: en ? 'en' : 'ar', country:(data.profile && data.profile.country) || '', city:(data.profile && data.profile.city) || '', history:history}),
      signal: ctl.signal
    });
    let j = null; try { j = await res.json(); } catch(e){}
    if(res.ok && j && j.answer) return {ok:true, answer:String(j.answer)};
    return {ok:false, code:(j && j.error) || ('HTTP ' + res.status), scope:(j && j.scope) || ''};
  } catch(e){ return {ok:false, code:'offline'}; }
  finally { clearTimeout(to); }
}
function renderTools(){
  const tabs = [
    {key:'expenses', label:'المصروفات'},
    {key:'tasks', label:'المهام'},
    {key:'saved', label:'المحفوظات'}
  ];
  let body = '';
  if(state.toolsTab === 'guide'){
    body = `
      <div class="demo-banner">معلومات عامة فقط، ليست نصائح قانونية أو رسمية.</div>
      <div class="card">
        <h3>${escapeHtml(data.profile.country)}</h3>
        <p class="muted">معلومات عامة. تحقق من المصادر الرسمية. تفاصيل بلدك وأرقام الطوارئ في «المزيد» ← «دليل الدولة».</p>
        <ul>
          <li>تحقق من متطلبات الإقامة من السفارة.</li>
          <li>احتفظ بنسخ وثائقك.</li>
          <li>اعرف أرقام الطوارئ.</li>
          <li>استخدم البنوك الرسمية للتحويلات.</li>
        </ul>
      </div>`;
  } else if(state.toolsTab === 'tips'){
    body = `
      <div class="card">
        <h3>نصائح</h3>
        <ul>
          <li>احفظ نسخة إلكترونية من وثائقك.</li>
          <li>لا تشارك عنوانك بدقة.</li>
          <li>احتفظ برقم سفارتك.</li>
          <li>استخدم قنوات مالية رسمية.</li>
        </ul>
      </div>`;
  } else if(state.toolsTab === 'expenses'){
    const total = data.expenses.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
    body = `
      <form class="card" data-form="addExpense">
        <h3>إضافة مصروف</h3>
        <div class="row" style="gap:8px">
          <label class="field" style="flex:2;min-width:130px"><span>الوصف</span><input name="desc" required maxlength="80"></label>
          <label class="field" style="flex:1;min-width:100px"><span>المبلغ</span><input name="amount" type="number" min="0" step="0.01" required></label>
        </div>
        <button type="submit" class="btn btn-primary">إضافة</button>
      </form>
      <div class="card">
        <h3>إجمالي المصروفات: ${total.toFixed(2)}</h3>
        ${data.expenses.length ? data.expenses.map(e => `
          <div class="expense-item">
            <div>${escapeHtml(e.desc)} — ${parseFloat(e.amount).toFixed(2)}</div>
            <button class="btn btn-danger btn-sm" type="button" data-action="deleteExpense" data-id="${escapeHtml(e.id)}">حذف</button>
          </div>
        `).join('') : '<div class="empty">لا توجد مصروفات.</div>'}
      </div>`;
  } else if(state.toolsTab === 'tasks'){
    body = `
      <form class="card" data-form="addTask">
        <h3>إضافة مهمة</h3>
        <label class="field"><span>المهمة</span><input name="title" required maxlength="120"></label>
        <button type="submit" class="btn btn-primary">إضافة</button>
      </form>
      <div class="card">
        ${data.tasks.length ? data.tasks.map(t => `
          <div class="task-item ${t.done ? 'done' : ''}">
            <label style="display:flex;align-items:center;gap:8px;flex:1">
              <input type="checkbox" ${t.done ? 'checked' : ''} data-action="toggleTaskDone" data-id="${escapeHtml(t.id)}">
              <span class="task-title">${escapeHtml(t.title)}</span>
            </label>
            <button class="btn btn-danger btn-sm" type="button" data-action="deleteTask" data-id="${escapeHtml(t.id)}">حذف</button>
          </div>
        `).join('') : '<div class="empty">لا توجد مهام.</div>'}
      </div>`;
  } else if(state.toolsTab === 'saved'){
    const savedJobs = data.saved.filter(s => s.type === 'job').map(s => data.jobs.find(j => j.id === s.itemId)).filter(Boolean);
    const savedHousing = data.saved.filter(s => s.type === 'housing').map(s => data.housing.find(h => h.id === s.itemId)).filter(Boolean);
    body = `
      <div class="section-header"><h2>وظائف محفوظة (${savedJobs.length})</h2></div>
      ${savedJobs.length ? savedJobs.map(j => `
        <div class="card">
          <strong>${escapeHtml(j.title)}</strong>
          <p class="muted small">${escapeHtml(j.country)} — ${escapeHtml(j.city)}</p>
          <div class="row">
            <button class="btn btn-primary btn-sm" type="button" data-action="openJobDetail" data-id="${escapeHtml(j.id)}">عرض</button>
            <button class="btn btn-danger btn-sm" type="button" data-action="unsaveItem" data-saved-id="${escapeHtml((data.saved.find(s=>s.type==='job'&&s.itemId===j.id)||{}).id)}">إزالة</button>
          </div>
        </div>
      `).join('') : '<div class="empty">لا توجد وظائف محفوظة.</div>'}
      <div class="section-header"><h2>سكن محفوظ (${savedHousing.length})</h2></div>
      ${savedHousing.length ? savedHousing.map(h => `
        <div class="card">
          <strong>${escapeHtml(h.title)}</strong>
          <p class="muted small">${escapeHtml(h.country)} — ${escapeHtml(h.city)}</p>
          <div class="row">
            <button class="btn btn-primary btn-sm" type="button" data-action="openHousingDetail" data-id="${escapeHtml(h.id)}">عرض</button>
            <button class="btn btn-danger btn-sm" type="button" data-action="unsaveItem" data-saved-id="${escapeHtml((data.saved.find(s=>s.type==='housing'&&s.itemId===h.id)||{}).id)}">إزالة</button>
          </div>
        </div>
      `).join('') : '<div class="empty">لا يوجد سكن محفوظ.</div>'}`;
  }
  return `
  <div class="container">
    <h1>الأدوات</h1>
    <div class="tabs">
      ${tabs.map(t => '<button type="button" class="' + (state.toolsTab === t.key ? 'active' : '') + '" data-action="setToolsTab" data-tab="' + t.key + '">' + t.label + '</button>').join('')}
    </div>
    ${body}
  </div>`;
}

function renderMessages(){
  if(state.openThreadId){
    const thread = data.messages.find(t => t.id === state.openThreadId);
    if(!thread){ state.openThreadId = null; return renderMessages(); }
    const isBlocked = data.blocked.some(b => b.name === thread.name);
    return `
    <div class="container">
      <div class="row" style="margin-bottom:12px">
        <button class="btn btn-ghost btn-sm" type="button" data-action="backToMessages">${ic('back')} رجوع</button>
      </div>
      <h2>${escapeHtml(thread.name)}</h2>
      <div class="demo-banner">${apiConfig.connected ? 'الخادم متصل: الرسائل تُزامَن.' : 'وضع محلي: الرسائل لا تُرسَل بين الأجهزة بدون خادم.'}</div>
      ${isBlocked ? '<div class="info-box">هذا المستخدم محظور من قبلك.</div>' : ''}
      <div class="card" id="threadBody" style="max-height:50vh;overflow-y:auto">
        ${(thread.messages||[]).map(m => '<div class="msg ' + (m.from === 'me' ? 'user' : 'bot') + '">' + escapeHtml(m.text) + '</div>').join('') || '<div class="empty">لا توجد رسائل بعد.</div>'}
      </div>
      ${!isBlocked ? `
        <form data-form="sendThreadMessage" data-thread-id="${escapeHtml(thread.id)}" style="display:flex;gap:6px;margin-bottom:8px">
          <input name="text" placeholder="اكتب رسالة..." required maxlength="400" style="flex:1;padding:10px;border:1px solid var(--border);border-radius:10px">
          <button type="submit" class="btn btn-primary">إرسال</button>
        </form>
      ` : ''}
      <div class="row">
        ${!isBlocked ? '<button class="btn btn-danger btn-sm" type="button" data-action="blockThread" data-id="' + thread.id + '">حظر</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-action="unblockThread" data-id="' + thread.id + '">إلغاء الحظر</button>'}
        <button class="btn btn-ghost btn-sm" type="button" data-action="reportThread" data-id="${escapeHtml(thread.id)}">إبلاغ</button>
        <button class="btn btn-danger btn-sm" type="button" data-action="deleteThread" data-id="${escapeHtml(thread.id)}">حذف</button>
      </div>
    </div>`;
  }
  const threads = data.messages.slice().sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0));
  return `
  <div class="container">
    <h1>الرسائل</h1>
    <div class="demo-banner">${apiConfig.connected ? 'الخادم متصل: الرسائل تُزامَن بين الأجهزة المتصلة.' : 'وضع محلي: الرسائل لا تُرسَل بين الأجهزة بدون خادم. لتفعيل ذلك، فعّل خادم API من الإعدادات.'}</div>
    <div class="row" style="margin-bottom:12px">
      <button class="btn btn-primary" type="button" data-action="newDemoThread">محادثة جديدة</button>
      ${apiConfig.connected ? '<button class="btn btn-ghost" type="button" data-action="refreshMessages">' + ic('refresh') + ' تحديث</button>' : ''}
    </div>
    ${threads.length ? threads.map(t => `
      <div class="thread-item" data-action="openThread" data-id="${escapeHtml(t.id)}">
        <div class="thread-info">
          <div class="thread-name">${escapeHtml(t.name)} ${data.blocked.some(b => b.name === t.name) ? '<span class="badge badge-demo">محظور</span>' : ''}</div>
          <div class="thread-last">${escapeHtml(t.lastMessage || '')}</div>
        </div>
        <div class="muted small">${escapeHtml(timeAgo(t.updatedAt))}</div>
      </div>
    `).join('') : '<div class="empty">لا توجد محادثات.</div>'}
  </div>`;
}

function renderMore(){
  /* شبكة بلاطات من عمودين، مقسّمة لمجموعات. كل بلاطة: أيقونة كبيرة + اسم. */
  const tile = (v, icon, ar, en, subAr, subEn) => '<button type="button" class="more-tile" data-view="' + v + '"><span class="more-ico" data-ic="' + icon + '"></span><span class="more-lbl">' + T2(ar, en) + '</span>' + (subAr ? '<span class="more-sub">' + T2(subAr, subEn || subAr) + '</span>' : '') + '</button>';
  let admin = '';
  try { if(window.GM_ADM_CHECK) window.GM_ADM_CHECK(); if(window.GM_ISADM && window.GM_ISADM()) admin = tile('admin', 'a-settings', 'لوحة الإدارة', 'Admin dashboard'); } catch(e){}
  const group = (ar, en, tiles) => '<div class="section-header"><h2>' + T2(ar, en) + '</h2></div><div class="more-grid">' + tiles + '</div>';
  return `
  <div class="container">
    <h1>${T2('المزيد','More')}</h1>
    ${group('أدلة وإرشاد', 'Guides', tile('svc','a-guides','أدلة الخدمات','Service guides') + tile('cg','a-world','دليل البلد','Country guide','الإقامة والتأشيرة وتحويل الفلوس لكل دولة','Residence, visa and sending money, country by country') + tile('lang','a-docs','تعلّم اللغة','Learn the language') + tile('country','a-country','دليل الدولة','Country basics','أرقام الطوارئ وأول أيامك في البلد','Emergency numbers and your first days there') + tile('first30','a-checklist','أول 30 يوم','First 30 days') + tile('scams','a-scams','احذر النصب','Beware of scams') + tile('news','a-news','أخبار بلدي','News from Egypt') + tile('assistant','a-assistant','اسأل غربة مصري','Ask Ghorba Masri') + tile('search','a-advsearch','بحث شامل','Search'))}
    ${group('أدواتي', 'My tools', tile('inbox','a-notif','الإشعارات','Notifications') + tile('prayer','a-prayer','أوقات الصلاة والقبلة','Prayer times and Qibla') + tile('docs','a-docs','مستنداتي','My documents') + tile('apps','a-apps','متابعة طلباتي','Track my applications') + tile('checklists','a-checklist','قوائم الإجراءات','Procedure checklists') + tile('saved','a-saved','المحفوظات','Saved') + tile('tools','a-tools','الأدوات والحاسبة','Tools and calculator'))}
    ${group('حسابي', 'Account', tile('profile','a-user','الملف الشخصي','Profile') + tile('account','a-user','حسابي','My account') + tile('support','a-support','الدعم والمساعدة','Support and help') + tile('settings','a-settings','الإعدادات والخصوصية','Settings and privacy') + admin)}
  </div>`;
}

function renderProfile(){
  const p = data.profile;
  return `
  <div class="container">
    <h1>الملف الشخصي</h1>
    <div class="card">
      <div class="kv"><span class="k"><strong>الاسم:</strong></span><span class="v" dir="auto">${escapeHtml(gmDisplayName(p))}</span></div>
      <div class="kv"><span class="k"><strong>الدولة:</strong></span><span class="v" dir="auto">${escapeHtml(p.country)}</span></div>
      <div class="kv"><span class="k"><strong>المدينة:</strong></span><span class="v" dir="auto">${escapeHtml(p.city)}</span></div>
      <div class="kv"><span class="k"><strong>المحافظة:</strong></span><span class="v" dir="auto">${p.homeGovernorate ? escapeHtml(p.homeGovernorate) : '—'}</span></div>
      <div class="kv"><span class="k"><strong>المدينة المصرية:</strong></span><span class="v" dir="auto">${p.homeCity ? escapeHtml(p.homeCity) : '—'}</span></div>
      <div class="kv"><span class="k"><strong>القرية:</strong></span><span class="v" dir="auto">${p.homeVillage ? (data.settings.showVillage ? escapeHtml(p.homeVillage) : '— (مخفية)') : '—'}</span></div>
      <div class="kv"><span class="k"><strong>مجال العمل:</strong></span><span class="v" dir="auto">${escapeHtml(p.jobField)}</span></div>
      <div class="kv"><span class="k"><strong>${T2('خطوتي دلوقتي','My focus now')}:</strong></span><span class="v">${escapeHtml({work:T2('شغل','Work'), housing:T2('سكن','Housing'), papers:T2('أوراق','Papers'), community:T2('ناس ومجتمع','People')}[p.goal || (p.lookingForJob ? 'work' : (p.lookingForHousing ? 'housing' : 'community'))] || '')}</span></div>
      <div class="kv"><span class="k"><strong>يبحث عن عمل:</strong></span><span class="v">${p.lookingForJob ? 'نعم' : 'لا'}</span></div>
      <div class="kv"><span class="k"><strong>يبحث عن سكن:</strong></span><span class="v">${p.lookingForHousing ? 'نعم' : 'لا'}</span></div>
      <div class="row" style="margin-top:12px">
        <button class="btn btn-primary" type="button" data-action="editProfile">تعديل</button>
        <button class="btn btn-ghost" type="button" data-action="x_goalPick">${T2('تغيير خطوتي','Change my focus')}</button>
      </div>
    </div>
  </div>`;
}

function renderSettings(){
  const s = data.settings;
  const apiStatusText = apiConfig.url
    ? (apiConfig.connected ? ic('okc') + ' متصل' : ic('warnc') + ' غير متصل')
    : ic('circle') + ' غير مهيأ (وضع محلي)';
  return `
  <div class="container">
    <h1>الإعدادات</h1>
    <div class="card">
      <h3>المظهر</h3>
      <div class="theme-row"><span>الوضع الليلي</span>
        <button type="button" class="btn btn-ghost" data-action="toggleTheme" data-theme-label="1">${document.documentElement.getAttribute('data-theme') === 'dark' ? ic('sun') + ' تشغيل الوضع النهاري' : ic('moon') + ' تشغيل الوضع الليلي'}</button>
      </div>
    </div>

    <form class="card" data-form="saveSettings">
      <h3>الخصوصية</h3>
      <label class="field" style="display:flex;align-items:center;gap:8px">
        <input type="checkbox" name="showHomeCity" ${s.showHomeCity ? 'checked' : ''}>
        <span style="margin:0">إظهار المدينة المصرية في الأخبار</span>
      </label>
      <label class="field" style="display:flex;align-items:center;gap:8px">
        <input type="checkbox" name="showVillage" ${s.showVillage ? 'checked' : ''}>
        <span style="margin:0">إظهار القرية/المنطقة في الأخبار</span>
      </label>
      <button type="submit" class="btn btn-primary">حفظ الإعدادات</button>
    </form>

    <div class="card">
      <h3>البيانات</h3>
      <button class="btn btn-danger" type="button" data-action="confirmDeleteProfile">حذف الملف الشخصي</button>
    </div>
  </div>`;
}

function showJobDetail(id){
  const job = (EXT.sb.slList('jobs') || []).find(j => j.id === id) || data.jobs.find(j => j.id === id);
  if(!job) return;
  const isSaved = data.saved.some(s => s.type === 'job' && s.itemId === id);
  showModal(`
    <h2 data-no-i18n>${escapeHtml(job.title)}</h2>
    <div style="margin-top:12px">
      <p><strong>المكان:</strong> ${escapeHtml(job.country)} — ${escapeHtml(job.city)}${job.area ? ' — ' + escapeHtml(job.area) : ''}</p>
      ${job.imported && !job.salary ? '' : `<p><strong>الراتب:</strong> ${escapeHtml(job.salary || 'غير محدد')}</p>`}
      ${job.imported ? '' : `<p><strong>الساعات:</strong> ${escapeHtml(job.hours || 'غير محدد')}</p>`}
      ${job.imported && !job.type ? '' : `<p><strong>النوع:</strong> ${escapeHtml(job.type || 'غير محدد')}</p>`}
      ${job.imported ? '' : `<p><strong>المجال:</strong> ${escapeHtml(job.field || 'غير محدد')}</p>`}
      ${(job.lat != null && job.lon != null) ? '<div class="row" style="margin:6px 0">' + gmMapLinks(job.lat, job.lon, job.title) + '</div>' : ''}
      <p><strong>الوصف:</strong> <span data-no-i18n data-impdesc="${job.imported ? escapeHtml(String(job.id).replace(/^imp-/, '')) : ''}">${escapeHtml(job.description || '')}</span></p>
      ${job.imported ? `<p><strong>الشركة:</strong> ${escapeHtml(job.company || 'غير مذكورة')}</p><p><strong>تاريخ النشر:</strong> ${escapeHtml(fmtDate(job.createdAt))}</p>` : `<p><strong>التواصل:</strong> ${escapeHtml(job.contact || '')}</p>`}
      ${job.shared && !job.imported ? `<p><strong>الناشر:</strong> ${escapeHtml(job.author)} — ${escapeHtml(timeAgo(job.createdAt))}</p>` : ''}
      <p><strong>المصدر:</strong> ${job.imported ? 'مستورد من ' + escapeHtml(job.source) : 'نشره مستخدم في التطبيق'}</p>
      ${job.imported ? '<p class="muted small">هذا إعلان من موقع خارجي. التقديم والتفاصيل الكاملة على موقع المصدر. لا تدفع أي مبالغ مقابل وعد بوظيفة.</p>' : ''}
    </div>
    <div class="row" style="margin-top:12px">
      ${job.imported ? `<a class="btn btn-primary" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer nofollow">فتح الإعلان الأصلي</a>` : `<button class="btn btn-primary" type="button" data-action="interestJob" data-id="${escapeHtml(job.id)}">أنا مهتم</button>`}
      <button class="btn btn-ghost" type="button" data-action="saveJob" data-id="${escapeHtml(job.id)}">${isSaved ? 'إلغاء الحفظ' : 'حفظ'}</button>
      <button class="btn btn-ghost" type="button" data-action="x_apFromJob" data-id="${escapeHtml(job.id)}">سجّلت تقديمي</button>
      <button class="btn btn-ghost" type="button" data-action="x_shareItem" data-type="job" data-id="${escapeHtml(job.id)}" data-title="${escapeHtml(job.title)}">${T2('مشاركة','Share')}</button>
      ${job.shared && job.mine
        ? `<button class="btn btn-ghost" type="button" data-action="x_lDel" data-kind="jobs" data-id="${escapeHtml(job.id)}">حذف إعلاني</button>`
        : (job.imported ? '' : `<button class="btn btn-ghost" type="button" data-action="reportJob" data-id="${escapeHtml(job.id)}">إبلاغ</button>`)}
      <button class="btn btn-ghost" type="button" data-action="closeModal">إغلاق</button>
    </div>
  `);
  if(job.imported){ const sp = document.querySelector('#modal [data-impdesc]'); if(sp && sp.dataset.impdesc){ sp.textContent = T2('جاري تحميل الوصف...', 'Loading the description...'); EXT.sb.sbFetch('/rest/v1/imported_jobs?id=eq.' + encodeURIComponent(sp.dataset.impdesc) + '&select=description').then(function(r){ const d = r.ok && r.json && r.json[0] && r.json[0].description; job.description = d || ''; if(sp.isConnected) sp.textContent = d || T2('الوصف الكامل على الموقع الأصلي.', 'The full description is on the original site.'); }).catch(function(){ if(sp.isConnected) sp.textContent = T2('تعذّر تحميل الوصف. افتح الإعلان الأصلي.', 'Could not load the description. Open the original ad.'); }); } }
}
function showHousingDetail(id){
  const h = (EXT.sb.slList('housing') || []).find(x => x.id === id) || data.housing.find(x => x.id === id);
  if(!h) return;
  const isSaved = data.saved.some(s => s.type === 'housing' && s.itemId === id);
  showModal(`
    <h2 data-no-i18n>${escapeHtml(h.title)}</h2>
    ${h.photos && h.photos.length ? '<div class="gm-phgal">' + h.photos.map(p => '<img loading="lazy" decoding="async" alt="" src="' + escapeHtml(gmPhotoUrl(p)) + '">').join('') + '</div>' : ''}
    <div style="margin-top:12px">
      <p><strong>المكان:</strong> ${escapeHtml(h.country)} — ${escapeHtml(h.city)}${h.area ? ' — ' + escapeHtml(h.area) : ''}</p>
      <p><strong>النوع:</strong> ${escapeHtml(h.kind)}</p>
      <p><strong>السعر:</strong> ${escapeHtml(h.price || 'غير محدد')}</p>
      ${houseFacts(h).length ? '<p><strong>' + T2('التفاصيل', 'Details') + ':</strong> ' + escapeHtml(houseFacts(h).join(' | ')) + '</p>' : ''}
      ${h.availableFrom ? '<p><strong>' + T2('متاح من', 'Available from') + ':</strong> ' + escapeHtml(h.availableFrom) + '</p>' : ''}
      ${(h.lat != null && h.lon != null) ? '<p><a href="https://www.openstreetmap.org/?mlat=' + h.lat + '&mlon=' + h.lon + '#map=17/' + h.lat + '/' + h.lon + '" target="_blank" rel="noopener noreferrer">' + T2('عرض الموقع على الخريطة', 'View location on the map') + ' ↗</a></p><div class="row" style="margin:6px 0">' + gmMapLinks(h.lat, h.lon, h.title) + '</div>' : ''}
      <p><strong>الوصف:</strong> <span data-no-i18n>${escapeHtml(h.description || '')}</span></p>
      <p><strong>التواصل:</strong> <span data-no-i18n>${escapeHtml(h.contact || '')}</span></p>
      ${gmContactBtns(h)}
      ${h.shared ? `<p><strong>الناشر:</strong> ${h.byTeam ? '<span data-no-i18n>' + T2('فريق التطبيق','App team') + '</span>' : escapeHtml(h.author)} — ${escapeHtml(timeAgo(h.createdAt))}</p>` : ''}
      <p><strong>المصدر:</strong> ${h.byTeam ? T2('فريق التطبيق (إعلان مضاف من الإدارة)','App team (listing added by the admin)') : escapeHtml(h.source || 'غير معروف')}</p>
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn btn-primary" type="button" data-action="interestHousing" data-id="${escapeHtml(h.id)}">أنا مهتم</button>
      <button class="btn btn-ghost" type="button" data-action="saveHousing" data-id="${escapeHtml(h.id)}">${isSaved ? 'إلغاء الحفظ' : 'حفظ'}</button>
      <button class="btn btn-ghost" type="button" data-action="x_shareItem" data-type="housing" data-id="${escapeHtml(h.id)}" data-title="${escapeHtml(h.title)}">${T2('مشاركة','Share')}</button>
      ${h.shared && h.mine
        ? `<button class="btn btn-ghost" type="button" data-action="x_lDel" data-kind="housing" data-id="${escapeHtml(h.id)}">حذف إعلاني</button>`
        : `<button class="btn btn-ghost" type="button" data-action="reportHousing" data-id="${escapeHtml(h.id)}">إبلاغ</button>`}
      <button class="btn btn-ghost" type="button" data-action="closeModal">إغلاق</button>
    </div>
  `);
}
function showInterestForm(type, id){
  showModal(`
    <h2>إرسال الاهتمام</h2>
    <div class="demo-banner">${apiConfig.connected ? 'سيُرسَل إلى الخادم ويُحفظ محليًا.' : 'سيُحفظ محليًا فقط.'}</div>
    <form data-form="interest" data-type="${escapeHtml(type)}" data-item-id="${escapeHtml(id)}">
      <label class="field"><span>اسمك *</span><input name="name" required maxlength="60" value="${escapeHtml(data.profile.name)}"></label>
      <label class="field"><span>طريقة التواصل *</span><input name="contact" required maxlength="80"></label>
      <label class="field"><span>رسالة (اختياري)</span><textarea name="message" rows="3" maxlength="400"></textarea></label>
      <div class="row">
        <button type="submit" class="btn btn-primary">إرسال</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showReportForm(type, id){
  const sharedIt = (type === 'job' || type === 'housing') ? EXT.sb.slSharedItem(type, id) : null;
  showModal(`
    <h2>إبلاغ</h2>
    <div class="demo-banner">${sharedIt ? 'يُرسَل البلاغ إلى الخادم المشترك باسم حسابك. المحتوى الذي يبلّغ عنه 5 مستخدمين يختفي للجميع.' : (apiConfig.connected ? 'سيُرسَل إلى الخادم ويُحفظ محليًا.' : 'سيُحفظ محليًا فقط.')}</div>
    <form data-form="report" data-type="${escapeHtml(type)}" data-item-id="${escapeHtml(id)}">
      <label class="field"><span>السبب *</span>
        <select name="reason" required>
          <option value="محتوى مضلل">محتوى مضلل</option>
          <option value="احتيال">احتيال</option>
          <option value="محتوى غير لائق">محتوى غير لائق</option>
          <option value="مكرر">مكرر</option>
          <option value="أخرى">أخرى</option>
        </select>
      </label>
      <label class="field"><span>تفاصيل</span><textarea name="details" rows="3" maxlength="300"></textarea></label>
      <div class="row">
        <button type="submit" class="btn btn-primary">إرسال</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showCreatePostForm(){
  showModal(`
    <h2>منشور جديد</h2>
    <div class="demo-banner">${apiConfig.connected ? 'سيُرسَل إلى الخادم ويظهر للمستخدمين المتصلين.' : 'سيُحفظ محليًا فقط.'}</div>
    <form data-form="createPost">
      <label class="field"><span>نص المنشور *</span><textarea name="body" rows="4" required maxlength="800"></textarea></label>
      <div class="row">
        <button type="submit" class="btn btn-primary">نشر</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showCreateGroupForm(){
  showModal(`
    <h2>مجموعة جديدة</h2>
    <div class="demo-banner">${apiConfig.connected ? 'ستُزامَن مع الخادم.' : 'ستُحفظ محليًا فقط.'}</div>
    <form data-form="createGroup">
      <label class="field"><span>الاسم *</span><input name="name" required maxlength="60"></label>
      <label class="field"><span>الوصف</span><textarea name="description" rows="2" maxlength="200"></textarea></label>
      <label class="field"><span>النوع</span>
        <select name="kind"><option value="country">دولة</option><option value="governorate">محافظة</option><option value="interest">اهتمام</option></select>
      </label>
      <div class="row">
        <button type="submit" class="btn btn-primary">إنشاء</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function gmEn(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
var GM_PH = [];
function gmPhotoUrl(p){ return 'https://lxcrfmfakwkyropfpgut.supabase.co/storage/v1/object/public/housing-photos/' + String(p).split('/').map(encodeURIComponent).join('/'); }
function gmPhoneNorm(v){ v = String(v || '').replace(/[\s\-().\u200e\u200f]/g, '').replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 1632)); if(v.slice(0, 2) === '00') v = '+' + v.slice(2); return v; }
function gmContactBtns(h){
  if(!h || !h.shared) return '';
  const sess = window.EXT && EXT.sb && EXT.sb.SH.session;
  if(!h.phone || !sess){ return sess ? '' : '<p class="muted small" data-no-i18n-x>' + T2('سجّل الدخول لتشوف رقم التواصل لو الناشر ضافه.', 'Sign in to see the contact number if the poster added one.') + '</p>'; }
  const p = escapeHtml(h.phone), d = escapeHtml(h.phone.replace(/^\+/, ''));
  return '<div class="row gm-ctc" style="margin:8px 0"><a class="btn btn-primary btn-sm" href="tel:' + p + '">' + T2('اتصال', 'Call') + '</a><a class="btn btn-ghost btn-sm" href="https://wa.me/' + d + '" target="_blank" rel="noopener noreferrer">WhatsApp</a><span dir="ltr" data-no-i18n class="muted small">' + p + '</span></div>';
}
function gmMapLinks(lat, lon, name){
  if(lat == null || lon == null) return '';
  const q = lat + ',' + lon;
  return '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' + q + '">Google Maps</a> <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/?ll=' + q + '&q=' + encodeURIComponent(name || '') + '">Apple Maps</a>';
}
function photoBlockHtml(){
  GM_PH = [];
  return '<div class="gm-phblk"><b class="small">' + T2('صور (اختياري، حتى 3)', 'Photos (optional, up to 3)') + '</b>' +
    '<p class="small muted" style="margin:4px 0">' + T2('الصور بتظهر لكل مستخدمي التطبيق. ماتصوّرش وشوش ولا لوحات سيارات ولا رقم الشقة أو عنوانك بالتفصيل. الصورة بتتصغّر وبتتحفظ بدون بيانات الموقع.', 'Photos are visible to all app users. Do not show faces, car plates, door numbers or your exact address. Photos are shrunk and saved without location data.') + '</p>' +
    '<input type="file" accept="image/*" multiple data-gmphoto="1" style="max-width:100%"><div class="gm-phthumbs"></div><div class="gm-phmsg small muted"></div></div>';
}
async function gmResize(file){
  let bmp;
  try { bmp = await createImageBitmap(file); } catch(e){ return null; }
  const maxSide = 1024; const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  if(bmp.close) bmp.close();
  for(const q of [0.72, 0.6, 0.5, 0.4]){
    for(const type of ['image/webp', 'image/jpeg']){
      const b = await new Promise(r => cv.toBlob(r, type, q));
      if(b && b.type === type && b.size <= 240 * 1024) return b;
    }
  }
  return null;
}
function gmPhotoRender(){
  const box = document.querySelector('#modal .gm-phthumbs'); if(!box) return;
  box.innerHTML = GM_PH.map((p, i) => '<span class="gm-phth"><img alt="" src="' + p.url + '"><button type="button" data-action="x_phDel" data-i="' + i + '" aria-label="remove">&times;</button></span>').join('');
}
document.addEventListener('change', async function(e){
  const t = e.target; if(!t || !t.matches || !t.matches('input[data-gmphoto]')) return;
  const msg = document.querySelector('#modal .gm-phmsg'); const files = Array.from(t.files || []); t.value = '';
  for(const f of files){
    if(GM_PH.length >= 3){ if(msg) msg.textContent = T2('الحد الأقصى 3 صور.', 'Maximum 3 photos.'); break; }
    if(!/^image\//.test(f.type)){ if(msg) msg.textContent = T2('الملف ده مش صورة.', 'That file is not an image.'); continue; }
    if(msg) msg.textContent = T2('جاري تصغير الصورة...', 'Shrinking the photo...');
    const b = await gmResize(f);
    if(!b){ if(msg) msg.textContent = T2('تعذّر تجهيز الصورة. جرّب صورة أخرى.', 'Could not prepare the photo. Try another one.'); continue; }
    GM_PH.push({blob:b, url:URL.createObjectURL(b)}); gmPhotoRender();
    if(msg) msg.textContent = '';
  }
});
function T2(ar,en){ return gmEn() ? en : ar; }
window.T2 = T2; window.showAddHousingForm = showAddHousingForm;
function houseFacts(h){
  var a = [];
  if(h.rooms != null) a.push(h.rooms === 0 ? T2('استوديو','Studio') : h.rooms + ' ' + T2('غرف','rooms'));
  if(h.sizeM2) a.push(h.sizeM2 + ' ' + T2('م²','m²'));
  if(h.furnished === 'yes') a.push(T2('مفروش','Furnished')); else if(h.furnished === 'no') a.push(T2('غير مفروش','Unfurnished'));
  return a;
}
function pinOf(fd){
  const la = parseFloat(fd.get('lat')), lo = parseFloat(fd.get('lon'));
  return (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) ? {lat:Math.round(la * 1e4) / 1e4, lon:Math.round(lo * 1e4) / 1e4} : {};
}
function pinBlockHtml(kind){
  const en = gmEn();
  return '<div class="gm-pinblk" data-pinkind="' + kind + '"><input type="hidden" name="lat"><input type="hidden" name="lon">' +
    '<button type="button" class="btn btn-ghost btn-sm" data-action="x_pinOpen">' + (en ? '+ Pin the exact location on the map (optional)' : '+ حدد الموقع بدقة على الخريطة (اختياري)') + '</button>' +
    '<div class="gm-pinmap" hidden></div><div class="small muted gm-pinmsg" hidden></div></div>';
}
function gmLoadMap(cb){
  if(window.GMMAP && GMMAP.pinInit){ cb(true); return; }
  if(window.__gmMapLoading){ setTimeout(function(){ gmLoadMap(cb); }, 300); return; }
  window.__gmMapLoading = true;
  const sc = document.createElement('script'); sc.src = 'map.js?v=' + window.GM_BUILD;
  sc.onload = function(){ window.__gmMapLoading = false; cb(!!(window.GMMAP && GMMAP.pinInit)); };
  sc.onerror = function(){ window.__gmMapLoading = false; cb(false); };
  document.head.appendChild(sc);
}
function showAddJobForm(){
  showModal(`
    <h2>إضافة إعلان وظيفة</h2>
    <div class="demo-banner">${EXT.sb.slList('jobs') ? (EXT.sb.SH.session ? 'سيظهر إعلانك لكل مستخدمي التطبيق مع اسمك الظاهر (' + escapeHtml(EXT.sb.SH.session.name || 'عضو') + '). لا تكتب بيانات حساسة، ويمكنك حذف إعلانك في أي وقت.' : 'تحتاج تسجيل الدخول لنشر إعلانك لكل المستخدمين.') : 'لا يوجد اتصال بالخادم المشترك. سيُحفظ إعلانك على جهازك فقط ولن يراه أحد غيرك.'}</div>
    <form data-form="addJob">
      <label class="field"><span>العنوان *</span><input name="title" required maxlength="80"></label>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>الدولة *</span>
          <input name="country" list="cListJob" required>
          <datalist id="cListJob">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>المدينة *</span><input name="city" required maxlength="60"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>المجال</span>
          <select name="field">${JOB_FIELDS.map(f => '<option value="' + escapeHtml(f) + '">' + escapeHtml(f) + '</option>').join('')}</select>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>النوع</span>
          <select name="type">${JOB_TYPES.map(f => '<option value="' + escapeHtml(f) + '">' + escapeHtml(f) + '</option>').join('')}</select>
        </label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1"><span>الراتب</span><input name="salary" maxlength="80"></label>
        <label class="field" style="flex:1"><span>الساعات</span><input name="hours" maxlength="80"></label>
      </div>
      <label class="field"><span>الوصف</span><textarea name="description" rows="3" maxlength="600"></textarea></label>
      <label class="field"><span>التواصل *</span><input name="contact" required maxlength="120"></label>
      ${pinBlockHtml('job')}
      <div class="row">
        <button type="submit" class="btn btn-primary">نشر</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showAddHousingForm(){
  showModal(`
    <h2>إضافة إعلان سكن</h2>
    <div class="demo-banner">${EXT.sb.slList('housing') ? (EXT.sb.SH.session ? 'سيظهر إعلانك لكل مستخدمي التطبيق مع اسمك الظاهر (' + escapeHtml(EXT.sb.SH.session.name || 'عضو') + '). لا تكتب بيانات حساسة، ويمكنك حذف إعلانك في أي وقت.' : 'تحتاج تسجيل الدخول لنشر إعلانك لكل المستخدمين.') : 'لا يوجد اتصال بالخادم المشترك. سيُحفظ إعلانك على جهازك فقط ولن يراه أحد غيرك.'}</div>
    <form data-form="addHousing">
      <label class="field"><span>العنوان *</span><input name="title" required maxlength="80"></label>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>الدولة *</span>
          <input name="country" list="cListHouse" required>
          <datalist id="cListHouse">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
        </label>
        <label class="field" style="flex:1;min-width:130px"><span>المدينة *</span><input name="city" required maxlength="60"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1"><span>النوع</span>
          <select name="kind">${HOUSING_KINDS.map(f => '<option value="' + escapeHtml(f) + '">' + escapeHtml(f) + '</option>').join('')}</select>
        </label>
        <label class="field" style="flex:1"><span>السعر</span><input name="price" maxlength="80"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:110px"><span>${T2('عدد الغرف (0 = استوديو)','Rooms (0 = studio)')}</span><input name="rooms" type="number" min="0" max="20" inputmode="numeric"></label>
        <label class="field" style="flex:1;min-width:110px"><span>${T2('المساحة (م²)','Size (m²)')}</span><input name="size_m2" type="number" min="5" max="3000" inputmode="numeric"></label>
      </div>
      <div class="row" style="gap:8px">
        <label class="field" style="flex:1;min-width:130px"><span>${T2('متاح من','Available from')}</span><input name="available_from" type="date"></label>
        <label class="field" style="flex:1;min-width:130px"><span>${T2('الفرش','Furnishing')}</span><select name="furnished"><option value="">${T2('غير محدد','Not specified')}</option><option value="yes">${T2('مفروش','Furnished')}</option><option value="no">${T2('غير مفروش','Unfurnished')}</option></select></label>
      </div>
      <label class="field"><span>الوصف</span><textarea name="description" rows="3" maxlength="600"></textarea></label>
      <label class="field"><span>التواصل *</span><input name="contact" required maxlength="120"></label>
      <label class="field"><span>${T2('رقم موبايل / واتساب (اختياري)', 'Mobile / WhatsApp number (optional)')}</span><input name="phone" type="tel" dir="ltr" inputmode="tel" maxlength="20" placeholder="+39 333 1234567" autocomplete="off"></label>
      <p class="muted small">${T2('لو كتبت رقم، هيظهر لأي عضو مسجّل دخول في التطبيق مع أزرار اتصال وواتساب، وتقدر تمسح الإعلان في أي وقت. اكتبه بالصيغة الدولية (+ ثم كود الدولة). متكتبش رقم حد غيرك من غير إذنه.', 'If you add a number, it is shown to every signed-in member with Call and WhatsApp buttons, and you can delete the ad any time. Use the international format (+ and country code). Never add someone else\'s number without their permission.')}</p>
      ${(window.GM_ISADM && GM_ISADM()) ? '<label class="field" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="by_team" value="1" style="width:auto"' + (window.GM_TEAM_NEXT ? ' checked' : '') + '><span>' + T2('نشر كإعلان من فريق التطبيق (إعلان حقيقي وصلني من صاحبه)', 'Publish as an app team listing (a real listing from a real person)') + '</span></label>' : ''}
      ${photoBlockHtml()}
      ${pinBlockHtml('housing')}
      <div class="row">
        <button type="submit" class="btn btn-primary">نشر</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showChangeRegionForm(){
  const p = data.profile;
  showModal(`
    <h2>تغيير منطقة الأخبار</h2>
    <form data-form="changeRegion">
      <label class="field"><span>المحافظة</span>
        <select name="homeGovernorate">
          <option value="">— بدون —</option>
          ${EGYPT_GOVERNORATES.map(g => '<option value="' + escapeHtml(g) + '"' + (g === p.homeGovernorate ? ' selected' : '') + '>' + escapeHtml(g) + '</option>').join('')}
        </select>
      </label>
      <label class="field"><span>المدينة/المركز</span><input name="homeCity" maxlength="60" value="${escapeHtml(p.homeCity||'')}"></label>
      <label class="field"><span>القرية</span><input name="homeVillage" maxlength="60" value="${escapeHtml(p.homeVillage||'')}"></label>
      <div class="row">
        <button type="submit" class="btn btn-primary">حفظ</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}
function showEditProfileForm(){
  const p = data.profile;
  showModal(`
    <h2>تعديل الملف</h2>
    <form data-form="editProfile">
      <label class="field"><span>الاسم *</span><input name="name" required maxlength="60" value="${escapeHtml(p.name)}"></label>
      <label class="field"><span>الدولة *</span>
        <input name="country" list="cListEdit" required value="${escapeHtml(p.country)}">
        <datalist id="cListEdit">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist>
      </label>
      <label class="field"><span>المدينة *</span><input name="city" required maxlength="60" value="${escapeHtml(p.city)}"></label>
      <label class="field"><span>المحافظة</span>
        <select name="homeGovernorate">
          <option value="">— بدون —</option>
          ${EGYPT_GOVERNORATES.map(g => '<option value="' + escapeHtml(g) + '"' + (g === p.homeGovernorate ? ' selected' : '') + '>' + escapeHtml(g) + '</option>').join('')}
        </select>
      </label>
      <label class="field"><span>المدينة المصرية</span><input name="homeCity" maxlength="60" value="${escapeHtml(p.homeCity||'')}"></label>
      <label class="field"><span>القرية</span><input name="homeVillage" maxlength="60" value="${escapeHtml(p.homeVillage||'')}"></label>
      <label class="field"><span>مجال العمل</span>
        <select name="jobField">${JOB_FIELDS.map(f => '<option value="' + escapeHtml(f) + '"' + (f === p.jobField ? ' selected' : '') + '>' + escapeHtml(f) + '</option>').join('')}</select>
      </label>
      <label class="field"><span>تبحث عن عمل؟</span>
        <select name="lookingForJob"><option value="no"${!p.lookingForJob ? ' selected' : ''}>لا</option><option value="yes"${p.lookingForJob ? ' selected' : ''}>نعم</option></select>
      </label>
      <label class="field"><span>تبحث عن سكن؟</span>
        <select name="lookingForHousing"><option value="no"${!p.lookingForHousing ? ' selected' : ''}>لا</option><option value="yes"${p.lookingForHousing ? ' selected' : ''}>نعم</option></select>
      </label>
      <label class="field"><span>لغة المساعد</span>
        <select name="assistantLang">
          <option value="ar"${p.assistantLang === 'ar' ? ' selected' : ''}>العربية</option>
          <option value="en"${p.assistantLang === 'en' ? ' selected' : ''}>English</option>
        </select>
      </label>
      <div class="row">
        <button type="submit" class="btn btn-primary">حفظ</button>
        <button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button>
      </div>
    </form>
  `);
}

async function toggleSave(type, id){
  const existing = data.saved.find(s => s.type === type && s.itemId === id);
  if(existing){
    await storeDelete('saved', existing.id);
    toast('تم إلغاء الحفظ', 'success');
  } else {
    await storePut('saved', {type:type, itemId:id, savedAt:Date.now()});
    toast('تم الحفظ', 'success');
  }
  data.saved = await storeGetAll('saved');
  closeModal();
  render();
}
async function unsaveItem(savedId){
  if(!savedId){ toast('حدث خطأ', 'error'); return; }
  await storeDelete('saved', savedId);
  data.saved = await storeGetAll('saved');
  toast('تمت الإزالة', 'success');
  render();
}
async function toggleLikePost(id){
  const p = data.posts.find(x => x.id === id);
  if(!p) return;
  if(p.likedByMe){
    p.likes = Math.max(0, (p.likes||0) - 1);
    p.likedByMe = false;
  } else {
    p.likes = (p.likes||0) + 1;
    p.likedByMe = true;
    if(apiConfig.connected && !p.isDemo){
      try { await apiRequest('/api/posts/' + encodeURIComponent(id) + '/like', 'POST', {by: data.profile.name}); } catch(e){}
    }
  }
  await storePut('posts', p);
  data.posts = await storeGetAll('posts');
  render();
}
function toggleComments(id){
  state.openComments[id] = !state.openComments[id];
  render();
}
async function joinGroup(id){
  const g = data.groups.find(x => x.id === id);
  if(!g) return;
  g.joined = !g.joined;
  g.members = Math.max(0, (g.members||0) + (g.joined ? 1 : -1));
  await storePut('groups', g);
  data.groups = await storeGetAll('groups');
  toast(g.joined ? 'تم الانضمام' : 'تمت المغادرة', 'success');
  render();
}
async function blockAuthorOfPost(postId){
  const p = data.posts.find(x => x.id === postId);
  if(!p) return;
  if(/\(أنت\)\s*$/.test(p.author || '')){ toast('لا يمكنك حظر نفسك', 'error'); return; }
  if(!data.blocked.some(b => b.name === p.author)){
    await storePut('blocked', {name:p.author, at:Date.now()});
    data.blocked = await storeGetAll('blocked');
    toast('تم الحظر محليًا', 'success');
  } else {
    toast('محظور بالفعل', 'error');
  }
  render();
}
async function unblockPostAuthor(postId){
  const p = data.posts.find(x => x.id === postId);
  if(!p) return;
  const b = data.blocked.find(x => x.name === p.author);
  if(b){ await storeDelete('blocked', b.id); data.blocked = await storeGetAll('blocked'); toast('تم إلغاء الحظر', 'success'); }
  render();
}
async function deleteExpense(id){
  await storeDelete('expenses', id);
  data.expenses = await storeGetAll('expenses');
  toast('تم الحذف', 'success');
  render();
}
async function toggleTaskDone(id){
  const t = data.tasks.find(x => x.id === id);
  if(!t) return;
  t.done = !t.done;
  await storePut('tasks', t);
  data.tasks = await storeGetAll('tasks');
  render();
}
async function deleteTask(id){
  await storeDelete('tasks', id);
  data.tasks = await storeGetAll('tasks');
  toast('تم الحذف', 'success');
  render();
}
async function blockThread(threadId){
  const t = data.messages.find(x => x.id === threadId);
  if(!t) return;
  if(!data.blocked.some(b => b.name === t.name)){
    await storePut('blocked', {name:t.name, at:Date.now()});
    data.blocked = await storeGetAll('blocked');
    toast('تم الحظر', 'success');
  }
  render();
}
async function unblockThread(threadId){
  const t = data.messages.find(x => x.id === threadId);
  if(!t) return;
  const b = data.blocked.find(x => x.name === t.name);
  if(b){ await storeDelete('blocked', b.id); data.blocked = await storeGetAll('blocked'); toast('تم إلغاء الحظر', 'success'); }
  render();
}
async function deleteThread(threadId){
  await storeDelete('messages', threadId);
  data.messages = await storeGetAll('messages');
  state.openThreadId = null;
  toast('تم الحذف', 'success');
  render();
}

function setTheme(t, save){
  document.documentElement.setAttribute('data-theme', t);
  if(save !== false){ try { localStorage.setItem('ghorba-theme', t); } catch(e){} }
  var m = document.querySelector('meta[name="theme-color"]');
  if(m) m.setAttribute('content', t === 'dark' ? '#0d3d3a' : '#0f766e');
  var b = document.getElementById('themeBtn');
  if(b) b.innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
  document.querySelectorAll('[data-theme-label]').forEach(function(x){ x.innerHTML = t === 'dark' ? ic('sun') + ' تشغيل الوضع النهاري' : ic('moon') + ' تشغيل الوضع الليلي'; });
}
(function(){
  setTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
  if(window.matchMedia){
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var f = function(e){ var saved = null; try { saved = localStorage.getItem('ghorba-theme'); } catch(x){} if(!saved) setTheme(e.matches ? 'dark' : 'light', false); };
    if(mq.addEventListener) mq.addEventListener('change', f);
  }
})();

/* ===================== الأقسام الجديدة ===================== */
const SEED_WORLD = [];
const WORLD_COUNTRIES = ['السعودية','الإمارات','الكويت','قطر','ألمانيا','كندا'];
/* أرقام الطوارئ بالإنجليزي — نفس الأرقام والخدمات اللي في النص العربي، عشان شاشة الإنجليزي تفضل إنجليزي */
const EMG_EN = {
 'السعودية':'Police 999 • Ambulance 997 • Civil defence 998 • Unified number 911',
 'الإمارات':'Police 999 • Ambulance 998 • Fire (civil defence) 997',
 'الكويت':'Police, ambulance and fire 112',
 'قطر':'Police, civil defence and emergencies 999',
 'ألمانيا':'Police 110 • Medical emergencies and fire 112',
 'كندا':'Emergencies 911 (police, ambulance, fire)',
 'بريطانيا':'999 or 112 (the national emergency numbers)',
 'إيطاليا':'112 the single European number (active in some regions only; the other numbers work across Italy) • 113 Police • 115 Fire • 118 Ambulance • 1530 Coast guard',
 'فرنسا':'15 Ambulance (SAMU) • 17 Police • 18 Fire • 114 for deaf and hard-of-hearing callers • 112 the European number',
 'الولايات المتحدة':'911',
 'هولندا':'112',
 'النمسا':'112 the European number • Fire 122 • Police 133 • Ambulance 144 • Emergency doctor 141',
 'سويسرا':'112 • Police 117 • Fire 118 • Ambulance 144',
 'إسبانيا':'112',
 'السويد':'112 • Police (non-emergency) 114 14',
 'أستراليا':'000 (112 also works from a mobile)',
 'البحرين':'Ambulance, civil defence and police 999 • Traffic accidents 199',
 'عمان':'Emergencies (police operations centre) 9999',
 'الأردن':'Unified emergency and police 911 • Ambulance 193 • Civil defence 199',
 'بلجيكا':'112 (fire and ambulance) • Police 101',
 'أيرلندا':'112 (999 also works)',
 'اليونان':'112',
 'تركيا':'112 (health, police, gendarmerie, fire and disasters)'
};
const COUNTRY_GUIDES = {
  'السعودية':{emergency:'الشرطة 999 • الإسعاف 997 • الدفاع المدني 998 • الرقم الموحد 911',src:'https://my.gov.sa/en/emergency-contact',srcName:'بوابة الخدمات الحكومية السعودية',jobs:['سوق العمل متنوع: بناء، مبيعات، ضيافة، صيانة، وظائف فنية وطبية.','غالبًا يرتبط العمل بعقد مع صاحب عمل.','احذر من أي وسيط يطلب مبالغ مقابل وعد بوظيفة.'],housing:['الإيجار يختلف كثيرًا حسب المدينة والحي.','بعض الشركات توفر سكنًا للعاملين، اسأل عنه قبل التوقيع.'],residency:['الإقامة والعمل عادة مرتبطان بصاحب العمل.','اقرأ العقد جيدًا واحتفظ بنسخة.','للتفاصيل الرسمية راجع المصادر الحكومية والسفارة.']},
  'الإمارات':{emergency:'الشرطة 999 • الإسعاف 998 • الإطفاء (الدفاع المدني) 997',src:'https://u.ae/en/information-and-services/justice-safety-and-the-law/Safety/handling-emergencies',srcName:'البوابة الرسمية لحكومة الإمارات u.ae',jobs:['قطاعات كثيرة: ضيافة، عقارات، لوجستيات، تقنية، مبيعات.','المنافسة قوية، جهز سيرة ذاتية محدثة.','تأكد من ترخيص مكتب التوظيف قبل دفع أي رسوم.'],housing:['الأسعار تتفاوت بين الإمارات وبين الأحياء.','السكن المشترك شائع للتوفير.'],residency:['تأشيرة الإقامة غالبًا ترتبط بالعمل أو بالاستثمار أو بالأسرة.','تحقق من الشروط الحالية من الجهات الرسمية.']},
  'الكويت':{emergency:'الشرطة والإسعاف والإطفاء 112',src:'https://e.gov.kw/sites/kgoenglish/Pages/Visitors/TourismInKuwait/EssintialServicesEmergencies.aspx',srcName:'بوابة الحكومة الإلكترونية الكويتية',jobs:['فرص في الخدمات والصحة والتعليم والمقاولات.','تأكد من أن العقد مكتوب وواضح قبل السفر.'],housing:['الإيجار يختلف حسب المنطقة.','اسأل عن شروط الدفع والتأمين قبل الاتفاق.'],residency:['الإقامة ترتبط عادة بجهة العمل.','راجع السفارة والجهات الرسمية للتفاصيل المحدثة.']},
  'قطر':{emergency:'الشرطة والدفاع المدني والطوارئ 999',src:'https://portal.moi.gov.qa/UNCCPCJDoha/English/Important_Numbers.html',srcName:'وزارة الداخلية القطرية',jobs:['فرص في الإنشاءات والضيافة والطاقة والخدمات.','اقرأ العقد جيدًا، وابتعد عن أي شروط غير مكتوبة.'],housing:['بعض الوظائف تتضمن بدل سكن أو سكنًا جاهزًا.','قارن بين المناطق قبل الاستئجار.'],residency:['تصريح الإقامة يعتمد غالبًا على جهة العمل.','تأكد من الإجراءات من المصادر الرسمية.']},
  'ألمانيا':{emergency:'الشرطة 110 • الطوارئ الطبية والإطفاء 112',src:'https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/Notruf/start.html',srcName:'الوكالة الاتحادية للشبكات — أرقام الطوارئ الرسمية',jobs:['الطلب كبير في مهن فنية وصحية وهندسية.','اللغة الألمانية تفرق كثيرًا في فرص العمل.','شهادات الدراسة قد تحتاج اعترافًا رسميًا.'],housing:['إيجاد سكن قد يستغرق وقتًا في المدن الكبيرة.','غالبًا يُطلب إثبات دخل وتأمين إيجار.'],residency:['أنواع الإقامة مختلفة: عمل، دراسة، لم شمل.','التسجيل في عنوان السكن خطوة أساسية في العادة.','للتفاصيل راجع الموقع الحكومي الرسمي والسفارة.']},
  'كندا':{emergency:'الطوارئ 911 (شرطة وإسعاف وإطفاء)',src:'https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/health-care/find-doctors.html',srcName:'حكومة كندا (الهجرة واللاجئون والجنسية)',jobs:['فرص في التقنية والصحة والبناء والخدمات.','الخبرة المحلية والمراجع تساعد كثيرًا.','تعلم الإنجليزية أو الفرنسية مهم.'],housing:['الإيجار يختلف كثيرًا بين المدن.','تجهز لطلب مراجع وإثبات دخل.'],residency:['هناك مسارات متعددة للإقامة والهجرة.','استخدم الموقع الحكومي الرسمي فقط، وتجنب أي سماسرة غير مرخصين.']},
  "بريطانيا":{"emergency": "999 أو 112 (الطوارئ الوطنية)", "src": "https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers", "srcName": "حكومة المملكة المتحدة GOV.UK", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.gov.uk/browse/visas-immigration", "immiName": "التأشيرات والهجرة (GOV.UK)"},
  "إيطاليا":{"emergency": "112 الرقم الأوروبي الموحد (مفعّل في بعض المناطق فقط، وبقية الأرقام تعمل في كل إيطاليا) • 113 الشرطة • 115 الإطفاء • 118 الإسعاف • 1530 خفر السواحل", "src": "https://www.interno.gov.it/it/numeri-utili", "srcName": "وزارة الداخلية الإيطالية (رقم 118 من صفحة وزارة الصحة salute.gov.it)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.portaleimmigrazione.it", "immiName": "بوابة الهجرة الإيطالية"},
  "فرنسا":{"emergency": "15 الإسعاف (SAMU) • 17 الشرطة • 18 الإطفاء • 114 للصم وضعاف السمع • 112 الرقم الأوروبي", "src": "https://www.service-public.gouv.fr/particuliers/vosdroits/F33954", "srcName": "Service-Public.fr", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.immigration.interieur.gouv.fr/en", "immiName": "بوابة الهجرة الفرنسية"},
  "الولايات المتحدة":{"emergency": "911", "src": "https://www.usa.gov/report-crime", "srcName": "USA.gov", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.uscis.gov", "immiName": "USCIS (الهجرة الأمريكية)"},
  "هولندا":{"emergency": "112", "src": "https://www.government.nl/documents/question-and-answer/emergency-number-112/when-can-i-call-112", "srcName": "حكومة هولندا", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.ind.nl/en", "immiName": "IND (الهجرة الهولندية)"},
  "النمسا":{"emergency": "112 الرقم الأوروبي • الإطفاء 122 • الشرطة 133 • الإسعاف 144 • طبيب الطوارئ 141", "src": "https://www.gesundheit.gv.at/service/notruf/notrufnummern.html", "srcName": "gesundheit.gv.at", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "سويسرا":{"emergency": "112 • الشرطة 117 • الإطفاء 118 • الإسعاف 144", "src": "https://www.ch.ch/en/safety-and-justice/emergencies-and-danger/", "srcName": "ch.ch (بوابة الحكومة السويسرية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "إسبانيا":{"emergency": "112", "src": "https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/asistencia-sanitaria/numeros-urgencia", "srcName": "الإدارة العامة الإسبانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "السويد":{"emergency": "112 • الشرطة (غير الطارئ) 114 14", "src": "https://polisen.se/en/contacting-the-police/", "srcName": "شرطة السويد (و SOS Alarm)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.migrationsverket.se/en", "immiName": "مصلحة الهجرة السويدية"},
  "أستراليا":{"emergency": "000 (ومن الموبايل يعمل 112 أيضًا)", "src": "https://www.infrastructure.gov.au/media-communications/phone/triple-zero/how-call-triple-zero-000", "srcName": "حكومة أستراليا", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://immi.homeaffairs.gov.au", "immiName": "وزارة الشؤون الداخلية (الهجرة)"},
  "البحرين":{"emergency": "الإسعاف والدفاع المدني والشرطة 999 • حوادث المرور 199", "src": "https://www.bahrain.bh/wps/portal/en/BNP/DirectoryOfEmergencyHotlineNumbers", "srcName": "بوابة البحرين الوطنية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "عمان":{"emergency": "الطوارئ (مركز عمليات الشرطة) 9999", "src": "https://www.rop.gov.om/english/contactus.aspx", "srcName": "شرطة عمان السلطانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "الأردن":{"emergency": "الطوارئ الموحد والشرطة 911 • الإسعاف 193 • الدفاع المدني 199", "src": "https://portal.jordan.gov.jo/wps/portal/Home/Connect/ImportantNumbers", "srcName": "البوابة الحكومية الأردنية (الإسعاف 193 من jordan.gov.jo)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "بلجيكا":{"emergency": "112 (الإطفاء والإسعاف) • الشرطة 101", "src": "https://112.be/en/who-and-how-call", "srcName": "112.be (الخدمات الفيدرالية البلجيكية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "أيرلندا":{"emergency": "112 (يعمل أيضًا 999)", "src": "https://www.garda.ie/en/victim-services/reporting-a-crime-faqs/what-happens-when-i-call-112-or-999-.html", "srcName": "شرطة أيرلندا (غاردا) و gov.ie", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "اليونان":{"emergency": "112", "src": "https://civilprotection.gov.gr/en/112/pote-pos-kalo", "srcName": "وزارة المناخ والحماية المدنية اليونانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "تركيا":{"emergency": "112 (الصحة والشرطة والدرك والإطفاء والكوارث)", "src": "https://www.112.gov.tr/", "srcName": "112 Acil Çağrı (الحكومة التركية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]}
};
const FAQS = [
  ['هل المحتوى في التطبيق حقيقي؟','نعم. السكن والمجتمع ينشرها مستخدمون حقيقيون بحسابات مسجلة. الوظائف بعضها ينشره مستخدمون وبعضها مستورد من مواقع وظائف معروفة وعليه اسم المصدر ورابط الإعلان الأصلي. الأخبار عناوين حية من مواقع إخبارية. لا يوجد محتوى وهمي. وإذا لم يوجد محتوى بعد في قسم، ستجده فارغًا حتى ينشر أحد.'],
  ['أين تُحفظ بياناتي؟','المنشورات والإعلانات والحساب على خادم التطبيق (Supabase). ولما تسجّل دخول، المحفوظات والمهام والمصروفات وقوائم الإجراءات وإعداداتك بتتزامن مع حسابك عشان تفضل معاك على أي جهاز. المستندات وسجل البحث والموقع بيفضلوا على جهازك فقط، ومحدش غيرك بيشوف الحاجات دي.'],
  ['كيف أحفظ وظيفة أو سكن أو خبر؟','اضغط زر "حفظ" في البطاقة، وتلاقيه بعدها في قسم المحفوظات. تقدر تزيله من هناك.'],
  ['كيف أبحث في كل الأقسام؟','من أي صفحة اضغط أيقونة البحث فوق، أو من الرئيسية أو من المزيد. البحث بيغطي الوظائف والسكن والمجتمع والأخبار وأدلة الخدمات ونصائح المغتربين وتعلّم اللغة ودليل الدولة وأرقام الطوارئ، وتقدر تحدد الدولة أو المدينة أو النوع من "تصفية متقدمة".'],
  ['المساعد بيرد إزاي؟','المساعد مساعد ذكاء اصطناعي (Google Gemini) بيرد على أسئلتك عن الإقامة والشغل والسكن وأرقام الطوارئ. ممكن يغلط، ومش نصيحة قانونية أو رسمية، فتحقق من السفارة والجهات الحكومية. سؤالك بيتبعت للخدمة عشان يترد عليه، فمتكتبش فيه بيانات شخصية زي الرقم القومي أو الجواز. عنده حد يومي للأسئلة لكل مستخدم.'],
  ['هل معلومات دليل الدولة رسمية؟','أرقام الطوارئ مأخوذة من مواقع حكومية رسمية ومكتوب مصدر كل رقم. باقي النصائح عامة للاسترشاد فقط، وتحقق دائمًا من السفارة والمصادر الحكومية قبل أي قرار.'],
  ['كيف أستخدم التطبيق بدون إنترنت؟','بعد أول فتح يفتح التطبيق بدون إنترنت ويعرض آخر نسخة محفوظة. النشر والأخبار الحية يحتاجان اتصالًا، ويمكن تثبيت التطبيق على الشاشة الرئيسية.'],
  ['كيف أحذف حسابي؟','من المزيد ← حسابي ← "حذف حسابي وكل محتواي". يُحذف الحساب وكل ما نشرته نهائيًا.'],
  ['كيف أتواصل معكم؟','من نموذج "تواصل معنا" أسفل هذه الصفحة. رسالتك تصل فعلًا إلى فريق التطبيق.']
];
/* English FAQ text, same order as FAQS, so the English UI shows full answers instead of a half-translated mix */
const FAQS_EN = [
  ['Is the content in the app real?','Yes. Housing and community posts come from real users with registered accounts. Some jobs are posted by users and some are imported from well-known job sites, with the source name and a link to the original ad shown. News are live headlines from news sites. There is no fake content. If a section has no content yet it stays empty until someone posts.'],
  ['Where is my data stored?','Posts, listings and your account are on the app server (Supabase). When you are signed in, your saved items, tasks, expenses, checklists and settings also sync to your account so they follow you to any device. Documents, search history and your location stay on your device only, and nobody else can see them.'],
  ['How do I save a job, a housing listing or a news item?','Tap Save on the card and you will find it later in Saved. You can remove it from there.'],
  ['How do I search across every section?','From any page tap the search icon at the top, or from Home or from More. Search covers jobs, housing, community, news, service guides, expat tips, language learning, the country guide and emergency numbers. You can set the country, city or type from Advanced filters.'],
  ['How does the assistant answer?','The assistant is an AI assistant (Google Gemini) that answers your questions about residence, work, housing and emergency numbers. It can be wrong, and it is not legal or official advice, so check with the embassy and government bodies. Your question is sent to the service to be answered, so do not include personal data such as your national ID or passport number. It has a daily question limit per user.'],
  ['Is the country guide information official?','Emergency numbers are taken from official government sites and the source of each number is shown. The rest of the tips is general guidance only; always check the embassy and government sources before any decision.'],
  ['How do I use the app offline?','After the first open the app opens without a connection and shows the last saved copy. Posting and live news need a connection. You can also add the app to your home screen.'],
  ['How do I delete my account?','From More → My account → "Delete my account and all my content". The account and everything you posted are deleted permanently.'],
  ['How do I contact you?','From the "Contact us" form at the bottom of this page. Your message really reaches the app team.']
];
function faqAt(i){ const e = FAQS_EN[i] || []; return [T2(FAQS[i][0], e[0] || FAQS[i][0]), T2(FAQS[i][1], e[1] || FAQS[i][1])]; }
const SEARCH_PAGES = [
 ['jobs','الوظائف','وظائف شغل عمل توظيف','Jobs','jobs work employment hiring'],
 ['housing','السكن','سكن ايجار شقة اوضة','Housing','housing rent flat apartment room'],
 ['cities','المجتمع','مجتمع مدينة منشورات اسئلة','Community','community city posts questions'],
 ['news','أخبار بلدي','اخبار','My country news','news'],
 ['assistant','اسأل غربة مصري','مساعد سؤال شات','Ask Ghorba Masri','assistant question chat help'],
 ['country','دليل الدولة','دولة ارقام طوارئ سفارة قنصلية','Country guide','country emergency numbers embassy consulate'],
 ['first30','أول 30 يوم','اول شهر وصول وصلت','First 30 days','first month arrival arrived'],
 ['saved','المحفوظات','محفوظ مفضلة','Saved','saved favourites'],
 ['tools','الأدوات والحاسبة والمهام','حاسبة مصروفات مهام ميزانية','Tools and calculator','calculator expenses tasks budget'],
 ['prayer','أوقات الصلاة والقبلة','صلاة اذان قبلة','Prayer times and qibla','prayer adhan qibla'],
 ['apps','متابعة طلباتي','طلبات تقديم مقابلة','My applications','applications interview'],
 ['docs','مستنداتي وتذكير الانتهاء','مستندات جواز اقامة تاشيرة انتهاء','My documents','documents passport residence visa expiry'],
 ['checklists','قوائم الإجراءات','قوائم اجراءات','Action checklists','checklists procedures'],
 ['scams','احذر النصب','نصب احتيال تحذير بلاغ','Beware of scams','scam fraud warning report'],
 ['account','حسابي','حساب حذف اسم','My account','account delete name'],
 ['profile','الملف الشخصي','ملف بيانات','Profile','profile data'],
 ['support','الدعم والمساعدة','دعم مساعدة مشكلة تواصل','Support and help','support help problem contact'],
 ['settings','الإعدادات والخصوصية','اعدادات خصوصية مظهر ليلي','Settings and privacy','settings privacy theme dark'],
 ['svc','أدلة الخدمات','دليل خدمة تصريح اقامة فيزا اوراق حكومة','Service guides','service guide permit residence visa paperwork government'],
 ['lang','تعلّم اللغة','لغة ايطالي الماني كلمات عبارات','Learn the language','language Italian German words phrases'],
 ['tips','نصائح للمغتربين','نصيحة نصايح ارشاد','Expat tips','tip tips advice'],
 ['inbox','الإشعارات','اشعارات تنبيه','Notifications','notifications alert']
];
Object.assign(state, {worldCountry:'', guideCountry:'', f30Country:'', savedTab:'all', gsMore:{}, adv:{q:'', scope:'all', country:'', city:'', savedOnly:false}});

function normAr(s){
  /* توحيد الكتابة العربية: التشكيل والتطويل، أ/إ/آ ← ا، ة ← ه، ى ← ي، ؤ/ئ، الأرقام العربية، وعلامات الترقيم كمسافة */
  return String(s==null?'':s).toLowerCase()
    .replace(/[\u064B-\u0655\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .replace(/[\u0660-\u0669]/g,function(d){ return String(d.charCodeAt(0)-0x0660); })
    .replace(/[\u06F0-\u06F9]/g,function(d){ return String(d.charCodeAt(0)-0x06F0); })
    .replace(/[^\p{L}\p{N}]+/gu,' ')
    .replace(/\s+/g,' ').trim();
}
/* ---- ترجمة كلمات البحث (عربي -> إنجليزي/ألماني) لأن إعلانات الوظائف المستوردة بلغة بلدها ---- */
const QT_RAW = {
 'مهندس':['engineer','ingenieur','engineering'],'مهندسه':['engineer','ingenieurin'],'طبيب':['doctor','arzt','physician'],'دكتور':['doctor','arzt','physician'],
 'ممرض':['nurse','pflege','krankenpfleger'],'ممرضه':['nurse','pflege','krankenschwester'],'محاسب':['accountant','buchhalter','accounting','buchhaltung'],
 'سائق':['driver','fahrer'],'طباخ':['cook','chef','koch'],'شيف':['chef','koch','cook'],'نجار':['carpenter','tischler','schreiner'],
 'كهربائي':['electrician','elektriker','elektroniker'],'سباك':['plumber','installateur','sanit'],'ميكانيكي':['mechanic','mechaniker','mechatroniker'],
 'مبرمج':['developer','programmer','software','entwickler'],'مطور':['developer','entwickler','software'],'مصمم':['designer','design'],
 'محلل':['analyst','analytics','analyst'],'مدير':['manager','director','leiter','head of'],'مبيعات':['sales','vertrieb'],'بائع':['sales','verk','seller','cashier','kassier'],
 'تسويق':['marketing'],'موارد بشريه':['hr ','human resources','personal','recruit'],'مدرس':['teacher','lehrer','tutor'],'معلم':['teacher','lehrer'],
 'عامل':['worker','helfer','operator','mitarbeiter'],'مستودع':['warehouse','lager','logistik'],'مخزن':['warehouse','lager'],'توصيل':['delivery','kurier','zusteller','courier'],
 'امن':['security','sicherheit','wachschutz'],'حارس':['security','wachschutz'],'نظافه':['cleaning','reinigung','cleaner'],'فندق':['hotel'],'مطعم':['restaurant','gastro','service'],
 'صيدلي':['pharmacist','apotheker','pharma'],'اسنان':['dentist','dental','zahnarzt','zahn'],'محامي':['lawyer','attorney','rechtsanwalt','jurist'],
 'عن بعد':['remote','home office','homeoffice'],'دوام جزئي':['part-time','part time','teilzeit'],'دوام كامل':['full-time','full time','vollzeit'],
 'تدريب':['intern','internship','praktikum','ausbildung','trainee'],'بناء':['construction','bau','builder'],'لحام':['welder','schwei'],'حداد':['blacksmith','schlosser','metal'],
 'خياط':['tailor','schneider'],'مزارع':['farm','agricultur','landwirt'],'مترجم':['translator','dolmetscher','translation','übersetz'],'استشاري':['consultant','berater','consulting'],
 'محاسبه':['accounting','buchhaltung','accountant'],'ماليه':['finance','financial','finanz'],'بنك':['bank'],'طيران':['aviation','airline','flight','flug'],
 'تمريض':['nursing','pflege','nurse'],'رعايه':['care','pflege'],'عمل':['job','arbeit','work'],'وظيفه':['job','stelle'],'شغل':['job','work']
};
const QT_CITIES = {'برلين':['berlin'],'ميونخ':['munich','münchen'],'هامبورغ':['hamburg'],'فرانكفورت':['frankfurt'],'كولونيا':['cologne','köln'],'دوسلدورف':['düsseldorf','dusseldorf'],'شتوتغارت':['stuttgart'],
 'باريس':['paris'],'ليون':['lyon'],'مرسيليا':['marseille'],'روما':['rome','roma'],'ميلانو':['milan','milano'],'نابولي':['naples','napoli'],'تورينو':['turin','torino'],'مدريد':['madrid'],'برشلونه':['barcelona'],
 'امستردام':['amsterdam'],'روتردام':['rotterdam'],'لاهاي':['the hague','den haag'],'فيينا':['vienna','wien'],'ستوكهولم':['stockholm'],'غوتنبرغ':['gothenburg','göteborg'],'لندن':['london'],'مانشستر':['manchester'],
 'نيويورك':['new york'],'لوس انجلوس':['los angeles'],'شيكاغو':['chicago'],'تورونتو':['toronto'],'مونتريال':['montreal'],'فانكوفر':['vancouver'],'سيدني':['sydney'],'ملبورن':['melbourne'],
 'دبي':['dubai'],'ابوظبي':['abu dhabi'],'الشارقه':['sharjah'],'الرياض':['riyadh'],'جده':['jeddah'],'الدوحه':['doha'],'اسطنبول':['istanbul'],'انقره':['ankara'],'بروكسل':['brussels','bruxelles'],'زيورخ':['zurich','zürich'],'جنيف':['geneva','genève'],'كوبنهاغن':['copenhagen','københavn'],'دبلن':['dublin'],'اوسلو':['oslo'],'هلسنكي':['helsinki'],'وارسو':['warsaw'],'براغ':['prague','praha'],'لشبونه':['lisbon','lisboa'],'اثينا':['athens']};
const QT = {}; [QT_RAW, QT_CITIES].forEach(m => Object.keys(m).forEach(k => { QT[normAr(k)] = m[k].map(v => normAr(v)); }));
const QT_PHRASES = Object.keys(QT).filter(k => k.indexOf(' ') !== -1).sort((a,b) => b.length - a.length);
function qGroups(raw){
  let q = normAr(String(raw||'')).replace(/\s+/g,' ').trim(); if(!q) return [];
  const groups = [];
  QT_PHRASES.forEach(p => { if(q.indexOf(p) !== -1){ groups.push([p].concat(QT[p])); q = q.replace(p, ' '); } });
  q.split(/\s+/).filter(Boolean).forEach(t => {
    const alts = [t]; const bare = t.length > 3 && t.indexOf('ال') === 0 ? t.slice(2) : t;
    Object.keys(QT).forEach(k => { if(k.indexOf(' ') === -1 && k.length >= 3 && (bare === k || (bare.length > k.length && bare.indexOf(k) === 0 && bare.length - k.length <= 3))) QT[k].forEach(v => alts.push(v)); });
    groups.push(alts);
  });
  return groups;
}
function qMatch(hay, groups){ return groups.every(g => g.some(a => hay.indexOf(a) !== -1)); }
function isSavedItem(type, id){ return data.saved.some(s => s.type === type && s.itemId === id); }
function saveBtn(action, id, type){
  return '<button class="btn btn-ghost btn-sm" type="button" data-action="' + action + '" data-id="' + escapeHtml(id) + '">' + (isSavedItem(type, id) ? 'إلغاء الحفظ' : 'حفظ') + '</button>';
}
function demoBadge(x){ return ''; }

/* ---- من كل العالم ---- */
function worldCard(w, compact){
  const mine = /\(أنت\)\s*$/.test(w.author || '');
  return `
  <div class="post-card">
    <div class="post-head"><div>
      <div class="post-author">${escapeHtml(w.author)}${demoBadge(w)} <span class="badge">${w.kind === 'news' ? 'خبر' : 'منشور'}</span></div>
      <div class="post-time">${ic('pin')} ${escapeHtml(w.country)}${w.city ? ' - ' + escapeHtml(w.city) : ''} · ${escapeHtml(timeAgo(w.createdAt))}</div>
    </div></div>
    <div class="post-body">${escapeHtml(w.body)}</div>
    <div class="post-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-action="likeWorld" data-id="${escapeHtml(w.id)}">${ic(w.likedByMe ? 'heartfill' : 'heart')} ${w.likes || 0}</button>
      ${saveBtn('saveWorld', w.id, 'world')}
      ${mine ? '<button class="btn btn-danger btn-sm" type="button" data-action="deleteWorld" data-id="' + escapeHtml(w.id) + '">حذف</button>' : ''}
    </div>
  </div>`;
}
function renderWorld(){
  const c = state.worldCountry;
  const list = data.world.filter(w => !c || w.country === c).sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  const countries = WORLD_COUNTRIES.concat(data.world.map(w => w.country).filter(x => x && WORLD_COUNTRIES.indexOf(x) === -1).filter((x,i,a) => a.indexOf(x) === i));
  return `
  <div class="container">
    <h1>من كل العالم</h1>
    <div class="demo-banner">منشورات وأخبار من مصريين في دول مختلفة. </div>
    <div class="row" style="margin-bottom:10px"><button class="btn btn-primary" type="button" data-action="openWorldPost">منشور جديد</button></div>
    <div class="chips">
      <button type="button" class="${!c ? 'active' : ''}" data-action="setWorldCountry" data-c="">كل الدول</button>
      ${countries.map(x => '<button type="button" class="' + (c === x ? 'active' : '') + '" data-action="setWorldCountry" data-c="' + escapeHtml(x) + '">' + escapeHtml(x) + '</button>').join('')}
    </div>
    ${list.length ? list.map(worldCard).join('') : '<div class="empty">لا توجد منشورات من هذه الدولة بعد.</div>'}
  </div>`;
}
function showWorldPostForm(){
  const def = state.worldCountry || (WORLD_COUNTRIES.indexOf(data.profile.country) !== -1 ? data.profile.country : '');
  showModal(`
    <h2>منشور جديد</h2>
    <div class="demo-banner">سيُحفظ على جهازك فقط.</div>
    <form data-form="worldPost" class="field-box">
      <label class="field"><span>الدولة</span><input name="country" list="worldCountriesList" value="${escapeHtml(def)}" required maxlength="30" autocomplete="off">
        <datalist id="worldCountriesList">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist></label>
      <label class="field"><span>المدينة (اختياري)</span><input name="city" maxlength="30" autocomplete="off"></label>
      <label class="field"><span>النوع</span><select name="kind"><option value="post">منشور</option><option value="news">خبر</option></select></label>
      <label class="field"><span>النص</span><textarea name="body" rows="4" required maxlength="500"></textarea></label>
      <div class="row"><button type="submit" class="btn btn-primary">نشر</button><button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button></div>
    </form>`);
}

const F30_DATE='2026-12-02';
const F30_STEPS=[['permit','الإقامة والتأشيرة','اعرف نوع الإقامة أو التأشيرة المناسب لوضعك (عمل، دراسة، أسرة) وقدّم في الموعد المحدد.','Residence permit and visa'],['bank','فتح حساب بنكي','افتح حساب بنكي محلي. غالبًا تحتاج جواز السفر وإثبات إقامة أو عنوان، والشروط تختلف من بنك لآخر.','Open a bank account'],['health','التأمين الصحي','رتّب تأمينك الصحي أو سجّل في نظام الصحة الحكومي حسب وضعك.','Health insurance'],['address','تسجيل العنوان / الهوية المحلية','سجّل أو حدّث عنوانك أو بيانات هويتك لدى الجهة المحلية إن كان ذلك مطلوبًا في دولتك.','Register your address / local ID'],['transport','المواصلات','اعرف وسائل المواصلات والاشتراكات المتاحة في مدينتك.','Transport']];
const F30_DATA={"ألمانيا": {"permit": {"t": "gov", "n": "بوابة الحكومة الاتحادية Make it in Germany", "u": "https://www.make-it-in-germany.com/en/visa-residence/types"}, "bank": {"t": "gov", "n": "بوابة الحكومة الاتحادية Make it in Germany", "u": "https://www.make-it-in-germany.com/en/living-in-germany/finances-insurance/bank-account"}, "health": {"t": "gov", "n": "بوابة الحكومة الاتحادية Make it in Germany", "u": "https://www.make-it-in-germany.com/en/living-in-germany/finances-insurance/health-insurance"}, "address": {"t": "gov", "n": "بوابة الحكومة الاتحادية Make it in Germany", "u": "https://www.make-it-in-germany.com/en/living-in-germany/arrival/registration"}, "transport": {"t": "op", "n": "السكك الحديدية الألمانية Deutsche Bahn", "u": "https://www.bahn.de/en"}}, "المملكة المتحدة": {"permit": {"t": "gov", "n": "GOV.UK", "u": "https://www.gov.uk/browse/visas-immigration"}, "health": {"t": "gov", "n": "هيئة الصحة الوطنية NHS", "u": "https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/"}, "transport": {"t": "op", "n": "هيئة مواصلات لندن TfL", "u": "https://tfl.gov.uk/fares/"}}, "فرنسا": {"permit": {"t": "gov", "n": "الخدمة العامة Service-Public", "u": "https://www.service-public.fr/particuliers/vosdroits/N110"}, "bank": {"t": "gov", "n": "الخدمة العامة Service-Public", "u": "https://www.service-public.gouv.fr/particuliers/vosdroits/F2413"}, "health": {"t": "gov", "n": "التأمين الصحي الفرنسي ameli", "u": "https://www.ameli.fr/assure/droits-demarches/europe-international/protection-sociale-france"}, "address": {"t": "gov", "n": "الخدمة العامة Service-Public", "u": "https://www.service-public.fr/particuliers/vosdroits/N31"}, "transport": {"t": "op", "n": "هيئة مواصلات باريس RATP", "u": "https://www.ratp.fr/en"}}, "إيطاليا": {"permit": {"t": "gov", "n": "بوابة الهجرة الإيطالية", "u": "https://www.portaleimmigrazione.it/"}, "bank": {"t": "gov", "n": "بنك إيطاليا (المركزي)", "u": "https://economiapertutti.bancaditalia.it/notizie-e-rubriche/notizie/conosci-il-conto-di-base-averlo-un-tuo-diritto/"}, "health": {"t": "gov", "n": "وزارة الصحة الإيطالية", "u": "https://www.salute.gov.it/portale/temi/p2_6.jsp?lingua=english&id=1224&area=Servizi_per_cittadini_stranieri"}, "transport": {"t": "op", "n": "القطارات الإيطالية Trenitalia", "u": "https://www.trenitalia.com/en.html"}}, "إسبانيا": {"permit": {"t": "gov", "n": "وزارة الإدماج والهجرة", "u": "https://inclusion.gob.es/web/migraciones/vivir-en-espana"}, "bank": {"t": "gov", "n": "بنك إسبانيا (المركزي)", "u": "https://clientebancario.bde.es/pcb/en/"}, "health": {"t": "gov", "n": "وزارة الصحة الإسبانية", "u": "https://www.sanidad.gob.es/en/"}, "transport": {"t": "op", "n": "القطارات الإسبانية Renfe", "u": "https://www.renfe.com/es/en"}}, "هولندا": {"permit": {"t": "gov", "n": "دائرة الهجرة والتجنيس IND", "u": "https://ind.nl/en"}, "health": {"t": "gov", "n": "حكومة هولندا", "u": "https://www.government.nl/topics/health-insurance"}, "address": {"t": "gov", "n": "حكومة هولندا", "u": "https://www.government.nl/documents/question-and-answer/when-should-i-register-with-the-personal-records-database-as-a-resident"}, "transport": {"t": "op", "n": "القطارات الهولندية NS", "u": "https://www.ns.nl/en"}}, "كندا": {"permit": {"t": "gov", "n": "حكومة كندا", "u": "https://www.canada.ca/en/immigration-refugees-citizenship/services/new-immigrants/pr-card.html"}, "bank": {"t": "gov", "n": "حكومة كندا (وكالة حماية المستهلك المالي)", "u": "https://www.canada.ca/en/financial-consumer-agency/services/banking/opening-bank-account.html"}, "health": {"t": "gov", "n": "حكومة كندا", "u": "https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/health-care.html"}, "address": {"t": "gov", "n": "حكومة كندا (ماذا تفعل بعد الوصول)", "u": "https://www.canada.ca/content/dam/ircc/documents/pdf/english/corporate/publications-manuals/welcome_to_canada_important_things_to_do_after_you_arrive_e.pdf"}, "transport": {"t": "gov", "n": "حكومة كندا", "u": "https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/transportation.html"}}, "الولايات المتحدة": {"permit": {"t": "gov", "n": "USCIS", "u": "https://www.uscis.gov/green-card"}, "bank": {"t": "gov", "n": "مكتب حماية المستهلك المالي CFPB", "u": "https://www.consumerfinance.gov/consumer-tools/bank-accounts/"}, "health": {"t": "gov", "n": "HealthCare.gov", "u": "https://www.healthcare.gov/immigrants/"}, "address": {"t": "gov", "n": "هيئة البريد الأمريكية USPS", "u": "https://www.usps.com/manage/forward.htm"}, "transport": {"t": "gov", "n": "USA.gov", "u": "https://www.usa.gov/non-citizen-driving"}}, "أستراليا": {"permit": {"t": "gov", "n": "وزارة الداخلية الأسترالية", "u": "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing"}, "health": {"t": "gov", "n": "Services Australia", "u": "https://www.servicesaustralia.gov.au/medicare"}, "address": {"t": "gov", "n": "Services Australia", "u": "https://www.servicesaustralia.gov.au/changing-your-address-if-youre-moving-house"}}, "تركيا": {"permit": {"t": "gov", "n": "رئاسة إدارة الهجرة التركية", "u": "https://en.goc.gov.tr/about-residence-permit-applications"}, "health": {"t": "gov", "n": "مؤسسة الضمان الاجتماعي SGK", "u": "https://www.sgk.gov.tr/"}, "address": {"t": "gov", "n": "مديرية النفوس والمواطنة NVI", "u": "https://www.nvi.gov.tr/"}}, "الإمارات": {"permit": {"t": "gov", "n": "البوابة الرسمية u.ae", "u": "https://u.ae/en/information-and-services/visa-and-emirates-id"}, "bank": {"t": "gov", "n": "البوابة الرسمية u.ae", "u": "https://u.ae/en/information-and-services/finance-and-investment/banking-in-uae"}, "health": {"t": "gov", "n": "البوابة الرسمية u.ae", "u": "https://u.ae/en/information-and-services/health-and-fitness/healthcare-access-and-insurance/getting-a-health-insurance"}, "address": {"t": "gov", "n": "البوابة الرسمية u.ae (الهوية الإماراتية)", "u": "https://u.ae/en/information-and-services/visa-and-emirates-id/emirates-id"}, "transport": {"t": "op", "n": "هيئة الطرق والمواصلات RTA (بطاقة نول)", "u": "https://www.rta.ae/wps/portal/rta/ae/public-transport/About-Nol-Card"}}, "السعودية": {"permit": {"t": "gov", "n": "منصة أبشر", "u": "https://www.absher.sa/"}, "bank": {"t": "gov", "n": "البنك المركزي السعودي", "u": "https://www.sama.gov.sa/en-US/Pages/default.aspx"}, "address": {"t": "gov", "n": "المنصة الوطنية الموحدة", "u": "https://my.gov.sa/en"}}, "قطر": {"permit": {"t": "gov", "n": "وزارة الداخلية القطرية", "u": "https://portal.moi.gov.qa/wps/portal/MOINEW/"}, "health": {"t": "gov", "n": "وزارة الصحة العامة القطرية", "u": "https://www.moph.gov.qa/english/Pages/default.aspx"}, "address": {"t": "gov", "n": "بوابة حكومي", "u": "https://hukoomi.gov.qa/en"}}, "الكويت": {"bank": {"t": "gov", "n": "بنك الكويت المركزي", "u": "https://www.cbk.gov.kw/en"}}, "النمسا": {"permit": {"t": "gov", "n": "بوابة الهجرة النمساوية", "u": "https://www.migration.gv.at/en/"}, "health": {"t": "gov", "n": "بوابة الصحة النمساوية", "u": "https://www.gesundheit.gv.at/"}, "address": {"t": "gov", "n": "البوابة الحكومية النمساوية", "u": "https://www.oesterreich.gv.at/en"}, "transport": {"t": "op", "n": "السكك الحديدية النمساوية ÖBB", "u": "https://www.oebb.at/en/"}}, "السويد": {"permit": {"t": "gov", "n": "مصلحة الهجرة السويدية", "u": "https://www.migrationsverket.se/en"}, "address": {"t": "gov", "n": "مصلحة الضرائب السويدية Skatteverket", "u": "https://www.skatteverket.se/servicelankar/otherlanguages/englishengelska/individualsandemployees/movingtosweden.4.7be5268414bea064694c40c.html"}, "transport": {"t": "op", "n": "السكك الحديدية السويدية SJ", "u": "https://www.sj.se/en"}}};

function renderFirst30(){
  const names = Object.keys(F30_DATA);
  let c = state.f30Country;
  if(!F30_DATA[c]) c = F30_DATA[data.profile.country] ? data.profile.country : names[0];
  const g = F30_DATA[c];
  const tl = {gov:'مصدر حكومي رسمي', op:'جهة تشغيل رسمية'};
  const dm = (window.GM_F30 && window.GM_F30.rec && window.GM_F30.rec.done && window.GM_F30.rec.done[c]) || {};
  const doneN = F30_STEPS.filter(s => dm[s[0]]).length;
  const steps = F30_STEPS.map((s, i) => {
    const l = g[s[0]], done = !!dm[s[0]];
    return `<div class="card guide-sec${done ? ' f30-done' : ''}"><h3><span class="badge">${i+1}</span> ${escapeHtml(s[1])}</h3><p>${escapeHtml(s[2])}</p>` + (l
      ? `<p class="small"><a href="${escapeHtml(l.u)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.n)}</a> <span class="badge">${tl[l.t]}</span></p><p class="muted small">تم فحص الرابط بتاريخ ${F30_DATE}.</p>`
      : `<p class="muted small">لا يوجد رابط رسمي تم التحقق منه لهذه الخطوة بعد. ابحث في موقع الحكومة أو اسأل السفارة.</p>`)
      + `<label class="f30-chk"><input type="checkbox" style="width:auto" data-xchange="f30Done" data-c="${escapeHtml(c)}" data-k="${escapeHtml(s[0])}"${done ? ' checked' : ''}> <span>${T2('خلصت الخطوة دي','I finished this step')}</span></label></div>`;
  }).join('');
  return `
  <div class="container">
    <h1>أول 30 يوم</h1>
    <div class="demo-banner">خطوات أساسية لأول شهر في الدولة، كل خطوة بلينك الموقع الرسمي. الروابط اتفحصت وشغالة بتاريخ ${F30_DATE}. الشرح عام للاسترشاد وليس نصيحة قانونية، والشروط والرسوم تتغير، فاعتمد دائمًا على الموقع الرسمي.</div>
    <div class="chips wrap">${names.map(n => '<button type="button" class="' + (n === c ? 'active' : '') + '" data-action="setF30Country" data-c="' + escapeHtml(n) + '">' + escapeHtml(n) + '</button>').join('')}</div>
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>${T2('خلصت ' + doneN + ' من ' + F30_STEPS.length, doneN + ' of ' + F30_STEPS.length + ' done')}</b><span class="muted small">${T2(doneN === F30_STEPS.length ? 'تمام، كل الخطوات خلصت.' : 'علّم على كل خطوة تخلصها، وهتلاقي تذكير بالباقي في مركز الإشعارات.', doneN === F30_STEPS.length ? 'All steps done.' : 'Tick each step as you finish it; the rest show up as reminders in the notification centre.')}</span></div>
    ${steps}
    <p class="muted small">الدليل يغطي ${names.length} دولة حاليًا، والباقي بيتضاف تدريجيًا.</p>
  </div>`;
}
/* ---- دليل الدولة ---- */
function renderCountry(){
  const names = Object.keys(COUNTRY_GUIDES);
  let c = state.guideCountry;
  if(!COUNTRY_GUIDES[c]) c = COUNTRY_GUIDES[data.profile.country] ? data.profile.country : names[0];
  const g = COUNTRY_GUIDES[c];
  const sec = (title, icon, arr) => !arr || !arr.length ? '' : `<div class="card guide-sec"><h3>${ic(icon)} ${escapeHtml(title)}</h3><ul>${arr.map(x => '<li>' + escapeHtml(x) + '</li>').join('')}</ul></div>`;
  return `
  <div class="container">
    <h1>دليل الدولة</h1>
    <div class="demo-banner">أرقام الطوارئ من مواقع حكومية رسمية (المصدر تحت كل رقم). باقي المعلومات عامة للاسترشاد فقط وليست نصيحة قانونية أو رسمية: تحقق من السفارة والمصادر الحكومية.</div>
    <div class="chips">${names.map(n => '<button type="button" class="' + (n === c ? 'active' : '') + '" data-action="setGuideCountry" data-c="' + escapeHtml(n) + '">' + escapeHtml(n) + '</button>').join('')}</div>
    ${sec('سوق العمل', 'briefcase', g.jobs)}
    ${sec('السكن', 'building', g.housing)}
    ${sec('الإقامة (أساسيات)', 'lock', g.residency)}${window.GM_SALARY ? GM_SALARY.html(c) : ''}${g.immi ? '<p class="muted small" style="margin:-6px 4px 12px">البوابة الرسمية: <a href="' + escapeHtml(g.immi) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(g.immiName) + '</a></p>' : ''}
    <div class="card guide-sec"><h3>${ic('alert')} ${T2('أرقام الطوارئ','Emergency numbers')}</h3><p dir="auto">${escapeHtml(gmEn() && EMG_EN[c] ? EMG_EN[c] : g.emergency)}</p>${g.src ? '<p class="muted small">' + T2('المصدر الرسمي: ','Official source: ') + '<a href="' + escapeHtml(g.src) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(gmEn() ? cgHostOf(g.src) : g.srcName) + '</a></p>' : ''}</div>
    <div class="row">
      <button class="btn btn-primary btn-sm" type="button" data-action="guideJobs" data-c="${escapeHtml(c)}">وظائف في ${escapeHtml(c)}</button>
      <button class="btn btn-ghost btn-sm" type="button" data-action="guideHousing" data-c="${escapeHtml(c)}">سكن في ${escapeHtml(c)}</button>
    </div>
    <div class="card" style="margin-top:12px"><b>${T2('دليل أعمق للبلد','A deeper guide')}</b><p class="muted small" style="margin:6px 0 10px">${T2('الإقامة والتأشيرة وتحويل الفلوس وأول شهر، بمصادر رسمية.','Residence, visa, sending money and the first month, from official sources.')}</p><button class="btn btn-primary btn-sm" type="button" data-view="cg">${T2('افتح دليل البلد','Open the country guide')}</button></div>
  </div>`;
}

/* ---- المحفوظات ---- */
/* the five kinds of thing the app can save; the Saved screen and its tabs are built from these keys */
const SAVE_TYPES = {job:'وظيفة', housing:'سكن', news:'خبر', post:'منشور', world:'من العالم'};
function savedEntries(){
  const out = [];
  data.saved.forEach(s => {
    let it = null;
    if(s.type === 'job') it = (EXT.sb.slList('jobs') || []).find(x => x.id === s.itemId) || data.jobs.find(x => x.id === s.itemId);
    else if(s.type === 'housing') it = (EXT.sb.slList('housing') || []).find(x => x.id === s.itemId) || data.housing.find(x => x.id === s.itemId);
    else if(s.type === 'news') it = data.news.find(x => x.id === s.itemId);
    else if(s.type === 'post') it = data.posts.find(x => x.id === s.itemId);
    else if(s.type === 'world') it = data.world.find(x => x.id === s.itemId);
    if(it) out.push({rec:s, item:it, type:s.type});
  });
  return out.sort((a,b) => (b.rec.savedAt||0) - (a.rec.savedAt||0));
}
function savedRow(e){
  const it = e.item, t = e.type;
  let title, sub, open = '';
  if(t === 'job'){ title = it.title; sub = (it.country||'') + ' — ' + (it.city||'') + (it.salary ? ' | ' + it.salary : ''); open = 'openJobDetail'; }
  else if(t === 'housing'){ title = it.title; sub = (it.country||'') + ' — ' + (it.city||'') + (it.price ? ' | ' + it.price : ''); open = 'openHousingDetail'; }
  else if(t === 'news'){ title = it.title; sub = it.content; }
  else { title = it.body; sub = (it.author||'') + (it.country ? ' — ' + it.country : ''); }
  return `
  <div class="card">
    <span class="badge type-badge">${SAVE_TYPES[t]}</span>${demoBadge(it)}
    <p style="margin:6px 0 2px"><strong>${escapeHtml(String(title).slice(0, 140))}</strong></p>
    <p class="muted small">${escapeHtml(String(sub||'').slice(0, 140))}</p>
    <div class="row" style="margin-top:8px">
      ${open ? '<button class="btn btn-primary btn-sm" type="button" data-action="' + open + '" data-id="' + escapeHtml(it.id) + '">عرض</button>' : ''}
      <button class="btn btn-danger btn-sm" type="button" data-action="unsaveItem" data-saved-id="${escapeHtml(e.rec.id)}">إزالة</button>
    </div>
  </div>`;
}
function renderSaved(){
  const all = savedEntries();
  const tab = state.savedTab;
  const list = tab === 'all' ? all : all.filter(e => e.type === tab);
  const cnt = k => k === 'all' ? all.length : all.filter(e => e.type === k).length;
  return `
  <div class="container">
    <h1>المحفوظات</h1>
    <div class="demo-banner">${T2('كل ما حفظته يظهر هنا. لو مسجّل دخول بيتزامن مع حسابك ويفضل معاك لو غيّرت التليفون، ولو مش مسجّل دخول فمحفوظ على التليفون ده بس.','Everything you saved appears here. If you are signed in it syncs with your account and stays with you if you change phones; if you are not signed in it is kept on this phone only.')}</div>
    <div class="chips">${['all'].concat(Object.keys(SAVE_TYPES)).map(k => '<button type="button" class="' + (tab === k ? 'active' : '') + '" data-action="setSavedTab" data-tab="' + k + '">' + (k === 'all' ? 'الكل' : SAVE_TYPES[k]) + ' (' + cnt(k) + ')</button>').join('')}</div>
    ${list.length ? list.map(savedRow).join('') : '<div class="empty">لا يوجد محفوظات هنا بعد. اضغط "حفظ" على أي وظيفة أو سكن أو خبر أو منشور.</div>'}
  </div>`;
}

/* ---- بحث شامل: فهرس محتوى التطبيق (وظائف، سكن، أدلة، نصائح، لغة، دليل الدولة، أخبار…) ---- */
const GS_TYPES = {page:'قسم', job:'وظيفة', housing:'سكن', post:'منشور', news:'خبر', world:'من العالم', svc:'دليل خدمة', cg:'دليل البلد', tip:'نصيحة', lang:'تعلّم اللغة', country:'دليل الدولة', first30:'أول 30 يوم', scam:'احذر النصب', faq:'سؤال شائع', checklist:'قائمة'};
const GS_TYPES_EN = {page:'Section', job:'Job', housing:'Housing', post:'Post', news:'News', world:'World', svc:'Service guide', cg:'Country guide', tip:'Tip', lang:'Language', country:'Country guide', first30:'First 30 days', scam:'Scam warning', faq:'FAQ', checklist:'Checklist'};
function gsTypeName(t){ return T2(GS_TYPES[t] || '', GS_TYPES_EN[t] || GS_TYPES[t] || ''); }
const GS_ORDER = ['page','svc','cg','country','first30','tip','scam','lang','faq','checklist','job','housing','post','news','world'];
const GS_SCOPES = [['all','الكل','All'],['job','وظائف','Jobs'],['housing','سكن','Housing'],['post','المجتمع','Community'],['news','أخبار','News'],['world','من العالم','World'],['guide','الأدلة','Guides'],['tip','نصائح','Tips'],['lang','اللغة','Language'],['page','أقسام التطبيق','App sections']];
const GS_SCOPE_TYPES = {guide:['svc','cg','country','first30','scam','faq']};
const GS_PER = 5;
const GS = {sig:'', items:null};
const GS_QUICK = [['إقامة','Residence'],['سكن','Housing'],['وظائف','Jobs'],['طوارئ','Emergency'],['نصائح','Tips'],['إيطالي','Italian']];

function cgHostOf(u){ try { return String(new URL(u).host || '').replace(/^www\./, ''); } catch(e){ return ''; } }
function gsTr(s){
  /* الترجمة الإنجليزية في التطبيق قاموس على مستوى الواجهة (window.GM_tr)، فبنستخدمه عشان الفهرس يبقى فيه نسخة إنجليزية */
  try { return (typeof window.GM_tr === 'function') ? String(window.GM_tr(String(s || '')) || '') : ''; } catch(e){ return ''; }
}
function gsItem(type, id, title, text, country, city, act, en){
  /* كل عنصر في الفهرس بيشيل نسخته الإنجليزية كمان، عشان البحث بالإنجليزي يلاقي نفس المحتوى */
  const t = String(title || ''), x = String(text || '');
  let et = String((en && en.t) || ''), ex = String((en && en.x) || '');
  if(!et) et = gsTr(t);
  if(!ex) ex = gsTr(x);
  return {type:type, id:String(id || ''), title:t, text:x, title_en:et, text_en:ex, country:country || '', city:city || '', act:act || {},
    _t:normAr(t + ' ' + et), _h:normAr(t + ' ' + x + ' ' + et + ' ' + ex + ' ' + (country || '') + ' ' + (city || ''))};
}
function gsTokens(raw){
  const base = qGroups(raw);
  return base.slice(0, 6).map(function(g){
    const alts = g.slice();
    g.forEach(function(a){ if(a.length >= 4 && a.slice(0,2) === 'ال') alts.push(a.slice(2)); });
    return alts.filter(Boolean);
  });
}
function gsTs(x){
  const v = x && x.it && (x.it.createdAt || x.it.created_at || x.it.ts);
  const n = typeof v === 'number' ? v : Date.parse(v || '');
  return isNaN(n) ? 0 : n;
}
function gsLists(){ try { return (window.GM_LISTS ? window.GM_LISTS() : []) || []; } catch(e){ return []; } }
function gsContentPending(){
  try { return (!SVC.data && !SVC.failed) || (!CG.data && !CG.failed) || (!TIPS.data && !TIPS.failed) || (!LNG.data && !LNG.failed); } catch(e){ return false; }
}
function gsLoadContent(){
  try { if(!SVC.data && !SVC.failed && !SVC.loading) svcLoad(); } catch(e){}
  try { if(!CG.data && !CG.failed && !CG.loading) cgLoad(); } catch(e){}
  try { if(!TIPS.data && !TIPS.failed && !TIPS.loading) tipsLoad(); } catch(e){}
  try { if(!LNG.data && !LNG.failed && !LNG.loading) lngLoad(); } catch(e){}
}
function gsSignature(){
  const sbx = (window.EXT && EXT.sb) ? EXT.sb : null;
  const shared = function(k){ try { const l = (sbx && sbx.slList) ? sbx.slList(k) : null; return l ? l.length : 0; } catch(e){ return 0; } };
  return [data.jobs.length, data.housing.length, data.posts.length, data.news.length, data.world.length,
    shared('jobs'), shared('housing'),
    SVC.data ? ((SVC.data.countries || []).length) : 0,
    (window.SVC && SVC.en) ? 1 : 0,
    (typeof LNG !== 'undefined' && LNG && LNG.en) ? 1 : 0,
    CG.data ? ((CG.data.countries || []).length) : 0,
    TIPS.data ? ((TIPS.data.sections || []).length) : 0,
    LNG.data ? 1 : 0,
    gsLists().length].join('|');
}
function gsBuild(){
  const out = [];
  const add = function(type, id, title, text, country, city, act, en){ out.push(gsItem(type, id, title, text, country, city, act, en)); };
  /* 1) أقسام التطبيق */
  SEARCH_PAGES.forEach(function(p){ add('page', p[0], p[1], p[2], '', '', {v:p[0]}, {t:p[3] || '', x:p[4] || ''}); });
  /* 2) أدلة الخدمات الرسمية (guides.json) */
  try {
    const cs = (SVC.data && Array.isArray(SVC.data.countries)) ? SVC.data.countries : [];
    cs.forEach(function(c){
      const cn = svcTxt(c && c.name_ar);
      const list = (c && Array.isArray(c.services)) ? c.services : [];
      list.forEach(function(s){
        if(!s) return;
        const title = svcTxt(s.title_ar); if(!title) return;
        const body = [svcTxt(s.what_ar), svcTxt(s.who_ar), svcTxt(s.authority_ar)]
          .concat(svcArr(s.stages_ar), svcArr(s.steps_ar), svcArr(s.documents_ar), [svcTxt(s.fees_ar), svcTxt(s.timing_ar)])
          .filter(Boolean).join(' ');
        /* النص الإنجليزي الحقيقي بييجي من guides-en.json (نفس اللي الصفحة بتعرضه)، مش ترجمة وقت البحث */
        const enRec = (SVC.en && SVC.en[svcTxt(s.id)]) || null;
        const titleEn = enRec ? svcTxt(enRec.title) : '';
        const bodyEn = enRec ? [svcTxt(enRec.what), svcTxt(enRec.who), svcTxt(enRec.authority)]
          .concat(svcArr(enRec.stages), svcArr(enRec.steps), svcArr(enRec.documents), [svcTxt(enRec.fees), svcTxt(enRec.timing)])
          .filter(Boolean).join(' ') : '';
        const cnEn = svcTxt(c.name_en) || (typeof window.GM_tr === 'function' ? String(window.GM_tr(cn) || '') : '');
        add('svc', svcTxt(s.id) || title, cn ? cn + ' — ' + title : title, body, cn, '', {v:'svc', c:svcTxt(c.code), id:svcTxt(s.id)},
          {t: titleEn ? (cnEn ? cnEn + ' — ' + titleEn : titleEn) : '', x: bodyEn});
      });
    });
  } catch(e){}
  /* 2b) دليل البلد: الإقامة والتأشيرة والفلوس وأول شهر */
  try {
    cgCountries().forEach(function(c){
      const cn = cgTxt(c.name_ar);
      cgTopics(c).forEach(function(t){
        const body = [cgTxt(t.lead_ar)].concat(cgArr(t.points_ar), cgArr(t.steps_ar), cgArr(t.watch_ar)).filter(Boolean).join(' ');
        const bodyEn = [cgTxt(t.lead_en)].concat(cgArr(t.points_en), cgArr(t.steps_en), cgArr(t.watch_en)).filter(Boolean).join(' ');
        const titleEn = cgTxt(t.title_en), cnEn = cgTxt(c.name_en);
        add('cg', cgTxt(t.id), cn + ' — ' + cgTxt(t.title_ar), body, cn, '', {v:'cg', c:cgTxt(c.code), id:cgTxt(t.id)},
          {t: titleEn ? (cnEn ? cnEn + ' — ' + titleEn : titleEn) : '', x: bodyEn});
      });
    });
  } catch(e){}
  /* 3) دليل الدولة: أرقام الطوارئ وسوق العمل والسكن والإقامة */
  try {
    Object.keys(COUNTRY_GUIDES).forEach(function(n){
      const g = COUNTRY_GUIDES[n] || {};
      if(g.emergency) add('country', 'emg-' + n, 'أرقام الطوارئ في ' + n, g.emergency + ' ' + (g.srcName || ''), n, '', {v:'country', c:n},
        {t: 'Emergency numbers in ' + (gsTr(n) || n), x: (EMG_EN[n] || '')});
      /* العنوان الإنجليزي بيتكتب كامل هنا، مش بترجمة أجزاء من العربي (كان بيطلع «الإقامة in Qatar») */
      const enN = gsTr(n) || n;
      if(g.jobs && g.jobs.length) add('country', 'jobs-' + n, 'الشغل في ' + n, g.jobs.join(' '), n, '', {v:'country', c:n}, {t:'Jobs in ' + enN, x:''});
      if(g.housing && g.housing.length) add('country', 'house-' + n, 'السكن في ' + n, g.housing.join(' '), n, '', {v:'country', c:n}, {t:'Housing in ' + enN, x:''});
      if(g.residency && g.residency.length) add('country', 'res-' + n, 'الإقامة في ' + n, g.residency.join(' ') + ' ' + (g.immiName || ''), n, '', {v:'country', c:n}, {t:'Residence in ' + enN, x:''});
    });
  } catch(e){}
  /* 4) أول 30 يوم */
  try {
    Object.keys(F30_DATA).forEach(function(n){
      F30_STEPS.forEach(function(s){
        const l = F30_DATA[n] && F30_DATA[n][s[0]];
        add('first30', 'f30-' + n + '-' + s[0], 'أول 30 يوم في ' + n + ' — ' + s[1], s[2] + ' ' + (l ? l.n : ''), n, '', {v:'first30', c:n});
      });
    });
  } catch(e){}
  /* 5) نصائح للمغتربين (tips.json) */
  try {
    const secs = (TIPS.data && Array.isArray(TIPS.data.sections)) ? TIPS.data.sections : [];
    secs.forEach(function(s){
      if(!s) return;
      const title = tipEsc(s.title_ar || '') || 'نصيحة';
      (Array.isArray(s.items) ? s.items : []).forEach(function(it, i){
        if(!it) return;
        add('tip', (s.id || 'tip') + '-' + i, title, (it.ar || '') + ' ' + (it.src_ar || ''), '', '', {v:'tips', id:s.id || ''},
          {t: tipEsc(s.title_en || '') || gsTr(title), x: ''});
      });
    });
  } catch(e){}
  /* 6) احذر النصب */
  try {
    const SC = window.GM_SCAM || {};
    (SC.signs || []).forEach(function(s, i){ add('scam', 'sign-' + i, 'علامة نصب: ' + String(s).slice(0, 46), s, '', '', {v:'scams'}); });
    Object.keys(SC.data || {}).forEach(function(n){
      const rows = (SC.data[n] || []).map(function(l){ return l[0] + ' ' + l[1]; }).join(' ');
      add('scam', 'scam-' + n, 'احذر النصب في ' + n, rows, n, '', {v:'scams', c:n});
    });
  } catch(e){}
  /* 7) تعلّم اللغة (language-content.json) */
  try {
    lngCourses().forEach(function(c){
      const cn = lngName(c);
      const ccode = lngTxt(c.code || c.name_ar);
      lngLevels(c).forEach(function(l){
        lngArr(l.units).forEach(function(u){
          if(!u) return;
          const id = lngUnitId(u);
          const vs = lngVocab(u), ss = lngSentences(u);
          const body = [lngTxt(u.goal_ar),
            vs.map(function(v){ return [v.target, v.ar, v.roman].filter(Boolean).join(' '); }).join(' '),
            ss.map(function(s){ return [s.target, s.ar].filter(Boolean).join(' '); }).join(' ')].filter(Boolean).join(' ');
          const lvl = (lngTxt(l.code) || lngTxt(l.id) || '').toUpperCase();
          /* نفس مصدر عنوان الوحدة اللي شاشة الدرس بتستخدمه: title من language-en.json في وضع الإنجليزي */
          const enLang = (typeof LNG !== 'undefined' && LNG && LNG.en && LNG.en.langs) ? LNG.en.langs[String(ccode).toLowerCase()] : null;
          const enU = (enLang && enLang.units && enLang.units[id]) || null;
          const cnEn = (typeof lngName === 'function') ? lngName(c) : '';
          const tEn = enU && lngTxt(enU.title) ? (cnEn || cn) + (lvl ? ' ' + lvl : '') + ' — ' + lngTxt(enU.title) : '';
          add('lang', id, cn + (lvl ? ' ' + lvl : '') + ' — ' + (lngTxt(u.title_ar) || 'وحدة'), body, '', '', {v:'lang', c:ccode, id:id}, {t:tEn, x:''});
        });
      });
      const enLangP = (typeof LNG !== 'undefined' && LNG && LNG.en && LNG.en.langs) ? LNG.en.langs[String(ccode).toLowerCase()] : null;
      const ph = lngArr(c.phrasebook).length ? lngArr(c.phrasebook) : lngArr(LNG.data && LNG.data.phrasebook);
      ph.forEach(function(p, i){
        if(!p) return;
        const target = lngTxt(p.t || p.target || p.text); if(!target) return;
        /* العبارات: النص الإنجليزي موجود في language-en.json (en)، بنستخدمه زي شاشة العبارات */
        const enPh = (enLangP && enLangP.phrasebook && enLangP.phrasebook[i]) || null;
        const tPh = (enPh && lngTxt(enPh.en)) ? lngTxt(enPh.en) : '';
        add('lang', 'phr-' + ccode + '-' + i, lngTxt(p.ar || p.meaning_ar) || target, [target, lngTxt(p.p || p.roman), lngTxt(p.category_ar)].filter(Boolean).join(' '), '', '', {v:'lang', c:ccode, screen:'phrase'}, {t:tPh, x:''});
      });
    });
  } catch(e){}
  /* 8) الأسئلة الشائعة */
  try {
    FAQS.forEach(function(f, i){ const q = faqAt(i); add('faq', 'faq-' + i, q[0], q[1], '', '', {v:'support'}); });
  } catch(e){}
  /* 9) قوائم الإجراءات على الجهاز */
  try {
    gsLists().forEach(function(l){
      if(!l) return;
      add('checklist', l.id, l.title || 'قائمة', (l.items || []).map(function(i){ return i.text; }).join(' '), '', '', {v:'checklists', id:l.id});
    });
  } catch(e){}
  /* 10) محتوى المستخدمين والوظائف الحقيقية */
  try {
    const sbx = (window.EXT && EXT.sb) ? EXT.sb : null;
    const mergeL = function(shared, local){
      const seen = {}, o = [];
      (shared || []).concat(local || []).forEach(function(x){ if(x && !seen[x.id]){ seen[x.id] = 1; o.push(x); } });
      return o;
    };
    mergeL(sbx && sbx.slList ? sbx.slList('jobs') : null, data.jobs).forEach(function(j){
      if(!j) return;
      add('job', j.id, j.title, [j.description, j.field, j.salary, j.type, j.company].join(' '), j.country, j.city, {v:'job', id:j.id});
    });
    mergeL(sbx && sbx.slList ? sbx.slList('housing') : null, data.housing).forEach(function(h){
      if(!h) return;
      add('housing', h.id, h.title, [h.description, h.kind, h.area, h.price].join(' '), h.country, h.city, {v:'housing', id:h.id});
    });
  } catch(e){}
  data.posts.forEach(function(p){ if(p) add('post', p.id, p.body, p.author, '', '', {v:'cities'}); });
  data.news.forEach(function(n){ if(n) add('news', n.id, n.title, n.content, '', '', {v:'news'}); });
  data.world.forEach(function(w){ if(w) add('world', w.id, w.body, (w.author || '') + ' ' + (w.kind || ''), w.country, w.city, {v:'world'}); });
  return out;
}
function gsIndex(){
  const sig = gsSignature();
  if(!GS.items || GS.sig !== sig){ GS.sig = sig; GS.items = gsBuild(); }
  return GS.items;
}
function gsHit(x, toks){
  const h = x._h;
  for(let i = 0; i < toks.length; i++){
    const g = toks[i]; let ok = false;
    for(let j = 0; j < g.length; j++){ if(g[j] && h.indexOf(g[j]) !== -1){ ok = true; break; } }
    if(!ok) return false;
  }
  return true;
}
function gsScore(x, toks){
  const t = x._t; let s = 0;
  const a = (toks[0] && toks[0][0]) || '';
  if(a && t === a) s += 140;
  else if(a && t.indexOf(a) === 0) s += 90;
  else if(a && t.indexOf(a) !== -1) s += 60;
  for(let i = 0; i < toks.length; i++){
    const g = toks[i];
    for(let j = 0; j < g.length; j++){ if(g[j] && t.indexOf(g[j]) !== -1){ s += 14; break; } }
  }
  return s;
}
function gsSnippet(text, toks){
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if(!s) return '';
  if(!toks || !toks.length) return s.slice(0, 130);
  const words = s.split(' ');
  let at = -1;
  for(let i = 0; i < words.length && at < 0; i++){
    const w = normAr(words[i]);
    for(let j = 0; j < toks.length; j++){
      if(toks[j].some(function(a){ return a && w.indexOf(a) !== -1; })){ at = i; break; }
    }
  }
  if(at < 0) return s.slice(0, 130);
  const from = Math.max(0, at - 4), to = Math.min(words.length, at + 12);
  return (from > 0 ? '… ' : '') + words.slice(from, to).join(' ') + (to < words.length ? ' …' : '');
}
function gsAllowed(scope){
  if(!scope || scope === 'all') return null;
  return GS_SCOPE_TYPES[scope] || [scope];
}
function advResults(){
  const f = state.adv || {q:'', scope:'all', country:'', city:'', savedOnly:false};
  const toks = gsTokens(f.q);
  const country = normAr(String(f.country || '').trim());
  const city = normAr(String(f.city || '').trim());
  const allow = gsAllowed(f.scope || 'all');
  if(!toks.length && !country && !city && !f.savedOnly && !allow) return [];
  const items = gsIndex();
  const out = [];
  for(let i = 0; i < items.length; i++){
    const x = items[i];
    if(allow && allow.indexOf(x.type) === -1) continue;
    if(country && normAr(x.country) !== country) continue;
    if(city && normAr(x.city).indexOf(city) === -1) continue;
    if(f.savedOnly && !isSavedItem(x.type, x.id)) continue;
    if(toks.length && !gsHit(x, toks)) continue;
    x._s = toks.length ? gsScore(x, toks) : 0;
    out.push(x);
  }
  if(state.advSort === 'new') out.sort(function(a, b){ return gsTs(b) - gsTs(a); });
  else out.sort(function(a, b){
    const ga = GS_ORDER.indexOf(a.type), gb = GS_ORDER.indexOf(b.type);
    return (ga - gb) || (b._s - a._s) || (a._t.length - b._t.length);
  });
  return out;
}
/* ---- سجل البحث والمحفوظات (على هذا الجهاز فقط) ---- */
function advLS(k){ try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch(e){ return []; } }
function advLSset(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function advRemember(q){
  q = (q || '').trim(); if(q.length < 2) return;
  const h = advLS('gm_sh').filter(function(x){ return x !== q; }); h.unshift(q); advLSset('gm_sh', h.slice(0, 10));
}
function advSaveCurrent(){
  const f = state.adv; if(!(f.q || '').trim() && !f.country && !f.city && f.scope === 'all'){ toast('اكتب كلمة بحث أو اختر فلتر أولًا', 'warn'); return; }
  const cur = {q:(f.q || '').trim(), scope:f.scope, country:f.country, city:f.city};
  const list = advLS('gm_ss');
  if(list.some(function(x){ return JSON.stringify(x) === JSON.stringify(cur); })){ toast('هذا البحث محفوظ بالفعل', 'warn'); return; }
  if(list.length >= 15){ toast('وصلت للحد الأقصى (15 بحثًا محفوظًا). احذف بحثًا أولًا', 'warn'); return; }
  list.unshift(cur); advLSset('gm_ss', list); render(); toast('تم حفظ البحث', 'success');
}
function gsScopeLabel(k){
  for(let i = 0; i < GS_SCOPES.length; i++){ if(GS_SCOPES[i][0] === k) return T2(GS_SCOPES[i][1], GS_SCOPES[i][2] || GS_SCOPES[i][1]); }
  return '';
}
function advChipsHtml(){
  const ss = advLS('gm_ss'), hs = advLS('gm_sh'); let h = '';
  const lbl = function(x){ return [x.q, x.scope && x.scope !== 'all' ? gsScopeLabel(x.scope) : '', x.country, x.city].filter(Boolean).join(' · '); };
  if(ss.length) h += '<div class="section-header"><h2>عمليات بحث محفوظة</h2></div><div class="chips wrap">' + ss.map(function(x, i){
    return '<span style="display:inline-flex;gap:2px;align-items:center"><button type="button" data-action="advApplySaved" data-i="' + i + '">' + escapeHtml(lbl(x)) + '</button><button type="button" aria-label="حذف" data-action="advDelSaved" data-i="' + i + '">×</button></span>';
  }).join('') + '</div>';
  if(hs.length) h += '<div class="section-header"><h2>آخر عمليات البحث</h2><button type="button" class="btn btn-ghost btn-sm" data-action="advClearHist">مسح</button></div><div class="chips wrap">' + hs.map(function(x, i){
    return '<button type="button" data-action="advApplyHist" data-i="' + i + '">' + escapeHtml(x) + '</button>';
  }).join('') + '</div><div class="muted small">يُحفظ السجل والمحفوظات على هذا الجهاز فقط.</div>';
  return h;
}
function gsOpen(el){
  const v = (el && el.v) || '';
  try {
    if(v === 'svc'){ if(el.c) SVC.country = el.c; SVC.open = el.id || ''; navigate('svc'); return; }
    if(v === 'tips'){ TIPS.open = el.id || ''; navigate('tips'); return; }
    if(v === 'lang'){
      if(el.c) LNG.course = el.c;
      LNG.quiz = null;
      if(el.screen === 'phrase'){ LNG.screen = 'phrase'; LNG.unit = ''; }
      else if(el.id){ LNG.unit = el.id; LNG.screen = 'unit'; }
      else { LNG.unit = ''; LNG.screen = 'list'; }
      navigate('lang'); return;
    }
    if(v === 'cg'){ CG.country = el.c || ''; CG.topic = el.id || 'all'; navigate('cg'); return; }
    if(v === 'country'){ state.guideCountry = el.c || ''; navigate('country'); return; }
    if(v === 'first30'){ state.f30Country = el.c || ''; navigate('first30'); return; }
    if(v === 'scams'){ if(el.c) state.scamCountry = el.c; navigate('scams'); return; }
    if(v === 'checklists'){ state.openList = el.id || null; navigate('checklists'); return; }
    if(v === 'job'){ showJobDetail(el.id); return; }
    if(v === 'housing'){ showHousingDetail(el.id); return; }
    if(v === 'world'){ state.worldCountry = el.c || ''; navigate('world'); return; }
    navigate(v || 'home');
  } catch(e){ try { navigate(v || 'home'); } catch(e2){} }
}
function gsAttrs(a){
  a = a || {};
  return ' data-v="' + escapeHtml(a.v || '') + '"'
    + (a.id ? ' data-id="' + escapeHtml(String(a.id)) + '"' : '')
    + (a.c ? ' data-c="' + escapeHtml(String(a.c)) + '"' : '')
    + (a.screen ? ' data-screen="' + escapeHtml(String(a.screen)) + '"' : '');
}
function gsSaveBtn(x){
  const map = {job:'saveJob', housing:'saveHousing', news:'saveNews', post:'savePost', world:'saveWorld'};
  const act = map[x.type]; if(!act) return '';
  return '<button type="button" class="btn btn-ghost btn-sm gs-save" data-action="' + act + '" data-id="' + escapeHtml(x.id) + '">' + (isSavedItem(x.type, x.id) ? 'ملغي' : 'حفظ') + '</button>';
}
function advRow(x, toks){
  /* في الوضع الإنجليزي بنعرض عنوان ونص إنجليزي لو موجودين، ومابنخلطش لغتين في سطر واحد */
  const enMode = (typeof gmEn === 'function') && gmEn();
  const title = (enMode && x.title_en) ? x.title_en : x.title;
  const text = (enMode && x.text_en) ? x.text_en : x.text;
  const meta = [(enMode && x.country) ? (gsTr(x.country) || x.country) : x.country, x.city].filter(Boolean).join(' · ');
  const inner = '<button type="button" class="gs-row" data-action="gsOpen"' + gsAttrs(x.act) + '>'
    + '<span class="gs-badge">' + escapeHtml(gsTypeName(x.type)) + '</span>'
    + '<span class="gs-t" dir="auto" data-no-i18n>' + escapeHtml(String(title || '').slice(0, 150)) + '</span>'
    + (text ? '<span class="gs-s" dir="auto" data-no-i18n>' + escapeHtml(gsSnippet(text, toks)) + '</span>' : '')
    + (meta ? '<span class="gs-meta">' + escapeHtml(meta) + '</span>' : '')
    + '</button>';
  const sv = gsSaveBtn(x);
  return '<div class="gs-item">' + inner + sv + '</div>';
}
function advResHtml(res){
  const f = state.adv || {};
  const toks = gsTokens(f.q);
  const total = res.length;
  const load = gsContentPending() ? '<div class="muted small gs-loading">' + T2('جارٍ تحميل الأدلة والنصائح ومحتوى اللغة…','Loading guides, tips and language content…') + '</div>' : '';
  if(!total){
    if(!toks.length && !f.country && !f.city && !f.savedOnly && (!f.scope || f.scope === 'all')){
      return load + '<div class="gs-empty"><p class="muted">' + T2('اكتب كلمة واحدة على الأقل. البحث بيغطي كل حاجة في التطبيق: الوظائف، السكن، أدلة الخدمات، نصائح المغتربين، تعلّم اللغة، دليل الدولة، أرقام الطوارئ، والأخبار.', 'Type at least one word. Search covers everything in the app: jobs, housing, service guides, expat tips, language lessons, the country guide, emergency numbers and news.') + '</p>'
        + '<div class="chips wrap">' + GS_QUICK.map(function(q){ return '<button type="button" data-action="gsQuick" data-q="' + escapeHtml(q[0]) + '">' + escapeHtml(T2(q[0],q[1])) + '</button>'; }).join('') + '</div></div>';
    }
    return load + '<div class="empty">' + T2('لا توجد نتائج مطابقة. جرّب كلمة أقصر أو شيل الفلتر.', 'No matches. Try a shorter word or remove the filter.') + '</div>';
  }
  const groups = {};
  res.forEach(function(x){ (groups[x.type] = groups[x.type] || []).push(x); });
  let h = load + '<div class="section-header"><h2>' + T2('النتائج', 'Results') + ' (' + total + ')</h2></div>';
  GS_ORDER.forEach(function(t){
    const list = groups[t]; if(!list || !list.length) return;
    const more = !!(state.gsMore && state.gsMore[t]);
    const shown = more ? list.slice(0, 60) : list.slice(0, GS_PER);
    h += '<div class="gs-group"><div class="gs-gh"><span>' + escapeHtml(gsTypeName(t)) + '</span><span class="gs-gc">' + list.length + '</span></div>'
      + shown.map(function(x){ return advRow(x, toks); }).join('')
      + (!more && list.length > shown.length ? '<button type="button" class="btn btn-ghost btn-sm gs-more" data-action="gsMore" data-t="' + escapeHtml(t) + '">' + T2('عرض', 'Show') + ' ' + (list.length - shown.length) + ' ' + T2('نتيجة أخرى', 'more') + '</button>' : '')
      + '</div>';
  });
  if(total > 400) h += '<p class="muted small" style="text-align:center">' + T2('النتائج كتير، جرّب كلمة أدق عشان توصل أسرع.', 'Lots of matches. Try a more specific word.') + '</p>';
  return h;
}
function gsRefresh(){
  const box = document.getElementById('advRes');
  if(box) box.innerHTML = advResHtml(advResults());
}
function gsSyncForm(form){
  try {
    const fd = new FormData(form);
    const g = function(k){ return (fd.get(k) || '').toString().trim(); };
    state.adv = {q:g('q'), scope:(state.adv && state.adv.scope) || 'all', country:g('country'), city:g('city'), savedOnly:fd.get('savedOnly') === 'on'};
    const so = form.querySelector('[name="sort"]');
    if(so) state.advSort = so.value === 'new' ? 'new' : 'rel';
  } catch(e){}
}
(function(){
  let tm = null;
  document.addEventListener('input', function(e){
    const f = e.target && e.target.form;
    if(!f || f.dataset.form !== 'advSearch' || e.target.name !== 'q') return;
    clearTimeout(tm);
    const cb = f.querySelector('.gs-clear');
    if(cb) cb.style.display = (e.target.value || '').trim() ? '' : 'none';
    tm = setTimeout(function(){ gsSyncForm(f); state.gsMore = {}; gsRefresh(); }, 220);
  });
})();
document.addEventListener('change', function(e){
  const t = e.target;
  if(!t || !t.form || t.form.dataset.form !== 'advSearch' || t.name === 'q') return;
  gsSyncForm(t.form); gsRefresh();
});
function advLoadShared(){
  const sbx = window.EXT && EXT.sb ? EXT.sb : null; if(!sbx) return false;
  sbx.slEnsure('jobs'); sbx.slEnsure('housing');
  const pending = !sbx.slList('jobs') || !sbx.slList('housing');
  if(pending && !state._advPoll){
    let n = 0; state._advPoll = setInterval(function(){
      n++; const done = sbx.slList('jobs') && sbx.slList('housing');
      if(state.view !== 'search'){ clearInterval(state._advPoll); state._advPoll = null; return; }
      if(done || n > 40){ clearInterval(state._advPoll); state._advPoll = null; gsRefresh(); }
    }, 500);
  }
  return pending;
}
/* بناء فهرس البحث في وقت فراغ المتصفح، عشان أول بحث يفتح بسرعة على الموبايل */
(function(){
  const warm = function(){ try { if(!GS.items) gsIndex(); } catch(e){} };
  const go = function(){ try { if(window.requestIdleCallback) requestIdleCallback(warm, {timeout: 5000}); else warm(); } catch(e){ warm(); } };
  setTimeout(go, 3000);
})();
function renderAdvSearch(){
  const f = state.adv;
  gsLoadContent();
  const pending = advLoadShared() || gsContentPending();
  const res = advResults();
  const scopeChips = GS_SCOPES.map(function(s){
    return '<button type="button" class="' + (f.scope === s[0] ? 'active' : '') + '" data-action="gsScope" data-s="' + s[0] + '">' + escapeHtml(T2(s[1], s[2] || s[1])) + '</button>';
  }).join('');
  return `
  <div class="container gs-page">
    <h1>${T2('بحث شامل','Search')}</h1>
    <form data-form="advSearch" role="search">
      <div class="search-box gs-box">
        <input name="q" value="${escapeHtml(f.q)}" placeholder="${T2('ابحث في كل التطبيق…','Search everything…')}" autocomplete="off" enterkeyhint="search" aria-label="${T2('بحث شامل','Global search')}" dir="auto">
        <button type="button" class="gs-clear" data-action="gsClear" aria-label="${T2('مسح','Clear')}"${f.q ? '' : ' style="display:none"'}>×</button>
        <button type="submit">${T2('بحث','Search')}</button>
      </div>
      <div class="chips wrap gs-scopes">${scopeChips}</div>
      <details class="gs-adv"${(f.country || f.city || f.savedOnly) ? ' open' : ''}>
        <summary>${T2('تصفية متقدمة','Advanced filters')}</summary>
        <div class="row" style="margin-top:6px">
          <label class="field" style="flex:1;min-width:130px"><span>${T2('الدولة','Country')}</span><input name="country" list="advCountries" value="${escapeHtml(f.country)}" placeholder="${T2('أي دولة','Any country')}" autocomplete="off"><datalist id="advCountries">${COUNTRIES.map(function(c){ return '<option value="' + escapeHtml(c) + '"></option>'; }).join('')}</datalist></label>
          <label class="field" style="flex:1;min-width:130px"><span>${T2('المدينة','City')}</span><input name="city" value="${escapeHtml(f.city)}" placeholder="${T2('أي مدينة','Any city')}" autocomplete="off"></label>
        </div>
        <label class="field"><span>${T2('الترتيب','Sort')}</span><select name="sort"><option value="rel"${state.advSort !== 'new' ? ' selected' : ''}>${T2('الأنسب','Best match')}</option><option value="new"${state.advSort === 'new' ? ' selected' : ''}>${T2('الأحدث','Newest')}</option></select></label>
        <label style="display:flex;gap:8px;align-items:center;margin:4px 0 10px"><input type="checkbox" name="savedOnly" style="width:auto"${f.savedOnly ? ' checked' : ''}> <span>${T2('المحفوظات فقط','Saved only')}</span></label>
        <div class="row" style="margin-bottom:10px"><button type="button" class="btn btn-ghost btn-sm" data-action="advSaveSearch">${T2('حفظ هذا البحث','Save this search')}</button><button type="button" class="btn btn-ghost btn-sm" data-action="resetAdv">${T2('إعادة التعيين','Reset')}</button></div>
      </details>
    </form>
    ${f.q ? '' : advChipsHtml()}
    <div id="advRes">${advResHtml(res)}</div>
  </div>`;
}
/* ---- الدعم والمساعدة ---- */
function renderSupport(){
  const fb = data.feedback.slice().sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  return `
  <div class="container">
    <h1>الدعم والمساعدة</h1>
    <div class="section-header"><h2>أسئلة شائعة</h2></div>
    <div class="faq">${FAQS.map((f, i) => { const q = faqAt(i); return '<details><summary>' + escapeHtml(q[0]) + '</summary><p>' + escapeHtml(q[1]) + '</p></details>'; }).join('')}</div>
    <div class="section-header"><h2>تواصل معنا</h2></div>
    <div class="demo-banner">رسالتك تُرسل إلى فريق التطبيق. لا نردّ إلا إذا تركت وسيلة تواصل.</div>
    <form class="field-box" data-form="support">
      <label class="field"><span>النوع</span><select name="kind"><option>سؤال</option><option>مشكلة</option><option>اقتراح</option></select></label>
      <label class="field"><span>رسالتك</span><textarea name="body" rows="4" required maxlength="600"></textarea></label>
      <label class="field"><span>وسيلة تواصل (اختياري)</span><input name="contact" maxlength="80" autocomplete="off"></label>
      <button type="submit" class="btn btn-primary">إرسال</button>
    </form>
    ${fb.length ? '<div class="section-header"><h2>رسائلك المرسلة (' + fb.length + ')</h2></div>' + fb.map(m => `
      <div class="card"><span class="badge">${escapeHtml(m.kind)}</span> <span class="muted small">${escapeHtml(timeAgo(m.createdAt))}</span>
        <p>${escapeHtml(m.body)}</p>
        <button class="btn btn-danger btn-sm" type="button" data-action="deleteFeedback" data-id="${escapeHtml(m.id)}">حذف</button></div>`).join('') : ''}
  </div>`;
}

async function toggleLikeWorld(id){
  const w = data.world.find(x => x.id === id); if(!w) return;
  if(w.likedByMe){ w.likes = Math.max(0, (w.likes||0) - 1); w.likedByMe = false; } else { w.likes = (w.likes||0) + 1; w.likedByMe = true; }
  await storePut('world', w);
  render();
}
async function handleNewForm(form, formType){
  const fd = new FormData(form);
  const s = k => (fd.get(k) || '').toString().trim();
  if(formType === 'worldPost'){
    if(!s('body') || !s('country')) return;
    await storePut('world', {kind:s('kind') === 'news' ? 'news' : 'post', author:data.profile.name + ' (أنت)', country:s('country'), city:s('city'), body:s('body'), likes:0, likedByMe:false, createdAt:Date.now()});
    data.world = await storeGetAll('world');
    closeModal(); state.worldCountry = ''; render(); toast('تم النشر', 'success');
  } else if(formType === 'advSearch'){
    state.adv = {q:s('q'), scope:(state.adv && state.adv.scope) || 'all', country:s('country'), city:s('city'), savedOnly:fd.get('savedOnly') === 'on'};
    state.gsMore = {};
    state.advSort = s('sort') === 'new' ? 'new' : 'rel'; advRemember(s('q'));
    render();
  } else if(formType === 'support'){
    if(!s('body')) return;
    if(s('body').length < 2) return;
    let r = null;
    try {
      const tk = EXT.sb.SH.session ? await EXT.sb.sbToken() : null;
      r = await EXT.sb.sbFetch('/rest/v1/feedback', {method:'POST', headers:{Prefer:'return=minimal'}, body:{kind:s('kind'), body:s('body').slice(0,600), contact:s('contact').slice(0,80) || null}}, tk);
    } catch(e){ r = null; }
    if(r && r.ok){ await storePut('feedback', {kind:s('kind'), body:s('body'), contact:s('contact'), createdAt:Date.now()}); data.feedback = await storeGetAll('feedback'); render(); toast('وصلت رسالتك. شكرًا', 'success'); }
    else if(r && r.status === 400 && JSON.stringify(r.json||'').indexOf('feedback_rate_limit') !== -1){ toast('الرسائل كثيرة الآن. جرّب بعد قليل', 'warn'); }
    else { toast('تعذّر الإرسال. تأكد من الاتصال وحاول مرة أخرى', 'warn'); }
  }
}
async function handleNewAction(action, el){
  switch(action){
    case 'saveNews': await toggleSave('news', el.id); return true;
    case 'savePost': await toggleSave('post', el.id); return true;
    case 'saveWorld': await toggleSave('world', el.id); return true;
    case 'likeWorld': await toggleLikeWorld(el.id); return true;
    case 'openWorldPost': showWorldPostForm(); return true;
    case 'deleteWorld': await storeDelete('world', el.id); data.world = await storeGetAll('world'); render(); toast('تم الحذف', 'success'); return true;
    case 'setWorldCountry': state.worldCountry = el.c || ''; render(); return true;
    case 'setF30Country': state.f30Country = el.c; render(); return true;
    case 'setGuideCountry': state.guideCountry = el.c; render(); return true;
    case 'guideJobs': state.jobFilter = {q:'',country:el.c,city:'',field:'',type:''}; navigate('jobs'); return true;
    case 'guideHousing': state.housingFilter = {q:'',country:el.c,city:'',kind:'',maxPrice:'',currency:''}; navigate('housing'); return true;
    case 'guideWorld': state.worldCountry = el.c; navigate('world'); return true;
    case 'setSavedTab': state.savedTab = el.tab; render(); return true;
    case 'advSaveSearch': advSaveCurrent(); return true;
    case 'advApplySaved': { const x = advLS('gm_ss')[+el.i]; if(x){ state.adv = {q:x.q || '', scope:x.scope || 'all', country:x.country || '', city:x.city || '', savedOnly:false}; render(); } return true; }
    case 'advDelSaved': { const l = advLS('gm_ss'); l.splice(+el.i, 1); advLSset('gm_ss', l); render(); return true; }
    case 'advApplyHist': { const x = advLS('gm_sh')[+el.i]; if(x){ state.adv = {q:x, scope:'all', country:'', city:'', savedOnly:false}; render(); } return true; }
    case 'advClearHist': advLSset('gm_sh', []); render(); return true;
    case 'gsScope': state.adv = Object.assign({}, state.adv, {scope:el.s || 'all'}); state.gsMore = {}; render(); return true;
    case 'gsQuick': state.adv = Object.assign({}, state.adv, {q:el.q || ''}); state.gsMore = {}; render(); return true;
    case 'gsClear': state.adv = Object.assign({}, state.adv, {q:'', country:'', city:'', savedOnly:false}); state.gsMore = {}; render(); return true;
    case 'gsMore': state.gsMore = Object.assign({}, state.gsMore); state.gsMore[el.t] = true; gsRefresh(); return true;
    case 'gsOpen': gsOpen(el); return true;
    case 'resetAdv': state.adv = {q:'', scope:'all', country:'', city:'', savedOnly:false}; render(); return true;
    case 'deleteFeedback': await storeDelete('feedback', el.id); data.feedback = await storeGetAll('feedback'); render(); toast('تم الحذف', 'success'); return true;
  }
  return false;
}

/* ===================== أخبار بلدي (مطوّر) ===================== */
const SEED_NEWS_EXTRA = [];
const NEWS_KINDS = {news:'خبر', post:'منشور مستخدم', alert:'تنبيه مهم'};
const LIVE_TTL = 10*60*1000;
const RSS_PROXY = 'https://api.rss2json.com/v1/api.json?rss_url=';
const live = {cache:{}, loading:false, error:'', lastAttempt:0};
try { live.cache = JSON.parse(localStorage.getItem('ghorba_live_cache') || '{}') || {}; } catch(e){ live.cache = {}; }
try { state.newsCountry = localStorage.getItem('ghorba_news_country') || ''; } catch(e){ state.newsCountry = ''; }
state.newsTab = 'all';

function newsPrefs(){
  const s = data.settings || {};
  if(!s.newsPrefs) s.newsPrefs = {enabled:true, gov:(data.profile && data.profile.homeGovernorate) || '', city:(data.profile && data.profile.homeCity) || '', village:'', showDemo:true};
  return s.newsPrefs;
}
function newsTs(n){
  /* ts هو وقت النشر اللي بييجي من المصادر واللقطة اليومية؛ كان بيتجاهله فكان الترتيب بيقع على createdAt بس
     والصفحة الرئيسية كانت بتعرض أقدم خبر بدل الأحدث. */
  const t = n && (n.createdAt || n.ts);
  if(t) return typeof t === 'number' ? t : (Date.parse(t) || 0);
  return (n && n.date) ? (Date.parse(n.date) || 0) : 0;
}
function newsScope(n){ return n.scope === 'abroad' ? 'abroad' : 'egypt'; }
function newsKind(n){ return n.kind === 'alert' || n.kind === 'post' ? n.kind : 'news'; }
function safeUrl(u){ return /^https?:\/\//i.test(u || '') ? u : ''; }
function matchesEgyptPrefs(n){
  const p = newsPrefs();
  if(!p.enabled || !p.gov) return true;
  if(!n.gov) return true;
  if(n.gov !== p.gov) return false;
  if(p.city && n.city && n.city !== p.city) return false;
  if(p.village && n.village && n.village !== p.village) return false;
  return true;
}
function feedsForView(){
  const tab = state.newsTab, p = newsPrefs(), out = [];
  if(tab !== 'abroad'){
    out.push({key:'eg-youm7-65', url:'https://www.youm7.com/rss/SectionRss?SectionID=65', scope:'egypt', gov:'', country:'', src:'اليوم السابع', raw:true});
    out.push({key:'eg-youm7-203', url:'https://www.youm7.com/rss/SectionRss?SectionID=203', scope:'egypt', gov:'', country:'', src:'اليوم السابع', raw:true});
    out.push({key:'eg-egyind', url:'https://www.egyptindependent.com/feed/', scope:'egypt', gov:'', country:'', src:'Egypt Independent', raw:true});
    out.push({key:'eg-dne', url:'https://www.dailynewsegypt.com/feed/', scope:'egypt', gov:'', country:'', src:'Daily News Egypt', raw:true});
    if(p.enabled && p.gov) out.push({key:'gov-' + p.gov, url:'https://news.google.com/rss/search?q=' + encodeURIComponent('محافظة ' + p.gov + ' when:7d') + '&hl=ar&gl=EG&ceid=EG:ar', scope:'egypt', gov:p.gov, country:'', src:'أخبار Google'});
  }
  if(tab !== 'egypt'){
    const c = state.newsCountry;
    out.push({key:'ab-' + (c || 'all'), url:'https://news.google.com/rss/search?q=' + encodeURIComponent((c ? 'المصريين في ' + c : 'المصريين بالخارج') + ' when:7d') + '&hl=ar&gl=EG&ceid=EG:ar', scope:'abroad', gov:'', country:c, src:'أخبار Google'});
  }
  return out;
}
function plainText(h){
  try { return (new DOMParser().parseFromString(String(h||''), 'text/html').body.textContent || '').replace(/\s+/g,' ').trim(); } catch(e){ return ''; }
}
function parseFeedItems(d, f){
  return (d.items || []).slice(0, 10).map((it, i) => {
    let title = plainText(it.title), source = f.src;
    if(!f.raw){ const k = title.lastIndexOf(' - '); if(k > 10){ source = title.slice(k + 3).trim() || source; title = title.slice(0, k).trim(); } }
    const dt = Date.parse(String(it.pubDate || '').replace(' ', 'T') + 'Z');
    return {id:f.key + '-' + i, kind:'news', scope:f.scope, country:f.country, gov:f.gov, title:title, content:f.raw ? cutText(plainText(it.description), 180) : '', source:source, ts:isNaN(dt) ? 0 : dt, link:safeUrl(it.link), live:true};
  }).filter(x => x.title);
}
async function fetchFeed(f){
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(RSS_PROXY + encodeURIComponent(f.url), {signal:ctrl.signal});
    if(!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    if(d.status !== 'ok') throw new Error('feed');
    live.cache[f.key] = {at:Date.now(), items:parseFeedItems(d, f)};
    return true;
  } finally { clearTimeout(timer); }
}
/* The repo refreshes live/news.json every day on its own; read that snapshot once a day and show it even if a feed stops answering. */
async function loadServerNews(force){
  const d = new Date().toISOString().slice(0, 10);
  if(!force && window.GM_LIVE_NEWS && window.GM_LIVE_NEWS.d === d) return;
  try {
    const r = await fetch('live/news.json?h=' + Math.floor(Date.now() / 3600000), {cache:'no-store'});
    if(!r.ok) return;
    const j = await r.json();
    if(Array.isArray(j.items) && j.items.length){
      window.GM_LIVE_NEWS = {d:d, at:Date.parse(j.generated_at) || 0, items:j.items};
      if(state.view === 'news' || state.view === 'home') render();
    }
  } catch(e){}
}
async function loadLiveNews(force){
  loadServerNews(force);
  if(live.loading) return;
  const feeds = feedsForView().filter(f => force || !live.cache[f.key] || Date.now() - live.cache[f.key].at > LIVE_TTL);
  if(!feeds.length) return;
  if(!force && Date.now() - live.lastAttempt < (feeds.some(f => !live.cache[f.key]) ? 8000 : 30000)) return;
  live.loading = true; live.lastAttempt = Date.now(); live.error = '';
  updateNewsDynamic();
  const rs = await Promise.allSettled(feeds.map(fetchFeed));
  const ok = rs.filter(r => r.status === 'fulfilled').length;
  if(ok < rs.length) live.error = ok ? 'تعذر تحديث بعض المصادر.' : (navigator.onLine === false ? 'لا يوجد اتصال بالإنترنت.' : 'تعذر الاتصال بمصدر الأخبار الآن.');
  try { localStorage.setItem('ghorba_live_cache', JSON.stringify(live.cache)); } catch(e){}
  live.loading = false;
  updateNewsDynamic();
}
setInterval(() => { if(state.view === 'news' && !document.hidden && data.profile) loadLiveNews(false); }, 60000);

function visibleNews(){
  const tab = state.newsTab, c = state.newsCountry, p = newsPrefs();
  const keep = n => {
    const sc = newsScope(n);
    if(tab === 'egypt' && sc !== 'egypt') return false;
    if(tab === 'abroad' && sc !== 'abroad') return false;
    if(sc === 'egypt' && !matchesEgyptPrefs(n)) return false;
    if(sc === 'abroad' && c && n.country !== c) return false;
    return true;
  };
  const liveItems = [];
  feedsForView().forEach(f => { const e = live.cache[f.key]; if(e) e.items.forEach(i => liveItems.push(i)); });
  /* the daily snapshot the repo's refresh job writes: real items from the sources, refreshed without anyone opening the app */
  try {
    const srv = (window.GM_LIVE_NEWS && window.GM_LIVE_NEWS.items) || [];
    srv.forEach(n => liveItems.push({id:'srv-' + (n.link || n.title), kind:'news', scope:'egypt', country:'', gov:'', title:n.title, content:n.summary || '', source:n.source, ts:n.ts || 0, link:n.link, live:true, srv:true}));
  } catch(e){}
  const seen = {};
  const liveF = liveItems.filter(keep).filter(i => { if(seen[i.title]) return false; seen[i.title] = 1; return true; });
  const stored = data.news.filter(keep);
  liveF.sort((a,b) => (b.ts||0) - (a.ts||0)); liveF.splice(40);
  return {live:liveF, user:stored.filter(n => !n.isDemo), demo:p.showDemo === false ? [] : stored.filter(n => n.isDemo)};
}
function newsItemCard(n){
  const k = newsKind(n);
  const when = n.ts ? fmtDate(n.ts) : (n.createdAt ? fmtDate(n.createdAt) : (n.date ? fmtDate(n.date) : ''));
  const place = newsScope(n) === 'abroad' ? n.country : [n.gov, n.city, n.village].filter(Boolean).join(' - ');
  const mine = !n.isDemo && !n.live;
  return `
  <div class="card${k === 'alert' ? ' news-alert' : ''}">
    <div><span class="kind-badge kind-${k}">${NEWS_KINDS[k]}</span>${n.live ? '<span class="badge badge-remote">مصدر مباشر</span>' : ''}</div>
    <p style="margin:6px 0 2px"><strong data-no-i18n>${escapeHtml(n.title)}</strong></p>
    ${n.content ? '<p data-no-i18n>' + escapeHtml(n.content) + '</p>' : ''}
    <p class="muted small">${n.source ? 'المصدر: ' + escapeHtml(n.source) : ''}${n.source && when ? ' — ' : ''}${when ? escapeHtml(when) : ''}${place ? ' · ' + escapeHtml(place) : ''}</p>
    <div class="row" style="margin-top:6px">
      ${n.link ? '<a class="news-link" href="' + escapeHtml(n.link) + '" target="_blank" rel="noopener noreferrer">فتح المصدر</a>' : ''}
      ${n.link ? '<button class="btn btn-ghost btn-sm" type="button" data-action="x_shareUrl" data-url="' + escapeHtml(n.link) + '" data-title="' + escapeHtml(n.title) + '">' + T2('مشاركة','Share') + '</button>' : ''}
      ${!n.live ? saveBtn('saveNews', n.id, 'news') : ''}
      ${mine ? '<button class="btn btn-danger btn-sm" type="button" data-action="deleteNews" data-id="' + escapeHtml(n.id) + '">حذف</button>' : ''}
    </div>
  </div>`;
}
function newsStatusHtml(){
  const feeds = feedsForView();
  const times = feeds.map(f => live.cache[f.key] && live.cache[f.key].at).filter(Boolean);
  const last = times.length ? Math.min.apply(null, times) : 0;
  let st;
  const srvAt = (window.GM_LIVE_NEWS && window.GM_LIVE_NEWS.at) || 0;
  if(live.loading) st = 'جارٍ التحديث...';
  else if(last) st = 'آخر تحديث: ' + escapeHtml(timeAgo(last));
  else st = 'لم يتم التحديث بعد';
  if(srvAt && (!last || srvAt > last)) st = 'آخر تحديث: ' + escapeHtml(timeAgo(srvAt));
  return `<span>${st}${live.error ? ' <span class="st-err">— ' + escapeHtml(live.error) + '</span>' : ''}</span>
    <button class="btn btn-ghost btn-sm" type="button" data-action="refreshNews"${live.loading ? ' disabled' : ''}>تحديث الآن</button>`;
}
function newsListHtml(){
  const v = visibleNews();
  const main = v.live.concat(v.user).sort((a,b) => newsTs(b) - newsTs(a));
  let h = '';
  if(main.length) h += main.map(newsItemCard).join('');
  else h += '<div class="empty">' + (live.loading ? T2('جارٍ تحميل الأخبار...','Loading news...') : (live.error ? 'لا توجد أخبار لعرضها. ' + escapeHtml(live.error) : 'لا توجد أخبار حقيقية لعرضها حاليًا في هذا القسم.')) + '</div>';
  return h;
}
function updateNewsDynamic(){
  if(state.view === 'home' && !state._homeNews && homeLiveNews().length){ state._homeNews = 1; render(); return; }
  if(state.view !== 'news') return;
  const s = document.getElementById('newsStatus'), l = document.getElementById('newsList');
  if(s) s.innerHTML = newsStatusHtml();
  if(l) l.innerHTML = newsListHtml();
}
function renderNews(){
  const tab = state.newsTab, p = newsPrefs();
  setTimeout(() => loadLiveNews(false), 0);
  const tabs = [['all','الكل'],['egypt','أخبار مصر'],['abroad','أخبار المصريين بالخارج']];
  return `
  <div class="container">
    <h1>أخبار بلدي</h1>
    ${gmEn() ? '<p class="muted small" data-no-i18n>Headlines are live from Egyptian news sources and appear as published, in Arabic or English, not translated.</p>' : ''}
    <div class="demo-banner">الأخبار الحية تُجلب من مصادر خارجية عبر خدمة RSS وقد تتأخر أو تتعطل. اضغط «فتح المصدر» لقراءة الخبر كاملًا عند الناشر.</div>
    <div class="tabs">${tabs.map(t => '<button type="button" class="' + (tab === t[0] ? 'active' : '') + '" data-action="setNewsTab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('')}</div>
    ${tab !== 'egypt' ? `<label class="field-box" style="display:block"><span class="muted small">دولة المصريين بالخارج</span>
      <select data-action-change="newsCountry"><option value="">كل الدول</option>${COUNTRIES.filter(x => x !== 'مصر').map(x => '<option value="' + escapeHtml(x) + '"' + (state.newsCountry === x ? ' selected' : '') + '>' + escapeHtml(x) + '</option>').join('')}</select></label>` : ''}
    ${tab !== 'abroad' ? `<details class="news-prefs"${p.enabled && p.gov ? '' : ' open'}><summary>تخصيص أخبار مصر لمنطقتي${p.enabled && p.gov ? ' (' + escapeHtml(p.gov) + ')' : ' (غير مفعّل)'}</summary>
      <form class="field-box" data-form="newsPrefs" style="margin-top:8px">
        <label class="field"><span>المحافظة</span><select name="gov"><option value="">بدون تحديد</option>${EGYPT_GOVERNORATES.map(g => '<option value="' + escapeHtml(g) + '"' + (p.gov === g ? ' selected' : '') + '>' + escapeHtml(g) + '</option>').join('')}</select></label>
        <label class="field"><span>المدينة أو المركز (اختياري)</span><input name="city" value="${escapeHtml(p.city)}" maxlength="40" autocomplete="off"></label>
        <label class="field"><span>القرية أو المنطقة (اختياري)</span><input name="village" value="${escapeHtml(p.village)}" maxlength="40" autocomplete="off"></label>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><input type="checkbox" name="enabled" style="width:auto"${p.enabled ? ' checked' : ''}> <span>تفعيل التخصيص (إلغاؤه يعرض كل أخبار مصر)</span></label>
        <div class="row"><button type="submit" class="btn btn-primary">حفظ التخصيص</button><button type="button" class="btn btn-ghost" data-action="clearNewsPrefs">مسح وإخفاء</button></div>
      </form></details>` : ''}
    <div class="news-status" id="newsStatus">${newsStatusHtml()}</div>
    <div id="newsList">${newsListHtml()}</div>
    ${(window.GM_WORLD ? GM_WORLD.html((data.profile && data.profile.country) || '') : '')}
  </div>`;
}
function showAddNewsForm(){
  showModal(`
    <h2>إضافة محتوى</h2>
    <div class="demo-banner">سيُحفظ على جهازك فقط، ويظهر بعلامة نوعه.</div>
    <form data-form="addNews" class="field-box">
      <label class="field"><span>النوع</span><select name="kind"><option value="news">خبر</option><option value="post">منشور</option><option value="alert">تنبيه مهم</option></select></label>
      <label class="field"><span>القسم</span><select name="scope"><option value="egypt">أخبار مصر</option><option value="abroad"${state.newsTab === 'abroad' ? ' selected' : ''}>أخبار المصريين بالخارج</option></select></label>
      <label class="field"><span>الدولة (للمصريين بالخارج)</span><input name="country" list="newsCountriesList" value="${escapeHtml(state.newsCountry)}" maxlength="30" autocomplete="off"><datalist id="newsCountriesList">${COUNTRIES.map(c => '<option value="' + escapeHtml(c) + '"></option>').join('')}</datalist></label>
      <label class="field"><span>المحافظة (لأخبار مصر، اختياري)</span><select name="gov"><option value="">عامة</option>${EGYPT_GOVERNORATES.map(g => '<option value="' + escapeHtml(g) + '">' + escapeHtml(g) + '</option>').join('')}</select></label>
      <label class="field"><span>المدينة (اختياري)</span><input name="city" maxlength="40" autocomplete="off"></label>
      <label class="field"><span>القرية أو المنطقة (اختياري)</span><input name="village" maxlength="40" autocomplete="off"></label>
      <label class="field"><span>العنوان</span><input name="title" required maxlength="120" autocomplete="off"></label>
      <label class="field"><span>التفاصيل</span><textarea name="content" rows="3" maxlength="600"></textarea></label>
      <label class="field"><span>المصدر (اختياري)</span><input name="source" maxlength="80" autocomplete="off"></label>
      <div class="row"><button type="submit" class="btn btn-primary">نشر</button><button type="button" class="btn btn-ghost" data-action="closeModal">إلغاء</button></div>
    </form>`);
}
async function handleNewsForm(form, formType){
  const fd = new FormData(form);
  const s = k => (fd.get(k) || '').toString().trim();
  if(formType === 'newsPrefs'){
    const p = newsPrefs();
    Object.assign(p, {gov:s('gov'), city:s('city'), village:s('village'), enabled:fd.get('enabled') === 'on', showDemo:fd.get('showDemo') === 'on'});
    await storePut('settings', data.settings);
    toast('تم حفظ التخصيص', 'success'); render();
  } else if(formType === 'addNews'){
    if(!s('title')) return;
    const kind = ['news','post','alert'].indexOf(s('kind')) !== -1 ? s('kind') : 'news';
    const scope = s('scope') === 'abroad' ? 'abroad' : 'egypt';
    await storePut('news', {kind:kind, scope:scope, country:scope === 'abroad' ? s('country') : '', gov:scope === 'egypt' ? s('gov') : '', city:s('city'), village:s('village'), title:s('title'), content:s('content'), source:s('source') || 'مستخدم', createdAt:Date.now(), date:new Date().toISOString().slice(0,10), isUser:true});
    data.news = await storeGetAll('news');
    closeModal(); state.newsTab = 'all'; render(); toast('تم النشر', 'success');
  }
}
async function handleNewsAction(action, el){
  switch(action){
    case 'setNewsTab': state.newsTab = el.tab; render(); return true;
    case 'refreshNews': loadLiveNews(true); return true;
    case 'openAddNews': showAddNewsForm(); return true;
    case 'deleteNews': await storeDelete('news', el.id); data.news = await storeGetAll('news'); render(); toast('تم الحذف', 'success'); return true;
    case 'clearNewsPrefs': { const p = newsPrefs(); Object.assign(p, {gov:'', city:'', village:'', enabled:false}); await storePut('settings', data.settings); render(); toast('تم إخفاء التخصيص', 'success'); return true; }
  }
  return false;
}
document.addEventListener('change', e => {
  const el = e.target;
  if(el.dataset && el.dataset.actionChange === 'newsCountry'){
    state.newsCountry = el.value;
    try { localStorage.setItem('ghorba_news_country', el.value); } catch(x){}
    render();
  }
});

async function handleAction(action, el){
  if(window.EXT && EXT.actions[action]){ await EXT.actions[action](el); return; }
  if(await handleNewAction(action, el)) return;
  if(await handleNewsAction(action, el)) return;
  switch(action){
    case 'obStep1': {
      const c = ((document.getElementById('obCountry') || {}).value || '').trim();
      const ci = ((document.getElementById('obCity') || {}).value || '').trim();
      const s = obState(); s.country = c; s.city = ci;
      if(!c || !ci){ toast(T2('اكتب الدولة والمدينة','Type your country and city'), 'error'); break; }
      state.obStep = 2; render(); break;
    }
    case 'obGoal': { const s = obState(); s.goal = el.goal; state.obStep = 3; render(); break; }
    case 'obBack': { state.obStep = Math.max(1, (state.obStep || 1) - 1); render(); break; }
    case 'obFull': { state.obFull = true; render(); break; }
    case 'obFinish': {
      const s = obState();
      const nm = ((document.getElementById('obName') || {}).value || '').trim();
      const profile = {
        id:'main', name: nm || T2('صاحب الغربة','Friend'), country:s.country, city:s.city,
        homeGovernorate:'', homeCity:'', homeVillage:'', jobField:'غير محدد',
        lookingForJob: s.goal === 'work', lookingForHousing: s.goal === 'housing',
        goal: s.goal || 'community', assistantLang:'ar', createdAt:new Date().toISOString()
      };
      await storePut('profile', profile);
      data.profile = profile;
      state.obStep = 1; state.ob = null; state.obFull = false;
      toast(T2('أهلاً بيك في غربة مصري','Welcome to Ghorba Masri'), 'success');
      navigate('home');
      state.__deepDone = false;
      setTimeout(function(){ try { gmOpenDeepLink(); } catch(e){} }, 1200);
      break;
    }
    case 'x_goalPick': {
      const en = gmEn();
      showModal('<h2>' + (en ? 'What do you need most right now?' : 'إيه أهم حاجة محتاجها دلوقتي؟') + '</h2>' +
        '<div class="ob-goals" style="margin-top:10px">' + OB_GOALS.map(function(g){
          return '<button class="ob-goal" type="button" data-action="x_setGoal" data-goal="' + g.id + '"><span data-ic="' + g.ic + '"></span><b>' + (en ? g.en : g.ar) + '</b><small>' + (en ? g.sen : g.sar) + '</small></button>';
        }).join('') + '</div>' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="closeModal" style="margin-top:10px">' + (en ? 'Close' : 'إغلاق') + '</button>');
      break;
    }
    case 'x_setGoal': {
      const p = data.profile;
      p.goal = el.goal;
      if(el.goal === 'work') p.lookingForJob = true;
      if(el.goal === 'housing') p.lookingForHousing = true;
      await storePut('profile', p);
      data.profile = p;
      closeModal(); render();
      toast(T2('اتظبط. الرئيسية بقت على مزاجك.','Done. The home screen follows your focus now.'), 'success');
      break;
    }
    case 'x_watchCity': {
      const p = data.profile || {};
      if(!p.city){ toast(T2('حدّد مدينتك في الملف الشخصي الأول','Set your city in your profile first'), 'warn'); navigate('profile'); break; }
      if(!(window.EXT && EXT.push)){ toast(T2('الإشعارات مش متاحة هنا','Notifications are not available here'), 'warn'); break; }
      let pr = EXT.push.prefs();
      if(!pr.on){ await EXT.actions.x_pushToggle(); pr = EXT.push.prefs(); }
      if(!pr.on) break;
      pr.city = true;
      try { localStorage.setItem('gm_push', JSON.stringify(pr)); } catch(e){}
      try { await EXT.push.sync(); } catch(e){}
      toast(T2('تمام، هنبّهك على الموبايل أول ما ينزل جديد في ' + p.city, 'Done. We will alert you when something new lands in ' + p.city), 'success');
      break;
    }
    case 'goalGo': {
      const p = data.profile || {};
      if(el.kind === 'housing'){ state.housingFilter = Object.assign({}, state.housingFilter, {country:p.country || '', city:''}); }
      else { state.jobFilter = Object.assign({}, state.jobFilter, {country:p.country || '', city:''}); state.jobLimit = 40; }
      navigate(el.kind === 'housing' ? 'housing' : 'jobs');
      break;
    }
    case 'quickFilter': {
      const p = data.profile || {};
      if(el.kind === 'jobs'){
        if(el.scope === 'all') state.jobFilter = {q:'', country:'', city:'', field:'', type:''};
        else if(el.scope === 'country') state.jobFilter = Object.assign({}, state.jobFilter, {country:p.country || '', city:''});
        else state.jobFilter = Object.assign({}, state.jobFilter, {country:p.country || '', city:p.city || ''});
        state.jobLimit = 40;
      } else {
        if(el.scope === 'all') state.housingFilter = {q:'', country:'', city:'', kind:'', maxPrice:'', currency:''};
        else if(el.scope === 'country') state.housingFilter = Object.assign({}, state.housingFilter, {country:p.country || '', city:''});
        else state.housingFilter = Object.assign({}, state.housingFilter, {country:p.country || '', city:p.city || ''});
      }
      render(); break;
    }
    case 'x_syncNudgeLater': {
      const n = parseInt(localStorage.getItem('gm_sync_nudge') || '0', 10) || 0;
      try { localStorage.setItem('gm_sync_nudge', String(n + 1)); } catch(e){}
      render(); break;
    }
    case 'x_nudgeLater': {
      const n = parseInt(localStorage.getItem('gm_signin_nudge') || '0', 10) || 0;
      try { localStorage.setItem('gm_signin_nudge', String(n + 1)); } catch(e){}
      render(); break;
    }
    case 'x_shareItem': await gmShare(el.type, el.id, el.title); break;
    case 'x_shareUrl': await gmShareLink(el.url, el.title); break;
    case 'closeModal': closeModal(); break;
    case 'openJobDetail': showJobDetail(el.id); break;
    case 'interestJob': showInterestForm('job', el.id); break;
    case 'saveJob': await toggleSave('job', el.id); break;
    case 'reportJob': showReportForm('job', el.id); break;
    case 'moreJobs': state.jobLimit = (state.jobLimit || 40) + 40; render(); break;
    case 'resetJobFilter': state.jobLimit = 40; state.jobFilter = {q:'',country:'',city:'',field:'',type:''}; render(); toast('تمت إعادة التعيين', 'success'); break;
    case 'openAddJob': showAddJobForm(); break;
    case 'openHousingDetail': showHousingDetail(el.id); break;
    case 'interestHousing': showInterestForm('housing', el.id); break;
    case 'saveHousing': await toggleSave('housing', el.id); break;
    case 'reportHousing': showReportForm('housing', el.id); break;
    case 'resetHousingFilter': state.housingFilter = {q:'',country:'',city:'',kind:'',maxPrice:'',currency:''}; render(); toast('تمت إعادة التعيين', 'success'); break;
    case 'openAddHousing': window.GM_TEAM_NEXT = false; showAddHousingForm(); break;
    case 'likePost': await toggleLikePost(el.id); break;
    case 'toggleComments': toggleComments(el.id); break;
    case 'openCreatePost': showCreatePostForm(); break;
    case 'reportPost': showReportForm('post', el.id); break;
    case 'blockPostAuthor': await blockAuthorOfPost(el.id); break;
    case 'unblockPostAuthor': await unblockPostAuthor(el.id); break;
    case 'joinGroup': await joinGroup(el.id); break;
    case 'openCreateGroup': showCreateGroupForm(); break;
    case 'setNewsTab': state.newsTab = el.tab; render(); break;
    case 'changeRegion': showChangeRegionForm(); break;
    case 'clearAssistantChat': state.assistantChat = []; renderAssistantChat(); toast('تم مسح المحادثة', 'success'); break;
    case 'assistantRetry': {
      if(state.assistantBusy) return true;
      const ch = state.assistantChat; if(ch.length && ch[ch.length - 1].err) ch.pop();
      const last = ch.length ? ch[ch.length - 1] : null; if(!last || last.role !== 'user') return true;
      const q = last.text; ch.pop();
      const input = document.getElementById('assistantInput'), f = document.querySelector('form[data-form="assistantAsk"]');
      if(input && f){ input.value = q; if(f.requestSubmit) f.requestSubmit(); }
      return true;
    }
    case 'assistantChip': {
      if(state.assistantBusy) return true;
      const input = document.getElementById('assistantInput');
      const f = document.querySelector('form[data-form="assistantAsk"]');
      if(input && f){ input.value = el.q || ''; if(f.requestSubmit) f.requestSubmit(); }
      return true;
    }
    case 'setToolsTab': state.toolsTab = el.tab; render(); break;
    case 'deleteExpense': await deleteExpense(el.id); break;
    case 'toggleTaskDone': await toggleTaskDone(el.id); break;
    case 'deleteTask': await deleteTask(el.id); break;
    case 'unsaveItem': await unsaveItem(el.savedId); break;
    case 'openThread': state.openThreadId = el.id; render(); break;
    case 'backToMessages': state.openThreadId = null; render(); break;
    case 'blockThread': await blockThread(el.id); break;
    case 'unblockThread': await unblockThread(el.id); break;
    case 'deleteThread': await deleteThread(el.id); break;
    case 'reportThread': showReportForm('message', el.id); break;
    case 'refreshMessages':
      if(apiConfig.connected){
        await fetchServerData();
        toast('تم التحديث', 'success');
        render();
      }
      break;
    case 'newDemoThread': {
      const name = 'مستخدم تجريبي ' + Math.floor(Math.random()*1000);
      let threadId = null;
      if(apiConfig.connected){
        try {
          const r = await apiRequest('/api/messages', 'POST', {name:name, lastMessage:'', messages:[]});
          threadId = r && r.id;
        } catch(e){ toast('تعذر الاتصال بالخادم، حفظ محليًا', 'warn'); }
      }
      const t = { name:name, lastMessage:'', updatedAt: Date.now(), messages:[] };
      if(threadId) t.id = threadId;
      await storePut('messages', t);
      data.messages = await storeGetAll('messages');
      state.openThreadId = t.id;
      render();
      break;
    }
    case 'editProfile': showEditProfileForm(); break;
    case 'confirmDeleteProfile':
      showModal(`
        <h2>حذف الملف الشخصي؟</h2>
        <p>سيتم حذف بياناتك الأساسية. باقي البيانات ستبقى.</p>
        <div class="row">
          <button class="btn btn-danger" type="button" data-action="deleteProfileFinal">نعم، احذف</button>
          <button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button>
        </div>
      `);
      break;
    case 'deleteProfileFinal':
      await storeDelete('profile','main');
      data.profile = null;
      closeModal();
      toast('تم الحذف', 'success');
      render();
      break;
    case 'toggleTheme': { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); break; }
    case 'testApi': {
      const r = await testApiConnection();
      toast(r.message, r.ok ? 'success' : 'error');
      if(r.ok){ startMessagePolling(); await fetchServerData(); render(); }
      else { stopMessagePolling(); render(); }
      break;
    }
    default:
      console.warn('Unknown action:', action);
      toast('إجراء غير معروف', 'error');
  }
}

async function handleForm(form, formType){
  if(window.EXT && EXT.forms[formType]) return EXT.forms[formType](form);
  if(['worldPost','advSearch','support'].indexOf(formType) !== -1) return handleNewForm(form, formType);
  if(['newsPrefs','addNews'].indexOf(formType) !== -1) return handleNewsForm(form, formType);
  switch(formType){
    case 'onboard': {
      const fd = new FormData(form);
      const profile = {
        id:'main',
        name:(fd.get('name')||'').toString().trim(),
        country:(fd.get('country')||'').toString().trim(),
        city:(fd.get('city')||'').toString().trim(),
        homeGovernorate:(fd.get('homeGovernorate')||'').toString(),
        homeCity:(fd.get('homeCity')||'').toString().trim(),
        homeVillage:(fd.get('homeVillage')||'').toString().trim(),
        jobField:(fd.get('jobField')||'غير محدد').toString(),
        lookingForJob: fd.get('lookingForJob') === 'yes',
        lookingForHousing: fd.get('lookingForHousing') === 'yes',
        goal: fd.get('lookingForJob') === 'yes' ? 'work' : (fd.get('lookingForHousing') === 'yes' ? 'housing' : 'community'),
        assistantLang:(fd.get('assistantLang')||'ar').toString(),
        createdAt: new Date().toISOString()
      };
      if(!profile.name || !profile.country || !profile.city){ toast('أكمل الحقول المطلوبة', 'error'); return; }
      await storePut('profile', profile);
      data.profile = profile;
      state.obFull = false; state.obStep = 1; state.ob = null;
      toast('مرحبًا بك في غربة مصري!', 'success');
      navigate('home');
      break;
    }
    case 'homeSearch': {
      const fd = new FormData(form);
      const q = (fd.get('q')||'').toString().trim();
      state.adv = {q:q, scope:'all', country:'', city:'', savedOnly:false};
      try { if(q.length >= 2 && typeof advRemember === 'function') advRemember(q); } catch(e){}
      navigate('search');
      break;
    }
    case 'jobFilter': {
      const fd = new FormData(form);
      state.jobFilter = {
        q:(fd.get('q')||'').toString(),
        country:(fd.get('country')||'').toString(),
        city:(fd.get('city')||'').toString(),
        field:(fd.get('field')||'').toString(),
        type:(fd.get('type')||'').toString(),
        origin:(fd.get('origin')||'').toString(),
        lang:(fd.get('lang')||'').toString()
      };
      state.jobLimit = 40;
      render();
      descSearch(state.jobFilter.q);
      break;
    }
    case 'housingFilter': {
      const fd = new FormData(form);
      state.housingFilter = {
        q:(fd.get('q')||'').toString(),
        country:(fd.get('country')||'').toString(),
        city:(fd.get('city')||'').toString(),
        kind:(fd.get('kind')||'').toString(),
        maxPrice:(fd.get('maxPrice')||'').toString(),
        currency:(fd.get('currency')||'').toString()
      };
      render();
      break;
    }
    case 'interest': {
      const fd = new FormData(form);
      const payload = {
        type: form.dataset.type,
        itemId: form.dataset.itemId,
        name:(fd.get('name')||'').toString(),
        contact:(fd.get('contact')||'').toString(),
        message:(fd.get('message')||'').toString()
      };
      if(apiConfig.connected){
        try { await apiRequest('/api/interests', 'POST', payload); } catch(e){ toast('تعذر الإرسال للخادم، حفظ محليًا', 'warn'); }
      }
      await storePut('interests', Object.assign({}, payload, {at: Date.now()}));
      data.interests = await storeGetAll('interests');
      closeModal();
      toast('تم حفظ طلب الاهتمام', 'success');
      break;
    }
    case 'report': {
      const fd = new FormData(form);
      const rType = form.dataset.type, rId = form.dataset.itemId;
      const sharedIt = (rType === 'job' || rType === 'housing') ? EXT.sb.slSharedItem(rType, rId) : null;
      if(sharedIt){
        if(!EXT.sb.SH.session){ closeModal(); toast('سجّل الدخول للإبلاغ', 'warn'); EXT.sb.shAuthModal('login'); return; }
        let reason = (fd.get('reason')||'').toString();
        const details = (fd.get('details')||'').toString().trim();
        if(details) reason = (reason + ' — ' + details).slice(0, 300);
        const rr = await EXT.sb.shWrite('/rest/v1/reports', {target_type: rType === 'job' ? 'job' : 'housing', target_id: rId, reason: reason});
        if(!rr) return;
        if(!rr.ok){ toast(EXT.sb.sbErr(rr), 'warn'); return; }
        closeModal();
        toast('تم إرسال البلاغ، شكرًا لك', 'success');
        EXT.sb.slRefresh(rType === 'job' ? 'jobs' : 'housing');
        return;
      }
      const payload = {
        type: form.dataset.type,
        itemId: form.dataset.itemId,
        reason:(fd.get('reason')||'').toString(),
        details:(fd.get('details')||'').toString()
      };
      if(apiConfig.connected){ try { await apiRequest('/api/reports', 'POST', payload); } catch(e){} }
      await storePut('reports', Object.assign({}, payload, {at: Date.now()}));
      data.reports = await storeGetAll('reports');
      closeModal();
      toast('تم تسجيل الإبلاغ', 'success');
      break;
    }
    case 'createPost': {
      const fd = new FormData(form);
      const body = (fd.get('body')||'').toString().trim();
      if(!body){ toast('اكتب نص المنشور', 'error'); return; }
      let serverId = null;
      if(apiConfig.connected){
        try {
          const r = await apiRequest('/api/posts', 'POST', {author: data.profile.name + ' (أنت)', body: body});
          if(r && r.id) serverId = r.id;
        } catch(e){ toast('تعذر الإرسال، حفظ محليًا', 'warn'); }
      }
      const obj = {
        author: data.profile.name + ' (أنت)',
        body: body,
        likes: 0, likedByMe: false,
        createdAt: Date.now(),
        isDemo: false
      };
      if(serverId) obj.id = serverId;
      await storePut('posts', obj);
      data.posts = await storeGetAll('posts');
      closeModal();
      toast('تم النشر', 'success');
      render();
      break;
    }
    case 'addComment': {
      const fd = new FormData(form);
      const body = (fd.get('body')||'').toString().trim();
      if(!body) return;
      const postId = form.dataset.postId;
      if(apiConfig.connected){
        try { await apiRequest('/api/posts/' + encodeURIComponent(postId) + '/comments', 'POST', {author: data.profile.name + ' (أنت)', body: body}); } catch(e){}
      }
      await storePut('comments', {postId: postId, author: data.profile.name + ' (أنت)', body: body, at: Date.now()});
      data.comments = await storeGetAll('comments');
      form.reset();
      toast('تم إضافة التعليق', 'success');
      render();
      break;
    }
    case 'createGroup': {
      const fd = new FormData(form);
      const name = (fd.get('name')||'').toString().trim();
      if(!name){ toast('اكتب اسم المجموعة', 'error'); return; }
      let serverId = null;
      if(apiConfig.connected){
        try {
          const r = await apiRequest('/api/groups', 'POST', {
            name: name,
            description:(fd.get('description')||'').toString(),
            kind:(fd.get('kind')||'interest').toString(),
            members:1
          });
          if(r && r.id) serverId = r.id;
        } catch(e){}
      }
      const g = {
        name: name,
        description:(fd.get('description')||'').toString().trim(),
        kind:(fd.get('kind')||'interest').toString(),
        members:1, joined:true,
        isDemo:false,
        createdAt: Date.now()
      };
      if(serverId) g.id = serverId;
      await storePut('groups', g);
      data.groups = await storeGetAll('groups');
      closeModal();
      toast('تم إنشاء المجموعة', 'success');
      render();
      break;
    }
    case 'changeRegion': {
      const fd = new FormData(form);
      const p = data.profile;
      p.homeGovernorate = (fd.get('homeGovernorate')||'').toString();
      p.homeCity = (fd.get('homeCity')||'').toString().trim();
      p.homeVillage = (fd.get('homeVillage')||'').toString().trim();
      await storePut('profile', p);
      data.profile = p;
      closeModal();
      toast('تم تحديث المنطقة', 'success');
      render();
      break;
    }
    case 'editProfile': {
      const fd = new FormData(form);
      const p = data.profile;
      p.name = (fd.get('name')||'').toString().trim();
      p.country = (fd.get('country')||'').toString().trim();
      p.city = (fd.get('city')||'').toString().trim();
      p.homeGovernorate = (fd.get('homeGovernorate')||'').toString();
      p.homeCity = (fd.get('homeCity')||'').toString().trim();
      p.homeVillage = (fd.get('homeVillage')||'').toString().trim();
      p.jobField = (fd.get('jobField')||'غير محدد').toString();
      p.lookingForJob = fd.get('lookingForJob') === 'yes';
      p.lookingForHousing = fd.get('lookingForHousing') === 'yes';
      p.assistantLang = (fd.get('assistantLang')||'ar').toString();
      if(!p.name || !p.country || !p.city){ toast('أكمل الحقول المطلوبة','error'); return; }
      await storePut('profile', p);
      data.profile = p;
      closeModal();
      toast('تم الحفظ', 'success');
      render();
      break;
    }
    case 'saveSettings': {
      const fd = new FormData(form);
      const s = data.settings;
      s.showHomeCity = fd.get('showHomeCity') === 'on';
      s.showVillage = fd.get('showVillage') === 'on';
      s.notifications = {
        jobs: fd.get('notifJobs') === 'on',
        housing: fd.get('notifHousing') === 'on',
        news: fd.get('notifNews') === 'on',
        messages: fd.get('notifMessages') === 'on'
      };
      await storePut('settings', s);
      data.settings = s;
      toast('تم حفظ الإعدادات', 'success');
      render();
      break;
    }
    case 'saveApiUrl': {
      const fd = new FormData(form);
      saveApiConfig((fd.get('url')||'').toString());
      if(!apiConfig.url){
        apiConfig.connected = false;
        stopMessagePolling();
        toast('وضع محلي فقط', 'success');
      } else {
        const r = await testApiConnection();
        toast(r.message, r.ok ? 'success' : 'error');
        if(r.ok){ startMessagePolling(); await fetchServerData(); }
        else { stopMessagePolling(); }
      }
      render();
      break;
    }
    case 'addJob': {
      const fd = new FormData(form);
      const payload = {
        title:(fd.get('title')||'').toString().trim(),
        country:(fd.get('country')||'').toString().trim(),
        city:(fd.get('city')||'').toString().trim(),
        field:(fd.get('field')||'').toString(),
        type:(fd.get('type')||'').toString(),
        salary:(fd.get('salary')||'').toString(),
        hours:(fd.get('hours')||'').toString(),
        description:(fd.get('description')||'').toString(),
        contact:(fd.get('contact')||'').toString(),
        source:'مستخدم',
        verified:false,
        isDemo:false
      };
      if(!payload.title || !payload.country || !payload.city || !payload.contact){ toast('أكمل الحقول المطلوبة','error'); return; }
      if(payload.title.length < 2 || payload.contact.length < 2){ toast('العنوان أو بيانات التواصل قصيرة جدًا','error'); return; }
      if(EXT.sb.slList('jobs')){
        const sr = await EXT.sb.shWrite('/rest/v1/jobs', Object.assign(pinOf(fd), {title:payload.title, country:payload.country, city:payload.city, area:'', field:payload.field, job_type:payload.type, salary:payload.salary, hours:payload.hours, description:payload.description, contact:payload.contact}));
        if(!sr) return;
        if(!sr.ok){ toast(EXT.sb.sbErr(sr), 'warn'); return; }
        closeModal();
        toast('تم نشر إعلانك للجميع', 'success');
        EXT.sb.slRefresh('jobs');
        return;
      }
      let serverId = null;
      if(apiConfig.connected){
        try { const r = await apiRequest('/api/jobs', 'POST', payload); if(r && r.id) serverId = r.id; }
        catch(e){ toast('تعذر الإرسال للخادم، حفظ محليًا', 'warn'); }
      }
      if(serverId) payload.id = serverId;
      await storePut('jobs', payload);
      data.jobs = await storeGetAll('jobs');
      closeModal();
      toast('تم نشر الوظيفة', 'success');
      render();
      break;
    }
    case 'addHousing': {
      const fd = new FormData(form);
      const payload = {
        title:(fd.get('title')||'').toString().trim(),
        country:(fd.get('country')||'').toString().trim(),
        city:(fd.get('city')||'').toString().trim(),
        kind:(fd.get('kind')||'').toString(),
        price:(fd.get('price')||'').toString(),
        description:(fd.get('description')||'').toString(),
        contact:(fd.get('contact')||'').toString(),
        source:'مستخدم',
        verified:false,
        isDemo:false
      };
      if(!payload.title || !payload.country || !payload.city || !payload.contact){ toast('أكمل الحقول المطلوبة','error'); return; }
      if(payload.title.length < 2 || payload.contact.length < 2){ toast('العنوان أو بيانات التواصل قصيرة جدًا','error'); return; }
      const phoneRaw = (fd.get('phone') || '').toString().trim(); let phone = null;
      if(phoneRaw){ phone = gmPhoneNorm(phoneRaw); if(!/^\+[0-9]{7,15}$/.test(phone)){ toast(T2('اكتب الرقم بالصيغة الدولية، مثال +393331234567', 'Write the number in international format, for example +393331234567'), 'error'); return; } }
      if(EXT.sb.slList('housing')){
        const up = await gmUploadPhotos();
        if(up.err){ toast(T2('تعذّر رفع الصور. جرّب تاني أو انشر بدون صور.', 'Could not upload the photos. Try again or post without photos.'), 'warn'); return; }
        const sr = await EXT.sb.shWrite('/rest/v1/housing', Object.assign(pinOf(fd), {phone:phone, by_team:!!(fd.get('by_team') && window.GM_ISADM && GM_ISADM()), photos:(up.paths.length ? up.paths : null), title:payload.title, country:payload.country, city:payload.city, area:'', kind:payload.kind, price:payload.price, description:payload.description, contact:payload.contact, rooms:(fd.get('rooms') !== '' && fd.get('rooms') != null && isFinite(+fd.get('rooms')) ? Math.max(0, Math.min(20, Math.round(+fd.get('rooms')))) : null), size_m2:(+fd.get('size_m2') >= 5 && +fd.get('size_m2') <= 3000 ? Math.round(+fd.get('size_m2')) : null), available_from:((fd.get('available_from') || '').toString() || null), furnished:((fd.get('furnished') || '').toString() || null)}));
        if(!sr || !sr.ok){ if(up.paths.length) await gmRemovePhotos(up.paths, up.token); if(sr) toast(EXT.sb.sbErr(sr), 'warn'); return; }
        GM_PH = []; window.GM_TEAM_NEXT = false;
        closeModal();
        toast('تم نشر إعلانك للجميع', 'success');
        EXT.sb.slRefresh('housing');
        return;
      }
      let serverId = null;
      if(apiConfig.connected){
        try { const r = await apiRequest('/api/housing', 'POST', payload); if(r && r.id) serverId = r.id; }
        catch(e){ toast('تعذر الإرسال للخادم، حفظ محليًا', 'warn'); }
      }
      if(serverId) payload.id = serverId;
      await storePut('housing', payload);
      data.housing = await storeGetAll('housing');
      closeModal();
      toast('تم نشر السكن', 'success');
      render();
      break;
    }
    case 'addExpense': {
      const fd = new FormData(form);
      const amount = parseFloat(fd.get('amount'));
      if(isNaN(amount) || amount < 0){ toast('مبلغ غير صالح', 'error'); return; }
      await storePut('expenses', { desc:(fd.get('desc')||'').toString().trim(), amount: amount, at: Date.now() });
      data.expenses = await storeGetAll('expenses');
      form.reset();
      toast('تم إضافة المصروف', 'success');
      render();
      break;
    }
    case 'addTask': {
      const fd = new FormData(form);
      const title = (fd.get('title')||'').toString().trim();
      if(!title){ toast('اكتب المهمة', 'error'); return; }
      await storePut('tasks', {title:title, done:false, at:Date.now()});
      data.tasks = await storeGetAll('tasks');
      form.reset();
      toast('تمت الإضافة', 'success');
      render();
      break;
    }
    case 'assistantAsk': {
      const fd = new FormData(form);
      const q = (fd.get('q')||'').toString().trim();
      if(!q || state.assistantBusy) return;
      state.assistantChat.push({role:'user', text:q});
      form.reset();
      state.assistantBusy = true;
      renderAssistantChat();
      const r = await assistantAskServer(q);
      state.assistantBusy = false;
      if(r.ok) state.assistantChat.push({role:'bot', text:r.answer});
      else if(r.code === 'not_configured') state.assistantChat.push({role:'bot', text:'', nokey:1});
      else state.assistantChat.push({role:'bot', text:assistantErrorText(r), err:1});
      renderAssistantChat();
      const input = document.getElementById('assistantInput');
      if(input) input.focus();
      break;
    }
    case 'sendThreadMessage': {
      const fd = new FormData(form);
      const text = (fd.get('text')||'').toString().trim();
      if(!text) return;
      const threadId = form.dataset.threadId;
      const t = data.messages.find(x => x.id === threadId);
      if(!t) return;
      if(apiConfig.connected){
        try { await apiRequest('/api/messages/' + encodeURIComponent(threadId), 'POST', {text:text, from:'me', user: data.profile.name}); }
        catch(e){ toast('تعذر الإرسال للخادم', 'warn'); }
      }
      t.messages = t.messages || [];
      t.messages.push({from:'me', text:text, at:Date.now()});
      t.lastMessage = text;
      t.updatedAt = Date.now();
      await storePut('messages', t);
      data.messages = await storeGetAll('messages');
      form.reset();
      render();
      break;
    }
    default:
      console.warn('Unknown form:', formType);
  }
}

document.addEventListener('click', async (e) => {
  const viewEl = e.target.closest('[data-view]');
  if(viewEl){
    e.preventDefault();
    navigate(viewEl.dataset.view);
    return;
  }
  const actionEl = e.target.closest('[data-action]');
  if(actionEl){
    if(actionEl.tagName === 'INPUT' && actionEl.type === 'checkbox') return;
    e.preventDefault();
    try { await handleAction(actionEl.dataset.action, actionEl.dataset); }
    catch(err){ console.error(err); toast('حدث خطأ. حاول مجددًا.', 'error'); }
    return;
  }
  if(e.target.classList && e.target.classList.contains('modal') && e.target.classList.contains('open')){
    closeModal();
  }
});

document.addEventListener('submit', async (e) => {
  const form = e.target;
  const formType = form.dataset.form;
  if(!formType) return;
  e.preventDefault();
  try { await handleForm(form, formType); }
  catch(err){ console.error(err); toast('حدث خطأ. حاول مجددًا.', 'error'); }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if(el.dataset && el.dataset.action === 'toggleTaskDone'){
    try { await toggleTaskDone(el.dataset.id); }
    catch(err){ console.error(err); }
  }
});


/* ===== Account sync: the user's own work follows them to any device, silently ===== */
(function(){
  var STORES = ['saved','tasks','checklists','expenses','settings','profile'];
  var META = 'ghorba_sync', TOMB = 'gm_sync_tomb', STAMP = '_u';
  var rawPut = storePut, rawDel = storeDelete;
  var busy = false, again = false, timer = null, lastUser = null, lastAt = 0;

  function tombAll(){ try { return JSON.parse(localStorage.getItem(TOMB) || '{}') || {}; } catch(e){ return {}; } }
  function tombSave(t){ try { localStorage.setItem(TOMB, JSON.stringify(t)); } catch(e){} }
  function uOf(x){ if(!x) return 0; return x[STAMP] || Date.parse(x.updatedAt || x.updated_at || '') || x.createdAt || 0; }
  function sess(){ try { return (window.EXT && EXT.sb && EXT.sb.SH) ? EXT.sb.SH.session : null; } catch(e){ return null; } }
  function call(path, opt, tk){ try { return EXT.sb.sbFetch(path, opt, tk); } catch(e){ return Promise.resolve({ok:false}); } }

  /* every local write of a synced store gets a timestamp and queues a push */
  storePut = function(store, value){
    try { if(STORES.indexOf(store) !== -1 && value && typeof value === 'object'){ if(!value[STAMP]) value[STAMP] = Date.now(); } } catch(e){}
    return rawPut(store, value).then(function(v){ if(STORES.indexOf(store) !== -1) soon(); return v; });
  };
  storeDelete = function(store, key){
    return rawDel(store, key).then(function(r){
      if(STORES.indexOf(store) !== -1){ var t = tombAll(); (t[store] = t[store] || {})[key] = Date.now(); tombSave(t); soon(); }
      return r;
    });
  };

  function soon(ms){
    if(timer) clearTimeout(timer);
    timer = setTimeout(function(){ timer = null; syncNow().catch(function(){}); }, ms || 2500);
  }

  async function syncNow(){
    var s = sess(); if(!s || !s.user_id) return false;
    if(busy){ again = true; return false; }
    busy = true;
    try {
      var tk = await EXT.sb.sbToken(); if(!tk) return false;
      var ur = await call('/auth/v1/user', {}, tk);
      var remote = (ur && ur.ok && ur.json && ur.json.user_metadata && ur.json.user_metadata[META]) || null;
      if(!remote || typeof remote !== 'object') remote = {v:1, stores:{}};
      if(!remote.stores || typeof remote.stores !== 'object') remote.stores = {};
      var tb = tombAll(), out = {v:1, at:Date.now(), stores:{}}, toWrite = [], toDel = [];
      for(var i = 0; i < STORES.length; i++){
        var st = STORES[i];
        var local = await storeGetAll(st);
        var lm = {}; (local || []).forEach(function(x){ if(x && x.id) lm[x.id] = x; });
        var lt = tb[st] || {}, rm = remote.stores[st] || {}, ids = {};
        Object.keys(lm).forEach(function(k){ ids[k] = 1; });
        Object.keys(lt).forEach(function(k){ ids[k] = 1; });
        Object.keys(rm).forEach(function(k){ ids[k] = 1; });
        var o = {};
        Object.keys(ids).forEach(function(id){
          var l = lm[id], lu = uOf(l), ltu = lt[id] || 0;
          var localDel = ltu > lu, localU = Math.max(lu, ltu);
          var r = rm[id], ru = r ? (r.u || 0) : 0;
          if(r && ru > localU){
            /* the account holds the newer version of this item: take it */
            if(r.x){ toDel.push([st, id]); tb[st] = tb[st] || {}; tb[st][id] = ru; }
            else if(r.d){ toWrite.push([st, r.d]); if(tb[st]) delete tb[st][id]; }
            o[id] = r;
          } else if(localDel){
            o[id] = {u: ltu, x: 1};
          } else if(l){
            o[id] = {u: localU || Date.now(), d: l};
          }
        });
        out.stores[st] = o;
      }
      for(var w = 0; w < toWrite.length; w++){ await rawPut(toWrite[w][0], toWrite[w][1]); }
      /* a fresh install that signs in gets its profile back instead of meeting the welcome questions again */
      if(!data.profile){ try { var pr = await storeGet('profile','main'); if(pr){ data.profile = pr; } } catch(e){} }
      for(var d = 0; d < toDel.length; d++){ await rawDel(toDel[d][0], toDel[d][1]); }
      tombSave(tb);
      var payload = JSON.stringify(out);
      if(payload.length > 380000) return false;
      await call('/auth/v1/user', {method:'PUT', body:{data:{[META]: out}}}, tk);
      lastAt = Date.now();
      if(toWrite.length || toDel.length){ try { render(); } catch(e){} }
      return true;
    } catch(e){ return false; }
    finally { busy = false; if(again){ again = false; soon(1500); } }
  }

  window.GMSYNC = {now: syncNow, soon: soon, stores: STORES};

  /* pull as soon as an account appears (sign-in now, or a session restored on the next open) */
  function watchUser(){
    var s = sess(), u = (s && s.user_id) || null;
    if(u !== lastUser){ lastUser = u; if(u){ try { localStorage.removeItem('gm_signin_nudge'); localStorage.removeItem('gm_sync_nudge'); } catch(e){} soon(300); try { render(); } catch(e){} } }
  }
  watchUser();
  setInterval(watchUser, 4000);
  setTimeout(function(){ if(typeof gmCountLocalWork === 'function'){ var was = GM_LOCAL_WORK; gmCountLocalWork().then(function(n){ if(n !== was){ try { if(!state || state.view === 'home') render(); } catch(e){} } }); } }, 2500);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) soon(1200); });
  window.addEventListener('online', function(){ soon(1200); });
  setTimeout(function(){ if(sess()) soon(1500); }, 4000);
})();

/* browser-side card: a guest with real work on this device is offered an account before the upgrade,
   because the bundled app keeps its own storage and cannot read this browser's */
var GM_LOCAL_WORK = 0;
async function gmCountLocalWork(){
  var n = 0;
  try {
    var names = ['saved','tasks','expenses','checklists'];
    for(var i = 0; i < names.length; i++){ var a = await storeGetAll(names[i]); n += (a || []).length; }
  } catch(e){}
  GM_LOCAL_WORK = n;
  return n;
}
function gmSyncNudge(){
  try {
    if(/GhorbaApp\//.test(navigator.userAgent)) return '';
    if(window.EXT && EXT.sb && EXT.sb.SH && EXT.sb.SH.session) return '';
    if(!GM_LOCAL_WORK) return '';
    /* one prompt at a time: the older sign-in banner already covers the user until they dismiss it */
    var ab = parseInt(localStorage.getItem('gm_authbanner') || '0', 10);
    if(!(ab && Date.now() - ab < 7 * 864e5)) return '';
    var n = parseInt(localStorage.getItem('gm_sync_nudge') || '', 10);
    if(!isNaN(n) && n >= 2) return '';
    var en = gmEn();
    return '<div class="card" style="border-inline-start:4px solid var(--primary)">' +
      '<b>' + (en ? 'Your saved items are on this phone only for now' : 'حاجاتك المحفوظة على التليفون ده بس دلوقتي') + '</b>' +
      '<p class="muted small" style="margin:6px 0 0">' + (en ? 'Sign in once and they sync with your account, so they stay with you if you change phones.' : 'سجّل دخول مرة واحدة وتتزامن مع حسابك، وتفضل معاك لو غيّرت التليفون.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="x_sAuth" data-mode="login">' + (en ? 'Sign in' : 'تسجيل الدخول') + '</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="x_syncNudgeLater">' + (en ? 'Later' : 'بعدين') + '</button>' +
      '</div></div>';
  } catch(e){ return ''; }
}
/* one-time sign-in card inside the bundled app, so saved work comes back after the upgrade */
function gmSigninNudge(){
  try {
    if(!/GhorbaApp\//.test(navigator.userAgent)) return '';
    if(window.EXT && EXT.sb && EXT.sb.SH && EXT.sb.SH.session) return '';
    var n = parseInt(localStorage.getItem('gm_signin_nudge') || '', 10);
    if(!isNaN(n) && n >= 2) return '';
    var en = gmEn();
    return '<div class="card" style="border-inline-start:4px solid var(--primary)">' +
      '<b>' + (en ? 'Sign in so your saved items come back as they were' : 'سجل دخول عشان حاجاتك المحفوظة ترجع زي ما كانت') + '</b>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="x_sAuth" data-mode="login">' + (en ? 'Sign in' : 'تسجيل الدخول') + '</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="x_nudgeLater">' + (en ? 'Later' : 'بعدين') + '</button>' +
      '</div></div>';
  } catch(e){ return ''; }
}

init().catch(err => {
  console.error(err);
  /* one automatic retry in local-storage mode, in case the browser database was briefly unavailable */
  if(!window.__initRetried){ window.__initRetried = true; try { useLS = true; } catch(e){} return init().catch(e2 => { console.error(e2); document.getElementById('app').innerHTML = '<div class="container"><div class="empty">حدث خطأ أثناء التهيئة. أعد تحميل الصفحة.</div></div>'; }); }
  document.getElementById('app').innerHTML = '<div class="container"><div class="empty">حدث خطأ أثناء التهيئة. أعد تحميل الصفحة.</div></div>';
});
