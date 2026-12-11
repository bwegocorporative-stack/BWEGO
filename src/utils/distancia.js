const RAIO_TERRA_KM = 6371;

export function calcularDistanciaKm(origem, destino) {
  if (
    !origem ||
    !destino ||
    origem.latitude === null ||
    origem.longitude === null ||
    destino.latitude === null ||
    destino.longitude === null
  ) {
    return null;
  }

  const latitudeOrigem = Number(origem.latitude);
  const longitudeOrigem = Number(origem.longitude);
  const latitudeDestino = Number(destino.latitude);
  const longitudeDestino = Number(destino.longitude);

  if (
    !Number.isFinite(latitudeOrigem) ||
    !Number.isFinite(longitudeOrigem) ||
    !Number.isFinite(latitudeDestino) ||
    !Number.isFinite(longitudeDestino) ||
    Math.abs(latitudeOrigem) > 90 ||
    Math.abs(latitudeDestino) > 90 ||
    Math.abs(longitudeOrigem) > 180 ||
    Math.abs(longitudeDestino) > 180
  ) {
    return null;
  }

  const radianos = (valor) => (valor * Math.PI) / 180;
  const diferencaLatitude = radianos(latitudeDestino - latitudeOrigem);
  const diferencaLongitude = radianos(longitudeDestino - longitudeOrigem);
  const a =
    Math.sin(diferencaLatitude / 2) ** 2 +
    Math.cos(radianos(latitudeOrigem)) *
      Math.cos(radianos(latitudeDestino)) *
      Math.sin(diferencaLongitude / 2) ** 2;

  return RAIO_TERRA_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatarDistanciaRestante(distanciaKm) {
  if (!Number.isFinite(distanciaKm) || distanciaKm < 0) return null;
  if (distanciaKm < 1) {
    return `${Math.round(distanciaKm * 1000)} m`;
  }
  return `${distanciaKm.toFixed(1)} km`;
}
