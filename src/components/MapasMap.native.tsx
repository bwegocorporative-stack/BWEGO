import {
  Camera,
  Map as MapLibreMap,
  UserLocation,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import React, { useEffect, useRef, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

type MapasMapProps = {
  focus: {
    center: [number, number];
    zoom: number;
  };
  style?: StyleProp<ViewStyle>;
};

export default function MapasMap({ focus, style }: MapasMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const [initialFocus] = useState(focus);

  useEffect(() => {
    if (initialFocus === focus) return;

    cameraRef.current?.flyTo({
      center: focus.center,
      zoom: focus.zoom,
      duration: 900,
    });
  }, [focus, initialFocus]);

  return (
    <MapLibreMap
      style={style}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      attribution
      attributionPosition={{ bottom: 8, right: 8 }}
      logo
    >
      <Camera
        ref={cameraRef}
        initialViewState={{
          center: initialFocus.center,
          zoom: initialFocus.zoom,
        }}
      />
      <UserLocation animated accuracy />
    </MapLibreMap>
  );
}
