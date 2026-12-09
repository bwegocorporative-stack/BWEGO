import {
  AttributionControl,
  getVersion,
  Map as MapLibreGLMap,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import React, { useEffect, useRef, useState } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

setWorkerUrl(
  `https://unpkg.com/maplibre-gl@${getVersion()}/dist/maplibre-gl-worker.mjs`,
);

type MapasMapProps = {
  focus: {
    center: [number, number];
    zoom: number;
  };
  style?: StyleProp<ViewStyle>;
};

export default function MapasMap({ focus, style }: MapasMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreGLMap | null>(null);
  const [initialFocus] = useState(focus);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new MapLibreGLMap({
      container,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: initialFocus.center,
      zoom: initialFocus.zoom,
      attributionControl: false,
    });
    map.addControl(new AttributionControl({ compact: true }), "bottom-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [initialFocus]);

  useEffect(() => {
    if (initialFocus === focus) return;

    mapRef.current?.flyTo({
      center: focus.center,
      zoom: focus.zoom,
      duration: 900,
    });
  }, [focus, initialFocus]);

  return (
    <View style={style}>
      {React.createElement("div", {
        ref: containerRef,
        style: { width: "100%", height: "100%" },
      })}
    </View>
  );
}
