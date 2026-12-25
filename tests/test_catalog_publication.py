import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tools"))
import publish_catalog as pub
from test_catalog import validate

class PublicationTests(unittest.TestCase):
    def feeds(self):
        return {f:pub.load(ROOT/"catalog"/(f+".json")) for f in pub.FEEDS}

    def test_versions(self):
        self.assertLess(pub.version("1.2.0-beta.9"),pub.version("1.2.0-beta.14"))
        self.assertLess(pub.version("1.2.0-beta.14"),pub.version("1.2.0"))
        self.assertLess(pub.version("1.2.0"),pub.version("1.2.1-alpha.1"))

    def test_phoniebox_publication_requests_album_control_without_rewriting_old_feed(self):
        feeds = self.feeds()
        # Exercise planning even after this package has been officially published.
        for feed in feeds.values():
            for entry in feed["apps"]:
                if entry["id"] == "community.five-buttons":
                    entry["version"] = "0.1.0-beta.2"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "five-buttons")
        self.assertEqual(set(candidate[4]["permissions"]),
                         {"storage", "playback-control", "media-library-control"})
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(pub.CAPABILITIES["community.five-buttons"],
                         {"storage", "playback-control"})

    def test_all_feeds_valid_and_classified(self):
        feeds = self.feeds()
        for data in feeds.values():
            validate(data)
        for slug,asset,builder,dest,manifest,old in pub.plan(feeds):
            self.assertIn(slug,pub.BUILDS)
            self.assertNotIn(slug,pub.EXCLUDED)
            self.assertTrue(not old or pub.version(manifest["version"]) > pub.version(old["version"]))

    def test_countdown_audio_release_uses_capability_catalog(self):
        feeds = self.feeds()
        for feed in feeds.values():
            for entry in feed["apps"]:
                if entry["id"] == "community.countdown":
                    entry["version"] = "1.1.0"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "countdown")
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(set(candidate[4]["permissions"]),
                         {"storage", "shared-assets", "audio", "media-library-control", "playback-control", "playback"})

    def test_weather_only_in_compatible_catalog(self):
        feeds = self.feeds()
        for feed in feeds.values():
            for e in feed["apps"]:
                if e["id"] == "community.mupi-weather":
                    e["version"] = "0.0.1"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "mupi-weather")
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(set(candidate[4]["permissions"]), {"weather", "storage", "audio"})
        self.assertNotIn("weather", pub.BASE_PERMISSIONS)
        self.assertNotIn("community.mupi-weather", [e["id"] for e in feeds["apps"]["apps"]])

    def test_new_apps_are_enrolled_without_putting_timers_in_legacy_feeds(self):
        candidates={row[0]:row for row in pub.plan(self.feeds())}
        for slug in ['mupi-escape','mupi-mathe-mission','mupi-rechenspass']:
            self.assertIn(slug,candidates)
            self.assertEqual(candidates[slug][3],'apps')
            self.assertLessEqual(set(candidates[slug][4]['permissions']),pub.BASE_PERMISSIONS)
        self.assertEqual(candidates['mupi-party'][3],'capability-apps')
        self.assertIn('mupi-wochenplan',pub.EXCLUDED)
        self.assertNotIn('mupi-wochenplan',candidates)
        self.assertNotIn('timers',pub.BASE_PERMISSIONS)
        self.assertTrue(all('timers' not in row[4]['permissions'] for row in candidates.values()))

    def test_new_app_requires_explicit_review(self):
        with patch.dict(pub.BUILDS,{},clear=True):
            with self.assertRaisesRegex(ValueError,"Classify every app"):
                pub.plan(self.feeds())

    def test_compatibility_feeds(self):
        feeds=self.feeds()
        for e in feeds["apps"]["apps"]:
            self.assertLessEqual(set(e["permissions"]),pub.BASE_PERMISSIONS)
        for e in feeds["capability-apps"]["apps"]:
            self.assertIn(set(e["permissions"]),
                          (pub.CAPABILITIES[e["id"]], pub.PUBLICATION_CAPABILITIES[e["id"]]))

    def test_newer_version_selected_over_legacy(self):
        feeds=self.feeds()
        # A newer capability entry must not be replaced with a legacy release.
        id="community.fotospass"
        candidate=next(e for e in feeds["capability-apps"]["apps"] if e["id"]==id)
        candidate["version"]="99.0.0"
        self.assertNotIn(id,[c[4]["id"] for c in pub.plan(feeds)])

if __name__=="__main__":
    unittest.main()
