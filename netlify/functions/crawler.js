// ANVESHAN Live Web Crawler — runs every 30 min via Netlify Scheduler
// Crawls public RSS feeds across China/PLA, Pakistan, SIGINT and Science & Technology domains
// Returns structured intelligence items to the frontend

const CHINA_FEEDS = [
  { name:"Xinhua News",       url:"https://feeds.feedburner.com/ChinaXinhuaNews",         cat:"Military"   },
  { name:"Global Times",      url:"https://www.globaltimes.cn/rss/outbrain.xml",           cat:"Strategic"  },
  { name:"China Daily",       url:"https://www.chinadaily.com.cn/rss/china_rss.xml",       cat:"S&T"        },
  { name:"People's Daily",    url:"https://en.people.cn/rss/90001.xml",                    cat:"Strategic"  },
  { name:"SCMP",              url:"https://www.scmp.com/rss/91/feed",                      cat:"Taiwan"     },
  { name:"SCMP HK",           url:"https://www.scmp.com/rss/4/feed",                      cat:"HKSAR"      },
  { name:"China Military",    url:"https://eng.chinamil.com.cn/rss.xml",                   cat:"Military"   },
  { name:"CGTN",              url:"https://www.cgtn.com/subscribe/rss/section/china.xml",  cat:"Strategic"  },
  { name:"China.org.cn",      url:"https://www.china.org.cn/xml/node_7247114.xml",         cat:"Tibet"      },
  { name:"Xinhua Defence",    url:"https://feeds.feedburner.com/xinhuanet/UmDm",           cat:"Military"   },
];

const PAK_FEEDS = [
  { name:"Dawn",              url:"https://www.dawn.com/feeds/home",                       cat:"Military"   },
  { name:"Geo News",          url:"https://www.geo.tv/rss/1",                              cat:"South Asia" },
  { name:"ARY News",          url:"https://arynews.tv/feed/",                              cat:"South Asia" },
  { name:"The News Pakistan", url:"https://www.thenews.com.pk/rss/1/8",                    cat:"Military"   },
  { name:"Tribune Pakistan",  url:"https://tribune.com.pk/feed/home",                      cat:"Info Warfare"},
  { name:"Daily Times",       url:"https://dailytimes.com.pk/feed/",                       cat:"Strategic"  },
  { name:"Pakistan Today",    url:"https://www.pakistantoday.com.pk/feed/",                cat:"South Asia" },
  { name:"Samaa TV",          url:"https://www.samaa.tv/feed/",                            cat:"South Asia" },
  { name:"Greater Kashmir",   url:"https://www.greaterkashmir.com/feed/",                  cat:"South Asia" },
  { name:"Daily Excelsior",   url:"https://www.dailyexcelsior.com/feed/",                  cat:"South Asia" },
];

// SIGINT-focused global sources — signals intelligence, electronic warfare, interception, cyber-espionage
const SIGINT_FEEDS = [
  { name:"C4ISRNET",              url:"https://www.c4isrnet.com/arc/outboundfeeds/rss/category/electronic-warfare/", cat:"SIGINT" },
  { name:"Breaking Defense",      url:"https://breakingdefense.com/feed/",                                          cat:"SIGINT" },
  { name:"Defense News EW",       url:"https://www.defensenews.com/arc/outboundfeeds/rss/category/electronic-warfare/", cat:"SIGINT" },
  { name:"The Register Security", url:"https://www.theregister.com/security/headlines.atom",                       cat:"SIGINT" },
  { name:"Bleeping Computer",     url:"https://www.bleepingcomputer.com/feed/",                                    cat:"SIGINT" },
  { name:"Krebs on Security",     url:"https://krebsonsecurity.com/feed/",                                         cat:"SIGINT" },
  { name:"Dark Reading",          url:"https://www.darkreading.com/rss.xml",                                       cat:"SIGINT" },
  { name:"The Hacker News",       url:"https://feeds.feedburner.com/TheHackersNews",                               cat:"SIGINT" },
];

// Science & Technology global sources — quantum, AI, satellite, emerging tech
const SCITECH_FEEDS = [
  { name:"IEEE Spectrum",            url:"https://spectrum.ieee.org/rss/fulltext",         cat:"S&T" },
  { name:"MIT Technology Review",    url:"https://www.technologyreview.com/feed/",         cat:"S&T" },
  { name:"SpaceNews",                url:"https://spacenews.com/feed/",                    cat:"S&T" },
  { name:"Quantum Computing Report", url:"https://quantumcomputingreport.com/feed/",       cat:"S&T" },
  { name:"Ars Technica Science",     url:"https://feeds.arstechnica.com/arstechnica/science", cat:"S&T" },
  { name:"Phys.org",                 url:"https://phys.org/rss-feed/",                     cat:"S&T" },
  { name:"Defense One Tech",         url:"https://www.defenseone.com/rss/technology/",     cat:"S&T" },
  { name:"Nature News",              url:"https://www.nature.com/nature.rss",              cat:"S&T" },
];

const HIGH_KW = ["attack","military operation","missile","border clash","ied","deploy","troops","airstrike","killed","arrest","infiltr"];
const MED_KW  = ["military","army","border","lac","kashmir","pla","defence","security","surveillance","exercise","drone","nuclear","ttp","bla","militant","insurgent","cpec","balochistan","artillery","intelligence","separatist","ceasefire","violation"];

