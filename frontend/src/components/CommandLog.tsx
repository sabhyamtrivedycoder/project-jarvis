export type LogEntry = { id: number; role: 'user' | 'assistant' | 'system'; text: string; time: Date | null };
export default function CommandLog({ entries }: { entries: LogEntry[] }) {
  return <div className="log-list">{entries.map(entry => <article className={`log-entry ${entry.role}`} key={entry.id}><div className="log-meta"><span>{entry.role === 'user' ? 'OPERATOR' : entry.role === 'assistant' ? 'J.A.R.V.I.S.' : 'SYSTEM'}</span><time>{entry.time?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) ?? '--:--:--'}</time></div><p>{entry.text}</p></article>)}</div>;
}
