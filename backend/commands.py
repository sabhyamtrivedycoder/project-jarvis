from __future__ import annotations

import datetime as dt
import platform
import shutil
import subprocess
import webbrowser
from urllib.parse import quote_plus

import psutil


def system_stats() -> dict:
    try:
        battery = psutil.sensors_battery()
    except (AttributeError, OSError, NotImplementedError):
        battery = None
    try:
        network = psutil.net_io_counters()
        network_bytes = network.bytes_sent + network.bytes_recv if network else 0
    except (OSError, NotImplementedError):
        network_bytes = 0
    return {
        "cpu": psutil.cpu_percent(interval=0.1),
        "memory": psutil.virtual_memory().percent,
        "battery": battery.percent if battery else None,
        "battery_plugged": battery.power_plugged if battery else None,
        "network": network_bytes,
        "time": dt.datetime.now().astimezone().isoformat(),
        "platform": platform.system(),
    }


def _open_allowlisted_app(name: str) -> str:
    """Launch only known applications; never execute arbitrary spoken text."""
    key = name.lower().strip()
    system = platform.system()
    app_commands = {
        "calculator": {"Windows": ["calc.exe"], "Darwin": ["open", "-a", "Calculator"], "Linux": ["gnome-calculator"]},
        "calc": {"Windows": ["calc.exe"], "Darwin": ["open", "-a", "Calculator"], "Linux": ["gnome-calculator"]},
        "notepad": {"Windows": ["notepad.exe"], "Darwin": ["open", "-a", "TextEdit"], "Linux": ["gedit"]},
        "text editor": {"Windows": ["notepad.exe"], "Darwin": ["open", "-a", "TextEdit"], "Linux": ["gedit"]},
    }
    if key in {"browser", "chrome", "web browser"}:
        webbrowser.open("https://www.google.com")
        return "Opening your default browser."
    if key in {"vscode", "vs code", "code editor"}:
        executable = shutil.which("code")
        command = [executable] if executable else None
    else:
        command = app_commands.get(key, {}).get(system)
    if not command or (system == "Linux" and not shutil.which(command[0])):
        return f"I couldn't find {name} on this computer, or it isn't on my safe launch list."
    try:
        subprocess.Popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return f"Opening {name}."
    except OSError:
        return f"I couldn't open {name}."


def ask_ai_brain(prompt: str) -> str:
    """Safe offline fallback; external AI providers are intentionally not configured."""
    normalized = prompt.strip().lower()
    if any(word in normalized for word in ("hello", "hi", "hey")):
        return "Hello. I'm online and ready to help."
    if "help" in normalized:
        return "Try the time, a system scan, a Google or YouTube search, or opening Calculator, Notepad, VS Code, or your browser."
    return "I can run the built-in desktop commands offline. Broader AI answers need a provider configured by you."


def handle_command(raw: str) -> dict:
    text = raw.strip()
    lower = text.lower()
    if not text:
        return {"reply": "I didn't catch a command.", "kind": "error"}
    if lower in {"jarvis", "hey jarvis", "hi jarvis"}:
        return {"reply": "At your service. All systems are online.", "kind": "reply"}
    if "time" in lower or "date" in lower:
        now = dt.datetime.now().astimezone()
        return {"reply": f"It is {now.strftime('%I:%M %p')} on {now.strftime('%A, %B')} {now.day}, {now.year}.", "kind": "reply"}
    if any(phrase in lower for phrase in ("system scan", "system status", "diagnostics", "cpu", "ram", "memory")):
        stats = system_stats()
        battery = f" Battery is {stats['battery']} percent." if stats["battery"] is not None else " Battery status is unavailable."
        return {"reply": f"Scan complete. CPU {stats['cpu']:.0f} percent, memory {stats['memory']:.0f} percent.{battery}", "kind": "reply", "stats": stats}
    if lower.startswith("search google for "):
        query = text[len("search google for "):].strip()
        if query:
            webbrowser.open("https://www.google.com/search?q=" + quote_plus(query))
            return {"reply": f"Searching Google for {query}.", "kind": "reply"}
    if lower.startswith("play ") and " on youtube" in lower:
        query = text[5:lower.rfind(" on youtube")].strip()
        if query:
            webbrowser.open("https://www.youtube.com/results?search_query=" + quote_plus(query))
            return {"reply": f"Searching YouTube for {query}.", "kind": "reply"}
    for prefix in ("open ", "launch ", "start "):
        if lower.startswith(prefix):
            return {"reply": _open_allowlisted_app(text[len(prefix):]), "kind": "reply"}
    return {"reply": ask_ai_brain(text), "kind": "reply"}
