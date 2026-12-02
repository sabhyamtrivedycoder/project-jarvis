'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Activity, ArrowDown, Battery, Cpu, Layers3, Mic, MicOff, Radio, Send, ShieldCheck, Wifi, Zap } from 'lucide-react';
import ArcReactorCore from '@/components/ArcReactorCore';
import SystemTelemetry from '@/components/SystemTelemetry';
import CommandLog, { LogEntry } from '@/components/CommandLog';

type Stats = { cpu?: number; memory?: number; battery?: number | null; battery_plugged?: boolean | null; time?: string; platform?: string };
type SpeechRecognitionLike = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: any) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
type HudState = 'idle' | 'listening' | 'speaking';
const API = process.env.NEXT_PUBLIC_JARVIS_API ?? 'http://localhost:8000';

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 42, rotateX: 7 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: false, amount: 0.22 }} transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

export default function Home() {
  const [stats, setStats] = useState<Stats>({});
  const [logs, setLogs] = useState<LogEntry[]>([{ id: 1, role: 'system', text: 'Local interface initialized. Awaiting input.', time: null }]);
  const [state, setState] = useState<HudState>('idle');
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const id = useRef(2);
  const { scrollYProgress } = useScroll();
  const orbY = useTransform(scrollYProgress, [0, 1], [0, -115]);
  const orbRotate = useTransform(scrollYProgress, [0, 1], [0, 52]);

  const addLog = (role: LogEntry['role'], text: string) => setLogs(prev => [...prev.slice(-39), { id: id.current++, role, text, time: new Date() }]);
  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };
  const sendCommand = async (value: string) => {
    const text = value.trim();
    if (!text) return;
    setError(''); setInput(''); setState('listening'); addLog('user', text);
    try {
      const response = await fetch(`${API}/api/command`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      const result = await response.json(); addLog('assistant', result.reply); setState('speaking'); speak(result.reply);
      if (result.stats) setStats(result.stats);
      window.setTimeout(() => setState('idle'), 1800);
    } catch {
      setError('Local assistant offline. Start the backend on this computer and allow local network access in your browser.');
      addLog('system', 'Could not reach the local Python backend.'); setState('idle');
    }
  };
  const startListening = () => {
    if (!recognition.current) { setError('Speech recognition is not available in this browser. Try Chrome or Edge.'); return; }
    try { recognition.current.start(); setState('listening'); setError(''); } catch { setError('Microphone is already listening.'); }
  };

  useEffect(() => {
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (Speech) {
      const instance = new Speech() as SpeechRecognitionLike; instance.lang = 'en-US'; instance.continuous = false; instance.interimResults = false;
      instance.onresult = event => { const transcript = event.results?.[0]?.[0]?.transcript; if (transcript) void sendCommand(transcript); };
      instance.onerror = () => { setState('idle'); setError('Could not hear that. Check microphone access and try again.'); };
      instance.onend = () => setState(current => current === 'listening' ? 'idle' : current);
      recognition.current = instance; setVoiceSupported(true);
    }
    let socket: WebSocket | null = null; let retry = 0; let disposed = false;
    const connect = () => {
      if (disposed) return;
      socket = new WebSocket(API.replace(/^http/, 'ws') + '/ws');
      socket.onopen = () => setConnected(true);
      socket.onclose = () => { setConnected(false); if (!disposed) retry = window.setTimeout(connect, 2500); };
      socket.onerror = () => socket?.close();
      socket.onmessage = event => { try { const message = JSON.parse(event.data); if (message.type === 'telemetry') setStats(message.stats); } catch { /* Ignore malformed status events. */ } };
    };
    connect();
    const poll = window.setInterval(async () => { try { const response = await fetch(`${API}/api/stats`); if (response.ok) setStats(await response.json()); } catch { /* The status badge reports an offline backend. */ } }, 8000);
    return () => { disposed = true; window.clearInterval(poll); window.clearTimeout(retry); socket?.close(); recognition.current?.stop(); };
  }, []);

  const localTime = stats.time ? new Date(stats.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--';
  return <main className="site-shell">
    <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} />
    <header className="topbar">
      <a className="brand" href="#top" aria-label="J.A.R.V.I.S. home"><div className="brand-mark">J</div><div><strong>J.A.R.V.I.S.</strong><span>PERSONAL ASSISTANT INTERFACE</span></div></a>
      <nav className="top-nav"><a href="#console">CONSOLE</a><a href="#systems">SYSTEMS</a><a href="#architecture">ARCHITECTURE</a></nav>
      <div className="top-meta"><span className="secure"><ShieldCheck size={14}/> LOCAL SESSION</span><span className="connection"><i className={connected ? 'dot online' : 'dot'} />{connected ? 'SYSTEM LINKED' : 'BACKEND OFFLINE'}</span><span className="clock">{localTime}</span></div>
    </header>

    <section className="hero-section" id="top">
      <div className="hero-copy"><span className="eyebrow"><i/> LOCAL INTELLIGENCE SYSTEM · 01</span><h1>Technology,<br/><em>at your command.</em></h1><p>A personal desktop assistant with a live control surface. Runs on your device, connects to your tools, and keeps you in control.</p><div className="hero-buttons"><a className="primary-cta" href="#console">OPEN CONSOLE <ArrowDown size={15}/></a><span className="local-badge"><ShieldCheck size={14}/> LOCAL-FIRST BY DESIGN</span></div><div className="hero-metrics"><div><strong>01</strong><span>LOCAL NODE</span></div><div><strong>24/7</strong><span>READY STATE</span></div><div><strong>0</strong><span>CLOUD KEYS NEEDED</span></div></div></div>
      <motion.div className="hero-orb" style={{ y: orbY, rotate: orbRotate }}><div className="orb-grid"/><div className="orb-ring orbit-one"/><div className="orb-ring orbit-two"/><div className="orb-ring orbit-three"/><div className="orb-core"><span>J</span></div><div className="orb-label orb-label-top">NEURAL CORE <b>ONLINE</b></div><div className="orb-label orb-label-bottom">LOCAL NODE // 001</div></motion.div>
      <a className="scroll-cue" href="#console"><span>SCROLL TO EXPLORE</span><ArrowDown size={14}/></a>
    </section>

    <section className="console-section section-wrap" id="console">
      <Reveal><div className="section-heading"><div><span className="eyebrow">01 / COMMAND DECK</span><h2>Your desktop,<br/><em>in one place.</em></h2></div><p>The HUD talks to a small Python service on this computer. Text, voice, telemetry, and safe desktop actions flow through one local connection.</p></div></Reveal>
      <div className="console-grid">
        <Reveal className="panel telemetry-panel"><div className="panel-title"><span><Activity size={15}/> SYSTEM TELEMETRY</span><span className="live-tag">LIVE</span></div><SystemTelemetry stats={stats}/><div className="platform-line"><Cpu size={13}/><span>{stats.platform ?? 'LOCAL'} NODE</span><Wifi size={13}/><span>NETWORK ACTIVE</span></div></Reveal>
        <Reveal className="core-panel"><div className="stage-label">PERSONAL ASSISTANT <span>·</span> {connected ? 'ONLINE' : 'STANDBY'}</div><ArcReactorCore state={state}/><div className="core-status">{state === 'listening' ? 'LISTENING FOR INPUT' : state === 'speaking' ? 'RESPONSE IN PROGRESS' : 'SYSTEM STANDBY'}</div><div className="core-caption">{state === 'listening' ? 'Speak clearly, I am listening.' : state === 'speaking' ? 'Processing complete.' : 'Ready when you are.'}</div></Reveal>
        <Reveal className="panel log-panel"><div className="panel-title"><span><Radio size={15}/> NEURAL TERMINAL</span><span className="log-count">{String(logs.length).padStart(2, '0')} EVENTS</span></div><CommandLog entries={logs}/></Reveal>
      </div>
      <Reveal><div className="command-area"><div className="quick-actions"><button onClick={() => sendCommand('Hey Jarvis')}><Activity size={15}/> WAKE JARVIS</button><button onClick={() => sendCommand('open browser')}><Wifi size={15}/> OPEN BROWSER</button><button onClick={() => sendCommand('system scan')}><Cpu size={15}/> SYSTEM SCAN</button><button onClick={() => sendCommand('help')}><ShieldCheck size={15}/> HELP</button></div><form className="command-form" onSubmit={event => { event.preventDefault(); void sendCommand(input); }}><span className="prompt-mark">&gt;_</span><input value={input} onChange={event => setInput(event.target.value)} placeholder="Enter a command or ask J.A.R.V.I.S..." aria-label="Command input"/><button className="voice-button" type="button" onClick={startListening} aria-label="Start voice input" disabled={!voiceSupported}>{voiceSupported ? <Mic size={17}/> : <MicOff size={17}/>}<span>{voiceSupported ? 'VOICE' : 'VOICE N/A'}</span></button><button className="send-button" type="submit" aria-label="Send command"><Send size={17}/></button></form>{error && <p className="error-note">{error}</p>}<div className="hint">TRY: “SEARCH GOOGLE FOR SPACE NEWS” · “PLAY LOFI ON YOUTUBE” · “OPEN CALCULATOR”</div></div></Reveal>
    </section>

    <section className="systems-section section-wrap" id="systems">
      <Reveal><div className="section-heading"><div><span className="eyebrow">02 / CAPABILITIES</span><h2>Built to feel<br/><em>like the future.</em></h2></div><p>A dimensional interface with real, useful controls behind the glow. Each module responds as it enters and leaves view.</p></div></Reveal>
      <div className="capability-grid">
        <Reveal className="capability-card card-cyan"><div className="card-number">01 / SENSE</div><div className="capability-icon"><Activity size={22}/></div><h3>Live awareness</h3><p>Read CPU, memory, battery, network activity, and local time directly from your own machine.</p><div className="card-scanline"/></Reveal>
        <Reveal className="capability-card card-blue" delay={0.08}><div className="card-number">02 / LISTEN</div><div className="capability-icon"><Mic size={22}/></div><h3>Voice or text</h3><p>Use your browser microphone or type quietly. Spoken replies use the voice built into your browser.</p><div className="card-scanline"/></Reveal>
        <Reveal className="capability-card card-amber" delay={0.16}><div className="card-number">03 / ACT</div><div className="capability-icon"><Zap size={22}/></div><h3>Safe actions</h3><p>Open approved apps, search the web, and run a system scan. Commands never become shell code.</p><div className="card-scanline"/></Reveal>
      </div>
      <Reveal><div className="command-chips"><span>AVAILABLE COMMANDS</span><code>“Hey Jarvis”</code><code>“System scan”</code><code>“Search Google for …”</code><code>“Open Calculator”</code><code>“Play … on YouTube”</code></div></Reveal>
    </section>

    <section className="architecture-section section-wrap" id="architecture">
      <Reveal><div className="section-heading"><div><span className="eyebrow">03 / ARCHITECTURE</span><h2>Your machine<br/><em>stays in charge.</em></h2></div><p>The public page is only the interface. The assistant engine runs on your computer, so commands act on your computer instead of a remote server.</p></div></Reveal>
      <div className="architecture-stage"><Reveal className="architecture-visual"><div className="arch-orbit arch-orbit-a"/><div className="arch-orbit arch-orbit-b"/><div className="arch-center"><Layers3 size={25}/><span>LOCAL<br/>ASSISTANT</span></div><div className="arch-node node-ui"><Radio size={17}/><span>HUD<br/><small>GITHUB PAGES</small></span></div><div className="arch-node node-api"><Cpu size={17}/><span>PYTHON<br/><small>YOUR DEVICE</small></span></div><div className="arch-node node-stats"><Activity size={17}/><span>LIVE DATA<br/><small>PRIVATE LOOP</small></span></div></Reveal>
        <Reveal className="architecture-copy"><span className="eyebrow">LOCAL BY DEFAULT</span><h3>Public interface.<br/>Private computer.</h3><p>The HUD is hosted publicly on GitHub Pages. Your local Python service handles commands and stats only while it is running on your machine. No remote service can open apps on your computer.</p><div className="connection-row"><span className={connected ? 'connection-indicator live' : 'connection-indicator'}/>{connected ? 'LOCAL BACKEND CONNECTED' : 'START THE BACKEND TO CONNECT'}</div><div className="api-path"><code>localhost:8000</code><span>REST · WEBSOCKET</span></div></Reveal></div>
    </section>

    <footer className="site-footer"><a className="brand" href="#top"><div className="brand-mark">J</div><div><strong>J.A.R.V.I.S.</strong><span>PERSONAL ASSISTANT INTERFACE</span></div></a><span>LOCAL BUILD <b>01.1</b> · PYTHON + TYPESCRIPT</span><span><Battery size={13}/> {stats.battery == null ? 'BATTERY N/A' : `${Math.round(stats.battery)}% BATTERY`}</span></footer>
  </main>;
}
