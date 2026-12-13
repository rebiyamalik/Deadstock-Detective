"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { WarehouseHero } from "./warehouse-hero";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftRight, Bell, Brain, ChartNoAxesCombined, ClipboardList, FileText, LayoutDashboard,
  Layers, LogIn, Menu, MessageCircle, Moon, PackageSearch, Search, Send, Settings, ShieldAlert, Sun, Upload, X,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { pages, request, useModule, type Options, type Page, type Payload, type Query, type Row } from "./inventory";
import { Modules, Pick } from "./modules";
import { Reports, Tracker, UploadWorkspace } from "./management";
import { supabase, useAccount, useActions } from "./account";
import { Appearance } from "./visuals";

const groups: [string, Page[]][] = [
  ["Workspace", ["overview", "risk"]],
  ["Intelligence", ["ai", "forecast", "segments", "warnings"]],
  ["Recovery", ["transfers", "actions", "recovery", "scenarios", "markdown"]],
  ["Management", ["tracker", "reports", "upload", "data"]],
];
const icons = {
  overview: LayoutDashboard, risk: ShieldAlert, ai: Brain, forecast: ChartNoAxesCombined,
  segments: Layers, warnings: Bell, transfers: ArrowLeftRight, actions: ClipboardList,
  recovery: ChartNoAxesCombined, scenarios: ChartNoAxesCombined, markdown: ChartNoAxesCombined,
  tracker: ClipboardList, reports: FileText, upload: Upload, data: Layers,
};
const accents = [
  ["Indigo", "#6355cf"], ["Ocean", "#315c9b"], ["Teal", "#16847b"], ["Orchid", "#9333ea"], ["Blue", "#2563eb"],
];
const defaults = { accent: accents[0][1], dark: false, width: 24, reduced: false };
const suggestions = ["What is the capital at risk?", "Which store has the highest risk?", "Show transfer opportunities", "Give me an executive summary"];
type Preference = typeof defaults;
type ChatMessage = { from: "user" | "assistant"; text: string };

function normalizePreference(value: Partial<Preference>): Preference {
  return {
    accent: accents.some(([, color]) => color === value.accent) ? value.accent! : defaults.accent,
    dark: value.dark === true, reduced: value.reduced === true,
    width: typeof value.width === "number" && Number.isFinite(value.width) ? Math.max(10, Math.min(42, value.width)) : 24,
  };
}


const moduleStories: Record<Exclude<Page, "overview">, [string, string]> = {
  risk: ["Detect inventory risk", "Identify vulnerable stock before it becomes deadstock."],
  ai: ["Intelligence in motion", "Explore inventory signals and actionable insights."],
  forecast: ["Look ahead", "Explore demand patterns and future inventory needs."],
  segments: ["See the bigger picture", "Discover distinct groups across your inventory."],
  warnings: ["Stay ahead of risk", "Monitor early warning signals across the workspace."],
  transfers: ["Move stock smarter", "Explore opportunities to redistribute inventory."],
  actions: ["Turn insight into action", "Prioritize practical inventory interventions."],
  recovery: ["Recover trapped value", "Explore opportunities to improve inventory recovery."],
  scenarios: ["Explore what could happen", "Compare possible inventory decisions."],
  markdown: ["Optimize pricing decisions", "Explore markdown opportunities and trade-offs."],
  tracker: ["Track every action", "Follow inventory interventions from planning to completion."],
  reports: ["Make insights shareable", "Bring inventory intelligence into clear reports."],
  upload: ["Bring your own inventory", "Connect your data to the analysis workspace."],
  data: ["Explore the source", "Inspect the inventory behind your decisions."],
};

