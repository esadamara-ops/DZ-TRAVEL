"use strict";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const MAX_RESULTS = 70;
const STORAGE = { favorites: "dztravel:favorites:v1", trip: "dztravel:trip:v1", notes: "dztravel:notes:v1", nominatimTime: "dztravel:nominatim-time:v1", overpassTime: "dztravel:overpass-time:v1" };
const categoryConfig = {
  all: { label: "Tous les lieux", icon: "✳", filters: ['amenity~"^(restaurant|cafe|fast_food|bar|pub|hotel|hospital|clinic|doctors|pharmacy|dentist|place_of_worship|fuel|bank|atm|post_office|police|fire_station|townhall|bus_station|taxi|car_rental|marketplace|library|theatre|cinema|arts_centre|community_centre)$"', 'tourism~"^(hotel|hostel|guest_house|motel|camp_site|attraction|museum|gallery|viewpoint|information|alpine_hut)$"', 'historic~".+"', 'leisure~"^(beach_resort|marina|park|nature_reserve|water_park|sports_centre|stadium|playground|swimming_pool)$"', 'natural~"^(beach|hot_spring|waterfall|cave_entrance|peak)$"'] },
  stay: { label: "Hébergements", icon: "⌂", filters: ['tourism~"^(hotel|hostel|guest_house|motel|camp_site|alpine_hut)$"', 'amenity="hotel"'] },
  food: { label: "Restaurants et cafés", icon: "◒", filters: ['amenity~"^(restaurant|cafe|fast_food|bar|pub|food_court)$"'] },
  car: { label: "Services automobiles", icon: "◇", filters: ['amenity="car_rental"', 'shop~"^(car|car_repair|car_parts)$"', 'service~"^(vehicle_rental|car_rental)$"'] },
  beach: { label: "Plages et nature", icon: "⌁", filters: ['natural~"^(beach|hot_spring|waterfall|cave_entrance|peak)$"', 'leisure~"^(beach_resort|marina|park|nature_reserve|water_park)$"', 'tourism="viewpoint"'] },
  heritage: { label: "Patrimoine et histoire", icon: "⌘", filters: ['historic~".+"', 'tourism~"^(museum|gallery|attraction)$"'] },
  activity: { label: "Activités et loisirs", icon: "✳", filters: ['leisure~"^(sports_centre|stadium|playground|swimming_pool|water_park|golf_course|fitness_centre)$"', 'tourism~"^(attraction|museum|gallery|viewpoint)$"', 'amenity~"^(cinema|theatre|arts_centre|library)$"'] },
  mosque: { label: "Mosquées et lieux de culte", icon: "☾", filters: ['amenity="place_of_worship"'] },
  health: { label: "Santé", icon: "✚", filters: ['amenity~"^(hospital|clinic|doctors|pharmacy|dentist)$"'] },
  fuel: { label: "Stations-service", icon: "⛽", filters: ['amenity="fuel"'] },
  services: { label: "Services et administrations", icon: "▤", filters: ['amenity~"^(bank|atm|post_office|police|fire_station|townhall|courthouse|embassy)$"'] },
  transport: { label: "Transports", icon: "↗", filters: ['amenity~"^(bus_station|taxi|ferry_terminal|car_rental)$"', 'public_transport~"^(station|stop_position)$"', 'railway~"^(station|halt)$"'] }
};
const elements = {
  form: document.querySelector("#search-form"), destination: document.querySelector("#destination"),
  category: document.querySelector("#category"), nearby: document.querySelector("#nearby-button"),
  status: document.querySelector("#status"), results: document.querySelector("#results"),
  resultsTitle: document.querySelector("#results-title"), resultsMeta: document.querySelector("#results-meta"),
  updatedAt: document.querySelector("#updated-at"), map: document.querySelector("#map"),
  install: document.querySelector("#install-button"), assistantForm: document.querySelector("#assistant-form"),
  assistantQuestion: document.querySelector("#assistant-question"), assistantAnswer: document.querySelector("#assistant-answer")
};
let currentPlaces = [];
let origin = null;
let destinationName = "";
let leafletMap = null;
let mapMarkers = [];
let installPrompt = null;
const lastRequest = { nominatim: 0, overpass: 0 };

