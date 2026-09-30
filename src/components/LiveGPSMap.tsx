import React, { useState, useEffect, useRef, memo } from "react";
import { MapPin, Navigation, ExternalLink, RefreshCw } from "lucide-react";
import { UbicacionCoords } from "../types";
import { TOKENS } from "./Common";

interface LiveGPSMapProps {
  coords: UbicacionCoords | null;
  errorUbicacion?: string;
  usuario?: string;
  altura?: number;
  zoom?: number;
  destino?: string;
}

// Distancia en metros entre dos coordenadas (Haversine)
function calcularDistanciaMetros(c1: UbicacionCoords, c2: UbicacionCoords): number {
  const R = 6371e3; // Metros
  const φ1 = (c1.lat * Math.PI) / 180;
  const φ2 = (c2.lat * Math.PI) / 180;
  const Δφ = ((c2.lat - c1.lat) * Math.PI) / 180;
  const Δλ = ((c2.lng - c1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export const LiveGPSMap = memo(function LiveGPSMap({
  coords,
  errorUbicacion,
  usuario,
  altura = 145,
  zoom = 16,
  destino,
}: LiveGPSMapProps) {
  // Coordenadas estabilizadas para el iframe para evitar que parpadee / parpadeo continuo
  const [mapCoords, setMapCoords] = useState<{ lat: number; lng: number } | null>(
    coords ? { lat: coords.lat, lng: coords.lng } : null
  );
  const [cargandoIframe, setCargandoIframe] = useState(false);
  const ultimoUpdateTs = useRef<number>(Date.now());

  useEffect(() => {
    if (!coords) return;

    if (!mapCoords) {
      setMapCoords({ lat: coords.lat, lng: coords.lng });
      ultimoUpdateTs.current = Date.now();
      return;
    }

    const distMetros = calcularDistanciaMetros(
      { lat: mapCoords.lat, lng: mapCoords.lng },
      { lat: coords.lat, lng: coords.lng }
    );
    const tiempoTranscurrido = Date.now() - ultimoUpdateTs.current;

    // Solo actualizar el centro del mapa si el usuario se movió más de 35 metros o han pasado > 60 segundos
    if (distMetros > 35 || tiempoTranscurrido > 60000) {
      setMapCoords({ lat: coords.lat, lng: coords.lng });
      ultimoUpdateTs.current = Date.now();
    }
  }, [coords, mapCoords]);

  if (!coords && !mapCoords) {
    return (
      <div
        id="live-gps-loading"
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 12,
          color: errorUbicacion ? "#FCA5A5" : "#B7C7EA",
          padding: "18px 16px",
          textAlign: "center",
          background: "rgba(0,0,0,0.2)",
          borderRadius: 12,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
        }}
      >
        <MapPin size={18} color={errorUbicacion ? "#EF4444" : "#60A5FA"} />
        <span>{errorUbicacion || "Conectando señal GPS en tiempo real…"}</span>
      </div>
    );
  }

  const activeCoords = mapCoords || coords!;
  const esRuta = Boolean(destino && destino.trim());
  const mapSrc = esRuta
    ? `https://maps.google.com/maps?saddr=${activeCoords.lat},${activeCoords.lng}&daddr=${encodeURIComponent(destino!)}&output=embed`
    : `https://maps.google.com/maps?q=${activeCoords.lat},${activeCoords.lng}&z=${zoom}&output=embed`;

  const googleMapsUrl = esRuta
    ? `https://www.google.com/maps/dir/?api=1&origin=${activeCoords.lat},${activeCoords.lng}&destination=${encodeURIComponent(destino!)}`
    : `https://www.google.com/maps?q=${activeCoords.lat},${activeCoords.lng}`;

  const wazeUrl = esRuta
    ? `https://waze.com/ul?q=${encodeURIComponent(destino!)}&navigate=yes`
    : `https://waze.com/ul?ll=${activeCoords.lat},${activeCoords.lng}&navigate=yes`;

  return (
    <div
      id={`live-gps-container${usuario ? `-${usuario}` : ""}`}
      style={{
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.18)",
        background: "#1E293B",
        position: "relative",
      }}
    >
      <iframe
        id={`live-gps-iframe${usuario ? `-${usuario}` : ""}`}
        title={esRuta ? "Ruta y Ubicación GPS en vivo" : "Ubicación GPS en vivo"}
        width="100%"
        height={altura}
        style={{
          border: 0,
          display: "block",
          filter: "contrast(1.02)",
        }}
        loading="lazy"
        src={mapSrc}
      />

      {/* Barra de estado y accesos rápidos inferiores */}
      <div
        style={{
          padding: "6px 10px",
          background: "rgba(15, 23, 42, 0.9)",
          backdropFilter: "blur(4px)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 11,
          color: "#E2E8F0",
          fontFamily: "'Inter', sans-serif",
          borderTop: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#22C55E",
              boxShadow: "0 0 6px #22C55E",
            }}
          />
          <span style={{ fontWeight: 600, color: "#4ADE80" }}>
            {esRuta ? "Ruta en Vivo" : "GPS Activo"}
          </span>
          <span style={{ color: "#94A3B8" }}>
            ({activeCoords.lat.toFixed(4)}, {activeCoords.lng.toFixed(4)})
          </span>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#93C5FD",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontWeight: 600,
            }}
          >
            Google Maps <ExternalLink size={10} />
          </a>
          <a
            href={wazeUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#5EEAD4",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontWeight: 600,
            }}
          >
            Waze <Navigation size={10} />
          </a>
        </div>
      </div>
    </div>
  );
});