function ModuleAnimation({page,reduced}: {page: Exclude<Page,"overview">; reduced:boolean}) {
  const mint="#b7fff0", blue="#397b91", amber="#ffd18b";
  const loop=(duration:number,delay=0)=>({duration:reduced?0:duration,delay:reduced?0:delay,repeat:reduced?0:Infinity});
  const draw=(d:string,color=mint)=> <motion.path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={reduced?false:{pathLength:0}} animate={{pathLength:1}} transition={{duration:reduced?0:1.2}}/>;
  const box=(x:number,y:number,w=48,h=38)=> <rect x={x} y={y} width={w} height={h} rx="6" fill="#173e53" stroke={mint} strokeWidth="1.5"/>;
  switch(page){
    case "risk": return <g transform="translate(210 95)">
      <circle r="77" fill="#0b253b" stroke={mint} strokeOpacity=".65" strokeWidth="2"/>
      <g fill="none" stroke={mint} opacity=".35">{[18,36,54,72].map(r=><circle key={r} r={r}/>)}<path d="M-72 0 H72 M0 -72 V72 M-51 -51 L51 51 M-51 51 L51 -51"/></g>
      <g><path d="M0 0 L0 -72 A72 72 0 0 1 62.35 -36 Z" fill={mint} opacity=".22"/><path d="M0 0 V-72" stroke={mint} strokeWidth="2.5" strokeLinecap="round"/>{!reduced&&<animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="4s" repeatCount="indefinite"/>}</g>
      {[[-30,-40],[40,25],[-55,15]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="4" fill={amber}/><motion.circle cx={x} cy={y} r="9" fill="none" stroke={amber} animate={{opacity:reduced?.5:[.2,.9,.2]}} transition={loop(2,i*.4)}/></g>)}
      <circle r="4" fill={mint}/>
    </g>;
    case "ai": return <>{[[95,45],[95,145],[210,25],[210,165],[325,45],[325,145]].map(([x,y],i)=><g key={i}><path d={`M210 95 L${x} ${y}`} stroke={blue} strokeWidth="2"/><motion.circle cx={x} cy={y} r="12" fill={mint} animate={{opacity:reduced?1:[.3,1,.3]}} transition={loop(2,i*.25)}/></g>)}<motion.circle cx="210" cy="95" r="30" fill={blue} stroke={mint} animate={{r:reduced?30:[27,34,27]}} transition={loop(2.4)}/></>;
    case "forecast": return <>{draw("M35 145 L90 118 L145 130 L200 78 L255 90")}<motion.path d="M255 90 L310 55 L365 28" fill="none" stroke={amber} strokeWidth="3" strokeDasharray="8 6" animate={{strokeDashoffset:reduced?0:[28,0]}} transition={{...loop(1.5),ease:"linear"}}/><path d="M255 90 L365 12 L365 65 Z" fill={amber} opacity=".15"/></>;
    case "segments": return <>{[0,1,2].map(i=><motion.g key={i} animate={{y:reduced?0:[0,-8,0]}} transition={loop(3,i*.35)}>{Array.from({length:9},(_,j)=><circle key={j} cx={90+i*120+(j%3)*19} cy={65+Math.floor(j/3)*20} r="7" fill={[mint,blue,amber][i]}/>)}</motion.g>)}</>;
    case "warnings": return <>{[0,1,2].map(i=><motion.circle key={i} cx="210" cy="95" r="28" fill="none" stroke={amber} animate={{r:reduced?45+i*12:[28,80],opacity:reduced?.35:[.8,0]}} transition={loop(2.4,i*.8)}/>)}<path d="M210 58 L248 125 H172 Z" fill="#173e53" stroke={amber} strokeWidth="3"/><path d="M210 80 V103 M210 112 V116" stroke={amber} strokeWidth="5" strokeLinecap="round"/></>;
    case "transfers": return <>{box(45,70,75,55)}{box(300,70,75,55)}{draw("M130 82 H290 L277 70 M290 82 L277 94 M290 115 H130 L143 103 M130 115 L143 127")}<motion.rect x="140" y="90" width="20" height="20" rx="4" fill={mint} animate={{x:reduced?80:[0,125,0]}} transition={loop(3)}/></>;
    case "actions": return <>{[0,1,2].map(i=><g key={i}>{box(100,35+i*44,220,34)}<motion.path d={`M115 ${51+i*44} l7 7 13 -14`} fill="none" stroke={mint} strokeWidth="3" initial={reduced?false:{pathLength:0}} animate={{pathLength:1}} transition={{duration:reduced?0:.6,delay:reduced?0:i*.4}}/><path d={`M150 ${52+i*44} H295`} stroke={blue} strokeWidth="5" strokeLinecap="round"/></g>)}</>;
    case "recovery": return <>{[0,1,2,3,4].map(i=><motion.rect key={i} x={65+i*58} y={145-i*22} width="34" height={20+i*22} rx="5" fill={i===4?mint:blue} initial={reduced?false:{scaleY:0}} animate={{scaleY:1}} style={{transformOrigin:"center bottom",transformBox:"fill-box"}} transition={{duration:reduced?0:.7,delay:reduced?0:i*.15}}/>)}{draw("M55 120 L165 85 L270 40 L345 20 L325 20 M345 20 L335 40")}</>;
    case "scenarios": return <>{draw("M55 95 H150 L250 35 H365")}{draw("M150 95 H365",blue)}{draw("M150 95 L250 155 H365",amber)}{[35,95,155].map((y,i)=><motion.circle key={i} cx="365" cy={y} r="7" fill={[mint,blue,amber][i]} animate={{opacity:reduced?1:[.3,1,.3]}} transition={loop(2,i*.4)}/>)}</>;
    case "markdown": return <><motion.g animate={{rotate:reduced?0:[-8,8,-8]}} style={{transformOrigin:"210px 45px"}} transition={loop(3)}><path d="M210 30 L285 85 L210 160 L135 85 Z" fill="#173e53" stroke={mint} strokeWidth="2"/><circle cx="210" cy="51" r="6" fill={mint}/><text x="210" y="111" textAnchor="middle" fill={mint} fontSize="42" fontWeight="700">%</text></motion.g></>;
    case "tracker": return <>{[0,1,2].map(i=><g key={i}>{box(65+i*100,30,80,130)}<path d={`M75 ${48} H${135+i*100}`} stroke={blue} opacity=".4"/></g>)}<motion.rect x="77" y="65" width="56" height="30" rx="5" fill={mint} animate={{x:reduced?100:[0,100,200,0]}} transition={loop(5)}/></>;
    case "reports": return <>{box(145,20,130,150)}{[0,1,2,3].map(i=><motion.rect key={i} x="162" y={48+i*24} width={90-i*10} height="6" rx="3" fill={mint} initial={reduced?false:{scaleX:0}} animate={{scaleX:1}} style={{transformOrigin:"left",transformBox:"fill-box"}} transition={{duration:reduced?0:.6,delay:reduced?0:i*.2}}/>)}</>;
    case "upload": return <>{draw("M130 115 H290 V155 H130 Z")}<motion.g animate={{y:reduced?0:[15,-12,15]}} transition={loop(2.5)}><path d="M210 115 V35 M180 65 L210 35 L240 65" stroke={mint} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></motion.g></>;
    case "data": return <>{[0,1,2].map(i=><g key={i}><ellipse cx="210" cy={45+i*43} rx="90" ry="23" fill="#173e53" stroke={mint}/><motion.ellipse cx="210" cy={45+i*43} rx="90" ry="23" fill={mint} animate={{opacity:reduced?0:[0,.3,0]}} transition={loop(2.4,i*.5)}/></g>)}</>;
  }
}


