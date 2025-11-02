import { MapContainer, TileLayer, Polygon, Marker, Popup, useMapEvents } from 'react-leaflet';
import { useState, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from './ui/button';

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DrawingControl = ({ onPolygonComplete }) => {
  const [points, setPoints] = useState([]);

  useMapEvents({
    click(e) {
      const newPoints = [...points, [e.latlng.lat, e.latlng.lng]];
      setPoints(newPoints);
    },
  });

  const completePolygon = () => {
    if (points.length >= 3) {
      onPolygonComplete(points);
      setPoints([]);
    }
  };

  const clearPoints = () => {
    setPoints([]);
  };

  return (
    <>
      {points.map((point, index) => (
        <Marker key={index} position={point}>
          <Popup>Ponto {index + 1}</Popup>
        </Marker>
      ))}
      {points.length > 0 && (
        <div className="leaflet-top leaflet-right">
          <div className="leaflet-control leaflet-bar">
            <Button
              onClick={completePolygon}
              disabled={points.length < 3}
              size="sm"
              className="bg-green-600 hover:bg-green-700 m-2"
            >
              Concluir Zona ({points.length} pontos)
            </Button>
            <Button
              onClick={clearPoints}
              size="sm"
              variant="outline"
              className="m-2"
            >
              Limpar
            </Button>
          </div>
        </div>
      )}
    </>
  );
};

const DeliveryZoneMap = ({ zones = [], onZoneDrawn, center = [-8.8383, 13.2344], zoom = 12 }) => {
  return (
    <div className="h-[500px] rounded-lg overflow-hidden border-2 border-slate-300">
      <MapContainer 
        center={center} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Existing zones */}
        {zones.map((zone, index) => (
          zone.coordinates && zone.coordinates.length > 0 && (
            <Polygon 
              key={index}
              positions={zone.coordinates}
              pathOptions={{
                color: zone.active ? 'blue' : 'gray',
                fillColor: zone.active ? 'lightblue' : 'lightgray',
                fillOpacity: 0.5
              }}
            >
              <Popup>
                <strong>{zone.zone_name}</strong><br/>
                Taxa Base: {zone.delivery_price} Kzs<br/>
                Por KM: {zone.price_per_km} Kzs/km
              </Popup>
            </Polygon>
          )
        ))}
        
        {/* Drawing control */}
        {onZoneDrawn && <DrawingControl onPolygonComplete={onZoneDrawn} />}
      </MapContainer>
      
      {onZoneDrawn && (
        <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
          <p className="font-semibold">Como desenhar uma zona:</p>
          <ol className="list-decimal list-inside">
            <li>Clique no mapa para adicionar pontos</li>
            <li>Crie pelo menos 3 pontos para formar uma zona</li>
            <li>Clique em "Concluir Zona" para guardar</li>
          </ol>
        </div>
      )}
    </div>
  );
};

export default DeliveryZoneMap;
