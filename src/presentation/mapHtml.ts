import { LEAFLET_CSS, LEAFLET_JS } from './vendor/leaflet';

export const MAP_HTML = `<!DOCTYPE html>
<html lang="pl"><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://tile.openstreetmap.org">
<style>${LEAFLET_CSS}</style>
<script>${LEAFLET_JS}</script>
<style>
  html, body, #map { width: 100%; height: 100%; margin: 0; }
  #map {
    font: 16px sans-serif;
    background-color: #e7eef0;
    background-image: linear-gradient(#d5dfe2 1px, transparent 1px), linear-gradient(90deg, #d5dfe2 1px, transparent 1px);
    background-size: 32px 32px;
  }
  .vehicle-pin { background: transparent; border: 0; }
  .vehicle-badge { display: inline-flex; min-width: 24px; padding: 3px 6px; justify-content: center; border: 2px solid white; border-radius: 12px; background: #0e7490; color: #fff; box-shadow: 0 1px 5px #11182780; font: 800 12px sans-serif; }
  .vehicle-badge.cached { background: #475569; }
  .report-action { display: block; }
  .popup-stop-link { display: flex; align-items: center; gap: 5px; padding: 0; border: 0; background: none; color: #1d4ed8; font: 700 16px sans-serif; text-align: left; text-decoration: underline; }
  .popup-stop-link svg { width: 16px; height: 16px; flex: none; }
  .popup-action { margin-top: 9px; padding: 8px 10px; border: 0; border-radius: 7px; background: #1d4ed8; color: white; font-size: 14px; }
  .popup-action.remove { background: #fff7ed; color: #9a3412; border: 1px solid #fdba74; }
  .popup-action:disabled { opacity: 0.6; }
  .stop-pin { border: 0; background: none; }
  .stop-pin-body { position: absolute; top: 0; left: 2px; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; border: 2px solid white; border-radius: 9px; box-shadow: 0 1px 5px #11182780; color: white; }
  .stop-pin-body::after { content: ''; position: absolute; top: 22px; left: 9px; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 8px solid var(--pin-color); }
  .stop-pin.bus { --pin-color: #2563eb; }
  .stop-pin.tram { --pin-color: #dc2626; }
  .stop-pin.mixed { --pin-color: #7c3aed; }
  .stop-pin.unknown { --pin-color: #6b7280; }
  .stop-pin-body { background: var(--pin-color); }
  .stop-pin-body svg { width: 20px; height: 20px; }
  .stop-pin.mixed .stop-pin-body svg { width: 13px; height: 18px; }
  .stop-pin-star { display: none; position: absolute; top: -7px; right: -7px; width: 16px; height: 16px; border: 1px solid white; border-radius: 50%; background: #f59e0b; color: white; box-shadow: 0 1px 5px #11182780; align-items: center; justify-content: center; }
  .stop-pin-star svg { width: 11px; height: 11px; }
  .stop-pin.favorite .stop-pin-star { display: flex; }
  .user-location-dot { position: relative; display: block; width: 16px; height: 16px; border: 3px solid white; border-radius: 50%; background: #0d9488; box-shadow: 0 1px 7px #11182799; }
  .map-legend { background: white; padding: 8px 10px; border-radius: 8px; box-shadow: 0 1px 6px #11182740; font: 12px sans-serif; line-height: 20px; }
  .map-legend-row { display: flex; align-items: center; gap: 7px; }
  .leaflet-container .leaflet-control-attribution { font-size: 10px; }
  .map-legend-dot { width: 10px; height: 10px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 0 1px #9ca3af; }
  .map-legend-dot.vehicle { background: #0e7490; }
  .map-legend-dot.bus { background: #2563eb; }
  .map-legend-dot.tram { background: #dc2626; }
  .map-legend-dot.mixed { background: #7c3aed; }
  .map-legend-dot.unknown { background: #6b7280; }
  .map-legend-dot.favorite { width: 14px; height: 14px; display: flex; align-items: center; justify-content: center; background: #f59e0b; color: white; box-shadow: none; }
  .map-legend-dot.favorite svg { width: 11px; height: 11px; }
</style></head><body><div id="map"></div><script>
  (function() {
  if (!window.L) {
    document.getElementById('map').textContent = 'Nie udało się wczytać mapy. Sprawdź połączenie z internetem.';
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_ERROR' }));
    return;
  }
  var map = L.map('map', { minZoom: 10, maxBounds: [[53.7, 17.5], [55.0, 19.8]] }).setView([54.352, 18.646], 14);
  map.attributionControl.setPrefix(false);
  L.control.scale({ imperial: false }).addTo(map);
  function post(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  var tilesAvailable;
  function notifyTileStatus(available) {
    if (tilesAvailable === available) return;
    tilesAvailable = available;
    post({ type: available ? 'TILES_OK' : 'TILES_ERROR' });
  }
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).on('tileload', function() { notifyTileStatus(true); })
    .on('tileerror', function() { notifyTileStatus(false); }).addTo(map);
  map.attributionControl.addAttribution('Dane: ZTM Gdańsk');
  var legend = L.control({ position: 'topleft' });
  legend.onAdd = function() {
    var element = L.DomUtil.create('div', 'map-legend');
    [['bus', 'Autobus'], ['tram', 'Tramwaj'], ['mixed', 'Autobus i tramwaj'],
      ['unknown', 'Typ nieznany'], ['favorite', 'Ulubione'], ['vehicle', 'Pojazd']].forEach(function(item) {
      var row = document.createElement('div');
      row.className = 'map-legend-row';
      var dot = document.createElement('span');
      dot.className = 'map-legend-dot ' + item[0];
      if (item[0] === 'favorite') dot.innerHTML = starIcon;
      var label = document.createElement('span');
      label.textContent = item[1];
      row.appendChild(dot);
      row.appendChild(label);
      element.appendChild(row);
    });
    L.DomEvent.disableClickPropagation(element);
    return element;
  };
  var stopMarkers = L.layerGroup().addTo(map);
  var markerById = {};
  var favoriteIds = {};
  var pendingFavoriteIds = {};
  var userMarker = null;
  // SVG paths come from the Lucide icons already used by the native screens.
  function svg(paths) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var busIcon = svg('<path d="M4 6 2 7"/><path d="M10 6h4"/><path d="m22 7-2-1"/><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="M6 19v2"/><path d="M18 21v-2"/>');
  var tramIcon = svg('<rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>');
  var unknownIcon = svg('<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>');
  var starIcon = svg('<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>');
  var arrowIcon = svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>');
  legend.addTo(map);
  function category(type) {
    if (type === 'BUS') return { css: 'bus', label: 'Autobus', icon: busIcon };
    if (type === 'TRAM') return { css: 'tram', label: 'Tramwaj', icon: tramIcon };
    if (type === 'BUS_TRAM') return { css: 'mixed', label: 'Autobus i tramwaj', icon: busIcon + tramIcon };
    return { css: 'unknown', label: 'Typ nieznany', icon: unknownIcon };
  }
  function updateFavoriteMarker(id) {
    var entry = markerById[id];
    if (!entry) return;
    var isFavorite = !!favoriteIds[id];
    var element = entry.marker.getElement();
    if (element) element.classList.toggle('favorite', isFavorite);
    entry.button.textContent = pendingFavoriteIds[id] ? 'Zapisywanie...' :
      isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych';
    entry.button.classList.toggle('remove', isFavorite);
    entry.button.disabled = !!pendingFavoriteIds[id];
  }
  window.stopScoutSetFavoriteIds = function(ids, pendingIds) {
    favoriteIds = {};
    ids.forEach(function(id) { favoriteIds[id] = true; });
    pendingFavoriteIds = {};
    pendingIds.forEach(function(id) { pendingFavoriteIds[id] = true; });
    Object.keys(markerById).forEach(updateFavoriteMarker);
  };
  function sendViewport() {
    var bounds = map.getBounds();
    post({
      type: 'VIEWPORT', minLat: bounds.getSouth(), maxLat: bounds.getNorth(),
      minLon: bounds.getWest(), maxLon: bounds.getEast(), zoom: map.getZoom()
    });
  }
  window.stopScoutRenderStops = function(stops) {
    stopMarkers.clearLayers();
    markerById = {};
    if (map.getZoom() < 15) return;
    stops.forEach(function(stop) {
      var type = category(stop.type);
      var popup = document.createElement('div');
      var title = document.createElement('button');
      title.className = 'popup-stop-link';
      title.setAttribute('aria-label', 'Pokaż odjazdy: ' + stop.name);
      var titleText = document.createElement('span');
      titleText.textContent = stop.name;
      title.appendChild(titleText);
      title.insertAdjacentHTML('beforeend', arrowIcon);
      title.onclick = function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'OPEN_DEPARTURES', stopId: stop.id }));
      };
      var id = document.createElement('div');
      id.textContent = 'Przystanek ID ' + stop.id + ' · ' + type.label;
      var button = document.createElement('button');
      button.className = 'popup-action';
      button.textContent = 'Dodaj do ulubionych';
      button.onclick = function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: favoriteIds[stop.id] ? 'REMOVE_FAVORITE' : 'ADD_FAVORITE', stopId: stop.id
        }));
      };
      popup.appendChild(title);
      popup.appendChild(id);
      popup.appendChild(button);
      popup.appendChild(reportButton('Zgłoś incydent', function() {
        post({ type: 'REPORT_STOP', stopId: stop.id });
      }));
      var icon = L.divIcon({
        className: 'stop-pin ' + type.css,
        html: '<span class="stop-pin-body">' + type.icon + '</span><span class="stop-pin-star">' + starIcon + '</span>',
        iconSize: [34, 36], iconAnchor: [17, 36]
      });
      var marker = L.marker([stop.lat, stop.lon], { icon: icon }).addTo(stopMarkers).bindPopup(popup);
      markerById[stop.id] = { marker: marker, button: button };
      updateFavoriteMarker(stop.id);
    });
  };
  function reportButton(label, action) {
    var button = document.createElement('button');
    button.className = 'popup-action report-action';
    button.textContent = label;
    button.onclick = action;
    return button;
  }
  var vehicleLayer = L.layerGroup().addTo(map);
  var vehicleMarkers = new Map();
  function vehicleIcon(vehicle) {
    var badge = document.createElement('span');
    badge.className = vehicle.fresh ? 'vehicle-badge' : 'vehicle-badge cached';
    badge.textContent = vehicle.line;
    return L.divIcon({ className: 'vehicle-pin', html: badge, iconSize: [36, 27], iconAnchor: [18, 14] });
  }
  function vehiclePopup(vehicle) {
    var popup = document.createElement('div');
    var title = document.createElement('strong');
    title.textContent = 'Linia ' + vehicle.line + (vehicle.destination ? ' · ' + vehicle.destination : '');
    var description = document.createElement('div');
    var delay = vehicle.delay === null ? 'brak danych o opóźnieniu' :
      (vehicle.delay > 0 ? '+' : '') + vehicle.delay + ' s';
    description.textContent = 'Pojazd ' + vehicle.code + ' · ' + delay;
    popup.appendChild(title);
    popup.appendChild(description);
    var action = reportButton(vehicle.fresh ? 'Zgłoś incydent' : 'Pozycja nieaktualna', function() {
      post({ type: 'REPORT_VEHICLE', vehicleId: vehicle.id });
    });
    action.disabled = !vehicle.fresh;
    popup.appendChild(action);
    return popup;
  }
  window.urbanPulseRenderVehicles = function(vehicles) {
    var ids = new Set(vehicles.map(function(vehicle) { return vehicle.id; }));
    vehicleMarkers.forEach(function(entry, id) {
      if (!ids.has(id)) {
        vehicleLayer.removeLayer(entry.marker);
        vehicleMarkers.delete(id);
      }
    });
    vehicles.forEach(function(vehicle) {
      var entry = vehicleMarkers.get(vehicle.id);
      if (!entry) {
        var marker = L.marker([vehicle.lat, vehicle.lon], { icon: vehicleIcon(vehicle), zIndexOffset: 500 })
          .bindPopup(vehiclePopup(vehicle)).addTo(vehicleLayer);
        vehicleMarkers.set(vehicle.id, { marker: marker, position: vehicle });
        return;
      }
      var previous = entry.position;
      if (previous.lat !== vehicle.lat || previous.lon !== vehicle.lon) entry.marker.setLatLng([vehicle.lat, vehicle.lon]);
      if (previous.line !== vehicle.line || previous.fresh !== vehicle.fresh) entry.marker.setIcon(vehicleIcon(vehicle));
      if (previous.line !== vehicle.line || previous.fresh !== vehicle.fresh ||
          previous.delay !== vehicle.delay || previous.destination !== vehicle.destination || previous.code !== vehicle.code) {
        entry.marker.setPopupContent(vehiclePopup(vehicle));
      }
      entry.position = vehicle;
    });
  };
  window.stopScoutSetUserLocation = function(lat, lon) {
    if (userMarker) map.removeLayer(userMarker);
    userMarker = L.marker([lat, lon], {
      icon: L.divIcon({ className: 'user-location', html: '<span class="user-location-dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      zIndexOffset: 1000
    }).addTo(map).bindPopup('Twoja lokalizacja');
    map.setView([lat, lon], 16);
    userMarker.openPopup();
  };
  map.on('moveend zoomend', sendViewport);
  sendViewport();
  })();
</script></body></html>`;