// Keyword sets used to tag / prioritise items relevant to SIGINT and Science & Technology domains
const SIGINT_KW = ["sigint","signal intelligence","signals intelligence","interception","intercept","eavesdrop","electronic warfare","spectrum warfare","cyber espionage","cyberespionage","encrypted","encryption","decrypt","comint","elint","masint","radar jamming","jamming","spoofing","cryptography","surveillance satellite","wiretap","cyber intrusion","hacking group","apt group","malware","zero-day","data breach"];
const SCITECH_KW = ["quantum","artificial intelligence","machine learning","satellite","hypersonic","semiconductor","chip","5g","6g","space technology","biotechnology","nanotechnology","robotics","autonomous system","directed energy","laser weapon","stealth technology","material science","supercomputer","neural network"];

function matchesKeywords(text, kwList) {
  const t = text.toLowerCase();
  return kwList.some(k => t.includes(k));
}

function parseRSS(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const b of blocks) {
    const g = (re) => (b.match(re)?.[1] || "").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g,"").trim();
    const title   = g(/<title>([\s\S]*?)<\/title>/i);
    const link    = g(/<link>([\s\S]*?)<\/link>/i);
    const desc    = g(/<description>([\s\S]*?)<\/description>/i).slice(0,300);
    const pubDate = g(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    if (title.length > 8) items.push({ title, link, desc, pubDate });
  }
  return items;
}

function score(title, desc) {
  const t = (title + " " + desc).toLowerCase();
  let s = 20;
  for (const k of HIGH_KW) if (t.includes(k)) s += 20;
  for (const k of MED_KW)  if (t.includes(k)) s += 10;
  for (const k of SIGINT_KW) if (t.includes(k)) s += 12;
  for (const k of SCITECH_KW) if (t.includes(k)) s += 8;
  return Math.min(s, 100);
}

function category(text, def) {
  const t = text.toLowerCase();
  if (t.includes("taiwan")) return "Taiwan";
  if (t.includes("hong kong") || t.includes("hksar")) return "HKSAR";
  if (t.includes("xinjiang") || t.includes("uyghur")) return "Xinjiang";
  if (t.includes("tibet") || t.includes("xizang")) return "Tibet";
  if (matchesKeywords(t, SIGINT_KW)) return "SIGINT";
  if (matchesKeywords(t, SCITECH_KW)) return "S&T";
  if (t.includes("military") || t.includes("pla") || t.includes("army") || t.includes("troops")) return "Military";
  if (t.includes("technology") || t.includes("satellite") || t.includes("artificial intelligence")) return "S&T";
  if (t.includes("kashmir") || t.includes("india") || t.includes("lac") || t.includes("border")) return "South Asia";
  if (t.includes("propaganda") || t.includes("disinformation") || t.includes("cyber") || t.includes("narrative")) return "Info Warfare";
  if (t.includes("cpec") || t.includes("belt and road") || t.includes("strategic")) return "Strategic";
  return def;
}

async function fetchFeed(src) {
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(src.url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "ANVESHANBot/8.0 (OSINT Intelligence Crawler)", "Accept": "application/rss+xml,application/xml,text/xml,*/*" },
    });
    if (!r.ok) return [];
    const xml = await r.text();
    return parseRSS(xml).map(i => {
      const s = score(i.title, i.desc);
      const cat = category(i.title + " " + i.desc, src.cat);
      return {
        headline:  i.title,
        source:    src.name,
        link:      i.link,
        summary:   i.desc,
        pubDate:   i.pubDate,
        category:  cat,
        threat:    Math.max(31, s),
        level:     s >= 60 ? "RED" : s >= 35 ? "ORANGE" : "YELLOW",
        sentiment: s >= 60 ? "Hostile" : s >= 35 ? "Alarming" : "Factual",
        live:      true,
        crawledAt: new Date().toISOString(),
      };
    });
  } catch (e) { return []; }
}

async function crawlAll() {
  const [chinaResults, pakResults, sigintResults, scitechResults] = await Promise.all([
    Promise.allSettled(CHINA_FEEDS.map(fetchFeed)),
    Promise.allSettled(PAK_FEEDS.map(fetchFeed)),
    Promise.allSettled(SIGINT_FEEDS.map(fetchFeed)),
    Promise.allSettled(SCITECH_FEEDS.map(fetchFeed)),
  ]);
  const flatten = results => {
    const all = [];
    for (const r of results) if (r.status === "fulfilled") all.push(...r.value);
    const seen = new Set();
    return all
      .filter(i => { const k = i.headline.slice(0,40).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => b.threat - a.threat)
      .slice(0, 60);
  };
  return {
    china:     flatten(chinaResults),
    pakistan:  flatten(pakResults),
    sigint:    flatten(sigintResults),
    scitech:   flatten(scitechResults),
    crawledAt: new Date().toISOString(),
  };
}

exports.handler = async (event) => {
  const h = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache" };
  try {
    const data = await crawlAll();
    console.log(`Crawled: ${data.china.length} China, ${data.pakistan.length} Pakistan, ${data.sigint.length} SIGINT, ${data.scitech.length} S&T`);
    return { statusCode: 200, headers: h, body: JSON.stringify(data) };
  } catch (e) {
    return { statusCode: 500, headers: h, body: JSON.stringify({ error: e.message }) };
  }
};