function text(value, max = 300) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    setStatus("Le stockage local est indisponible sur cet appareil.", true);
  }
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle("error", isError);
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal, headers: { Accept: "application/json", ...options.headers } });
    if (!response.ok) throw new Error(`Service de données indisponible (${response.status}).`);
    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw new Error("La recherche a expiré. Réessayez dans un instant.");
    if (error instanceof TypeError) throw new Error("Connexion impossible au service cartographique. Vérifiez Internet et réessayez.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function respectServiceLimit(service) {
  const key = service === "nominatim" ? STORAGE.nominatimTime : STORAGE.overpassTime;
  let previous = lastRequest[service];
  try {
    previous = Math.max(previous, Number(localStorage.getItem(key)) || 0);
  } catch {
    setStatus("Le navigateur limite le stockage local ; cette recherche continue sans mémoriser son délai.");
  }
  const requestAt = Math.max(Date.now(), previous + 1100);
  lastRequest[service] = requestAt;
  try {
    localStorage.setItem(key, String(requestAt));
  } catch {
    setStatus("Le navigateur limite le stockage local ; cette recherche continue sans mémoriser son délai.");
  }
  if (requestAt > Date.now()) await wait(requestAt - Date.now());
}

function getCoordinates(feature) {
  const lat = Number(feature.lat ?? feature.center?.lat);
  const lon = Number(feature.lon ?? feature.center?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 18 || lat > 38 || lon < -9 || lon > 13) return null;
  return { lat, lon };
}

function cleanPlace(feature) {
  const tags = feature.tags && typeof feature.tags === "object" ? feature.tags : {};
  const coordinates = getCoordinates(feature);
  const name = text(tags.name || tags["name:fr"] || tags["name:ar"], 160);
  if (!coordinates || !name) return null;
  const categoryKey = elements.category.value;
  const category = categoryKey === "all" ? categoryFromTags(tags) : categoryConfig[categoryKey].label;
  const address = [tags["addr:street"], tags["addr:housenumber"], tags["addr:suburb"], tags["addr:city"] || tags["addr:town"] || tags["addr:village"]].map(value => text(value, 100)).filter(Boolean).join(", ");
  const id = `${feature.type || "node"}/${String(feature.id || "").slice(0, 40)}`;
  return {
    id, name, category, icon: categoryConfig[categoryKey]?.icon || "✳",
    address, lat: coordinates.lat, lon: coordinates.lon,
    openingHours: text(tags.opening_hours, 160), phone: text(tags.phone || tags["contact:phone"], 80),
    website: safeWebsite(tags.website || tags["contact:website"]), source: "OpenStreetMap",
    consultedAt: new Date().toISOString(), tags: safeTags(tags)
  };
}

