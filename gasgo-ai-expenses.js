/* GASGO AI EXPENSE ANALYSIS V1 */

(() => {
  "use strict";

  const App = window.GasGoApp;
  if (!App) return;

  const normalize = value => String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const money = value => new Intl.NumberFormat(
    "en-US", {
      style: "currency",
      currency: "USD"
    }
  ).format(value);

  function dateKey(date) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Puerto_Rico",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(date);
  }

  function shift(key, days) {
    const d = new Date(key + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0,10);
  }

  function periods(now = new Date()) {
    const today = dateKey(now);
    const month = today.slice(0,7) + "-01";

    const d = new Date(month + "T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() - 1);

    const previous = d.toISOString().slice(0,10);

    const weekday = new Date(
      today + "T12:00:00Z"
    ).getUTCDay();

    return {
      today,
      month,
      previous,
      week: shift(today, -(weekday + 6) % 7)
    };
  }

  function getLogs() {
    return (App.state.fuelLogs || [])
      .filter(log =>
        log &&
        /^\d{4}-\d{2}-\d{2}$/.test(
          String(log.date || "").slice(0,10)
        ) &&
        log.total != null &&
        log.total !== "" &&
        Number.isFinite(Number(log.total)) &&
        Number(log.total) >= 0
      )
      .map(log => ({
        ...log,
        date: String(log.date).slice(0,10),
        total: Number(log.total),
        liters: Math.max(0, Number(log.liters) || 0)
      }));
  }

  function summarize(logs) {
    const spent = logs.reduce(
      (sum, log) => sum + log.total, 0
    );

    const liters = logs.reduce(
      (sum, log) => sum + log.liters, 0
    );

    return {
      spent,
      liters,
      count: logs.length,
      average: logs.length
        ? spent / logs.length : 0
    };
  }

  function rank(logs, type) {
    const groups = new Map();

    for (const log of logs) {
      const key = type === "vehicle"
        ? log.vehicleId || "unassigned"
        : normalize(log.station).trim() || "unknown";

      const name = type === "vehicle"
        ? log.vehicleName || (
            log.vehicleId
              ? "Unknown vehicle"
              : "Unassigned history"
          )
        : log.station || "Unknown station";

      const item = groups.get(key) || {
        name,
        spent: 0,
        count: 0
      };

      item.spent += log.total;
      item.count++;
      groups.set(key, item);
    }

    return [...groups.values()]
      .sort((a,b) => b.spent - a.spent);
  }

  function answer(message, now = new Date()) {
    const text = normalize(message);

    const expense =
      /gast|expense|spend|spent|cost|presupuesto|budget|litros|liters|promedio|average|proyeccion|projection/.test(text);

    if (!expense) return null;

    // Leave repair costs and other unrelated
    // questions to the general AI assistant.
    if (/reparar|reparacion|repair|mechanic|mecanico|mantenimiento|maintenance/.test(text)) {
      return null;
    }

    const spanish =
      /[¿áéíóúñ]|\b(cuanto|cuantos|cual|que|mis|este|mes|semana|gastado|gasto|gaste|gasolina|litros|promedio|vehiculo|proyeccion)\b/i
        .test(message);

    const p = periods(now);

    const all = getLogs().filter(
      log => log.date <= p.today
    );

    let source = all;

    const activeOnly =
      /vehiculo activo|active vehicle|este carro|this car/.test(text);

    if (activeOnly) {
      const id = App.state.garage?.activeVehicleId;

      if (!id) return {
        reply: spanish
          ? "No tienes un vehículo activo."
          : "You have no active vehicle."
      };

      source = all.filter(
        log => log.vehicleId === id
      );
    }

    const current = source.filter(
      log => log.date >= p.month
    );

    const previous = source.filter(
      log => log.date >= p.previous &&
             log.date < p.month
    );

    let logs = source;

    let period = spanish
      ? "todo el historial"
      : "all recorded history";

    if (/mes pasado|last month|previous month/.test(text)) {
      logs = previous;
      period = spanish ? "el mes pasado" : "last month";
    } else if (/hoy|today/.test(text)) {
      logs = source.filter(
        log => log.date === p.today
      );
      period = spanish ? "hoy" : "today";
    } else if (/semana|week/.test(text)) {
      logs = source.filter(
        log => log.date >= p.week
      );
      period = spanish ? "esta semana" : "this week";
    } else if (/mes|month|proyeccion|projection/.test(text)) {
      logs = current;
      period = spanish ? "este mes" : "this month";
    }

    let reply;

    if (/compar|versus|vs\b/.test(text)) {
      const a = summarize(current);
      const b = summarize(previous);

      const difference = a.spent - b.spent;

      reply = spanish
        ? `Este mes: ${money(a.spent)}.\nMes pasado completo: ${money(b.spent)}.\nDiferencia: ${money(difference)}.`
        : `This month: ${money(a.spent)}.\nLast full month: ${money(b.spent)}.\nDifference: ${money(difference)}.`;

      if (previous.length && b.spent > 0) {
        const percent = difference / b.spent * 100;
        reply += `\n${percent.toFixed(1)}%`;
      }

    } else if (!logs.length) {
      reply = spanish
        ? `No tienes gastos registrados para ${period}.`
        : `No expenses recorded for ${period}.`;

    } else if (/vehiculo|vehicle|carro|cars/.test(text) &&
               /mas|most|ranking|por vehiculo|by vehicle/.test(text)) {

      const items = rank(logs, "vehicle");

      reply = (spanish
        ? `Gastos por vehículo (${period}):`
        : `Expenses by vehicle (${period}):`)
        + "\n\n" + items.slice(0,10)
          .map((item,i) =>
            `${i+1}. ${item.name}: ${money(item.spent)}`
          ).join("\n");

    } else if (/gasolinera|station|marca|brand/.test(text) &&
               /mas|most|ranking|por |by /.test(text)) {

      const items = rank(logs, "station");

      reply = (spanish
        ? `Gastos por estación (${period}):`
        : `Expenses by station (${period}):`)
        + "\n\n" + items.slice(0,10)
          .map((item,i) =>
            `${i+1}. ${item.name}: ${money(item.spent)}`
          ).join("\n");

    } else if (/proyeccion|projection|forecast|estimado/.test(text)) {

      const stats = summarize(current);
      const elapsed = Number(p.today.slice(8,10));

      const year = Number(p.today.slice(0,4));
      const month = Number(p.today.slice(5,7));

      const days = new Date(
        Date.UTC(year, month, 0)
      ).getUTCDate();

      const projected = stats.spent / elapsed * days;

      reply = spanish
        ? `Gasto registrado este mes: ${money(stats.spent)}.\nProyección al finalizar el mes: ${money(projected)}.\nEs una estimación basada en el ritmo de gasto actual.`
        : `Recorded spending this month: ${money(stats.spent)}.\nProjected monthly spending: ${money(projected)}.\nThis estimate assumes your current spending rate continues.`;

    } else {
      const stats = summarize(logs);

      reply = spanish
        ? `Resumen de gastos (${period}):\n\nTotal: ${money(stats.spent)}\nRecargas: ${stats.count}\nLitros: ${stats.liters.toFixed(2)} L\nPromedio por recarga: ${money(stats.average)}`
        : `Expense summary (${period}):\n\nTotal: ${money(stats.spent)}\nFill-ups: ${stats.count}\nLiters: ${stats.liters.toFixed(2)} L\nAverage per fill-up: ${money(stats.average)}`;
    }

    reply += spanish
      ? "\n\nBasado únicamente en tus registros de GasGo."
      : "\n\nBased only on your GasGo records.";

    return {
      reply,
      provider: "local",
      category: "expenses"
    };
  }

  window.GasGoAIExpenses = Object.freeze({
    answer,
    summarize,
    rank,
    periods
  });

})();