function SceneDepth({page,reduced}: {page:Exclude<Page,"overview">;reduced:boolean}) {
  const [pointer,setPointer]=useState({x:0,y:0});
  const [scroll,setScroll]=useState(0);
  useEffect(()=>{
    if(reduced)return;
    const update=()=>setScroll(Math.min(1,window.scrollY/500));
    window.addEventListener("scroll",update,{passive:true});update();
    return ()=>window.removeEventListener("scroll",update);
  },[reduced]);
  const mint="#aef4e6", edge="#70b9c5";
  const cube=(x:number,y:number,color:string)=><g transform={`translate(${x} ${y})`}><path d="M0 0 L24 -12 L48 0 L24 12 Z" fill={color} stroke={edge}/><path d="M0 0 L24 12 V38 L0 26 Z" fill="#16465c" stroke={edge}/><path d="M24 12 L48 0 V26 L24 38 Z" fill="#276579" stroke={edge}/></g>;
  const items=Array.from({length:6},(_,i)=>i);
  return <motion.g animate={{x:reduced||page==="risk"?0:pointer.x*8,y:reduced||page==="risk"?0:pointer.y*5-scroll*8}} transition={{type:"spring",stiffness:100,damping:20}}>
    <rect x="0" y="0" width="420" height="190" fill="transparent" onPointerMove={e=>{if(reduced)return;const b=e.currentTarget.getBoundingClientRect();setPointer({x:(e.clientX-b.left)/b.width-.5,y:(e.clientY-b.top)/b.height-.5});}} onPointerLeave={()=>setPointer({x:0,y:0})}/>
    <g pointerEvents="none">
      <path d="M25 150 L210 90 L395 150 L210 185 Z" fill="#0a2539" opacity=".45" stroke={edge} strokeOpacity=".25"/>
      {items.map(i=><motion.circle key={i} cx={35+i*69} cy={20+(i%2)*150} r="2.5" fill={mint} animate={{opacity:reduced?.5:[.15,.8,.15],y:reduced?0:[0,-8,0]}} transition={{duration:reduced?0:3,delay:reduced?0:i*.25,repeat:reduced?0:Infinity}}/>)}
      {page==="risk"&&<g opacity=".8">{cube(38,120,"#ffd18b")}{cube(330,120,mint)}</g>}
      {page==="segments"&&<g opacity=".8">{cube(42,130,mint)}{cube(182,130,"#397b91")}{cube(322,130,"#ffd18b")}</g>}
      {page==="transfers"&&<motion.g animate={{x:reduced?0:[0,190,0]}} transition={{duration:reduced?0:6,repeat:reduced?0:Infinity}}><path d="M55 143 H95 V160 H55 Z M95 149 H108 L117 160 H95 Z" fill={mint}/><circle cx="67" cy="163" r="5" fill={edge}/><circle cx="106" cy="163" r="5" fill={edge}/></motion.g>}
      {page==="actions"&&<motion.g animate={{rotate:reduced?0:[-15,15,-15]}} style={{transformOrigin:"350px 140px"}} transition={{duration:reduced?0:3,repeat:reduced?0:Infinity}}><path d="M350 140 L350 110 L375 90 L365 65" stroke={mint} strokeWidth="7" fill="none" strokeLinecap="round"/><circle cx="350" cy="110" r="7" fill={edge}/></motion.g>}
      {page==="recovery"&&items.slice(0,3).map(i=><motion.ellipse key={i} cx={330+i*13} cy={145-i*9} rx="15" ry="6" fill="#ffd18b" stroke={edge} animate={{y:reduced?0:[0,-12,0]}} transition={{duration:reduced?0:2,delay:reduced?0:i*.3,repeat:reduced?0:Infinity}}/>)}
      {page==="tracker"&&<g><path d="M55 170 H365" stroke={edge} strokeWidth="5" strokeDasharray="8 5"/><motion.g animate={{x:reduced?0:[0,245,0]}} transition={{duration:reduced?0:6,repeat:reduced?0:Infinity}}>{cube(55,125,mint)}</motion.g></g>}
      {page==="upload"&&items.map(i=><motion.circle key={i} cx={150+i*24} cy="165" r="3" fill={mint} animate={{y:reduced?0:[0,-70],opacity:reduced?.6:[.8,0]}} transition={{duration:reduced?0:2,delay:reduced?0:i*.2,repeat:reduced?0:Infinity}}/>)}
      {page==="markdown"&&<g opacity=".8">{cube(45,115,mint)}{cube(325,115,"#ffd18b")}</g>}
    </g>
    <g pointerEvents="none"><ModuleAnimation page={page} reduced={reduced}/></g>
  </motion.g>;
}
function ModuleHero({ page, reduced }: { page: Exclude<Page, "overview">; reduced: boolean }) {
  const Icon = icons[page];
  const [headline, description] = moduleStories[page];
  return <section className="module-hero" aria-label={pages[page] + " introduction"}>
    <div className="module-hero-copy">
      <span className="module-kicker"><Icon size={16} /> {pages[page]}</span>
      <h2>{headline}</h2><p>{description}</p>
    </div>
    <svg className="module-art" viewBox="0 0 420 190" aria-hidden="true" focusable="false">
      <g opacity=".22" stroke="#8ce9de" fill="none">
        {Array.from({length: 5}, (_, i) => <path key={i} d={`M20 ${35+i*30} H400`} />)}
        {Array.from({length: 8}, (_, i) => <path key={i} d={`M${40+i*48} 15 V175`} />)}
      </g>
      <SceneDepth page={page} reduced={reduced} />
    </svg>
  </section>;
}