function safeWebsite(value) {
  const candidate = text(value, 300);
  try {
    const url = new URL(candidate);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function safeTags(tags) {
  const allowed = ["tourism", "amenity", "historic", "natural", "leisure", "shop", "railway", "public_transport", "religion", "denomination", "cuisine", "wheelchair", "wikidata", "wikipedia", "wikimedia_commons"];
  return Object.fromEntries(allowed.filter(key => typeof tags[key] === "string").map(key => [key, text(tags[key], 100)]));
}

function categoryFromTags(tags) {
  if (tags.tourism) return "Hébergement ou tourisme";
  if (tags.historic) return "Patrimoine";
  if (tags.natural) return "Nature";
  const lookup = {
    restaurant: "Restaurant", cafe: "Café", fast_food: "Restauration", hotel: "Hébergement",
    hospital: "Santé", clinic: "Santé", pharmacy: "Pharmacie", place_of_worship: "Lieu de culte",
    fuel: "Station-service", bank: "Banque", post_office: "Bureau de poste", taxi: "Taxi",
    car_rental: "Location de voiture", bus_station: "Transport", museum: "Culture"
  };
  return lookup[tags.amenity] || tags.leisure || "Lieu répertorié";
}

async function geocode(query) {
  await respectServiceLimit("nominatim");
  const params = new URLSearchParams({ q: `${query}, Algérie`, format: "jsonv2", limit: "5", countrycodes: "dz", addressdetails: "1", extratags: "1" });
  const results = await fetchJson(`${NOMINATIM_URL}?${params}`);
  const match = results.find(item => {
    const point = getCoordinates(item);
    return point && item.addresstype !== "country";
  });
  if (!match) throw new Error("Destination introuvable en Algérie. Essayez un nom de wilaya ou de commune plus précis.");
  const point = { lat: Number(match.lat), lon: Number(match.lon), name: text(match.name || match.display_name.split(",")[0], 120) };
  const poiClasses = ["amenity", "tourism", "historic", "natural", "leisure", "shop", "railway", "public_transport"];
  if (poiClasses.includes(match.class) && match.osm_type && match.osm_id) {
    const tags = { ...(match.extratags || {}), [match.class]: match.type };
    point.place = {
      id: `${match.osm_type}/${String(match.osm_id).slice(0, 40)}`,
      name: point.name, category: categoryFromTags(tags), icon: categoryConfig[elements.category.value]?.icon || "✳",
      address: text(match.display_name, 240), lat: point.lat, lon: point.lon, source: "OpenStreetMap",
      consultedAt: new Date().toISOString(), tags: safeTags(tags)
    };
  }
  return point;
}

async function findPlaces(point) {
  await respectServiceLimit("overpass");
  const config = categoryConfig[elements.category.value] || categoryConfig.all;
  const filters = config.filters.map(filter => `nwr(around:12000,${point.lat},${point.lon})[name][${filter}];`).join("\n");
  const query = `[out:json][timeout:20];(${filters});out tags center ${MAX_RESULTS};`;
  const body = new URLSearchParams({ data: query });
  const data = await fetchJson(OVERPASS_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body });
  if (!Array.isArray(data.elements)) throw new Error("Réponse cartographique invalide. Réessayez plus tard.");
  const unique = new Map();
  for (const feature of data.elements) {
    const place = cleanPlace(feature);
    if (place) unique.set(place.id, place);
  }
  return [...unique.values()].slice(0, MAX_RESULTS).sort((a, b) => distanceKm(point, a) - distanceKm(point, b));
}

function distanceKm(a, b) {
  const rad = degree => degree * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

async function performSearch(point, placeName, isNearby = false, namedPlace = null) {
  origin = point;
  destinationName = placeName;
  elements.destination.value = isNearby ? "" : placeName;
  setStatus("Recherche des lieux disponibles à proximité…");
  elements.results.replaceChildren(makeWelcome("Chargement des lieux…", "Les résultats proviennent de données ouvertes et peuvent varier selon la couverture cartographique."));
  try {
    currentPlaces = await findPlaces(point);
    if (namedPlace && !currentPlaces.some(place => place.id === namedPlace.id)) currentPlaces.push(namedPlace);
    elements.resultsTitle.textContent = placeName ? `Autour de ${placeName}` : "Autour de vous";
    elements.resultsMeta.replaceChildren();
    const count = document.createElement("span");
    count.textContent = `${currentPlaces.length} lieu${currentPlaces.length === 1 ? "" : "x"} dans un rayon d'environ 12 km`;
    const timestamp = document.createElement("span");
    timestamp.textContent = `Consulté le ${new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`;
    elements.resultsMeta.append(count, timestamp);
    elements.updatedAt.textContent = new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    renderPlaces(elements.results, currentPlaces, "results");
    setStatus(currentPlaces.length ? "Résultats OpenStreetMap. Les informations affichées sont celles disponibles dans la carte." : "Aucun lieu correspondant n'a été trouvé dans les données consultées autour de cette destination.");
    updateMap();
    updateAssistantIntro();
  } catch (error) {
    setStatus(error.message || "La recherche a échoué. Réessayez plus tard.", true);
    elements.results.replaceChildren(makeWelcome("Recherche indisponible", error.message || "Le service cartographique n'a pas pu répondre."));
  }
}

function makeWelcome(title, description) {
  const article = document.createElement("article");
  article.className = "welcome-card";
  const icon = document.createElement("span");
  icon.className = "welcome-icon";
  icon.textContent = "✳";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.textContent = description;
  article.append(icon, heading, paragraph);
  return article;
}

function renderPlaces(target, places, mode) {
  target.replaceChildren();
  if (!places.length) {
    target.append(makeWelcome(mode === "favorites" ? "Aucun favori pour le moment" : "Aucun lieu disponible", mode === "favorites" ? "Enregistrez les lieux qui vous intéressent pour les retrouver ici." : "Modifiez la destination ou le type de lieu, puis réessayez."));
    return;
  }
  for (const place of places) target.append(makePlaceCard(place, mode));
}

function makePlaceCard(place, mode) {
  const card = document.createElement("article");
  card.className = "place-card";
  const top = document.createElement("div");
  top.className = "place-top";
  const symbol = document.createElement("span");
  symbol.className = "place-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = place.icon || "✳";
  const heading = document.createElement("div");
  heading.className = "place-heading";
  const title = document.createElement("h3");
  title.textContent = text(place.name, 160);
  const sub = document.createElement("p");
  sub.textContent = text(place.category, 80);
  heading.append(title, sub);
  top.append(symbol, heading);
  if (mode !== "trip") {
    const favButton = document.createElement("button");
    favButton.type = "button";
    const isFavorite = readFavorites().some(item => item.id === place.id);
    favButton.className = `favorite-button${isFavorite ? " is-favorite" : ""}`;
    favButton.setAttribute("aria-label", isFavorite ? "Retirer des favoris" : "Ajouter aux favoris");
    favButton.textContent = isFavorite ? "♥" : "♡";
    favButton.addEventListener("click", () => toggleFavorite(place));
    top.append(favButton);
  }
  card.append(top);
  const address = document.createElement("p");
  address.className = "place-address";
  const distance = origin ? `${distanceKm(origin, place).toFixed(1)} km · ` : "";
  address.textContent = `${distance}${place.address || `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`}`;
  const photoUrl = place.tags?.wikimedia_commons ? commonsPhoto(place.tags.wikimedia_commons) : "";
  if (photoUrl) {
    const photo = document.createElement("img");
    photo.className = "place-photo";
    photo.src = photoUrl;
    photo.alt = `Photo de ${text(place.name, 120)} depuis Wikimedia Commons`;
    photo.loading = "lazy";
    photo.referrerPolicy = "no-referrer";
    const photoCredit = document.createElement("a");
    photoCredit.className = "photo-credit";
    photoCredit.href = commonsPage(place.tags.wikimedia_commons);
    photoCredit.target = "_blank";
    photoCredit.rel = "noopener noreferrer";
    photoCredit.textContent = "Photo : Wikimedia Commons (auteur et licence) ↗";
    photo.addEventListener("error", () => {
      photo.remove();
      photoCredit.remove();
    }, { once: true });
    card.append(photo, photoCredit);
  }
  card.append(address);
  const details = document.createElement("details");
  details.className = "place-details";
  const summary = document.createElement("summary");
  summary.textContent = "Détails et coordonnées";
  details.append(summary);
  const coords = document.createElement("p");
  coords.textContent = `Coordonnées : ${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`;
  details.append(coords);
  if (place.openingHours) {
    const hours = document.createElement("p");
    hours.textContent = `Horaires renseignés : ${place.openingHours}`;
    details.append(hours);
  }
  if (place.phone) {
    const phone = document.createElement("p");
    phone.textContent = `Téléphone renseigné : ${place.phone}`;
    details.append(phone);
  }
  if (Object.keys(place.tags || {}).length) {
    const source = document.createElement("p");
    source.textContent = `Source : OpenStreetMap${place.tags.wikidata ? ` · Wikidata : ${place.tags.wikidata}` : ""}`;
    details.append(source);
  }
  card.append(details);
  const actions = document.createElement("div");
  actions.className = "place-actions";
  const directions = document.createElement("a");
  directions.href = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin?.lat ?? place.lat}%2C${origin?.lon ?? place.lon}%3B${place.lat}%2C${place.lon}`;
  directions.target = "_blank";
  directions.rel = "noopener noreferrer";
  directions.textContent = "Itinéraire ↗";
  const attribution = document.createElement("span");
  attribution.className = "source-tag";
  attribution.textContent = "Données OSM";
  actions.append(directions, attribution);
  if (mode === "results" && !readTrip().some(item => item.id === place.id)) {
    const add = document.createElement("button");
    add.className = "trip-remove";
    add.type = "button";
    add.textContent = "+ séjour";
    add.addEventListener("click", () => addToTrip(place));
    actions.append(add);
  } else if (mode === "trip") {
    const remove = document.createElement("button");
    remove.className = "trip-remove";
    remove.type = "button";
    remove.textContent = "Retirer";
    remove.addEventListener("click", () => removeFromTrip(place.id));
    actions.append(remove);
  }
  card.append(actions);
  return card;
}

function commonsPhoto(value) {
  const filename = text(value, 240).replace(/^File:/i, "");
  if (!filename || filename.includes("..")) return "";
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=640`;
}

function commonsPage(value) {
  const filename = text(value, 240).replace(/^File:/i, "");
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(filename)}`;
}

function readFavorites() {
  const items = parseStored(STORAGE.favorites, []);
  return Array.isArray(items) ? items.filter(validStoredPlace) : [];
}

function validStoredPlace(item) {
  return item && typeof item.id === "string" && typeof item.name === "string" &&
    Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)) &&
    Number(item.lat) >= 18 && Number(item.lat) <= 38 && Number(item.lon) >= -9 && Number(item.lon) <= 13;
}

function toggleFavorite(place) {
  let items = readFavorites();
  items = items.some(item => item.id === place.id) ? items.filter(item => item.id !== place.id) : [...items, place];
  saveStored(STORAGE.favorites, items);
  renderPlaces(elements.results, currentPlaces, "results");
  renderPlaces(document.querySelector("#saved-content"), items, "favorites");
  if (!document.querySelector("#trip-section").hidden) renderTrip();
}

function readTrip() {
  const items = parseStored(STORAGE.trip, []);
  return Array.isArray(items) ? items.filter(validStoredPlace) : [];
}

function addToTrip(place) {
  const items = readTrip();
  if (!items.some(item => item.id === place.id)) {
    items.push(place);
    saveStored(STORAGE.trip, items.slice(0, 100));
  }
  renderTrip();
  setStatus("Lieu ajouté à votre séjour sur cet appareil.");
}

function removeFromTrip(id) {
  saveStored(STORAGE.trip, readTrip().filter(item => item.id !== id));
  renderTrip();
}

function renderTrip() {
  renderPlaces(document.querySelector("#trip-content"), readTrip(), "trip");
}

function initializeMap() {
  if (leafletMap) return;
  if (!window.L) {
    if (!elements.map.querySelector(".map-fallback")) {
      const frame = document.createElement("iframe");
      frame.className = "map-fallback";
      frame.title = "Carte OpenStreetMap des environs";
      frame.loading = "lazy";
      frame.referrerPolicy = "no-referrer";
      elements.map.append(frame);
    }
    updateMap();
    return;
  }
  leafletMap = L.map(elements.map, { scrollWheelZoom: false }).setView(origin ? [origin.lat, origin.lon] : [28, 2.5], origin ? 12 : 5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(leafletMap);
}

function updateMap() {
  if (!leafletMap) {
    const frame = elements.map.querySelector(".map-fallback");
    if (!frame) return;
    const point = origin || { lat: 28, lon: 2.5 };
    const latDelta = origin ? 0.08 : 9.5;
    const lonDelta = origin ? 0.12 : 10.5;
    const minLon = Math.max(-9, point.lon - lonDelta);
    const minLat = Math.max(18, point.lat - latDelta);
    const maxLon = Math.min(13, point.lon + lonDelta);
    const maxLat = Math.min(38, point.lat + latDelta);
    const marker = origin ? `&marker=${point.lat}%2C${point.lon}` : "";
    frame.src = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik${marker}`;
    return;
  }
  mapMarkers.forEach(marker => marker.remove());
  mapMarkers = [];
  if (origin) leafletMap.setView([origin.lat, origin.lon], 12);
  for (const place of currentPlaces) {
    const marker = L.marker([place.lat, place.lon]).addTo(leafletMap);
    const label = document.createElement("span");
    label.textContent = `${place.name} — ${place.category}`;
    marker.bindPopup(label);
    mapMarkers.push(marker);
  }
}

