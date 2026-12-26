"use strict";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const COMMONS_API_URL = "https://commons.wikimedia.org/w/api.php";
const MAX_RESULTS = 70;
const MAX_COMMONS_PHOTO_SEARCHES = 24;
const ALGERIA_BOUNDS = [[18.9, -8.7], [37.2, 12.1]];
const MAP_TILESETS = {
  street: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Tiles &copy; Esri &mdash; Sources: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, (c) OpenStreetMap contributors, and the GIS User Community'
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  }
};
const STORAGE = { favorites: "dztravel:favorites:v1", trip: "dztravel:trip:v1", notes: "dztravel:notes:v1", language: "dztravel:language:v1", nominatimTime: "dztravel:nominatim-time:v1", overpassTime: "dztravel:overpass-time:v1" };
const ALGERIA_OVERPASS_AREA_ID = 3600192756;
const EMBASSY_COUNTRIES = [
  { code: "FR", names: { fr: "France", en: "France", ar: "فرنسا" }, aliases: ["france", "french", "française", "فرنسا"] },
  { code: "US", names: { fr: "États-Unis", en: "United States", ar: "الولايات المتحدة" }, aliases: ["united states", "u.s.", "usa", "american", "états-unis", "الولايات المتحدة"] },
  { code: "GB", names: { fr: "Royaume-Uni", en: "United Kingdom", ar: "المملكة المتحدة" }, aliases: ["united kingdom", "great britain", "british", "royaume-uni", "المملكة المتحدة"] },
  { code: "CA", names: { fr: "Canada", en: "Canada", ar: "كندا" }, aliases: ["canada", "canadian", "كندا"] },
  { code: "DE", names: { fr: "Allemagne", en: "Germany", ar: "ألمانيا" }, aliases: ["germany", "german", "allemagne", "ألمانيا"] },
  { code: "IT", names: { fr: "Italie", en: "Italy", ar: "إيطاليا" }, aliases: ["italy", "italian", "italie", "إيطاليا"] },
  { code: "ES", names: { fr: "Espagne", en: "Spain", ar: "إسبانيا" }, aliases: ["spain", "spanish", "espagne", "إسبانيا"] },
  { code: "CN", names: { fr: "Chine", en: "China", ar: "الصين" }, aliases: ["china", "chinese", "chine", "الصين"] },
  { code: "RU", names: { fr: "Russie", en: "Russia", ar: "روسيا" }, aliases: ["russia", "russian", "russie", "روسيا"] },
  { code: "TR", names: { fr: "Turquie", en: "Türkiye", ar: "تركيا" }, aliases: ["turkey", "türkiye", "turkish", "turquie", "تركيا"] },
  { code: "TN", names: { fr: "Tunisie", en: "Tunisia", ar: "تونس" }, aliases: ["tunisia", "tunisian", "tunisie", "تونس"] },
  { code: "EG", names: { fr: "Égypte", en: "Egypt", ar: "مصر" }, aliases: ["egypt", "egyptian", "égypte", "مصر"] },
  { code: "SA", names: { fr: "Arabie saoudite", en: "Saudi Arabia", ar: "السعودية" }, aliases: ["saudi arabia", "saudi", "arabie saoudite", "السعودية"] },
  { code: "AE", names: { fr: "Émirats arabes unis", en: "United Arab Emirates", ar: "الإمارات العربية المتحدة" }, aliases: ["united arab emirates", "uae", "emirates", "émirats arabes unis", "الإمارات العربية المتحدة"] },
  { code: "BE", names: { fr: "Belgique", en: "Belgium", ar: "بلجيكا" }, aliases: ["belgium", "belgian", "belgique", "بلجيكا"] }
];
const I18N = {
  fr: {
    appTitle: "DZ TRAVEL — Explorez l'Algérie", appDescription: "Explorez les lieux et services en Algérie avec DZ TRAVEL.",
    mainNavigation: "Navigation principale", languageLabel: "Langue", install: "Installer", heroEyebrow: "LE GUIDE DE VOS DÉPLACEMENTS", heroTitleStart: "L'Algérie se découvre", heroTitleEnd: "ici.",
    heroCopy: "Trouvez des lieux et services à proximité, de la côte au Sahara.", openApp: "Ouvrir DZ TRAVEL",
    searchLabel: "Où souhaitez-vous aller ?", searchPlaceholder: "Wilaya, commune ou lieu", explore: "Explorer",
    categoryLabel: "Que cherchez-vous ?", catAll: "Tout autour", catStay: "Hôtels et hébergements", catFood: "Restaurants et cafés",
    catCar: "Location et services auto", catBeach: "Plages et nature", catHeritage: "Monuments et histoire", catActivity: "Activités et loisirs",
    catMosque: "Mosquées et lieux de culte", catHealth: "Hôpitaux et pharmacies", catFuel: "Stations-service",
    catServices: "Banques, poste et services", catTransport: "Taxis et transports", nearMe: "Autour de moi",
    initialStatus: "Recherchez une destination pour voir les lieux répertoriés par OpenStreetMap.",
    discover: "À DÉCOUVRIR", nextStop: "Votre prochaine escale", seeMap: "Voir la carte",
    welcomeTitle: "Une Algérie, mille envies.", welcomeCopy: "Entrez une ville, une commune ou une wilaya pour trouver les lieux et services cartographiés près de votre destination.",
    interactiveMap: "CARTE INTERACTIVE", aroundDestination: "Autour de votre destination", backToPlaces: "Retour aux lieux",
    mapSource: "Fond cartographique Esri · Lieux et coordonnées : OpenStreetMap. Carte cadrée sur l'Algérie; résultats limités au pays.",
    mapControls: "Style du fond de carte",
    mapStreet: "Plan", mapSatellite: "Satellite", mapProviderUnavailable: "Carte intégrée indisponible.",
    openExternalMap: "Ouvrir ce lieu dans Google Maps ↗",
    yourNotebook: "VOTRE CARNET", favorites: "Vos favoris", yourTrip: "VOTRE VOYAGE", planStay: "Organisez votre séjour",
    tripLabel: "Destination, dates et notes de séjour", tripPlaceholder: "Ex. Alger — du 12 au 15 juin. Pensez à vérifier les horaires avant le départ.",
    tripPrivacy: "Votre séjour est enregistré uniquement sur cet appareil.", placesToVisit: "Lieux à visiter",
    companion: "VOTRE COMPAGNON DE ROUTE", assistant: "Assistant DZ TRAVEL", helloTraveler: "Bonjour, voyageur !",
    assistantIntro: "Je peux vous aider à explorer les lieux trouvés dans votre recherche. Choisissez d'abord une destination pour obtenir des réponses fondées sur les données disponibles.",
    assistantPlaceholder: "Que peut-on faire dans les environs ?", sendQuestion: "Envoyer la question",
    assistantPrivacy: "Assistant informatif hors ligne : aucune question n'est envoyée à un service d'IA.",
    urgentHelp: "AIDE IMMÉDIATE", emergencyTitle: "Numéros d'urgence en Algérie",
    emergencyWarning: "En cas de danger immédiat, appelez les services d'urgence locaux. La disponibilité des numéros peut dépendre de la région et de l'opérateur.",
    civilProtection: "Protection civile · secours et ambulances", nationalPolice: "Police nationale", gendarmerie: "Gendarmerie nationale",
    callNumber: "Appeler {number}", emergencySource: "Numéros couramment publiés pour l'Algérie. Vérifiez leur disponibilité auprès des services locaux. DZ TRAVEL ne remplace pas les services de secours.",
    emergencyNav: "Urgence", footerTagline: "Des données ouvertes, un voyage plus libre.", sources: "Sources",
    searchesViewed: "Recherches consultées le", footerCaveat: "Les horaires et informations ne sont affichés que lorsqu'ils sont présents dans la source. Vérifiez les détails auprès du lieu avant de vous déplacer.",
    sourceEdited: "Dernière modification OSM : {date} (ce n'est pas une vérification récente).", reportMapIssue: "Signaler une erreur sur OpenStreetMap ↗",
    filterResultsLabel: "Affiner les résultats", filterAll: "Tous les lieux", filterPhone: "Téléphone renseigné", filterHours: "Horaires renseignés",
    filterNoMatches: "Aucun lieu ne correspond à ce filtre.", offlineNotice: "Hors connexion : favoris et séjour restent sur cet appareil. La recherche et les cartes nécessitent Internet.",
    footerPrivacy: "Votre position n'est utilisée qu'à votre demande. Aucun compte, traceur publicitaire ou publicité n'est activé.",
    loading: "Recherche des lieux disponibles à proximité…", searchingDestination: "Localisation de la destination…",
    resultOne: "lieu", resultMany: "lieux", resultsCount: "{count} {places} dans un rayon d'environ 12 km", searchedAt: "Consulté le {date}",
    resultsAvailable: "Résultats OpenStreetMap. Les informations affichées sont celles disponibles dans la carte.",
    noResults: "Aucun lieu correspondant n'a été trouvé dans les données consultées autour de cette destination.",
    welcomeLoading: "Chargement des lieux…", loadingDescription: "Les résultats proviennent de données ouvertes et peuvent varier selon la couverture cartographique.",
    searchUnavailable: "Recherche indisponible", noFavorites: "Aucun favori pour le moment",
    noFavoritesCopy: "Enregistrez les lieux qui vous intéressent pour les retrouver ici.",
    noPlaces: "Aucun lieu disponible", noPlacesCopy: "Modifiez la destination ou le type de lieu, puis réessayez.",
    removeFavorite: "Retirer des favoris", addFavorite: "Ajouter aux favoris", details: "Détails et coordonnées", callPlace: "Appeler {number}",
    coordinates: "Coordonnées : {coords}", hours: "Horaires renseignés : {hours}", phone: "Téléphone renseigné : {phone}",
    sourceOSM: "Source : OpenStreetMap", wikidata: " · Wikidata : {id}", photoFromCommons: "Photo de {name} depuis Wikimedia Commons",
    photoCredit: "Photo : Wikimedia Commons (auteur et licence) ↗", photoCreditOsm: "Photo fournie par OpenStreetMap ↗", directions: "Itinéraire ↗", osmData: "Données OSM",
    photoSearching: "Recherche d'une photo libre…", photoUnavailable: "Photo temporairement indisponible.",
    categorySquare: "Place publique",
    officialSources: "Sites officiels :", navExplore: "Explorer", navMap: "Carte", navFavorites: "Favoris", navTrip: "Séjour", navAssistant: "Assistant",
    embassyNav: "Ambassades", embassyNavShort: "Ambass.",
    embassyEyebrow: "CONTACTS DIPLOMATIQUES", embassyTitle: "Ambassades et consulats en Algérie",
    embassyIntro: "Consultez les ambassades et consulats étrangers situés en Algérie. Seules les représentations trouvées dans les limites du pays sont affichées.",
    embassyFilterLabel: "Filtrer par pays", embassyAllCountries: "Tous les pays", loadEmbassies: "Charger les coordonnées",
    embassyInitial: "Appuyez sur « Charger les coordonnées » pour rechercher les ambassades et consulats répertoriés en Algérie.",
    embassyLoading: "Recherche des ambassades et consulats répertoriés en Algérie…",
    embassyNoResults: "Aucune fiche d'ambassade ou de consulat n'a été trouvée dans les données consultées.",
    embassyCount: "{count} coordonnées diplomatiques trouvées en Algérie", embassyCoverage: "{represented} pays représentés sur {total}",
    embassyNoPhone: "Téléphone non renseigné dans OpenStreetMap",
    embassyCall: "Appeler {number}", embassyAddress: "Adresse en Algérie : {address}",
    embassyLocationInAlgeria: "Localisation cartographiée en Algérie",
    embassySource: "Source : OpenStreetMap. Les coordonnées sont contributives, peuvent être incomplètes et ne sont pas une confirmation officielle. Contactez le site officiel de la représentation pour vérifier le numéro avant d'appeler.",
    addToTrip: "+ séjour", removeFromTrip: "Retirer", addedToTrip: "Lieu ajouté à votre séjour sur cet appareil.",
    noAssistantPlaces: "Je n'ai pas encore de lieux à consulter. Recherchez d'abord une wilaya ou une commune ; je m'appuierai uniquement sur les résultats cartographiques obtenus.",
    assistantFound: "J'ai trouvé {count} {places} autour de {place}. Demandez-moi de filtrer ces résultats par type.",
    assistantNoResults: "Aucun résultat n'est actuellement chargé. Recherchez une destination pour que je puisse vous aider à partir des données disponibles.",
    assistantNoMatch: "Je ne trouve pas de lieu correspondant dans les données consultées. Essayez une autre catégorie ou une autre destination ; l'absence de résultat ne confirme pas l'absence de service.",
    assistantMatches: "Résultats ({count}) : {places}. Vérifiez les horaires et disponibilités auprès des lieux, lorsqu'ils sont renseignés.",
    searchDestinationPrompt: "Saisissez une wilaya, une commune ou un lieu en Algérie.",
    invalidDestination: "La destination doit contenir des lettres ou des chiffres.",
    locationPermission: "Demande d'accès à votre position…", locationUnavailable: "La géolocalisation n'est pas disponible dans ce navigateur.",
    locationDenied: "Accès à la position refusé. Vous pouvez toujours rechercher une destination.",
    locationError: "Position indisponible. Vérifiez les réglages GPS puis réessayez.",
    outsideAlgeria: "La position reçue ne se trouve pas en Algérie. Vous pouvez lancer une recherche par destination.",
    locationStorageError: "Le stockage local est indisponible sur cet appareil.",
    storageLimited: "Le navigateur limite le stockage local ; cette recherche continue sans mémoriser son délai.",
    timeout: "La recherche a expiré. Réessayez dans un instant.",
    connectionError: "Connexion impossible au service cartographique. Vérifiez Internet et réessayez.",
    notFound: "Destination introuvable en Algérie. Essayez un nom de wilaya ou de commune plus précis.",
    invalidResponse: "Réponse cartographique invalide. Réessayez plus tard.",
    noSearchAccess: "Recherchez une destination pour voir les lieux répertoriés par OpenStreetMap.",
    networkUnavailable: "Service de données indisponible ({status}).",
    addedToHome: "DZ TRAVEL a été ajoutée à votre écran d'accueil.",
    installHttps: "Le mode installable n'est pas disponible sur cette adresse. Ouvrez le site en HTTPS.",
    mapTitle: "Carte interactive des lieux en Algérie",
    mapName: "{name} — {category}",
    categoryRestaurant: "Restaurant", categoryCafe: "Café", categoryFood: "Restauration", categoryStay: "Hébergement",
    categoryHealth: "Santé", categoryPharmacy: "Pharmacie", categoryWorship: "Lieu de culte", categoryFuel: "Station-service",
    categoryBank: "Banque", categoryPost: "Bureau de poste", categoryTaxi: "Taxi", categoryCar: "Location de voiture",
    categoryTransport: "Transport", categoryHeritage: "Patrimoine", categoryNature: "Nature",
    mapLocation: "Voir sur la carte ↗", categoryTourism: "Hébergement ou tourisme", categoryPlace: "Lieu répertorié",
    categoryHospital: "Hôpital", categoryClinic: "Clinique", categoryDoctor: "Médecin", categoryDentist: "Dentiste",
    categoryAtm: "Distributeur", categoryPolice: "Police", categoryFire: "Pompiers", categoryAdmin: "Administration",
    categoryLeisure: "Loisirs", categoryAttraction: "Attraction", categoryMuseum: "Musée", categoryGallery: "Galerie",
    categoryViewpoint: "Point de vue", categorySquare: "Place publique", categoryCamping: "Camping", categoryBar: "Bar"
  },
  en: {
    appTitle: "DZ TRAVEL — Explore Algeria", appDescription: "Explore places and services in Algeria with DZ TRAVEL.",
    mainNavigation: "Main navigation", languageLabel: "Language", install: "Install", heroEyebrow: "YOUR GUIDE TO GETTING AROUND", heroTitleStart: "Discover Algeria", heroTitleEnd: "here.",
    heroCopy: "Find nearby places and services, from the coast to the Sahara.", openApp: "Open DZ TRAVEL",
    searchLabel: "Where would you like to go?", searchPlaceholder: "Wilaya, town or place", explore: "Explore",
    categoryLabel: "What are you looking for?", catAll: "Everything nearby", catStay: "Hotels and accommodation", catFood: "Restaurants and cafés",
    catCar: "Car rental and services", catBeach: "Beaches and nature", catHeritage: "Monuments and history", catActivity: "Activities and leisure",
    catMosque: "Mosques and places of worship", catHealth: "Hospitals and pharmacies", catFuel: "Fuel stations",
    catServices: "Banks, post offices and services", catTransport: "Taxis and transport", nearMe: "Near me",
    initialStatus: "Search a destination to see places listed in OpenStreetMap.",
    discover: "DISCOVER", nextStop: "Your next stop", seeMap: "View map",
    welcomeTitle: "One Algeria, a thousand possibilities.", welcomeCopy: "Enter a city, town or wilaya to find mapped places and services near your destination.",
    interactiveMap: "INTERACTIVE MAP", aroundDestination: "Around your destination", backToPlaces: "Back to places",
    mapSource: "Esri basemap · Place data and coordinates: OpenStreetMap. View centered on Algeria; results restricted to the country.",
    mapControls: "Map style",
    mapStreet: "Street", mapSatellite: "Satellite", mapProviderUnavailable: "Embedded map unavailable.",
    openExternalMap: "Open this place in Google Maps ↗",
    yourNotebook: "YOUR BOOKMARKS", favorites: "Your favourites", yourTrip: "YOUR TRIP", planStay: "Plan your stay",
    tripLabel: "Destination, dates and trip notes", tripPlaceholder: "E.g. Algiers — June 12–15. Check opening hours before you go.",
    tripPrivacy: "Your trip is saved only on this device.", placesToVisit: "Places to visit",
    companion: "YOUR TRAVEL COMPANION", assistant: "DZ TRAVEL assistant", helloTraveler: "Hello, traveller!",
    assistantIntro: "I can help you explore places found in your search. Choose a destination first so I can answer using available data.",
    assistantPlaceholder: "What can I do nearby?", sendQuestion: "Send question",
    assistantPrivacy: "Informational offline assistant: questions are not sent to an AI service.",
    urgentHelp: "IMMEDIATE HELP", emergencyTitle: "Emergency numbers in Algeria",
    emergencyWarning: "In immediate danger, call local emergency services. Number availability may depend on region and carrier.",
    civilProtection: "Civil Protection · rescue and ambulance", nationalPolice: "National Police", gendarmerie: "National Gendarmerie",
    callNumber: "Call {number}", emergencySource: "Numbers commonly published for Algeria. Check availability with local services. DZ TRAVEL is not a substitute for emergency services.",
    emergencyNav: "Emergency", footerTagline: "Open data, freer travel.", sources: "Sources",
    searchesViewed: "Searches consulted on", footerCaveat: "Hours and details are shown only when present in the source. Confirm details with the place before travelling.",
    sourceEdited: "Last OSM edit: {date} (this is not a recent verification).", reportMapIssue: "Report a map issue on OpenStreetMap ↗",
    filterResultsLabel: "Refine results", filterAll: "All places", filterPhone: "Phone listed", filterHours: "Hours listed",
    filterNoMatches: "No places match this filter.", offlineNotice: "Offline: favourites and trip stay on this device. Search and maps need an internet connection.",
    footerPrivacy: "Your location is used only when you request it. No account, ad tracker or advertising is enabled.",
    loading: "Searching for nearby places…", searchingDestination: "Locating destination…",
    resultOne: "place", resultMany: "places", resultsCount: "{count} {places} within about 12 km", searchedAt: "Consulted {date}",
    resultsAvailable: "OpenStreetMap results. Displayed information is what is available in the map.",
    noResults: "No matching places were found in the data queried around this destination.",
    welcomeLoading: "Loading places…", loadingDescription: "Results come from open data and may vary with map coverage.",
    searchUnavailable: "Search unavailable", noFavorites: "No favourites yet",
    noFavoritesCopy: "Save places you are interested in to find them here.",
    noPlaces: "No places available", noPlacesCopy: "Change the destination or place type and try again.",
    removeFavorite: "Remove from favourites", addFavorite: "Add to favourites", details: "Details and coordinates", callPlace: "Call {number}",
    coordinates: "Coordinates: {coords}", hours: "Listed hours: {hours}", phone: "Listed phone: {phone}",
    sourceOSM: "Source: OpenStreetMap", wikidata: " · Wikidata: {id}", photoFromCommons: "Photo of {name} from Wikimedia Commons",
    photoCredit: "Photo: Wikimedia Commons (author and licence) ↗", photoCreditOsm: "Photo provided by OpenStreetMap ↗", directions: "Directions ↗", osmData: "OSM data",
    photoSearching: "Searching for a freely licensed photo…", photoUnavailable: "Photo temporarily unavailable.",
    categorySquare: "Public square",
    officialSources: "Official websites:", navExplore: "Explore", navMap: "Map", navFavorites: "Saved", navTrip: "Trip", navAssistant: "Assistant",
    embassyNav: "Embassies", embassyNavShort: "Embassy",
    embassyEyebrow: "DIPLOMATIC CONTACTS", embassyTitle: "Embassies and consulates in Algeria",
    embassyIntro: "Browse foreign embassies and consulates located in Algeria. Only missions found within Algeria's boundaries are shown.",
    embassyFilterLabel: "Filter by country", embassyAllCountries: "All countries", loadEmbassies: "Load contacts",
    embassyInitial: "Select “Load contacts” to search for embassies and consulates mapped in Algeria.",
    embassyLoading: "Searching for embassies and consulates mapped in Algeria…",
    embassyNoResults: "No embassy or consulate records were found in the data queried.",
    embassyCount: "{count} diplomatic records found in Algeria", embassyCoverage: "{represented} of {total} countries represented",
    embassyNoPhone: "No phone listed in OpenStreetMap",
    embassyCall: "Call {number}", embassyAddress: "Address in Algeria: {address}",
    embassyLocationInAlgeria: "Mapped location in Algeria",
    embassySource: "Source: OpenStreetMap. These contributed details may be incomplete and are not official confirmation. Contact the mission's official website to verify a number before calling.",
    addToTrip: "+ trip", removeFromTrip: "Remove", addedToTrip: "Place added to your trip on this device.",
    noAssistantPlaces: "I don't have places to check yet. Search a wilaya or town first; I will use only the map results.",
    assistantFound: "I found {count} {places} around {place}. Ask me to filter these results by type.",
    assistantNoResults: "No results are loaded yet. Search a destination so I can help using available data.",
    assistantNoMatch: "I couldn't find a matching place in the data queried. Try another category or destination; no result doesn't prove a service is absent.",
    assistantMatches: "Results ({count}): {places}. Confirm hours and availability with the places, where listed.",
    searchDestinationPrompt: "Enter a wilaya, town or place in Algeria.",
    invalidDestination: "The destination must contain letters or numbers.",
    locationPermission: "Requesting access to your location…", locationUnavailable: "Geolocation is unavailable in this browser.",
    locationDenied: "Location access was denied. You can still search for a destination.",
    locationError: "Location is unavailable. Check GPS settings and try again.",
    outsideAlgeria: "The received location is outside Algeria. You can search for a destination instead.",
    locationStorageError: "Local storage is unavailable on this device.",
    storageLimited: "The browser limits local storage; this search will continue without saving its delay.",
    timeout: "The search timed out. Please try again shortly.",
    connectionError: "Could not connect to the map service. Check your internet connection and try again.",
    notFound: "Destination not found in Algeria. Try a more specific wilaya or town name.",
    invalidResponse: "Invalid map response. Please try again later.",
    noSearchAccess: "Search a destination to see places listed in OpenStreetMap.",
    networkUnavailable: "Data service unavailable ({status}).",
    addedToHome: "DZ TRAVEL was added to your home screen.",
    installHttps: "Installation is unavailable at this address. Open the site over HTTPS.",
    mapTitle: "Interactive map of places in Algeria",
    mapName: "{name} — {category}",
    categoryRestaurant: "Restaurant", categoryCafe: "Café", categoryFood: "Food", categoryStay: "Accommodation",
    categoryHealth: "Healthcare", categoryPharmacy: "Pharmacy", categoryWorship: "Place of worship", categoryFuel: "Fuel station",
    categoryBank: "Bank", categoryPost: "Post office", categoryTaxi: "Taxi", categoryCar: "Car rental",
    categoryTransport: "Transport", categoryHeritage: "Heritage", categoryNature: "Nature",
    mapLocation: "View on map ↗", categoryTourism: "Tourism or accommodation", categoryPlace: "Mapped place",
    categoryHospital: "Hospital", categoryClinic: "Clinic", categoryDoctor: "Doctor", categoryDentist: "Dentist",
    categoryAtm: "ATM", categoryPolice: "Police", categoryFire: "Fire station", categoryAdmin: "Administration",
    categoryLeisure: "Leisure", categoryAttraction: "Attraction", categoryMuseum: "Museum", categoryGallery: "Gallery",
    categoryViewpoint: "Viewpoint", categorySquare: "Public square", categoryCamping: "Campsite", categoryBar: "Bar"
  },
  ar: {
    appTitle: "DZ TRAVEL — اكتشف الجزائر", appDescription: "اكتشف الأماكن والخدمات في الجزائر مع DZ TRAVEL.",
    mainNavigation: "التنقل الرئيسي", languageLabel: "اللغة", install: "تثبيت", heroEyebrow: "دليلك للتنقل", heroTitleStart: "اكتشف الجزائر", heroTitleEnd: "هنا.",
    heroCopy: "اكتشف الأماكن والخدمات القريبة، من الساحل إلى الصحراء.", openApp: "افتح DZ TRAVEL",
    searchLabel: "إلى أين تريد الذهاب؟", searchPlaceholder: "ولاية أو بلدية أو مكان", explore: "استكشف",
    categoryLabel: "ما الذي تبحث عنه؟", catAll: "كل الأماكن القريبة", catStay: "فنادق وإقامة", catFood: "مطاعم ومقاهٍ",
    catCar: "كراء السيارات والخدمات", catBeach: "شواطئ وطبيعة", catHeritage: "معالم وتاريخ", catActivity: "أنشطة وترفيه",
    catMosque: "مساجد وأماكن عبادة", catHealth: "مستشفيات وصيدليات", catFuel: "محطات الوقود",
    catServices: "بنوك وبريد وخدمات", catTransport: "سيارات أجرة ونقل", nearMe: "بالقرب مني",
    initialStatus: "ابحث عن وجهة لعرض الأماكن المسجلة في OpenStreetMap.",
    discover: "اكتشف", nextStop: "وجهتك القادمة", seeMap: "عرض الخريطة",
    welcomeTitle: "الجزائر، وجهات لا تُنسى.", welcomeCopy: "أدخل اسم مدينة أو بلدية أو ولاية للعثور على الأماكن والخدمات القريبة.",
    interactiveMap: "خريطة تفاعلية", aroundDestination: "بالقرب من وجهتك", backToPlaces: "العودة إلى الأماكن",
    mapSource: "خريطة Esri · بيانات الأماكن والإحداثيات: OpenStreetMap. تتمركز الخريطة حول الجزائر والنتائج محصورة فيها.",
    mapControls: "نمط الخريطة",
    mapStreet: "خريطة الشوارع", mapSatellite: "قمر صناعي", mapProviderUnavailable: "الخريطة المضمنة غير متاحة.",
    openExternalMap: "افتح هذا المكان في خرائط Google ↗",
    yourNotebook: "قائمتك", favorites: "أماكنك المفضلة", yourTrip: "رحلتك", planStay: "خطط لإقامتك",
    tripLabel: "الوجهة والتواريخ وملاحظات الرحلة", tripPlaceholder: "مثال: الجزائر العاصمة — من 12 إلى 15 يونيو. تحقق من أوقات العمل قبل الذهاب.",
    tripPrivacy: "تُحفظ رحلتك على هذا الجهاز فقط.", placesToVisit: "أماكن للزيارة",
    companion: "رفيق رحلتك", assistant: "مساعد DZ TRAVEL", helloTraveler: "مرحباً أيها المسافر!",
    assistantIntro: "يمكنني مساعدتك في استكشاف الأماكن التي وجدتها. اختر وجهة أولاً للحصول على إجابات من البيانات المتاحة.",
    assistantPlaceholder: "ماذا يمكنني أن أفعل بالقرب مني؟", sendQuestion: "إرسال السؤال",
    assistantPrivacy: "مساعد معلوماتي دون اتصال: لا تُرسل الأسئلة إلى خدمة ذكاء اصطناعي.",
    urgentHelp: "مساعدة عاجلة", emergencyTitle: "أرقام الطوارئ في الجزائر",
    emergencyWarning: "في حالة الخطر الفوري، اتصل بخدمات الطوارئ المحلية. قد يختلف توفر الأرقام حسب المنطقة ومشغل الهاتف.",
    civilProtection: "الحماية المدنية · الإنقاذ والإسعاف", nationalPolice: "الشرطة الوطنية", gendarmerie: "الدرك الوطني",
    callNumber: "اتصل بـ {number}", emergencySource: "أرقام متداولة في الجزائر. تحقق من توفرها لدى الخدمات المحلية. لا يغني DZ TRAVEL عن خدمات الطوارئ.",
    emergencyNav: "الطوارئ", footerTagline: "بيانات مفتوحة ورحلات أكثر حرية.", sources: "المصادر",
    searchesViewed: "تاريخ البحث", footerCaveat: "تُعرض أوقات العمل والتفاصيل عند توفرها في المصدر فقط. تحقق من المعلومات قبل التنقل.",
    sourceEdited: "آخر تعديل في OSM: {date} (لا يعني ذلك التحقق من حداثة المعلومات).", reportMapIssue: "الإبلاغ عن خطأ في الخريطة عبر OpenStreetMap ↗",
    filterResultsLabel: "تصفية النتائج", filterAll: "كل الأماكن", filterPhone: "رقم هاتف مسجل", filterHours: "أوقات عمل مسجلة",
    filterNoMatches: "لا توجد أماكن تطابق هذا المرشح.", offlineNotice: "أنت غير متصل: تبقى المفضلة والرحلة على هذا الجهاز. يتطلب البحث والخرائط اتصالاً بالإنترنت.",
    footerPrivacy: "لا يُستخدم موقعك إلا بطلب منك. لا يوجد حساب أو تتبع إعلاني أو إعلانات.",
    loading: "جارٍ البحث عن الأماكن القريبة…", searchingDestination: "جارٍ تحديد الوجهة…",
    resultOne: "مكان", resultMany: "أماكن", resultsCount: "{count} {places} على بُعد نحو 12 كم", searchedAt: "تاريخ الاطلاع: {date}",
    resultsAvailable: "النتائج من OpenStreetMap. تُعرض المعلومات المتاحة في الخريطة فقط.",
    noResults: "لم يتم العثور على أماكن مطابقة في البيانات التي تم البحث فيها حول هذه الوجهة.",
    welcomeLoading: "جارٍ تحميل الأماكن…", loadingDescription: "تأتي النتائج من بيانات مفتوحة وقد تختلف حسب تغطية الخريطة.",
    searchUnavailable: "البحث غير متاح", noFavorites: "لا توجد أماكن مفضلة بعد",
    noFavoritesCopy: "احفظ الأماكن التي تهمك للعثور عليها هنا.",
    noPlaces: "لا توجد أماكن متاحة", noPlacesCopy: "غيّر الوجهة أو نوع المكان ثم حاول مجدداً.",
    removeFavorite: "إزالة من المفضلة", addFavorite: "أضف إلى المفضلة", details: "التفاصيل والإحداثيات", callPlace: "اتصل بـ {number}",
    coordinates: "الإحداثيات: {coords}", hours: "أوقات العمل المسجلة: {hours}", phone: "رقم الهاتف المسجل: {phone}",
    sourceOSM: "المصدر: OpenStreetMap", wikidata: " · Wikidata: {id}", photoFromCommons: "صورة {name} من Wikimedia Commons",
    photoCredit: "الصورة: Wikimedia Commons (المؤلف والترخيص) ↗", photoCreditOsm: "صورة مقدمة من OpenStreetMap ↗", directions: "الاتجاهات ↗", osmData: "بيانات OSM",
    photoSearching: "جارٍ البحث عن صورة مرخصة…", photoUnavailable: "الصورة غير متاحة مؤقتاً.",
    categorySquare: "ساحة عامة",
    officialSources: "المواقع الرسمية:", navExplore: "استكشف", navMap: "الخريطة", navFavorites: "المفضلة", navTrip: "الرحلة", navAssistant: "المساعد",
    embassyNav: "السفارات", embassyNavShort: "سفارات",
    embassyEyebrow: "جهات اتصال دبلوماسية", embassyTitle: "السفارات والقنصليات في الجزائر",
    embassyIntro: "تصفح سفارات وقنصليات الدول الأجنبية الموجودة في الجزائر. لا تظهر إلا البعثات الموجودة داخل حدود الجزائر.",
    embassyFilterLabel: "تصفية حسب الدولة", embassyAllCountries: "كل الدول", loadEmbassies: "تحميل بيانات الاتصال",
    embassyInitial: "اضغط على «تحميل بيانات الاتصال» للبحث عن السفارات والقنصليات المسجلة في الجزائر.",
    embassyLoading: "جارٍ البحث عن السفارات والقنصليات المسجلة في الجزائر…",
    embassyNoResults: "لم يتم العثور على سجلات للسفارات أو القنصليات في البيانات التي تم البحث فيها.",
    embassyCount: "تم العثور على {count} من بيانات الاتصال الدبلوماسية في الجزائر", embassyCoverage: "تمثيل {represented} دولة من أصل {total}",
    embassyNoPhone: "رقم الهاتف غير مسجل في OpenStreetMap",
    embassyCall: "اتصل بـ {number}", embassyAddress: "العنوان في الجزائر: {address}",
    embassyLocationInAlgeria: "الموقع المسجل على الخريطة في الجزائر",
    embassySource: "المصدر: OpenStreetMap. هذه البيانات المساهم بها قد تكون غير مكتملة وليست تأكيداً رسمياً. تحقق من الرقم عبر الموقع الرسمي للبعثة قبل الاتصال.",
    addToTrip: "+ الرحلة", removeFromTrip: "إزالة", addedToTrip: "تمت إضافة المكان إلى رحلتك على هذا الجهاز.",
    noAssistantPlaces: "لا توجد أماكن للبحث بعد. ابحث أولاً عن ولاية أو بلدية؛ سأستخدم نتائج الخريطة فقط.",
    assistantFound: "وجدت {count} {places} حول {place}. اطلب مني تصفية النتائج حسب النوع.",
    assistantNoResults: "لا توجد نتائج محملة بعد. ابحث عن وجهة لأساعدك باستخدام البيانات المتاحة.",
    assistantNoMatch: "لم أجد مكاناً مطابقاً في البيانات التي تم البحث فيها. جرّب فئة أو وجهة أخرى؛ عدم ظهور نتيجة لا يعني عدم وجود الخدمة.",
    assistantMatches: "النتائج ({count}): {places}. تحقق من أوقات العمل والتوفر عند توفرها.",
    searchDestinationPrompt: "أدخل اسم ولاية أو بلدية أو مكان في الجزائر.",
    invalidDestination: "يجب أن يحتوي اسم الوجهة على حروف أو أرقام.",
    locationPermission: "جارٍ طلب الوصول إلى موقعك…", locationUnavailable: "تحديد الموقع غير متاح في هذا المتصفح.",
    locationDenied: "تم رفض الوصول إلى الموقع. يمكنك البحث عن وجهة بدلاً من ذلك.",
    locationError: "الموقع غير متاح. تحقق من إعدادات GPS ثم حاول مجدداً.",
    outsideAlgeria: "الموقع المحدد خارج الجزائر. يمكنك البحث عن وجهة بدلاً من ذلك.",
    locationStorageError: "التخزين المحلي غير متاح على هذا الجهاز.",
    storageLimited: "يحد المتصفح من التخزين المحلي؛ سيستمر البحث دون حفظ مدة الانتظار.",
    timeout: "انتهت مهلة البحث. حاول مجدداً بعد قليل.",
    connectionError: "تعذر الاتصال بخدمة الخرائط. تحقق من الإنترنت وحاول مجدداً.",
    notFound: "لم يتم العثور على الوجهة في الجزائر. جرّب اسماً أدق للولاية أو البلدية.",
    invalidResponse: "استجابة الخريطة غير صالحة. حاول مجدداً لاحقاً.",
    noSearchAccess: "ابحث عن وجهة لعرض الأماكن المسجلة في OpenStreetMap.",
    networkUnavailable: "خدمة البيانات غير متاحة ({status}).",
    addedToHome: "تمت إضافة DZ TRAVEL إلى الشاشة الرئيسية.",
    installHttps: "التثبيت غير متاح على هذا العنوان. افتح الموقع عبر HTTPS.",
    mapTitle: "خريطة تفاعلية للأماكن في الجزائر",
    mapName: "{name} — {category}",
    categoryRestaurant: "مطعم", categoryCafe: "مقهى", categoryFood: "مأكولات", categoryStay: "إقامة",
    categoryHealth: "صحة", categoryPharmacy: "صيدلية", categoryWorship: "مكان عبادة", categoryFuel: "محطة وقود",
    categoryBank: "بنك", categoryPost: "مكتب بريد", categoryTaxi: "سيارة أجرة", categoryCar: "كراء السيارات",
    categoryTransport: "نقل", categoryHeritage: "تراث", categoryNature: "طبيعة",
    mapLocation: "عرض على الخريطة ↗", categoryTourism: "سياحة أو إقامة", categoryPlace: "مكان مسجل",
    categoryHospital: "مستشفى", categoryClinic: "عيادة", categoryDoctor: "طبيب", categoryDentist: "طبيب أسنان",
    categoryAtm: "موزع آلي", categoryPolice: "شرطة", categoryFire: "إطفاء", categoryAdmin: "إدارة",
    categoryLeisure: "ترفيه", categoryAttraction: "مَعْلَم سياحي", categoryMuseum: "متحف", categoryGallery: "معرض",
    categoryViewpoint: "نقطة مشاهدة", categorySquare: "ساحة عامة", categoryCamping: "مخيم", categoryBar: "مقهى"
  }
};
const CATEGORY_TRANSLATIONS = {
  "Tous les lieux": "catAll", "Hébergements": "catStay", "Restaurants et cafés": "catFood",
  "Services automobiles": "catCar", "Plages et nature": "catBeach", "Patrimoine et histoire": "catHeritage",
  "Activités et loisirs": "catActivity", "Mosquées et lieux de culte": "catMosque", "Santé": "catHealth",
  "Stations-service": "catFuel", "Services et administrations": "catServices", "Transports": "catTransport",
  "Hébergement ou tourisme": "categoryTourism", "Patrimoine": "categoryHeritage", "Nature": "categoryNature",
  "Restaurant": "categoryRestaurant", "Café": "categoryCafe", "Restauration": "categoryFood",
  "Hébergement": "categoryStay", "Santé": "categoryHealth", "Pharmacie": "categoryPharmacy",
  "Lieu de culte": "categoryWorship", "Station-service": "categoryFuel", "Banque": "categoryBank",
  "Bureau de poste": "categoryPost", "Taxi": "categoryTaxi", "Location de voiture": "categoryCar",
  "Transport": "categoryTransport", "Lieu répertorié": "categoryPlace",
  "Place publique": "categorySquare",
  "Hôpital": "categoryHospital", "Clinique": "categoryClinic", "Médecin": "categoryDoctor", "Dentiste": "categoryDentist",
  "Distributeur": "categoryAtm", "Police": "categoryPolice", "Pompiers": "categoryFire", "Administration": "categoryAdmin",
  "Loisirs": "categoryLeisure", "Attraction": "categoryAttraction", "Musée": "categoryMuseum", "Galerie": "categoryGallery",
  "Point de vue": "categoryViewpoint", "Camping": "categoryCamping", "Bar": "categoryBar"
};
let currentLanguage = ["fr", "ar", "en"].includes(parseStored(STORAGE.language, "fr")) ? parseStored(STORAGE.language, "fr") : "fr";

