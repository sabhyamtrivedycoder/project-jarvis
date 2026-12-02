import { Battery, BatteryCharging, Cpu, MemoryStick } from 'lucide-react';

type Stats = { cpu?: number; memory?: number; battery?: number | null; battery_plugged?: boolean | null };
function Meter({ label, value, icon, color = 'cyan' }: { label: string; value: number | null | undefined; icon: React.ReactNode; color?: string }) {
  const amount = value == null ? 0 : Math.max(0, Math.min(100, value));
  return <div className="meter"><div className="meter-heading"><span className="meter-label">{icon}{label}</span><strong>{value == null ? 'N/A' : `${Math.round(value)}%`}</strong></div><div className="meter-track"><i className={color} style={{ width: `${amount}%` }}/></div></div>;
}
export default function SystemTelemetry({ stats }: { stats: Stats }) {
  return <div className="meters"><Meter label="PROCESSOR" value={stats.cpu} icon={<Cpu size={14}/>}/><Meter label="MEMORY" value={stats.memory} icon={<MemoryStick size={14}/>} color="blue"/><Meter label="BATTERY" value={stats.battery} icon={stats.battery_plugged ? <BatteryCharging size={14}/> : <Battery size={14}/>} color="amber"/></div>;
}
