# MuPi Weather / MuPi Wetter

A bilingual (German/English) touch app for three local forecast dates. Large weather illustrations, simple clothing/outdoor tips, touch details, high/low, rain probability, wind, UV, sunrise and sunset. Optional host TTS on explicit tap. Original locally bundled, AI-assisted illustrations in the approved MuPi visual style; MIT source. Forecasts are not official severe-weather warnings. No tracking, GPS, exact address, external scripts or direct network access.

## Artwork and seasonal display (0.1.3)
The visual layout follows the approved illustrated mockup: wooden logo sign, three large framed forecast cards, orange MuPi, today's speech bubble, optional three-day overview TTS, and a detail view with warm/cool temperature values, a clothing tip and five illustrated metric tiles. Local illustrated WebP scenery changes with each forecast date and temperature, not the box clock: spring blossom, summer meadow, autumn foliage, winter without snow, and snow only for actual snow codes. Frost/cool/mild/warm/hot tinting and weather tinting are independent; the overview uses today's backdrop while each card and detail view use their own date. Southern-hemisphere seasons are reversed if supplied by the compatible host, otherwise north is the fallback. MuPi wears a hat and scarf on cold dry days without falsely showing snow. Nine transparent 420×420 WebP mascot illustrations, five 800×480 WebP backgrounds, and one 512×512 JPEG store cover and a 192×192 PNG icon (native Qt compatible); approximately 1 MB total. Small UI symbols remain lightweight SVGs. No animation loops or remote assets.

## Setup
Install on a compatible NG host (companion host PR splitti/MuPiBox-NG#51). Approve weather, storage and optionally audio. In the authenticated app settings enter only city or postcode and optional ISO country code; enable online weather after reading the privacy notice. Verify the resolved city/region/country shown in the app; the provider ranks matches. Narrow ambiguous places with a postcode or region. For numeric postcodes, provide the ISO country code; if the host cannot resolve a postcode, use the town name. Compatible hosts with the German offline postcode lookup use public GeoNames centroid data without a second online provider. Open-Meteo receives the location query and approximate coordinates; service is free only for noncommercial use. Forecast attribution: Open-Meteo.com, CC BY 4.0; geocoding: GeoNames. See https://open-meteo.com/en/terms and https://open-meteo.com/en/docs/geocoding-api .

The host caches forecasts for 30 minutes, uses a same-day stale cache for up to six hours on upstream failures, and refuses previous-day data. The app refreshes only while visible. On failure it shows an explicit unavailable state. The offline standalone browser example is visibly marked as sample data and never calls the provider. No live data is claimed in preview.

## Test and package
```sh
node --test tests/mupi_weather.test.cjs
python3 tools/mupiapp.py pack examples/mupi-weather dist/mupi-weather.mupiapp --exclude README.md
python3 tools/mupiapp.py validate dist/mupi-weather.mupiapp
```
Use a local static web server for the standalone sample. Device/Qt touch layout, actual Open-Meteo response, location ambiguity, permission revocation and host TTS still require integration validation before publication.

## Messuhren

Mit einem NG ab 1.2.1 zeigt die App Temperatur, Luftfeuchte, Wind, Luftdruck und Regen als Messuhren.
Die Werte kommen von Open-Meteo zusammen mit der Vorhersage. Ältere Versionen zeigen nur die Vorhersage.
