"""Community apps must not use browser audio on the box.

From NG 1.1.3-test.2 the touchscreen mutes browser audio, because it bypassed
the box volume limits. Example apps may use browser audio only in the
standalone browser preview. This test fails when a new file uses a browser
audio API, so a reviewer checks that it is preview-only before adding it to
PREVIEW_ONLY with the gate that proves it.
"""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"
BROWSER_AUDIO = re.compile(
    r"new\s+(?:window\.)?Audio\s*\(|AudioContext|webkitAudioContext|speechSynthesis|"
    r"SpeechSynthesisUtterance|createElement\(\s*['\"](?:audio|video)['\"]|<audio\b|<video\b"
)

# File (relative to examples/) -> code that keeps its browser audio in the
# preview branch. Every snippet must be present.
PREVIEW_ONLY = {
    # new Audio and speechSynthesis only after `preview` is detected.
    "funny-mupi/app.js": ["if (preview) {", "preview = !!(context && context.preview === true)"],
    # The HTMLAudio players are created only when not hosted.
    "mupi-wasserschlacht/audio-player.js": ["this.music=hosted?null:create(MUSIC,true);",
                                            "this.sfx=hosted?{}:"],
    # Host playMusic/playSample when hosted, new Audio otherwise.
    "mupi-run/sound.js": ["if (sdk.isHosted) {", "const method = music ? 'playMusic' : 'playSample';"],
}
SDK_GATE = "if (bridge) return invoke('audio.note', payload);"


def code_files():
    for path in sorted(EXAMPLES.rglob("*")):
        if path.suffix in {".js", ".mjs", ".html", ".htm"} and "node_modules" not in path.parts:
            yield path


class BrowserAudioHostOnlyTest(unittest.TestCase):
    def test_browser_audio_only_in_reviewed_preview_paths(self):
        for path in code_files():
            text = path.read_text(encoding="utf-8", errors="replace")
            match = BROWSER_AUDIO.search(text)
            if not match:
                continue
            rel = path.relative_to(EXAMPLES).as_posix()
            with self.subTest(file=rel):
                if path.name == "mupibox-sdk.js":
                    gate = text.find(SDK_GATE)
                    self.assertNotEqual(gate, -1, "SDK copy without the host bridge branch for notes")
                    self.assertLess(gate, text.find("new AC()"), "SDK copy creates WebAudio before the host branch")
                    continue
                self.assertIn(rel, PREVIEW_ONLY, f"browser audio ({match.group(0)}) outside a reviewed preview path")
                for snippet in PREVIEW_ONLY[rel]:
                    self.assertIn(snippet, text, "preview gate changed; review the browser audio path again")


if __name__ == "__main__":
    unittest.main()
