import React, {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { View } from "react-native";
import {
  AttributionControl,
  getVersion,
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(
  `https://unpkg.com/maplibre-gl@${getVersion()}/dist/maplibre-gl-worker.mjs`,
);

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const REGIAO_PADRAO = {
  latitude: -8.8383,
  longitude: 13.2344,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};
const TripMapContext = createContext(null);

function zoomFromRegion(region) {
  const delta = Number(region?.latitudeDelta);
  if (!Number.isFinite(delta) || delta <= 0) return 12;
  return Math.max(2, Math.min(18, Math.log2(360 / delta)));
}

const TripMap = forwardRef(function TripMap(
  { style, initialRegion, region, children, onPress },
  ref,
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const onPressRef = useRef(onPress);
  const initialRegionRef = useRef(initialRegion || region || REGIAO_PADRAO);
  const [map, setMap] = useState(null);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useImperativeHandle(ref, () => ({
    animateToRegion(nextRegion, duration = 800) {
      mapRef.current?.flyTo({
        center: [nextRegion.longitude, nextRegion.latitude],
        zoom: zoomFromRegion(nextRegion),
        duration,
      });
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const initial = initialRegionRef.current;
    const instance = new MapLibreMap({
      container,
      style: MAP_STYLE,
      center: [initial.longitude, initial.latitude],
      zoom: zoomFromRegion(initial),
      attributionControl: false,
    });
    const handleMapPress = (event) => {
      if (event.originalEvent?.target?.closest?.(".maplibregl-marker")) return;
      onPressRef.current?.({
        nativeEvent: {
          coordinate: {
            latitude: event.lngLat.lat,
            longitude: event.lngLat.lng,
          },
        },
      });
    };

    instance.addControl(new AttributionControl({ compact: true }), "bottom-right");
    instance.on("click", handleMapPress);
    mapRef.current = instance;
    setMap(instance);

    return () => {
      instance.off("click", handleMapPress);
      instance.remove();
      mapRef.current = null;
    };
  }, []);

  const regionLatitude = region?.latitude;
  const regionLongitude = region?.longitude;
  const regionLatitudeDelta = region?.latitudeDelta;
  const regionLongitudeDelta = region?.longitudeDelta;

  useEffect(() => {
    if (
      !map ||
      !Number.isFinite(regionLatitude) ||
      !Number.isFinite(regionLongitude)
    ) {
      return;
    }
    map.flyTo({
      center: [regionLongitude, regionLatitude],
      zoom: zoomFromRegion({
        latitudeDelta: regionLatitudeDelta,
        longitudeDelta: regionLongitudeDelta,
      }),
      duration: 700,
    });
  }, [
    map,
    regionLatitude,
    regionLongitude,
    regionLatitudeDelta,
    regionLongitudeDelta,
  ]);

  const mapMinHeight =
    typeof style?.height === "number" ? style.height : 280;

  return (
    <View style={[{ flex: 1, minHeight: mapMinHeight }, style]}>
      {React.createElement("div", {
        ref: containerRef,
        style: { width: "100%", height: "100%", minHeight: mapMinHeight },
      })}
      <TripMapContext.Provider value={map}>{children}</TripMapContext.Provider>
    </View>
  );
});

export function Marker({
  coordinate,
  title,
  description,
  pinColor = "#16A36A",
  draggable = false,
  onDragEnd,
  children,
}) {
  const map = useContext(TripMapContext);
  const markerRef = useRef(null);
  const rootRef = useRef(null);
  const hasCoordinate = Boolean(coordinate);
  const onDragEndRef = useRef(onDragEnd);
  const markerPropsRef = useRef(null);

  useEffect(() => {
    onDragEndRef.current = onDragEnd;
  }, [onDragEnd]);

  useEffect(() => {
    markerPropsRef.current = {
      coordinate,
      title,
      description,
      pinColor,
      children,
    };
  }, [coordinate, title, description, pinColor, children]);

  useEffect(() => {
    if (!map || !markerPropsRef.current?.coordinate) return undefined;
    const markerProps = markerPropsRef.current;

    const element = document.createElement("div");
    element.setAttribute("role", "img");
    element.style.cursor = draggable ? "grab" : "pointer";
    if (!markerProps.children) {
      Object.assign(element.style, {
        width: "20px",
        height: "20px",
        borderRadius: "50%",
        border: "3px solid #FFFFFF",
        backgroundColor: markerProps.pinColor,
        boxShadow: "0 2px 6px rgba(16, 24, 40, 0.45)",
      });
    } else {
      rootRef.current = createRoot(element);
      rootRef.current.render(markerProps.children);
    }

    const marker = new MapLibreMarker({
      element,
      anchor: "bottom",
      draggable: Boolean(draggable),
    })
      .setLngLat([
        markerProps.coordinate.longitude,
        markerProps.coordinate.latitude,
      ])
      .addTo(map);
    const handleDragEnd = () => {
      const position = marker.getLngLat();
      onDragEndRef.current?.({
        nativeEvent: {
          coordinate: {
            latitude: position.lat,
            longitude: position.lng,
          },
        },
      });
    };

    if (markerProps.title || markerProps.description) {
      element.title = [markerProps.title, markerProps.description]
        .filter(Boolean)
        .join(" — ");
      element.setAttribute("aria-label", element.title);
    }
    marker.on("dragend", handleDragEnd);
    markerRef.current = marker;

    return () => {
      marker.off("dragend", handleDragEnd);
      marker.remove();
      rootRef.current?.unmount();
      rootRef.current = null;
      markerRef.current = null;
    };
  }, [map, draggable, hasCoordinate]);

  useEffect(() => {
    if (!coordinate || !markerRef.current) return;
    markerRef.current.setLngLat([coordinate.longitude, coordinate.latitude]);
  }, [coordinate]);

  useEffect(() => {
    rootRef.current?.render(children);
  }, [children]);

  useEffect(() => {
    const element = markerRef.current?.getElement();
    if (!element) return;
    element.title = [title, description].filter(Boolean).join(" — ");
    if (element.title) element.setAttribute("aria-label", element.title);
  }, [title, description]);

  return null;
}

export function Polyline({
  coordinates = [],
  strokeWidth = 3,
  strokeColor = "#16A36A",
  lineDashPattern,
}) {
  const map = useContext(TripMapContext);
  const generatedId = useId();
  const sourceId = `trip-line-${generatedId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const dataRef = useRef(null);
  const points = React.useMemo(
    () =>
      coordinates
        .map((point) => [Number(point.longitude), Number(point.latitude)])
        .filter(
          ([longitude, latitude]) =>
            Number.isFinite(longitude) && Number.isFinite(latitude),
        ),
    [coordinates],
  );
  const feature = React.useMemo(
    () => ({
      type: "Feature",
      geometry: { type: "LineString", coordinates: points },
      properties: {},
    }),
    [points],
  );

  useEffect(() => {
    dataRef.current = feature;
  }, [feature]);

  useEffect(() => {
    if (!map) return undefined;
    let active = true;
    const layerId = `${sourceId}-layer`;
    const installLayer = () => {
      if (!active || points.length < 2 || map.getSource(sourceId)) return;
      map.addSource(sourceId, {
        type: "geojson",
        data: dataRef.current,
      });
      map.addLayer({
        id: layerId,
        type: "line",
        source: sourceId,
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
        paint: {
          "line-color": strokeColor,
          "line-width": strokeWidth,
          ...(lineDashPattern ? { "line-dasharray": lineDashPattern } : {}),
        },
      });
    };

    if (map.isStyleLoaded()) installLayer();
    else map.once("load", installLayer);

    return () => {
      active = false;
      map.off("load", installLayer);
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    };
  }, [map, sourceId, strokeColor, strokeWidth, lineDashPattern, points.length]);

  useEffect(() => {
    const source = map?.getSource(sourceId);
    if (source && points.length >= 2) {
      source.setData(feature);
    }
  }, [map, sourceId, points.length, feature]);

  return null;
}

export default TripMap;
