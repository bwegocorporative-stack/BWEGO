import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { View } from "react-native";
import {
  Camera,
  GeoJSONSource,
  LineLayer,
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  UserLocation,
} from "@maplibre/maplibre-react-native";

const TripMap = forwardRef(function TripMap(
  { style, initialRegion, region, children, ...props },
  ref,
) {
  const cameraRef = useRef(null);
  const initial = initialRegion || region;

  useImperativeHandle(ref, () => ({
    animateToRegion(nextRegion, duration = 800) {
      cameraRef.current?.flyTo({
        center: [nextRegion.longitude, nextRegion.latitude],
        zoom: 12,
        duration,
      });
    },
  }));

  return (
    <MapLibreMap
      style={style}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      attribution
      attributionPosition={{ bottom: 8, right: 8 }}
      {...props}
    >
      <Camera
        ref={cameraRef}
        initialViewState={{
          center: initial
            ? [initial.longitude, initial.latitude]
            : [13.2344, -8.8383],
          zoom: initial ? 12 : 12,
        }}
      />
      <UserLocation animated accuracy />
      {children}
    </MapLibreMap>
  );
});

export function Marker({ coordinate, title, description, children }) {
  if (!coordinate) return null;
  const markerChildren = children || (
    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: "#16A34A" }} />
  );
  return (
    <MapLibreMarker
      lngLat={[coordinate.longitude, coordinate.latitude]}
      id={title || undefined}
    >
      {markerChildren}
    </MapLibreMarker>
  );
}

export function Polyline({
  coordinates = [],
  strokeWidth = 3,
  strokeColor = "#16A34A",
}) {
  if (coordinates.length < 2) return null;

  const geoJson = {
    type: "Feature",
    geometry: {
      type: "LineString",
      coordinates: coordinates.map((point) => [
        point.longitude,
        point.latitude,
      ]),
    },
    properties: {},
  };

  return (
    <GeoJSONSource id={`trip-route-${coordinates.length}`} data={geoJson}>
      <LineLayer
        id={`trip-route-layer-${coordinates.length}`}
        style={{
          lineColor: strokeColor,
          lineWidth: strokeWidth,
          lineCap: "round",
          lineJoin: "round",
        }}
      />
    </GeoJSONSource>
  );
}

export default TripMap;
