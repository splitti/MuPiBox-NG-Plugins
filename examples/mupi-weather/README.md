# MuPi Weather / MuPi Wetter

A bilingual (German/English) touch app for three local forecast dates. Large weather illustrations, simple clothing/outdoor tips, touch details, high/low, rain probability, wind, UV, sunrise and sunset. Optional host TTS on explicit tap. Original local vector artwork; MIT. Forecasts are not official severe-weather warnings. No tracking, GPS, exact address, external scripts or direct network access.

## Setup
Install on a compatible NG host (companion host PR splitti/MuPiBox-NG#51). Approve weather, storage and optionally audio. In the authenticated app settings enter only city or postcode and optional ISO country code; enable online weather after reading the privacy notice. Verify the resolved city/region/country shown in the app; the provider ranks matches. Narrow ambiguous places with a postcode or region. Open-Meteo receives the location query and approximate coordinates; service is free only for noncommercial use. Forecast attribution: Open-Meteo.com, CC BY 4.0; geocoding: GeoNames. See https://open-meteo.com/en/terms and https://open-meteo.com/en/docs/geocoding-api .

The host caches forecasts for 30 minutes, uses a same-day stale cache for up to six hours on upstream failures, and refuses previous-day data. The app refreshes only while visible. On failure it shows an explicit unavailable state. The offline standalone browser example is visibly marked as sample data and never calls the provider. No live data is claimed in preview.

## Test and package
```sh
node --test tests/mupi_weather.test.cjs
python3 tools/mupiapp.py pack examples/mupi-weather dist/mupi-weather.mupiapp --exclude README.md
python3 tools/mupiapp.py validate dist/mupi-weather.mupiapp
```
Use a local static web server for the standalone sample. Device/Qt touch layout, actual Open-Meteo response, location ambiguity, permission revocation and host TTS still require integration validation before publication.