function t(key, params = {}) {
  const template = I18N[currentLanguage]?.[key] || I18N.fr[key] || key;
  return template.replace(/\{([a-z]+)\}/g, (_, name) => String(params[name] ?? ""));
}

function osmPhoto(value) {
  const candidate = text(value, 500);
  if (/^File:/i.test(candidate)) return commonsPhoto(candidate);
  try {
    const url = new URL(candidate);
    if (url.protocol === "https:" && ["commons.wikimedia.org", "upload.wikimedia.org"].includes(url.hostname)) return url.href;
  } catch {
    return "";
  }
  return "";
}

function languageLocale() {
  return { fr: "fr-DZ", ar: "ar-DZ", en: "en-DZ" }[currentLanguage];
}

function displayPlaceName(place) {
  const names = place.names || {};
  return text(names[currentLanguage] || place.name || names.fr || names.ar || names.en, 160);
}

function translatedCategory(category) {
  const key = CATEGORY_TRANSLATIONS[category];
  return key ? t(key) : text(category, 80);
}

function countryName(country) {
  return country.names[currentLanguage] || country.names.fr;
}

function countryFlag(code) {
  return [...code.toUpperCase()].map(letter => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}

function updateEmbassyFilter() {
  const select = document.querySelector("#embassy-filter");
  const selected = select.value || "all";
  select.replaceChildren();
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = t("embassyAllCountries");
  select.append(allOption);
  const availableCountries = embassyRecords === null
    ? EMBASSY_COUNTRIES
    : EMBASSY_COUNTRIES.filter(country => embassyRecords.some(record => record.country === country.code));
  for (const country of availableCountries) {
    const option = document.createElement("option");
    option.value = country.code;
    option.textContent = `${countryFlag(country.code)} ${countryName(country)}`;
    select.append(option);
  }
  select.value = availableCountries.some(country => country.code === selected) ? selected : "all";
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
  document.title = t("appTitle");
  document.querySelector('meta[name="description"]').content = t("appDescription");
  if (isOffline) {
    const notice = document.querySelector("#connection-status");
    notice.textContent = t("offlineNotice");
    notice.hidden = false;
  }
  document.querySelectorAll("[data-i18n]").forEach(node => {
    node.textContent = t(node.dataset.i18n);
  });
  updateEmbassyFilter();
  document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach(node => {
    node.setAttribute("aria-label", t(node.dataset.i18nAria));
  });
  document.querySelector("#language-select").value = currentLanguage;
  document.querySelector("#language-select").setAttribute("aria-label", t("languageLabel"));
  document.querySelector("#embassy-filter").setAttribute("aria-label", t("embassyFilterLabel"));
  document.querySelector("#map").setAttribute("aria-label", t("mapTitle"));
  document.querySelectorAll(".call-button").forEach(button => {
    const number = button.getAttribute("href").replace(/^tel:/, "");
    button.textContent = t("callNumber", { number });
  });
  const updated = document.querySelector("#updated-at");
  if (updated.textContent !== "—") {
    const timestamp = new Date(updated.dataset.timestamp || Date.now());
    updated.textContent = timestamp.toLocaleString(languageLocale(), { dateStyle: "short", timeStyle: "short" });
  }
  if (hasSearched) renderFilteredResults();
  else elements.results.replaceChildren(makeWelcome(t("welcomeTitle"), t("welcomeCopy")));
  renderPlaces(document.querySelector("#saved-content"), readFavorites(), "favorites");
  renderTrip();
  if (embassyRecords) renderEmbassyDirectory();
  if (leafletMap || elements.map.querySelector(".map-fallback-link")) updateMap();
  setStatus(currentPlaces.length ? t("resultsAvailable") : t("noSearchAccess"));
}

const categoryConfig = {
  all: { label: "Tous les lieux", icon: "✳", filters: ['amenity~"^(restaurant|cafe|fast_food|bar|pub|hotel|hospital|clinic|doctors|pharmacy|dentist|place_of_worship|fuel|bank|atm|post_office|police|fire_station|townhall|bus_station|taxi|car_rental|marketplace|library|theatre|cinema|arts_centre|community_centre)$"', 'tourism~"^(hotel|hostel|guest_house|motel|camp_site|attraction|museum|gallery|viewpoint|information|alpine_hut)$"', 'historic~".+"', 'leisure~"^(beach_resort|marina|park|nature_reserve|water_park|sports_centre|stadium|playground|swimming_pool)$"', 'natural~"^(beach|hot_spring|waterfall|cave_entrance|peak)$"', 'place="square"'] },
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
let isOffline = navigator.onLine === false;
let destinationName = "";
let hasSearched = false;
let embassyRecords = null;
let leafletMap = null;
let mapBaseLayer = null;
let mapStyle = "street";
let mapMarkers = [];
let installPrompt = null;
let commonsPhotoLookups = 0;
let commonsPhotoQueue = Promise.resolve();
const commonsPhotoCache = new Map();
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
    setStatus(t("locationStorageError"), true);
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
    if (!response.ok) throw new Error(t("networkUnavailable", { status: response.status }));
    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw new Error(t("timeout"));
    if (error instanceof TypeError) throw new Error(t("connectionError"));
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
    setStatus(t("storageLimited"));
  }
  const requestAt = Math.max(Date.now(), previous + 1100);
  lastRequest[service] = requestAt;
  try {
    localStorage.setItem(key, String(requestAt));
  } catch {
    setStatus(t("storageLimited"));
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
    names: {
      fr: text(tags["name:fr"] || tags["official_name:fr"], 160),
      ar: text(tags["name:ar"] || tags["official_name:ar"], 160),
      en: text(tags["name:en"] || tags["official_name:en"] || tags.int_name, 160)
    },
    address, lat: coordinates.lat, lon: coordinates.lon,
    openingHours: text(tags.opening_hours, 160), phone: safePhone(tags.phone || tags["contact:phone"]),
    website: safeWebsite(tags.website || tags["contact:website"]), source: "OpenStreetMap",
    consultedAt: new Date().toISOString(), sourceUpdatedAt: sourceTimestamp(feature.timestamp), tags: safeTags(tags)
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

function safePhone(value) {
  const phone = text(value, 80);
  if (!phone || !/^\+?[\d\s()./-]+$/.test(phone)) return "";
  return phone;
}

function sourceTimestamp(value) {
  const timestamp = Date.parse(text(value, 40));
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "";
}

function safeTags(tags) {
  const allowed = ["tourism", "amenity", "historic", "natural", "leisure", "place", "shop", "railway", "public_transport", "religion", "denomination", "cuisine", "wheelchair", "wikidata", "wikipedia", "wikimedia_commons", "image"];
  return Object.fromEntries(allowed.filter(key => typeof tags[key] === "string").map(key => [key, text(tags[key], key === "image" ? 500 : 160)]));
}

function normalizeCountry(value) {
  return text(value, 240).toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function embassyCountry(tags) {
  const countryFields = ["country:code", "ISO3166-1:alpha2", "embassy:country", "diplomatic:country", "country"];
  for (const field of countryFields) {
    const codeOrName = normalizeCountry(tags[field]);
    const match = EMBASSY_COUNTRIES.find(country =>
      codeOrName === country.code.toLowerCase() ||
      country.aliases.some(alias => codeOrName === normalizeCountry(alias))
    );
    if (match) return match;
  }
  const names = ["name", "name:fr", "name:ar", "name:en", "official_name", "alt_name"]
    .map(key => normalizeCountry(tags[key])).filter(Boolean);
  return EMBASSY_COUNTRIES.find(country =>
    country.aliases.some(alias => {
      const needle = normalizeCountry(alias);
      return names.some(name => (` ${name} `).includes(` ${needle} `));
    })
  ) || null;
}

function cleanEmbassy(feature) {
  const tags = feature.tags && typeof feature.tags === "object" ? feature.tags : {};
  const coordinates = getCoordinates(feature);
  const name = text(tags.name || tags["name:fr"] || tags["name:ar"] || tags["name:en"], 180);
  const country = embassyCountry(tags);
  if (!coordinates || !name || !country) return null;
  const type = text(tags.embassy || tags.diplomatic, 80);
  if (type && !/^(embassy|consulate|consulate_general|permanent_mission|yes)$/i.test(type)) return null;
  const street = [tags["addr:street"], tags["addr:housenumber"], tags["addr:suburb"], tags["addr:city"] || tags["addr:town"]].map(value => text(value, 100)).filter(Boolean);
  return {
    id: `${feature.type || "node"}/${String(feature.id || "").slice(0, 40)}`,
    country: country.code,
    name,
    names: {
      fr: text(tags["name:fr"] || tags["official_name:fr"], 180),
      ar: text(tags["name:ar"] || tags["official_name:ar"], 180),
      en: text(tags["name:en"] || tags["official_name:en"] || tags.int_name, 180)
    },
    type: type || "embassy",
    phone: safePhone(tags.phone || tags["contact:phone"]),
    address: street.join(", "),
    lat: coordinates.lat,
    lon: coordinates.lon,
    sourceUpdatedAt: sourceTimestamp(feature.timestamp)
  };
}

async function loadEmbassies() {
  const status = document.querySelector("#embassy-status");
  const button = document.querySelector("#embassy-load");
  button.disabled = true;
  status.classList.remove("error");
  status.textContent = t("embassyLoading");
  try {
    await respectServiceLimit("overpass");
    const query = `[out:json][timeout:35];area(${ALGERIA_OVERPASS_AREA_ID})->.algeria;(nwr["amenity"="embassy"](area.algeria);nwr["office"="diplomatic"]["diplomatic"~"^(embassy|consulate|consulate_general)$"](area.algeria););out meta center 500;`;
    const body = new URLSearchParams({ data: query });
    const result = await fetchJson(OVERPASS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body
    });
    if (!Array.isArray(result.elements)) throw new Error(t("invalidResponse"));
    const unique = new Map();
    for (const element of result.elements) {
      const embassy = cleanEmbassy(element);
      if (embassy) unique.set(embassy.id, embassy);
    }
    embassyRecords = [...unique.values()];
    updateEmbassyFilter();
    renderEmbassyDirectory();
    const represented = new Set(embassyRecords.map(item => item.country)).size;
    status.textContent = `${t("embassyCount", { count: embassyRecords.length })} · ${t("embassyCoverage", { represented, total: EMBASSY_COUNTRIES.length })} · ${new Date().toLocaleString(languageLocale(), { dateStyle: "short", timeStyle: "short" })}`;
  } catch (error) {
    status.textContent = error.message || t("connectionError");
    status.classList.add("error");
  } finally {
    button.disabled = false;
  }
}

function renderEmbassyDirectory() {
  const target = document.querySelector("#embassy-results");
  const selected = document.querySelector("#embassy-filter").value;
  target.replaceChildren();
  if (embassyRecords === null) return;
  const representedCountries = EMBASSY_COUNTRIES.filter(country => embassyRecords.some(record => record.country === country.code));
  const countries = selected === "all" ? representedCountries : representedCountries.filter(country => country.code === selected);
  if (!countries.length) {
    const empty = document.createElement("p");
    empty.className = "embassy-status";
    empty.textContent = t("embassyNoResults");
    target.append(empty);
    return;
  }
  for (const country of countries) {
    const records = embassyRecords.filter(item => item.country === country.code);
    const card = document.createElement("article");
    card.className = "embassy-country-card";
    const heading = document.createElement("div");
    heading.className = "embassy-country-heading";
    const flag = document.createElement("span");
    flag.className = "embassy-flag";
    flag.setAttribute("aria-hidden", "true");
    flag.textContent = countryFlag(country.code);
    const name = document.createElement("h3");
    name.textContent = countryName(country);
    const count = document.createElement("span");
    count.className = "embassy-count";
    count.textContent = String(records.length);
    heading.append(flag, name, count);
    card.append(heading);
    const location = document.createElement("p");
    location.className = "embassy-location";
    location.textContent = t("embassyLocationInAlgeria");
    card.append(location);
    for (const record of records) {
      const mission = document.createElement("section");
      mission.className = "embassy-mission";
      const missionName = document.createElement("h4");
      missionName.textContent = displayPlaceName(record);
      mission.append(missionName);
      const phoneLine = document.createElement("p");
      if (record.phone) {
        const call = document.createElement("a");
        call.className = "place-call";
        call.href = `tel:${record.phone.replace(/[^\d+]/g, "")}`;
        call.textContent = `☎ ${t("embassyCall", { number: record.phone })}`;
        phoneLine.append(call);
      } else {
        phoneLine.className = "embassy-no-phone";
        phoneLine.textContent = t("embassyNoPhone");
      }
      mission.append(phoneLine);
      if (record.address) {
        const address = document.createElement("p");
        address.className = "embassy-address";
        address.textContent = t("embassyAddress", { address: record.address });
        mission.append(address);
      }
      if (record.sourceUpdatedAt) {
        const updated = document.createElement("p");
        updated.className = "embassy-address";
        updated.textContent = t("sourceEdited", {
          date: new Date(record.sourceUpdatedAt).toLocaleDateString(languageLocale())
        });
        mission.append(updated);
      }
      const mapLink = document.createElement("a");
      mapLink.className = "embassy-map-link";
      mapLink.href = googleMapsLocationUrl(record.lat, record.lon);
      mapLink.target = "_blank";
      mapLink.rel = "noopener noreferrer";
      mapLink.textContent = t("mapLocation");
      mission.append(mapLink);
      card.append(mission);
    }
    target.append(card);
  }
}

function categoryFromTags(tags) {
  if (tags.place === "square") return "Place publique";
  if (tags.tourism) {
    const tourism = {
      hotel: "Hébergement", hostel: "Hébergement", guest_house: "Hébergement", motel: "Hébergement",
      camp_site: "Camping", attraction: "Attraction", museum: "Musée", gallery: "Galerie", viewpoint: "Point de vue"
    };
    return tourism[tags.tourism] || "Hébergement ou tourisme";
  }
  if (tags.historic) return "Patrimoine";
  if (tags.natural) return "Nature";
  const lookup = {
    restaurant: "Restaurant", cafe: "Café", fast_food: "Restauration", food_court: "Restauration",
    bar: "Bar", pub: "Bar", hotel: "Hébergement", hospital: "Hôpital", clinic: "Clinique",
    doctors: "Médecin", dentist: "Dentiste", pharmacy: "Pharmacie", place_of_worship: "Lieu de culte",
    fuel: "Station-service", bank: "Banque", atm: "Distributeur", post_office: "Bureau de poste",
    police: "Police", fire_station: "Pompiers", townhall: "Administration", courthouse: "Administration",
    taxi: "Taxi", car_rental: "Location de voiture", bus_station: "Transport", ferry_terminal: "Transport",
    theatre: "Loisirs", cinema: "Loisirs", arts_centre: "Loisirs", library: "Loisirs"
  };
  if (lookup[tags.amenity]) return lookup[tags.amenity];
  if (tags.leisure) return "Loisirs";
  return "Lieu répertorié";
}

async function geocode(query) {
  await respectServiceLimit("nominatim");
  const params = new URLSearchParams({
    q: `${query}, Algérie`, format: "jsonv2", limit: "5", countrycodes: "dz",
    addressdetails: "1", extratags: "1", namedetails: "1", "accept-language": currentLanguage
  });
  const results = await fetchJson(`${NOMINATIM_URL}?${params}`);
  const match = results.find(item => {
    const point = getCoordinates(item);
    return point && item.addresstype !== "country";
  });
  if (!match) throw new Error(t("notFound"));
  const placeNames = match.namedetails || {};
  const point = { lat: Number(match.lat), lon: Number(match.lon), name: text(placeNames[`name:${currentLanguage}`] || match.name || match.display_name.split(",")[0], 120) };
  const poiClasses = ["amenity", "tourism", "historic", "natural", "leisure", "place", "shop", "railway", "public_transport"];
  if (poiClasses.includes(match.class) && match.osm_type && match.osm_id) {
    const tags = { ...(match.extratags || {}), [match.class]: match.type };
    point.place = {
      id: `${match.osm_type}/${String(match.osm_id).slice(0, 40)}`,
      name: point.name, category: categoryFromTags(tags), icon: categoryConfig[elements.category.value]?.icon || "✳",
      names: {
        fr: text(placeNames["name:fr"] || placeNames["official_name:fr"], 160),
        ar: text(placeNames["name:ar"] || placeNames["official_name:ar"], 160),
        en: text(placeNames["name:en"] || placeNames["official_name:en"] || placeNames.int_name, 160)
      },
      phone: safePhone(tags.phone || tags["contact:phone"]),
      openingHours: text(tags.opening_hours, 160),
      address: text(match.display_name, 240), lat: point.lat, lon: point.lon, source: "OpenStreetMap",
      consultedAt: new Date().toISOString(), sourceUpdatedAt: "", tags: safeTags(tags)
    };
  }
  return point;
}

async function findPlaces(point) {
  await respectServiceLimit("overpass");
  const config = categoryConfig[elements.category.value] || categoryConfig.all;
  const filters = config.filters.map(filter => `nwr(around:12000,${point.lat},${point.lon})[name][${filter}](area.algeria);`).join("\n");
  const query = `[out:json][timeout:20];area(${ALGERIA_OVERPASS_AREA_ID})->.algeria;(${filters});out meta center ${MAX_RESULTS};`;
  const body = new URLSearchParams({ data: query });
  const data = await fetchJson(OVERPASS_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body });
  if (!Array.isArray(data.elements)) throw new Error(t("invalidResponse"));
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
  hasSearched = true;
  origin = point;
  destinationName = placeName;
  commonsPhotoLookups = 0;
  elements.destination.value = isNearby ? "" : placeName;
  setStatus(t("loading"));
  elements.results.replaceChildren(makeWelcome(t("welcomeLoading"), t("loadingDescription")));
  try {
    currentPlaces = await findPlaces(point);
    if (namedPlace && !currentPlaces.some(place => place.id === namedPlace.id)) currentPlaces.push(namedPlace);
    elements.resultsTitle.textContent = placeName
      ? (currentLanguage === "ar" ? `بالقرب من ${placeName}` : currentLanguage === "en" ? `Around ${placeName}` : `Autour de ${placeName}`)
      : t("nearMe");
    elements.resultsMeta.replaceChildren();
    const count = document.createElement("span");
    count.textContent = t("resultsCount", { count: currentPlaces.length, places: t(currentPlaces.length === 1 ? "resultOne" : "resultMany") });
    const timestamp = document.createElement("span");
    const consulted = new Date();
    timestamp.textContent = t("searchedAt", { date: consulted.toLocaleString(languageLocale(), { dateStyle: "short", timeStyle: "short" }) });
    elements.resultsMeta.append(count, timestamp);
    elements.updatedAt.dataset.timestamp = consulted.toISOString();
    elements.updatedAt.textContent = consulted.toLocaleString(languageLocale(), { dateStyle: "short", timeStyle: "short" });
    document.querySelector("#place-filter").value = "all";
    document.querySelector("#results-filters").hidden = false;
    renderFilteredResults();
    setStatus(currentPlaces.length ? t("resultsAvailable") : t("noResults"));
    updateAssistantIntro();
  } catch (error) {
    setStatus(error.message || "La recherche a échoué. Réessayez plus tard.", true);
    elements.results.replaceChildren(makeWelcome(t("searchUnavailable"), error.message || t("connectionError")));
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
    target.append(makeWelcome(mode === "favorites" ? t("noFavorites") : t("noPlaces"), mode === "favorites" ? t("noFavoritesCopy") : t("noPlacesCopy")));
    return;
  }
  for (const place of places) target.append(makePlaceCard(place, mode));
}

function filteredPlaces() {
  const filter = document.querySelector("#place-filter").value;
  if (filter === "phone") return currentPlaces.filter(place => place.phone);
  if (filter === "hours") return currentPlaces.filter(place => place.openingHours);
  return currentPlaces;
}

function renderFilteredResults() {
  const places = filteredPlaces();
  if (currentPlaces.length && !places.length) {
    elements.results.replaceChildren(makeWelcome(t("filterNoMatches"), t("resultsAvailable")));
  } else {
    renderPlaces(elements.results, places, "results");
  }
  updateMap();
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
  title.textContent = displayPlaceName(place);
  const sub = document.createElement("p");
  sub.textContent = translatedCategory(place.category);
  heading.append(title, sub);
  top.append(symbol, heading);
  if (mode !== "trip") {
    const favButton = document.createElement("button");
    favButton.type = "button";
    const isFavorite = readFavorites().some(item => item.id === place.id);
    favButton.className = `favorite-button${isFavorite ? " is-favorite" : ""}`;
    favButton.setAttribute("aria-label", isFavorite ? t("removeFavorite") : t("addFavorite"));
    favButton.textContent = isFavorite ? "♥" : "♡";
    favButton.addEventListener("click", () => toggleFavorite(place));
    top.append(favButton);
  }
  card.append(top);
  const photoUrl = place.tags?.wikimedia_commons ? commonsPhoto(place.tags.wikimedia_commons) : osmPhoto(place.tags?.image);
  if (photoUrl) {
    const commonsValue = place.tags?.wikimedia_commons || (/^File:/i.test(place.tags?.image || "") ? place.tags.image : "");
    showPlacePhoto(card, place, {
      url: photoUrl,
      pageUrl: commonsValue ? commonsPage(commonsValue) : photoUrl,
      fromCommons: Boolean(commonsValue)
    });
  } else if (shouldSearchCommonsPhoto(place)) {
    const media = document.createElement("div");
    media.className = "place-media";
    const status = document.createElement("p");
    status.className = "photo-status";
    status.textContent = t("photoSearching");
    media.append(status);
    card.append(media);
    findCommonsPhoto(place).then(photo => {
      if (!media.isConnected) return;
      if (!photo) {
        media.remove();
        return;
      }
      showPlacePhoto(card, place, photo, media);
    }).catch(() => {
      if (media.isConnected) status.textContent = t("photoUnavailable");
    });
  }
  const address = document.createElement("p");
  address.className = "place-address";
  const distance = origin ? `${distanceKm(origin, place).toFixed(1)} km · ` : "";
  address.textContent = `${distance}${place.address || `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`}`;
  card.append(address);
  if (place.phone && /^\+?[\d\s().-]+$/.test(place.phone)) {
    const call = document.createElement("a");
    call.className = "place-call";
    call.href = `tel:${place.phone.replace(/[^\d+]/g, "")}`;
    call.textContent = `☎ ${t("callPlace", { number: place.phone })}`;
    card.append(call);
  }
  const details = document.createElement("details");
  details.className = "place-details";
  const summary = document.createElement("summary");
  summary.textContent = t("details");
  details.append(summary);
  const coords = document.createElement("p");
  coords.textContent = t("coordinates", { coords: `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}` });
  details.append(coords);
  if (place.openingHours) {
    const hours = document.createElement("p");
    hours.textContent = t("hours", { hours: place.openingHours });
    details.append(hours);
  }
  if (place.phone && !/^\+?[\d\s().-]+$/.test(place.phone)) {
    const phone = document.createElement("p");
    phone.textContent = t("phone", { phone: place.phone });
    details.append(phone);
  }
  if (Object.keys(place.tags || {}).length) {
    const source = document.createElement("p");
    source.textContent = `${t("sourceOSM")}${place.tags.wikidata ? t("wikidata", { id: place.tags.wikidata }) : ""}`;
    details.append(source);
  }
  if (place.sourceUpdatedAt) {
    const updated = document.createElement("p");
    updated.textContent = t("sourceEdited", {
      date: new Date(place.sourceUpdatedAt).toLocaleDateString(languageLocale())
    });
    details.append(updated);
  }
  card.append(details);
  const actions = document.createElement("div");
  actions.className = "place-actions";
  const directions = document.createElement("a");
  directions.href = googleMapsDirectionsUrl(origin || place, place);
  directions.target = "_blank";
  directions.rel = "noopener noreferrer";
  directions.textContent = t("directions");
  const report = document.createElement("a");
  const mapUrl = new URL("https://www.openstreetmap.org/");
  mapUrl.searchParams.set("mlat", String(place.lat));
  mapUrl.searchParams.set("mlon", String(place.lon));
  mapUrl.hash = `map=18/${place.lat}/${place.lon}`;
  report.href = mapUrl.href;
  report.target = "_blank";
  report.rel = "noopener noreferrer";
  report.textContent = t("reportMapIssue");
  const attribution = document.createElement("span");
  attribution.className = "source-tag";
  attribution.textContent = t("osmData");
  actions.append(directions, report, attribution);
  if (mode === "results" && !readTrip().some(item => item.id === place.id)) {
    const add = document.createElement("button");
    add.className = "trip-remove";
    add.type = "button";
    add.textContent = t("addToTrip");
    add.addEventListener("click", () => addToTrip(place));
    actions.append(add);
  } else if (mode === "trip") {
    const remove = document.createElement("button");
    remove.className = "trip-remove";
    remove.type = "button";
    remove.textContent = t("removeFromTrip");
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

function showPlacePhoto(card, place, asset, media = null) {
  const container = media || document.createElement("div");
  container.className = "place-media";
  const photo = document.createElement("img");
  photo.className = "place-photo";
  photo.alt = asset.fromCommons
    ? t("photoFromCommons", { name: displayPlaceName(place) })
    : displayPlaceName(place);
  photo.loading = "lazy";
  photo.referrerPolicy = "no-referrer";
  const credit = document.createElement("a");
  credit.className = "photo-credit";
  credit.href = asset.pageUrl;
  credit.target = "_blank";
  credit.rel = "noopener noreferrer";
  credit.textContent = asset.fromCommons ? t("photoCredit") : t("photoCreditOsm");
  photo.addEventListener("error", () => {
    const status = document.createElement("p");
    status.className = "photo-status";
    status.textContent = t("photoUnavailable");
    container.replaceChildren(status);
  }, { once: true });
  container.replaceChildren(photo, credit);
  if (!media) card.append(container);
  photo.src = asset.url;
}

function shouldSearchCommonsPhoto(place) {
  const tags = place.tags || {};
  return Boolean(
    tags.wikidata || tags.wikipedia || tags.historic || tags.natural ||
    tags.place === "square" ||
    /^(attraction|museum|gallery|viewpoint)$/.test(tags.tourism || "") ||
    /^(park|nature_reserve|water_park|marina)$/.test(tags.leisure || "")
  );
}

function normalizedMediaTitle(value) {
  return text(value, 240).normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

async function searchCommonsPhoto(place) {
  const placeName = text(place.names?.en || place.names?.fr || place.name, 120);
  const significantWords = normalizedMediaTitle(placeName).split(" ")
    .filter(word => word.length >= 3 && !["the", "and", "for", "des", "les", "the", "algeria", "alger", "algiers"].includes(word));
  if (!placeName || !significantWords.length) return null;
  const query = `"${placeName.replace(/["\\]/g, " ")}" Algeria`;
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*",
    generator: "search", gsrnamespace: "6", gsrsearch: query, gsrlimit: "5",
    prop: "imageinfo", iiprop: "url", iiurlwidth: "640"
  });
  const data = await fetchJson(`${COMMONS_API_URL}?${params}`);
  const pages = Object.values(data.query?.pages || {});
  for (const page of pages) {
    const title = normalizedMediaTitle((page.title || "").replace(/^File:/i, "").replace(/\.[^.]+$/, ""));
    const matchingWords = significantWords.filter(word => title.includes(word)).length;
    if (matchingWords < Math.min(2, significantWords.length)) continue;
    const file = page.imageinfo?.[0];
    if (!file?.thumburl || !/^https:\/\/upload\.wikimedia\.org\//.test(file.thumburl)) continue;
    return { url: file.thumburl, pageUrl: commonsPage(page.title), fromCommons: true };
  }
  return null;
}

function findCommonsPhoto(place) {
  const key = place.id || `${place.name}:${place.lat}:${place.lon}`;
  if (commonsPhotoCache.has(key)) return commonsPhotoCache.get(key);
  if (commonsPhotoLookups >= MAX_COMMONS_PHOTO_SEARCHES) return Promise.resolve(null);
  commonsPhotoLookups += 1;
  const lookup = commonsPhotoQueue.then(() => searchCommonsPhoto(place));
  commonsPhotoQueue = lookup.then(() => wait(300), () => wait(300));
  commonsPhotoCache.set(key, lookup);
  return lookup;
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
  renderFilteredResults();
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
      const fallback = document.createElement("div");
      fallback.className = "map-fallback";
      const message = document.createElement("p");
      message.textContent = t("mapProviderUnavailable");
      const link = document.createElement("a");
      link.className = "map-fallback-link";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      fallback.append(message, link);
      elements.map.append(fallback);
    }
    updateMap();
    return;
  }
  leafletMap = L.map(elements.map, {
    scrollWheelZoom: false, minZoom: 5, maxZoom: 19,
    maxBounds: ALGERIA_BOUNDS, maxBoundsViscosity: 0.9
  }).setView(origin ? [origin.lat, origin.lon] : [28, 2.5], origin ? 12 : 5);
  L.control.scale({ metric: true, imperial: false }).addTo(leafletMap);
  setMapStyle(mapStyle);
}

function updateMap() {
  if (!leafletMap) {
    const link = elements.map.querySelector(".map-fallback-link");
    if (!link) return;
    const point = origin || { lat: 28, lon: 2.5 };
    link.href = googleMapsLocationUrl(point.lat, point.lon);
    link.textContent = t("openExternalMap");
    return;
  }
  mapMarkers.forEach(marker => marker.remove());
  mapMarkers = [];
  if (origin) leafletMap.setView([origin.lat, origin.lon], 12);
  for (const place of filteredPlaces()) {
    const marker = L.marker([place.lat, place.lon]).addTo(leafletMap);
    const label = document.createElement("span");
    label.textContent = t("mapName", { name: displayPlaceName(place), category: translatedCategory(place.category) });
    marker.bindPopup(label);
    mapMarkers.push(marker);
  }
}

function setMapStyle(style) {
  mapStyle = style === "satellite" ? "satellite" : "street";
  document.querySelectorAll("[data-map-style]").forEach(button => {
    const active = button.dataset.mapStyle === mapStyle;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  if (!leafletMap || !window.L) return;
  if (mapBaseLayer) leafletMap.removeLayer(mapBaseLayer);
  const tileset = MAP_TILESETS[mapStyle];
  mapBaseLayer = L.tileLayer(tileset.url, { maxZoom: 19, minZoom: 5, noWrap: true, attribution: tileset.attribution }).addTo(leafletMap);
}

function googleMapsLocationUrl(lat, lon) {
  const query = new URLSearchParams({ api: "1", query: `${lat},${lon}` });
  return `https://www.google.com/maps/search/?${query}`;
}

function googleMapsDirectionsUrl(start, destination) {
  const query = new URLSearchParams({
    api: "1",
    origin: `${start.lat},${start.lon}`,
    destination: `${destination.lat},${destination.lon}`,
    travelmode: "driving"
  });
  return `https://www.google.com/maps/dir/?${query}`;
}

function selectView(view) {
  document.querySelector("#results-section").hidden = view !== "explore";
  document.querySelector("#map-section").hidden = view !== "map";
  document.querySelector("#saved-section").hidden = view !== "saved";
  document.querySelector("#trip-section").hidden = view !== "trip";
  document.querySelector("#assistant-section").hidden = view !== "assistant";
  document.querySelector("#emergency-section").hidden = view !== "emergency";
  document.querySelector("#embassies-section").hidden = view !== "embassies";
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
    ? t("assistantFound", { count: currentPlaces.length, places: t(currentPlaces.length === 1 ? "resultOne" : "resultMany"), place: destinationName || t("nearMe") })
    : t("assistantNoResults");
}

function answerAssistant(question) {
  if (!currentPlaces.length) return t("noAssistantPlaces");
  const q = question.toLocaleLowerCase("fr");
  const terms = ["manger", "restaurant", "café", "cafe", "eat", "food", "مطعم", "أكل", "مقهى"].some(term => q.includes(term))
    ? ["restaurant", "café", "restauration", "bar"] :
    ["hôtel", "hotel", "dormir", "loger", "accommodation", "sleep", "فندق", "إقامة"].some(term => q.includes(term))
      ? ["hébergement", "hôtel", "hostel"] :
      ["plage", "nature", "beach", "park", "شاطئ", "طبيعة"].some(term => q.includes(term))
        ? ["nature", "plage"] :
        ["santé", "pharmacie", "health", "hospital", "pharmacy", "صحة", "مستشفى", "صيدلية"].some(term => q.includes(term))
          ? ["santé", "pharmacie", "hôpital", "clinique"] : [];
  const matches = terms.length ? currentPlaces.filter(place => terms.some(term => place.category.toLocaleLowerCase("fr").includes(term))) : currentPlaces;
  if (!matches.length) return t("assistantNoMatch");
  const selection = matches.slice(0, 5).map(displayPlaceName).join(", ");
  return t("assistantMatches", { count: matches.length, places: selection });
}

elements.form.addEventListener("submit", async event => {
  event.preventDefault();
  const query = text(elements.destination.value, 120);
  if (!query) {
    setStatus(t("searchDestinationPrompt"), true);
    elements.destination.focus();
    return;
  }
  if (!/[\p{L}\p{N}]/u.test(query)) {
    setStatus(t("invalidDestination"), true);
    return;
  }
  setStatus(t("searchingDestination"));
  try {
    const point = await geocode(query);
    await performSearch(point, point.name, false, point.place);
  } catch (error) {
    setStatus(error.message || "Impossible de localiser cette destination.", true);
  }
});

elements.nearby.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus(t("locationUnavailable"), true);
    return;
  }
  setStatus(t("locationPermission"));
  navigator.geolocation.getCurrentPosition(
    position => {
      const point = { lat: position.coords.latitude, lon: position.coords.longitude };
      if (!getCoordinates(point)) {
        setStatus(t("outsideAlgeria"), true);
        return;
      }
      performSearch(point, "", true);
    },
    error => setStatus(error.code === error.PERMISSION_DENIED ? t("locationDenied") : t("locationError"), true),
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
  );
});

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => selectView(button.dataset.view)));
document.querySelectorAll("[data-map-style]").forEach(button => button.addEventListener("click", () => setMapStyle(button.dataset.mapStyle)));
document.querySelector("#place-filter").addEventListener("change", renderFilteredResults);
document.querySelector("#embassy-load").addEventListener("click", loadEmbassies);
document.querySelector("#embassy-filter").addEventListener("change", renderEmbassyDirectory);
window.addEventListener("offline", () => {
  isOffline = true;
  const notice = document.querySelector("#connection-status");
  notice.textContent = t("offlineNotice");
  notice.hidden = false;
});
window.addEventListener("online", () => {
  isOffline = false;
  document.querySelector("#connection-status").hidden = true;
});
document.querySelector("#language-select").addEventListener("change", event => {
  currentLanguage = ["fr", "ar", "en"].includes(event.target.value) ? event.target.value : "fr";
  try {
    localStorage.setItem(STORAGE.language, currentLanguage);
  } catch {
    setStatus(t("locationStorageError"), true);
  }
  applyLanguage();
  renderEmbassyDirectory();
});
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
  setStatus(t("addedToHome"));
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {
    setStatus(t("installHttps"), true);
  }));
}

applyLanguage();
if (isOffline) {
  const notice = document.querySelector("#connection-status");
  notice.textContent = t("offlineNotice");
  notice.hidden = false;
}
renderEmbassyDirectory();
