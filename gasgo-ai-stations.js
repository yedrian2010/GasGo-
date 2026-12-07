/* GASGO AI STATION ENGINE V1 */

(() => {
  "use strict";

  const App = window.GasGoApp;

  if (!App) return;


  /* GASGO AI STATION INTELLIGENCE V1 */

  function detectIntent(message) {

    const text = String(message)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"");

    const station =
      /gasolinera|gas station|fuel station|charging station|charger|estacion de carga|gasolineras|echar gasolina|repostar|refuel|fill up|cargar mi (carro|vehiculo)/.test(text);

    const brands = [
      "Puma","Shell","Total","Gulf",
      "Texaco","Mobil","VP"
    ];

    const brand = brands.find(name =>
      new RegExp("\\b" + name.toLowerCase() + "\\b")
        .test(text)
    ) || null;

    const nearby =
      /cerca|nearby|nearest|closest|near me|donde|where/.test(text);

    if (!station && !(brand && nearby)) {
      return null;
    }

    const fuel =
      /diesel/.test(text) ? "diesel" :
      /premium/.test(text) ? "premium" :
      /regular/.test(text) ? "regular" :
      null;

    const kind =
      /charging station|charger|estacion de carga|cargar mi/.test(text)
        ? "ev"
        : /gasolinera|gas station|fuel station|echar gasolina/.test(text)
          ? "fuel"
          : null;

    return {brand,fuel,kind};
  }

  function recommend(options = {}) {

    const state = App.state;
    const vehicle = state.vehicle;

    if (!state.stations?.length) {
      return {
        status:"stations_unavailable",
        stations:[]
      };
    }

    if (!state.userLocation) {
      return {
        status:"location_required",
        stations:[]
      };
    }

    const mode = App.getVehicleEnergyMode();

    const requestedFuel =
      options.fuel || state.selectedFuel;

    const fuel = [
      "regular","premium","diesel"
    ].includes(requestedFuel)
      ? requestedFuel
      : "regular";

    const rangeValue = App.getVehicleRange();

    const range =
      vehicle?.year &&
      vehicle?.make &&
      vehicle?.model &&
      rangeValue !== null &&
      Number.isFinite(Number(rangeValue))
        ? Math.max(0,Number(rangeValue))
        : null;

    const candidates = state.stations

      .filter(station => {


        if (
          options.brand &&
          !String(station.brand || station.name || "")
            .toLowerCase()
            .includes(options.brand.toLowerCase())
        ) return false;

        if (
          options.kind &&
          station.type !== options.kind
        ) return false;

        if (mode === "both") return true;

        if (mode === "electric" || mode === "ev") {
          return station.type === "ev";
        }

        return station.type === "fuel";
      })

      .map(station => {

        const rawDistance =
          App.getStationDistance(station);

        if (
          rawDistance === null ||
          rawDistance === undefined ||
          !Number.isFinite(Number(rawDistance))
        ) return null;

        const distance = Number(rawDistance);

        if (distance < 0) return null;

        const rawPrice = station.type === "fuel"
          ? station.prices?.[fuel]
          : null;

        const price =
          rawPrice !== null &&
          rawPrice !== undefined &&
          Number.isFinite(Number(rawPrice)) &&
          Number(rawPrice) > 0
            ? Number(rawPrice)
            : null;

        return {
          id:String(station.id),
          name:String(station.name || "Station"),
          brand:String(station.brand || ""),
          type:station.type,
          distanceMiles:
            Math.round(distance * 100) / 100,
          pricePerLiter:price,
          fuel:station.type === "fuel" ? fuel : null,
          withinEstimatedRange:
            range === null
              ? null
              : distance <= range,
          lat:Number(station.lat),
          lon:Number(station.lon)
        };
      })

      .filter(Boolean)

      .filter(station =>
        Number.isFinite(station.lat) &&
        Number.isFinite(station.lon)
      )

      .sort((a,b) =>
        a.distanceMiles - b.distanceMiles
      );

    const nearby = candidates.filter(
      station => station.distanceMiles <= 10
    );

    const reachable = nearby.filter(
      station => station.withinEstimatedRange !== false
    );

    const priced = reachable.filter(
      station => station.pricePerLiter !== null
    );

    const closest = reachable[0] || null;

    const cheapest = [...priced].sort(
      (a,b) =>
        a.pricePerLiter - b.pricePerLiter ||
        a.distanceMiles - b.distanceMiles
    )[0] || null;

    const balanced = [...priced].sort(
      (a,b) =>
        (a.pricePerLiter + a.distanceMiles * .015) -
        (b.pricePerLiter + b.distanceMiles * .015)
    )[0] || closest;

    const results = new Map();

    for (const [reason,station] of [
      ["Closest",closest],
      ["Lowest estimated price",cheapest],
      ["Balanced option",balanced]
    ]) {

      if (!station) continue;

      if (results.has(station.id)) {
        results.get(station.id).reasons.push(reason);
      } else {
        results.set(station.id,{
          ...station,
          reasons:[reason]
        });
      }
    }

    return {
      status:results.size
        ? "ready"
        : "no_nearby_options",

      fuel,
      estimatedRangeMiles:range,
      priceSource:"Unverified reference prices",
      distanceSource:"Straight-line distance",
      searchRadiusMiles:10,
      stations:[...results.values()]
    };
  }

  window.GasGoAIStations = Object.freeze({
    recommend,
    detectIntent
  });

})();
