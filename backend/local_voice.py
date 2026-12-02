"""Optional microphone loop. Install requirements-voice.txt, then run python local_voice.py."""
from __future__ import annotations

import speech_recognition as sr
import pyttsx3

from commands import handle_command


def main() -> None:
    recognizer = sr.Recognizer()
    speaker = pyttsx3.init()
    speaker.setProperty("rate", 178)
    print("J.A.R.V.I.S. voice loop ready. Say 'Hey Jarvis' or press Ctrl+C to stop.")
    with sr.Microphone() as source:
        recognizer.adjust_for_ambient_noise(source, duration=0.6)
        while True:
            try:
                audio = recognizer.listen(source, timeout=5, phrase_time_limit=8)
                heard = recognizer.recognize_google(audio).strip()
                print(f"You: {heard}")
                lowered = heard.lower()
                if "jarvis" not in lowered:
                    continue
                command = lowered.replace("hey jarvis", "", 1).replace("jarvis", "", 1).strip(" ,")
                result = handle_command(command or "Hey Jarvis")
                reply = result["reply"]
                print(f"J.A.R.V.I.S.: {reply}")
                speaker.say(reply)
                speaker.runAndWait()
            except sr.WaitTimeoutError:
                continue
            except sr.UnknownValueError:
                print("Didn't catch that. Try again.")
            except sr.RequestError as exc:
                print(f"Speech recognition service unavailable: {exc}")
                print("The optional desktop voice loop uses Google's speech recognition endpoint.")
                break


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nVoice loop stopped.")
    except (OSError, AttributeError) as exc:
        print(f"Microphone unavailable: {exc}")
