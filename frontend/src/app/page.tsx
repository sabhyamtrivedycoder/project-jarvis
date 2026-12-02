'use client';

import { useEffect, useRef, useState } from 'react';
import { Activity, Battery, Cpu, Mic, MicOff, Radio, Send, ShieldCheck, Wifi } from 'lucide-react';
import ArcReactorCore from '@/components/ArcReactorCore';
import SystemTelemetry from '@/components/SystemTelemetry';
import CommandLog, { LogEntry } from '@/components/CommandLog';

type Stats = { cpu?: number; memory?: number; battery?: number | null; battery_plugged?: boolean | null; time?: string; platform?: string };
type SpeechRecognitionLike = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: any) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };

const API = process.env.NEXT_PUBLIC_JARVIS_API ?? 'http://localhost:8000';

export default function Home() {
  const [stats, setStats] = useState<Stats>({});
  const [logs, setLogs] = useState<LogEntry[]>([{ id: 1, role: 'system', text: 'Local interface initialized. Awaiting input.', time: new Date() }]);
  const [state, setState] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const id = useRef(2);

  const addLog = (role: LogEntry['role'], text: string) => setLogs(prev => [...prev.slice(-39), { id: id.current++, role, text, time: new Date() }]);
  const speak = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };
  const sendCommand = async (value: string) => {
    const text = value.trim(); if (!text) return;
    setError(''); setInput(''); setState('listening'); addLog('user', text);
    try {
      const response = await fetch(`${API}/api/command`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (!response.ok) throw new Error('Backend request failed');
      const result = await response.json(); addLog('assistant', result.reply); setState('speaking'); speak(result.reply);
      if (result.stats) setStats(result.stats);
      window.setTimeout(() => setState('idle'), 1400);
    } catch {
      setError('Backend offline. Start the Python server to use desktop commands.'); addLog('system', 'Backend connection unavailable.'); setState('idle');
    }
  };
  const startListening = () => {
    if (recognition.current) { recognition.current.start(); setState('listening'); setError(''); }
    else setError('Speech recognition is not available in this browser. Try Chrome or Edge.');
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
    let socket: WebSocket | null = null; let retry: number;
    const connect = () => {
      socket = new WebSocket(API.replace(/^http/, 'ws') + '/ws');
      socket.onopen = () => setConnected(true);
      socket.onclose = () => { setConnected(false); retry = window.setTimeout(connect, 2500); };
      socket.onerror = () => socket?.close();
      socket.onmessage = event => { try { const message = JSON.parse(event.data); if (message.type === 'telemetry') setStats(message.stats); } catch { /* Ignore malformed status events. */ } };
    };
    connect();
    const poll = window.setInterval(async () => { try { const response = await fetch(`${API}/api/stats`); if (response.ok) setStats(await response.json()); } catch { /* WebSocket and command status display the offline state. */ } }, 8000);
    return () => { window.clearInterval(poll); window.clearTimeout(retry); socket?.close(); recognition.current?.stop(); };
  }, []);

  const localTime = stats.time ? new Date(stats.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--';
  return <main className="dashboard">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">J</div><div><strong>J.A.R.V.I.S.</strong><span>PERSONAL ASSISTANT INTERFACE</span></div></div>
      <div className="top-meta"><span className="secure"><ShieldCheck size={14}/> LOCAL SESSION</span><span className="connection"><i className={connected ? 'dot online' : 'dot'} />{connected ? 'SYSTEM LINKED' : 'WAITING FOR BACKEND'}</span><span className="clock">{localTime}</span></div>
    </header>
    <section className="hero-grid">
      <aside className="panel telemetry-panel"><div className="panel-title"><span><Activity size={15}/> SYSTEM TELEMETRY</span><span className="live-tag">LIVE</span></div><SystemTelemetry stats={stats}/><div className="platform-line"><Cpu size={13}/><span>{stats.platform ?? 'LOCAL'} NODE</span><Wifi size={13}/><span>NETWORK ACTIVE</span></div></aside>
      <section className="core-stage"><div className="stage-label">PERSONAL ASSISTANT <span>·</span> ONLINE</div><ArcReactorCore state={state}/><div className="core-status">{state === 'listening' ? 'LISTENING FOR INPUT' : state === 'speaking' ? 'RESPONSE IN PROGRESS' : 'SYSTEM STANDBY'}</div><div className="core-caption">{state === 'listening' ? 'Speak clearly, I am listening.' : state === 'speaking' ? 'Processing complete.' : 'Ready when you are.'}</div></section>
      <aside className="panel log-panel"><div className="panel-title"><span><Radio size={15}/> NEURAL TERMINAL</span><span className="log-count">{String(logs.length).padStart(2, '0')} EVENTS</span></div><CommandLog entries={logs}/></aside>
    </section>
    <section className="command-area"><div className="quick-actions"><button onClick={() => sendCommand('Hey Jarvis')}><Activity size={15}/> WAKE JARVIS</button><button onClick={() => sendCommand('open browser')}><Wifi size={15}/> OPEN BROWSER</button><button onClick={() => sendCommand('system scan')}><Cpu size={15}/> SYSTEM SCAN</button><button onClick={() => sendCommand('help')}><ShieldCheck size={15}/> CODING MODE</button></div><form className="command-form" onSubmit={event => { event.preventDefault(); void sendCommand(input); }}><span className="prompt-mark">&gt;_</span><input value={input} onChange={event => setInput(event.target.value)} placeholder="Enter a command or ask J.A.R.V.I.S..." aria-label="Command input"/><button className="voice-button" type="button" onClick={startListening} aria-label="Start voice input" disabled={!voiceSupported}>{voiceSupported ? <Mic size={17}/> : <MicOff size={17}/>}<span>{voiceSupported ? 'VOICE' : 'VOICE N/A'}</span></button><button className="send-button" type="submit" aria-label="Send command"><Send size={17}/></button></form>{error && <p className="error-note">{error}</p>}<div className="hint">TRY: “SEARCH GOOGLE FOR SPACE NEWS” · “PLAY LOFI ON YOUTUBE” · “OPEN CALCULATOR”</div></section>
    <footer><span>J.A.R.V.I.S. LOCAL BUILD <b>01.0</b></span><span><Battery size={12}/> {stats.battery == null ? 'BATTERY N/A' : `BATTERY ${Math.round(stats.battery)}%`} {stats.battery_plugged ? '· CHARGING' : ''}</span><span>DESIGNED FOR YOUR DESKTOP</span></footer>
  </main>;
}
