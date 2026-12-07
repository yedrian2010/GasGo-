/* GASGO AI OFFLINE STATIONS V1 */

(() => {
  "use strict";

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"");
  }

  function resolveIntent(message, messages = []) {

    const engine = window.GasGoAIStations;
    if (!engine) return null;

    const text = normalize(message);
    const direct = engine.detectIntent(message);

    const previous = [...messages]
      .reverse()
      .find(item => item.stationResult);

    const followUp =
      /^(?:[¿?]\s*)?(?:y |and |what about |how about )/.test(text) ||
      /^(?:[¿?]\s*)?(?:(?:cual|que|which|what)\s+(?:es|seria|is)\s+)?(?:la |el |the )?(?:mas barata|mas economica|mas cercano|mas cercana|menor precio|mejor precio|cheapest|closest|nearest|lowest price)\b/.test(text.trim());

    if (!direct && !(previous && followUp)) {
      return null;
    }

    const inherited = previous?.stationResult?.intent || {};

    const intent = {
      ...(followUp ? inherited : {}),
      ...Object.fromEntries(
        Object.entries(direct || {})
          .filter(([key,value]) => value != null)
      )
    };

    const brands = [
      "Puma","Shell","Total","Gulf",
      "Texaco","Mobil","VP"
    ];

    const brand = brands.find(name =>
      new RegExp("\\b" + name.toLowerCase() + "\\b")
        .test(text)
    );

    if (brand) intent.brand = brand;

    if (/diesel/.test(text)) intent.fuel = "diesel";
    if (/premium/.test(text)) intent.fuel = "premium";
    if (/regular/.test(text)) intent.fuel = "regular";

    intent.preference =
      /barat|economic|cheapest|lowest price/.test(text)
        ? "price"
        : /cercan|closest|nearest/.test(text)
          ? "distance"
          : intent.preference || "balanced";

    return intent;
  }

  function answer(message, messages = []) {

    const intent = resolveIntent(message,messages);

    if (!intent) return null;

    const result =
      window.GasGoAIStations.recommend(intent);

    result.intent = intent;

    const spanish =
      /[¿¡áéíóúñ]|\b(cual|donde|gasolinera|gasolina|cerca|mas|quiero|estacion|barata|economica|y)\b/i
        .test(message);

    let reply;

    if (result.status === "location_required") {

      reply = spanish
        ? "Activa Use My Location para buscar estaciones cercanas."
        : "Enable Use My Location to find nearby stations.";

    } else if (result.status !== "ready") {

      reply = spanish
        ? "No encontré estaciones que coincidan con tu búsqueda dentro de las 10 millas."
        : "No matching stations were found within 10 miles.";

    } else {

      const reason =
        intent.preference === "price"
          ? "Lowest estimated price"
          : intent.preference === "distance"
            ? "Closest"
            : "Balanced option";

      const selected = result.stations.find(
        station => station.reasons.includes(reason)
      );

      if (!selected) {

        reply = spanish
          ? "No hay datos suficientes para determinar esa opción."
          : "There is not enough data to determine that option.";

      } else {

        const distance =
          selected.distanceMiles.toFixed(2);

        const price =
          selected.pricePerLiter === null
            ? null
            : "$" + (
                Math.floor(
                  selected.pricePerLiter * 100
                ) / 100
              ).toFixed(2) + "/L";

        const label = spanish
          ? intent.preference === "price"
            ? "La opción con el menor precio referencial"
            : intent.preference === "distance"
              ? "La estación más cercana"
              : "Una opción equilibrada"
          : intent.preference === "price"
            ? "The lowest estimated price option"
            : intent.preference === "distance"
              ? "The closest station"
              : "A balanced option";

        reply = spanish
          ? `${label} es ${selected.name}, a ${distance} millas en línea recta.`
          : `${label} is ${selected.name}, ${distance} miles away in a straight line.`;

        if (price) {

          reply += spanish
            ? ` Precio referencial: ${price} (${selected.fuel}).`
            : ` Reference price: ${price} (${selected.fuel}).`;

        }

        reply += spanish
          ? "\n\nEl precio y la disponibilidad pueden variar. La distancia real por carretera puede ser mayor."
          : "\n\nActual prices and availability may vary. Driving distance may be longer.";

        result.stations.sort(
          (a,b) =>
            Number(b.id === selected.id) -
            Number(a.id === selected.id)
        );
      }
    }

    return {
      reply,
      stationResult:result,
      provider:"local"
    };
  }

  window.GasGoAIOffline = Object.freeze({
    answer,
    resolveIntent
  });

})();
