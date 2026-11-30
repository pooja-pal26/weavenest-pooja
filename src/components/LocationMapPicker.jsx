import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { storeService } from '../services/storeService';

const DEFAULT_CENTER = [22.9734, 78.6569];

function createWeavePinIcon() {
  return L.divIcon({
    className: 'wn-map-pin-wrapper',
    html: `<div class="wn-map-pin"><span class="wn-map-pin-dot"></span></div>`,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}

export default function LocationMapPicker({
  latitude,
  longitude,
  formattedLocation,
  onLocationResolved,
}) {
  const mapElRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const onResolvedRef = useRef(onLocationResolved);
  onResolvedRef.current = onLocationResolved;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const hasCoords =
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude)) &&
    latitude !== null &&
    longitude !== null &&
    latitude !== '' &&
    longitude !== '';

  const activeLat = hasCoords ? Number(latitude) : DEFAULT_CENTER[0];
  const activeLng = hasCoords ? Number(longitude) : DEFAULT_CENTER[1];

  const resolveCoordinates = async (lat, lng, shouldFly = false) => {
    setGpsError('');
    setResolvingPin(true);
    try {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }
      if (shouldFly && mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([lat, lng], 16, { duration: 0.7 });
      }
      const geo = await storeService.reverseGeocode(lat, lng);
      if (geo) {
        onResolvedRef.current?.({
          ...geo,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        });
      } else {
        onResolvedRef.current?.({
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          formattedLocation: `Pinned (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
        });
      }
    } catch {
      onResolvedRef.current?.({
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        formattedLocation: `Pinned (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
      });
    } finally {
      setResolvingPin(false);
    }
  };

  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return undefined;

    const initialZoom = hasCoords ? 16 : 4;
    const map = L.map(mapElRef.current, {
      center: [activeLat, activeLng],
      zoom: initialZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([activeLat, activeLng], {
      draggable: true,
      icon: createWeavePinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      resolveCoordinates(pos.lat, pos.lng, false);
    });

    map.on('click', (ev) => {
      resolveCoordinates(ev.latlng.lat, ev.latlng.lng, true);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    setTimeout(() => map.invalidateSize(), 180);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hasCoords || !mapInstanceRef.current || !markerRef.current) return;
    const cur = markerRef.current.getLatLng();
    if (Math.abs(cur.lat - activeLat) > 0.0001 || Math.abs(cur.lng - activeLng) > 0.0001) {
      markerRef.current.setLatLng([activeLat, activeLng]);
      mapInstanceRef.current.setView([activeLat, activeLng], 16);
    }
  }, [hasCoords, activeLat, activeLng]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser. Drag the map pin or enter manually.');
      return;
    }
    setGpsError('');
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        await resolveCoordinates(lat, lng, true);
        setLocatingGps(false);
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === 1) {
          setGpsError('Location permission denied. Allow browser location or drag the pin on the map.');
        } else {
          setGpsError('Could not fetch current GPS location. Drag the map pin or search your area.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setGpsError('');
    try {
      const results = await storeService.searchLocation(q);
      setSearchResults(results);
      if (results.length === 0) {
        setGpsError('No matching places found. Try another landmark or drag the pin directly.');
      }
    } catch {
      setGpsError('Search unavailable right now. Use GPS or drag the map pin.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (place) => {
    setSearchResults([]);
    setSearchQuery(place.formattedLocation || place.city || '');
    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([place.latitude, place.longitude]);
      mapInstanceRef.current.flyTo([place.latitude, place.longitude], 16, { duration: 0.7 });
    }
    onResolvedRef.current?.(place);
  };

  return (
    <div className="location-picker-card">
      <div className="location-picker-toolbar">
        <div className="location-search-form">
          <input
            type="text"
            className="location-search-input"
            placeholder="Search area, street, landmark, or PIN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch(e);
              }
            }}
          />
          <button
            type="button"
            className="btn-outline-espresso location-search-btn"
            onClick={handleSearch}
            disabled={searching}
          >
            {searching ? '...' : 'Find'}
          </button>
        </div>

        <button
          type="button"
          className="gps-detect-btn"
          onClick={handleUseCurrentLocation}
          disabled={locatingGps}
        >
          <span className={`gps-pulse-dot ${locatingGps ? 'is-animating' : ''}`} />
          <span>{locatingGps ? 'Detecting GPS...' : 'Use Current Location'}</span>
        </button>
      </div>

      {searchResults.length > 0 && (
        <ul className="location-search-results" role="listbox" aria-label="Matching places">
          {searchResults.map((place, idx) => (
            <li key={`${place.latitude}-${place.longitude}-${idx}`}>
              <button
                type="button"
                className="location-result-btn"
                onClick={() => handleSelectSuggestion(place)}
              >
                <strong>{place.city || place.locality || 'Selected Location'}</strong>
                <span>{place.formattedLocation}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {gpsError && <p className="form-error-msg">{gpsError}</p>}

      <div className="location-map-frame-wrap">
        <div ref={mapElRef} className="location-map-canvas" />
        <div className="location-map-hint-badge">
          {resolvingPin
            ? 'Fetching exact address...'
            : 'Drag pin or tap map to refine delivery point'}
        </div>
      </div>

      <div className="location-coords-bar">
        <div className="location-coords-text">
          <strong>
            {hasCoords
              ? `Pinned Location (${activeLat.toFixed(5)}, ${activeLng.toFixed(5)})`
              : 'No GPS pin dropped yet'}
          </strong>
          <span>
            {formattedLocation ||
              (hasCoords
                ? 'Coordinates saved — edit street or house details manually below if needed.'
                : 'Tap "Use Current Location", search above, or tap/drag the map pin.')}
          </span>
        </div>
      </div>
    </div>
  );
}