function Sidebar({ page, navigate, open }: { page: Page; navigate: (page: Page) => void; open: boolean }) {
  return <aside className={open ? "sidebar open" : "sidebar"} id="workspace-menu">
    <button className="brand" onClick={() => navigate("overview")}><PackageSearch size={27} /><span>DeadStock Detective</span></button>
    <nav aria-label="Dashboards">{groups.map(([name, items]) => <section key={name}><div className="group">{name}</div>
      {items.map(key => {
        const Icon = icons[key];
        return <button className={page === key ? "nav active" : "nav"} key={key} aria-current={page === key ? "page" : undefined} onClick={() => navigate(key)}>
          <Icon size={17} />{pages[key]}</button>;
      })}
    </section>)}</nav>
  </aside>;
}

function SearchBox({ base, options, navigate }: {
  base: Query; options?: Options | null; navigate: (page: Page, target?: Row) => void;
}) {
  const [term, setTerm] = useState("");
  const query = term.trim().toLowerCase();
  const resource = useModule<Payload>(query.length >= 2 ? { ...base, module: "search", search: query } : null, 180);
  const pageMatches = Object.entries(pages).filter(([, title]) => title.toLowerCase().includes(query)).slice(0, 5);
  const stores = options?.stores.filter(store => store.toLowerCase().includes(query)).slice(0, 3) ?? [];
  const risks = options?.risk.filter(risk => risk.toLowerCase().includes(query)).slice(0, 3) ?? [];
  const choose = (page: Page, target?: Row) => { setTerm(""); navigate(page, target); };
  return <div className="search" onKeyDown={event => {
    if (event.key === "Escape") setTerm("");
    if (event.key === "Enter" && query) {
      if (pageMatches.length === 1) choose(pageMatches[0][0] as Page);
      else if (resource.data?.rows?.length === 1) choose("risk", resource.data.rows[0]);
    }
  }}>
    <Search size={18} /><input aria-label="Search workspace" placeholder="Search products, stores or dashboards" type="search"
      value={term} maxLength={150} onChange={event => setTerm(event.target.value)} />
    {query && <div className="results" aria-label="Search suggestions">
      {pageMatches.map(([key, title]) => <button key={key} onClick={() => choose(key as Page)}>{title}<small>Dashboard</small></button>)}
      {stores.map(store => <button key={store} onClick={() => choose("risk", { store_id: store })}>{store}<small>Store</small></button>)}
      {risks.map(risk => <button key={risk} onClick={() => choose("risk", { risk_category: risk })}>{risk}<small>Risk category</small></button>)}
      {resource.data?.rows?.map((row, index) => <button key={index} onClick={() => choose("risk", row)}>
        <span>{row.product_name}</span><small>{row.product_id} · {row.store_id}</small></button>)}
      {resource.pending && <p role="status">Searching inventory…</p>}
      {!resource.pending && !pageMatches.length && !stores.length && !risks.length && !resource.data?.rows?.length &&
        <p>{resource.error || "No matches found."}</p>}
    </div>}
  </div>;
}

