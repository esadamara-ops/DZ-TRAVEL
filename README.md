# DZ TRAVEL

DZ TRAVEL is a French-, Arabic- and English-language progressive web app for finding mapped places and services in Algeria. The web app lives at the repository root and is published with GitHub Pages. The existing `DZ_TRAVEL_Android_source.zip` is a separate early native Android prototype; the PWA is the usable, installable mobile version.

## Use and install on Samsung Android

Open **https://esadamara-ops.github.io/DZ-TRAVEL/** in Samsung Internet or Chrome. Choose Français, العربية or English from the language menu. Place names use the requested language when OpenStreetMap has a corresponding name tag, and fall back to another available name. Search for a wilaya, commune or named destination, choose a category, or explicitly request nearby search to use the browser's location permission. Search results include available phone numbers, tap-to-call links and Wikimedia Commons photos when those records provide one. The **Urgence** tab provides tap-to-call numbers for Civil Protection (14), Police (1548) and Gendarmerie (1055), with a reminder to check local availability and links to the agencies.

The **Ambassades** tab searches the OpenStreetMap area for Algeria (boundary relation 192756) for foreign embassies and consulates. It shows only countries with a mapped representation inside that exact area, with flags, an explicit “mapped location in Algeria” label, and available tap-to-call numbers. Contacts are community-contributed, not officially verified; check with the mission's official website before relying on a number.

The search looks up destinations with OpenStreetMap Nominatim and loads up to 70 named places within about 12 km from the public Overpass API. The map, directions, local favourites, trip notes and a data-grounded travel helper are available from the bottom navigation.

To install, open the site over HTTPS in Chrome or Samsung Internet, open the browser menu, and select **Ajouter à l'écran d'accueil** or **Installer l'application**. Some browser versions show an **Installer** button in the app header. Searches need an Internet connection; the app shell and locally saved favorites/trip notes remain available offline.

## Data, privacy and limitations

- Place search and coordinates come from [OpenStreetMap](https://www.openstreetmap.org/copyright) via the public Nominatim and Overpass services. Photos appear only when an OSM record supplies a Wikimedia Commons reference or an HTTPS image hosted by Wikimedia; the credit links to its source page. Phone numbers and localized names are shown only when present in source data. The app shows when a query was made, not a claim about when each source record was last edited. Place coverage, hours, addresses and contact information vary; missing values are not fabricated.
- Emergency numbers are displayed as commonly published contact numbers; their availability may vary by locality, network and service. In an emergency, contact local emergency services and follow their guidance; the app is not an emergency-dispatch service.
- The embassy directory uses the exact Algeria administrative area in the public Overpass service (OSM boundary relation 192756) to find diplomatic offices inside the country's boundary; it does not search for offices in Morocco, Tunisia, or other countries. It shows only the country and telephone details tagged on those records. Country records and numbers may be missing, stale, or incorrectly contributed. Loading the directory shares the request and the device's network address with that map-data provider.
- Destination text is sent to Nominatim; a nearby search sends the requested location coordinates to Overpass. Opening the map loads map tiles from OpenStreetMap and discloses the displayed area and network address to that provider. Loading an available photo contacts Wikimedia and reveals the network address to that provider. Precise location is only requested after the user presses **Autour de moi** and grants permission. Favorites, itinerary and notes are stored in browser local storage. There is no account, application backend or analytics.
- Public community endpoints can throttle or be temporarily unavailable. Searches are limited to an approximate 12 km radius and 70 results; this is not an exhaustive national directory. A missing result does not establish that a service or place does not exist.
- Map tiles are served by OpenStreetMap under its tile usage policy. Respect the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) and [tile usage policy](https://operations.osmfoundation.org/policies/tiles/); do not use this public-endpoint design for high-volume production traffic without an appropriately provisioned provider.
- No ads, AdMob SDK, payments, booking commissions, paid placement or user charges are included. Advertising must remain disabled until a compliant consent flow and the relevant Google configuration are implemented.
- GitHub Pages provides HTTPS for the published site. This static PWA does not provide a backend, server-side rate limits, operational backups or monitoring. It does not claim to be invulnerable or fully RGPD-compliant for every future integration; any backend, analytics or advertising addition requires a separate privacy and security review.

## Deploy and update

The workflow `.github/workflows/deploy-pages.yml` publishes the repository root on pushes to `main` and on manual runs. One-time setup is required: in the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source and save. Then, in **Actions → Publier DZ TRAVEL (PWA)**, run the workflow on `main` if the automatic run asks for approval. Once that run succeeds, the public address is:

**https://esadamara-ops.github.io/DZ-TRAVEL/**

To update the app, push changes to `main`; wait for **Publier DZ TRAVEL (PWA)** in the Actions tab to finish, then reload the site. The service worker updates its cached app shell when the new version is visited.

## Source and native Android path

The PWA source is `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, and the PNG app icons generated from the supplied DZ TRAVEL logo. It does not require a build step or private API key. The separate Android archive has its own README and CI workflow; it is a native Compose prototype, not a webview wrapper for this PWA. A later Android app can reuse the documented OpenStreetMap sources and wrap the hosted PWA using a maintained Trusted Web Activity or implement native screens. The archive is retained unchanged so its existing Android build workflow continues to work.
