import { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import 'leaflet/dist/leaflet.css';

const icon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconAnchor: [12, 41] });

interface Props {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}

function ClickHandler({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function LocationPicker({ latitude, longitude, onChange }: Props) {
  const [position, setPosition] = useState<[number, number]>([latitude, longitude]);

  const handleChange = useCallback(
    (lat: number, lng: number) => {
      setPosition([lat, lng]);
      onChange(lat, lng);
    },
    [onChange]
  );

  return (
    <div className="rounded-2xl overflow-hidden h-64 relative">
      <MapContainer center={position} zoom={14} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
        <Marker position={position} icon={icon} />
        <ClickHandler onChange={handleChange} />
      </MapContainer>
      <p className="absolute bottom-2 left-2 right-2 bg-white/90 dark:bg-circuit/90 backdrop-blur text-xs px-3 py-1.5 rounded-xl text-center">
        Tap the map to place your pin
      </p>
    </div>
  );
}