function selectView(view) {
  document.querySelector("#results-section").hidden = view !== "explore";
  document.querySelector("#map-section").hidden = view !== "map";
  document.querySelector("#saved-section").hidden = view !== "saved";
  document.querySelector("#trip-section").hidden = view !== "trip";
  document.querySelector("#assistant-section").hidden = view !== "assistant";
  document.querySelector(".hero").hidden = view !== "explore";
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  if (view === "map") {
    initializeMap();
    window.setTimeout(() => {
      if (leafletMap) { leafletMap.invalidateSize(); updateMap(); }
    }, 120);
  }
  if (view === "saved") renderPlaces(document.querySelector("#saved-content"), readFavorites(), "favorites");
  if (view === "trip") renderTrip();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateAssistantIntro() {
  elements.assistantAnswer.textContent = currentPlaces.length
    ? `J'ai trouvé ${currentPlaces.length} lieu${currentPlaces.length === 1 ? "" : "x"} répertorié${currentPlaces.length === 1 ? "" : "s"} autour de ${destinationName || "votre position"}. Demandez-moi de filtrer ces résultats par type.`
    : "Aucun résultat n'est actuellement chargé. Recherchez une destination pour que je puisse vous aider à partir des données disponibles.";
}

function answerAssistant(question) {
  if (!currentPlaces.length) return "Je n'ai pas encore de lieux à consulter. Recherchez d'abord une wilaya ou une commune ; je m'appuierai uniquement sur les résultats cartographiques obtenus.";
  const q = question.toLocaleLowerCase("fr");
  const terms = q.includes("manger") || q.includes("restaurant") || q.includes("café") ? ["restaurant", "café", "restauration"] :
    q.includes("hôtel") || q.includes("dormir") || q.includes("loger") ? ["hébergement", "hôtel", "hostel"] :
    q.includes("plage") || q.includes("nature") ? ["nature", "plage"] :
    q.includes("santé") || q.includes("pharmacie") ? ["santé", "pharmacie"] : [];
  const matches = terms.length ? currentPlaces.filter(place => terms.some(term => place.category.toLocaleLowerCase("fr").includes(term))) : currentPlaces;
  if (!matches.length) return "Je ne trouve pas de lieu correspondant dans les données consultées. Essayez une autre catégorie ou une autre destination ; l'absence de résultat ne confirme pas l'absence de service.";
  const selection = matches.slice(0, 5).map(place => place.name).join(", ");
  return `${matches.length} lieu${matches.length === 1 ? "" : "x"} trouvé${matches.length === 1 ? "" : "s"}${terms.length ? ` pour cette demande` : ` autour de ${destinationName || "vous"}`} : ${selection}. Vérifiez les horaires et disponibilités auprès des lieux, lorsqu'ils sont renseignés.`;
}

elements.form.addEventListener("submit", async event => {
  event.preventDefault();
  const query = text(elements.destination.value, 120);
  if (!query) {
    setStatus("Saisissez une wilaya, une commune ou un lieu en Algérie.", true);
    elements.destination.focus();
    return;
  }
  if (!/[\p{L}\p{N}]/u.test(query)) {
    setStatus("La destination doit contenir des lettres ou des chiffres.", true);
    return;
  }
  setStatus("Localisation de la destination…");
  try {
    const point = await geocode(query);
    await performSearch(point, point.name, false, point.place);
  } catch (error) {
    setStatus(error.message || "Impossible de localiser cette destination.", true);
  }
});

elements.nearby.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("La géolocalisation n'est pas disponible dans ce navigateur.", true);
    return;
  }
  setStatus("Demande d'accès à votre position…");
  navigator.geolocation.getCurrentPosition(
    position => {
      const point = { lat: position.coords.latitude, lon: position.coords.longitude };
      if (!getCoordinates(point)) {
        setStatus("La position reçue ne se trouve pas en Algérie. Vous pouvez lancer une recherche par destination.", true);
        return;
      }
      performSearch(point, "", true);
    },
    error => setStatus(error.code === error.PERMISSION_DENIED ? "Accès à la position refusé. Vous pouvez toujours rechercher une destination." : "Position indisponible. Vérifiez les réglages GPS puis réessayez.", true),
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
  );
});

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => selectView(button.dataset.view)));
document.querySelector("#map-toggle").addEventListener("click", () => selectView("map"));
document.querySelector("#list-toggle").addEventListener("click", () => selectView("explore"));
document.querySelector("#trip-notes").value = text(parseStored(STORAGE.notes, ""), 1200);
document.querySelector("#trip-notes").addEventListener("input", event => saveStored(STORAGE.notes, text(event.target.value, 1200)));
elements.assistantForm.addEventListener("submit", event => {
  event.preventDefault();
  const question = text(elements.assistantQuestion.value, 240);
  if (!question) return;
  elements.assistantAnswer.textContent = answerAssistant(question);
  elements.assistantQuestion.value = "";
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  elements.install.hidden = false;
});
elements.install.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  elements.install.hidden = true;
});
window.addEventListener("appinstalled", () => {
  elements.install.hidden = true;
  setStatus("DZ TRAVEL a été ajoutée à votre écran d'accueil.");
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {
    setStatus("Le mode installable n'est pas disponible sur cette adresse. Ouvrez le site en HTTPS.", true);
  }));
}
