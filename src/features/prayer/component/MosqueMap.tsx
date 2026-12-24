
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import WebView from 'react-native-webview';

import type {Mosque} from '../services/mosqueService';
import type {MosqueRoute} from '../services/mosqueService';

interface MosqueMapProps {
  latitude: number;
  longitude: number;
  mosques: Mosque[];
  selectedMosqueKey?: string;
  route: MosqueRoute | null;
  onSelectMosque: (mosque: Mosque) => void;
}

const MosqueMap: React.FC<MosqueMapProps> = ({
  latitude,
  longitude,
  mosques,
  selectedMosqueKey,
  route,
  onSelectMosque,
}) => {
  const html = useMemo(() => {
    const markers = mosques
      .filter(
        mosque =>
          Number.isFinite(mosque.latitude) &&
          Number.isFinite(mosque.longitude),
      )
      .map(mosque => ({
        id: mosque.id,
        type: mosque.type,
        key: `${mosque.type}-${mosque.id}`,
        name: mosque.name || 'Mosquée sans nom',
        latitude: mosque.latitude,
        longitude: mosque.longitude,
        selected:
          `${mosque.type}-${mosque.id}` === selectedMosqueKey,
      }));

    const mapData = JSON.stringify({
      latitude,
      longitude,
      mosques: markers,
      routeCoordinates: route?.coordinates ?? [],
    }).replace(/<\/script/gi, '<\\/script');

    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport"
        content="width=device-width, initial-scale=1.0, maximum-scale=1.0">

  <link rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>

  <style>
    html, body, #map {
      height: 100%;
      width: 100%;
      margin: 0;
      padding: 0;
    }

    .user-marker {
      width: 18px;
      height: 18px;
      background: #1677ff;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 0 8px #555;
    }

    .mosque-marker {
      font-size: 28px;
      text-align: center;
    }

    .selected-marker {
      font-size: 34px;
      text-align: center;
    }
  </style>
</head>

<body>
<div id="map"></div>

<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

<script>
  const data = ${mapData};

  const map = L.map('map').setView(
    [data.latitude, data.longitude],
    15
  );

  L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }
  ).addTo(map);

  // Position actuelle
  L.marker([data.latitude, data.longitude], {
    icon: L.divIcon({
      className: '',
      html: '<div class="user-marker"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    })
  })
  .addTo(map)
  .bindPopup('Ma position actuelle');

  // Marqueurs des mosquées
  data.mosques.forEach(mosque => {
    const icon = L.divIcon({
      className: '',
      html: '<div class="' +
        (mosque.selected ? 'selected-marker' : 'mosque-marker') +
        '">🕌</div>',
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    });

    L.marker(
      [mosque.latitude, mosque.longitude],
      {icon}
    )
    .addTo(map)
    .bindPopup('<b>' + escapeHtml(mosque.name) + '</b>')
    .on('click', () => {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'SELECT_MOSQUE',
          id: mosque.id,
          mosqueType: mosque.type
        })
      );
    });
  });

  // Véritable itinéraire piéton OSRM
  if (
    Array.isArray(data.routeCoordinates) &&
    data.routeCoordinates.length >= 2
  ) {
    // OSRM : [longitude, latitude]
    // Leaflet : [latitude, longitude]
    const routeLatLngs = data.routeCoordinates.map(
      point => [point[1], point[0]]
    );

    const routeLine = L.polyline(routeLatLngs, {
      color: '#087F8C',
      weight: 6,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    // Adapter le zoom au trajet complet
    map.fitBounds(routeLine.getBounds(), {
      padding: [35, 35]
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);
  }

  // Corriger les dimensions après le chargement WebView
  setTimeout(() => map.invalidateSize(), 300);
</script>
</body>
</html>`;
  }, [
    latitude,
    longitude,
    mosques,
    selectedMosqueKey,
    route,
  ]);

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{html}}
        javaScriptEnabled
        domStorageEnabled
        style={styles.map}
        onMessage={event => {
          try {
            const message = JSON.parse(
              event.nativeEvent.data,
            );

            if (message.type === 'SELECT_MOSQUE') {
              const mosque = mosques.find(
                item =>
                  item.id === message.id &&
                  item.type === message.mosqueType,
              );

              if (mosque) {
                onSelectMosque(mosque);
              }
            }
          } catch (error) {
            console.warn(
              'Erreur sélection mosquée:',
              error,
            );
          }
        }}
      />
    </View>
  );
};

export default MosqueMap;

const styles = StyleSheet.create({
  container: {
    height: 350,
    width: '100%',
    overflow: 'hidden',
    borderRadius: 16,
  },
  map: {
    flex: 1,
  },
});
