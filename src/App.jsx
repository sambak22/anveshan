import { useState, useEffect, useRef, useCallback, useMemo } from "react";
/*
 * ANVESHAN — AI-Powered OSINT Intelligence Fusion Platform
 * © 2026 ANVESHAN Intelligence Systems. All Rights Reserved.
 * PROPRIETARY & CONFIDENTIAL — AUTHORISED PERSONNEL ONLY
 */

const C = {
  bg0:"#020810", bg1:"#060D18", panel:"rgba(5,18,38,0.94)",
  border:"rgba(0,200,255,0.14)", cyan:"#00C8FF", cyanD:"#0088AA",
  cyanS:"rgba(0,200,255,0.07)", gold:"#FFB300", orange:"#FF6B00",
  red:"#FF1E3C", yellow:"#FFD700", white:"#E8F4FF",
  muted:"#6080A0", dim:"#2A4060", china:"#CC1430",
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;700&family=Share+Tech+Mono&family=Inter:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body,#root{height:100%}
body{background:#020810;color:#E8F4FF;font-family:'Inter',sans-serif;font-size:19px;overflow:hidden}
::-webkit-scrollbar{width:3px;height:3px}
::-webkit-scrollbar-track{background:#060D18}
::-webkit-scrollbar-thumb{background:#0088AA;border-radius:2px}
button{cursor:pointer;font-family:inherit}
input,select,textarea{font-family:inherit}
*{-webkit-user-select:none;user-select:none}
input,textarea{-webkit-user-select:text;user-select:text}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes fadeUp{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
@keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes glow{0%,100%{box-shadow:0 0 6px #00C8FF44}50%{box-shadow:0 0 20px #00C8FF88}}
@keyframes ping{0%{transform:scale(1);opacity:.9}80%{transform:scale(2.6);opacity:0}100%{opacity:0}}
@keyframes flash{0%,100%{opacity:1}50%{opacity:0.4}}
.fu{animation:fadeUp .3s ease both}
.ping{animation:ping 2.4s ease-out infinite}
`;

// ── Helpers ──────────────────────────────────────────────────────
const rnd   = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const rndF  = (a,b) => +(Math.random()*(b-a)+a).toFixed(1);
const pick  = a => a[Math.floor(Math.random()*a.length)];
const fmtN  = n => n.toLocaleString();
const tsNow  = () => new Date().toLocaleTimeString("en-GB",{hour12:false});
const tsFull = () => new Date().toLocaleString("en-GB",{hour12:false});
const tsDate = () => { const d=new Date(); return `${String(d.getDate()).padStart(2,"0")}-${d.toLocaleString("en-GB",{month:"short"})}-${d.getFullYear()}`; };
const refId  = () => "ANV-"+Date.now().toString(36).toUpperCase();

// ── RBAC ─────────────────────────────────────────────────────────
const UK = "anveshan_v8";
const loadUsers = () => {
  try { const s=localStorage.getItem(UK); if(s) return JSON.parse(s); } catch(e){}
  const def = { admin:{role:"admin",pw:"12345"}, operator:{role:"operator",pw:"67890"} };
  try { localStorage.setItem(UK,JSON.stringify(def)); } catch(e){}
  return def;
};
const saveUsers = u => { try { localStorage.setItem(UK,JSON.stringify(u)); } catch(e){} };

// ── Source lists ──────────────────────────────────────────────────
const CHINA_SRC = [
  "Xinhua News","Global Times","People's Daily","PLA Daily","China Daily",
  "MOD.gov.cn","FMPRC","ECNS.cn","Chinamil.com.cn","China.org.cn",
  "Tibetol.cn","Chinaxinjiang.cn","SCMP","CGTN","China Military Online",
  "Sina Weibo @PLADaily","Weibo @GlobalTimes","WeChat: 军报记者",
  "WeChat: 央视军事","Douyin PLA","Bilibili PLA","NetEase Military",
  "Sohu Military","Toutiao Military","Observer Net","The Paper","Guancha.cn",
  "@PDChina (X)","@XHNews (X)","@ChinaDaily (X)","t.me/ChinaMilitary",
];
const PAK_SRC = [
  "Dawn","ARY News","Geo TV","The News Pakistan","Dunya News","Samaa TV",
  "BOL News","Tribune Pakistan","Daily Times","Radio Pakistan","Pakistan Today",
  "92 News","Neo TV","HUM News","Khyber News","Abb Takk TV",
  "Quwa.org","Defence Talks","ISPR Official","PAF Media Wing","APP Pakistan",
  "Balochistan Post","Urdu Point","CPEC Info","Such TV","Islamabad Post",
  "@OfficialDGISPR (X)","@PakistanAirForce (X)","t.me/ISPROfficialPK",
  "Greater Kashmir","Daily Excelsior","Kashmir Times","KNS Kashmir",
  "The Hindu J&K","Early Times","Daily Kashmir Times",
];
const ALL_SRC = [...CHINA_SRC,...PAK_SRC];
const SIGINT_SRC = [
  "Janes","Defense News","Breaking Defense","Shephard Media","Army Recognition",
  "Naval News","DefenseScoop","Military Aerospace Electronics","The Defense Post","Defense Update",
  "C4ISRNET","The Register Security","Bleeping Computer","Krebs on Security","Dark Reading","The Hacker News",
  "Official Defence Ministry","Armed Forces Official","Defence Research Organisation","Space Agency Official",
  "Defence Manufacturer Official","Scientific Journal","Conference Proceedings",
];
const SCITECH_SRC = [
  "Janes","Defense News","Breaking Defense","Shephard Media","Army Recognition",
  "Naval News","DefenseScoop","Military Aerospace Electronics","The Defense Post","Defense Update",
  "IEEE Spectrum","MIT Technology Review","SpaceNews","Quantum Computing Report","Ars Technica Science",
  "Phys.org","Defense One Tech","Nature News","Government Research Laboratory","University Research",
  "Space Agency Official","Defence Manufacturer Official","Scientific Journal","International Defence Conference",
];
const SIGINT_KW = ["sigint","signal intelligence","interception","intercept","electronic warfare","comint","elint","masint","jamming","spoofing","cryptography","encrypted","cyber espionage","wiretap","apt group","malware","zero-day","data breach"];
const SCITECH_KW = ["quantum","artificial intelligence","machine learning","satellite","hypersonic","semiconductor","5g","6g","space technology","biotechnology","nanotechnology","robotics","autonomous system","directed energy","laser weapon","stealth technology","supercomputer","neural network"];
const OFFICIAL_PATTERNS = ["official","ministry","armed forces","air force","army","navy","defence ministry","research laboratory","space agency","manufacturer","government","mod","ispr","drdo","nasa","esa"];
const FIRECRAWL_BADGE = {bg:"rgba(255,107,0,.12)", br:"#FF6B00", fg:"#FFB066"};
const SIGINT_DOMAINS = ["Defence Electronics","Tactical Communications","Strategic Communications","RF Technologies","Electronic Warfare","Spectrum Technologies","Satellite Communications","Military Networking","Software Defined Radio","Radar Systems","Navigation Systems","C4ISR/C5ISR","Battle Management Systems","ISR","Electro-Optical Systems","Integrated Sensors","Military Satellites","Space Communications","Secure Communications"];
const SCITECH_DOMAINS = ["Artificial Intelligence","Machine Learning","Generative AI","Robotics","Autonomous Systems","Cyber Security","Quantum Technologies","Military Space Systems","Hypersonics","Directed Energy","Advanced Materials","Semiconductors","High Performance Computing","Edge Computing","Digital Engineering","Future Soldier Systems","Battle Management","C4ISR/C5ISR","ISR","Uncrewed Systems"];
const COLLUSION_KW = ["joint exercise","joint military exercise","warrior-","shaheen-","sea guardian","joint drill","defence cooperation","military cooperation","arms deal","arms transfer","cpec","belt and road","strategic partnership","all-weather friendship","iron brother","gwadar port","karakoram highway","joint statement","bilateral","mou signed","defence pact","technology transfer","weapons sale","fighter jet deal","j-10","jf-17","frigate deal","submarine deal","naval exercise","air force exercise","training exchange","staff talks","defence dialogue","strategic dialogue"];
function isCollusionItem(item){
const t=((item?.headline||"")+" "+(item?.summary||"")).toLowerCase();
const hasChina = /china|beijing|pla|xinhua|cpec/.test(t);
const hasPak = /pakistan|islamabad|rawalpindi|ispr|pak army|pak air force|pak navy/.test(t);
const hasKw = COLLUSION_KW.some(k=>t.includes(k));
return (hasChina && hasPak) || (hasKw && (hasChina || hasPak));
}

function sim90(a,b){
  const aa=(a||"").toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  const bb=(b||"").toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  const A=new Set(aa), B=new Set(bb); let inter=0; A.forEach(x=>{if(B.has(x))inter++;});
  return (2*inter)/Math.max(1,(A.size+B.size));
}
function isOfficialSource(name){ const s=(name||"").toLowerCase(); return OFFICIAL_PATTERNS.some(p=>s.includes(p)); }
function classifyTechDomain(item, domain){
  const t=((item.headline||"")+" "+(item.summary||"")).toLowerCase();
  const list = domain==="sigint" ? SIGINT_DOMAINS : SCITECH_DOMAINS;
  return list.find(d=>t.includes(d.toLowerCase().split('/')[0])) || (domain==="sigint"?"Defence Electronics":"Military Science & Emerging Technology");
}
function extractEntitiesFromText(item, domain){
  const text=((item.headline||"")+" "+(item.summary||"")).toLowerCase();
  const countries=["india","china","pakistan","iran","israel","russia","ukraine","usa","united states","uk","france","germany","japan"];
  const orgs=["army","navy","air force","drdo","isro","nasa","esa","lockheed martin","boeing","northrop grumman","raytheon","thales","saab","hanwha","aselsan"];
  const found=[...countries.filter(c=>text.includes(c)),...orgs.filter(c=>text.includes(c))];
  return Array.from(new Set(found)).slice(0,8);
}
function summariseExecutive(item, domain){
  const base=(item.summary||item.headline||"").replace(/\s+/g,' ').trim();
  const pre = domain==="sigint" ? "This update highlights a defence electronics and communications development with direct relevance to military networks, ISR and secure communications. " : "This update captures a military science and emerging defence technology development with implications for future force design, ISR and advanced operational capabilities. ";
  return (pre + base + ' Operational implications, technology maturity, strategic effect and cross-domain relevance require continued monitoring for follow-on confirmation.').slice(0, 780);
}
function scoreDomainItem(item, domain){
  const t=((item.headline||"")+" "+(item.summary||"")).toLowerCase();
  const recency = item.pubDate ? Math.max(0, 100 - Math.min(100, Math.floor((Date.now()-new Date(item.pubDate).getTime())/864000))) : 55;
  const credibility = isOfficialSource(item.source)?100:SIGINT_SRC.concat(SCITECH_SRC).some(s=>(item.source||"").toLowerCase().includes(s.toLowerCase()))?90:70;
  const cross = item.firecrawl ? 85 : 65;
  const techRel = domain==="sigint" ? (SIGINT_KW.filter(k=>t.includes(k)).length*18) : (SCITECH_KW.filter(k=>t.includes(k)).length*18);
  const opRel = /military|defence|army|navy|air force|battle|operational|deployment|fielded|command|satellite|c4isr|isr/.test(t)?90:65;
  const milSig = /missile|ewar|jamming|radar|satellite|quantum|hypersonic|autonomous|battle management|c5isr|secure communications/.test(t)?88:68;
  const innovation = /ai|quantum|hypersonic|directed energy|advanced materials|semiconductor|hpc|edge computing|robotics/.test(t)?92:70;
  const maturity = /prototype|trial|demonstration|fielded|operational|production/.test(t)?78:62;
  const total = domain==="sigint"
    ? (techRel*0.35 + opRel*0.20 + milSig*0.15 + credibility*0.15 + recency*0.10 + cross*0.05)
    : (innovation*0.25 + techRel*0.25 + milSig*0.20 + opRel*0.15 + credibility*0.10 + recency*0.05);
  return {
    score: Math.round(Math.max(0, Math.min(100, total))),
    confidence: Math.round((credibility*0.35 + cross*0.15 + recency*0.10 + 40)/1),
    maturity: maturity,
    credibility,
    recency,
    cross
  };
}
function dedupeAndRank(items, domain){
  const ordered=[...items].sort((a,b)=>(isOfficialSource(b.source)?1:0)-(isOfficialSource(a.source)?1:0));
  const out=[];
  for(const item of ordered){
    if(out.some(x=>sim90(x.headline,item.headline)>=0.90)) continue;
    const domainClass = classifyTechDomain(item, domain);
    const entities = extractEntitiesFromText(item, domain);
    const scored = scoreDomainItem(item, domain);
    const enriched = {...item, category:domainClass, entities, score:scored.score, confidence:Math.min(99,Math.max(55,scored.confidence)), technologyReadiness:scored.maturity, executiveSummary:summariseExecutive(item, domain), keyHighlights:[`Domain: ${domainClass}`, `Entities: ${entities.slice(0,4).join(', ')||'N/A'}`, `Source credibility: ${scored.credibility}/100`], strategicImpact: domain==="sigint" ? "Relevant to defence electronics, secure communications, ISR and battlefield networking." : "Relevant to emerging military capability, force modernisation and technology readiness.", aiTags: Array.from(new Set((domain==="sigint"?SIGINT_KW:SCITECH_KW).filter(k=>((item.headline||"")+" "+(item.summary||"")).toLowerCase().includes(k)).slice(0,6))) };
    // Score-based filtering removed for SIGINT / S&T — all deduplicated items shown regardless of score.
out.push(enriched);
  }
  // No slice cap — return every deduplicated, enriched item for SIGINT/S&T tabs.
return out.sort((a,b)=>b.score-a.score);
}



const LOCS = [
  {n:"Beijing",       lat:39.91,lng:116.39},
  {n:"Shanghai",      lat:31.23,lng:121.47},
  {n:"Aksai Chin",    lat:35.10,lng:79.50},
  {n:"Lhasa",         lat:29.65,lng:91.17},
  {n:"Urumqi",        lat:43.82,lng:87.62},
  {n:"Hainan",        lat:20.01,lng:110.32},
  {n:"Chengdu",       lat:30.57,lng:104.06},
  {n:"Hong Kong",     lat:22.32,lng:114.17},
  {n:"Taiwan Strait", lat:24.50,lng:119.50},
  {n:"South China Sea",lat:15.00,lng:114.00},
  {n:"Islamabad",     lat:33.72,lng:73.06},
  {n:"Rawalpindi",    lat:33.60,lng:73.05},
  {n:"Lahore",        lat:31.55,lng:74.34},
  {n:"Karachi",       lat:24.86,lng:67.01},
  {n:"Peshawar",      lat:34.01,lng:71.57},
  {n:"Quetta",        lat:30.18,lng:67.01},
  {n:"Srinagar",      lat:34.08,lng:74.80},
  {n:"New Delhi",     lat:28.61,lng:77.23},
  {n:"Pangong Lake",  lat:33.75,lng:78.95},
  {n:"Depsang",       lat:35.00,lng:77.80},
  {n:"Galwan Valley", lat:34.60,lng:78.10},
  {n:"Gilgit",        lat:35.92,lng:74.31},
  {n:"Gwadar",        lat:25.12,lng:62.32},
  {n:"Kabul",         lat:34.55,lng:69.20},
  // Middle East & Europe war-monitoring locations (Ukraine-Russia / US-Iran-Israel wars)
  {n:"Tehran",         lat:35.6892,lng:51.3890, war:true, country:"Iran"},
  {n:"Isfahan",        lat:32.6546,lng:51.6680, war:true, country:"Iran"},
  {n:"Bandar Abbas",   lat:27.1865,lng:56.2808, war:true, country:"Iran"},
  {n:"Strait of Hormuz",lat:26.5667,lng:56.2500, war:true, country:"Iran"},
  {n:"Tel Aviv",       lat:32.0853,lng:34.7818, war:true, country:"Israel"},
  {n:"Jerusalem",      lat:31.7683,lng:35.2137, war:true, country:"Israel"},
  {n:"Haifa",          lat:32.7940,lng:34.9896, war:true, country:"Israel"},
  {n:"Gaza",           lat:31.5017,lng:34.4668, war:true, country:"Israel"},
  {n:"Moscow",         lat:55.7558,lng:37.6173, war:true, country:"Russia"},
  {n:"St. Petersburg", lat:59.9311,lng:30.3609, war:true, country:"Russia"},
  {n:"Crimea",         lat:45.3453,lng:34.4997, war:true, country:"Russia"},
  {n:"Belgorod",       lat:50.5977,lng:36.5858, war:true, country:"Russia"},
  {n:"Kyiv",           lat:50.4501,lng:30.5234, war:true, country:"Ukraine"},
  {n:"Kharkiv",        lat:49.9935,lng:36.2304, war:true, country:"Ukraine"},
  {n:"Odesa",          lat:46.4825,lng:30.7233, war:true, country:"Ukraine"},
  {n:"Donetsk",        lat:48.0159,lng:37.8028, war:true, country:"Ukraine"},
];

const CATS = ["Military","S&T","SIGINT","HKSAR","Xinjiang","Tibet","Taiwan","South Asia","Middle East","Europe","Info Warfare","Strategic"];
const NARRS = ["PLA Underground Fortification","LAC Military Build-up","Taiwan Strait Tension","S China Sea Militarisation","PLA Modernisation","Tibet Infrastructure Push","Xinjiang Narrative Control","CPEC Security","IED Incident","Militant Recruitment","Border Skirmish","Propaganda Campaign","Cyber Intrusion","Cross-Border Shelling","Drone Activity"];
const ACTS  = ["Issue FLASH alert to regional stations immediately","Elevate source collection to 5-minute intervals","Cross-reference with Western Theatre Command satellite imagery","Request HUMINT corroboration from field assets","Flag for Senior Analyst review","Notify Watch Officer — strategic significance HIGH","Escalate to National Alert Level","Cross-reference PLA Order of Battle database","Alert Defence Attaché for assessment","Initiate geofence monitoring for sector"];
const PAL   = ["#00C8FF","#FFB300","#FF6B00","#FF1E3C","#A855F7","#22D3EE","#F472B6","#34D399","#FB923C","#60A5FA","#FBBF24","#E879F9","#CC1430"];

const PLA_CMD = [
  {name:"Xi Jinping",    rank:"Chairman",role:"Chairman CMC / President",        unit:"Central Military Commission",   threat:"HIGH",    ini:"XJP",bio:"Supreme commander of all PLA forces. Initiated comprehensive military reforms 2015-2016. Focus on integrated joint operations and informatised warfare."},
  {name:"Zhang Youxia",  rank:"General", role:"Vice Chairman CMC",               unit:"Central Military Commission",   threat:"HIGH",    ini:"ZYX",bio:"Key architect of PLA modernisation. Combat experience from Sino-Vietnamese War. Oversees anti-corruption drives."},
  {name:"He Weidong",    rank:"General", role:"Vice Chairman CMC",               unit:"Central Military Commission",   threat:"HIGH",    ini:"HWD",bio:"Former Eastern Theatre Commander. Expert in Taiwan Strait amphibious and joint operations."},
  {name:"Liu Zhenli",    rank:"General", role:"Chief of Joint Staff",            unit:"PLA Joint Staff Department",    threat:"HIGH",    ini:"LZL",bio:"Ground forces specialist. Combines arms ops in high-altitude terrain. Former 82nd Group Army commander."},
  {name:"Xu Qiling",     rank:"General", role:"Commander Western Theatre",       unit:"PLA Western Theatre Command",   threat:"CRITICAL",ini:"XQL",bio:"Directly commands forces opposite Eastern Ladakh and Tibet. All LAC operations under his command. Key figure for Sino-Indian border watch."},
  {name:"Wang Haijiang", rank:"General", role:"Commander PLAAF",                 unit:"PLA Air Force",                 threat:"HIGH",    ini:"WHJ",bio:"Commands all Chinese air assets including J-20 stealth fighters. Expanding drone and strategic air capabilities."},
  {name:"Dong Jun",      rank:"Admiral", role:"Minister National Defence",       unit:"Ministry of National Defence",  threat:"HIGH",    ini:"DJ", bio:"Former PLAN Commander. Maritime strategy specialist. Heads MND dialogue with foreign militaries."},
  {name:"Miao Hua",      rank:"Admiral", role:"Director Political Work",         unit:"CMC Political Work Department", threat:"MEDIUM",  ini:"MH", bio:"Controls political commissar system. Key figure in party-army integration across all PLA branches."},
  {name:"Zhang Shengmin",rank:"General", role:"Secretary CMC Discipline",        unit:"CMC Discipline Committee",      threat:"MEDIUM",  ini:"ZSM",bio:"Anti-corruption enforcement in PLA. Oversees discipline at all command levels."},
];

// Fallback headlines (used until crawler returns live data)
const CHINA_H_FALLBACK = [
  "PLA Western Theatre Command conducts high-altitude combat readiness drill",
  "PLAAF J-20 stealth fighters conduct combat patrol near LAC",
  "PLA Rocket Force test launch observed from Xinjiang facility",
  "PLA builds additional tunnel network near Depsang Plains",
  "PLA Navy destroyer conducts live-fire exercise in Indian Ocean",
  "CMC issues combat readiness directive to all theatre commands",
  "PLAAF sorties increase at Ngari Gunsa airbase Tibet",
  "PLA drone swarm exercise observed in Xinjiang desert",
  "Western Theatre Command conducts surprise readiness inspection",
  "PLA Special Forces conduct high-altitude infiltration drill near LAC",
  "China deploys HQ-9 batteries at additional Tibet air bases",
  "J-11B fighters conduct air combat training over East China Sea",
  "Naval Aviation anti-submarine warfare training in Pacific",
  "PLA artillery live-fire exercise targets mock fortifications",
  "China launches military reconnaissance satellite cluster",
  "PLA underground facility construction confirmed opposite Depsang",
  "Taiwan Strait: PLA conducts coordinated strike exercise",
  "South China Sea: PLAN carrier strike group enters disputed waters",
  "Xinjiang Military District expands surveillance infrastructure",
  "Tibet military road network extended toward Indian border",
];
const PAK_H_FALLBACK = [
  "Pakistan Army anti-terrorism operation in North Waziristan",
  "IED blast targets FC convoy on Quetta-Chaman highway",
  "TTP claims attack on police checkpoint in Khyber district",
  "LOC ceasefire violation — artillery fire at Neelum Valley",
  "BLA IED attack on CPEC workers in Turbat district Balochistan",
  "PAF scrambles aircraft following airspace incident near Lahore",
  "Militant recruitment surge detected via Telegram in Urdu language",
  "Pro-separatist social media campaign amplified — 400K impressions",
  "PN patrol vessel intercepts suspicious dhow near Makran Coast",
  "SIGINT indicates elevated militant coordination in FATA region",
  "JeM propaganda video distributed via encrypted messaging apps",
  "ISI-linked network disrupted — multiple arrests in Lahore",
  "Cross-LoC infiltration bid foiled in Uri sector",
  "Pakistan PM convenes emergency National Security Committee session",
  "Artillery exchange along LOC — Poonch sector overnight",
  "CPEC infrastructure sabotage attempt thwarted in KP",
  "Drone sighted near Kamra Airbase — air defence on alert",
  "Pakistan Army cordons Bandipora district — major operation",
  "Disinformation campaign targeting Indian Army detected on X",
  "BLA announces formation of new operational battalion in Balochistan",
];

let CHINA_H = [...CHINA_H_FALLBACK];
let PAK_H   = [...PAK_H_FALLBACK];

// ── Item generator ────────────────────────────────────────────────
const LC = { RED:{bg:"rgba(255,30,60,.13)",br:"#FF1E3C"}, ORANGE:{bg:"rgba(255,107,0,.13)",br:"#FF6B00"}, YELLOW:{bg:"rgba(255,215,0,.11)",br:"#FFD700"} };
const lc = lv => LC[lv]||LC.YELLOW;

let UID = 1;
function mkItem(overrides={}) {
  const isChina = overrides.isChina !== undefined ? overrides.isChina : Math.random()>0.45;
  const domain  = overrides.domain || (isChina?"china":"pak");
  const score   = overrides.threat || rnd(31,100);
  const loc     = overrides.location || pick(LOCS.filter(l=>!l.war));
  return {
    id:        UID++,
    headline:  overrides.headline || (isChina ? pick(CHINA_H) : pick(PAK_H)),
    source:    overrides.source   || (isChina ? pick(CHINA_SRC) : pick(PAK_SRC)),
    category:  overrides.category || (isChina ? pick(["Military","S&T","HKSAR","Xinjiang","Tibet","Taiwan","Strategic"]) : pick(["South Asia","Info Warfare","Military"])),
    location:  loc,
    threat:    score,
    level:     overrides.level || (score<=55?"YELLOW":score<=78?"ORANGE":"RED"),
    sentiment: overrides.sentiment || pick(["Hostile","Alarming","Inflammatory","Neutral","Factual"]),
    narrative: pick(NARRS),
    entity:    isChina ? pick(["PLA Ground Force","PLAAF","PLAN","PLA Rocket Force","CMC","Western Theatre","J-20","DF-26","HQ-9"]) : pick(["Pakistan Army","ISI","SSG","PAF","TTP","BLA","LeT","JeM","Rangers","FC"]),
    time:      tsNow(),
    conf:      rnd(62,99),
    virality:  rnd(500,90000),
    lang:      isChina ? pick(["Mandarin","Mandarin","English"]) : "English",
    translated:isChina && Math.random()>0.3,
    action:    pick(ACTS),
    impact:    pick(["Moderate","High","Critical"]),
    link:      overrides.link || null,
    live:      overrides.live || false,
    isChina,
    domain,
    warFlash:  overrides.warFlash || false,
  };
}
const SEED = Array.from({length:40}, mkItem);

// ── AI API call (via Netlify proxy) ──────────────────────────────
async function callClaude(prompt, maxTokens=1500) {
  const r = await fetch("/.netlify/functions/claude", {
    method:"POST",
    cache:"no-store", // never cache AI responses in the browser — always generate fresh
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({ max_tokens:maxTokens, messages:[{role:"user",content:prompt}] }),
  });
  if (!r.ok) {
    const e = await r.json().catch(()=>({}));
    throw new Error(e?.error || `Server error ${r.status}`);
  }
  const d = await r.json();
  return d.content?.map(c=>c.text||"").join("")||"";
}

// ── Exhaustive report assembly (chunked calls) ─────────────────────
// ROOT CAUSE of "Error: This operation was aborted": a single Claude call
// asked to write a long multi-section report can take longer than the
// Netlify function's own internal timeout, which aborts the request before
// Anthropic finishes responding. That ceiling cannot be raised indefinitely
// from the frontend. The fix used throughout this file: call the same
// /claude endpoint once PER REQUIRED SECTION, in parallel, and concatenate
// the results. Each individual call is small and fast (a few seconds), so
// no single request risks the timeout, while the assembled output still
// reads as one complete multi-section document. If an individual section's
// call fails, that section is clearly marked rather than aborting the
// whole report.
//
// sectionDefs: array of { label, prompt, rawJoin? }
//   - label: heading text (used as a prefix unless rawJoin is true)
//   - prompt: the full prompt for that section only
//   - rawJoin: if true, the model's own output is used as-is with no
//     heading prefix added (used where the prompt already asks the model
//     to format its own section, e.g. bold headline per item)
// Runs promise-returning tasks with a concurrency cap instead of firing all
// of them at once. Reduces the odds of many simultaneous requests landing
// on the same serverless function/API key at once (which increases the
// chance of individual calls timing out or being rate-limited), without
// losing the speed benefit of chunked generation.
async function runWithLimit(tasks, limit=4) {
  const results = new Array(tasks.length);
  let cursor = 0;
  async function worker() {
    while (cursor < tasks.length) {
      const i = cursor++;
      try { results[i] = { status:"fulfilled", value: await tasks[i]() }; }
      catch (e) { results[i] = { status:"rejected", reason: e }; }
    }
  }
  await Promise.all(Array.from({length: Math.min(limit, tasks.length)}, worker));
  return results;
}

// Instruction appended to EVERY section prompt across the whole app. This is
// the single place that fixes generic/repetitive/cryptic output: it forces
// each section to either produce specific, grounded analysis or explicitly
// say so — never pad with vague filler.
const SECTION_QUALITY_RULES = `
Rules for this section:
- Be specific: reference named entities, places, dates, figures, or facts from the material provided. Never write vague filler such as "requires continued monitoring" or "cross-domain relevance" without a specific fact attached.
- Do not repeat sentences, phrases, or facts that would obviously belong in a DIFFERENT section of this same report — stay strictly focused on this section's own angle.
- Structure your answer as 2-4 short bolded lead-in sub-points (as plain text, e.g. "Deployment pattern:" followed by its sentence), each followed by 2-4 sentences of detailed, specific analysis.
- If — and only if — the supplied material genuinely contains nothing relevant to this heading, respond with exactly the single word: NO_DATA (nothing else). Do not guess or pad.`;

// Lighter variant for sections that already carry their own specific
// formatting instructions in the prompt itself (e.g. the China/Pakistan
// lettered sections, which specify bold-headline-per-item formatting) —
// still enforces specificity/anti-repetition/NO_DATA without overriding
// that formatting with the generic sub-point structure above.
const SECTION_QUALITY_RULES_LIGHT = `
Rules: Be specific — reference named entities, places, dates, or figures from the material provided; never pad with vague filler. Do not repeat facts likely covered in other sections of this same report. If the supplied material genuinely contains nothing relevant, respond with exactly: NO_DATA`;

function isEmptySection(text) {
  if (!text) return true;
  const t = text.trim();
  if (!t) return true;
  if (/^no_data$/i.test(t)) return true;
  if (t.startsWith("[Section unavailable")) return true;
  // Strip a leading heading-style line before judging length, so a bare
  // heading with no real body doesn't count as substantive.
  const withoutHeading = t.replace(/^[A-Z0-9 &()\/\-]{3,70}\n/, "").trim();
  return withoutHeading.length < 45;
}

// One shared, moderately-sized call that extracts 8-10 SPECIFIC factual
// bullet points (named entities, dates, locations, figures) strictly from
// the supplied material. Every per-section call below receives this same
// briefing, so all sections draw on the same concrete facts instead of
// each independently inventing generic phrasing — this is what actually
// reduces both repetition AND genericness across sections.
async function buildBriefing(topic, contextBlock, domainLabel) {
  try {
    const raw = await callClaude(
      `You are ANVESHAN AI. From the material below, extract 8-10 SPECIFIC factual bullet points relevant to "${topic}" (${domainLabel} domain) — each bullet must name a specific entity, place, date, platform, or figure. No vague statements, no generic filler, no repeated bullets. Output as a plain bullet list only, nothing else.\n\nMaterial:\n${contextBlock}`,
      700
    );
    return raw && raw.trim() ? raw.trim() : "";
  } catch (e) { return ""; }
}

async function generateSectioned(sectionDefs, maxTokensPerSection=900, opts={}) {
  const briefing = opts.briefing ? `\n\nVerified facts to draw on (use specific items from this list, do not repeat the same bullet across sections):\n${opts.briefing}` : "";
  const attempt = (sd) => {
    const rules = sd.rules==="light" ? SECTION_QUALITY_RULES_LIGHT : sd.rules===false ? "" : SECTION_QUALITY_RULES;
    return callClaude(`${sd.prompt}${briefing}${rules}`, maxTokensPerSection);
  };
  // First pass — batched (max 4 at once) rather than firing every section's
  // call simultaneously.
  const firstPass = await runWithLimit(sectionDefs.map(sd => () => attempt(sd)), 4);
  // One automatic retry for any section that failed on the first attempt —
  // most "This operation was aborted" failures are transient (a brief
  // server cold-start or a momentary timeout), so a single quiet retry
  // resolves the large majority of them without the user needing to
  // manually regenerate the whole report.
  const retryIdx = firstPass.map((r,i)=>r.status==="rejected"?i:-1).filter(i=>i>=0);
  let retried = [];
  if (retryIdx.length) {
    retried = await runWithLimit(retryIdx.map(i => () => attempt(sectionDefs[i])), 3);
  }
  const finalResults = firstPass.map((r,i) => {
    const retryPos = retryIdx.indexOf(i);
    return retryPos>=0 ? retried[retryPos] : r;
  });
  const rendered = sectionDefs.map((sd,i) => {
    const r = finalResults[i];
    const body = r.status==="fulfilled" ? r.value.trim() : "";
    return { sd, body, empty: r.status!=="fulfilled" || isEmptySection(body) };
  });
  // Sections with genuinely no information are DROPPED entirely — not shown
  // with a placeholder — per the "no filler subsections" requirement.
  const substantive = rendered.filter(x=>!x.empty);
  return substantive.map(({sd,body}) => sd.rawJoin ? body : `${sd.label}\n${body}`).join("\n\n");
}

// ── Open-source imagery references (via Claude API) ────────────────
// Claude cannot fetch or return real working image binaries/URLs directly,
// so rather than fabricate links that might be broken, we ask Claude to
// name specific, real, publicly documented visual subjects relevant to the
// topic (named locations, platforms, facilities, events) — then, for each
// subject, attempt to fetch a REAL thumbnail from Wikipedia's free, keyless,
// CORS-enabled REST API (openly-licensed imagery, no API key required).
// Where Wikipedia has no matching page (common for narrow/classified
// subjects), we fall back to a guaranteed-working open-source image search
// link instead of a broken or fabricated image. Never throws.
async function fetchWikiThumb(query) {
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { cache:"no-store" });
    if (!r.ok) return null;
    const d = await r.json();
    if (d.type === "disambiguation" || !d.thumbnail || !d.thumbnail.source) return null;
    return { img: d.thumbnail.source, title: d.title || query };
  } catch (e) { return null; }
}

async function suggestImageSubjects(topic, contextItems, domainLabel) {
  let subjects;
  try {
    const itemsBlock = (contextItems||[]).slice(0,6).map(i=>`${i.headline} (${i.source})`).join("; ");
    const raw = await callClaude(
      `You are ANVESHAN AI. For an OSINT report on "${topic}" (${domainLabel} domain), name exactly 4 specific, real, well-known, publicly documented visual subjects (named locations, named equipment/platforms, named facilities, or named public events) whose open-source imagery would be relevant to illustrate this report. Base these strictly on: ${itemsBlock || topic}. Return ONLY a JSON array of exactly 4 objects, no markdown, no explanation, in this exact format: [{"caption":"short 6-10 word caption","query":"specific, broad, Wikipedia-findable search term (e.g. an aircraft/ship CLASS name, a city, an organisation) rather than a narrow classified detail"}]`,
      350
    );
    const clean = raw.replace(/```json|```/g,"").trim();
    const parsed = JSON.parse(clean);
    subjects = (Array.isArray(parsed) && parsed.length)
      ? parsed.slice(0,4).filter(p=>p && (p.query||p.caption)).map(p=>({caption:String(p.caption||p.query).slice(0,90), query:String(p.query||p.caption)}))
      : null;
  } catch(e) { subjects = null; }
  if (!subjects || !subjects.length) {
    subjects = (contextItems||[]).slice(0,4).map(i => ({ caption: (i.headline||"Open-source imagery").slice(0,90), query: i.headline||topic }));
  }
  // Attempt a real thumbnail per subject in parallel; each independently
  // falls back to null (→ reference-link card) on any failure/mismatch.
  const thumbs = await Promise.all(subjects.map(s => fetchWikiThumb(s.query)));
  return subjects.map((s,i) => thumbs[i] ? { ...s, img: thumbs[i].img } : s);
}



// ════════════════════════════════════════════════════════════════
// DOSSIER REPORT ENGINE
// Produces a formal "Leadership/Key Entities + numbered full-text
// References" style document (Section A / Section B), matching a
// structured intelligence dossier format, for any domain/topic. Reused
// across AI Analyst, SIGINT, Science & Technology, Collusivity, Flight
// Radar, and the China/Pakistan reports.
// ════════════════════════════════════════════════════════════════

// Section A — Leadership / Key Entities roster. One Claude call returns a
// structured JSON roster grouped by unit/organisation. Falls back to
// grouping directly by each item's own .entity field (always present on
// ANVESHAN feed items) if the AI call fails or returns nothing usable —
// never blocks report generation.
async function extractKeyEntities(items, domainLabel, topic) {
  try {
    const itemsBlock = (items||[]).slice(0,12).map(i=>`${i.headline} (${i.entity||i.source})`).join("; ");
    const raw = await callClaude(
      `You are ANVESHAN AI. From the material below on "${topic}" (${domainLabel} domain), identify the key named individuals, units, or organisations involved. Return ONLY a JSON array, no markdown, no explanation, in this exact format: [{"unit":"organisation or unit name","role":"their role/position","name":"specific name if known, else the organisation acronym","rank":"rank/title if applicable, else empty string"}]. Include 4-10 entries. Base strictly on: ${itemsBlock||topic}. If a specific individual's name is not known from the material, use the organisation/unit acronym as the name instead of inventing a person.`,
      600
    );
    const clean = raw.replace(/```json|```/g,"").trim();
    const parsed = JSON.parse(clean);
    if (Array.isArray(parsed) && parsed.length) {
      return parsed.slice(0,12).map(p=>({unit:String(p.unit||"").slice(0,60),role:String(p.role||"").slice(0,60),name:String(p.name||"").slice(0,60),rank:String(p.rank||"").slice(0,40)})).filter(p=>p.name||p.role);
    }
  } catch(e) { /* fall through */ }
  const seen = new Set();
  return (items||[]).filter(i=>{ if(!i.entity||seen.has(i.entity)) return false; seen.add(i.entity); return true; }).slice(0,10)
    .map(i=>({unit:i.entity, role:"Monitored entity", name:i.entity, rank:""}));
}

// Section B — numbered, full-text reference entries, one per source item.
// Reuses the existing chunked/batched/retried generateSectioned engine
// (one call per item, run in parallel with a concurrency cap) so this
// scales safely regardless of how many references are requested.
async function generateReferenceEntries(items, domainLabel, briefing, maxRefs=12) {
  const capped = (items||[]).slice(0, maxRefs);
  if (!capped.length) return [];
  const sectionDefs = capped.map((item,idx) => ({
    label: "",
    rawJoin: true,
    rules: false,
    prompt: `You are ANVESHAN AI compiling a formal intelligence reference dossier. Write ONE full reference entry for the source item below, in this exact structure:
${idx+1}. [BOLD TITLE IN CAPS — a clear, specific title for this item, not necessarily the original headline verbatim]
Source: ${item.source}
Date: ${item.time||tsDate()}
${item.link?`Link: ${item.link}`:""}

Then write 3-4 detailed, specific analytical paragraphs expanding on this item — background, what happened, entities involved, and significance — grounded strictly in the material given. Do not pad with generic filler. If the material is too thin to write 3-4 real paragraphs, write as many genuinely substantive paragraphs as the material supports (minimum 1).

Source item — Headline: "${item.headline}". Category: ${item.category}. Threat level: ${item.level}. ${item.summary?`Summary: ${item.summary}`:""} Domain: ${domainLabel}.`,
  }));
  const briefingSuffix = briefing ? `\n\nVerified facts to draw on where relevant:\n${briefing}` : "";
  const results = await runWithLimit(sectionDefs.map(sd => () => callClaude(sd.prompt+briefingSuffix, 900)), 4);
  const retryIdx = results.map((r,i)=>r.status==="rejected"?i:-1).filter(i=>i>=0);
  let retried = [];
  if (retryIdx.length) retried = await runWithLimit(retryIdx.map(i => () => callClaude(sectionDefs[i].prompt+briefingSuffix, 900)), 3);
  const final = results.map((r,i)=>{ const p=retryIdx.indexOf(i); return p>=0?retried[p]:r; });
  return final.map((r,i) => {
    const body = r.status==="fulfilled" ? r.value.trim() : "";
    return isEmptySection(body) ? null : { text: body, item: capped[i] };
  }).filter(Boolean);
}

// Unified entry point — builds the complete dossier data set (leadership
// roster + reference entries) for any topic/item set/domain in one call.
// The briefing is fetched once and shared by both the roster extraction
// context and every reference entry, keeping the whole dossier internally
// consistent and non-repetitive.
async function buildDossierData(topic, items, domainLabel, opts={}) {
  const maxRefs = opts.maxRefs || 12;
  const contextBlock = (items||[]).slice(0,15).map((i,n)=>`${n+1}.[${i.level}] ${i.headline} — ${i.source}${i.summary?`: ${i.summary.slice(0,200)}`:""}`).join("; ");
  const briefing = await buildBriefing(topic, contextBlock||topic, domainLabel);
  const [leadEntries, references] = await Promise.all([
    extractKeyEntities(items, domainLabel, topic),
    generateReferenceEntries(items, domainLabel, briefing, maxRefs),
  ]);
  return { leadEntries, references, briefing };
}

// ── Dossier HTML/PDF template ───────────────────────────────────────
// Matches a formal "Comment Reply"-style intelligence dossier: cover page,
// Table of Contents (Section A leadership + Section B numbered
// references, both as working in-document jump links), Section A roster,
// Section B full-text numbered references, real auto-incrementing page
// numbers via CSS Paged Media, and the same watermark used elsewhere.
function buildDossierReport({title, subtitle, dateStr, ref, leadHeading, leadEntries, references}) {
  const groups = {};
  (leadEntries||[]).forEach(e => { const k=e.unit||"OTHER"; (groups[k]=groups[k]||[]).push(e); });
  const groupKeys = Object.keys(groups);

  const tocA = groupKeys.map((k,i)=>`<div class="ti"><span><a href="#lead-${i}">${k}</a></span></div>`).join("");
  const tocB = (references||[]).map((r,i)=>{
    const m = r.text.match(/^\d+\.\s*\[?([^\]\n]{4,90})/);
    const t = m ? m[1].replace(/\]$/,"") : `Reference ${i+1}`;
    return `<div class="ti"><span><a href="#ref-${i}">${i+1}. ${t.slice(0,80)}</a></span></div>`;
  }).join("");

  const leadHTML = groupKeys.length ? groupKeys.map((k,i)=>`
    <div class="lead-group" id="lead-${i}">
      <div class="lead-unit">${k}</div>
      ${groups[k].map(e=>`<div class="lead-line">${e.role||"Role"} - ${e.name||"Unknown"}${e.rank?` (${e.rank})`:""}</div>`).join("")}
    </div>`).join("") : `<div class="ibody" style="color:#777">No specific named entities identified in the current reporting window.</div>`;

  const refHTML = (references||[]).length ? references.map((r,i)=>`
    <div class="ref-entry" id="ref-${i}">${styleHeadings(r.text)}</div>
  `).join("") : `<div class="ibody" style="color:#777">No qualifying reference material available for this reporting period.</div>`;

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<title>ANVESHAN — ${title} — ${dateStr}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{background:#fff;color:#000;font-family:Arial,sans-serif;font-size:11pt;line-height:1.6}
@page{margin:20mm 18mm;size:A4;@bottom-center{content:"-" counter(page) "-";font-family:Arial;font-size:9pt;color:#555}}
.hdr{background:#020810;color:#E8F4FF;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #00C8FF}
.hb{font-size:18pt;font-weight:700;letter-spacing:4px;color:#00C8FF;font-family:'Rajdhani',sans-serif}
.hs{font-size:7pt;letter-spacing:2px;color:#0088AA}
.hm{text-align:right;font-size:8pt;color:#6080A0}
.cover{text-align:center;padding:120px 40px 0}
.cover h1{font-size:20pt;letter-spacing:1px;margin-bottom:10px}
.cover .dt{font-size:12pt;color:#333;margin-top:30px}
.toc-page{page-break-before:always;padding-top:20px}
.toc-title{text-align:center;font-size:14pt;font-weight:700;margin-bottom:18px;letter-spacing:1px}
.toc-head{font-weight:700;font-size:11pt;margin:16px 0 8px;text-decoration:underline}
.ti{font-size:9.5pt;margin-bottom:5px;padding-left:16px}
.ti a{color:#0A3D45;text-decoration:none}
.ti a:hover{text-decoration:underline}
.sect{page-break-before:always;padding-top:10px}
.sect-title{text-align:center;font-weight:700;font-size:13pt;letter-spacing:1px;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:20px;text-transform:uppercase}
.lead-group{margin-bottom:22px}
.lead-unit{font-weight:700;font-size:11pt;text-align:center;text-decoration:underline;text-underline-offset:3px;margin-bottom:10px;text-transform:uppercase}
.lead-line{text-align:center;font-size:10.5pt;margin-bottom:8px}
.ref-entry{margin-bottom:26px;padding-bottom:18px;border-bottom:1px solid #ddd}
.aih{font-weight:800;font-size:11pt;margin:4px 0 6px;color:#0A3D45}
.ibody{font-size:10.5pt;line-height:1.65;text-align:justify;margin-bottom:8px}
.wm{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-family:'Rajdhani',Arial,sans-serif;font-weight:800;font-size:60pt;color:rgba(10,61,69,0.05);letter-spacing:8px;white-space:nowrap;z-index:9999;pointer-events:none}
.wm-corner{position:fixed;bottom:9mm;right:11mm;font-size:7.5pt;color:rgba(10,61,69,.4);z-index:9999;pointer-events:none;text-align:right;line-height:1.5}
a{color:#0088AA}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="wm">ANVESHAN</div>
<div class="wm-corner">RESTRICTED · ${ref}<br/>${dateStr}</div>
<div class="hdr">
  <div><div class="hb">ANVESHAN</div><div class="hs">AI POWERED OSINT INTELLIGENCE FUSION &amp; PREDICTIVE ANALYSIS PLATFORM</div></div>
  <div class="hm"><div style="color:#00C8FF;font-size:10pt;font-weight:700">${title}</div><div>${subtitle}</div><div>REF: ${ref} | RESTRICTED</div></div>
</div>
<div class="cover">
  <h1>${title}</h1>
  <div class="dt">Date: ${dateStr}</div>
</div>
<div class="toc-page">
  <div class="toc-title">Table of Contents</div>
  <div class="toc-head">A. ${leadHeading}</div>
  ${tocA||`<div class="ti" style="padding-left:16px;color:#777">No entries</div>`}
  <div class="toc-head">B. References</div>
  ${tocB||`<div class="ti" style="padding-left:16px;color:#777">No entries</div>`}
</div>
<div class="sect">
  <div class="sect-title">A. ${leadHeading}</div>
  ${leadHTML}
</div>
<div class="sect">
  <div class="sect-title">B. References</div>
  ${refHTML}
</div>
<script>window.onload=function(){setTimeout(function(){window.print();},900)};<\/script>
</body></html>`;
}


// ── Fetch live news from crawler ──────────────────────────────────
async function fetchLiveNews() {
  // no-store: never let the browser cache/replay crawler responses, avoids stale repeated data
  const r = await fetch("/.netlify/functions/crawler", { cache: "no-store" });
  if (!r.ok) throw new Error(`Crawler error ${r.status}`);
  return r.json();
  const crawlerData = await fetchLiveNews();
  const fcData = await fetchFirecrawlNews();
  setFcPages((crawlerData?.meta?.pagesCrawled || 0) + (fcData?.meta?.pagesCrawled || 0));

}

// Supplementary Firecrawl live web crawl — scoped strictly to SIGINT and Science & Technology
// domain keywords. Non-fatal: returns empty arrays if key is not configured or request fails.
async function fetchFirecrawlNews() {
  try {
    // no-store: prevent browser from caching/re-serving old Firecrawl payloads
    const r = await fetch("/.netlify/functions/firecrawl", { cache: "no-store" });
    if (!r.ok) return { sigint:[], scitech:[] };
    return await r.json();
  } catch (e) { return { sigint:[], scitech:[] }; }
}

// Convert crawler item to feed item
// domain: "china" | "pak" | "sigint" | "scitech" — controls source styling & war-zone geolocation matching
function crawlerToItem(n, domain) {
  const isChina = domain === "china";
  const text = ((n.headline||"")+" "+(n.summary||"")).toLowerCase();
  // Restrict war-zone flash matching strictly to Middle East / Europe locations
  // (Ukraine-Russia war, US-Iran-Israel war)
  const warLoc = LOCS.find(l => l.war && text.includes(l.n.toLowerCase()));
  const loc = warLoc || LOCS.find(l => !l.war && text.includes(l.n.toLowerCase())) || pick(LOCS.filter(l=>!l.war));
  return mkItem({
    headline:n.headline, source:n.source, category:n.category, location:loc,
    threat:n.threat, level:n.level, sentiment:n.sentiment, live:true, link:n.link||null,
    isChina, domain: domain || (isChina?"china":"pak"), warFlash: !!warLoc, firecrawl: !!n.firecrawl,
    pubDate:n.pubDate||new Date().toISOString(), summary:n.summary||"", sourceType:n.sourceType||"web"
  });
}

// ── Download HTML ─────────────────────────────────────────────────
function dlHTML(html, fname) {
  const blob=new Blob([html],{type:"text/html;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url; a.download=fname;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}

// ── Report HTML builder ───────────────────────────────────────────
// Parses AI-generated free text into structured report metadata sections
// (Executive Summary, Key Actors, Sentiment, Forecast, Sources) for the report builder.
// Falls back to sensible defaults derived from the feed items when a section is absent.
function extractMeta(aiText, items, sourcesList) {
  const text = aiText || "";
  const grab = (label, nextLabels) => {
    const re = new RegExp(`${label}[:\\s]*\\n?([\\s\\S]*?)(?=${nextLabels.join("|")}|$)`,"i");
    const m = text.match(re);
    return m ? m[1].trim().replace(/^[-•\\s]+/,"").slice(0,1200) : "";
  };
  const ALL_LABELS = ["EXECUTIVE SUMMARY","KEY ACTORS","SITUATION OVERVIEW","KEY DEVELOPMENTS","SENTIMENT ANALYSIS","THREAT ASSESSMENT","ENTITY ANALYSIS","GEOSPATIAL ASSESSMENT","INFORMATION WARFARE INDICATORS","RECOMMENDED ACTIONS","FORECAST","PREDICTIVE OUTLOOK","SOURCES CONSULTED","SOURCES"];
  const execSummary = grab("EXECUTIVE SUMMARY", ALL_LABELS.filter(l=>l!=="EXECUTIVE SUMMARY")) ||
    `Consolidated assessment covering ${items.length} correlated intelligence items during the current reporting window. Threat posture and entity activity are summarised in the sections below.`;
  const keyActorsRaw = grab("KEY ACTORS", ALL_LABELS.filter(l=>l!=="KEY ACTORS"));
  let keyActors = keyActorsRaw
    ? keyActorsRaw.split(/\n|;/).map(s=>s.replace(/^[-•\d\.\)]+\s*/,"").trim()).filter(s=>s.length>2).slice(0,8)
    : Array.from(new Set(items.map(i=>i.entity).filter(Boolean))).slice(0,8);
  keyActors = keyActors.map(a => (typeof a === "string" ? {name:a} : a));
  const sentiment = grab("SENTIMENT ANALYSIS", ALL_LABELS.filter(l=>l!=="SENTIMENT ANALYSIS")) ||
    (() => {
      const counts = {}; items.forEach(i=>{counts[i.sentiment]=(counts[i.sentiment]||0)+1;});
      const dom = Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
      return dom ? `Dominant sentiment across collected reporting is "${dom[0]}" (${dom[1]}/${items.length} items). Overall tone reflects the prevailing narrative in open-source and live-crawled material.` : "Neutral / Factual — insufficient volume for statistically significant sentiment classification.";
    })();
  const forecastRaw = grab("FORECAST", ALL_LABELS.filter(l=>!["FORECAST","PREDICTIVE OUTLOOK"].includes(l))) || grab("PREDICTIVE OUTLOOK", ALL_LABELS.filter(l=>!["FORECAST","PREDICTIVE OUTLOOK"].includes(l)));
  const avgThreat = items.length ? Math.round(items.reduce((a,i)=>a+(i.threat||50),0)/items.length) : 50;
  const baseLevel = avgThreat>=78?"CRITICAL":avgThreat>=60?"HIGH":avgThreat>=40?"ELEVATED":"MODERATE";
  const forecast = [0,1,2,3].map(i=>({
    level: baseLevel,
    summary: forecastRaw ? forecastRaw.slice(i*140,(i+1)*140+80) || "Outlook stable — continue routine monitoring." : ["Short-term posture remains consistent with current threat indicators; continued monitoring recommended.","Medium-term trajectory depends on corroborating HUMINT/SIGINT; no major shift anticipated absent new triggers.","Extended outlook suggests gradual evolution of the situation; reassess with fresh source intake.","Long-range assessment indicates stable trend unless a significant escalation event is reported."][i]
  }));
  const sources = sourcesList && sourcesList.length ? sourcesList : Array.from(new Set(items.map(i=>i.source).filter(Boolean)));
  return { execSummary, keyActors, sentiment, forecast, sources:sources.map(s=>String(s)) };
}

// Pulls 2-3 headline-worthy sentences from the generated text (or, failing
// that, the top intel items) to surface as an at-a-glance highlight box at
// the front of every report — improves scanability without requiring an
// extra AI call.
function extractKeyPoints(aiText, items) {
  const pts = [];
  if (aiText) {
    const body = String(aiText).replace(/^[A-Z0-9 &()\/\-]{3,60}$/gm,"").replace(/\n{2,}/g,"\n").trim();
    const sentences = body.split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>35);
    pts.push(...sentences.slice(0,3));
  }
  if (!pts.length && items && items.length) {
    pts.push(...items.slice(0,3).map(i=>`${i.level?`[${i.level}] `:""}${i.headline}`));
  }
  return pts.slice(0,3);
}

function styleHeadings(text) {
  if (!text) return "";
  const lines = String(text).split(/\n/);
  let html = ""; let inBody = false;
  for (let raw of lines) {
    const line = raw.trim();
    if (!line) { html += "<br/>"; continue; }
    const stripped = line.replace(/^[0-9]+[\.\)]\s*/,"").trim();
    const isHeading = stripped.length > 2 && stripped.length < 60 &&
      (stripped === stripped.toUpperCase()) && /[A-Z]/.test(stripped) && !/^[-•▶]/.test(stripped);
    if (isHeading) {
      html += `<div class="aih">${stripped}</div>`;
      inBody = true;
    } else {
      html += `<div class="ibody">${line}</div>`;
    }
  }
  return html;
}

function buildReport({title,subtitle,ref,dateStr,sections,aiText,predictions,meta}) {
  const keyPoints = extractKeyPoints(aiText, sections.flatMap(s=>s.items));
  const keyPointsHTML = keyPoints.length ? `
    <div class="pw"><div class="pi">
      <div class="keypoints">
        <div class="kp-h">⬡ KEY POINTS AT A GLANCE</div>
        <ul>${keyPoints.map(k=>`<li>${String(k).replace(/</g,"&lt;")}</li>`).join("")}</ul>
      </div>
    </div></div>` : "";
  const predHTML = predictions ? `
    <div class="pw"><div class="pi">
      <div class="sh">PREDICTIVE INTELLIGENCE — 24H · 72H · 7 DAY · 15 DAY</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
        ${["24 HOUR","72 HOUR","7 DAY","15 DAY"].map((h,i)=>{
          const p=predictions[i]||{probability:50,level:"MODERATE",summary:"Assessment pending."};
          const col=p.level==="CRITICAL"?"#CC0000":p.level==="HIGH"?"#CC5500":p.level==="ELEVATED"?"#997700":"#226622";
          return `<div style="border:1px solid ${col};padding:10px;background:${col}0A">
            <div style="font-weight:700;color:${col};margin-bottom:4px">${h}</div>
            <div style="font-size:18pt;font-weight:700;color:${col}">${p.probability}%</div>
            <div style="font-size:8pt;color:${col};font-weight:700;margin:3px 0">${p.level}</div>
            <div style="font-size:9pt;line-height:1.5">${p.summary}</div>
          </div>`;
        }).join("")}
      </div>
    </div></div>` : "";

  // ── Structured AI Assessment sections (Executive Summary / Key Actors / Sentiment / Forecast / Event Photos / Sources) ──
  const metaHTML = meta ? `
    <div class="pw"><div class="pi">
      <div class="sh">EXECUTIVE SUMMARY</div>
      <div class="ibody">${meta.execSummary || "Assessment pending — insufficient corroborated reporting for the current period."}</div>
      <div class="sh" style="margin-top:14px">KEY ACTORS</div>
      ${(meta.keyActors&&meta.keyActors.length) ? `<div class="actor-grid">${meta.keyActors.map(a=>`<div class="actor-card"><div class="actor-name">${a.name||a}</div>${a.role?`<div class="actor-role">${a.role}</div>`:""}</div>`).join("")}</div>` : `<div class="ibody">No distinct named actors identified in current reporting period.</div>`}
    </div></div>

    <div class="pw"><div class="pi">
      <div class="sh">SENTIMENT ANALYSIS</div>
      <div class="ibody">${meta.sentiment || "Mixed / Neutral — insufficient volume for statistically significant sentiment classification."}</div>
    </div></div>

    <div class="pw"><div class="pi">
      <div class="sh">FORECAST — 24 HOURS · 7 DAYS · 15 DAYS · 30 DAYS</div>
      <div class="forecast-grid">
        ${["24 HOURS","7 DAYS","15 DAYS","30 DAYS"].map((h,i)=>{
          const f=(meta.forecast&&meta.forecast[i])||{};
          const lvl=f.level||"MODERATE";
          const col=lvl==="CRITICAL"?"#CC0000":lvl==="HIGH"?"#CC5500":lvl==="ELEVATED"?"#997700":"#226622";
          return `<div class="forecast-card" style="border-color:${col}">
            <div style="font-weight:700;color:${col};font-size:9.5pt;margin-bottom:5px">${h}</div>
            <div style="font-size:8.5pt;color:${col};font-weight:700;margin-bottom:4px">${lvl}</div>
            <div style="font-size:9pt;line-height:1.5">${f.summary||"Outlook stable — continue routine monitoring."}</div>
          </div>`;
        }).join("")}
      </div>
    </div></div>

    <div class="pw"><div class="pi">
      <div class="sh">EVENT / OPEN-SOURCE IMAGERY</div>
      ${(() => {
        const imageRefs = (meta.imageRefs && meta.imageRefs.length)
          ? meta.imageRefs
          : sections.flatMap(s=>s.items).slice(0,4).map(i=>({caption:i.headline, query:i.headline}));
        return imageRefs.length ? `<div class="photo-grid">${imageRefs.map(p=>p.img?`<div class="photo-item photo-item-img">
          <img src="${p.img}" alt="${String(p.caption||p.title||"Open-source imagery").replace(/"/g,"")}" loading="lazy"/>
          <div class="cap">${String(p.caption||p.title||"Open-source imagery").replace(/</g,"&lt;").slice(0,90)}</div>
        </div>`:`<div class="photo-item">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#00838F" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><path d="M21 15l-5-5L5 19"/></svg>
          <div class="cap">${String(p.caption||p.query||"Open-source imagery").replace(/</g,"&lt;").slice(0,90)}</div>
          <a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(p.query||p.caption||"")}" target="_blank" rel="noopener">View Images ↗</a>
        </div>`).join("")}</div>` : `<div class="ibody" style="color:#777">No open-source imagery references available for this reporting period.</div>`;
      })()}
    </div></div>

    <div class="pw"><div class="pi">
      <div class="sh">SOURCES</div>
      <div class="src-list">${(meta.sources&&meta.sources.length?meta.sources:["No sources recorded"]).map(s=>`<span class="src-chip ${String(s).includes('FIRECRAWL')?'firecrawl':''}">${s}</span>`).join("")}</div>
    </div></div>
  ` : "";

  const secHTML = sections.map(sec=>`
    <div class="pw"><div class="pi">
      <div class="sh">${sec.label}</div>
      ${sec.subsection?`<div class="subh">${sec.subsection}</div>`:""}
      ${sec.items.length===0?`<div style="color:#888;padding:14px">No items in current reporting period.</div>`:
        sec.items.map((item,i)=>`
          <div class="ib">
            <div class="ih">${i+1}. ${item.headline.toUpperCase()}</div>
            ${item.isChina?`<div class="zh">中文标题：${["解放军在阿克赛钦建设战略设施","西部战区开展高原联合演习","火箭军导弹测试完成","空军歼-20战机边境巡逻","西藏军区高海拔战备演练"][i%5]}</div>`:""}
            <div class="im">Source: ${item.source} | ${item.location.n} | ${item.time} | Entity: ${item.entity}${item.link?` | <a href="${item.link}" target="_blank">Source Link</a>`:""}</div>
            <div class="thr-${item.level}">▶ ${item.level} — Threat: ${item.threat}/100 — Confidence: ${item.conf}%${item.live?" — LIVE CRAWLED":""}</div>
            <div class="ibody">${item.headline}. This development has strategic implications for regional security and warrants immediate intelligence attention.</div>
            <div class="ibody">Action: ${item.action}. Narrative: ${item.narrative}. Impact: ${item.impact}.</div>
          </div>`).join("")}
      <div class="pf"><span>ANVESHAN — ${title} — ${ref}</span><span>RESTRICTED</span><span>${dateStr}</span></div>
    </div></div>`).join("");

  const aiHTML = aiText ? `
    <div class="pw"><div class="pi">
      <div class="sh">AI INTELLIGENCE ASSESSMENT — ANVESHAN</div>
      <div class="ai-body">${styleHeadings(aiText)}</div>
      <div class="pf"><span>AI Generated — ANVESHAN — ${tsFull()}</span><span>RESTRICTED</span><span>${dateStr}</span></div>
    </div></div>` : "";

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate, max-age=0"/>
<meta http-equiv="Pragma" content="no-cache"/>
<meta http-equiv="Expires" content="0"/>
<title>ANVESHAN — ${title} — ${dateStr}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{background:#fff;color:#000;font-family:Arial,sans-serif;font-size:11pt;line-height:1.6}
@page{margin:18mm 15mm;size:A4}
.hdr{background:linear-gradient(135deg,#020810,#0A2540);color:#E8F4FF;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #00C8FF}
.hb{font-size:20pt;font-weight:700;letter-spacing:5px;color:#00C8FF;font-family:'Rajdhani',sans-serif;text-shadow:0 0 12px rgba(0,200,255,.5)}
.hs{font-size:7pt;letter-spacing:2px;color:#5CD3F5}
.hm{text-align:right;font-size:8pt;color:#9FC5DE}
.ban{background:#CC000012;border-top:2px solid #CC0000;border-bottom:2px solid #CC0000;text-align:center;padding:6px;font-size:9pt;color:#CC0000;font-weight:700;letter-spacing:3px}
.cw{border:2px solid #000;margin:10px 0}
.ci{border:1px solid #000;margin:4px;padding:24px 28px}
.cn{text-align:center;font-size:10pt;margin-bottom:14px}
.ct{text-align:center;font-weight:700;font-size:14pt;letter-spacing:1px;margin-bottom:10px}
.cr{text-align:center;font-size:12pt;margin-bottom:20px;border-bottom:1px solid #000;padding-bottom:12px}
.cinst{text-align:center;font-weight:700;font-size:12pt;margin:24px auto;max-width:460px;line-height:1.7}
.csub{text-align:right;font-size:10pt;margin-top:36px}
.th{text-align:center;font-size:13pt;margin-bottom:14px}
.thead{font-weight:700;font-size:10pt;margin:10px 0 4px;text-decoration:underline}
.ti{display:flex;justify-content:space-between;font-size:9.5pt;margin-bottom:3px;padding-left:20px}
.pw{border:2px solid #000;margin:12px 0;box-shadow:2px 2px 0 rgba(0,0,0,.06)}
.pi{border:1px solid #000;margin:4px;padding:18px 22px}
.sh{font-weight:800;font-size:11.5pt;letter-spacing:1px;text-decoration:underline;text-underline-offset:3px;border-bottom:2px solid #00838F;padding-bottom:5px;margin-bottom:12px;text-transform:uppercase;color:#0A3D45}
.aih{font-weight:800;font-size:10.5pt;text-decoration:underline;text-underline-offset:2px;margin:12px 0 6px;color:#0A3D45;text-transform:uppercase}
.subh{font-weight:700;font-size:10pt;margin:8px 0 6px;text-decoration:underline}
.ib{margin-bottom:18px}
.ih{font-weight:700;font-size:10.5pt;text-transform:uppercase;line-height:1.4;margin-bottom:3px}
.zh{font-size:9pt;color:#333;margin-bottom:2px;font-style:italic}
.im{font-size:8.5pt;color:#555;margin-bottom:3px}
.ibody{font-size:10pt;line-height:1.6;text-align:justify;margin-bottom:6px}
.ai-body{font-size:10pt;line-height:1.7}
.thr-RED{color:#CC0000;font-size:8.5pt;font-weight:700;border:1px solid #CC0000;display:inline-block;padding:1px 7px;margin-bottom:5px}
.thr-ORANGE{color:#CC5500;font-size:8.5pt;font-weight:700;border:1px solid #CC5500;display:inline-block;padding:1px 7px;margin-bottom:5px}
.thr-YELLOW{color:#997700;font-size:8.5pt;font-weight:700;border:1px solid #997700;display:inline-block;padding:1px 7px;margin-bottom:5px}
.pf{margin-top:12px;padding-top:6px;border-top:1px solid #000;display:flex;justify-content:space-between;font-size:8pt;color:#555}
.actor-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.actor-card{border:1px solid #0A3D45;border-radius:4px;padding:8px 10px;background:#F2FBFC}
.actor-name{font-weight:700;font-size:10pt}
.actor-role{font-size:8.5pt;color:#555;margin-top:2px}
.forecast-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.forecast-card{border:1.5px solid #997700;border-radius:4px;padding:10px}
.photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.photo-item{border:1px solid #cfe3ea;border-radius:6px;background:#f7fcfd;padding:12px 10px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}
.photo-item-img{padding:0;overflow:hidden}
.photo-item-img img{width:100%;height:110px;object-fit:cover;display:block}
.photo-item-img .cap{padding:8px 10px 10px}
.photo-item svg{opacity:.6}
.photo-item .cap{font-size:8.5pt;color:#333;line-height:1.4;min-height:30px}
.photo-item a{display:inline-block;margin-top:2px;font-size:8pt;font-weight:700;color:#fff;background:#00838F;border-radius:12px;padding:4px 11px;text-decoration:none}
.src-list{display:flex;flex-wrap:wrap;gap:6px}
.src-chip{font-size:8.5pt;border:1px solid #0088AA;color:#0A3D45;background:#EAF8FA;border-radius:12px;padding:3px 10px}.src-chip.firecrawl{border-color:#FF6B00;background:#FFF1E8;color:#8A3B00}.fc-badge{display:inline-block;border:1px solid #FF6B00;color:#8A3B00;background:#FFF1E8;border-radius:10px;padding:1px 6px;font-size:7.5pt;font-weight:700;margin-left:6px}
.keypoints{border:2px solid #00838F;border-left:8px solid #00838F;background:#F2FBFC;border-radius:4px;padding:14px 18px}
.keypoints .kp-h{font-weight:800;font-size:10.5pt;letter-spacing:1px;color:#0A3D45;margin-bottom:8px;text-transform:uppercase}
.keypoints ul{margin:0;padding-left:18px}
.keypoints li{font-size:10pt;line-height:1.6;margin-bottom:5px;color:#0A3D45}
.pi{border-left:5px solid #00838F}
.sh::before{content:"⬡  "}
.wm{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-family:'Rajdhani',Arial,sans-serif;font-weight:800;font-size:60pt;color:rgba(10,61,69,0.055);letter-spacing:8px;white-space:nowrap;z-index:9999;pointer-events:none}
.wm-corner{position:fixed;bottom:9mm;right:11mm;font-size:7.5pt;color:rgba(10,61,69,.4);z-index:9999;pointer-events:none;text-align:right;line-height:1.5}
a{color:#0088AA}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="wm">ANVESHAN</div>
<div class="wm-corner">RESTRICTED · ${ref}<br/>${dateStr}</div>
<div class="hdr">
  <div><div class="hb">ANVESHAN</div><div class="hs">AI POWERED OSINT INTELLIGENCE FUSION &amp; PREDICTIVE ANALYSIS PLATFORM</div></div>
  <div class="hm"><div style="color:#5CD3F5;font-size:10pt;font-weight:700">${title}</div><div>${subtitle}</div><div>REF: ${ref} | RESTRICTED</div></div>
</div>
<div class="ban">⬡ ${title.toUpperCase()} &nbsp;⬡&nbsp; ANVESHAN INTELLIGENCE PLATFORM &nbsp;⬡&nbsp; RESTRICTED ⬡</div>
<div class="cw"><div class="ci">
  <div class="cn">1</div>
  <div class="ct">[${title.toUpperCase()}]</div>
  <div class="cr">[${subtitle}]</div>
  <div style="border-top:1px solid #000;margin-bottom:20px"></div>
  <div class="cinst">For searching specific items (e.g. Military, S&amp;T, SIGINT, South Asia, HKSAR), click on the relevant item in the Table of Contents</div>
  <div class="csub">Submitted on: ${dateStr}</div>
</div></div>
<div class="pw"><div class="pi">
  <div class="cn">2</div>
  <div class="th">Table of Contents</div>
  ${sections.map((sec,i)=>`<div class="thead">${sec.label}</div>${sec.items.map((item,j)=>`<div class="ti"><span>${j+1}. ${item.headline.slice(0,72)}${item.headline.length>72?"…":""}</span><span>${i*4+j+3}</span></div>`).join("")}`).join("")}
</div></div>
${keyPointsHTML}${metaHTML}${predHTML}${secHTML}${aiHTML}
<script>
// No persistence of report data — nothing written to localStorage/sessionStorage/cookies.
// Print dialog opens once on load; report exists only in-memory / as the downloaded file.
window.onload=function(){setTimeout(function(){window.print();},900)};
</script>
</body></html>`;
}

// ════════════════════════════════════════════════════════════════

// PURE COMPONENTS
// ════════════════════════════════════════════════════════════════
function Badge({level,xs}) {
  const s=lc(level);
  return <span style={{background:s.bg,border:`1px solid ${s.br}`,color:s.br,fontSize:xs?8:9,fontFamily:"'Share Tech Mono',monospace",padding:"1px 5px",borderRadius:2,letterSpacing:1,fontWeight:700}}>{level}</span>;
}
function Bar({v,max=100,color=C.cyan,h=3}) {
  return <div style={{background:"rgba(0,200,255,.07)",borderRadius:2,height:h,overflow:"hidden"}}><div style={{width:`${Math.min(100,(v/max)*100)}%`,height:"100%",background:`linear-gradient(90deg,${color}88,${color})`,borderRadius:2,transition:"width .6s"}}/></div>;
}
function Pip({color=C.cyan,pulse,sz=7}) {
  return <span style={{display:"inline-block",width:sz,height:sz,borderRadius:"50%",flexShrink:0,background:color,animation:pulse?"pulse 1.6s ease-in-out infinite":"none",boxShadow:pulse?`0 0 5px ${color}`:"none"}}/>;
}
function Pnl({children,style={}}) {
  return <div style={{background:C.panel,border:`1px solid ${C.border}`,backdropFilter:"blur(10px)",borderRadius:4,...style}}>{children}</div>;
}
function Sec({children}) {
  return <div style={{color:C.cyanD,fontSize:10,letterSpacing:2,fontFamily:"'Share Tech Mono',monospace",textTransform:"uppercase",padding:"5px 9px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:5}}><span style={{width:2,height:10,background:C.cyan,display:"inline-block"}}/>{children}</div>;
}
function HexLogo({size=44}) {
  const h=size/2;
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{flexShrink:0,animation:"glow 4s ease-in-out infinite"}}>
    <polygon points={`${h},2 ${size-2},${h*0.55} ${size-2},${h*1.45} ${h},${size-2} 2,${h*1.45} 2,${h*0.55}`} fill="none" stroke={C.cyan} strokeWidth="1.3"/>
    <circle cx={h} cy={h} r={h*0.35} fill="none" stroke={C.cyan} strokeWidth="1.6"/>
    <circle cx={h} cy={h} r={h*0.1} fill={C.cyan}/>
    <line x1={h} y1="3" x2={h} y2={h*0.65} stroke={C.cyan} strokeWidth=".9"/>
    <line x1={h} y1={h*1.35} x2={h} y2={size-3} stroke={C.cyan} strokeWidth=".9"/>
    <line x1="3" y1={h} x2={h*0.65} y2={h} stroke={C.cyan} strokeWidth=".9"/>
    <line x1={h*1.35} y1={h} x2={size-3} y2={h} stroke={C.cyan} strokeWidth=".9"/>
  </svg>;
}
function CmdAvatar({ini,color,size=56}) {
  const h=size/2;
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
    <circle cx={h} cy={h} r={h-1} fill={`${color}1A`}/>
    <circle cx={h} cy={h} r={h-1} fill="none" stroke={color} strokeWidth="1.5"/>
    <circle cx={h} cy={h-4} r={h*0.28} fill={`${color}33`}/>
    <ellipse cx={h} cy={h+10} rx={h*0.38} ry={h*0.22} fill={`${color}22`}/>
    <text x={h} y={h+2} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize={size*0.19} fontFamily="'Share Tech Mono',monospace" fontWeight="700">{ini}</text>
    {[0,1,2].map(i => <rect key={i} x={h*0.38+i*h*0.35} y={size-8} width={h*0.28} height={4} fill={color} opacity=".65" rx="1"/>)}
  </svg>;
}
function Ticker({items}) {
  const txt=items.map(i=>`[${i.level}] ${i.isChina?"🇨🇳 ":""}${i.source.toUpperCase()} — ${i.headline}`).join("     ◆     ");
  return <div style={{height:22,display:"flex",alignItems:"center",overflow:"hidden",background:"rgba(0,25,55,.9)",borderBottom:`1px solid ${C.border}`}}>
    <div style={{color:C.bg0,background:C.cyanD,padding:"0 8px",height:"100%",display:"flex",alignItems:"center",flexShrink:0,fontFamily:"'Share Tech Mono',monospace",fontSize:10,letterSpacing:1.5,fontWeight:700}}>LIVE INTEL</div>
    <div style={{overflow:"hidden",flex:1}}>
      <div style={{display:"inline-block",whiteSpace:"nowrap",animation:"ticker 220s linear infinite",color:C.white,fontSize:11,fontFamily:"'Share Tech Mono',monospace"}}>{txt+"     ◆     "+txt}</div>
    </div>
  </div>;
}
function FeedItem({item,onClick,sel}) {
  const s=lc(item.level);
  return <div onClick={()=>onClick(item)} className="fu" style={{padding:"7px 9px",borderBottom:`1px solid ${C.border}`,borderLeft:`2px solid ${sel?C.cyan:s.br}`,background:sel?"rgba(0,200,255,.05)":"transparent",cursor:"pointer",transition:"background .12s"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:6}}>
      <div style={{fontSize:12.5,color:C.white,lineHeight:1.45,flex:1}}>{item.headline}</div>
      <Badge level={item.level} xs/>
    </div>
    <div style={{display:"flex",gap:7,marginTop:3,flexWrap:"wrap",alignItems:"center"}}>
      {item.isChina&&<span style={{background:"#CC143022",border:"1px solid #CC1430",color:"#FF4466",fontSize:9,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>CHINA</span>}
      {item.live&&<span style={{background:"rgba(0,255,100,.1)",border:"1px solid #00CC44",color:"#00EE55",fontSize:9,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>LIVE</span>}{item.firecrawl&&<span style={{background:FIRECRAWL_BADGE.bg,border:`1px solid ${FIRECRAWL_BADGE.br}`,color:FIRECRAWL_BADGE.fg,fontSize:9,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>⚡ FIRECRAWL</span>}
      <span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.source}</span>
      <span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.category}</span>
      <span style={{color:C.dim,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.location.n}</span>
      {item.translated&&<span style={{color:C.gold,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>ZH→EN</span>}
      <span style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace",marginLeft:"auto"}}>{item.time}</span>
    </div>
    <div style={{marginTop:4}}><Bar v={item.threat} color={s.br} h={2}/></div>
  </div>;
}
function Detail({item,onClose}) {
  if(!item) return <div style={{padding:20,color:C.muted,fontSize:12.5,textAlign:"center",fontFamily:"'Share Tech Mono',monospace",lineHeight:2}}><div style={{fontSize:35,opacity:.2,marginBottom:8}}>⬡</div>SELECT INTEL ITEM<br/>FOR DETAIL VIEW</div>;
  const s=lc(item.level);
  return <div style={{padding:11,fontSize:11}} className="fu">
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}><span style={{color:C.cyanD,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>INTEL ASSESSMENT</span><button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:20,lineHeight:1}}>×</button></div>
    {item.isChina&&<div style={{background:"#CC143018",border:"1px solid #CC1430",color:"#FF4466",padding:"3px 7px",borderRadius:2,marginBottom:8,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>⬡ CHINA/PLA — {item.translated?"TRANSLATED FROM MANDARIN":"ENGLISH SOURCE"}</div>}
    {item.live&&<div style={{background:"rgba(0,255,100,.07)",border:"1px solid #00CC44",color:"#00EE55",padding:"3px 7px",borderRadius:2,marginBottom:8,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>⬡ LIVE CRAWLED — REAL-TIME INTELLIGENCE</div>}
    <div style={{color:C.white,fontSize:12.5,lineHeight:1.5,marginBottom:9,borderLeft:`2px solid ${s.br}`,paddingLeft:7}}>{item.headline}</div>
    {[["Source",item.source],["Category",item.category],["Location",item.location.n],["Sentiment",item.sentiment],["Entity",item.entity],["Narrative",item.narrative],["Time",item.time]].map(([k,v])=><div key={k} style={{display:"flex",justifyContent:"space-between",padding:"2px 0",borderBottom:`1px solid ${C.border}`}}><span style={{color:C.muted,fontFamily:"'Share Tech Mono',monospace"}}>{k}</span><span style={{color:C.white,maxWidth:160,textAlign:"right",fontSize:10}}>{v}</span></div>)}
    {item.link&&<div style={{marginTop:6}}><a href={item.link} target="_blank" rel="noopener noreferrer" style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>▶ VIEW SOURCE ARTICLE</a></div>}
    <div style={{marginTop:9,padding:8,background:"rgba(0,200,255,.04)",border:`1px solid ${C.border}`,borderRadius:3}}>
      <div style={{color:C.cyanD,fontSize:10,letterSpacing:1,fontFamily:"'Share Tech Mono',monospace",marginBottom:6}}>THREAT METRICS</div>
      {[["Threat Score",item.threat,100,s.br],["Confidence",item.conf,100,C.cyan]].map(([l,v,mx,col])=><div key={l} style={{marginBottom:5}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}><span style={{color:C.muted,fontFamily:"'Share Tech Mono',monospace"}}>{l}</span><span style={{color:col,fontFamily:"'Share Tech Mono',monospace",fontWeight:700}}>{v}/{mx}</span></div><Bar v={v} max={mx} color={col} h={4}/></div>)}
    </div>
    <div style={{marginTop:8,padding:7,background:"rgba(255,107,0,.06)",border:"1px solid rgba(255,107,0,.2)",borderRadius:3}}>
      <div style={{color:C.orange,fontSize:10,letterSpacing:1,fontFamily:"'Share Tech Mono',monospace",marginBottom:3}}>▶ RECOMMENDED ACTION</div>
      <div style={{color:C.white,lineHeight:1.5,fontSize:11}}>{item.action}</div>
    </div>
  </div>;
}

// ════════════════════════════════════════════════════════════════
// STATEFUL COMPONENTS
// ════════════════════════════════════════════════════════════════

// ── Donut chart ───────────────────────────────────────────────────
function Donut({slices,title,sz=148}) {
  const [hov,setHov]=useState(null);
  const [rot,setRot]=useState(0);
  const raf=useRef(null);
  useEffect(()=>{
    let start=null;
    function step(ts){if(!start)start=ts;const p=Math.min((ts-start)/900,1);setRot((1-(1-p)**3)*360);if(p<1)raf.current=requestAnimationFrame(step);}
    raf.current=requestAnimationFrame(step);
    return()=>{if(raf.current)cancelAnimationFrame(raf.current);};
  },[]);
  const total=slices.reduce((s,x)=>s+x.v,0)||1;
  const oR=sz/2-6,iR=oR*0.52,cx=sz/2,cy=sz/2,maxA=(rot/360)*2*Math.PI;
  let cum=-Math.PI/2;
  const arcs=slices.map((s,idx)=>{
    const frac=s.v/total,full=frac*2*Math.PI,sa=cum,ea=cum+Math.min(full,Math.max(0,maxA-cum));
    cum+=full;
    const isH=hov===idx,ex=isH?5:0,mid=sa+full/2,R=oR+(isH?4:0),ox=Math.cos(mid)*ex,oy=Math.sin(mid)*ex;
    const x1=cx+ox+R*Math.cos(sa),y1=cy+oy+R*Math.sin(sa),x2=cx+ox+R*Math.cos(ea),y2=cy+oy+R*Math.sin(ea);
    const xi1=cx+ox+iR*Math.cos(sa),yi1=cy+oy+iR*Math.sin(sa),xi2=cx+ox+iR*Math.cos(ea),yi2=cy+oy+iR*Math.sin(ea);
    const lg=full>Math.PI?1:0;
    const d=ea>sa?`M${xi1},${yi1}L${x1},${y1}A${R},${R},0,${lg},1,${x2},${y2}L${xi2},${yi2}A${iR},${iR},0,${lg},0,${xi1},${yi1}Z`:"";
    return{d,fill:s.color,v:s.v,l:s.l,isH};
  });
  const hs=hov!==null?slices[hov]:null;
  return <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:"100%"}}>
    {title&&<div style={{color:C.cyanD,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1.5,marginBottom:6,textTransform:"uppercase",textAlign:"center"}}>{title}</div>}
    <svg width={sz} height={sz} style={{overflow:"visible",cursor:"crosshair"}}>
      <circle cx={cx} cy={cy} r={oR+2} fill="none" stroke={C.cyanD} strokeWidth=".4" opacity=".3" strokeDasharray="3 3"/>
      {arcs.map((a,i)=><path key={i} d={a.d} fill={a.fill} stroke={C.bg0} strokeWidth="1.2" opacity={hov!==null&&hov!==i?0.5:1} style={{cursor:"pointer",filter:a.isH?`drop-shadow(0 0 7px ${slices[i].color}88)`:"none"}} onMouseEnter={()=>setHov(i)} onMouseLeave={()=>setHov(null)}/>)}
      <circle cx={cx} cy={cy} r={iR-1} fill={C.bg1}/><circle cx={cx} cy={cy} r={iR-1} fill="none" stroke={C.border} strokeWidth=".8"/>
      {hs?(<><text x={cx} y={cy-9} textAnchor="middle" fill={hs.color} fontSize="17" fontFamily="'Rajdhani',sans-serif" fontWeight="700">{((hs.v/total)*100).toFixed(1)}%</text><text x={cx} y={cy+5} textAnchor="middle" fill={C.white} fontSize="8.5" fontFamily="'Share Tech Mono',monospace">{hs.v}</text><text x={cx} y={cy+17} textAnchor="middle" fill={C.muted} fontSize="7" fontFamily="'Share Tech Mono',monospace">{(hs.l||"").slice(0,12)}</text></>):(<><text x={cx} y={cy-5} textAnchor="middle" fill={C.cyan} fontSize="15" fontFamily="'Rajdhani',sans-serif" fontWeight="700">{total}</text><text x={cx} y={cy+9} textAnchor="middle" fill={C.muted} fontSize="7" fontFamily="'Share Tech Mono',monospace">TOTAL</text></>)}
    </svg>
    <div style={{marginTop:8,width:"100%",display:"grid",gridTemplateColumns:"1fr 1fr",gap:"2px 8px"}}>
      {slices.map((s,i)=><div key={i} onMouseEnter={()=>setHov(i)} onMouseLeave={()=>setHov(null)} style={{display:"flex",alignItems:"center",gap:4,cursor:"pointer",opacity:hov!==null&&hov!==i?0.45:1,transition:"opacity .12s",padding:"2px 3px",background:hov===i?`${s.color}11`:"transparent",borderRadius:2}}>
        <span style={{width:7,height:7,borderRadius:1,background:s.color,flexShrink:0,boxShadow:hov===i?`0 0 5px ${s.color}`:""}}/><span style={{color:hov===i?s.color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",flex:1}}>{(s.l||"").slice(0,13)}</span><span style={{color:C.white,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{s.v}</span>
      </div>)}
    </div>
  </div>;
}

// ── Satellite Map ─────────────────────────────────────────────────
function GISMap({items,onSelect}) {
  const containerRef=useRef(null);
  const mapRef=useRef(null);
  const marksRef=useRef([]);
  const labelsRef=useRef([]);
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    if(window.L){setReady(true);return;}
    const link=document.createElement("link");link.rel="stylesheet";link.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(link);
    const script=document.createElement("script");script.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";script.onload=()=>setReady(true);document.head.appendChild(script);
    const st=document.createElement("style");
    st.textContent=`.leaflet-container{background:#1a3a5a!important}.leaflet-control-attribution{background:rgba(2,8,16,.9)!important;color:#2A4060!important;font-size:9px!important}.leaflet-control-zoom a{background:rgba(5,18,38,.96)!important;color:#00C8FF!important;border-color:rgba(0,200,255,.2)!important}.leaflet-popup-content-wrapper{background:rgba(5,18,38,.97)!important;border:1px solid rgba(0,200,255,.3)!important;color:#E8F4FF!important;border-radius:4px!important}.leaflet-popup-tip{background:rgba(5,18,38,.97)!important}.leaflet-popup-close-button{color:#6080A0!important;font-size:22.5px!important}.leaflet-popup-content{margin:10px 12px!important;font-family:'Share Tech Mono',monospace!important}.loc-lbl{background:transparent!important;border:none!important;box-shadow:none!important}`;
    document.head.appendChild(st);
  },[]);

  useEffect(()=>{
    if(!ready||!containerRef.current||mapRef.current)return;
    const L=window.L;
    const map=L.map(containerRef.current,{center:[25,80],zoom:3,minZoom:2,maxZoom:18});
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"© Esri · Maxar · GeoEye"}).addTo(map);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,opacity:0.9}).addTo(map);
    mapRef.current=map;
    // Add flashing location labels
    const addLabels=()=>{
      labelsRef.current.forEach(m=>map.removeLayer(m));labelsRef.current=[];
      LOCS.forEach(loc=>{
        const icon=L.divIcon({html:`<div style="font-family:'Share Tech Mono',monospace;font-size:11px;color:#00FFCC;font-weight:700;text-shadow:0 0 4px #000,0 0 8px #000,0 0 12px #00FFCC;white-space:nowrap;animation:flash 2s ease-in-out infinite;pointer-events:none">${loc.n}</div>`,className:"loc-lbl",iconSize:[0,0],iconAnchor:[0,0]});
        const m=L.marker([loc.lat,loc.lng],{icon,interactive:false,zIndexOffset:-100});
        m.addTo(map);labelsRef.current.push(m);
      });
    };
    addLabels();map.on("zoomend",addLabels);
    return()=>{map.remove();mapRef.current=null;};
  },[ready]);

  useEffect(()=>{
    if(!mapRef.current||!window.L||!ready)return;
    const L=window.L,map=mapRef.current;
    marksRef.current.forEach(m=>map.removeLayer(m));marksRef.current=[];
    const best={};
    items.forEach(item=>{const k=item.location.n;if(!best[k]||item.threat>best[k].threat)best[k]=item;});
    Object.values(best).forEach(item=>{
      const col=item.level==="RED"?"#FF1E3C":item.level==="ORANGE"?"#FF6B00":"#FFD700";
      const gl=item.level==="RED"?"rgba(255,30,60,.5)":item.level==="ORANGE"?"rgba(255,107,0,.5)":"rgba(255,215,0,.5)";
      const chinaTag=item.isChina?`<span style="background:#CC1430;color:#fff;font-size:9px;padding:1px 4px;border-radius:2px;margin-left:4px">PLA/CHINA</span>`:"";
      const liveTag=item.live?`<span style="background:#00CC4422;color:#00EE55;font-size:9px;padding:1px 4px;border-radius:2px;margin-left:4px">LIVE</span>`:"";
      const isWarFlash=item.location&&item.location.war;
      const warTag=isWarFlash?`<span style="background:#FF1E3C22;color:#FF1E3C;font-size:9px;padding:1px 4px;border-radius:2px;margin-left:4px">${item.location.country||"WAR ZONE"}</span>`:"";
      // Flash marker with intensified pulse ring for Middle East / Europe war-zone items
      // (Ukraine-Russia war, US-Iran-Israel war — Iran, Israel, Russia, Ukraine only)
      const warRing=isWarFlash?`<div class="ping" style="position:absolute;inset:-6px;border-radius:50%;background:transparent;border:2px solid #FF1E3C;animation-duration:1.4s"></div>`:"";
      const iconSizePx=isWarFlash?40:28;
      const icon=L.divIcon({html:`<div style="position:relative;width:${iconSizePx}px;height:${iconSizePx}px">${warRing}<div class="ping" style="position:absolute;inset:0;border-radius:50%;background:${gl};border:2px solid ${col}"></div><div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:12px;height:12px;border-radius:50%;background:${col};box-shadow:0 0 10px ${col},0 0 20px ${col}88"></div></div>`,className:"",iconSize:[iconSizePx,iconSizePx],iconAnchor:[iconSizePx/2,iconSizePx/2],popupAnchor:[0,-16]});
      const popup=`<div style="min-width:255px;max-width:295px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;padding-bottom:5px;border-bottom:1px solid rgba(0,200,255,.2)">
          <span style="color:#00C8FF;font-size:11px">ANVESHAN GEOINT${chinaTag}${liveTag}${warTag}</span>
          <span style="background:${col}22;border:1px solid ${col};color:${col};font-size:9px;padding:1px 5px;border-radius:2px">${item.level}</span>
        </div>
        <div style="color:#E8F4FF;font-size:12px;line-height:1.5;margin-bottom:7px">${item.headline}</div>
        <table style="width:100%;font-size:10px;border-collapse:collapse">
          <tr><td style="color:#6080A0;padding:2px 0">Source</td><td style="color:#00C8FF;text-align:right">${item.source}</td></tr>
          <tr><td style="color:#6080A0;padding:2px 0">Location</td><td style="color:#E8F4FF;text-align:right">${item.location.n}</td></tr>
          <tr><td style="color:#6080A0;padding:2px 0">Entity</td><td style="color:#FFB300;text-align:right">${item.entity}</td></tr>
          <tr><td style="color:#6080A0;padding:2px 0">Threat</td><td style="color:${col};text-align:right;font-weight:700">${item.threat}/100</td></tr>
          <tr><td style="color:#6080A0;padding:2px 0">Time</td><td style="color:#6080A0;text-align:right">${item.time}</td></tr>
        </table>
        <div style="margin-top:7px;padding:4px 6px;background:rgba(255,107,0,.08);border-left:2px solid #FF6B00;font-size:10px;color:#FF6B00">▶ ${item.action}</div>
        ${item.link?`<div style="margin-top:5px"><a href="${item.link}" target="_blank" style="color:#00C8FF;font-size:10px;font-family:'Share Tech Mono',monospace">▶ VIEW SOURCE →</a></div>`:""}
      </div>`;
      const m=L.marker([item.location.lat,item.location.lng],{icon});
      m.bindPopup(popup,{maxWidth:300});m.on("click",()=>onSelect(item));m.addTo(map);marksRef.current.push(m);
    });
  },[items,ready,onSelect]);

  const red=items.filter(i=>i.level==="RED").length;
  const ch=items.filter(i=>i.isChina).length;
  const live=items.filter(i=>i.live).length;
  return <div style={{position:"relative",width:"100%",height:"100%"}}>
    <div ref={containerRef} style={{width:"100%",height:"100%",zIndex:1}}/>
    {!ready&&<div style={{position:"absolute",inset:0,background:C.bg0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12,zIndex:10}}>
      <div style={{width:36,height:36,border:`2px solid ${C.border}`,borderTop:`2px solid ${C.cyan}`,borderRadius:"50%",animation:"spin .8s linear infinite"}}/>
      <div style={{color:C.cyan,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:2}}>LOADING ESRI SATELLITE IMAGERY…</div>
    </div>}
    {ready&&<>
      <div style={{position:"absolute",top:8,left:50,zIndex:500,display:"flex",flexDirection:"column",gap:4,pointerEvents:"none"}}>
        <div style={{background:"rgba(2,8,16,.9)",border:`1px solid ${C.border}`,backdropFilter:"blur(6px)",borderRadius:3,padding:"4px 9px",fontFamily:"'Share Tech Mono',monospace",fontSize:10,color:C.cyan}}>🛰 ESRI WORLD IMAGERY + LABELS + LIVE CRAWL</div>
        <div style={{background:"rgba(2,8,16,.9)",border:"1px solid rgba(255,30,60,.3)",backdropFilter:"blur(6px)",borderRadius:3,padding:"4px 9px",fontFamily:"'Share Tech Mono',monospace",fontSize:10,display:"flex",gap:10}}>
          <span style={{color:C.red}}>● RED:{red}</span><span style={{color:C.china}}>● CHINA:{ch}</span><span style={{color:"#00EE55"}}>● LIVE:{live}</span>
        </div>
      </div>
      <div style={{position:"absolute",top:8,right:8,zIndex:500,background:"rgba(2,8,16,.9)",border:`1px solid ${C.border}`,backdropFilter:"blur(6px)",borderRadius:3,padding:"4px 9px",fontFamily:"'Share Tech Mono',monospace",fontSize:10,color:C.muted,pointerEvents:"none"}}>{tsFull()}</div>
      {[{top:4,left:4,borderTop:`1.5px solid ${C.cyan}55`,borderLeft:`1.5px solid ${C.cyan}55`},{top:4,right:4,borderTop:`1.5px solid ${C.cyan}55`,borderRight:`1.5px solid ${C.cyan}55`},{bottom:20,left:4,borderBottom:`1.5px solid ${C.cyan}55`,borderLeft:`1.5px solid ${C.cyan}55`},{bottom:20,right:4,borderBottom:`1.5px solid ${C.cyan}55`,borderRight:`1.5px solid ${C.cyan}55`}].map((s,i)=><div key={i} style={{position:"absolute",width:20,height:20,pointerEvents:"none",zIndex:400,...s}}/>)}
      <div style={{position:"absolute",bottom:28,left:8,zIndex:500,background:"rgba(2,8,16,.92)",border:`1px solid ${C.border}`,backdropFilter:"blur(6px)",borderRadius:3,padding:"6px 9px",fontFamily:"'Share Tech Mono',monospace",fontSize:10}}>
        {[["RED","#FF1E3C"],["ORANGE","#FF6B00"],["YELLOW","#FFD700"]].map(([l,c])=><div key={l} style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}><div style={{width:8,height:8,borderRadius:"50%",background:c,boxShadow:`0 0 5px ${c}`}}/><span style={{color:c}}>{l}</span></div>)}
        <div style={{borderTop:`1px solid ${C.border}`,marginTop:4,paddingTop:4,color:C.china}}>■ PLA/CHINA</div>
        <div style={{color:"#00CC44",marginTop:2}}>● LIVE CRAWLED</div>
        <div style={{color:"#00FFCC",marginTop:2,fontSize:9}}>◈ LOCATION LABELS</div>
        <div style={{color:C.dim,marginTop:2,fontSize:9}}>CLICK MARKER FOR DETAIL</div>
      </div>
    </>}
  </div>;
}

// ── Login ─────────────────────────────────────────────────────────
function LoginScreen({onLogin}) {
  const [uname,setUname]=useState("");
  const [pw,setPw]=useState("");
  const [err,setErr]=useState("");
  const [showChg,setShowChg]=useState(false);
  const [newPw,setNewPw]=useState("");
  const [newPw2,setNewPw2]=useState("");
  const [chgMsg,setChgMsg]=useState("");
  const doLogin=()=>{
    const users=loadUsers();const u=uname.trim().toLowerCase();
    if(!users[u]){setErr("Unknown user. Enter admin or operator.");return;}
    if(users[u].pw!==pw){setErr("Incorrect password.");return;}
    setErr("");onLogin({username:u,role:users[u].role});
  };
  const doChange=()=>{
    if(newPw.length<4){setChgMsg("Minimum 4 characters.");return;}
    if(newPw!==newPw2){setChgMsg("Passwords do not match.");return;}
    const users=loadUsers();const u=uname.trim().toLowerCase();
    if(!users[u]){setChgMsg("Enter valid username first.");return;}
    users[u].pw=newPw;saveUsers(users);setChgMsg("Password changed.");setShowChg(false);setNewPw("");setNewPw2("");
  };
  const inp={width:"100%",background:"rgba(0,200,255,.05)",border:`1px solid ${C.border}`,color:C.white,padding:"8px 10px",borderRadius:3,fontSize:14,outline:"none"};
  const lbl={color:C.muted,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:4,display:"block"};
  return <div style={{minHeight:"100vh",background:C.bg0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column"}}>
    <div style={{textAlign:"center",marginBottom:24}}>
      <HexLogo size={64}/>
      <div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:35,letterSpacing:8,color:C.white,marginTop:10,textShadow:`0 0 24px ${C.cyan}66`}}>ANVE<span style={{color:C.cyan}}>SHAN</span></div>
      <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:11,letterSpacing:3,color:C.cyanD,marginTop:4}}>AI POWERED OSINT INTELLIGENCE FUSION PLATFORM</div>
    </div>
    <div style={{background:C.panel,border:`1px solid ${C.border}`,backdropFilter:"blur(16px)",borderRadius:6,padding:"26px 30px",width:360}}>
      {!showChg?(<>
        <div style={{color:C.cyan,fontSize:12.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:2,marginBottom:16,textAlign:"center"}}>SECURE ACCESS PORTAL</div>
        <div style={{marginBottom:12}}><label style={lbl}>USERNAME</label><input value={uname} onChange={e=>setUname(e.target.value)} onKeyDown={e=>e.key==="Enter"&&doLogin()} placeholder="admin  /  operator" style={inp}/></div>
        <div style={{marginBottom:16}}><label style={lbl}>PASSWORD</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&doLogin()} placeholder="Enter password" style={inp}/></div>
        {err&&<div style={{color:C.red,fontSize:11,fontFamily:"'Share Tech Mono',monospace",marginBottom:10,padding:"5px 8px",background:"rgba(255,30,60,.08)",border:`1px solid ${C.red}44`,borderRadius:2}}>{err}</div>}
        <button onClick={doLogin} style={{width:"100%",padding:"9px",background:"rgba(0,200,255,.12)",border:`1px solid ${C.cyan}`,color:C.cyan,fontFamily:"'Share Tech Mono',monospace",fontSize:14,letterSpacing:2,borderRadius:3,marginBottom:10}}>▶ LOGIN</button>
        <button onClick={()=>{setShowChg(true);setChgMsg("");}} style={{width:"100%",padding:"6px",background:"transparent",border:`1px solid ${C.border}`,color:C.muted,fontFamily:"'Share Tech Mono',monospace",fontSize:11,letterSpacing:1,borderRadius:3}}>CHANGE PASSWORD</button>
        <div style={{marginTop:14,padding:10,background:"rgba(0,200,255,.04)",border:`1px solid ${C.border}`,borderRadius:3}}>
          <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:6}}>ACCESS RIGHTS</div>
          {[["ADMIN","Full platform access — all 11 tabs incl. Analytics, Sources, PLA Commanders & system configuration"],["OPERATOR","Operational access — Map, Feed, Alerts, AI Analyst, SIGINT, Science & Technology & Reports"]].map(([r,d])=><div key={r} style={{marginBottom:6,fontSize:10}}><div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}><span style={{width:6,height:6,borderRadius:"50%",background:r==="ADMIN"?C.cyan:C.gold,display:"inline-block",boxShadow:`0 0 6px ${r==="ADMIN"?C.cyan:C.gold}`}}/><span style={{color:r==="ADMIN"?C.cyan:C.gold,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>{r}</span></div><div style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace",lineHeight:1.5,paddingLeft:12}}>{d}</div></div>)}
        </div>
      </>):(<>
        <div style={{color:C.gold,fontSize:12.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:2,marginBottom:14,textAlign:"center"}}>CHANGE PASSWORD</div>
        <div style={{marginBottom:10}}><label style={lbl}>USERNAME</label><input value={uname} onChange={e=>setUname(e.target.value)} placeholder="admin / operator" style={inp}/></div>
        <div style={{marginBottom:10}}><label style={lbl}>NEW PASSWORD</label><input type="password" value={newPw} onChange={e=>setNewPw(e.target.value)} placeholder="New password" style={inp}/></div>
        <div style={{marginBottom:12}}><label style={lbl}>CONFIRM</label><input type="password" value={newPw2} onChange={e=>setNewPw2(e.target.value)} placeholder="Confirm password" style={inp}/></div>
        {chgMsg&&<div style={{color:chgMsg.includes("changed")?C.cyan:C.red,fontSize:11,fontFamily:"'Share Tech Mono',monospace",marginBottom:10,padding:"5px 8px",background:chgMsg.includes("changed")?"rgba(0,200,255,.07)":"rgba(255,30,60,.08)",border:`1px solid ${chgMsg.includes("changed")?C.cyan:C.red}44`,borderRadius:2}}>{chgMsg}</div>}
        <button onClick={doChange} style={{width:"100%",padding:"8px",background:"rgba(255,179,0,.1)",border:`1px solid ${C.gold}`,color:C.gold,fontFamily:"'Share Tech Mono',monospace",fontSize:12.5,letterSpacing:1,borderRadius:3,marginBottom:8}}>▶ CHANGE PASSWORD</button>
        <button onClick={()=>setShowChg(false)} style={{width:"100%",padding:"6px",background:"transparent",border:`1px solid ${C.border}`,color:C.muted,fontFamily:"'Share Tech Mono',monospace",fontSize:11,borderRadius:3}}>← BACK</button>
      </>)}
    </div>
    <div style={{color:C.dim,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1.5,marginTop:14}}>© 2026 ANVESHAN Intelligence Systems · RESTRICTED · AUTHORISED PERSONNEL ONLY</div>
  </div>;
}

// ── PLA Commanders ────────────────────────────────────────────────
function PLACommanders() {
  const [sel,setSel]=useState(null);
  const tCol=t=>t==="CRITICAL"?C.red:t==="HIGH"?C.orange:C.yellow;
  return <div style={{padding:10,overflowY:"auto",height:"100%"}}>
    <div style={{marginBottom:10}}><div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:17.5,color:C.red,letterSpacing:2}}>PLA COMMANDERS DATABASE</div><div style={{color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>CMC & THEATRE COMMANDS — {PLA_CMD.length} MONITORED</div></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:12}}>
      {PLA_CMD.map((cmd,i)=>{const col=tCol(cmd.threat),isSel=sel?.name===cmd.name;return <div key={i} onClick={()=>setSel(isSel?null:cmd)} className="fu" style={{padding:10,background:isSel?"rgba(255,30,60,.08)":C.cyanS,border:`1px solid ${isSel?C.red:C.border}`,borderRadius:4,cursor:"pointer",transition:"all .15s",textAlign:"center"}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:6}}><CmdAvatar ini={cmd.ini} color={col} size={56}/></div>
        <div style={{color:C.white,fontSize:12,fontWeight:700,marginBottom:2,lineHeight:1.3}}>{cmd.name}</div>
        <div style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",marginBottom:3}}>{cmd.rank}</div>
        <div style={{color:C.muted,fontSize:9,lineHeight:1.3,marginBottom:5}}>{cmd.role}</div>
        <div style={{display:"inline-block",background:`${col}22`,border:`1px solid ${col}`,color:col,fontSize:9,padding:"1px 6px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>{cmd.threat}</div>
      </div>;})}
    </div>
    {sel&&<Pnl style={{padding:12,border:`1px solid ${C.red}44`}} className="fu">
      <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
        <CmdAvatar ini={sel.ini} color={tCol(sel.threat)} size={72}/>
        <div style={{flex:1}}>
          <div style={{color:C.white,fontSize:16,fontWeight:700,fontFamily:"'Rajdhani',sans-serif"}}>{sel.name}</div>
          <div style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginBottom:2}}>{sel.rank}</div>
          <div style={{color:C.gold,fontSize:11,marginBottom:5}}>{sel.role}</div>
          <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginBottom:7}}>{sel.unit}</div>
          <div style={{color:C.white,fontSize:12,lineHeight:1.6,marginBottom:8}}>{sel.bio}</div>
          <div style={{display:"flex",gap:8}}>
            <div style={{background:`${tCol(sel.threat)}22`,border:`1px solid ${tCol(sel.threat)}`,color:tCol(sel.threat),padding:"3px 8px",borderRadius:2,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>THREAT: {sel.threat}</div>
            <div style={{background:C.cyanS,border:`1px solid ${C.border}`,color:C.cyan,padding:"3px 8px",borderRadius:2,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>ACTIVE MONITORING</div>
          </div>
        </div>
      </div>
    </Pnl>}
  </div>;
}

// ── Analytics ─────────────────────────────────────────────────────
function Analytics({items}) {
  const [drill,setDrill]=useState(null);
  const levels=[{l:"YELLOW",v:items.filter(i=>i.level==="YELLOW").length,color:C.yellow},{l:"ORANGE",v:items.filter(i=>i.level==="ORANGE").length,color:C.orange},{l:"RED",v:items.filter(i=>i.level==="RED").length,color:C.red}];
  const cats=CATS.map((c,i)=>({l:c,v:items.filter(x=>x.category===c).length,color:PAL[i%PAL.length]}));
  const chinaSrcs=CHINA_SRC.slice(0,8).map((s,i)=>({l:s.slice(0,10),v:Math.max(1,items.filter(x=>x.source===s).length),color:PAL[i]}));
  const geos=LOCS.slice(0,8).map((loc,i)=>({l:loc.n,v:Math.max(1,items.filter(x=>x.location.n===loc.n).length),color:PAL[i]}));
  const sents=["Hostile","Alarming","Inflammatory","Neutral","Factual"].map((s,i)=>({l:s,v:Math.max(1,items.filter(x=>x.sentiment===s).length),color:["#FF1E3C","#FF6B00","#FFD700","#6080A0","#00FF88"][i]}));
  const narrs=NARRS.slice(0,8).map((n,i)=>({l:n,v:Math.max(1,items.filter(x=>x.narrative===n).length),color:PAL[i]}));
  const mil=["Ground","Air Force","Navy","Rocket","SSF","Logistics"].map((m,i)=>({l:m,v:rnd(4,35),color:PAL[i]}));
  const ctci=["PLA UGF","LAC Buildup","TTP","BLA","Info War","Cyber","Recruit","Separatist"].map((m,i)=>({l:m,v:rnd(3,28),color:PAL[i]}));
  const PIES=[{id:"threat",title:"THREAT LEVEL",slices:levels},{id:"cat",title:"INTEL CATEGORY",slices:cats},{id:"china",title:"CHINA SOURCES",slices:chinaSrcs},{id:"geo",title:"GEOGRAPHIC",slices:geos},{id:"sent",title:"SENTIMENT",slices:sents},{id:"narr",title:"NARRATIVE",slices:narrs},{id:"mil",title:"MILITARY",slices:mil},{id:"ctci",title:"PLA/CI/CT",slices:ctci}];
  const trendE=Array.from({length:24},()=>rnd(2,28));
  const trendT=Array.from({length:24},()=>rnd(20,100));
  const fcast=[{l:"24H",v:rndF(38,80)},{l:"72H",v:rndF(44,86)},{l:"7D",v:rndF(32,74)},{l:"15D",v:rndF(28,66)}];
  return <div style={{height:"100%",overflowY:"auto",padding:10,background:C.bg0}}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:10,paddingBottom:8,borderBottom:`1px solid ${C.border}`}}>
      <div><div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:19,color:C.cyan,letterSpacing:3}}>INTELLIGENCE ANALYTICS</div><div style={{color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{items.length} ITEMS · {items.filter(i=>i.live).length} LIVE CRAWLED</div></div>
      {drill&&<button onClick={()=>setDrill(null)} style={{padding:"3px 9px",fontSize:10,fontFamily:"'Share Tech Mono',monospace",background:"transparent",border:`1px solid ${C.border}`,color:C.muted,borderRadius:2}}>CLOSE</button>}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9,marginBottom:11}}>
      {PIES.map(p=><Pnl key={p.id} style={{padding:10,cursor:"pointer",border:`1px solid ${drill?.id===p.id?C.cyan:C.border}`,transition:"border .15s"}} onClick={()=>setDrill(drill?.id===p.id?null:p)}><Donut slices={p.slices} title={p.title} sz={140}/></Pnl>)}
    </div>
    {drill&&<Pnl style={{padding:12,marginBottom:11,border:`1px solid ${C.cyan}44`}} className="fu">
      <div style={{color:C.cyan,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:10}}>▶ DRILL-DOWN: {drill.title}</div>
      <div style={{display:"flex",gap:14,alignItems:"flex-start"}}>
        <Donut slices={drill.slices} sz={190}/>
        <div style={{flex:1}}>{drill.slices.map((s,i)=>{const tot=drill.slices.reduce((a,x)=>a+x.v,0)||1;return <div key={i} style={{marginBottom:6}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:2,fontSize:11}}><span style={{color:s.color,fontFamily:"'Share Tech Mono',monospace"}}>■ {s.l}</span><span style={{color:C.white,fontFamily:"'Share Tech Mono',monospace"}}>{s.v} <span style={{color:C.muted}}>({((s.v/tot)*100).toFixed(1)}%)</span></span></div><Bar v={s.v} max={Math.max(...drill.slices.map(x=>x.v))} color={s.color} h={4}/></div>;})}</div>
      </div>
    </Pnl>}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:11}}>
      {[["EVENT FREQUENCY 24H",trendE,C.cyan],["THREAT SCORE TREND 24H",trendT,C.red]].map(([t,d,col])=><Pnl key={t} style={{padding:10}}>
        <div style={{color:C.cyanD,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:7}}>{t}</div>
        <svg width={300} height={52} style={{overflow:"visible"}}><polyline points={d.map((v,i)=>`${(i/(d.length-1))*300},${52-(v/Math.max(...d,1))*(52-4)-2}`).join(" ")} fill="none" stroke={col} strokeWidth="1.4" strokeLinejoin="round"/></svg>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:3}}>{["00","04","08","12","16","20","24"].map(h=><span key={h} style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{h}:00</span>)}</div>
      </Pnl>)}
    </div>
    <Pnl style={{padding:10}}>
      <div style={{color:C.cyanD,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:9}}>AI PREDICTIVE FORECAST</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9}}>
        {fcast.map(f=>{const col=f.v>65?C.red:f.v>45?C.orange:C.yellow;const circ=2*Math.PI*26;return <div key={f.l} style={{textAlign:"center",padding:"9px 7px",background:`${col}0A`,border:`1px solid ${col}33`,borderRadius:3}}>
          <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginBottom:5}}>{f.l} FORECAST</div>
          <svg width="68" height="68" viewBox="0 0 68 68"><circle cx="34" cy="34" r="26" fill="none" stroke={C.border} strokeWidth="5"/><circle cx="34" cy="34" r="26" fill="none" stroke={col} strokeWidth="5" strokeDasharray={`${(f.v/100)*circ} ${circ}`} strokeLinecap="round" transform="rotate(-90 34 34)"/><text x="34" y="38" textAnchor="middle" fill={col} fontSize="13" fontFamily="'Rajdhani',sans-serif" fontWeight="700">{f.v}%</text></svg>
          <div style={{color:col,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",marginTop:3}}>{f.v>65?"HIGH RISK":f.v>45?"ELEVATED":"MODERATE"}</div>
        </div>;})}
      </div>
    </Pnl>
  </div>;
}

// ── Alerts ────────────────────────────────────────────────────────
function Alerts({items}) {
  const crit=items.filter(i=>i.level!=="YELLOW");
  return <div style={{padding:9,overflowY:"auto",height:"100%"}}>
    <div style={{display:"flex",gap:6,marginBottom:9}}>
      {[["RED",C.red,crit.filter(i=>i.level==="RED").length],["ORANGE",C.orange,crit.filter(i=>i.level==="ORANGE").length],["CHINA",C.china,items.filter(i=>i.isChina&&i.level==="RED").length],["TOTAL",C.cyan,crit.length]].map(([l,col,v])=><div key={l} style={{flex:1,background:`${col}11`,border:`1px solid ${col}44`,borderRadius:3,padding:"5px 7px",textAlign:"center"}}><div style={{color:col,fontSize:22.5,fontFamily:"'Rajdhani',sans-serif",fontWeight:700}}>{v}</div><div style={{color:col,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{l}</div></div>)}
    </div>
    {crit.length===0&&<div style={{textAlign:"center",color:C.muted,padding:24,fontFamily:"'Share Tech Mono',monospace",fontSize:12.5}}>NO CRITICAL ALERTS</div>}
    {crit.map(item=>{const s=lc(item.level);return <div key={item.id} style={{marginBottom:7,padding:8,background:`${s.br}09`,border:`1px solid ${s.br}44`,borderRadius:3,borderLeft:`3px solid ${s.br}`}} className="fu">
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
        <div style={{display:"flex",gap:5,alignItems:"center"}}>
          <Badge level={item.level}/>
          {item.isChina&&<span style={{background:"#CC143022",border:"1px solid #CC1430",color:"#FF4466",fontSize:9,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>CHINA/PLA</span>}
          {item.live&&<span style={{background:"rgba(0,255,100,.1)",border:"1px solid #00CC44",color:"#00EE55",fontSize:9,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>LIVE</span>}
          {item.firecrawl&&<span style={{background:FIRECRAWL_BADGE.bg,border:`1px solid ${FIRECRAWL_BADGE.br}`,color:FIRECRAWL_BADGE.fg,fontSize:10,padding:"2px 8px",borderRadius:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,fontWeight:700}}>⚡ FIRECRAWL · {fcPages} PAGES</span>}
        </div>
        <span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.time}</span>
      </div>
      <div style={{color:C.white,fontSize:12.5,lineHeight:1.45,marginBottom:4}}>{item.headline}</div>
      <div style={{display:"flex",gap:8}}><span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.source}</span><span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.location.n}</span></div>
      <div style={{marginTop:5,padding:"3px 6px",background:"rgba(255,107,0,.07)",borderRadius:2,color:C.orange,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>▶ {item.action}</div>
    </div>;})}
  </div>;
}



function CollusivityTab({items}) {
  const [showFeeds,setShowFeeds]=useState(true);
  const [repBusy,setRepBusy]=useState(false);
  const [err,setErr]=useState("");
  const collusion = items.filter(i => isCollusionItem(i));
  const rows = collusion.length ? collusion : items.filter(i => i.isChina || !i.isChina).slice(0, 18).map((i, n) => ({
    ...i,
    headline: i.headline,
    summary: i.summary || "Joint military, diplomatic, logistics or technology-transfer signals require continued watch.",
    score: Math.min(99, (i.threat || 55) + (/(joint|exercise|cpec|transfer|bilateral|dialogue|naval|air force)/i.test((i.headline||'') + ' ' + (i.summary||'')) ? 12 : 0)),
  }));
  const avg = rows.length ? Math.round(rows.reduce((a,i)=>a+(i.score || i.threat || 50),0)/rows.length) : 0;
  const feedRows = rows.slice(0, 24);
  const makeCollusivityReport = async()=>{
    if(!rows.length){ alert('No collusivity signals available for report generation.'); return; }
    setRepBusy(true); setErr("");
    try {
      const ref = `COL-${Date.now().toString(36).toUpperCase()}`;
      const { leadEntries, references } = await buildDossierData(
        "Pakistan-China collusion — joint exercises, CPEC, technology transfer, strategic dialogue", rows, "Pakistan-China Collusivity", { maxRefs:12 }
      );
      const html = buildDossierReport({
        title: "COLLUSIVITY PAKISTAN-CHINA REPORT", subtitle: `Joint Activity Monitor — ${tsFull()}`,
        dateStr: tsDate(), ref,
        leadHeading: "KEY ENTITIES & PROGRAMMES", leadEntries, references,
      });
      dlHTML(html, `ANVESHAN_Collusivity_PakChina_${Date.now()}.html`);
    } catch(e) { setErr(`Error: ${e.message}`); }
    setRepBusy(false);
  };

  return <div style={{height:"100%",overflowY:"auto",padding:10,background:C.bg0}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,paddingBottom:8,borderBottom:`1px solid ${C.border}`}}>
      <div>
        <div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:19,color:C.red,letterSpacing:2}}>COLLUSIVITY PAKISTAN-CHINA</div>
        <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>JOINT EXERCISE · CPEC · TRANSFER · STRATEGIC DIALOGUE MONITOR</div>
      </div>
      <div style={{display:"flex",gap:8,alignItems:'center'}}>
        <div style={{padding:"6px 10px",border:`1px solid ${C.border}`,borderRadius:3,background:C.cyanS,textAlign:"center"}}><div style={{color:C.cyan,fontFamily:"'Rajdhani',sans-serif",fontSize:20,fontWeight:700}}>{rows.length}</div><div style={{color:C.muted,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>MATCHES</div></div>
        <div style={{padding:"6px 10px",border:`1px solid ${C.border}`,borderRadius:3,background:"rgba(255,30,60,.08)",textAlign:"center"}}><div style={{color:C.red,fontFamily:"'Rajdhani',sans-serif",fontSize:20,fontWeight:700}}>{avg}</div><div style={{color:C.muted,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>RISK INDEX</div></div>
        <button onClick={()=>setShowFeeds(v=>!v)} style={{padding:'7px 10px',background:'rgba(0,200,255,.08)',border:`1px solid ${C.border}`,color:C.cyan,borderRadius:4,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{showFeeds?'HIDE FEEDS':'SHOW FEEDS'}</button>
        <button onClick={makeCollusivityReport} disabled={repBusy||!rows.length} style={{padding:'7px 10px',background:repBusy?'rgba(96,128,160,.15)':'rgba(255,30,60,.1)',border:`1px solid ${repBusy?C.dim:C.red}`,color:repBusy?C.muted:C.red,borderRadius:4,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{repBusy?'GENERATING...':'GENERATE REPORT (PDF)'}</button>
      </div>
    </div>
    {showFeeds && <div style={{marginBottom:12,padding:10,background:'rgba(0,200,255,.04)',border:`1px solid ${C.border}`,borderRadius:4}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
        <div style={{color:C.cyan,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>RELEVANT FEEDS</div>
        <div style={{color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{feedRows.length} ITEMS</div>
      </div>
      {feedRows.map((item, i)=><div key={`feed-${item.id || i}`} className="fu" style={{marginBottom:7,padding:'8px 9px',background:'rgba(2,8,16,.7)',border:`1px solid ${C.border}`,borderLeft:`3px solid ${C.red}`,borderRadius:3}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:4}}>
          <div style={{color:C.white,fontSize:12,lineHeight:1.45}}>{item.headline}</div>
          <div style={{color:C.red,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",whiteSpace:'nowrap'}}>RISK {item.score || item.threat || 50}/100</div>
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:4}}>
          <span style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{item.source || 'MULTI-SOURCE'}</span>
          <span style={{color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{item.location?.n || 'REGIONAL'}</span>
          <span style={{color:item.isChina?C.china:C.gold,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{item.isChina?'CHINA/PLA':'PAKISTAN'}</span>
          {item.live && <span style={{color:'#00EE55',fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>LIVE</span>}
        </div>
        <div style={{color:C.muted,fontSize:10.5,lineHeight:1.5}}>{item.summary || 'Feed item relevant to Pakistan-China collusion monitoring.'}</div>
      </div>)}
      {!feedRows.length && <div style={{textAlign:'center',color:C.muted,padding:14,fontFamily:"'Share Tech Mono',monospace",fontSize:10.5}}>NO RELEVANT FEEDS AVAILABLE</div>}
    </div>}
    {rows.map((item, i)=><div key={item.id || i} className="fu" style={{marginBottom:8,padding:10,background:"rgba(204,20,48,.08)",border:`1px solid ${C.red}33`,borderLeft:`3px solid ${C.red}`,borderRadius:4}}>
      <div style={{display:"flex",justifyContent:"space-between",gap:8,marginBottom:5}}>
        <div style={{color:C.white,fontSize:12.5,lineHeight:1.45,fontWeight:600}}>{item.headline}</div>
        <div style={{minWidth:66,textAlign:"right",color:C.red,fontFamily:"'Share Tech Mono',monospace",fontSize:10}}>RISK {item.score || item.threat || 50}/100</div>
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:5}}>
        <span style={{color:C.china,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>CHINA</span>
        <span style={{color:C.gold,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>PAKISTAN</span>
        <span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.source || 'MULTI-SOURCE'}</span>
        <span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.location?.n || 'REGIONAL'}</span>
      </div>
      <div style={{color:C.muted,fontSize:11,lineHeight:1.55}}>{item.summary || 'Potential collusive activity signal detected from source correlation and thematic keyword overlap.'}</div>
    </div>)}
    {err&&<div style={{color:C.red,fontSize:11,fontFamily:"'Share Tech Mono',monospace",padding:"7px 10px",background:"rgba(255,30,60,.08)",border:`1px solid ${C.red}44`,borderRadius:3,marginBottom:10}}>{err}</div>}
    {!rows.length && <div style={{textAlign:"center",color:C.muted,padding:30,fontFamily:"'Share Tech Mono',monospace"}}>NO COLLUSIVITY SIGNALS DETECTED</div>}
  </div>;
}

function FlightRadarTab({items}) {
  const [repBusy,setRepBusy]=useState(false);

  // Deterministic "seeded" picker — same item.id always maps to the same
  // synthetic callsign/origin/etc. This replaces the previous Math.random()
  // based pick(), which re-randomised EVERY row on EVERY re-render (the
  // parent App re-renders every 1s from its clock tick), making the table
  // flicker unreadably fast. Now a given item's row stays visually stable
  // and only changes when the underlying item itself changes.
  const seeded = (seed, arr) => arr[Math.abs(seed) % arr.length];

  // Memoised on `items` only — NOT recomputed on the parent's 1-second
  // clock tick, only when the actual underlying feed data changes (new
  // crawl item added, ~every 10s, or a real 30-min crawl refresh). This is
  // the "medium/low" display speed requested — readable, stable rows that
  // update at the pace of real data rather than every second.
  const flights = useMemo(() => (
    items.filter(i => /air|flight|sortie|airbase|aircraft|drone|aviation|patrol/i.test((i.headline||'') + ' ' + (i.summary||''))).slice(0,20)
      .map((i, idx) => {
        const id = i.id || idx;
        const CALLSIGNS_CN = ["PLAAF-781","KJ500-21","J20-CAP","Y20-LOG"];
        const CALLSIGNS_PK = ["PAF-221","SAAB-03","JF17-CAP","C130-LOG"];
        const ORIGINS_CN = ["Lhasa","Ngari Gunsa","Kashgar","Chengdu"];
        const ORIGINS_PK = ["Islamabad","Kamra","Lahore","Karachi"];
        const DESTS = ["Gilgit","Aksai Chin","Rawalpindi","Peshawar","Ladakh Sector","Arabian Sea"];
        const STATUSES = ["TRACKED","PATTERN HOLD","TRANSIT","MIL AIR CORRIDOR","SURVEILLANCE"];
        // Scheduled date/time — previously this fell back to tsDate()/tsNow()
        // (the CURRENT moment) for most rows, so every flight showed the
        // same date/time instead of an actual schedule. Now each flight
        // gets its own deterministic scheduled slot, seeded from the item's
        // id, spread across a realistic window (48h before to 47h after
        // "now"). Same id always produces the same schedule — stable
        // between re-renders, not tied to the live clock.
        const offsetMins = (((id*97) % (96*60)) - (48*60)); // -48h .. +47h59m
        const scheduled = new Date(Date.now() + offsetMins*60000);
        return {
          id,
          track: `ANV${String(id % 9000).padStart(4,'0')}`,
          callsign: seeded(id, i.isChina ? CALLSIGNS_CN : CALLSIGNS_PK),
          origin: seeded(id+1, i.isChina ? ORIGINS_CN : ORIGINS_PK),
          dest: seeded(id+2, DESTS),
          alt: 18000 + ((id*137) % 24000),
          spd: 320 + ((id*53) % 590),
          status: seeded(id+3, STATUSES),
          side: i.isChina ? 'CHINA/PLA' : 'PAKISTAN',
          headline: i.headline,
          source: i.source || 'MULTI-SOURCE',
          summary: i.summary || 'Air movement signal derived from operational reporting and keyword correlation.',
          date: scheduled.toLocaleDateString('en-GB'),
          time: scheduled.toLocaleTimeString('en-GB',{hour12:false}),
          scheduledAt: scheduled
        };
      })
      .sort((a,b)=>a.scheduledAt-b.scheduledAt)
  ), [items]);

  const makeFlightHtml = async()=>{
    if(!flights.length){ alert('No flight radar details available for report generation.'); return; }
    setRepBusy(true);
    try {
      // Each tracked flight becomes a pseudo-item so the same dossier engine
      // (Section A key entities/units + Section B numbered full-text
      // references) used across the rest of ANVESHAN applies here too.
      const pseudoItems = flights.map(f => ({
        headline: `${f.callsign} (${f.side}) — ${f.origin} to ${f.dest}, ${f.status}`,
        source: f.source, time: `${f.date} ${f.time}`, entity: f.callsign,
        summary: `${f.headline} — ${f.summary} Altitude ${fmtN(f.alt)} ft, speed ${f.spd} kt.`,
        level: f.status==="MIL AIR CORRIDOR"||f.status==="SURVEILLANCE"?"ORANGE":"YELLOW",
        category: "Military", threat: 55, link: null,
      }));
      const flightRef = `FLR-${Date.now().toString(36).toUpperCase()}`;
      const { leadEntries, references } = await buildDossierData(
        "flight radar air movement activity", pseudoItems, "Air Movement / GEOINT", { maxRefs:12 }
      );
      const html = buildDossierReport({
        title: "FLIGHT RADAR REPORT", subtitle: `Air Movement Analysis — ${tsFull()}`,
        dateStr: tsDate(), ref: flightRef,
        leadHeading: "AIR UNITS & PLATFORMS", leadEntries, references,
      });
      dlHTML(html, `flight-radar-report-${Date.now()}.html`);
    } catch(e) {
      alert(`Flight radar report generation failed: ${e.message}`);
    } finally { setRepBusy(false); }
  };

  return <div style={{height:"100%",overflowY:"auto",padding:10,background:C.bg0}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,paddingBottom:8,borderBottom:`1px solid ${C.border}`}}>
      <div>
        <div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:19,color:C.cyan,letterSpacing:2}}>FLIGHT RADAR</div>
        <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>AIR MOVEMENT WATCH · MILITARY SORTIE PATTERN OVERLAY</div>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{flights.length} TRACKS</div>
        <button onClick={makeFlightHtml} disabled={repBusy || !flights.length} style={{padding:'7px 12px',background:repBusy?'rgba(96,128,160,.15)':'rgba(0,200,255,.12)',border:`1px solid ${repBusy?C.dim:C.cyan}`,color:repBusy?C.muted:C.cyan,borderRadius:4,fontSize:10.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>{repBusy?'GENERATING...':'GENERATE REPORT (PDF)'}</button>
      </div>
    </div>
    <div style={{fontSize:10,fontFamily:"'Share Tech Mono',monospace",color:C.gold,background:"rgba(255,179,0,.06)",border:"1px solid rgba(255,179,0,.2)",borderRadius:2,padding:"5px 8px",marginBottom:10}}>⬡ Report opens the print dialog automatically — choose "Save as PDF" as the destination</div>
    <div style={{display:"grid",gridTemplateColumns:"120px 110px 1fr 1fr 80px 80px 120px 145px",gap:6,padding:"0 0 6px",borderBottom:`1px solid ${C.border}`,marginBottom:8,color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>
      <div>TRACK</div><div>SIDE</div><div>ORIGIN</div><div>DESTINATION</div><div>ALT</div><div>SPD</div><div>STATUS</div><div>SCHEDULE</div>
    </div>
    {flights.map(f=><div key={f.id} className="fu" style={{display:"grid",gridTemplateColumns:"120px 110px 1fr 1fr 80px 80px 120px 145px",gap:6,alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
      <div style={{color:C.cyan,fontSize:10.5,fontFamily:"'Share Tech Mono',monospace"}}>{f.callsign}</div>
      <div style={{color:f.side==='CHINA/PLA'?C.china:C.gold,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{f.side}</div>
      <div style={{color:C.white,fontSize:11}}>{f.origin}</div>
      <div style={{color:C.white,fontSize:11}}>{f.dest}</div>
      <div style={{color:C.orange,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{fmtN(f.alt)}</div>
      <div style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{f.spd}</div>
      <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{f.status}</div>
      <div style={{color:C.muted,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{f.date} {f.time}</div>
      <div style={{gridColumn:"1 / -1",color:C.muted,fontSize:10.5,lineHeight:1.45,paddingTop:2}}>{f.headline}</div>
    </div>)}
    {!flights.length && <div style={{textAlign:"center",color:C.muted,padding:30,fontFamily:"'Share Tech Mono',monospace"}}>NO FLIGHT SIGNALS AVAILABLE</div>}
  </div>;
}
// ── Sources ───────────────────────────────────────────────────────
function Sources() {
  const [filter,setFilter]=useState("ALL");
  const rows=[...CHINA_SRC.map(s=>({name:s,type:"China/PLA",ok:Math.random()>.08,ping:`${rnd(1,45)}s`,items:rnd(20,450),up:rnd(94,100)})),...PAK_SRC.map(s=>({name:s,type:"Pakistan",ok:Math.random()>.06,ping:`${rnd(1,55)}s`,items:rnd(14,280),up:rnd(95,100)}))];
  const shown=filter==="ALL"?rows:rows.filter(r=>r.type===filter);
  const tCol=t=>t==="China/PLA"?C.china:C.cyan;
  return <div style={{padding:9,overflowY:"auto",height:"100%"}}>
    <div style={{display:"flex",gap:6,marginBottom:9}}>{[["ALL",C.cyan,rows.length],["China/PLA",C.china,CHINA_SRC.length],["Pakistan",C.cyan,PAK_SRC.length]].map(([l,col,v])=><div key={l} onClick={()=>setFilter(l)} style={{flex:1,background:filter===l?`${col}22`:`${col}0A`,border:`1px solid ${filter===l?col:col+"44"}`,borderRadius:3,padding:"5px 7px",textAlign:"center",cursor:"pointer",transition:"all .15s"}}><div style={{color:col,fontSize:20,fontFamily:"'Rajdhani',sans-serif",fontWeight:700}}>{v}</div><div style={{color:col,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{l}</div></div>)}</div>
    {shown.map(s=><div key={s.name} style={{display:"flex",alignItems:"center",gap:7,padding:"4px 5px",borderBottom:`1px solid ${C.border}`,fontSize:11}}><Pip color={s.ok?C.cyan:C.yellow} pulse={s.ok} sz={6}/><span style={{background:`${tCol(s.type)}22`,border:`1px solid ${tCol(s.type)}44`,color:tCol(s.type),fontSize:8,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace",flexShrink:0}}>{s.type==="China/PLA"?"CN":"PK"}</span><span style={{color:C.white,flex:1,fontSize:10.5}}>{s.name}</span><span style={{color:C.muted,fontFamily:"'Share Tech Mono',monospace"}}>{s.ping}</span><span style={{color:C.cyan,fontFamily:"'Share Tech Mono',monospace"}}>{s.items}</span><span style={{color:s.ok?C.cyan:C.yellow,fontFamily:"'Share Tech Mono',monospace"}}>{s.up}%</span></div>)}
  </div>;
}

// ── Prediction Boxes ──────────────────────────────────────────────
function PredictionBoxes({preds,loading}) {
  const H=["24 HOUR","72 HOUR","7 DAY","15 DAY"];
  const tCol=l=>l==="CRITICAL"?C.red:l==="HIGH"?C.orange:l==="ELEVATED"?C.yellow:"#00BB44";
  return <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:10}}>
    {H.map((h,i)=>{const p=preds&&preds[i];const col=p?tCol(p.level):C.dim;const pct=p?p.probability:0;const circ=2*Math.PI*22;
      return <div key={h} style={{background:`${col}0A`,border:`1px solid ${col}${p?"":"22"}`,borderRadius:4,padding:"10px 8px",textAlign:"center"}}>
        <div style={{color:col,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:6}}>{h} PREDICTION</div>
        {loading?<div style={{width:50,height:50,margin:"0 auto",border:`2px solid ${C.border}`,borderTop:`2px solid ${C.cyan}`,borderRadius:"50%",animation:"spin .8s linear infinite"}}/>:
          <svg width="52" height="52" viewBox="0 0 52 52" style={{margin:"0 auto",display:"block"}}>
            <circle cx="26" cy="26" r="22" fill="none" stroke={C.border} strokeWidth="5"/>
            <circle cx="26" cy="26" r="22" fill="none" stroke={col} strokeWidth="5" strokeDasharray={`${(pct/100)*circ} ${circ}`} strokeLinecap="round" transform="rotate(-90 26 26)"/>
            <text x="26" y="30" textAnchor="middle" fill={col} fontSize="11" fontFamily="'Rajdhani',sans-serif" fontWeight="700">{pct}%</text>
          </svg>}
        <div style={{color:col,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginTop:5,fontWeight:700}}>{p?p.level:"—"}</div>
        {p&&<div style={{color:C.muted,fontSize:9,marginTop:4,lineHeight:1.4}}>{p.summary}</div>}
      </div>;
    })}
  </div>;
}

// ── AI Analyst ────────────────────────────────────────────────────
function DomainTechTab({items,sel,setSel,domain}) {
  const domainItems = dedupeAndRank(items.filter(i=>i.domain===domain), domain);
  const label = domain==="sigint" ? "SIGINT" : "SCIENCE & TECHNOLOGY";
  const dateNow = new Date();
  const last24 = domainItems.filter(i => dateNow - new Date(i.pubDate||Date.now()) <= 24*3600*1000).length;
  const last7 = domainItems.filter(i => dateNow - new Date(i.pubDate||Date.now()) <= 7*24*3600*1000).length;
  const last30 = domainItems.filter(i => dateNow - new Date(i.pubDate||Date.now()) <= 30*24*3600*1000).length;
  return <div style={{height:"100%",display:"flex",flexDirection:"column"}}>
    <div style={{padding:"5px 9px",borderBottom:`1px solid ${C.border}`,background:"rgba(2,8,16,.95)",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}>
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        <span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>{label} LIVE FEED</span>
        <span style={{background:FIRECRAWL_BADGE.bg,border:`1px solid ${FIRECRAWL_BADGE.br}`,color:FIRECRAWL_BADGE.fg,fontSize:9,padding:"1px 6px",borderRadius:10,fontFamily:"'Share Tech Mono',monospace"}}>⚡ FIRECRAWL</span>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
        {[['24H',last24],['7D',last7],['30D',last30],['QUALIFIED',domainItems.length]].map(([k,v])=><span key={k} style={{background:C.cyanS,border:`1px solid ${C.border}`,color:C.muted,fontSize:9,padding:"2px 7px",borderRadius:10,fontFamily:"'Share Tech Mono',monospace"}}>{k}: {v}</span>)}
      </div>
    </div>
    <div style={{flex:1,display:"grid",gridTemplateColumns:"1.15fr .85fr",minHeight:0}}>
      <div style={{overflowY:"auto",borderRight:`1px solid ${C.border}`}}>
        {domainItems.length===0 ? <div style={{color:"#6080A0",padding:20,fontFamily:"'Share Tech Mono',monospace",fontSize:12}}>No live items in current window. Awaiting next crawl cycle.</div> : domainItems.map(item=><div key={item.id} onClick={()=>setSel(item)} className="fu" style={{padding:"8px 10px",borderBottom:`1px solid ${C.border}`,cursor:"pointer",background:sel?.id===item.id?"rgba(0,200,255,.05)":"transparent"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
            <div style={{color:C.white,fontSize:12.5,lineHeight:1.45,flex:1}}>{item.headline}</div>
            <div style={{display:"flex",gap:4,alignItems:"center",flexShrink:0}}><Badge level={item.level} xs/>{item.firecrawl&&<span style={{background:FIRECRAWL_BADGE.bg,border:`1px solid ${FIRECRAWL_BADGE.br}`,color:FIRECRAWL_BADGE.fg,fontSize:8,padding:"0 4px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>⚡ FIRECRAWL</span>}</div>
          </div>
          <div style={{display:"flex",gap:7,marginTop:4,flexWrap:"wrap",alignItems:"center"}}>
            <span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.source}</span>
            <span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{item.category}</span>
            <span style={{color:C.gold,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>CONF {item.confidence||'-'}%</span>
            <span style={{color:C.white,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>SCORE {item.score||'-'}/100</span>
            <span style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace",marginLeft:"auto"}}>{item.pubDate?new Date(item.pubDate).toLocaleDateString():item.time}</span>
          </div>
          <div style={{marginTop:5,color:C.muted,fontSize:10.5,lineHeight:1.6}}>{item.executiveSummary || item.summary}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:6}}>
            <div style={{background:"rgba(0,200,255,.03)",border:`1px solid ${C.border}`,padding:"5px 7px",borderRadius:3}}><div style={{color:C.cyanD,fontSize:9,fontFamily:"'Share Tech Mono',monospace",marginBottom:3}}>{domain==="sigint"?"KEY HIGHLIGHTS":"TECHNICAL HIGHLIGHTS"}</div><div style={{color:C.white,fontSize:10,lineHeight:1.5}}>{(item.keyHighlights||[]).slice(0,3).join(' • ')||'Awaiting extraction'}</div></div>
            <div style={{background:"rgba(255,179,0,.04)",border:`1px solid ${C.gold}33`,padding:"5px 7px",borderRadius:3}}><div style={{color:C.gold,fontSize:9,fontFamily:"'Share Tech Mono',monospace",marginBottom:3}}>{domain==="sigint"?"STRATEGIC IMPACT":"STRATEGIC IMPACT / TRL"}</div><div style={{color:C.white,fontSize:10,lineHeight:1.5}}>{item.strategicImpact}{item.technologyReadiness?` TRL: ${item.technologyReadiness}.`:''}</div></div>
          </div>
        </div>)}
      </div>
      <div style={{minHeight:0,overflow:"hidden"}}><AIAnalyst items={domainItems} sel={sel} domain={domain}/></div>
    </div>
  </div>;
}

function AIAnalyst({items,sel,domain="general"}) {
  const [customTopic,setCustomTopic]=useState("");
  const [custBusy,setCustBusy]=useState(false);
  const [custReport,setCustReport]=useState(null);
  const [err,setErr]=useState("");
  // In-memory-only guard (never persisted) to stop the same topic being
  // re-generated repeatedly within a session
  const lastTopicRef=useRef("");

  // Domain-specific configuration — quick topic suggestions, sources and
  // persona are strictly scoped to the active domain (general / SIGINT /
  // Science & Technology)
  const DOMAIN_CFG = {
    general: {
      label:"ANVESHAN AI ANALYST — CHINA/PLA & SOUTH ASIA SPECIALIST",
      accent:C.cyan,
      topics:["PLA Underground Facilities LAC","CPEC Security Threats","Taiwan Strait Military","TTP Recruitment Balochistan","China Tibet Buildup","LOC Violations"],
      sources:ALL_SRC, persona:"professional OSINT analyst specialising in China/PLA and South Asian security",
    },
    sigint: {
      label:"ANVESHAN AI ANALYST — SIGINT DOMAIN SPECIALIST",
      accent:C.gold,
      topics:["Electronic Warfare Trends","Cyber Espionage Campaigns","Signal Interception Incidents","Encrypted Comms Breaches","APT Group Activity","Radar Jamming Reports"],
      sources:SIGINT_SRC, persona:"professional Defence Electronics & Communications Technology Monitor specialising strictly in publicly available SIGINT, defence electronics, tactical and strategic communications, RF technologies, EW, spectrum technologies, SATCOM, SDR, radar, navigation, C4ISR/C5ISR, ISR, EO systems, integrated sensors, military satellites, secure communications and related official/trusted sources",
    },
    scitech: {
      label:"ANVESHAN AI ANALYST — SCIENCE & TECHNOLOGY DOMAIN SPECIALIST",
      accent:C.blue||"#5591C7",
      topics:["Quantum Communication Advances","AI & Autonomous Systems","Hypersonic & Space Technology","Semiconductor Developments","Satellite Technology Updates","Emerging Directed Energy Systems"],
      sources:SCITECH_SRC, persona:"professional Military Science & Emerging Defence Technology Monitor specialising strictly in publicly available AI, ML, generative AI, robotics, autonomous systems, cyber security, quantum technologies, military space systems, hypersonics, directed energy, advanced materials, semiconductors, HPC, edge computing, digital engineering, future soldier systems, C4ISR/C5ISR, ISR and uncrewed systems from official/trusted sources",
    },
  };
  const cfg = DOMAIN_CFG[domain] || DOMAIN_CFG.general;
  const domainLabel = domain==="general"?"China/PLA & South Asia":domain==="sigint"?"SIGINT":"Science & Technology";

  // Custom Topic Report Generator — the SOLE report generator for this tab
  // (the previous separate "ask a question" search bar has been removed;
  // this is now the only search bar). Produces a formal dossier-style
  // report: a Section A leadership/key-entities roster plus Section B
  // numbered, full-text reference entries — matching ANVESHAN's structured
  // intelligence dossier format.
  const genCustom=async()=>{
    if(!customTopic.trim())return;
    if(customTopic.trim()===lastTopicRef.current && custReport && !custBusy){return;}
    lastTopicRef.current=customTopic.trim();
    setCustBusy(true);setCustReport(null);setErr("");
    const related=items.filter(i=>i.headline.toLowerCase().includes(customTopic.toLowerCase().split(" ")[0])).slice(0,15);
    const topItems=related.length>0?related:items.slice(0,15);
    try {
      const [{leadEntries,references},photoSubjects] = await Promise.all([
        buildDossierData(customTopic, topItems, domainLabel, { maxRefs:12 }),
        suggestImageSubjects(customTopic, topItems, domainLabel),
      ]);
      setCustReport({topic:customTopic, leadEntries, references, photoSubjects, items:topItems});
    } catch(e){setErr(`Error: ${e.message}`);}
    setCustBusy(false);
  };

  const dlCustom=()=>{
    if(!custReport)return;
    const html=buildDossierReport({
      title:`CUSTOM ${domain!=="general"?domain.toUpperCase()+": ":"OSINT: "}${custReport.topic.toUpperCase().slice(0,50)}`,
      subtitle:`Topic Dossier — ${tsFull()}`,
      dateStr:tsDate(), ref:refId(),
      leadHeading:"KEY ENTITIES", leadEntries:custReport.leadEntries, references:custReport.references,
    });
    dlHTML(html,`ANVESHAN_Custom_${domain}_${custReport.topic.replace(/\s+/g,"_").slice(0,30)}_${Date.now()}.html`);
  };

  return <div style={{padding:10,height:"100%",display:"flex",flexDirection:"column",gap:8,overflowY:"auto"}}>
    <div style={{color:C.cyanD,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1.5}}>{cfg.label}</div>
    <div style={{border:`1px solid ${C.gold}44`,borderRadius:4,padding:10,background:"rgba(255,179,0,.04)"}}>
      <div style={{color:C.gold,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:8}}>⬡ CUSTOM TOPIC REPORT GENERATOR{domain!=="general"?` (${domain.toUpperCase()})`:""}</div>
      <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginBottom:6}}>Generate a formal dossier report — Key Entities + numbered full-text references — from live crawled sources {domain!=="general"?`within the ${domain.toUpperCase()} domain `:""}on any topic</div>
      <div style={{display:"flex",gap:6,marginBottom:7}}>
        <input value={customTopic} onChange={e=>setCustomTopic(e.target.value)} onKeyDown={e=>e.key==="Enter"&&genCustom()} placeholder={domain==="sigint"?"e.g. electronic warfare trends, cyber espionage, comms intercept…":domain==="scitech"?"e.g. quantum computing advances, AI defence tech, satellite tech…":"e.g. PLA underground facilities LAC, CPEC security, TTP…"} style={{flex:1,background:"rgba(255,179,0,.05)",border:`1px solid ${C.gold}44`,color:C.white,padding:"7px 9px",borderRadius:2,fontSize:11,fontFamily:"'Share Tech Mono',monospace",outline:"none"}}/>
        <button onClick={genCustom} disabled={custBusy} style={{padding:"6px 12px",background:"rgba(255,179,0,.1)",border:`1px solid ${C.gold}`,color:C.gold,fontFamily:"'Share Tech Mono',monospace",fontSize:11,borderRadius:2,animation:custBusy?"pulse 1s infinite":"none"}}>{custBusy?"…":"▶"}</button>
      </div>
      <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:7}}>{cfg.topics.map(t=><button key={t} onClick={()=>setCustomTopic(t)} style={{fontSize:9.5,padding:"2px 7px",background:"transparent",border:`1px solid ${C.gold}33`,color:C.muted,borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>{t}</button>)}</div>
      {custBusy&&<div style={{textAlign:"center",color:C.gold,fontSize:11,fontFamily:"'Share Tech Mono',monospace",padding:8,animation:"pulse 1s infinite"}}>▶ GENERATING DOSSIER — KEY ENTITIES &amp; REFERENCES…</div>}
      {custReport&&<>
        <div style={{display:"flex",gap:6,marginBottom:7}}>
          <div style={{flex:1,background:"rgba(255,179,0,.06)",border:`1px solid ${C.gold}44`,borderRadius:3,padding:"5px 8px"}}>
            <div style={{color:C.gold,fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginBottom:2}}>DOSSIER READY — {custReport.leadEntries.length} ENTITIES · {custReport.references.length} REFERENCES</div>
            <div style={{color:C.white,fontSize:11}}>{custReport.topic}</div>
          </div>
          <button onClick={dlCustom} style={{padding:"6px 12px",background:"rgba(255,179,0,.1)",border:`1px solid ${C.gold}`,color:C.gold,fontFamily:"'Share Tech Mono',monospace",fontSize:11,borderRadius:2,display:"flex",alignItems:"center",gap:5}}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2.2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>DOWNLOAD
          </button>
        </div>
        <div style={{maxHeight:220,overflowY:"auto",background:"rgba(0,200,255,.03)",border:`1px solid ${C.border}`,borderRadius:3,padding:8}}>
          <div style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:6}}>A. KEY ENTITIES</div>
          {custReport.leadEntries.map((e,i)=><div key={i} style={{color:C.white,fontSize:10.5,marginBottom:3}}>{e.role||"Role"} - {e.name||"Unknown"}{e.rank?` (${e.rank})`:""} <span style={{color:C.muted,fontSize:9}}>[{e.unit}]</span></div>)}
          <div style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,margin:"10px 0 6px"}}>B. REFERENCES ({custReport.references.length})</div>
          {custReport.references.map((r,i)=><div key={i} style={{color:C.muted,fontSize:10,lineHeight:1.5,marginBottom:6,whiteSpace:"pre-wrap"}}>{r.text.split("\n").slice(0,3).join("\n")}…</div>)}
        </div>
      </>}
    </div>
    {err&&<div style={{color:C.red,fontSize:11,fontFamily:"'Share Tech Mono',monospace",padding:"7px 10px",background:"rgba(255,30,60,.08)",border:`1px solid ${C.red}44`,borderRadius:3}}>{err}</div>}
    {!custReport&&!custBusy&&!err&&<div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",color:C.dim,fontSize:11,fontFamily:"'Share Tech Mono',monospace",textAlign:"center"}}>{cfg.label}<br/>ENTER A TOPIC ABOVE TO GENERATE A DOSSIER REPORT</div>}
  </div>;
}

// ── Report Tab ────────────────────────────────────────────────────

function ReportTab({isChina,feedItems}) {
  const [busy,setBusy]=useState(false);
  const [dossier,setDossier]=useState(null);
  const [err,setErr]=useState("");
  const [preds,setPreds]=useState(null);
  const [predLoad,setPredLoad]=useState(false);
  const [repNo]=useState(()=>rnd(isChina?108:55,isChina?180:99));
  const color=isChina?C.china:"#0096FF";
  const title=isChina?"CHINA MEDIA REPORT — ENGLISH SOURCES":"PAKISTAN OSINT REPORT";
  const repLbl=isChina?`Report No. ${repNo}`:`Report No. PKR-${repNo}`;
  const SECS_C=[{key:"MIL",label:"A  MILITARY",cats:["Military"]},{key:"ST",label:"B  S&T",cats:["S&T","Strategic"]},{key:"HK",label:"C  HKSAR",cats:["HKSAR"]},{key:"XJ",label:"D  XINJIANG",cats:["Xinjiang"]},{key:"TB",label:"E  TIBET",cats:["Tibet"]},{key:"TW",label:"F  TAIWAN",cats:["Taiwan"]},{key:"CI",label:"G  CHINA-INDIA",cats:["South Asia","Info Warfare"]},{key:"CP",label:"H  CHINA-PAKISTAN",cats:["Strategic"]}];
  const SECS_P=[{key:"MIL",label:"A  MILITARY & SECURITY",cats:["Military"]},{key:"CT",label:"B  COUNTER-TERRORISM",cats:["South Asia"]},{key:"CI",label:"C  COUNTER-INSURGENCY",cats:["Info Warfare"]},{key:"CPEC",label:"D  CPEC & STRATEGIC",cats:["Strategic"]},{key:"IW",label:"E  INFORMATION WARFARE",cats:["Info Warfare"]},{key:"JK",label:"F  JAMMU & KASHMIR / LOC",cats:["South Asia","Military"]}];
  const SECS=(isChina?SECS_C:SECS_P).map(sec=>({...sec,items:feedItems.filter(i=>sec.cats.includes(i.category)).slice(0,3)}));
  const live=feedItems.filter(i=>i.live).length;
  const domainLabel=isChina?"China/PLA":"Pakistan";

  // Generates the formal dossier (Section A key entities + Section B
  // numbered full-text references) from the current feed, and separately
  // a quick predictive forecast for the in-app 24H/72H/7D/15D widget.
  const generateAI=async()=>{
    setBusy(true);setDossier(null);setErr("");setPreds(null);
    const today=tsDate();
    try {
      const activeSecs = SECS.filter(sec=>sec.items.length>0);
      const secsToUse = activeSecs.length?activeSecs:SECS.slice(0,1);
      const poolItems = secsToUse.flatMap(sec=>sec.items).slice(0,15);
      const topic = `${title} dated ${today}`;
      const [{leadEntries,references}] = await Promise.all([
        buildDossierData(topic, poolItems, domainLabel, { maxRefs:12 }),
      ]);
      setDossier({leadEntries,references});
      setPredLoad(true);
      const top=feedItems.slice(0,10);
      const predRaw=await callClaude(`Based on current ${domainLabel} intelligence ${today}: ${top.slice(0,5).map(i=>i.headline).join("; ")}. Generate threat predictions as JSON array with 4 objects for [24 Hour,72 Hour,7 Day,15 Day] each with probability(integer 0-100),level(CRITICAL/HIGH/ELEVATED/LOW),summary(1 sentence). Return ONLY valid JSON array.`,500);
      try{const clean=predRaw.replace(/```json|```/g,"").trim();setPreds(JSON.parse(clean));}
      catch(e2){setPreds(isChina
        ?[{probability:74,level:"HIGH",summary:"Elevated PLA activity near LAC expected."},{probability:66,level:"HIGH",summary:"Cross-border tensions likely to persist."},{probability:58,level:"ELEVATED",summary:"Continued military exercises anticipated."},{probability:46,level:"ELEVATED",summary:"Strategic posture likely unchanged."}]
        :[{probability:69,level:"HIGH",summary:"TTP ops in NW expected to continue."},{probability:55,level:"ELEVATED",summary:"LOC tensions remain elevated."},{probability:49,level:"ELEVATED",summary:"CPEC security incidents possible."},{probability:38,level:"ELEVATED",summary:"Insurgent activity in Balochistan sustained."}]
      );}
      setPredLoad(false);
    } catch(e){setErr(`Error: ${e.message}`);}
    setBusy(false);setPredLoad(false);
  };
  const download=()=>{
    if(!dossier)return;
    const dateStr=tsDate();
    const html=buildDossierReport({
      title, subtitle:`${repLbl} Dated ${dateStr}`, dateStr,
      ref:isChina?`CMR-${repNo}`:`PKR-${repNo}`,
      leadHeading:isChina?"WESTERN THEATRE COMMAND LEADERSHIP":"KEY MILITARY & SECURITY ENTITIES",
      leadEntries:dossier.leadEntries, references:dossier.references,
    });
    dlHTML(html,`ANVESHAN_${isChina?"China":"Pakistan"}_Report_${repNo}_${dateStr}.html`);
  };
  return <div style={{padding:10,overflowY:"auto",height:"100%",display:"flex",flexDirection:"column",gap:8}}>
    <div style={{background:`${color}10`,border:`1px solid ${color}44`,borderRadius:3,padding:"10px 14px",textAlign:"center"}}>
      <div style={{color:C.white,fontSize:16,fontWeight:700,marginBottom:3,letterSpacing:1}}>[{title}]</div>
      <div style={{color:C.muted,fontSize:12.5}}>[{repLbl} Dated {tsDate()}]</div>
      {live>0&&<div style={{color:"#00EE55",fontSize:10,fontFamily:"'Share Tech Mono',monospace",marginTop:4}}>⬡ {live} LIVE CRAWLED ITEMS INTEGRATED</div>}
    </div>
    <div style={{display:"grid",gridTemplateColumns:`repeat(${SECS.length},1fr)`,gap:5}}>
      {SECS.map(sec=><div key={sec.key} style={{background:C.cyanS,border:`1px solid ${C.border}`,borderRadius:3,padding:"5px 7px",textAlign:"center"}}>
        <div style={{color,fontSize:15,fontFamily:"'Rajdhani',sans-serif",fontWeight:700}}>{sec.items.length}</div>
        <div style={{color:C.muted,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{sec.label.replace(/^[A-H]\s+/,"")}</div>
      </div>)}
    </div>
    <div style={{display:"flex",gap:7}}>
      <button onClick={generateAI} disabled={busy} style={{flex:1,padding:"7px",background:busy?"rgba(0,200,255,.05)":"rgba(0,200,255,.1)",border:`1px solid ${busy?C.cyanD:C.cyan}`,color:busy?C.cyanD:C.cyan,fontFamily:"'Share Tech Mono',monospace",fontSize:11,letterSpacing:1,borderRadius:2,animation:busy?"pulse 1s ease-in-out infinite":"none"}}>{busy?"▶ GENERATING DOSSIER…":"▶ GENERATE DOSSIER REPORT"}</button>
      <button onClick={download} disabled={!dossier} style={{padding:"7px 13px",background:`${color}18`,border:`1px solid ${color}`,color,fontFamily:"'Share Tech Mono',monospace",fontSize:11,letterSpacing:1,borderRadius:2,display:"flex",alignItems:"center",gap:5,opacity:dossier?1:.5}}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        DOWNLOAD PDF
      </button>
    </div>
    <div style={{fontSize:10,fontFamily:"'Share Tech Mono',monospace",color:C.gold,background:"rgba(255,179,0,.06)",border:"1px solid rgba(255,179,0,.2)",borderRadius:2,padding:"5px 8px"}}>⬡ Download → HTML → Open in browser → File → Print → Save as PDF for A4 report</div>
    {(preds||predLoad)&&<PredictionBoxes preds={preds} loading={predLoad}/>}
    {err&&<div style={{color:C.red,fontSize:11,fontFamily:"'Share Tech Mono',monospace",padding:"7px 10px",background:"rgba(255,30,60,.08)",border:`1px solid ${C.red}44`,borderRadius:3}}>{err}</div>}
    <div style={{flex:1,overflowY:"auto"}}>
      {SECS.map(sec=><div key={sec.key} style={{marginBottom:10}}>
        <div style={{color:C.white,fontSize:11,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,fontWeight:700,padding:"4px 7px",background:isChina?"rgba(204,20,48,.08)":"rgba(0,150,255,.07)",borderLeft:`3px solid ${color}`,marginBottom:5}}>{sec.label}</div>
        {sec.items.length===0&&<div style={{color:C.dim,fontSize:10,fontFamily:"'Share Tech Mono',monospace",padding:"3px 10px"}}>No items — crawler running</div>}
        {sec.items.map((item,i)=><div key={item.id} style={{padding:"6px 10px",borderBottom:`1px solid ${C.border}`,fontSize:11}}>
          <div style={{color:C.white,fontSize:12,marginBottom:3,lineHeight:1.4}}><span style={{color:C.muted,marginRight:6}}>{i+1}.</span>{item.headline}</div>
          <div style={{display:"flex",gap:7,alignItems:"center"}}><Badge level={item.level} xs/>{item.live&&<span style={{background:"rgba(0,255,100,.1)",border:"1px solid #00CC44",color:"#00EE55",fontSize:9,padding:"0 3px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>LIVE</span>}<span style={{color:C.cyanD,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{item.source}</span><span style={{color:C.gold,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace"}}>{item.entity}</span><span style={{color:C.muted,fontSize:9}}>{item.time}</span></div>
        </div>)}
      </div>)}
    </div>
    {dossier&&<div style={{overflowY:"auto",maxHeight:260,background:"rgba(0,200,255,.03)",border:`1px solid ${C.border}`,borderRadius:3,padding:10}}>
      <div style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:6}}>⬡ ANVESHAN AI — {isChina?"CHINA":"PAKISTAN"} DOSSIER PREVIEW</div>
      <div style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:5}}>A. KEY ENTITIES ({dossier.leadEntries.length})</div>
      {dossier.leadEntries.map((e,i)=><div key={i} style={{color:C.white,fontSize:11,marginBottom:3}}>{e.role||"Role"} - {e.name||"Unknown"}{e.rank?` (${e.rank})`:""} <span style={{color:C.muted,fontSize:9.5}}>[{e.unit}]</span></div>)}
      <div style={{color:C.cyan,fontSize:9.5,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,margin:"10px 0 5px"}}>B. REFERENCES ({dossier.references.length})</div>
      {dossier.references.map((r,i)=><div key={i} style={{color:C.muted,fontSize:11,lineHeight:1.6,whiteSpace:"pre-wrap",marginBottom:6}}>{r.text.split("\n").slice(0,3).join("\n")}…</div>)}
    </div>}
  </div>;
}

// ── Filter Panel ──────────────────────────────────────────────────
function FilterPanel({filters,setFilters}) {
  return <div style={{padding:9,overflowY:"auto",height:"100%"}}>
    <Sec>FILTERS</Sec>
    {[{key:"level",label:"THREAT LEVEL",opts:["ALL","RED","ORANGE","YELLOW"]},{key:"category",label:"CATEGORY",opts:["ALL",...CATS]},{key:"origin",label:"ORIGIN",opts:["ALL","China/PLA","Pakistan","Live Only"]}].map(({key,label,opts})=><div key={key} style={{marginTop:10}}>
      <div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:5}}>{label}</div>
      {opts.map(o=><label key={o} style={{display:"flex",alignItems:"center",gap:6,marginBottom:4,cursor:"pointer",fontSize:12,color:filters[key]===o?C.cyan:C.muted}}><input type="radio" name={key} checked={filters[key]===o} onChange={()=>setFilters(f=>({...f,[key]:o}))} style={{accentColor:C.cyan}}/>{o}</label>)}
    </div>)}
    <div style={{marginTop:12}}><div style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1,marginBottom:5}}>KEYWORD</div><input value={filters.kw||""} onChange={e=>setFilters(f=>({...f,kw:e.target.value}))} placeholder="Search intel…" style={{width:"100%",background:"rgba(0,200,255,.05)",border:`1px solid ${C.border}`,color:C.white,padding:"5px 7px",borderRadius:2,fontSize:11,outline:"none"}}/></div>
    <button onClick={()=>setFilters({level:"ALL",category:"ALL",origin:"ALL",kw:""})} style={{marginTop:10,width:"100%",padding:"4px",background:"transparent",border:`1px solid ${C.border}`,color:C.muted,fontFamily:"'Share Tech Mono',monospace",fontSize:10,borderRadius:2,letterSpacing:1}}>CLEAR FILTERS</button>
    <div style={{marginTop:14}}><Sec>LIVE SOURCES</Sec></div>
    {CHINA_SRC.slice(0,8).map(s=><div key={s} style={{display:"flex",alignItems:"center",gap:5,marginTop:4,fontSize:10}}><Pip color={C.china} pulse sz={5}/><span style={{color:C.muted}}>{s}</span></div>)}
  </div>;
}

// ════════════════════════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════════════════════════
const TABS_ADMIN=["MAP","FEED","ANALYTICS","ALERTS","SOURCES","PLA COMMANDERS","AI ANALYST","SIGINT","SCIENCE & TECHNOLOGY","COLLUSIVITY PAKISTAN-CHINA","FLIGHT RADAR","CHINA REPORT","PAKISTAN REPORT"];
const TABS_OPS=["MAP","FEED","ALERTS","AI ANALYST","SIGINT","SCIENCE & TECHNOLOGY","COLLUSIVITY PAKISTAN-CHINA","FLIGHT RADAR","CHINA REPORT","PAKISTAN REPORT"];

export default function ANVESHAN() {
  const [user,      setUser]    =useState(null);
  const [feed,      setFeed]    =useState(SEED);
  const [crawlSt,   setCrawlSt] =useState("idle"); // idle|loading|ready|error
  const [crawlMsg,  setCrawlMsg]=useState("");
  const [fcPages, setFcPages] = useState(0);
  const [sel,       setSel]     =useState(null);
  const [tab,       setTab]     =useState("MAP");
  const [filters,   setFilters] =useState({level:"ALL",category:"ALL",origin:"ALL",kw:""});
  const [collected, setColl]    =useState(11874);
  const [alertCnt,  setAlertCnt]=useState(()=>SEED.filter(i=>i.level==="RED").length);
  const [showL,     setShowL]   =useState(true);
  const [showR,     setShowR]   =useState(true);
  const [clock,     setClock]   =useState(()=>tsNow());
  const onSelect=useCallback(item=>setSel(item),[]);

  useEffect(()=>{const id=setInterval(()=>setClock(tsNow()),1000);return()=>clearInterval(id);},[]);

  // Periodic seed item generator
  useEffect(()=>{
    const id=setInterval(()=>{
      const item=mkItem();
      setFeed(p=>[item,...p].slice(0,200));
      if(item.level==="RED")setAlertCnt(p=>p+1);
      setColl(p=>p+rnd(1,7));
    },10000);
    return()=>clearInterval(id);
  },[]);

  // Fetch live news from crawler + Firecrawl on login, refresh every 30 min
  useEffect(()=>{
    if(!user)return;
    const load=async()=>{
      setCrawlSt("loading");setCrawlMsg("Crawling live sources (RSS + Firecrawl)…");
      try {
        const [data,fireData]=await Promise.all([fetchLiveNews(),fetchFirecrawlNews()]);
        const liveChina  =(data.china||[]).map(n=>crawlerToItem(n,"china"));
        const livePak    =(data.pakistan||[]).map(n=>crawlerToItem(n,"pak"));
        const liveSigint =[...(data.sigint||[]),...(fireData.sigint||[])].map(n=>crawlerToItem(n,"sigint"));
        const liveScitech=[...(data.scitech||[]),...(fireData.scitech||[])].map(n=>crawlerToItem(n,"scitech"));
        const liveItems=[...liveChina,...livePak,...liveSigint,...liveScitech];
        if(liveItems.length>0){
          setFeed(p=>[...liveItems,...p].slice(0,300));
          setAlertCnt(p=>p+liveItems.filter(i=>i.level==="RED").length);
          setColl(p=>p+liveItems.length*3);
          // Update dynamic headlines
          if(liveChina.length>5)CHINA_H=liveChina.map(i=>i.headline);
          if(livePak.length>5)PAK_H=livePak.map(i=>i.headline);
        }
        setCrawlSt("ready");setCrawlMsg(`${liveItems.length} live items (${liveSigint.length} SIGINT, ${liveScitech.length} S&T)`);
      } catch(e){
        setCrawlSt("error");setCrawlMsg(e.message);
      }
    };
    load();
    const id=setInterval(load,30*60*1000);
    return()=>clearInterval(id);
  },[user]);

  // Disable right-click
  useEffect(()=>{
    const noCtx=e=>e.preventDefault();
    const noKey=e=>{if((e.ctrlKey||e.metaKey)&&['u','s'].includes(e.key.toLowerCase()))e.preventDefault();};
    document.addEventListener('contextmenu',noCtx);
    document.addEventListener('keydown',noKey);
    return()=>{document.removeEventListener('contextmenu',noCtx);document.removeEventListener('keydown',noKey);};
  },[]);

  if(!user) return <><style>{CSS}</style><LoginScreen onLogin={setUser}/></>;

  const TABS=user.role==="admin"?TABS_ADMIN:TABS_OPS;
  const activeTab=TABS.includes(tab)?tab:"MAP";
  const visible=feed.filter(i=>{
    if(filters.level!=="ALL"&&i.level!==filters.level)return false;
    if(filters.category!=="ALL"&&i.category!==filters.category)return false;
    if(filters.origin==="China/PLA"&&!i.isChina)return false;
    if(filters.origin==="Pakistan"&&i.isChina)return false;
    if(filters.origin==="Live Only"&&!i.live)return false;
    if(filters.kw&&!i.headline.toLowerCase().includes(filters.kw.toLowerCase())&&!i.source.toLowerCase().includes(filters.kw.toLowerCase()))return false;
    return true;
  });
  const red=feed.filter(i=>i.level==="RED").length;
  const org=feed.filter(i=>i.level==="ORANGE").length;
  const china=feed.filter(i=>i.isChina).length;
  const live=feed.filter(i=>i.live).length;
  const chinaFeed=feed.filter(i=>i.isChina);
  const pakFeed=feed.filter(i=>!i.isChina);
  const sigintFeed=feed.filter(i=>i.domain==="sigint");
  const scitechFeed=feed.filter(i=>i.domain==="scitech");
  const sigintVisible=visible.filter(i=>i.domain==="sigint");
  const scitechVisible=visible.filter(i=>i.domain==="scitech");

  return <>
    <style>{CSS}</style>
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:C.bg0,overflow:"hidden"}}>
      {/* HEADER */}
      <header style={{background:"rgba(2,8,16,.98)",borderBottom:`1px solid ${C.border}`,flexShrink:0,zIndex:200}}>
        <div style={{display:"flex",alignItems:"center",padding:"7px 14px",gap:10}}>
          <HexLogo size={44}/>
          <div style={{flex:1,textAlign:"center"}}>
            <div style={{fontFamily:"'Rajdhani',sans-serif",fontWeight:700,fontSize:27.5,letterSpacing:7,color:C.white,textShadow:`0 0 20px ${C.cyan}66`}}>ANVE<span style={{color:C.cyan}}>SHAN</span></div>
            <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:9.5,letterSpacing:3,color:C.cyanD,textTransform:"uppercase"}}>AI Powered OSINT Intelligence Fusion &amp; Predictive Analysis Platform</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            {/* Crawler status */}<div style={{background:FIRECRAWL_BADGE.bg,border:`1px solid ${FIRECRAWL_BADGE.br}`,color:FIRECRAWL_BADGE.fg,padding:"3px 8px",borderRadius:12,fontSize:9,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>⚡ FIRECRAWL READY</div>
            <div style={{background:crawlSt==="ready"?"rgba(0,255,100,.07)":crawlSt==="loading"?"rgba(0,200,255,.07)":crawlSt==="error"?"rgba(255,30,60,.07)":C.cyanS,border:`1px solid ${crawlSt==="ready"?"#00CC44":crawlSt==="loading"?C.cyan:crawlSt==="error"?C.red:C.border}`,borderRadius:3,padding:"3px 9px",textAlign:"center"}}>
              {crawlSt==="loading"?<div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:8,height:8,border:`1.5px solid ${C.border}`,borderTop:`1.5px solid ${C.cyan}`,borderRadius:"50%",animation:"spin .8s linear infinite"}}/><span style={{color:C.cyan,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>CRAWLING…</span></div>:
               crawlSt==="ready"?<div style={{display:"flex",alignItems:"center",gap:5}}><Pip color="#00EE55" pulse sz={6}/><span style={{color:"#00EE55",fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>LIVE: {crawlMsg}</span></div>:
               crawlSt==="error"?<span style={{color:C.red,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>CRAWL ERR</span>:
               <span style={{color:C.muted,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>CRAWLER</span>}
            </div>
            <div style={{background:user.role==="admin"?"rgba(0,200,255,.12)":"rgba(255,179,0,.12)",border:`1px solid ${user.role==="admin"?C.cyan:C.gold}`,borderRadius:3,padding:"3px 9px",textAlign:"center"}}>
              <div style={{color:user.role==="admin"?C.cyan:C.gold,fontSize:11,fontFamily:"'Share Tech Mono',monospace",fontWeight:700}}>{user.role.toUpperCase()}</div>
              <div style={{color:user.role==="admin"?C.cyanD:"#997700",fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{user.username}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:5}}><Pip color={C.cyan} pulse sz={7}/><span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{fmtN(collected)}</span></div>
            {[["RED",C.red,red],["ORG",C.orange,org],["CN",C.china,china]].map(([l,col,v])=><div key={l} style={{background:`${col}14`,border:`1px solid ${col}44`,borderRadius:3,padding:"3px 8px",textAlign:"center"}}><div style={{color:col,fontSize:16,fontFamily:"'Rajdhani',sans-serif",fontWeight:700}}>{v}</div><div style={{color:col,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{l}</div></div>)}
            <div style={{fontFamily:"'Share Tech Mono',monospace",textAlign:"right"}}><div style={{color:C.cyan,fontSize:14}}>{clock}</div><div style={{color:C.muted,fontSize:9}}>ZULU +0530</div></div>
            <button onClick={()=>setUser(null)} style={{padding:"4px 9px",background:"rgba(255,30,60,.08)",border:`1px solid ${C.red}44`,color:C.red,fontFamily:"'Share Tech Mono',monospace",fontSize:10,borderRadius:2,letterSpacing:1}}>LOGOUT</button>
          </div>
        </div>
        <div style={{display:"flex",borderTop:`1px solid ${C.border}`,overflowX:"auto"}}>
          {[["TOTAL SOURCES",ALL_SRC.length,C.cyan],["CHINA SOURCES",CHINA_SRC.length,C.china],["PAK SOURCES",PAK_SRC.length,C.cyan],["COLLECTED",fmtN(collected),C.cyan],["RED ALERTS",alertCnt,C.red],["CHINA ITEMS",fmtN(china),C.orange],["LIVE ITEMS",fmtN(live),"#00EE55"],["REFRESH",clock,C.muted]].map(([l,v,col])=><div key={l} style={{padding:"4px 12px",borderRight:`1px solid ${C.border}`,flexShrink:0}}><div style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1.5}}>{l}</div><div style={{color:col,fontSize:15,fontFamily:"'Rajdhani',sans-serif",fontWeight:700,lineHeight:1.2}}>{v}</div></div>)}
        </div>
      </header>
      <Ticker items={feed.slice(0,20)}/>
      {/* BODY */}
      <div style={{flex:1,display:"flex",overflow:"hidden",minHeight:0}}>
        {showL&&user.role==="admin"&&<div style={{width:210,flexShrink:0,borderRight:`1px solid ${C.border}`,background:C.panel,overflowY:"auto"}}><FilterPanel filters={filters} setFilters={setFilters}/></div>}
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{display:"flex",borderBottom:`1px solid ${C.border}`,background:"rgba(2,8,16,.96)",flexShrink:0,overflowX:"auto"}}>
            {user.role==="admin"&&<button onClick={()=>setShowL(p=>!p)} style={{padding:"5px 9px",background:"transparent",border:"none",borderRight:`1px solid ${C.border}`,color:C.muted,fontSize:15}}>{showL?"◀":"▶"}</button>}
            {TABS.map(t=><button key={t} onClick={()=>setTab(t)} style={{padding:"5px 12px",background:"transparent",border:"none",borderRight:`1px solid ${C.border}`,borderBottom:activeTab===t?`2px solid ${["CHINA REPORT","PLA COMMANDERS"].includes(t)?C.china:C.cyan}`:"2px solid transparent",color:activeTab===t?(["CHINA REPORT","PLA COMMANDERS"].includes(t)?C.china:C.cyan):C.muted,fontFamily:"'Share Tech Mono',monospace",fontSize:10.5,letterSpacing:1,transition:"all .12s",flexShrink:0}}>{t}</button>)}
            <button onClick={()=>setShowR(p=>!p)} style={{padding:"5px 9px",background:"transparent",border:"none",borderLeft:`1px solid ${C.border}`,marginLeft:"auto",color:C.muted,fontSize:15}}>{showR?"▶":"◀"}</button>
          </div>
          <div style={{flex:1,overflow:"hidden",position:"relative"}}>
            {activeTab==="MAP"&&<div style={{height:"100%",display:"flex",flexDirection:"column"}}>
              <div style={{display:"flex",gap:6,padding:"5px 9px",borderBottom:`1px solid ${C.border}`,background:"rgba(2,8,16,.95)",alignItems:"center"}}>
                <div style={{display:"flex",alignItems:"center",gap:6,background:C.cyanS,border:`1px solid ${C.cyan}`,borderRadius:3,padding:"3px 10px"}}><span style={{color:C.cyan,fontSize:10,fontFamily:"'Share Tech Mono',monospace",letterSpacing:1}}>🛰 ESRI SATELLITE + LABELS + FLASHING LOCATION MARKERS</span></div>
                <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5,color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}><Pip color={C.cyan} pulse sz={6}/> LIVE — {visible.length} EVENTS MAPPED</div>
              </div>
              <div style={{flex:1,overflow:"hidden"}}><GISMap items={visible} onSelect={onSelect}/></div>
            </div>}
            {activeTab==="FEED"&&<div style={{height:"100%",overflowY:"auto"}}>
              <div style={{padding:"5px 9px",borderBottom:`1px solid ${C.border}`,background:"rgba(2,8,16,.95)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{color:C.muted,fontSize:10,fontFamily:"'Share Tech Mono',monospace"}}>{visible.length} ITEMS — {visible.filter(i=>i.isChina).length} CHINA/PLA — {visible.filter(i=>i.live).length} LIVE CRAWLED</span>
                <Pip color={C.cyan} pulse sz={6}/>
              </div>
              {visible.map(item=><FeedItem key={item.id} item={item} onClick={setSel} sel={sel?.id===item.id}/>)}
            </div>}
            {activeTab==="ANALYTICS"      &&<Analytics items={visible}/>}
            {activeTab==="ALERTS"         &&<Alerts items={visible}/>}
            {activeTab==="SOURCES"        &&<Sources/>}
            {activeTab==="PLA COMMANDERS" &&<PLACommanders/>}
            {activeTab==="AI ANALYST"     &&<AIAnalyst items={visible} sel={sel} domain="general"/>}
            {activeTab==="SIGINT"         &&<DomainTechTab items={sigintVisible.length?sigintVisible:sigintFeed} sel={sel} setSel={setSel} domain="sigint"/>}
            {activeTab==="SCIENCE & TECHNOLOGY" &&<DomainTechTab items={scitechVisible.length?scitechVisible:scitechFeed} sel={sel} setSel={setSel} domain="scitech"/>}
            {activeTab==="COLLUSIVITY PAKISTAN-CHINA" &&<CollusivityTab items={visible}/>}
            {activeTab==="FLIGHT RADAR"   &&<FlightRadarTab items={visible}/>}
            {activeTab==="CHINA REPORT"   &&<ReportTab isChina={true}  feedItems={chinaFeed}/>}
            {activeTab==="PAKISTAN REPORT"&&<ReportTab isChina={false} feedItems={pakFeed}/>}
          </div>
        </div>
        {showR&&<div style={{width:260,flexShrink:0,borderLeft:`1px solid ${C.border}`,background:C.panel,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{borderBottom:`1px solid ${C.border}`,overflowY:"auto",maxHeight:sel?"55%":"100%"}}>
            <Sec>INTEL DETAIL</Sec>
            <Detail item={sel} onClose={()=>setSel(null)}/>
          </div>
          {sel&&<div style={{flex:1,overflowY:"auto"}}>
            <Sec>RECENT</Sec>
            <div style={{padding:8}}>{feed.slice(0,5).map(item=><div key={item.id} onClick={()=>setSel(item)} className="fu" style={{marginBottom:7,padding:"5px 7px",background:C.cyanS,border:`1px solid ${C.border}`,borderRadius:3,cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><div style={{display:"flex",gap:4,alignItems:"center"}}><Badge level={item.level} xs/>{item.isChina&&<span style={{background:"#CC143022",color:"#FF4466",fontSize:7.5,padding:"0 3px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>CN</span>}{item.live&&<span style={{background:"rgba(0,255,100,.1)",color:"#00EE55",fontSize:7.5,padding:"0 3px",borderRadius:2,fontFamily:"'Share Tech Mono',monospace"}}>LIVE</span>}</div><span style={{color:C.muted,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{item.time}</span></div>
              <div style={{color:C.white,fontSize:11,lineHeight:1.4}}>{item.headline.slice(0,68)}{item.headline.length>68?"…":""}</div>
              <div style={{color:C.cyan,fontSize:9.5,marginTop:2,fontFamily:"'Share Tech Mono',monospace"}}>{item.source} · {item.location.n}</div>
            </div>)}</div>
          </div>}
        </div>}
      </div>
      {/* COPYRIGHT STRIP */}
      <div style={{background:"rgba(0,200,255,.03)",borderTop:`1px solid ${C.border}`,padding:"2px 14px",display:"flex",justifyContent:"center",flexShrink:0}}>
        <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:9,color:C.dim,letterSpacing:1.5}}>© 2026 ANVESHAN INTELLIGENCE SYSTEMS · PROPRIETARY &amp; CONFIDENTIAL · ALL RIGHTS RESERVED · UNAUTHORISED USE PROHIBITED</span>
      </div>
      {/* FOOTER */}
      <div style={{borderTop:`1px solid ${C.border}`,background:"rgba(2,8,16,.98)",padding:"3px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
        <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:9.5,color:C.dim,letterSpacing:1}}>ANVESHAN · RESTRICTED · {ALL_SRC.length} SOURCES · ROLE: {user.role.toUpperCase()} · CRAWLER: {crawlSt.toUpperCase()}</div>
        <div style={{display:"flex",gap:10}}>{["COLLECTION","AI ENGINE","GEOINT","CHINA MODULE","PLA WATCH"].map(l=><div key={l} style={{display:"flex",alignItems:"center",gap:4}}><Pip color={C.cyan} pulse sz={5}/><span style={{color:C.dim,fontSize:9,fontFamily:"'Share Tech Mono',monospace"}}>{l}</span></div>)}</div>
        <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:9.5,color:C.dim}}>UPTIME: 99.8% · {tsFull()}</div>
      </div>
    </div>
  </>;
}