function Copilot({ open, onClose, base, reduced }: { open: boolean; onClose: () => void; base: Query; reduced: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  async function ask(value: string) {
    const text = value.trim();
    if (!text || pending) return;
    setMessages(previous => [...previous, { from: "user", text }]);
    setQuestion(""); setPending(true);
    try {
      const result = await request("module", { ...base, module: "copilot", question: text });
      const payload = await result.json() as { answer: string };
      setMessages(previous => [...previous, { from: "assistant", text: payload.answer }]);
    } catch (error) {
      setMessages(previous => [...previous, { from: "assistant", text: (error as Error).message }]);
    } finally { setPending(false); }
  }
  const submit = (event: FormEvent) => { event.preventDefault(); void ask(question); };
  return <AnimatePresence>{open && <motion.section className="panel chatpanel" aria-label="Inventory assistant"
    initial={reduced ? false : { opacity: 0, y: 17 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? {} : { opacity: 0, y: 17 }}>
    <div className="section-head"><h2>Inventory assistant</h2><button aria-label="Close inventory assistant" onClick={onClose}><X size={18} /></button></div>
    <p className="methodology">Rule-based answers use the active inventory and workspace filters.</p>
    <div className="chat-log" role="log" aria-live="polite">
      {messages.map((message, index) => <div key={index} className={"message " + message.from}>
        {message.from === "assistant" ? <Markdown remarkPlugins={[remarkGfm]}>{message.text}</Markdown> : message.text}
      </div>)}
      {pending && <p>Checking inventory…</p>}
    </div>
    {!messages.length && <div className="suggestions">{suggestions.map(text => <button key={text} onClick={() => void ask(text)}>{text}</button>)}</div>}
    <form onSubmit={submit}><input aria-label="Ask the inventory assistant" placeholder="Ask about your inventory" maxLength={500}
      value={question} onChange={event => setQuestion(event.target.value)} />
      <button className="primary" aria-label="Send question" disabled={pending || !question.trim()}><Send size={17} /></button></form>
    {messages.length > 0 && <button disabled={pending} onClick={() => setMessages([])}>Clear conversation</button>}
  </motion.section>}</AnimatePresence>;
}

function Login({ dismiss }: { dismiss: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function signIn() {
    if (!supabase) return;
    setBusy(true); setError("");
    const result = await supabase.auth.signInWithOAuth({
      provider: "google", options: { redirectTo: window.location.origin + "/" },
    });
    if (result.error) { setError(result.error.message); setBusy(false); }
  }
  return <section className="panel login-panel"><PackageSearch size={36} /><h1>Connect your account</h1>
    <p>Sign in to save action history and preferences to your account.</p>
    {supabase ? <button className="primary" onClick={() => void signIn()} disabled={busy}>{busy ? "Opening Google…" : "Continue with Google"}</button>
      : <p role="status">Google sign-in is awaiting workspace configuration.</p>}
    {error && <p role="alert">{error}</p>}<button onClick={dismiss}>Continue as guest</button>
  </section>;
}

export default function Home() {
  const [page, setPage] = useState<Page>("overview");
  const [target, setTarget] = useState<Row | null>(null);
  const [targetKey, setTargetKey] = useState(0);
  const [draft, setDraft] = useState<Row | null>(null);
  const [preference, setPreference] = useState<Preference>(defaults);
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [prefSync, setPrefSync] = useState<string | null>(null);
  const [nav, setNav] = useState(true);
  const [panel, setPanel] = useState<"" | "settings" | "alerts" | "account" | "login">("");
  const [chat, setChat] = useState(false);
  const [dataset, setDataset] = useState({ token: "", key: "demo", name: "Demo inventory" });
  const [filters, setFilters] = useState({ store: "", division: "", category: "" });
  const [authError, setAuthError] = useState("");
  const reduced = Boolean(useReducedMotion()) || preference.reduced;
  const { user, ready } = useAccount();
  const actionStore = useActions(dataset.key, user, ready);
  const base = useMemo<Query>(() => ({ dataset: dataset.token || undefined,
    stores: filters.store ? [filters.store] : [], divisions: filters.division ? [filters.division] : [], category: filters.category,
  }), [dataset.token, filters]);
  const options = useModule<Options>({ module: "options", dataset: dataset.token || undefined });
  const alerts = useModule<Payload>(panel === "alerts" ? { ...base, module: "warnings", size: 5 } : null);

  useEffect(() => {
    const fromLocation = () => {
      const hash = location.hash.slice(1) as Page;
      setPage(Object.hasOwn(pages, hash) ? hash : "overview");
      setTarget(null);
    };
    fromLocation();
    if (window.matchMedia("(max-width: 800px)").matches) setNav(false);
    window.addEventListener("popstate", fromLocation);
    try { setPreference(normalizePreference(JSON.parse(localStorage.getItem("deadstock-appearance") ?? "{}"))); } catch {}
    setPreferenceReady(true);
    return () => window.removeEventListener("popstate", fromLocation);
  }, []);
  useEffect(() => {
    if (!supabase || !user) { setPrefSync(null); return; }
    let live = true;
    supabase.from("workspace_preferences").select("data").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (!live) return;
      if (error) setAuthError(error.message);
      else {
        if (data) setPreference(normalizePreference(data.data));
        setPrefSync(user.id);
      }
    });
    return () => { live = false; };
  }, [user]);
  useEffect(() => {
    if (!preferenceReady) return;
    try { localStorage.setItem("deadstock-appearance", JSON.stringify(preference)); } catch {}
    if (!supabase || !user || prefSync !== user.id) return;
    const client = supabase, userId = user.id;
    const timer = window.setTimeout(() => {
      client.from("workspace_preferences").upsert({ user_id: userId, data: preference })
        .then(({ error }) => { if (error) setAuthError(error.message); });
    }, 400);
    return () => clearTimeout(timer);
  }, [preference, preferenceReady, prefSync, user]);

  function navigate(next: Page, row?: Row) {
    setPage(next); setTarget(row ?? null); setTargetKey(value => value + 1); setPanel("");
    if (next !== "tracker") setDraft(null);
    if (window.matchMedia("(max-width: 800px)").matches) setNav(false);
    if (location.hash !== "#" + next) history.pushState(null, "", "#" + next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function clearDataset() {
    setDataset({ token: "", key: "demo", name: "Demo inventory" }); setFilters({ store: "", division: "", category: "" });
    setTarget(null); setTargetKey(value => value + 1); setDraft(null);
  }
  async function activate(result: { dataset: string }, name: string) {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(result.dataset));
    const signature = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
    setDataset({ token: result.dataset, key: signature, name }); setFilters({ store: "", division: "", category: "" }); setDraft(null);
  }
  async function logout() {
    setAuthError("");
    const result = await supabase?.auth.signOut();
    if (result?.error) { setAuthError(result.error.message); return; }
    clearDataset(); setPanel(""); setChat(false);
  }
  const toggle = (name: typeof panel) => setPanel(panel === name ? "" : name);
  return <Appearance.Provider value={{ ...preference, reduced }}>
    <div className={"shell" + (preference.dark ? " dark" : "") + (!nav ? " collapsed" : "") + (reduced ? " reduced" : "")}
      style={{ "--accent": preference.accent } as CSSProperties}>
      <a className="skip-link" href="#workspace-main">Skip to content</a>
      <Sidebar page={page} open={nav} navigate={navigate} />
      <main id="workspace-main">
        <header>
          <button className="icon-button" aria-label="Toggle sidebar" aria-controls="workspace-menu" aria-expanded={nav} onClick={() => setNav(!nav)}><Menu size={19} /></button>
          <SearchBox base={base} options={options.data} navigate={navigate} />
          <button className="icon-button" aria-label="Notifications" aria-expanded={panel === "alerts"} onClick={() => toggle("alerts")}><Bell size={18} /></button>
          <button className="icon-button" aria-label="Appearance" aria-expanded={panel === "settings"} onClick={() => toggle("settings")}><Settings size={18} /></button>
          <button className="icon-button theme-switch" aria-label="Toggle theme" onClick={() => setPreference({ ...preference, dark: !preference.dark })}>
            {preference.dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="account-button" onClick={() => toggle(user ? "account" : "login")}><LogIn size={16} />{user ? "Account" : "Connect Account"}</button>
        </header>
        {panel === "settings" && <section className="panel toolbar settings header-panel"><h2>Appearance</h2>
          <div className="button-row">{accents.map(([name, color]) => <button className="swatch" aria-label={name} aria-pressed={preference.accent === color}
            key={color} style={{ "--swatch": color } as CSSProperties} onClick={() => setPreference({ ...preference, accent: color })} />)}</div>
          <label className="field"><span>Chart bar thickness</span><input type="range" min="10" max="42" value={preference.width}
            onChange={event => setPreference({ ...preference, width: Number(event.target.value) })} /></label>
          <label className="check"><input type="checkbox" checked={preference.dark} onChange={event => setPreference({ ...preference, dark: event.target.checked })} />Dark theme</label>
          <label className="check"><input type="checkbox" checked={preference.reduced}
            onChange={event => setPreference({ ...preference, reduced: event.target.checked })} />Reduce animations</label>
        </section>}
        {panel === "alerts" && <section className="panel header-panel"><div className="section-head"><h2>Notifications</h2>
          <button onClick={() => navigate("warnings")}>Open Early Warning Center</button></div>
          {alerts.pending && <p role="status">Loading alerts…</p>}{alerts.error && <p role="alert">{alerts.error}</p>}
          <ul>{alerts.data?.rows?.map((row, index) => <li key={index}>
            <button onClick={() => navigate("warnings", row)}>{row.severity} · {row.alert_type} · {row.product_id}</button>
          </li>)}</ul>{alerts.data && !alerts.data.rows?.length && <p>No alerts in this selection.</p>}</section>}
        {panel === "account" && <section className="panel section-head header-panel"><div><h2>Account</h2><p>{user?.email}</p></div>
          <button onClick={() => void logout()}>Log out</button></section>}
        {authError && <p className="panel" role="alert">{authError}</p>}
        {panel === "login" ? <Login dismiss={() => setPanel("")} /> : <>
          <div className="workspace-heading">
            <div><p className="dataset"><span />{dataset.name}{options.data?.analysis_date && <> · {options.data.analysis_date}</>}</p><h1 key={page} className="workspace-title">{pages[page]}</h1></div>
            {page !== "upload" && <div className="global-filters" aria-label="Workspace filters">
              <Pick name="Division" value={filters.division} options={options.data?.divisions ?? []} all="All divisions"
                onChange={division => setFilters({ ...filters, division })} />
              <Pick name="Store" value={filters.store} options={options.data?.stores ?? []} all="All stores" onChange={store => setFilters({ ...filters, store })} />
              <Pick name="Category" value={filters.category} options={options.data?.categories ?? []} all="All categories"
                onChange={category => setFilters({ ...filters, category })} />
              {Object.values(filters).some(Boolean) && <button onClick={() => setFilters({ store: "", division: "", category: "" })}>Clear filters</button>}
            </div>}
          </div>
          {options.error && <p className="methodology" role="alert">{options.error} <button onClick={options.retry}>Retry filters</button></p>}
          <motion.div className="stack" data-dashboard={page} key={page + "/" + (page === "upload" ? "source-files" : dataset.key) + "/" + targetKey} initial={reduced ? false : { opacity: .65, y: page === "overview" ? 0 : 5 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .22 }}>
            {page === "overview" ? <WarehouseHero reduced={reduced} onInvestigate={() => navigate("risk")} /> : <ModuleHero page={page} reduced={reduced} />}
            {page === "upload" ? <UploadWorkspace dataset={dataset.token} activate={(result, name) => void activate(result, name)} restore={clearDataset} />
              : page === "reports" ? <Reports base={base} actions={actionStore.actions} />
              : page === "tracker" ? <Tracker key={user?.id ?? "guest"} storage={actionStore} signedIn={Boolean(user)} draft={draft} />
              : <Modules page={page} base={base} risks={options.data?.risk ?? []} target={target} onTrack={row => { setDraft(row); navigate("tracker"); }} />}
          </motion.div>
        </>}
        <footer>Monetary amounts use source-dataset units. {dataset.token ? "Custom inventory session" : "Historical demo dataset"}</footer>
      </main>
      <button className="chat" aria-label={chat ? "Hide inventory assistant" : "Open inventory assistant"} aria-expanded={chat}
        onClick={() => setChat(!chat)}><span className="chat-icon" key={String(chat)}>{chat ? <X /> : <MessageCircle />}</span></button>
      <Copilot key={dataset.key + "/" + (user?.id ?? "guest")} open={chat} onClose={() => setChat(false)} base={base} reduced={reduced} />
    </div>
  </Appearance.Provider>;
}
