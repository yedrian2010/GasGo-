"use strict";

/* =========================================================
   GASGO APP
   Version 5.5.1

   Requires:
   - stations.js
   - vehicles.js

   Optional enhancements loaded after this file:
   - map-v55.js
   - smart-v6.js
   ========================================================= */

window.GasGoApp = window.GasGoApp || {};
const App = window.GasGoApp;

App.VERSION = "5.5.1";


/* =========================================================
   STORAGE
   ========================================================= */

App.STORAGE = {
  vehicle: "gasgoVehicleV5",
  onboarding: "gasgoOnboardingV54",
  rewards: "gasgoRewardsV5",
  fuelLogs: "gasgoFuelLogsV5",
  favorites: "gasgoFavoritesV5"
};


/* =========================================================
   STATE
   ========================================================= */

App.state = {
  screen: "home",

  stations: [],
  filteredStations: [],

  stationSource: "",
  usingFallback: false,

  selectedStation: null,
  selectedBrand: "all",
  selectedKind: "all",
  selectedFuel: "regular",
  sortMode: "best",
  searchQuery: "",

  userLocation: null,

  vehicle: null,

  rewards: {},
  fuelLogs: [],
  favorites: [],

  map: null,
  markerLayer: null,
  markers: new Map(),
  userMarker: null,

  mapInitialized: false,
  stationsLoaded: false,
  stationsLoading: false,

  smartStop: null,

  planAmount: 20,
  planStation: null
};


/* =========================================================
   FALLBACK VEHICLE CATALOG
   ========================================================= */

App.VEHICLES = {

  Toyota: [
    "Corolla",
    "Camry",
    "RAV4",
    "Corolla Cross",
    "Highlander",
    "Tacoma",
    "4Runner",
    "Prius",
    "Tundra",
    "Other"
  ],

  Honda: [
    "Civic",
    "Accord",
    "CR-V",
    "HR-V",
    "Pilot",
    "Ridgeline",
    "Odyssey",
    "Other"
  ],

  Chevrolet: [
    "Sonic",
    "Spark",
    "Malibu",
    "Trax",
    "Equinox",
    "Traverse",
    "Tahoe",
    "Silverado",
    "Blazer",
    "Suburban",
    "Other"
  ],

  Hyundai: [
    "Accent",
    "Elantra",
    "Sonata",
    "Venue",
    "Kona",
    "Tucson",
    "Santa Fe",
    "Ioniq 5",
    "Other"
  ],

  Kia: [
    "Rio",
    "Forte",
    "K4",
    "Soul",
    "Seltos",
    "Sportage",
    "Sorento",
    "Telluride",
    "EV6",
    "Other"
  ],

  Nissan: [
    "Versa",
    "Sentra",
    "Altima",
    "Kicks",
    "Rogue",
    "Pathfinder",
    "Frontier",
    "Leaf",
    "Other"
  ],

  Ford: [
    "Mustang",
    "Escape",
    "Explorer",
    "Bronco",
    "Bronco Sport",
    "Maverick",
    "Ranger",
    "F-150",
    "Mustang Mach-E",
    "Other"
  ],

  Jeep: [
    "Wrangler",
    "Compass",
    "Renegade",
    "Cherokee",
    "Grand Cherokee",
    "Gladiator",
    "Other"
  ],

  Mitsubishi: [
    "Mirage",
    "Outlander",
    "Outlander Sport",
    "Eclipse Cross",
    "Outlander PHEV",
    "Other"
  ],

  Mazda: [
    "Mazda3",
    "CX-30",
    "CX-5",
    "CX-50",
    "CX-90",
    "MX-5 Miata",
    "Other"
  ],

  Subaru: [
    "Impreza",
    "Legacy",
    "Crosstrek",
    "Forester",
    "Outback",
    "WRX",
    "Other"
  ],

  Volkswagen: [
    "Jetta",
    "Golf",
    "Taos",
    "Tiguan",
    "Atlas",
    "ID.4",
    "Other"
  ],

  BMW: [
    "3 Series",
    "4 Series",
    "5 Series",
    "X1",
    "X3",
    "X5",
    "i4",
    "iX",
    "Other"
  ],

  "Mercedes-Benz": [
    "A-Class",
    "C-Class",
    "E-Class",
    "CLA",
    "GLA",
    "GLC",
    "GLE",
    "EQS",
    "Other"
  ],

  Audi: [
    "A3",
    "A4",
    "A5",
    "Q3",
    "Q5",
    "Q7",
    "e-tron",
    "Other"
  ],

  Lexus: [
    "IS",
    "ES",
    "UX",
    "NX",
    "RX",
    "GX",
    "Other"
  ],

  Tesla: [
    "Model 3",
    "Model Y",
    "Model S",
    "Model X",
    "Cybertruck",
    "Other"
  ],

  Acura: [
    "Integra",
    "TLX",
    "RDX",
    "MDX",
    "Other"
  ],

  GMC: [
    "Terrain",
    "Acadia",
    "Canyon",
    "Sierra",
    "Yukon",
    "Hummer EV",
    "Other"
  ],

  Dodge: [
    "Charger",
    "Challenger",
    "Durango",
    "Hornet",
    "Other"
  ],

  Ram: [
    "1500",
    "2500",
    "3500",
    "ProMaster",
    "Other"
  ],

  Other: [
    "Other"
  ]
};


/* =========================================================
   DEFAULT VEHICLE
   ========================================================= */

App.DEFAULT_VEHICLE = {
  year: null,
  make: "",
  model: "",
  configuration: "",
  powertrain: "",
  level: 0,
  fullRange: 0,
  tankCapacity: null,
  batteryCapacity: null,
  batteryKWh: null,
  capacitySource: null
};


/* =========================================================
   DEFAULT REWARDS
   ========================================================= */

App.DEFAULT_REWARDS = {

  Puma: {
    points: 750,
    tiers: [
      { points: 250, title: "$2 off next purchase" },
      { points: 500, title: "$5 fuel credit" },
      { points: 1000, title: "$10 reward" }
    ]
  },

  Shell: {
    points: 420,
    tiers: [
      { points: 200, title: "$2 reward" },
      { points: 500, title: "$5 reward" },
      { points: 1000, title: "$10 reward" }
    ]
  },

  Total: {
    points: 0,
    tiers: [
      { points: 250, title: "Car wash discount" },
      { points: 500, title: "$5 reward" },
      { points: 1000, title: "$10 reward" }
    ]
  }

};


/* =========================================================
   BASIC HELPERS
   ========================================================= */

App.$ = function (id) {
  return document.getElementById(id);
};


App.$all = function (selector) {
  return Array.from(
    document.querySelectorAll(selector)
  );
};


App.clamp = function (value, min, max) {

  value = Number(value);

  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.max(
    min,
    Math.min(max, value)
  );

};


App.money = function (value) {

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return "$" + number.toFixed(2);

};


App.number = function (
  value,
  decimals = 1
) {

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return number.toFixed(decimals);

};


App.escape = function (value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

};


/*
  Returns the first valid positive numeric value.

  This lets app.js understand both the new vehicles.js
  V3 property names and older GasGo property names.
*/

App.firstFinitePositive = function (...values) {

  for (const value of values) {

    const number = Number(value);

    if (
      Number.isFinite(number) &&
      number > 0
    ) {
      return number;
    }

  }

  return null;

};


App.loadStorage = function (
  key,
  fallback
) {

  try {

    const raw =
      localStorage.getItem(key);

    if (raw === null) {
      return fallback;
    }

    return JSON.parse(raw);

  } catch (error) {

    console.warn(
      "GasGo storage read error:",
      error
    );

    return fallback;

  }

};


App.saveStorage = function (
  key,
  value
) {

  try {

    localStorage.setItem(
      key,
      JSON.stringify(value)
    );

    return true;

  } catch (error) {

    console.warn(
      "GasGo storage save error:",
      error
    );

    return false;

  }

};


App.setText = function (
  id,
  text
) {

  const element = App.$(id);

  if (element) {
    element.textContent = text;
  }

};


App.setDisplay = function (
  id,
  value
) {

  const element = App.$(id);

  if (element) {
    element.style.display = value;
  }

};


/* =========================================================
   TOAST
   ========================================================= */

App.toast = function (
  message,
  type = ""
) {

  const container =
    App.$("toastContainer");

  if (!container) {

    console.log(
      "GasGo:",
      message
    );

    return;
  }


  const toast =
    document.createElement("div");


  toast.className =
    "toast " + type;


  toast.textContent =
    message;


  container.appendChild(
    toast
  );


  setTimeout(() => {

    toast.style.opacity = "0";

    toast.style.transform =
      "translateY(8px)";

  }, 2600);


  setTimeout(() => {
    toast.remove();
  }, 3100);

};


/* =========================================================
   VEHICLE DATABASE HELPERS
   ========================================================= */

App.getVehicleDB = function () {

  if (
    window.GasGoVehicles &&
    typeof window.GasGoVehicles ===
      "object"
  ) {

    return window.GasGoVehicles;

  }

  return null;

};


App.normalizePowertrain = function (
  value
) {

  const text =
    String(value || "")
      .trim()
      .toLowerCase();


  if (
    text === "ev" ||
    text === "electric" ||
    text.includes("battery electric")
  ) {
    return "Electric";
  }


  if (
    text.includes("plug-in") ||
    text.includes("plug in") ||
    text.includes("phev")
  ) {
    return "Plug-in Hybrid";
  }


  if (
    text.includes("hybrid")
  ) {
    return "Hybrid";
  }


  return "Gasoline";

};


/* =========================================================
   VEHICLE CATALOG ACCESS
   ========================================================= */

App.getVehicleYears = function () {

  const DB =
    App.getVehicleDB();


  if (
    DB &&
    typeof DB.getYears ===
      "function"
  ) {

    try {

      const years =
        DB.getYears();

      if (
        Array.isArray(years) &&
        years.length
      ) {

        return years
          .map(Number)
          .filter(Number.isFinite)
          .sort(
            (a, b) => b - a
          );

      }

    } catch (error) {

      console.warn(
        "GasGo vehicle years error:",
        error
      );

    }

  }


  const years = [];

  for (
    let year = 2027;
    year >= 1996;
    year--
  ) {
    years.push(year);
  }

  return years;

};


App.getVehicleMakes = function (
  year = null
) {

  const DB =
    App.getVehicleDB();


  if (
    DB &&
    typeof DB.getMakes ===
      "function"
  ) {

    try {

      const makes =
        DB.getMakes(year);

      if (
        Array.isArray(makes) &&
        makes.length
      ) {
        return makes;
      }

    } catch (error) {

      console.warn(
        "GasGo vehicle makes error:",
        error
      );

    }

  }


  return Object.keys(
    App.VEHICLES
  );

};


App.getVehicleModels = function (
  year,
  make
) {

  const DB =
    App.getVehicleDB();


  if (
    DB &&
    typeof DB.getModels ===
      "function"
  ) {

    try {

      const models =
        DB.getModels(
          Number(year),
          make
        );

      if (
        Array.isArray(models) &&
        models.length
      ) {
        return models;
      }

    } catch (error) {

      console.warn(
        "GasGo vehicle models error:",
        error
      );

    }

  }


  return (
    App.VEHICLES[make] ||
    ["Other"]
  );

};


App.getVehicleConfigurations =
function (
  year,
  make,
  model
) {

  const DB =
    App.getVehicleDB();


  if (
    !DB ||
    typeof DB.getConfigurations !==
      "function"
  ) {
    return [];
  }


  try {

    const results =
      DB.getConfigurations(
        Number(year),
        make,
        model
      );

    return Array.isArray(results)
      ? results
      : [];

  } catch (error) {

    console.warn(
      "GasGo configuration error:",
      error
    );

    return [];

  }

};


App.getVehicleConfigurationLabel =
function (record) {

  const DB =
    App.getVehicleDB();


  if (
    DB &&
    typeof DB.getConfigurationLabel ===
      "function"
  ) {

    try {

      return String(
        DB.getConfigurationLabel(
          record
        ) || ""
      );

    } catch (error) {

      console.warn(
        "GasGo configuration label error:",
        error
      );

    }

  }


  const pieces = [
    record?.powertrain,
    record?.trim,
    record?.engine,
    record?.drivetrain
  ].filter(Boolean);


  return pieces.join(" • ");

};


/* =========================================================
   VEHICLE LOOKUP
   V5.5.1 compatibility layer
   ========================================================= */

App.lookupVehicleSpecification =
function ({
  year,
  make,
  model,
  configuration = ""
}) {

  const DB =
    App.getVehicleDB();


  if (
    !DB ||
    typeof DB.lookup !==
      "function"
  ) {

    return {
      found: false,
      exact: false,
      requiresConfiguration: false,
      vehicle: null,
      tankLiters: null,
      tankCapacity: null,
      batteryKWh: null,
      batteryCapacity: null
    };

  }


  try {

    const raw =
      DB.lookup({
        year: Number(year),
        make,
        model,
        configuration
      }) || {};


    const vehicle =
      raw.vehicle || null;


    /*
      vehicles.js V3 uses tankLiters.

      Older GasGo code used tankCapacity.

      We normalize both so the rest of the app can
      safely use either name.
    */

    const tankLiters =
      App.firstFinitePositive(
        raw.tankLiters,
        raw.tankCapacity,
        raw.tankCapacityLiters,
        vehicle?.tankLiters,
        vehicle?.tankCapacity,
        vehicle?.tankCapacityLiters
      );


    /*
      Same compatibility layer for EV batteries.
    */

    const batteryKWh =
      App.firstFinitePositive(
        raw.batteryKWh,
        raw.batteryCapacity,
        vehicle?.batteryKWh,
        vehicle?.batteryCapacity
      );


    return {

      ...raw,

      vehicle,

      found:
        raw.found === true ||
        Boolean(vehicle),

      exact:
        raw.exact === true,

      requiresConfiguration:
        raw.requiresConfiguration ===
        true,

      powertrain:
        raw.powertrain ||
        vehicle?.powertrain ||
        null,

      tankLiters,

      tankCapacity:
        tankLiters,

      batteryKWh,

      batteryCapacity:
        batteryKWh,

      verified:
        raw.verified === true ||
        vehicle?.verified === true

    };

  } catch (error) {

    console.warn(
      "GasGo vehicle lookup error:",
      error
    );


    return {
      found: false,
      exact: false,
      requiresConfiguration: false,
      vehicle: null,
      tankLiters: null,
      tankCapacity: null,
      batteryKWh: null,
      batteryCapacity: null
    };

  }

};


/* =========================================================
   POPULATE YEAR
   ========================================================= */

App.populateYearSelect = function (
  select,
  selectedYear = null
) {

  if (!select) {
    return;
  }


  const years =
    App.getVehicleYears();


  select.innerHTML = "";


  years.forEach(year => {

    const option =
      document.createElement(
        "option"
      );

    option.value =
      String(year);

    option.textContent =
      String(year);

    select.appendChild(
      option
    );

  });


  if (
    selectedYear &&
    years.includes(
      Number(selectedYear)
    )
  ) {

    select.value =
      String(selectedYear);

  }

};


/* =========================================================
   POPULATE MAKE
   ========================================================= */

App.populateMakeSelect = function (
  select,
  year = null,
  selectedMake = null
) {

  if (!select) {
    return;
  }


  const makes =
    App.getVehicleMakes(year);


  select.innerHTML = "";


  makes.forEach(make => {

    const option =
      document.createElement(
        "option"
      );

    option.value = make;
    option.textContent = make;

    select.appendChild(
      option
    );

  });


  if (
    selectedMake &&
    makes.includes(
      selectedMake
    )
  ) {
    select.value =
      selectedMake;
  }

};


/* =========================================================
   POPULATE MODEL
   ========================================================= */

App.populateModelSelect = function (
  year,
  make,
  select,
  selectedModel = null
) {

  if (!select) {
    return;
  }


  const models =
    App.getVehicleModels(
      year,
      make
    );


  select.innerHTML = "";


  models.forEach(model => {

    const option =
      document.createElement(
        "option"
      );

    option.value = model;
    option.textContent = model;

    select.appendChild(
      option
    );

  });


  if (
    selectedModel &&
    models.includes(
      selectedModel
    )
  ) {

    select.value =
      selectedModel;

  }

};


/* =========================================================
   POPULATE CONFIGURATION
   ========================================================= */

App.populateConfigurationSelect =
function (
  select,
  configurations,
  selectedConfiguration = null
) {

  if (!select) {
    return;
  }


  select.innerHTML = "";


  if (
    !Array.isArray(
      configurations
    ) ||
    !configurations.length
  ) {
    return;
  }


  if (
    configurations.length > 1
  ) {

    const placeholder =
      document.createElement(
        "option"
      );

    placeholder.value = "";

    placeholder.textContent =
      "Select configuration";

    select.appendChild(
      placeholder
    );

  }


  configurations.forEach(
    record => {

      const label =
        App.getVehicleConfigurationLabel(
          record
        );


      const option =
        document.createElement(
          "option"
        );

      option.value = label;
      option.textContent = label;

      select.appendChild(
        option
      );

    }
  );


  if (selectedConfiguration) {

    const exists =
      Array.from(
        select.options
      ).some(
        option =>
          option.value ===
          selectedConfiguration
      );


    if (exists) {

      select.value =
        selectedConfiguration;

    }

  }


  if (
    configurations.length === 1
  ) {

    select.value =
      App.getVehicleConfigurationLabel(
        configurations[0]
      );

  }

};


/* =========================================================
   TANK SLIDER
   ========================================================= */

App.setTankSliderValue = function (
  element,
  liters
) {

  if (!element) {
    return;
  }


  const capacity =
    Number(liters);


  if (
    !Number.isFinite(capacity) ||
    capacity <= 0
  ) {
    return;
  }


  if (
    capacity >
    Number(element.max || 120)
  ) {

    element.max =
      String(
        Math.ceil(capacity)
      );

  }


  if (
    capacity <
    Number(element.min || 0)
  ) {

    element.min =
      String(
        Math.floor(capacity)
      );

  }


  element.value =
    String(
      Number(
        capacity.toFixed(1)
      )
    );

};


/* =========================================================
   VEHICLE DATABASE STATUS
   ========================================================= */

App.setVehicleSpecStatus = function (
  prefix,
  message,
  type = ""
) {

  const status =
    App.$(
      prefix + "TankStatus"
    );


  if (!status) {
    return;
  }


  status.textContent =
    message;


  status.dataset.status =
    type;


  status.classList.remove(
    "detected",
    "verified",
    "manual",
    "warning",
    "select"
  );


  if (
    type === "verified"
  ) {

    status.classList.add(
      "verified",
      "detected"
    );

  } else if (
    [
      "detected",
      "manual",
      "warning",
      "select"
    ].includes(type)
  ) {

    status.classList.add(type);

  }

};


/* =========================================================
   ONBOARDING
   ========================================================= */

App.shouldShowOnboarding = function () {

  return (
    App.loadStorage(
      App.STORAGE.onboarding,
      false
    ) !== true
  );

};


App.prepareOnboarding = function () {
  const year = App.$("onboardingYear");
  const make = App.$("onboardingMake");
  const model = App.$("onboardingModel");

  App.populateYearSelect(year);

  if (year) {
    year.add(new Option("Select year", ""), 0);
    year.value = "";
  }

  if (make) {
    make.innerHTML = '<option value="">Select make</option>';
  }

  if (model) {
    model.innerHTML = '<option value="">Select model</option>';
  }

  App.updateOnboardingVehicleSpec();
  App.updateOnboardingPowertrain();
  App.updateOnboardingSliderLabels();
};


App.showOnboarding = function () {

  const onboarding =
    App.$("onboarding") ||
    App.$("onboardingModal");


  if (!onboarding) {
    return;
  }


  App.prepareOnboarding();


  onboarding.classList.add(
    "open"
  );

};


/* =========================================================
   ONBOARDING YEAR
   ========================================================= */

App.updateOnboardingYear = function () {

  const year =
    Number(
      App.$(
        "onboardingYear"
      )?.value
    );


  const make =
    App.$(
      "onboardingMake"
    );


  const previousMake =
    make?.value || "";


  App.populateMakeSelect(
    make,
    year,
    previousMake
  );


  App.updateOnboardingModels();

};


/* =========================================================
   ONBOARDING MODELS
   ========================================================= */

App.updateOnboardingModels =
function () {

  const year =
    Number(
      App.$(
        "onboardingYear"
      )?.value
    );


  const make =
    App.$(
      "onboardingMake"
    );


  const model =
    App.$(
      "onboardingModel"
    );


  if (
    !make ||
    !model
  ) {
    return;
  }


  const previousModel =
    model.value;


  App.populateModelSelect(
    year,
    make.value,
    model,
    previousModel
  );


  App.updateOnboardingVehicleSpec();

};


/* =========================================================
   ONBOARDING VEHICLE SPEC
   ========================================================= */

App.updateOnboardingVehicleSpec =
function () {

  const year =
    Number(
      App.$(
        "onboardingYear"
      )?.value
    );


  const make =
    App.$(
      "onboardingMake"
    )?.value;


  const model =
    App.$(
      "onboardingModel"
    )?.value;


  const configurationField =
    App.$(
      "onboardingConfigurationField"
    );


  const configurationSelect =
    App.$(
      "onboardingConfiguration"
    );


  /*
    CRITICAL V5.5.1 FIX:

    Save the current configuration BEFORE rebuilding
    the select.

    Previously selecting a configuration could cause
    this function to rebuild the menu and erase the
    option the driver had just selected.
  */

  const previousConfiguration =
    configurationSelect?.value ||
    "";


  if (
    !year ||
    !make ||
    !model
  ) {

    if (configurationField) {
      configurationField.style.display =
        "none";
    }

    return;

  }


  const configurations =
    App.getVehicleConfigurations(
      year,
      make,
      model
    );


  if (!configurations.length) {

    if (configurationField) {
      configurationField.style.display =
        "none";
    }


    if (configurationSelect) {
      configurationSelect.innerHTML =
        "";
    }


    App.setVehicleSpecStatus(
      "onboarding",
      "Specification unavailable — adjust tank capacity manually.",
      "manual"
    );


    return;

  }


  if (configurationField) {

    configurationField.style.display =
      configurations.length > 1
        ? ""
        : "none";

  }


  App.populateConfigurationSelect(
    configurationSelect,
    configurations,
    previousConfiguration
  );


  if (
    configurations.length > 1 &&
    !configurationSelect?.value
  ) {

    App.setVehicleSpecStatus(
      "onboarding",
      "Select the correct configuration to detect tank capacity.",
      "select"
    );

    return;

  }


  App.applyOnboardingVehicleSpecification();

};


/* =========================================================
   APPLY ONBOARDING SPECIFICATION
   ========================================================= */

App.applyOnboardingVehicleSpecification =
function () {

  const year =
    Number(
      App.$(
        "onboardingYear"
      )?.value
    );


  const make =
    App.$(
      "onboardingMake"
    )?.value;


  const model =
    App.$(
      "onboardingModel"
    )?.value;


  const configuration =
    App.$(
      "onboardingConfiguration"
    )?.value || "";


  const result =
    App.lookupVehicleSpecification({
      year,
      make,
      model,
      configuration
    });


  if (
    result.requiresConfiguration
  ) {

    App.setVehicleSpecStatus(
      "onboarding",
      "Select the correct configuration to detect tank capacity.",
      "select"
    );

    return;

  }


  if (!result.found) {

    App.setVehicleSpecStatus(
      "onboarding",
      "Specification unavailable — adjust tank capacity manually.",
      "manual"
    );

    return;

  }


  const powertrain =
    App.normalizePowertrain(
      result.powertrain
    );


  const powertrainSelect =
    App.$(
      "onboardingPowertrain"
    );


  if (powertrainSelect) {

    const optionExists =
      Array.from(
        powertrainSelect.options
      ).some(
        option =>
          option.value ===
          powertrain
      );


    if (optionExists) {

      powertrainSelect.value =
        powertrain;

    }

  }


  const tank =
    App.firstFinitePositive(
      result.tankLiters,
      result.tankCapacity
    );


  if (
    powertrain !== "Electric" &&
    tank !== null
  ) {

    App.setTankSliderValue(
      App.$("onboardingTank"),
      tank
    );


    App.setVehicleSpecStatus(
      "onboarding",
      "✓ Vehicle specification detected • " +
      App.number(
        tank,
        1
      ) +
      " L",
      "verified"
    );

  } else if (
    powertrain === "Electric"
  ) {

    const battery =
      App.firstFinitePositive(
        result.batteryKWh,
        result.batteryCapacity
      );


    App.setVehicleSpecStatus(
      "onboarding",
      battery !== null
        ? "✓ Electric vehicle detected • " +
          App.number(
            battery,
            1
          ) +
          " kWh"
        : "✓ Electric vehicle detected.",
      "verified"
    );

  } else {

    App.setVehicleSpecStatus(
      "onboarding",
      "Vehicle detected, but tank capacity is unavailable — adjust manually.",
      "manual"
    );

  }


  App.updateOnboardingPowertrain();

  App.updateOnboardingSliderLabels();

};


/* =========================================================
   ONBOARDING POWERTRAIN
   ========================================================= */

App.updateOnboardingPowertrain =
function () {

  const powertrain =
    App.$(
      "onboardingPowertrain"
    )?.value;


  const tankField =
    App.$(
      "onboardingTankField"
    );


  const levelDescription =
    App.$(
      "onboardingLevelDescription"
    );


  if (
    powertrain === "Electric"
  ) {

    if (tankField) {
      tankField.style.display =
        "none";
    }


    if (levelDescription) {

      levelDescription.textContent =
        "Current battery percentage";

    }

  } else {

    if (tankField) {
      tankField.style.display =
        "";
    }


    if (levelDescription) {

      levelDescription.textContent =
        powertrain ===
          "Plug-in Hybrid"
          ? "Current fuel / energy estimate"
          : "Current fuel percentage";

    }

  }

};


/* =========================================================
   ONBOARDING SLIDER LABELS
   ========================================================= */

App.updateOnboardingSliderLabels =
function () {

  const level =
    App.$(
      "onboardingLevel"
    );


  const levelValue =
    App.$(
      "onboardingLevelValue"
    );


  if (
    level &&
    levelValue
  ) {

    levelValue.textContent =
      level.value + "%";

  }


  const range =
    App.$(
      "onboardingRange"
    );


  const rangeValue =
    App.$(
      "onboardingRangeValue"
    );


  if (
    range &&
    rangeValue
  ) {

    rangeValue.textContent =
      range.value + " mi";

  }


  const tank =
    App.$(
      "onboardingTank"
    );


  const tankValue =
    App.$(
      "onboardingTankValue"
    );


  if (
    tank &&
    tankValue
  ) {

    tankValue.textContent =
      tank.value;

  }

};


/* =========================================================
   MANUAL ONBOARDING TANK
   ========================================================= */

App.onOnboardingTankManualInput =
function () {

  App.updateOnboardingSliderLabels();


  const tank =
    Number(
      App.$(
        "onboardingTank"
      )?.value
    );


  if (
    Number.isFinite(tank)
  ) {

    App.setVehicleSpecStatus(
      "onboarding",
      "Manual capacity • " +
      App.number(
        tank,
        1
      ) +
      " L",
      "manual"
    );

  }

};


/* =========================================================
   FINISH ONBOARDING
   ========================================================= */

App.finishOnboarding = function () {

  const year =
    Number(
      App.$(
        "onboardingYear"
      )?.value
    );


  const make =
    App.$(
      "onboardingMake"
    )?.value;


  const model =
    App.$(
      "onboardingModel"
    )?.value;


  const configuration =
    App.$(
      "onboardingConfiguration"
    )?.value || "";


  const powertrain =
    App.$(
      "onboardingPowertrain"
    )?.value;


  const level =
    Number(
      App.$(
        "onboardingLevel"
      )?.value
    );


  const fullRange =
    Number(
      App.$(
        "onboardingRange"
      )?.value
    );


  const tankCapacity =
    Number(
      App.$(
        "onboardingTank"
      )?.value
    );


  if (
    !year ||
    !make ||
    !model ||
    !powertrain
  ) {

    App.toast(
      "Complete your vehicle setup.",
      "error"
    );

    return;

  }


  const configurations =
    App.getVehicleConfigurations(
      year,
      make,
      model
    );


  if (
    configurations.length > 1 &&
    !configuration
  ) {

    App.toast(
      "Select your vehicle configuration.",
      "error"
    );

    return;

  }


  const specification =
    App.lookupVehicleSpecification({
      year,
      make,
      model,
      configuration
    });


  const batteryCapacity =
    specification.found
      ? App.firstFinitePositive(
          specification.batteryKWh,
          specification.batteryCapacity
        )
      : null;


  App.state.vehicle = {

    year,

    make,

    model,

    configuration,

    powertrain,

    level:
      App.clamp(
        level,
        0,
        100
      ),

    fullRange:
      App.clamp(
        fullRange,
        50,
        650
      ),

    tankCapacity:
      powertrain === "Electric"
        ? null
        : (
            Number.isFinite(
              tankCapacity
            ) &&
            tankCapacity > 0
              ? Number(
                  tankCapacity.toFixed(1)
                )
              : 46
          ),

    batteryCapacity:
      batteryCapacity,

    batteryKWh:
      batteryCapacity,

    capacitySource:
      specification.found
        ? "vehicle-database"
        : "manual"

  };


  App.saveStorage(
    App.STORAGE.vehicle,
    App.state.vehicle
  );


  App.saveStorage(
    App.STORAGE.onboarding,
    true
  );


  const onboarding =
    App.$("onboarding") ||
    App.$("onboardingModal");


  onboarding?.classList.remove(
    "open"
  );


  App.refreshVehicleUI();

  App.syncEnergyFilterToVehicle();

  App.applyStationFilters();


  App.toast(
    "Vehicle added. Welcome to GasGo 🚗",
    "success"
  );

};


/* =========================================================
   VEHICLE HELPERS
   ========================================================= */

App.isElectricVehicle = function () {

  return (
    App.state.vehicle?.powertrain ===
    "Electric"
  );

};


App.getVehicleEnergyMode = function () {

  const type =
    String(
      App.state.vehicle?.powertrain ||
      ""
    ).toLowerCase();


  if (
    type === "electric"
  ) {
    return "ev";
  }


  if (
    type.includes("plug-in") ||
    type.includes("phev")
  ) {
    return "both";
  }


  return "fuel";

};


App.getVehicleRange = function () {

  const vehicle =
    App.state.vehicle;


  if (!vehicle) {
    return 0;
  }


  if (
    window.GasGoData &&
    typeof GasGoData.getEstimatedVehicleRange ===
      "function"
  ) {

    const result =
      Number(
        GasGoData.getEstimatedVehicleRange(
          vehicle
        )
      );


    if (
      Number.isFinite(result)
    ) {
      return result;
    }

  }


  return (
    Number(
      vehicle.fullRange || 0
    ) *
    Number(
      vehicle.level || 0
    ) /
    100
  );

};


/* =========================================================
   LOCAL DATA
   ========================================================= */

App.loadLocalData = function () {

  const savedVehicle =
    App.loadStorage(
      App.STORAGE.vehicle,
      null
    );


  if (
    savedVehicle &&
    typeof savedVehicle ===
      "object"
  ) {

    App.state.vehicle = {
      ...App.DEFAULT_VEHICLE,
      ...savedVehicle
    };

  } else {

    App.state.vehicle = {
      ...App.DEFAULT_VEHICLE
    };

  }


  /*
    Keep both EV battery property names synchronized.
  */

  const savedBattery =
    App.firstFinitePositive(
      App.state.vehicle.batteryKWh,
      App.state.vehicle.batteryCapacity
    );


  App.state.vehicle.batteryCapacity =
    savedBattery;

  App.state.vehicle.batteryKWh =
    savedBattery;


  if (
    App.state.vehicle.powertrain ===
    "Electric"
  ) {

    App.state.vehicle.tankCapacity =
      null;

  }


  const rewards =
    App.loadStorage(
      App.STORAGE.rewards,
      null
    );


  App.state.rewards =
    rewards &&
    typeof rewards === "object"
      ? rewards
      : JSON.parse(
          JSON.stringify(
            App.DEFAULT_REWARDS
          )
        );


  const logs =
    App.loadStorage(
      App.STORAGE.fuelLogs,
      []
    );


  App.state.fuelLogs =
    Array.isArray(logs)
      ? logs
      : [];


  const favorites =
    App.loadStorage(
      App.STORAGE.favorites,
      []
    );


  App.state.favorites =
    Array.isArray(favorites)
      ? favorites
      : [];

};


/* =========================================================
   VEHICLE ENERGY UI
   ========================================================= */

App.syncEnergyFilterToVehicle =
function () {

  const mode =
    App.getVehicleEnergyMode();


  if (
    mode === "ev"
  ) {

    App.state.selectedKind =
      "ev";

  } else if (
    mode === "both"
  ) {

    App.state.selectedKind =
      "all";

  } else {

    App.state.selectedKind =
      "fuel";

  }


  App.$all(
    "[data-kind]"
  ).forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.kind ===
        App.state.selectedKind
    );

  });


  App.updateEnergyFilterUI();

};


App.updateEnergyFilterUI =
function () {

  const fuelFilters =
    App.$(
      "fuelTypeFilters"
    );


  const brandFilters =
    App.$(
      "brandFilters"
    );


  if (
    App.state.selectedKind ===
    "ev"
  ) {

    if (fuelFilters) {
      fuelFilters.style.display =
        "none";
    }


    if (brandFilters) {
      brandFilters.style.display =
        "none";
    }

  } else {

    if (fuelFilters) {
      fuelFilters.style.display =
        "";
    }


    if (brandFilters) {
      brandFilters.style.display =
        "";
    }

  }

};


/* =========================================================
   HOME
   ========================================================= */

App.renderHomeVehicle = function () {

  const vehicle =
    App.state.vehicle;


  if (!vehicle) {
    return;
  }


  const range =
    App.getVehicleRange();


  const homeRange =
    App.$(
      "homeRange"
    );


  if (homeRange) {

    homeRange.innerHTML =
      Math.round(range) +
      " <small>mi</small>";

  }


  App.setText(
    "homeLevel",
    Math.round(
      Number(
        vehicle.level
      )
    ) + "%"
  );


  App.setText(
    "homeFuelLabel",
    vehicle.powertrain ===
      "Electric"
      ? "Battery"
      : "Fuel"
  );


  App.setText(
    "homeVehicleName",
    vehicle.year +
    " " +
    vehicle.make +
    " " +
    vehicle.model
  );


  const bar =
    App.$(
      "homeLevelBar"
    );


  if (bar) {

    bar.style.width =
      App.clamp(
        vehicle.level,
        0,
        100
      ) + "%";

  }


  const planSubtitle =
    App.$(
      "planMyStopSubtitle"
    );


  const planQuestion =
    App.$(
      "planMyStopQuestion"
    );


  const amountButtons =
    App.$(
      "planAmountButtons"
    );


  if (
    vehicle.powertrain ===
    "Electric"
  ) {

    if (planSubtitle) {

      planSubtitle.textContent =
        "Smart charging planner";

    }


    if (planQuestion) {

      planQuestion.textContent =
        "FIND A CHARGER";

    }


    if (amountButtons) {

      amountButtons.style.display =
        "none";

    }

  } else {

    if (planSubtitle) {

      planSubtitle.textContent =
        "Smart fuel planner";

    }


    if (planQuestion) {

      planQuestion.textContent =
        "HOW MUCH ARE YOU ADDING?";

    }


    if (amountButtons) {

      amountButtons.style.display =
        "";

    }

  }

};


/* =========================================================
   NAVIGATION
   ========================================================= */

App.showScreen = function (
  screenName
) {

  App.state.screen =
    screenName;


  App.$all(
    ".screen"
  ).forEach(screen => {

    screen.classList.toggle(
      "active",
      screen.id ===
        "screen-" +
        screenName
    );

  });


  App.$all(
    ".nav"
  ).forEach(nav => {

    nav.classList.toggle(
      "active",
      nav.dataset.screen ===
        screenName
    );

  });


  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });


  if (
    screenName ===
    "stations"
  ) {

    App.initializeMap();


    setTimeout(() => {

      App.state.map
        ?.invalidateSize(true);

    }, 120);

  }


  if (
    screenName ===
    "dashboard"
  ) {
    App.renderDashboard();
  }


  if (
    screenName ===
    "rewards"
  ) {
    App.renderRewards();
  }


  if (
    screenName ===
    "car"
  ) {
    App.renderVehicle();
  }

};


/* =========================================================
   STATION STATUS
   ========================================================= */

App.setStationStatus = function (
  text
) {

  App.setText(
    "stationStatus",
    text
  );

};


/* =========================================================
   LOAD FUEL + EV
   ========================================================= */

App.loadStations = async function () {

  if (
    App.state.stationsLoading
  ) {
    return;
  }


  App.state.stationsLoading =
    true;


  App.setStationStatus(
    "Loading mapped fuel & EV locations…"
  );


  try {

    if (
      !window.GasGoData
    ) {

      throw new Error(
        "stations.js missing"
      );

    }


    let result = null;


    if (
      typeof GasGoData.fetchStations ===
        "function"
    ) {

      result =
        await GasGoData.fetchStations();

    } else if (
      typeof GasGoData.loadStations ===
        "function"
    ) {

      result =
        await GasGoData.loadStations();

    } else if (
      typeof GasGoData.getStations ===
        "function"
    ) {

      result =
        await GasGoData.getStations();

    }


    if (
      Array.isArray(result)
    ) {

      App.state.stations =
        result;

      App.state.stationSource =
        "mapped";

      App.state.usingFallback =
        false;

    } else {

      App.state.stations =
        Array.isArray(
          result?.stations
        )
          ? result.stations
          : [];


      App.state.stationSource =
        result?.source || "";


      App.state.usingFallback =
        Boolean(
          result?.fallback
        );

    }


    App.state.stationsLoaded =
      true;


    const fuelCount =
      App.state.stations.filter(
        station =>
          station.type ===
          "fuel"
      ).length;


    const evCount =
      App.state.stations.filter(
        station =>
          station.type ===
          "ev"
      ).length;


    if (
      App.state.usingFallback
    ) {

      App.setStationStatus(
        fuelCount +
        " demo fuel stops • " +
        evCount +
        " demo EV chargers"
      );

    } else {

      App.setStationStatus(
        fuelCount +
        " mapped fuel locations • " +
        evCount +
        " mapped EV chargers"
      );

    }


    App.applyStationFilters();

    App.updateSmartStop();

    App.renderPlanMyStop();

    App.renderPriceReference();

  } catch (error) {

    console.error(
      "GasGo station error:",
      error
    );


    if (
      window.GasGoData &&
      typeof GasGoData.getFallbackStations ===
        "function"
    ) {

      App.state.stations =
        GasGoData.getFallbackStations();


      App.state.stationsLoaded =
        true;


      App.state.usingFallback =
        true;


      App.applyStationFilters();


      App.setStationStatus(
        "Live map data unavailable. Showing GasGo demo locations."
      );

    } else {

      App.setStationStatus(
        "Unable to load mapped locations."
      );

    }

  } finally {

    App.state.stationsLoading =
      false;


    const loader =
      App.$(
        "mapLoader"
      );


    if (
      loader &&
      App.state.mapInitialized
    ) {

      loader.style.display =
        "none";

    }

  }

};


/* =========================================================
   MAP
   ========================================================= */

App.initializeMap = function () {

  if (
    App.state.mapInitialized
  ) {

    App.state.map
      ?.invalidateSize(true);

    return;

  }


  const mapElement =
    App.$("map");


  if (
    !mapElement ||
    typeof L ===
      "undefined"
  ) {
    return;
  }


  const center =
    GasGoData.PR_CENTER || {
      lat: 18.2208,
      lon: -66.5901,
      zoom: 9
    };


  App.state.map =
    L.map(
      "map",
      {
        zoomControl: true,
        preferCanvas: true
      }
    ).setView(
      [
        center.lat,
        center.lon
      ],
      center.zoom
    );


  App.state.markerLayer =
    L.layerGroup()
      .addTo(
        App.state.map
      );


  const tiles =
    L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,

        attribution:
          "&copy; OpenStreetMap contributors"
      }
    );


  tiles.addTo(
    App.state.map
  );


  const hideLoader =
    function () {

      const loader =
        App.$(
          "mapLoader"
        );


      if (loader) {
        loader.style.display =
          "none";
      }

    };


  tiles.once(
    "load",
    hideLoader
  );


  tiles.once(
    "tileerror",
    hideLoader
  );


  setTimeout(
    hideLoader,
    1400
  );


  App.state.mapInitialized =
    true;


  setTimeout(() => {

    App.state.map
      ?.invalidateSize(true);

  }, 100);


  if (
    App.state.stationsLoaded
  ) {

    App.renderMapStations();

  } else {

    App.loadStations();

  }

};


/* =========================================================
   MAP POPUP
   ========================================================= */

App.stationPopupHTML = function (
  station
) {

  if (!station) {
    return "";
  }


  if (
    station.type ===
    "ev"
  ) {

    const ev =
      station.ev || {};


    const sockets =
      Array.isArray(
        ev.sockets
      )
        ? ev.sockets.join(", ")
        : ev.sockets ||
          "Not listed";


    return `
      <div>

        <div class="popup-title">
          ⚡ ${App.escape(station.name)}
        </div>

        <div class="popup-brand">
          ${App.escape(
            station.brand ||
            "EV Charging"
          )}
        </div>

        <div class="popup-prices">

          <div class="popup-price">
            <span>Connectors</span>
            <strong>
              ${App.escape(sockets)}
            </strong>
          </div>

          <div class="popup-price">
            <span>Power</span>
            <strong>
              ${App.escape(
                ev.power ||
                "Not listed"
              )}
            </strong>
          </div>

          <div class="popup-price">
            <span>Ports</span>
            <strong>
              ${App.escape(
                ev.capacity ||
                "—"
              )}
            </strong>
          </div>

        </div>

        <div class="popup-demo">
          EV information is displayed only when
          provided by map data.
        </div>

      </div>
    `;

  }


  const prices =
    station.prices ||
    (
      typeof GasGoData.getStationPrices ===
        "function"
        ? GasGoData.getStationPrices(
            station
          )
        : {}
    );


  return `
    <div>

      <div class="popup-title">
        ⛽ ${App.escape(station.name)}
      </div>

      <div class="popup-brand">
        ${App.escape(
          station.brand || ""
        )}
      </div>

      <div class="popup-prices">

        <div class="popup-price">
          <span>Regular</span>
          <strong>
            ${App.money(
              prices.regular
            )}
          </strong>
        </div>

        <div class="popup-price">
          <span>Premium</span>
          <strong>
            ${App.money(
              prices.premium
            )}
          </strong>
        </div>

        <div class="popup-price">
          <span>Diesel</span>
          <strong>
            ${App.money(
              prices.diesel
            )}
          </strong>
        </div>

      </div>

      <div class="popup-demo">
        Prototype fuel price estimates
      </div>

    </div>
  `;

};


/* =========================================================
   MAP MARKERS
   ========================================================= */

App.renderMapStations = function () {

  if (
    !App.state.map ||
    !App.state.markerLayer ||
    typeof L === "undefined"
  ) {

    App.renderStationList();

    return;

  }


  App.state.markerLayer
    .clearLayers();


  App.state.markers.clear();


  App.state.filteredStations
    .forEach(station => {

      const selected =
        String(
          App.state.selectedStation?.id
        ) ===
        String(station.id);


      const marker =
        L.circleMarker(
          [
            Number(station.lat),
            Number(station.lon)
          ],
          {
            radius:
              selected
                ? 10
                : 7,

            weight:
              selected
                ? 4
                : 2,

            opacity: 1,
            fillOpacity: 0.9
          }
        );


      marker.bindTooltip(
        station.type ===
          "ev"
          ? "⚡"
          : "⛽",
        {
          permanent: true,
          direction: "center",
          className:
            "gasgo-map-symbol"
        }
      );


      marker.bindPopup(
        App.stationPopupHTML(
          station
        )
      );


      marker.on(
        "click",
        () => {

          App.state.selectedStation =
            station;

          App.renderStationSheet();

        }
      );


      marker.addTo(
        App.state.markerLayer
      );


      App.state.markers.set(
        String(station.id),
        marker
      );

    });


  App.renderStationList();

};


/* =========================================================
   FILTERS
   ========================================================= */

App.applyStationFilters = function () {

  if (
    !window.GasGoData
  ) {
    return;
  }


  let stations = [
    ...App.state.stations
  ];


  if (
    typeof GasGoData.searchStations ===
      "function"
  ) {

    stations =
      GasGoData.searchStations(
        stations,
        App.state.searchQuery
      );

  } else if (
    App.state.searchQuery
  ) {

    const query =
      String(
        App.state.searchQuery
      ).toLowerCase();


    stations =
      stations.filter(
        station => {

          const haystack = [
            station.name,
            station.brand,
            station.municipality
          ]
            .join(" ")
            .toLowerCase();


          return haystack.includes(
            query
          );

        }
      );

  }


  if (
    App.state.selectedKind !==
    "all"
  ) {

    stations =
      stations.filter(
        station =>
          station.type ===
          App.state.selectedKind
      );

  }


  if (
    App.state.selectedBrand !==
    "all"
  ) {

    stations =
      stations.filter(
        station =>
          String(
            station.brand || ""
          ).toLowerCase() ===
          String(
            App.state.selectedBrand
          ).toLowerCase()
      );

  }


  if (
    App.state.sortMode ===
      "closest" &&
    App.state.userLocation &&
    typeof GasGoData.sortClosest ===
      "function"
  ) {

    stations =
      GasGoData.sortClosest(
        stations,
        App.state.userLocation
      );

  } else if (
    App.state.sortMode ===
    "cheap"
  ) {

    const fuel =
      stations.filter(
        station =>
          station.type ===
          "fuel"
      );


    const ev =
      stations.filter(
        station =>
          station.type ===
          "ev"
      );


    const sortedFuel =
      typeof GasGoData.sortCheapest ===
        "function"
        ? GasGoData.sortCheapest(
            fuel,
            App.state.selectedFuel
          )
        : fuel;


    stations = [
      ...sortedFuel,
      ...ev
    ];

  } else {

    const fuel =
      stations.filter(
        station =>
          station.type ===
          "fuel"
      );


    const ev =
      stations.filter(
        station =>
          station.type ===
          "ev"
      );


    const sortedFuel =
      typeof GasGoData.sortBestValue ===
        "function"
        ? GasGoData.sortBestValue(
            fuel,
            App.state.userLocation,
            App.state.selectedFuel
          )
        : fuel;


    const sortedEV =
      (
        App.state.userLocation &&
        typeof GasGoData.sortClosest ===
          "function"
      )
        ? GasGoData.sortClosest(
            ev,
            App.state.userLocation
          )
        : ev;


    if (
      App.state.selectedKind ===
      "ev"
    ) {

      stations =
        sortedEV;

    } else if (
      App.state.selectedKind ===
      "fuel"
    ) {

      stations =
        sortedFuel;

    } else {

      stations = [
        ...sortedFuel,
        ...sortedEV
      ];

    }

  }


  App.state.filteredStations =
    stations;


  App.renderMapStations();

  App.updateSmartStop();

};


/* =========================================================
   ENERGY FILTER
   ========================================================= */

App.setEnergyFilter = function (
  kind,
  button
) {

  App.state.selectedKind =
    kind;


  App.$all(
    "[data-kind]"
  ).forEach(item => {

    item.classList.toggle(
      "active",
      item === button
    );

  });


  if (
    kind === "ev"
  ) {

    App.state.selectedBrand =
      "all";


    App.$all(
      "[data-brand-filter]"
    ).forEach(
      (item, index) => {

        item.classList.toggle(
          "active",
          index === 0
        );

      }
    );

  }


  App.updateEnergyFilterUI();

  App.applyStationFilters();

};


/* =========================================================
   FUEL TYPE
   ========================================================= */

App.setFuelType = function (
  fuel,
  button
) {

  App.state.selectedFuel =
    fuel;


  App.$all(
    "[data-fuel]"
  ).forEach(item => {

    item.classList.toggle(
      "active",
      item === button
    );

  });


  App.applyStationFilters();

  App.renderPlanMyStop();

};


/* =========================================================
   BRAND
   ========================================================= */

App.setBrandFilter = function (
  brand,
  button
) {

  App.state.selectedBrand =
    brand;


  App.$all(
    "[data-brand-filter]"
  ).forEach(item => {

    item.classList.toggle(
      "active",
      item === button
    );

  });


  App.applyStationFilters();

};


/* =========================================================
   SORT
   ========================================================= */

App.setSortMode = function (
  mode,
  button
) {

  if (
    mode === "closest" &&
    !App.state.userLocation
  ) {

    App.toast(
      "Share your location to sort by closest.",
      "error"
    );


    App.requestLocation();

    return;

  }


  App.state.sortMode =
    mode;


  App.$all(
    "[data-sort]"
  ).forEach(item => {

    item.classList.toggle(
      "active",
      item === button
    );

  });


  App.applyStationFilters();

};


/* =========================================================
   SEARCH
   ========================================================= */

App.searchStations = function (
  value
) {

  App.state.searchQuery =
    String(value || "");


  App.applyStationFilters();

};


App.clearStationSearch = function () {

  const input =
    App.$(
      "stationSearch"
    );


  if (input) {
    input.value = "";
  }


  App.state.searchQuery =
    "";


  App.applyStationFilters();

};


/* =========================================================
   DISTANCE HELPERS
   ========================================================= */

App.getStationDistance = function (
  station
) {

  if (
    !station ||
    !App.state.userLocation ||
    typeof GasGoData.distanceMiles !==
      "function"
  ) {
    return null;
  }


  return GasGoData.distanceMiles(
    App.state.userLocation.lat,
    App.state.userLocation.lon,
    station.lat,
    station.lon
  );

};


App.formatDistance = function (
  distance
) {

  if (
    !Number.isFinite(
      Number(distance)
    )
  ) {
    return "—";
  }


  if (
    typeof GasGoData.formatDistance ===
      "function"
  ) {

    return GasGoData.formatDistance(
      distance
    );

  }


  return Number(
    distance
  ).toFixed(1) + " mi";

};


/* =========================================================
   END PART 1/2

   PART 2 begins with:
   App.renderStationList = function () {
   ========================================================= */
/* =========================================================
   STATION LIST
   ========================================================= */

App.renderStationList = function () {

  const container =
    App.$("stationList");


  if (!container) {
    return;
  }


  const stations =
    App.state.filteredStations
      .slice(0, 100);


  if (!stations.length) {

    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📍</div>
        <strong>No locations found</strong>
        Try changing your filters or search.
      </div>
    `;

    return;

  }


  container.innerHTML =
    stations.map(station => {

      const distance =
        App.getStationDistance(
          station
        );


      const distanceText =
        App.formatDistance(
          distance
        );


      if (
        station.type === "ev"
      ) {

        const ev =
          station.ev || {};


        const power =
          ev.power ||
          "Power not listed";


        const sockets =
          Array.isArray(
            ev.sockets
          )
            ? ev.sockets.join(", ")
            : ev.sockets ||
              "Connectors not listed";


        return `
          <article
            class="card station-list-item"
            onclick="GasGoApp.selectStationById('${App.escape(station.id)}')"
          >

            <div class="station-list-main">

              <div class="station-list-icon">
                ⚡
              </div>

              <div class="station-list-info">

                <strong>
                  ${App.escape(station.name)}
                </strong>

                <div class="muted">
                  ${App.escape(
                    station.brand ||
                    "EV Charging"
                  )}
                </div>

                <div class="muted">
                  ${App.escape(power)}
                  •
                  ${App.escape(sockets)}
                </div>

              </div>

            </div>

            <div class="station-list-side">

              <strong>
                ${App.escape(distanceText)}
              </strong>

              <span class="badge">
                EV
              </span>

            </div>

          </article>
        `;

      }


      const prices =
        station.prices ||
        (
          typeof GasGoData.getStationPrices ===
            "function"
            ? GasGoData.getStationPrices(
                station
              )
            : {}
        );


      const price =
        Number(
          prices[
            App.state.selectedFuel
          ]
        );


      return `
        <article
          class="card station-list-item"
          onclick="GasGoApp.selectStationById('${App.escape(station.id)}')"
        >

          <div class="station-list-main">

            <div class="station-list-icon">
              ⛽
            </div>

            <div class="station-list-info">

              <strong>
                ${App.escape(station.name)}
              </strong>

              <div class="muted">
                ${App.escape(
                  station.brand ||
                  "Fuel Station"
                )}
              </div>

              <div class="muted">
                ${App.escape(distanceText)}
              </div>

            </div>

          </div>

          <div class="station-list-side">

            <strong>
              ${
                Number.isFinite(price)
                  ? App.money(price)
                  : "—"
              }
            </strong>

            <span class="muted">
              /L
            </span>

          </div>

        </article>
      `;

    }).join("");

};


/* =========================================================
   SELECT STATION
   ========================================================= */

App.selectStationById = function (
  stationId
) {

  const station =
    App.state.stations.find(
      item =>
        String(item.id) ===
        String(stationId)
    );


  if (!station) {
    return;
  }


  App.selectStation(
    station,
    true
  );

};


App.selectStation = function (
  station,
  focusMap = false
) {

  if (!station) {
    return;
  }


  App.state.selectedStation =
    station;


  App.renderStationSheet();


  if (
    focusMap &&
    App.state.map
  ) {

    const lat =
      Number(station.lat);

    const lon =
      Number(station.lon);


    if (
      Number.isFinite(lat) &&
      Number.isFinite(lon)
    ) {

      App.state.map.setView(
        [lat, lon],
        Math.max(
          App.state.map.getZoom(),
          14
        ),
        {
          animate: true
        }
      );

    }


    const marker =
      App.state.markers.get(
        String(station.id)
      );


    if (marker) {

      setTimeout(() => {

        try {
          marker.openPopup();
        } catch (error) {
          console.warn(
            "GasGo popup error:",
            error
          );
        }

      }, 100);

    }

  }


  App.renderMapStations();

};


/* =========================================================
   STATION SHEET
   ========================================================= */

App.renderStationSheet = function () {

  const sheet =
    App.$("stationSheet");


  if (!sheet) {
    return;
  }


  const station =
    App.state.selectedStation;


  if (!station) {

    sheet.innerHTML = `
      <div class="muted">
        Select a station or charger to view details.
      </div>
    `;

    return;

  }


  const distance =
    App.getStationDistance(
      station
    );


  const distanceText =
    App.formatDistance(
      distance
    );


  if (
    station.type === "ev"
  ) {

    const ev =
      station.ev || {};


    const sockets =
      Array.isArray(
        ev.sockets
      )
        ? ev.sockets.join(", ")
        : ev.sockets ||
          "Not listed";


    sheet.innerHTML = `
      <div class="station-sheet-head">

        <div>

          <div class="eyebrow">
            EV CHARGER
          </div>

          <h3>
            ⚡ ${App.escape(station.name)}
          </h3>

          <div class="muted">
            ${App.escape(
              station.brand ||
              "EV Charging"
            )}
            ${
              distance !== null
                ? " • " +
                  App.escape(
                    distanceText
                  )
                : ""
            }
          </div>

        </div>

      </div>

      <div class="station-sheet-grid">

        <div class="station-sheet-stat">
          <span>Connectors</span>
          <strong>
            ${App.escape(sockets)}
          </strong>
        </div>

        <div class="station-sheet-stat">
          <span>Power</span>
          <strong>
            ${App.escape(
              ev.power ||
              "Not listed"
            )}
          </strong>
        </div>

        <div class="station-sheet-stat">
          <span>Ports</span>
          <strong>
            ${App.escape(
              ev.capacity ||
              "—"
            )}
          </strong>
        </div>

      </div>

      <div class="notice mt-12">
        Charging availability and pricing may not be
        available in OpenStreetMap data.
      </div>

      <div class="button-row mt-12">

        <button
          class="secondary"
          onclick="GasGoApp.runCanIMakeIt()"
        >
          CAN I MAKE IT?
        </button>

        <button
          class="primary"
          onclick="GasGoApp.openDirections()"
        >
          DIRECTIONS
        </button>

      </div>
    `;


    return;

  }


  const prices =
    station.prices ||
    (
      typeof GasGoData.getStationPrices ===
        "function"
        ? GasGoData.getStationPrices(
            station
          )
        : {}
    );


  sheet.innerHTML = `
    <div class="station-sheet-head">

      <div>

        <div class="eyebrow">
          FUEL STATION
        </div>

        <h3>
          ⛽ ${App.escape(station.name)}
        </h3>

        <div class="muted">
          ${App.escape(
            station.brand ||
            "Fuel Station"
          )}
          ${
            distance !== null
              ? " • " +
                App.escape(
                  distanceText
                )
              : ""
          }
        </div>

      </div>

    </div>

    <div class="price-grid mt-12">

      <div class="price-box">
        <span>Regular</span>
        <b>
          ${App.money(
            prices.regular
          )}
        </b>
        <span>per L</span>
      </div>

      <div class="price-box">
        <span>Premium</span>
        <b>
          ${App.money(
            prices.premium
          )}
        </b>
        <span>per L</span>
      </div>

      <div class="price-box">
        <span>Diesel</span>
        <b>
          ${App.money(
            prices.diesel
          )}
        </b>
        <span>per L</span>
      </div>

    </div>

    <div class="notice mt-12">
      Prototype fuel prices are estimates for the GasGo demo.
    </div>

    <div class="button-row mt-12">

      <button
        class="secondary"
        onclick="GasGoApp.runCanIMakeIt()"
      >
        CAN I MAKE IT?
      </button>

      <button
        class="primary"
        onclick="GasGoApp.openDirections()"
      >
        DIRECTIONS
      </button>

    </div>

    <button
      class="secondary full-button mt-8"
      onclick="GasGoApp.openFuelLogModal()"
    >
      + LOG FILL-UP
    </button>
  `;

};


/* =========================================================
   LOCATION
   ========================================================= */

App.requestLocation = function () {

  if (
    !navigator.geolocation
  ) {

    App.toast(
      "Location is not supported on this device.",
      "error"
    );

    return;

  }


  App.toast(
    "Requesting your location…"
  );


  navigator.geolocation.getCurrentPosition(

    position => {

      App.state.userLocation = {
        lat:
          position.coords.latitude,

        lon:
          position.coords.longitude
      };


      App.state.location =
        App.state.userLocation;


      App.updateUserMarker();

      App.applyStationFilters();

      App.updateSmartStop();

      App.renderPlanMyStop();


      App.toast(
        "Location updated 📍",
        "success"
      );

    },

    error => {

      console.warn(
        "GasGo location error:",
        error
      );


      App.toast(
        "Location permission was not available.",
        "error"
      );

    },

    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000
    }

  );

};


App.updateUserMarker = function () {

  if (
    !App.state.map ||
    !App.state.userLocation ||
    typeof L === "undefined"
  ) {
    return;
  }


  const lat =
    App.state.userLocation.lat;

  const lon =
    App.state.userLocation.lon;


  if (
    App.state.userMarker
  ) {

    App.state.userMarker.setLatLng(
      [lat, lon]
    );

  } else {

    App.state.userMarker =
      L.circleMarker(
        [lat, lon],
        {
          radius: 8,
          weight: 4,
          fillOpacity: 1
        }
      )
      .bindTooltip(
        "YOU",
        {
          permanent: false
        }
      )
      .addTo(
        App.state.map
      );

  }


  App.state.map.setView(
    [lat, lon],
    Math.max(
      App.state.map.getZoom(),
      12
    )
  );

};


/* =========================================================
   DIRECTIONS
   ========================================================= */

App.openDirections = function () {

  const station =
    App.state.selectedStation;


  if (!station) {

    App.toast(
      "Select a location first.",
      "error"
    );

    return;

  }


  let url = "";


  if (
    window.GasGoData &&
    typeof GasGoData.getGoogleMapsURL ===
      "function"
  ) {

    url =
      GasGoData.getGoogleMapsURL(
        station
      );

  }


  if (!url) {

    url =
      "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent(
        station.lat +
        "," +
        station.lon
      );

  }


  window.open(
    url,
    "_blank",
    "noopener,noreferrer"
  );

};


/* =========================================================
   CAN I MAKE IT?
   ========================================================= */

App.runCanIMakeIt = function () {

  const station =
    App.state.selectedStation;


  if (!station) {

    App.toast(
      "Select a station or charger first.",
      "error"
    );

    return;

  }


  App.renderCanIMakeIt(
    station
  );

};


App.renderCanIMakeIt = function (
  station
) {

  const container =
    App.$(
      "rangeResult"
    );


  if (!container) {

    const distance =
      App.getStationDistance(
        station
      );


    if (
      distance === null
    ) {

      App.toast(
        "Share your location to estimate whether you can reach this stop."
      );

      App.requestLocation();

      return;

    }


    const range =
      App.getVehicleRange();


    const safe =
      range >=
      distance * 1.25;


    App.toast(
      safe
        ? "Estimated range looks sufficient."
        : "Your estimated range may be too low for this stop.",
      safe
        ? "success"
        : "error"
    );


    return;

  }


  if (
    !App.state.userLocation
  ) {

    container.innerHTML = `
      <div class="range-result warning">
        <strong>Location required</strong>
        Share your location so GasGo can compare
        your estimated range with the distance
        to this stop.
      </div>
    `;


    App.requestLocation();

    return;

  }


  let result = null;


  if (
    window.GasGoData &&
    typeof GasGoData.canIMakeIt ===
      "function"
  ) {

    result =
      GasGoData.canIMakeIt(
        station,
        App.state.userLocation,
        App.state.vehicle
      );

  }


  const distance =
    result?.distance ??
    App.getStationDistance(
      station
    );


  const range =
    result?.range ??
    App.getVehicleRange();


  let status =
    result?.status;


  if (!status) {

    if (
      range >=
      distance * 1.25
    ) {

      status = "safe";

    } else if (
      range >= distance
    ) {

      status = "warning";

    } else {

      status = "danger";

    }

  }


  const remaining =
    Math.max(
      0,
      Number(range) -
      Number(distance)
    );


  let title = "";
  let message = "";
  let icon = "";


  if (
    status === "safe"
  ) {

    title =
      "You can make it";

    message =
      "Your estimated range provides a safety reserve for this trip.";

    icon = "✓";

  } else if (
    status === "warning"
  ) {

    title =
      "Low range";

    message =
      "You may reach this stop, but your estimated safety reserve is low.";

    icon = "!";

  } else {

    title =
      "Choose a closer stop";

    message =
      "Your estimated range is below the distance to this location.";

    icon = "⚠";

  }


  container.innerHTML = `
    <div class="range-result ${App.escape(status)}">

      <div class="range-result-icon">
        ${icon}
      </div>

      <div>

        <strong>
          ${App.escape(title)}
        </strong>

        <div>
          ${App.escape(message)}
        </div>

        <div class="range-result-grid">

          <div>
            <span>Distance</span>
            <b>
              ${App.escape(
                App.formatDistance(
                  distance
                )
              )}
            </b>
          </div>

          <div>
            <span>Est. range</span>
            <b>
              ${Math.round(range)} mi
            </b>
          </div>

          <div>
            <span>Est. remaining</span>
            <b>
              ${remaining.toFixed(1)} mi
            </b>
          </div>

        </div>

        <div class="muted mt-8">
          GasGo range is an estimate and is not a guarantee.
          Driving conditions, vehicle condition, speed,
          weather and other factors can affect actual range.
        </div>

      </div>

    </div>
  `;

};


/* =========================================================
   SMART STOP
   ========================================================= */

App.updateSmartStop = function () {

  if (
    !App.state.stations.length ||
    !window.GasGoData
  ) {

    App.state.smartStop =
      null;

    App.renderSmartStop();

    return;

  }


  let result = null;


  if (
    typeof GasGoData.getSmartStop ===
      "function"
  ) {

    result =
      GasGoData.getSmartStop(
        App.state.stations,
        App.state.userLocation,
        App.state.vehicle,
        App.state.selectedFuel
      );

  }


  if (
    result?.station
  ) {

    App.state.smartStop =
      result;

  } else {

    let compatible =
      App.state.stations.filter(
        station => {

          const mode =
            App.getVehicleEnergyMode();


          if (
            mode === "ev"
          ) {

            return (
              station.type ===
              "ev"
            );

          }


          if (
            mode === "both"
          ) {

            return true;

          }


          return (
            station.type ===
            "fuel"
          );

        }
      );


    if (
      App.state.userLocation &&
      typeof GasGoData.sortClosest ===
        "function"
    ) {

      compatible =
        GasGoData.sortClosest(
          compatible,
          App.state.userLocation
        );

    }


    App.state.smartStop =
      compatible[0]
        ? {
            station:
              compatible[0]
          }
        : null;

  }


  App.renderSmartStop();

};


/* =========================================================
   SMART STOP CARD
   ========================================================= */

App.renderSmartStop = function () {

  const card =
    App.$(
      "smartStopCard"
    );


  if (!card) {
    return;
  }


  const station =
    App.state.smartStop?.station;


  if (!station) {

    card.innerHTML = `
      <div class="muted">
        Loading your recommended stop…
      </div>
    `;

    return;

  }


  const distance =
    App.formatDistance(
      App.getStationDistance(
        station
      )
    );


  if (
    station.type === "ev"
  ) {

    const ev =
      station.ev || {};


    card.innerHTML = `
      <div class="smart-stop-header">

        <div>

          <div class="eyebrow">
            GASGO SMART STOP
          </div>

          <div class="smart-stop-title">
            ⚡ ${App.escape(station.name)}
          </div>

          <div class="smart-stop-subtitle">
            ${App.escape(
              station.brand ||
              "EV Charging"
            )}
          </div>

        </div>

      </div>

      <div class="smart-stop-grid">

        <div class="smart-stat">
          <span>Distance</span>
          <strong>
            ${App.escape(distance)}
          </strong>
        </div>

        <div class="smart-stat">
          <span>Est. range</span>
          <strong>
            ${Math.round(
              App.getVehicleRange()
            )} mi
          </strong>
        </div>

        <div class="smart-stat">
          <span>Power</span>
          <strong>
            ${App.escape(
              ev.power ||
              "—"
            )}
          </strong>
        </div>

      </div>

      <div class="button-row mt-12">

        <button
          class="secondary"
          onclick="GasGoApp.openSmartStop()"
        >
          VIEW
        </button>

        <button
          class="primary"
          onclick="GasGoApp.goToSmartStop()"
        >
          GO
        </button>

      </div>
    `;


    return;

  }


  const prices =
    station.prices ||
    (
      typeof GasGoData.getStationPrices ===
        "function"
        ? GasGoData.getStationPrices(
            station
          )
        : {}
    );


  const price =
    prices[
      App.state.selectedFuel
    ];


  card.innerHTML = `
    <div class="smart-stop-header">

      <div>

        <div class="eyebrow">
          GASGO SMART STOP
        </div>

        <div class="smart-stop-title">
          ${App.escape(station.name)}
        </div>

        <div class="smart-stop-subtitle">
          ${App.escape(
            station.brand ||
            "Fuel Station"
          )}
        </div>

      </div>

      <div class="smart-stop-price">
        ${App.money(price)}
        <small>/L</small>
      </div>

    </div>

    <div class="smart-stop-grid">

      <div class="smart-stat">
        <span>Distance</span>
        <strong>
          ${App.escape(distance)}
        </strong>
      </div>

      <div class="smart-stat">
        <span>Est. range</span>
        <strong>
          ${Math.round(
            App.getVehicleRange()
          )} mi
        </strong>
      </div>

      <div class="smart-stat">
        <span>Fuel</span>
        <strong>
          ${App.escape(
            App.state.selectedFuel
          )}
        </strong>
      </div>

    </div>

    <div class="button-row mt-12">

      <button
        class="secondary"
        onclick="GasGoApp.openSmartStop()"
      >
        VIEW
      </button>

      <button
        class="primary"
        onclick="GasGoApp.goToSmartStop()"
      >
        GO
      </button>

    </div>
  `;

};


App.openSmartStop = function () {

  const station =
    App.state.smartStop?.station;


  if (!station) {
    return;
  }


  App.showScreen(
    "stations"
  );


  setTimeout(() => {

    App.selectStation(
      station,
      true
    );

  }, 180);

};


App.goToSmartStop = function () {

  const station =
    App.state.smartStop?.station;


  if (!station) {
    return;
  }


  App.state.selectedStation =
    station;


  App.openDirections();

};


/* =========================================================
   PLAN MY STOP
   ========================================================= */

App.planMyStop = function (
  amount,
  button
) {

  App.state.planAmount =
    amount;


  App.$all(
    ".plan-amount"
  ).forEach(item => {

    item.classList.toggle(
      "active",
      item === button
    );

  });


  App.renderPlanMyStop();

};


App.renderPlanMyStop = function () {

  const container =
    App.$(
      "planMyStopResult"
    );


  if (!container) {
    return;
  }


  if (
    !App.state.stations.length
  ) {

    container.innerHTML = `
      <div class="muted">
        Loading locations…
      </div>
    `;

    return;

  }


  const vehicle =
    App.state.vehicle;


  const mode =
    App.getVehicleEnergyMode();


  if (
    mode === "ev"
  ) {

    let chargers =
      App.state.stations.filter(
        station =>
          station.type ===
          "ev"
      );


    if (
      App.state.userLocation &&
      typeof GasGoData.sortClosest ===
        "function"
    ) {

      chargers =
        GasGoData.sortClosest(
          chargers,
          App.state.userLocation
        );

    }


    const station =
      chargers[0];


    if (!station) {

      container.innerHTML = `
        <div class="muted">
          No mapped EV charger was found.
        </div>
      `;

      return;

    }


    App.state.planStation =
      station;


    const ev =
      station.ev || {};


    container.innerHTML = `
      <div class="smart-stop-header">

        <div>

          <div class="eyebrow">
            RECOMMENDED CHARGER
          </div>

          <div class="smart-stop-title">
            ⚡ ${App.escape(station.name)}
          </div>

          <div class="smart-stop-subtitle">
            ${App.escape(
              station.brand ||
              "EV Charging"
            )}
          </div>

        </div>

      </div>

      <div class="smart-stop-grid mt-12">

        <div class="smart-stat">
          <span>Est. range</span>
          <strong>
            ${Math.round(
              App.getVehicleRange()
            )} mi
          </strong>
        </div>

        <div class="smart-stat">
          <span>Power</span>
          <strong>
            ${App.escape(
              ev.power ||
              "—"
            )}
          </strong>
        </div>

        <div class="smart-stat">
          <span>Price</span>
          <strong>
            —
          </strong>
        </div>

      </div>

      <div class="muted mt-8">
        Charging price is not invented when mapped
        data does not provide it.
      </div>

      <div class="button-row mt-12">

        <button
          class="secondary"
          onclick="GasGoApp.viewPlanStop()"
        >
          VIEW
        </button>

        <button
          class="primary"
          onclick="GasGoApp.goToPlanStop()"
        >
          GO
        </button>

      </div>
    `;


    return;

  }


  let fuelStations =
    App.state.stations.filter(
      station =>
        station.type ===
        "fuel"
    );


  if (
    App.state.userLocation &&
    typeof GasGoData.sortBestValue ===
      "function"
  ) {

    fuelStations =
      GasGoData.sortBestValue(
        fuelStations,
        App.state.userLocation,
        App.state.selectedFuel
      );

  } else if (
    typeof GasGoData.sortCheapest ===
      "function"
  ) {

    fuelStations =
      GasGoData.sortCheapest(
        fuelStations,
        App.state.selectedFuel
      );

  }


  const station =
    fuelStations[0];


  if (!station) {

    container.innerHTML = `
      <div class="muted">
        No mapped fuel station was found.
      </div>
    `;

    return;

  }


  App.state.planStation =
    station;


  const prices =
    station.prices ||
    GasGoData.getStationPrices(
      station
    );


  const price =
    Number(
      prices[
        App.state.selectedFuel
      ]
    );


  const level =
    App.clamp(
      vehicle.level,
      0,
      100
    );


  /*
    This value now comes from the vehicle database
    when a verified vehicle/configuration is selected.
  */

  const tank =
    Number(
      vehicle.tankCapacity
    );


  if (
    !Number.isFinite(tank) ||
    tank <= 0
  ) {

    container.innerHTML = `
      <div class="muted">
        Add your vehicle tank capacity to calculate this plan.
      </div>
    `;

    return;

  }


  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {

    container.innerHTML = `
      <div class="muted">
        Fuel price data is unavailable for this stop.
      </div>
    `;

    return;

  }


  const remainingCapacity =
    tank *
    (
      (100 - level) /
      100
    );


  let liters = 0;


  if (
    App.state.planAmount ===
    "fill"
  ) {

    liters =
      remainingCapacity;

  } else {

    liters =
      Number(
        App.state.planAmount
      ) /
      price;

  }


  liters =
    Math.min(
      liters,
      remainingCapacity
    );


  const cost =
    liters * price;


  const newLevel =
    App.clamp(
      level +
      (
        liters /
        tank *
        100
      ),
      0,
      100
    );


  const newRange =
    Number(
      vehicle.fullRange
    ) *
    newLevel /
    100;


  container.innerHTML = `
    <div class="smart-stop-header">

      <div>

        <div class="eyebrow">
          RECOMMENDED FUEL STOP
        </div>

        <div class="smart-stop-title">
          ${App.escape(station.name)}
        </div>

        <div class="smart-stop-subtitle">
          ${App.escape(
            station.brand ||
            "Fuel Station"
          )}
        </div>

      </div>

      <div class="smart-stop-price">
        ${App.money(price)}
        <small>/L</small>
      </div>

    </div>

    <div class="smart-stop-grid mt-12">

      <div class="smart-stat">
        <span>Add</span>
        <strong>
          ${App.number(liters, 1)} L
        </strong>
      </div>

      <div class="smart-stat">
        <span>Est. cost</span>
        <strong>
          ${App.money(cost)}
        </strong>
      </div>

      <div class="smart-stat">
        <span>New level</span>
        <strong>
          ${Math.round(newLevel)}%
        </strong>
      </div>

    </div>

    <div class="muted mt-8">
      Estimated range after adding fuel:
      <strong>
        ${Math.round(newRange)} mi
      </strong>.
      Fuel prices are prototype estimates.
    </div>

    <div class="button-row mt-12">

      <button
        class="secondary"
        onclick="GasGoApp.viewPlanStop()"
      >
        VIEW
      </button>

      <button
        class="primary"
        onclick="GasGoApp.goToPlanStop()"
      >
        GO
      </button>

    </div>
  `;

};


App.viewPlanStop = function () {

  if (
    !App.state.planStation
  ) {
    return;
  }


  App.showScreen(
    "stations"
  );


  setTimeout(() => {

    App.selectStation(
      App.state.planStation,
      true
    );

  }, 180);

};


App.goToPlanStop = function () {

  if (
    !App.state.planStation
  ) {
    return;
  }


  App.state.selectedStation =
    App.state.planStation;


  App.openDirections();

};


/* =========================================================
   VEHICLE DISPLAY
   ========================================================= */

App.renderVehicle = function () {

  const vehicle =
    App.state.vehicle;


  if (!vehicle) {
    return;
  }


  App.setText(
    "vehicleTitle",
    vehicle.year +
    " " +
    vehicle.make +
    " " +
    vehicle.model
  );


  App.setText(
    "vehicleType",
    vehicle.powertrain
  );


  App.setText(
    "vehicleLevelDisplay",
    Math.round(
      Number(
        vehicle.level
      )
    ) + "%"
  );


  App.setText(
    "vehicleRangeDisplay",
    Math.round(
      App.getVehicleRange()
    ) + " mi"
  );


  App.setText(
    "vehicleFullRangeDisplay",
    Math.round(
      Number(
        vehicle.fullRange
      )
    ) + " mi"
  );


  const capacityLabel =
    App.$(
      "vehicleCapacityLabel"
    );


  if (capacityLabel) {

    capacityLabel.textContent =
      vehicle.powertrain ===
        "Electric"
        ? "Battery capacity"
        : "Tank capacity";

  }


  const capacityDisplay =
    App.$(
      "vehicleTankDisplay"
    );


  if (!capacityDisplay) {
    return;
  }


  if (
    vehicle.powertrain ===
    "Electric"
  ) {

    const battery =
      App.firstFinitePositive(
        vehicle.batteryKWh,
        vehicle.batteryCapacity
      );


    capacityDisplay.textContent =
      battery !== null
        ? App.number(
            battery,
            1
          ) + " kWh"
        : "Not listed";

  } else {

    const tank =
      Number(
        vehicle.tankCapacity
      );


    capacityDisplay.textContent =
      Number.isFinite(tank)
        ? App.number(
            tank,
            1
          ) + " L"
        : "Not set";

  }

};


/* =========================================================
   OPEN VEHICLE MODAL
   ========================================================= */

App.openVehicleModal = function () {

  const modal =
    App.$(
      "vehicleModal"
    );


  const vehicle =
    App.state.vehicle;


  if (
    !modal ||
    !vehicle
  ) {
    return;
  }


  App.populateYearSelect(
    App.$("vehicleYear"),
    vehicle.year
  );


  if (
    App.$("vehicleYear")
  ) {

    App.$("vehicleYear").value =
      String(vehicle.year);

  }


  App.populateMakeSelect(
    App.$("vehicleMake"),
    vehicle.year,
    vehicle.make
  );


  App.populateModelSelect(
    vehicle.year,
    vehicle.make,
    App.$("vehicleModel"),
    vehicle.model
  );


  const configurationSelect =
    App.$(
      "vehicleConfiguration"
    );


  const configurationField =
    App.$(
      "vehicleConfigurationField"
    );


  const configurations =
    App.getVehicleConfigurations(
      vehicle.year,
      vehicle.make,
      vehicle.model
    );


  App.populateConfigurationSelect(
    configurationSelect,
    configurations,
    vehicle.configuration ||
    ""
  );


  if (
    configurationField
  ) {

    configurationField.style.display =
      configurations.length > 1
        ? ""
        : "none";

  }


  if (
    App.$("vehiclePowertrain")
  ) {

    App.$("vehiclePowertrain").value =
      vehicle.powertrain;

  }


  if (
    App.$("vehicleLevel")
  ) {

    App.$("vehicleLevel").value =
      vehicle.level;

  }


  if (
    App.$("vehicleFullRange")
  ) {

    App.$("vehicleFullRange").value =
      vehicle.fullRange;

  }


  if (
    App.$("vehicleTankCapacity") &&
    vehicle.tankCapacity !== null
  ) {

    App.setTankSliderValue(
      App.$("vehicleTankCapacity"),
      vehicle.tankCapacity
    );

  }


  if (
    vehicle.capacitySource ===
    "vehicle-database"
  ) {

    App.setVehicleSpecStatus(
      "vehicle",
      "✓ Saved from vehicle specification database",
      "verified"
    );

  } else {

    App.setVehicleSpecStatus(
      "vehicle",
      "Manual capacity",
      "manual"
    );

  }


  App.updateVehiclePowertrainUI();

  App.updateVehicleSliderLabels();


  modal.classList.add(
    "open"
  );

};


App.closeVehicleModal = function () {

  App.$(
    "vehicleModal"
  )?.classList.remove(
    "open"
  );

};


/* =========================================================
   VEHICLE YEAR
   ========================================================= */

App.updateVehicleYear = function () {

  const year =
    Number(
      App.$(
        "vehicleYear"
      )?.value
    );


  const make =
    App.$(
      "vehicleMake"
    );


  const previousMake =
    make?.value ||
    App.state.vehicle?.make ||
    "";


  App.populateMakeSelect(
    make,
    year,
    previousMake
  );


  App.updateVehicleModels();

};


/* =========================================================
   VEHICLE MODELS
   ========================================================= */

App.updateVehicleModels = function (
  selectedModel = null
) {

  const year =
    Number(
      App.$(
        "vehicleYear"
      )?.value
    );


  const make =
    App.$(
      "vehicleMake"
    );


  const model =
    App.$(
      "vehicleModel"
    );


  if (
    !make ||
    !model
  ) {
    return;
  }


  const modelToPreserve =
    selectedModel ??
    model.value ??
    "";


  App.populateModelSelect(
    year,
    make.value,
    model,
    modelToPreserve
  );


  App.updateVehicleSpec();

};


/* =========================================================
   VEHICLE SPECIFICATION
   ========================================================= */

App.updateVehicleSpec = function (
  selectedConfiguration = null,
  preserveManualValues = false
) {

  const year =
    Number(
      App.$(
        "vehicleYear"
      )?.value
    );


  const make =
    App.$(
      "vehicleMake"
    )?.value;


  const model =
    App.$(
      "vehicleModel"
    )?.value;


  const select =
    App.$(
      "vehicleConfiguration"
    );


  const field =
    App.$(
      "vehicleConfigurationField"
    );


  /*
    CRITICAL FIX:

    If the function was called because the user changed
    the configuration itself, preserve the current value.
  */

  const currentConfiguration =
    selectedConfiguration ??
    select?.value ??
    "";


  if (
    !year ||
    !make ||
    !model
  ) {

    if (field) {
      field.style.display =
        "none";
    }

    return null;

  }


  const configurations =
    App.getVehicleConfigurations(
      year,
      make,
      model
    );


  if (
    field
  ) {

    field.style.display =
      configurations.length > 1
        ? ""
        : "none";

  }


  App.populateConfigurationSelect(
    select,
    configurations,
    currentConfiguration
  );


  if (
    configurations.length > 1 &&
    !select?.value
  ) {

    App.setVehicleSpecStatus(
      "vehicle",
      "Select the correct configuration to detect tank capacity.",
      "select"
    );

    return {
      found: true,
      exact: false,
      requiresConfiguration: true
    };

  }


  return (
    App.applyVehicleSpecification(
      preserveManualValues
    )
  );

};


/* =========================================================
   APPLY VEHICLE SPECIFICATION
   ========================================================= */

App.applyVehicleSpecification =
function (
  preserveManualValues = false
) {

  const year =
    Number(
      App.$(
        "vehicleYear"
      )?.value
    );


  const make =
    App.$(
      "vehicleMake"
    )?.value;


  const model =
    App.$(
      "vehicleModel"
    )?.value;


  const configuration =
    App.$(
      "vehicleConfiguration"
    )?.value || "";


  const result =
    App.lookupVehicleSpecification({
      year,
      make,
      model,
      configuration
    });


  if (
    result.requiresConfiguration
  ) {

    App.setVehicleSpecStatus(
      "vehicle",
      "Select the correct configuration to detect tank capacity.",
      "select"
    );

    return result;

  }


  if (!result.found) {

    if (!preserveManualValues) {

      App.setVehicleSpecStatus(
        "vehicle",
        "Exact specification unavailable • adjust capacity manually.",
        "manual"
      );

    }


    return result;

  }


  const powertrain =
    App.normalizePowertrain(
      result.powertrain
    );


  const powertrainSelect =
    App.$(
      "vehiclePowertrain"
    );


  if (powertrainSelect) {

    const exists =
      Array.from(
        powertrainSelect.options
      ).some(
        option =>
          option.value ===
          powertrain
      );


    if (exists) {

      powertrainSelect.value =
        powertrain;

    }

  }


  const tank =
    App.firstFinitePositive(
      result.tankLiters,
      result.tankCapacity
    );


  if (
    powertrain !== "Electric" &&
    tank !== null
  ) {

    App.setTankSliderValue(
      App.$(
        "vehicleTankCapacity"
      ),
      tank
    );


    App.setVehicleSpecStatus(
      "vehicle",
      "✓ Vehicle specification detected • " +
      App.number(
        tank,
        1
      ) +
      " L",
      "verified"
    );

  } else if (
    powertrain === "Electric"
  ) {

    const battery =
      App.firstFinitePositive(
        result.batteryKWh,
        result.batteryCapacity
      );


    App.setVehicleSpecStatus(
      "vehicle",
      battery !== null
        ? "✓ Electric vehicle detected • " +
          App.number(
            battery,
            1
          ) +
          " kWh"
        : "✓ Electric vehicle detected.",
      "verified"
    );

  } else {

    App.setVehicleSpecStatus(
      "vehicle",
      "Vehicle detected, but tank capacity is unavailable • adjust manually.",
      "manual"
    );

  }


  App.updateVehiclePowertrainUI();

  App.updateVehicleSliderLabels();


  return result;

};


/* =========================================================
   VEHICLE POWERTRAIN UI
   ========================================================= */

App.updateVehiclePowertrainUI =
function () {

  const powertrain =
    App.$(
      "vehiclePowertrain"
    )?.value;


  const tankField =
    App.$(
      "vehicleTankField"
    );


  const description =
    App.$(
      "vehicleLevelDescription"
    );


  if (
    powertrain === "Electric"
  ) {

    if (tankField) {
      tankField.style.display =
        "none";
    }


    if (description) {

      description.textContent =
        "Current battery percentage";

    }

  } else {

    if (tankField) {
      tankField.style.display =
        "";
    }


    if (description) {

      description.textContent =
        powertrain ===
          "Plug-in Hybrid"
          ? "Current fuel / energy estimate"
          : "Current fuel percentage";

    }

  }

};


/* =========================================================
   VEHICLE SLIDER LABELS
   ========================================================= */

App.updateVehicleSliderLabels =
function () {

  const level =
    App.$(
      "vehicleLevel"
    );


  const levelValue =
    App.$(
      "vehicleLevelValue"
    );


  if (
    level &&
    levelValue
  ) {

    levelValue.textContent =
      level.value + "%";

  }


  const range =
    App.$(
      "vehicleFullRange"
    );


  const rangeValue =
    App.$(
      "vehicleFullRangeValue"
    );


  if (
    range &&
    rangeValue
  ) {

    rangeValue.textContent =
      range.value + " mi";

  }


  const tank =
    App.$(
      "vehicleTankCapacity"
    );


  const tankValue =
    App.$(
      "vehicleTankCapacityValue"
    ) ||
    App.$(
      "vehicleTankValue"
    );


  if (
    tank &&
    tankValue
  ) {

    tankValue.textContent =
      tank.value;

  }

};


/* =========================================================
   MANUAL VEHICLE TANK
   ========================================================= */

App.onVehicleTankManualInput =
function () {

  App.updateVehicleSliderLabels();


  const tank =
    Number(
      App.$(
        "vehicleTankCapacity"
      )?.value
    );


  if (
    Number.isFinite(tank)
  ) {

    App.setVehicleSpecStatus(
      "vehicle",
      "Manual capacity • " +
      App.number(
        tank,
        1
      ) +
      " L",
      "manual"
    );

  }

};


/*
  Compatibility aliases for the inline handlers already
  used by the V5 index.html.
*/

App.markOnboardingTankManual =
function () {

  App.onOnboardingTankManualInput();

};


App.markVehicleTankManual =
function () {

  App.onVehicleTankManualInput();

};


/* =========================================================
   SAVE VEHICLE
   ========================================================= */

App.saveVehicle = function () {

  const year =
    Number(
      App.$(
        "vehicleYear"
      )?.value
    );


  const make =
    App.$(
      "vehicleMake"
    )?.value;


  const model =
    App.$(
      "vehicleModel"
    )?.value;


  const configuration =
    App.$(
      "vehicleConfiguration"
    )?.value || "";


  const powertrain =
    App.$(
      "vehiclePowertrain"
    )?.value;


  const level =
    Number(
      App.$(
        "vehicleLevel"
      )?.value
    );


  const fullRange =
    Number(
      App.$(
        "vehicleFullRange"
      )?.value
    );


  const manualTank =
    Number(
      App.$(
        "vehicleTankCapacity"
      )?.value
    );


  if (
    !year ||
    !make ||
    !model ||
    !powertrain
  ) {

    App.toast(
      "Complete your vehicle setup.",
      "error"
    );

    return;

  }


  const configurations =
    App.getVehicleConfigurations(
      year,
      make,
      model
    );


  if (
    configurations.length > 1 &&
    !configuration
  ) {

    App.toast(
      "Choose your vehicle configuration.",
      "error"
    );

    return;

  }


  const specification =
    App.lookupVehicleSpecification({
      year,
      make,
      model,
      configuration
    });


  const detectedTank =
    App.firstFinitePositive(
      specification.tankLiters,
      specification.tankCapacity
    );


  const battery =
    App.firstFinitePositive(
      specification.batteryKWh,
      specification.batteryCapacity
    );


  let finalTank = null;


  if (
    powertrain !== "Electric"
  ) {

    if (
      detectedTank !== null
    ) {

      finalTank =
        detectedTank;

    } else if (
      Number.isFinite(
        manualTank
      ) &&
      manualTank > 0
    ) {

      finalTank =
        manualTank;

    }

  }


  App.state.vehicle = {

    year,

    make,

    model,

    configuration,

    powertrain,

    level:
      App.clamp(
        level,
        0,
        100
      ),

    fullRange:
      App.clamp(
        fullRange,
        50,
        650
      ),

    tankCapacity:
      finalTank === null
        ? null
        : Number(
            finalTank.toFixed(1)
          ),

    batteryCapacity:
      battery,

    batteryKWh:
      battery,

    capacitySource:
      specification.found &&
      (
        detectedTank !== null ||
        battery !== null
      )
        ? "vehicle-database"
        : "manual"

  };


  App.saveStorage(
    App.STORAGE.vehicle,
    App.state.vehicle
  );


  App.saveStorage(
    App.STORAGE.onboarding,
    true
  );


  App.closeVehicleModal();

  App.refreshVehicleUI();

  App.syncEnergyFilterToVehicle();

  App.applyStationFilters();


  App.toast(
    specification.found &&
    detectedTank !== null
      ? "Vehicle saved • tank detected automatically."
      : "Vehicle saved.",
    "success"
  );

};


/* =========================================================
   REFRESH VEHICLE UI
   ========================================================= */

App.refreshVehicleUI = function () {

  App.renderHomeVehicle();

  App.renderVehicle();

  App.renderStationSheet();

  App.updateSmartStop();

  App.renderPlanMyStop();

};


/* =========================================================
   FUEL LOG CALCULATIONS
   ========================================================= */

App.calculateLevelAfterFillUp =
function (liters) {

  const vehicle =
    App.state.vehicle;


  if (
    !vehicle ||
    vehicle.powertrain ===
      "Electric"
  ) {
    return null;
  }


  const tank =
    Number(
      vehicle.tankCapacity
    );


  const added =
    Number(liters);


  if (
    !Number.isFinite(tank) ||
    tank <= 0 ||
    !Number.isFinite(added) ||
    added <= 0
  ) {
    return null;
  }


  const oldLevel =
    App.clamp(
      vehicle.level,
      0,
      100
    );


  const newLevel =
    App.clamp(
      oldLevel +
      (
        added /
        tank *
        100
      ),
      0,
      100
    );


  return {
    oldLevel,
    newLevel
  };

};


/* =========================================================
   FUEL LOG MODAL
   ========================================================= */

App.openFuelLogModal = function () {

  if (
    App.state.vehicle?.powertrain ===
    "Electric"
  ) {

    App.toast(
      "Your selected vehicle is electric.",
      "error"
    );

    return;

  }


  if (
    App.state.selectedStation?.type ===
    "ev"
  ) {

    App.toast(
      "Select a fuel station to log a fill-up.",
      "error"
    );

    return;

  }


  const modal =
    App.$(
      "fuelLogModal"
    );


  if (!modal) {
    return;
  }


  const date =
    App.$(
      "logDate"
    );


  if (date) {

    const now =
      new Date();


    date.value =
      new Date(
        now.getTime() -
        now.getTimezoneOffset() *
        60000
      )
      .toISOString()
      .slice(0, 10);

  }


  if (
    App.state.selectedStation
  ) {

    const station =
      App.state.selectedStation;


    if (
      App.$("logStation")
    ) {

      App.$("logStation").value =
        station.name;

    }


    const prices =
      station.prices ||
      GasGoData.getStationPrices(
        station
      );


    const price =
      Number(
        prices[
          App.state.selectedFuel
        ]
      );


    if (
      App.$("logPrice") &&
      Number.isFinite(price)
    ) {

      App.$("logPrice").value =
        price.toFixed(2);

    }

  }


  App.updateFuelLogPreview();


  modal.classList.add(
    "open"
  );

};


App.closeFuelLogModal =
function () {

  App.$(
    "fuelLogModal"
  )?.classList.remove(
    "open"
  );

};


/* =========================================================
   FUEL LOG PREVIEW
   ========================================================= */

App.updateFuelLogPreview =
function () {

  const liters =
    Number(
      App.$(
        "logLiters"
      )?.value
    );


  const price =
    Number(
      App.$(
        "logPrice"
      )?.value
    );


  const total =
    (
      Number.isFinite(liters) &&
      Number.isFinite(price)
    )
      ? liters * price
      : 0;


  App.setText(
    "logCalculatedTotal",
    App.money(total)
  );


  const preview =
    App.$(
      "logFuelLevelPreview"
    );


  if (preview) {

    const result =
      App.calculateLevelAfterFillUp(
        liters
      );


    preview.textContent =
      result
        ? Math.round(
            result.oldLevel
          ) +
          "% → " +
          Math.round(
            result.newLevel
          ) +
          "%"
        : "—";

  }

};


/* =========================================================
   SAVE FUEL LOG
   ========================================================= */

App.saveFuelLog = function () {

  const date =
    App.$(
      "logDate"
    )?.value;


  const station =
    String(
      App.$(
        "logStation"
      )?.value || ""
    ).trim();


  const fuel =
    App.$(
      "logFuel"
    )?.value ||
    "regular";


  const liters =
    Number(
      App.$(
        "logLiters"
      )?.value
    );


  const price =
    Number(
      App.$(
        "logPrice"
      )?.value
    );


  if (
    !date ||
    !station ||
    !Number.isFinite(liters) ||
    liters <= 0 ||
    !Number.isFinite(price) ||
    price <= 0
  ) {

    App.toast(
      "Complete the fuel log.",
      "error"
    );

    return;

  }


  const total =
    liters * price;


  const level =
    App.calculateLevelAfterFillUp(
      liters
    );


  App.state.fuelLogs.unshift({

    vehicleId: App.state.garage.activeVehicleId,

    vehicleName: [
      App.state.vehicle.year,
      App.state.vehicle.make,
      App.state.vehicle.model
    ].filter(Boolean).join(" "),


    id:
      "log-" +
      Date.now(),

    date,

    station,

    fuel,

    liters,

    price,

    total,

    vehicleLevelBefore:
      level?.oldLevel ??
      null,

    vehicleLevelAfter:
      level?.newLevel ??
      null

  });


  App.saveStorage(
    App.STORAGE.fuelLogs,
    App.state.fuelLogs
  );


  if (level) {

    App.state.vehicle.level =
      Number(
        level.newLevel.toFixed(
          1
        )
      );


    App.saveStorage(
      App.STORAGE.vehicle,
      App.state.vehicle
    );

  }


  App.closeFuelLogModal();

  App.renderDashboard();

  App.refreshVehicleUI();


  App.toast(
    level
      ? "Fill-up saved • " +
        Math.round(
          level.oldLevel
        ) +
        "% → " +
        Math.round(
          level.newLevel
        ) +
        "%"
      : "Fill-up saved.",
    "success"
  );

};


/* =========================================================
   DELETE FUEL LOG
   ========================================================= */

App.deleteFuelLog = function (
  id
) {

  App.state.fuelLogs =
    App.state.fuelLogs.filter(
      log =>
        String(log.id) !==
        String(id)
    );


  App.saveStorage(
    App.STORAGE.fuelLogs,
    App.state.fuelLogs
  );


  App.renderDashboard();

};


/* =========================================================
   DASHBOARD
   ========================================================= */

App.renderDashboard = function () {

  const logs =
    App.state.fuelLogs;


  const spent =
    logs.reduce(
      (sum, log) =>
        sum +
        Number(
          log.total || 0
        ),
      0
    );


  const liters =
    logs.reduce(
      (sum, log) =>
        sum +
        Number(
          log.liters || 0
        ),
      0
    );


  const average =
    liters > 0
      ? spent / liters
      : 0;


  App.setText(
    "dashSpent",
    App.money(spent)
  );


  App.setText(
    "dashLiters",
    App.number(
      liters,
      1
    ) + " L"
  );


  App.setText(
    "dashSavings",
    "$0.00"
  );


  App.setText(
    "dashFillUps",
    String(logs.length)
  );


  App.setText(
    "dashAveragePrice",
    average > 0
      ? App.money(
          average
        ) + "/L"
      : "—"
  );


  App.renderFuelLogs();

  App.renderSpendingChart();

};


/* =========================================================
   FUEL LOG LIST
   ========================================================= */

App.renderFuelLogs = function () {

  const container =
    App.$(
      "fuelLogList"
    );


  if (!container) {
    return;
  }


  if (
    !App.state.fuelLogs.length
  ) {

    container.innerHTML = `
      <div class="empty-state">

        <div class="empty-icon">
          ⛽
        </div>

        <strong>
          No fill-ups yet
        </strong>

        Add your first fuel purchase to start tracking.

      </div>
    `;

    return;

  }


  container.innerHTML =
    App.state.fuelLogs
      .slice(0, 30)
      .map(log => `
        <div class="log-item">

          <div class="log-icon">
            ⛽
          </div>

          <div class="log-info">

            <div class="log-title">
              ${App.escape(log.station)}
            </div>

            <div class="log-meta">
              ${App.escape(log.date)}
              •
              ${App.number(log.liters, 1)} L
              •
              ${App.money(log.price)}/L
            </div>

          </div>

          <div>

            <div class="log-total">
              ${App.money(log.total)}
            </div>

            <button
              class="section-link"
              onclick="GasGoApp.deleteFuelLog('${App.escape(log.id)}')"
            >
              Remove
            </button>

          </div>

        </div>
      `)
      .join("");

};


/* =========================================================
   SPENDING CHART
   ========================================================= */

App.renderSpendingChart = function () {

  const container =
    App.$(
      "spendingChart"
    );


  if (!container) {
    return;
  }


  const months = [];

  const now =
    new Date();


  for (
    let offset = 5;
    offset >= 0;
    offset--
  ) {

    const date =
      new Date(
        now.getFullYear(),
        now.getMonth() -
          offset,
        1
      );


    months.push({

      year:
        date.getFullYear(),

      month:
        date.getMonth(),

      label:
        date.toLocaleDateString(
          "en-US",
          {
            month: "short"
          }
        ),

      total: 0

    });

  }


  App.state.fuelLogs
    .forEach(log => {

      const date =
        new Date(
          log.date +
          "T12:00:00"
        );


      const month =
        months.find(
          item =>
            item.year ===
              date.getFullYear() &&
            item.month ===
              date.getMonth()
        );


      if (month) {

        month.total +=
          Number(
            log.total || 0
          );

      }

    });


  const max =
    Math.max(
      1,
      ...months.map(
        month =>
          month.total
      )
    );


  container.innerHTML =
    months.map(month => {

      const height =
        month.total > 0
          ? Math.max(
              5,
              month.total /
              max *
              100
            )
          : 2;


      return `
        <div class="chart-column">

          <div class="chart-value">
            ${
              month.total > 0
                ? App.money(
                    month.total
                  )
                : ""
            }
          </div>

          <div class="chart-bar-wrap">

            <div
              class="chart-bar"
              style="height:${height}%"
            ></div>

          </div>

          <div class="chart-label">
            ${month.label}
          </div>

        </div>
      `;

    }).join("");

};


/* =========================================================
   REWARDS
   ========================================================= */

App.renderRewards = function () {

  const container =
    App.$(
      "rewardsList"
    );


  if (!container) {
    return;
  }


  const total =
    Object.values(
      App.state.rewards
    ).reduce(
      (sum, reward) =>
        sum +
        Number(
          reward.points || 0
        ),
      0
    );


  App.setText(
    "totalRewardPoints",
    total.toLocaleString()
  );


  container.innerHTML =
    Object.entries(
      App.state.rewards
    )
    .map(
      ([brand, reward]) => `
        <div class="card reward-card">

          <div class="reward-head">

            <div class="reward-logo">
              ${App.escape(
                brand.charAt(0)
              )}
            </div>

            <div class="reward-info">

              <strong>
                ${App.escape(brand)}
              </strong>

              <div class="muted">
                GasGo Rewards
              </div>

            </div>

            <div class="reward-points">
              ${Number(
                reward.points || 0
              ).toLocaleString()}
              pts
            </div>

          </div>

        </div>
      `
    )
    .join("");

};


/* =========================================================
   PRICE REFERENCE
   ========================================================= */

App.renderPriceReference = function () {

  const container =
    App.$(
      "brandPriceList"
    );


  if (
    !container ||
    !window.GasGoData ||
    !GasGoData.BRAND_PRICES
  ) {
    return;
  }


  container.innerHTML =
    Object.entries(
      GasGoData.BRAND_PRICES
    )
    .filter(
      ([brand]) =>
        brand !==
        "Independent"
    )
    .map(
      ([brand, prices]) => `
        <div class="card price-card">

          <div class="row">

            <div>

              <strong>
                ${App.escape(brand)}
              </strong>

              <div class="muted">
                Puerto Rico brand reference
              </div>

            </div>

            <span class="badge">
              DEMO BASE
            </span>

          </div>

          <div class="price-grid mt-12">

            <div class="price-box">

              <span>Regular</span>

              <b>
                ${App.money(
                  prices.regular
                )}
              </b>

              <span>per L</span>

            </div>

            <div class="price-box">

              <span>Premium</span>

              <b>
                ${App.money(
                  prices.premium
                )}
              </b>

              <span>per L</span>

            </div>

            <div class="price-box">

              <span>Diesel</span>

              <b>
                ${App.money(
                  prices.diesel
                )}
              </b>

              <span>per L</span>

            </div>

          </div>

        </div>
      `
    )
    .join("");

};


/* =========================================================
   RESET GASGO
   ========================================================= */

App.resetApp = function () {
  const confirmed = window.confirm(
    "Reset GasGo? This will remove your saved vehicle, fuel logs and app setup from this device."
  );

  if (!confirmed) return;

  Object.values(App.STORAGE).forEach(key => {
    localStorage.removeItem(key);
  });

  window.location.reload();
};


/* =========================================================
   NAVIGATION ALIASES
   ========================================================= */

App.openStations = function () {
  App.showScreen("stations");
};


App.openDashboard = function () {
  App.showScreen("dashboard");
};


App.openRewards = function () {
  App.showScreen("rewards");
};


App.openCar = function () {
  App.showScreen("car");
};


App.openPrices = function () {
  App.showScreen("prices");
};


/* =========================================================
   COMPATIBILITY ALIASES
   ========================================================= */

/*
  These keep older V5 HTML onclick handlers working.
*/

App.navTo = function (
  screen
) {
  App.showScreen(screen);
};


App.changeScreen = function (
  screen
) {
  App.showScreen(screen);
};


App.openMap = function () {
  App.showScreen("stations");
};


App.locateMe = function () {
  App.requestLocation();
};


/* =========================================================
   EVENT LISTENERS
   ========================================================= */

App.setupListeners = function () {

  const search =
    App.$(
      "stationSearch"
    );


  if (search) {

    search.addEventListener(
      "input",
      event => {

        App.searchStations(
          event.target.value
        );

      }
    );

  }


  /*
    Vehicle onboarding listeners.

    Some of these also exist inline in index.html.
    The functions are idempotent and preserve the
    configuration selection.
  */

  const onboardingYear =
    App.$(
      "onboardingYear"
    );


  if (onboardingYear) {

    onboardingYear.addEventListener(
      "change",
      App.updateOnboardingYear
    );

  }


  const onboardingMake =
    App.$(
      "onboardingMake"
    );


  if (onboardingMake) {

    onboardingMake.addEventListener(
      "change",
      App.updateOnboardingModels
    );

  }


  const onboardingModel =
    App.$(
      "onboardingModel"
    );


  if (onboardingModel) {

    onboardingModel.addEventListener(
      "change",
      App.updateOnboardingVehicleSpec
    );

  }


  const onboardingConfiguration =
    App.$(
      "onboardingConfiguration"
    );


  if (onboardingConfiguration) {

    onboardingConfiguration.addEventListener(
      "change",
      App.updateOnboardingVehicleSpec
    );

  }


  const onboardingPowertrain =
    App.$(
      "onboardingPowertrain"
    );


  if (onboardingPowertrain) {

    onboardingPowertrain.addEventListener(
      "change",
      App.updateOnboardingPowertrain
    );

  }


  /*
    Vehicle modal listeners.
  */

  const vehicleYear =
    App.$(
      "vehicleYear"
    );


  if (vehicleYear) {

    vehicleYear.addEventListener(
      "change",
      App.updateVehicleYear
    );

  }


  const vehicleMake =
    App.$(
      "vehicleMake"
    );


  if (vehicleMake) {

    vehicleMake.addEventListener(
      "change",
      () =>
        App.updateVehicleModels()
    );

  }


  const vehicleModel =
    App.$(
      "vehicleModel"
    );


  if (vehicleModel) {

    vehicleModel.addEventListener(
      "change",
      () =>
        App.updateVehicleSpec()
    );

  }


  const vehicleConfiguration =
    App.$(
      "vehicleConfiguration"
    );


  if (vehicleConfiguration) {

    vehicleConfiguration.addEventListener(
      "change",
      () =>
        App.updateVehicleSpec()
    );

  }


  const vehiclePowertrain =
    App.$(
      "vehiclePowertrain"
    );


  if (vehiclePowertrain) {

    vehiclePowertrain.addEventListener(
      "change",
      App.updateVehiclePowertrainUI
    );

  }


  /*
    Sliders
  */

  [
    "onboardingLevel",
    "onboardingRange"
  ].forEach(id => {

    App.$(id)?.addEventListener(
      "input",
      App.updateOnboardingSliderLabels
    );

  });


  App.$(
    "onboardingTank"
  )?.addEventListener(
    "input",
    App.onOnboardingTankManualInput
  );


  [
    "vehicleLevel",
    "vehicleFullRange"
  ].forEach(id => {

    App.$(id)?.addEventListener(
      "input",
      App.updateVehicleSliderLabels
    );

  });


  App.$(
    "vehicleTankCapacity"
  )?.addEventListener(
    "input",
    App.onVehicleTankManualInput
  );


  /*
    Fuel log
  */

  [
    "logLiters",
    "logPrice"
  ].forEach(id => {

    App.$(id)?.addEventListener(
      "input",
      App.updateFuelLogPreview
    );

  });


  /*
    Escape closes modals.
  */

  document.addEventListener(
    "keydown",
    event => {

      if (
        event.key ===
        "Escape"
      ) {

        App.closeVehicleModal();

        App.closeFuelLogModal();

      }

    }
  );

};


/* =========================================================
   INIT
   ========================================================= */

App.init = function () {

  console.log(
    "GasGo " +
    App.VERSION +
    " starting…"
  );


  if (
    !window.GasGoData
  ) {

    console.error(
      "stations.js must load before app.js"
    );

    return;

  }


  if (
    !window.GasGoVehicles
  ) {

    console.warn(
      "vehicles.js was not found. GasGo will use the fallback vehicle catalog."
    );

  }


  App.loadLocalData();

  App.setupListeners();

  App.renderHomeVehicle();

  App.renderVehicle();

  App.renderRewards();

  App.renderDashboard();

  App.renderPriceReference();

  App.syncEnergyFilterToVehicle();

  App.showScreen(
    "home"
  );

  App.loadStations();


  if (
    App.shouldShowOnboarding()
  ) {

    setTimeout(() => {

      App.showOnboarding();

    }, 250);

  }


  console.log(
    "GasGo ready 🚗⛽⚡ • app.js v" +
    App.VERSION
  );

};


/* =========================================================
   START
   ========================================================= */

if (
  document.readyState ===
  "loading"
) {

  document.addEventListener(
    "DOMContentLoaded",
    App.init
  );

} else {

  App.init();

}


/* GASGO ONBOARDING DEPENDENT SELECTS */

App.updateOnboardingYear = function () {
    const year = App.$("onboardingYear");
    const make = App.$("onboardingMake");
    const model = App.$("onboardingModel");

    if (!year || !make || !model) return;

    make.innerHTML = '<option value="">Select make</option>';
    model.innerHTML = '<option value="">Select model</option>';

    if (year.value) {
        App.populateMakeSelect(make, Number(year.value));
        make.add(new Option("Select make", ""), 0);
        make.value = "";
    }

    App.updateOnboardingVehicleSpec();
};

App.updateOnboardingModels = function () {
    const year = App.$("onboardingYear");
    const make = App.$("onboardingMake");
    const model = App.$("onboardingModel");

    if (!year || !make || !model) return;

    model.innerHTML = '<option value="">Select model</option>';

    if (year.value && make.value) {
        App.populateModelSelect(
            Number(year.value),
            make.value,
            model
        );

        model.add(new Option("Select model", ""), 0);
        model.value = "";
    }

    App.updateOnboardingVehicleSpec();
};


/* GASGO EMPTY GARAGE V1 */

App.hasVehicle = function () {
    const v = App.state.vehicle;
    return Boolean(v && v.year && v.make && v.model);
};

App.renderEmptyGarage = function () {
    const screen = App.$("screen-car");
    if (!screen) return;

    let card = App.$("gasgo-empty-garage");

    if (!card) {
        card = document.createElement("div");
        card.id = "gasgo-empty-garage";
        card.innerHTML = `
            <h2>Your garage is empty</h2>
            <p>Add your first vehicle to unlock personalized range estimates and fuel tracking.</p>
            <button type="button" onclick="GasGoApp.showOnboarding()">
                + Add your first vehicle
            </button>
        `;
        screen.prepend(card);
    }

    card.hidden = App.hasVehicle();
};

const originalGarageRender = App.renderVehicle;

App.renderVehicle = function (...args) {
    const result = originalGarageRender.apply(this, args);
    App.renderEmptyGarage();
    return result;
};


App.skipOnboarding = function () {
    localStorage.setItem(
        App.STORAGE.onboarding,
        JSON.stringify(true)
    );

    const modal = App.$("onboarding") ||
                  App.$("onboardingModal");

    modal?.classList.remove("open");

    App.renderEmptyGarage();
    App.showScreen("home");
};


/* GASGO RESET DIALOG V1 */

App.resetApp = function () {
    if (document.getElementById("gasgoResetDialog")) return;

    const dialog = document.createElement("div");
    dialog.id = "gasgoResetDialog";

    dialog.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(0,0,0,.75);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
    `;

    dialog.innerHTML = `
        <div style="background:#151b17;color:white;
                    padding:24px;border-radius:22px;
                    width:100%;max-width:380px;">
            <h2>Reset GasGo?</h2>
            <p style="margin:16px 0;">
                Your saved vehicle, fuel logs and app
                setup will be removed from this device.
            </p>
            <button id="gasgoConfirmReset"
                style="background:#dc3545;color:white;
                       padding:14px;width:100%;
                       border:0;border-radius:12px;">
                Reset GasGo
            </button>
            <button id="gasgoCancelReset"
                style="background:transparent;color:white;
                       padding:14px;width:100%;border:0;">
                Cancel
            </button>
        </div>
    `;

    document.body.appendChild(dialog);

    document.getElementById("gasgoCancelReset")
        .onclick = () => dialog.remove();

    document.getElementById("gasgoConfirmReset")
        .onclick = () => {
            try {
                Object.values(App.STORAGE).forEach(key => {
                    localStorage.removeItem(key);
                });

                window.location.reload();
            } catch (error) {
                dialog.textContent = "Reset error: " + error.message;
            }
        };
};

/* GASGO RESET PUBLIC BINDING */
window.GasGoApp.resetApp = App.resetApp;


/* GASGO VEHICLE AVAILABILITY V1 */

App.updateVehicleAvailability = function () {
    const available = App.hasVehicle();

    document.documentElement.classList.toggle(
        "gasgo-no-vehicle",
        !available
    );

    const home = App.$("screen-home");

    if (home && !App.$("gasgo-home-empty")) {
        const card = document.createElement("article");

        card.id = "gasgo-home-empty";
        card.className = "card";
        card.innerHTML = `
            <h2>Ready when you are</h2>
            <p class="muted mt-10">
                Add a vehicle to get personalized
                range estimates and recommendations.
            </p>
            <button class="primary full-button mt-15"
                onclick="GasGoApp.showOnboarding()">
                + Add vehicle
            </button>
        `;

        home.querySelector(".hero")?.before(card);
    }

    const empty = App.$("gasgo-home-empty");
    if (empty) empty.hidden = available;
};

const garageAvailabilityRender = App.renderVehicle;

App.renderVehicle = function (...args) {
    const result = garageAvailabilityRender.apply(this, args);
    App.updateVehicleAvailability();
    return result;
};

const garageFuelLog = App.openFuelLogModal;

App.openFuelLogModal = function (...args) {
    if (!App.hasVehicle()) {
        App.toast("Add a vehicle before logging fuel.");
        App.showOnboarding();
        return;
    }

    return garageFuelLog.apply(this, args);
};

const garageSkip = App.skipOnboarding;

App.skipOnboarding = function (...args) {
    const result = garageSkip.apply(this, args);
    App.updateVehicleAvailability();
    return result;
};


/* GASGO MULTI VEHICLE STORAGE V1 */

App.STORAGE.garage = "gasgoGarageV1";

App.state.garage = {
    version: 1,
    activeVehicleId: null,
    vehicles: [],
    purchasedSlots: 0
};

App.getGarageCapacity = function () {
    return 2 + App.state.garage.purchasedSlots;
};

App.createVehicleId = function () {
    return globalThis.crypto?.randomUUID?.() ||
        "vehicle-" + Date.now() + "-" +
        Math.random().toString(36).slice(2);
};

App.saveGarage = function () {
    return App.saveStorage(
        App.STORAGE.garage,
        App.state.garage
    );
};

App.syncActiveVehicle = function () {
    if (!App.hasVehicle()) return;

    const garage = App.state.garage;

    let id = garage.activeVehicleId;

    if (!id) {
        id = App.createVehicleId();
        garage.activeVehicleId = id;
    }

    const index = garage.vehicles.findIndex(
        v => v.id === id
    );

    const vehicle = {
        ...App.state.vehicle,
        id
    };

    if (index >= 0) {
        garage.vehicles[index] = vehicle;
    } else {
        garage.vehicles.push(vehicle);
    }

    App.saveGarage();
};

const garageOriginalLoad = App.loadLocalData;

App.loadLocalData = function (...args) {
    garageOriginalLoad.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.garage,
        null
    );

    if (saved && Array.isArray(saved.vehicles)) {
        App.state.garage = {
            version: 1,
            activeVehicleId: saved.activeVehicleId || null,
            vehicles: saved.vehicles,
            purchasedSlots: Math.max(
                0,
                Math.floor(Number(saved.purchasedSlots) || 0)
            )
        };
    }

    const active = App.state.garage.vehicles.find(
        v => v.id === App.state.garage.activeVehicleId
    );

    if (active) {
        App.state.vehicle = {
            ...App.DEFAULT_VEHICLE,
            ...active
        };
    } else if (App.hasVehicle()) {
        App.syncActiveVehicle();
    }
};

const garageOriginalSaveStorage = App.saveStorage;

App.saveStorage = function (key, value) {
    const result = garageOriginalSaveStorage.call(
        this, key, value
    );

    if (result && key === App.STORAGE.vehicle) {
        App.syncActiveVehicle();
    }

    return result;
};


/* GASGO GARAGE INTERFACE V1 */

App.addGarageVehicle = function () {
    const garage = App.state.garage;

    if (garage.vehicles.length >= App.getGarageCapacity()) {
        App.toast("Your garage is full.", "error");
        return;
    }

    App.showOnboarding();
};

const garageFinishOnboarding = App.finishOnboarding;

App.finishOnboarding = function (...args) {
    const garage = App.state.garage;

    if (garage.vehicles.length >= App.getGarageCapacity()) {
        App.toast("Your garage is full.", "error");
        return;
    }

    const previousVehicle = App.state.vehicle;
    const previousId = garage.activeVehicleId;

    App.syncActiveVehicle();

    garage.activeVehicleId = null;

    try {
        garageFinishOnboarding.apply(this, args);
    } finally {
        if (App.state.vehicle === previousVehicle) {
            garage.activeVehicleId = previousId;
        }
    }

    App.renderGarageList();
};

App.selectGarageVehicle = function (id) {
    const garage = App.state.garage;

    App.syncActiveVehicle();

    const selected = garage.vehicles.find(
        v => v.id === id
    );

    if (!selected) return;

    garage.activeVehicleId = id;

    App.state.vehicle = {
        ...App.DEFAULT_VEHICLE,
        ...selected
    };

    App.saveStorage(
        App.STORAGE.vehicle,
        App.state.vehicle
    );

    App.refreshVehicleUI();
    App.syncEnergyFilterToVehicle();
    App.applyStationFilters();
    App.renderGarageList();

    App.toast("Active vehicle updated.", "success");
};

App.renderGarageList = function () {
    const screen = App.$("screen-car");
    if (!screen) return;

    const garage = App.state.garage;
    const capacity = App.getGarageCapacity();

    const heading = screen.querySelector("header h2");
    if (heading) heading.textContent = "My Garage";

    let panel = App.$("gasgo-garage-list");

    if (!panel) {
        panel = document.createElement("article");
        panel.id = "gasgo-garage-list";
        panel.className = "card";
        screen.querySelector("header")?.after(panel);
    }

    panel.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = "Your vehicles";
    panel.appendChild(title);

    const count = document.createElement("p");
    count.className = "muted mt-8";
    count.textContent =
        garage.vehicles.length + "/" + capacity +
        " vehicle spaces used";

    panel.appendChild(count);

    garage.vehicles.forEach(vehicle => {
        const active =
            vehicle.id === garage.activeVehicleId;

        const item = document.createElement("div");
        item.className =
            "garage-vehicle-item" +
            (active ? " garage-vehicle-active" : "");

        const name = document.createElement("strong");

        name.textContent = [
            vehicle.year,
            vehicle.make,
            vehicle.model
        ].filter(Boolean).join(" ");

        const details = document.createElement("p");
        details.className = "muted";

        details.textContent =
            vehicle.powertrain + " · " +
            Math.round(Number(vehicle.level) || 0) +
            "% energy";

        const button = document.createElement("button");
        button.className = "secondary full-button mt-10";
        button.textContent =
            active ? "Active vehicle" : "Switch vehicle";

        button.disabled = active;

        button.onclick = () =>
            App.selectGarageVehicle(vehicle.id);

        item.append(name, details, button);
        panel.appendChild(item);
    });

    const add = document.createElement("button");
    add.className = "primary full-button mt-15";

    const full = garage.vehicles.length >= capacity;

    add.textContent = full
        ? "Garage full"
        : "+ Add vehicle";

    add.disabled = full;
    add.onclick = App.addGarageVehicle;

    panel.appendChild(add);
};

const garageListOriginalRender = App.renderVehicle;

App.renderVehicle = function (...args) {
    const result = garageListOriginalRender.apply(this, args);
    App.renderGarageList();
    return result;
};


/* GASGO GARAGE MANAGEMENT V1 */

App.editGarageVehicle = function (id) {
    if (App.state.garage.activeVehicleId !== id) {
        App.selectGarageVehicle(id);
    }

    App.openVehicleModal();
};

App.removeGarageVehicle = function (id) {
    const garage = App.state.garage;

    const vehicle = garage.vehicles.find(
        v => v.id === id
    );

    if (!vehicle) return;

    if (App.$("garageRemoveDialog")) return;

    const dialog = document.createElement("div");
    dialog.id = "garageRemoveDialog";
    dialog.className = "garage-remove-overlay";

    const card = document.createElement("div");
    card.className = "garage-remove-card";

    const title = document.createElement("h2");
    title.textContent = "Remove vehicle?";

    const description = document.createElement("p");
    description.className = "muted mt-10";

    description.textContent =
        "Remove your " +
        [vehicle.year, vehicle.make, vehicle.model]
            .join(" ") +
        " from My Garage? Your vehicle space will remain available.";

    const remove = document.createElement("button");
    remove.className = "garage-danger full-button mt-15";
    remove.textContent = "Remove vehicle";

    const cancel = document.createElement("button");
    cancel.className = "secondary full-button mt-10";
    cancel.textContent = "Cancel";

    cancel.onclick = () => dialog.remove();

    remove.onclick = () => {
        App.syncActiveVehicle();

        const wasActive =
            garage.activeVehicleId === id;

        garage.vehicles = garage.vehicles.filter(
            v => v.id !== id
        );

        if (wasActive) {
            const next = garage.vehicles[0];

            garage.activeVehicleId =
                next ? next.id : null;

            App.state.vehicle = next
                ? {...App.DEFAULT_VEHICLE, ...next}
                : {...App.DEFAULT_VEHICLE};

            App.saveStorage(
                App.STORAGE.vehicle,
                App.state.vehicle
            );
        }

        App.saveGarage();

        dialog.remove();

        App.refreshVehicleUI();
        App.syncEnergyFilterToVehicle();
        App.applyStationFilters();
        App.renderGarageList();

        App.toast("Vehicle removed.", "success");
    };

    card.append(title, description, remove, cancel);
    dialog.appendChild(card);
    document.body.appendChild(dialog);
};

const garageManagementRender = App.renderGarageList;

App.renderGarageList = function (...args) {
    garageManagementRender.apply(this, args);

    const panel = App.$("gasgo-garage-list");
    if (!panel) return;

    const items = panel.querySelectorAll(
        ".garage-vehicle-item"
    );

    App.state.garage.vehicles.forEach((vehicle, index) => {
        const item = items[index];
        if (!item) return;

        const actions = document.createElement("div");
        actions.className = "garage-vehicle-actions";

        const edit = document.createElement("button");
        edit.className = "secondary";
        edit.textContent = "Edit";
        edit.onclick = () =>
            App.editGarageVehicle(vehicle.id);

        const remove = document.createElement("button");
        remove.className = "garage-remove-button";
        remove.textContent = "Remove";
        remove.onclick = () =>
            App.removeGarageVehicle(vehicle.id);

        actions.append(edit, remove);
        item.appendChild(actions);
    });
};


/* GASGO VEHICLE CUSTOMIZATION V1 */

const garageCustomizationSync = App.syncActiveVehicle;

App.syncActiveVehicle = function () {
    const garage = App.state.garage;

    const previous = garage.vehicles.find(
        v => v.id === garage.activeVehicleId
    );

    if (previous && App.state.vehicle) {
        App.state.vehicle.customization =
            previous.customization || {};
    }

    return garageCustomizationSync.call(this);
};

App.resizeGaragePhoto = async function (file) {
    const url = URL.createObjectURL(file);

    try {
        const image = new Image();
        image.src = url;
        await image.decode();

        const scale = Math.min(
            1,
            480 / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(
            1, Math.round(image.width * scale)
        );

        canvas.height = Math.max(
            1, Math.round(image.height * scale)
        );

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.drawImage(
            image, 0, 0, canvas.width, canvas.height
        );

        return canvas.toDataURL("image/jpeg", 0.75);
    } finally {
        URL.revokeObjectURL(url);
    }
};

App.customizeGarageVehicle = function (id) {
    const vehicle = App.state.garage.vehicles.find(
        v => v.id === id
    );

    if (!vehicle || App.$("garageCustomizeDialog")) return;

    const custom = vehicle.customization || {};

    let photo = custom.photo || "";
    let loading = false;

    const dialog = document.createElement("div");

    dialog.id = "garageCustomizeDialog";
    dialog.className = "garage-remove-overlay";

    dialog.innerHTML = `
        <div class="garage-remove-card garage-custom-card">
            <h2>Customize vehicle</h2>

            <div class="garage-photo-preview"
                 id="garagePhotoPreview"></div>

            <label>Vehicle photo</label>
            <input id="garagePhotoInput"
                   type="file" accept="image/*">

            <button id="garageClearPhoto"
                    class="secondary full-button mt-10">
                Remove photo
            </button>

            <label>Vehicle nickname</label>
            <input id="garageNickname"
                   maxlength="30"
                   placeholder="Example: My Sonic">

            <label>Vehicle color</label>
            <input id="garageColor" type="color">

            <button id="garageSaveCustom"
                    class="primary full-button mt-15">
                Save customization
            </button>

            <button id="garageCancelCustom"
                    class="secondary full-button mt-10">
                Cancel
            </button>
        </div>
    `;

    document.body.appendChild(dialog);

    const nickname = App.$("garageNickname");
    const color = App.$("garageColor");
    const preview = App.$("garagePhotoPreview");
    const save = App.$("garageSaveCustom");

    nickname.value = custom.nickname || "";
    color.value = custom.color || "#00c65a";

    function renderPreview() {
        preview.replaceChildren();
        preview.style.borderColor = color.value;

        if (photo) {
            const img = document.createElement("img");
            img.src = photo;
            img.alt = "Vehicle photo";
            preview.appendChild(img);
        } else {
            preview.textContent = "No vehicle photo";
        }
    }

    renderPreview();

    color.oninput = renderPreview;

    App.$("garagePhotoInput").onchange = async event => {
        const file = event.target.files[0];
        if (!file) return;

        loading = true;
        save.disabled = true;

        try {
            photo = await App.resizeGaragePhoto(file);
            renderPreview();
        } catch (error) {
            App.toast(
                "Unable to open this photo. Try JPG or PNG.",
                "error"
            );
        } finally {
            loading = false;
            save.disabled = false;
        }
    };

    App.$("garageClearPhoto").onclick = () => {
        if (loading) return;
        photo = "";
        App.$("garagePhotoInput").value = "";
        renderPreview();
    };

    App.$("garageCancelCustom").onclick = () => {
        dialog.remove();
    };

    save.onclick = () => {
        if (loading) return;

        const garage = App.state.garage;

        const target = garage.vehicles.find(
            v => v.id === id
        );

        if (!target) return;

        const previous = target.customization;

        target.customization = {
            nickname: nickname.value.trim(),
            color: color.value,
            photo
        };

        if (!App.saveGarage()) {
            target.customization = previous;

            App.toast(
                "Not enough storage to save customization.",
                "error"
            );

            return;
        }

        if (garage.activeVehicleId === id) {
            App.state.vehicle.customization =
                target.customization;

            App.saveStorage(
                App.STORAGE.vehicle,
                App.state.vehicle
            );
        }

        dialog.remove();
        App.renderGarageList();

        App.toast("Vehicle customized.", "success");
    };
};

const garageCustomizationRender = App.renderGarageList;

App.renderGarageList = function (...args) {
    garageCustomizationRender.apply(this, args);

    const panel = App.$("gasgo-garage-list");
    if (!panel) return;

    const items = panel.querySelectorAll(
        ".garage-vehicle-item"
    );

    App.state.garage.vehicles.forEach((vehicle, index) => {
        const item = items[index];
        if (!item) return;

        const custom = vehicle.customization || {};

        if (custom.color) {
            item.style.borderLeft =
                "5px solid " + custom.color;
        }

        if (custom.nickname) {
            const name = document.createElement("h3");

            name.textContent = custom.nickname;
            name.className = "garage-custom-name";

            item.prepend(name);
        }

        if (custom.photo) {
            const image = document.createElement("img");

            image.src = custom.photo;
            image.alt = "Vehicle photo";
            image.className = "garage-custom-photo";

            item.prepend(image);
        }

        const button = document.createElement("button");

        button.className = "secondary full-button mt-10";
        button.textContent = "Customize vehicle";

        button.onclick = () =>
            App.customizeGarageVehicle(vehicle.id);

        item.appendChild(button);
    });
};


/* GASGO GARAGE STORE V1 */

App.GARAGE_PACKAGES = [
    {id: "slots_1", slots: 1, price: 4.99},
    {id: "slots_3", slots: 3, price: 9.99},
    {id: "slots_8", slots: 8, price: 19.99}
];

App.openGarageStore = function () {
    if (App.$("garageStoreDialog")) return;

    const dialog = document.createElement("div");
    dialog.id = "garageStoreDialog";
    dialog.className = "garage-remove-overlay";

    const card = document.createElement("div");
    card.className = "garage-remove-card garage-store-card";

    card.innerHTML = `
        <div class="garage-store-eyebrow">GASGO GARAGE</div>
        <h2>Expand your garage</h2>

        <p class="muted mt-10">
            More vehicles. One-time purchase.
            No subscription.
        </p>

        <div class="garage-store-capacity">
            <span>Current capacity</span>
            <strong id="garageStoreCapacity"></strong>
        </div>

        <div class="garage-store-demo">
            DEMO MODE — No real charges
        </div>

        <div id="garageStorePackages"></div>

        <p class="muted mt-15">
            Purchased spaces are reusable.
            Removing a vehicle does not remove its space.
        </p>

        <button id="garageStoreClose"
                class="secondary full-button mt-15">
            Close
        </button>
    `;

    dialog.appendChild(card);
    document.body.appendChild(dialog);

    App.$("garageStoreCapacity").textContent =
        App.getGarageCapacity() + " vehicles";

    const packages = App.$("garageStorePackages");

    App.GARAGE_PACKAGES.forEach(pack => {
        const item = document.createElement("div");
        item.className = "garage-store-package";

        const heading = document.createElement("h3");

        heading.textContent =
            "+" + pack.slots +
            (pack.slots === 1
                ? " vehicle slot"
                : " vehicle slots");

        const price = document.createElement("strong");
        price.className = "garage-store-price";
        price.textContent = "$" + pack.price.toFixed(2);

        const detail = document.createElement("p");
        detail.className = "muted";

        detail.textContent =
            "Expand to " +
            (App.getGarageCapacity() + pack.slots) +
            " total spaces";

        const buy = document.createElement("button");

        buy.className = "primary full-button mt-10";
        buy.textContent = "Select package";

        buy.onclick = () =>
            App.confirmGaragePurchase(pack.id);

        item.append(heading, price, detail, buy);
        packages.appendChild(item);
    });

    App.$("garageStoreClose").onclick =
        () => dialog.remove();
};

App.confirmGaragePurchase = function (packageId) {
    const pack = App.GARAGE_PACKAGES.find(
        p => p.id === packageId
    );

    if (!pack || App.$("garagePurchaseDialog")) return;

    const dialog = document.createElement("div");

    dialog.id = "garagePurchaseDialog";
    dialog.className = "garage-remove-overlay";
    dialog.style.zIndex = "1000000";

    const card = document.createElement("div");
    card.className = "garage-remove-card";

    card.innerHTML = `
        <h2>Confirm demo purchase</h2>

        <p class="muted mt-10">
            This is a simulated purchase.
            You will not be charged.
        </p>

        <div class="garage-store-capacity">
            <span>Additional spaces</span>
            <strong>+${pack.slots}</strong>
        </div>

        <div class="garage-store-capacity">
            <span>New capacity</span>
            <strong>
                ${App.getGarageCapacity() + pack.slots}
            </strong>
        </div>

        <div class="garage-store-capacity">
            <span>Demo price</span>
            <strong>$${pack.price.toFixed(2)}</strong>
        </div>

        <button id="garagePurchaseConfirm"
                class="primary full-button mt-15">
            Confirm demo purchase
        </button>

        <button id="garagePurchaseCancel"
                class="secondary full-button mt-10">
            Cancel
        </button>
    `;

    dialog.appendChild(card);
    document.body.appendChild(dialog);

    App.$("garagePurchaseCancel").onclick =
        () => dialog.remove();

    const confirm = App.$("garagePurchaseConfirm");

    confirm.onclick = () => {
        confirm.disabled = true;

        const garage = App.state.garage;
        const previous = garage.purchasedSlots;

        garage.purchasedSlots += pack.slots;

        if (!App.saveGarage()) {
            garage.purchasedSlots = previous;
            confirm.disabled = false;

            App.toast(
                "Unable to save your garage spaces.",
                "error"
            );

            return;
        }

        dialog.remove();
        App.$("garageStoreDialog")?.remove();

        App.renderGarageList();

        App.toast(
            "Garage expanded to " +
            App.getGarageCapacity() +
            " vehicle spaces!",
            "success"
        );
    };
};

const garageStoreRender = App.renderGarageList;

App.renderGarageList = function (...args) {
    garageStoreRender.apply(this, args);

    const screen = App.$("screen-car");
    if (!screen) return;

    let store = App.$("gasgo-garage-store");

    if (!store) {
        store = document.createElement("article");

        store.id = "gasgo-garage-store";
        store.className = "card";

        store.innerHTML = `
            <div class="garage-store-eyebrow">
                GASGO GARAGE STORE
            </div>

            <h3>Need more vehicle spaces?</h3>

            <p class="muted mt-10"
               id="garageStoreSummary"></p>

            <button class="primary full-button mt-15"
                    onclick="GasGoApp.openGarageStore()">
                Expand your garage
            </button>
        `;

        const list = App.$("gasgo-garage-list");

        if (list && list.parentNode) {
            list.after(store);
        } else {
            screen.appendChild(store);
        }
    }

    App.$("garageStoreSummary").textContent =
        App.state.garage.vehicles.length +
        "/" + App.getGarageCapacity() +
        " spaces used. Additional spaces from $4.99.";
};


/* GASGO INDIVIDUAL FUEL HISTORY V1 */

App.state.dashboardVehicleFilter = "all";

App.getGarageVehicleName = function (vehicle) {
    if (!vehicle) return "Unknown vehicle";

    return vehicle.customization?.nickname ||
        [vehicle.year, vehicle.make, vehicle.model]
            .filter(Boolean).join(" ");
};

App.getFilteredFuelLogs = function () {
    const filter = App.state.dashboardVehicleFilter;
    const logs = App.state.fuelLogs;

    if (filter === "all") return logs;

    if (filter === "unassigned") {
        return logs.filter(log => !log.vehicleId);
    }

    return logs.filter(
        log => log.vehicleId === filter
    );
};

App.getVehicleFuelStatistics = function (id) {
    const logs = App.state.fuelLogs.filter(
        log => log.vehicleId === id
    );

    const spent = logs.reduce(
        (sum, log) => sum + Number(log.total || 0),
        0
    );

    const liters = logs.reduce(
        (sum, log) => sum + Number(log.liters || 0),
        0
    );

    return {
        spent,
        liters,
        fillUps: logs.length,
        averagePrice: liters > 0 ? spent / liters : 0
    };
};

App.renderDashboardVehicleFilter = function () {
    const spent = App.$("dashSpent");
    if (!spent) return;

    const screen = spent.closest(".screen") ||
        spent.closest('[id^="screen-"]');

    if (!screen) return;

    let panel = App.$("garageDashboardFilter");

    if (!panel) {
        panel = document.createElement("article");
        panel.id = "garageDashboardFilter";
        panel.className = "card";

        panel.innerHTML = `
            <h3>Vehicle statistics</h3>

            <p class="muted mt-10">
                Choose which vehicle expenses to display.
            </p>

            <select id="dashboardVehicleSelect"
                    class="garage-dashboard-select">
            </select>

            <p id="dashboardVehicleNotice"
               class="muted mt-10"></p>
        `;

        const header = screen.querySelector("header");

        if (header) {
            header.after(panel);
        } else {
            screen.prepend(panel);
        }
    }

    const select = App.$("dashboardVehicleSelect");

    select.replaceChildren();

    select.add(new Option("All vehicles", "all"));

    const garage = App.state.garage;

    garage.vehicles.forEach(vehicle => {
        select.add(new Option(
            App.getGarageVehicleName(vehicle),
            vehicle.id
        ));
    });

    const knownIds = new Set(
        garage.vehicles.map(v => v.id)
    );

    const archived = new Map();

    App.state.fuelLogs.forEach(log => {
        if (log.vehicleId && !knownIds.has(log.vehicleId)) {
            archived.set(
                log.vehicleId,
                log.vehicleName || "Previous vehicle"
            );
        }
    });

    archived.forEach((name, id) => {
        select.add(new Option(
            name + " (removed)",
            id
        ));
    });

    if (App.state.fuelLogs.some(log => !log.vehicleId)) {
        select.add(new Option(
            "Unassigned history",
            "unassigned"
        ));
    }

    const valid = Array.from(select.options).some(
        option =>
            option.value === App.state.dashboardVehicleFilter
    );

    if (!valid) {
        App.state.dashboardVehicleFilter = "all";
    }

    select.value = App.state.dashboardVehicleFilter;

    select.onchange = () => {
        App.state.dashboardVehicleFilter = select.value;
        App.renderDashboard();
    };

    const active = garage.vehicles.find(
        v => v.id === garage.activeVehicleId
    );

    App.$("dashboardVehicleNotice").textContent = active
        ? "New fill-ups are saved to: " +
          App.getGarageVehicleName(active)
        : "Add a vehicle to register new fill-ups.";
};

const garageDashboardOriginal = App.renderDashboard;

App.renderDashboard = function (...args) {
    App.renderDashboardVehicleFilter();

    const allLogs = App.state.fuelLogs;
    const filteredLogs = App.getFilteredFuelLogs();

    try {
        App.state.fuelLogs = filteredLogs;
        garageDashboardOriginal.apply(this, args);
    } finally {
        App.state.fuelLogs = allLogs;
    }

    const list = App.$("fuelLogList");

    if (list) {
        const items = list.querySelectorAll(".log-item");

        filteredLogs.slice(0, 30).forEach((log, index) => {
            const item = items[index];
            if (!item) return;

            const vehicle = App.state.garage.vehicles.find(
                v => v.id === log.vehicleId
            );

            const label = document.createElement("div");

            label.className = "garage-log-vehicle";

            label.textContent = vehicle
                ? App.getGarageVehicleName(vehicle)
                : log.vehicleId
                    ? (log.vehicleName || "Previous vehicle") +
                      " (removed)"
                    : "Unassigned vehicle";

            item.querySelector(".log-info")?.appendChild(label);
        });
    }
};

const garageFuelHistorySave = App.saveFuelLog;

App.saveFuelLog = function (...args) {
    if (!App.hasVehicle() ||
        !App.state.garage.activeVehicleId) {

        App.toast(
            "Select a vehicle before logging fuel.",
            "error"
        );

        return;
    }

    return garageFuelHistorySave.apply(this, args);
};

const garageHistorySelect = App.selectGarageVehicle;

App.selectGarageVehicle = function (...args) {
    const result = garageHistorySelect.apply(this, args);

    App.renderDashboard();

    return result;
};

const garageHistoryRender = App.renderGarageList;

App.renderGarageList = function (...args) {
    garageHistoryRender.apply(this, args);

    const panel = App.$("gasgo-garage-list");
    if (!panel) return;

    const items = panel.querySelectorAll(
        ".garage-vehicle-item"
    );

    App.state.garage.vehicles.forEach((vehicle, index) => {
        const item = items[index];
        if (!item) return;

        const stats = App.getVehicleFuelStatistics(
            vehicle.id
        );

        const summary = document.createElement("div");

        summary.className = "garage-fuel-statistics";

        summary.innerHTML = `
            <div>
                <span>Total spent</span>
                <strong>${App.money(stats.spent)}</strong>
            </div>

            <div>
                <span>Fuel purchased</span>
                <strong>${stats.liters.toFixed(1)} L</strong>
            </div>

            <div>
                <span>Fill-ups</span>
                <strong>${stats.fillUps}</strong>
            </div>
        `;

        item.appendChild(summary);

        const history = document.createElement("button");

        history.className = "secondary full-button mt-10";
        history.textContent = "View fuel history";

        history.onclick = () => {
            App.state.dashboardVehicleFilter = vehicle.id;

            const dashboard = App.$("dashSpent")
                ?.closest('[id^="screen-"]');

            if (dashboard) {
                App.showScreen(
                    dashboard.id.replace("screen-", "")
                );
            }

            App.renderDashboard();
        };

        item.appendChild(history);
    });

    App.renderDashboard();
};

const garageHistoryDelete = App.deleteFuelLog;

App.deleteFuelLog = function (...args) {
    const result = garageHistoryDelete.apply(this, args);

    App.renderGarageList();

    return result;
};


/* GASGO MAINTENANCE V1 */

App.STORAGE.maintenance = "gasgoMaintenanceV1";

App.state.maintenance = {
    records: [],
    odometers: {}
};

App.MAINTENANCE_TYPES = [
    "Oil change",
    "Tires & rotation",
    "Battery replacement",
    "Air filter",
    "Brake service",
    "Coolant",
    "Transmission service",
    "Spark plugs",
    "General inspection",
    "Other service"
];

const maintenanceOriginalLoad = App.loadLocalData;

App.loadLocalData = function (...args) {
    maintenanceOriginalLoad.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.maintenance,
        null
    );

    if (saved && Array.isArray(saved.records)) {
        App.state.maintenance = {
            records: saved.records,
            odometers: saved.odometers || {}
        };
    }
};

App.saveMaintenance = function () {
    return App.saveStorage(
        App.STORAGE.maintenance,
        App.state.maintenance
    );
};

App.getMaintenanceRecords = function (id) {
    return App.state.maintenance.records
        .filter(record => record.vehicleId === id)
        .sort((a, b) => b.date.localeCompare(a.date));
};

App.maintenanceToday = function () {
    const now = new Date();

    return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");
};

App.getMaintenanceStatus = function (record) {
    const mileage =
        App.state.maintenance.odometers[record.vehicleId];

    const today = new Date(
        App.maintenanceToday() + "T00:00:00"
    );

    const days = record.nextDate
        ? Math.round(
            (new Date(record.nextDate + "T00:00:00") -
            today) / 86400000
          )
        : Infinity;

    const miles =
        record.nextMileage != null &&
        mileage != null
            ? record.nextMileage - mileage
            : Infinity;

    if (days <= 0 || miles <= 0) {
        return "Due";
    }

    if (days <= 30 || miles <= 500) {
        return "Due soon";
    }

    if (record.nextDate ||
        record.nextMileage != null) {
        return "Scheduled";
    }

    return "No reminder";
};

App.getMaintenanceReminders = function (id) {
    const latest = new Map();

    App.getMaintenanceRecords(id).forEach(record => {
        if (!latest.has(record.type)) {
            latest.set(record.type, record);
        }
    });

    return Array.from(latest.values()).filter(
        record =>
            record.nextDate ||
            record.nextMileage != null
    );
};

App.openMaintenance = function (id) {
    const vehicle = App.state.garage.vehicles.find(
        v => v.id === id
    );

    if (!vehicle) return;

    App.$("maintenanceDialog")?.remove();

    const dialog = document.createElement("div");

    dialog.id = "maintenanceDialog";
    dialog.className = "garage-remove-overlay";

    const card = document.createElement("div");
    card.className =
        "garage-remove-card maintenance-card";

    card.innerHTML = `
        <div class="garage-store-eyebrow">
            GASGO MAINTENANCE
        </div>

        <h2>Vehicle maintenance</h2>

        <p id="maintenanceVehicleName"
           class="muted mt-10"></p>

        <div class="maintenance-section">
            <label>Current odometer (mi)</label>

            <input id="maintenanceOdometer"
                   type="number" min="0"
                   step="1" placeholder="Mileage">

            <button id="maintenanceSaveOdometer"
                    class="secondary full-button mt-10">
                Update mileage
            </button>
        </div>

        <div class="maintenance-section">
            <h3>Maintenance reminders</h3>
            <div id="maintenanceReminders"></div>
        </div>

        <div class="maintenance-section">
            <h3>Service history</h3>
            <p id="maintenanceTotal"
               class="muted mt-10"></p>
            <div id="maintenanceRecords"></div>
        </div>

        <button id="maintenanceAdd"
                class="primary full-button mt-15">
            + Add maintenance record
        </button>

        <button id="maintenanceClose"
                class="secondary full-button mt-10">
            Close
        </button>
    `;

    dialog.appendChild(card);
    document.body.appendChild(dialog);

    App.$("maintenanceVehicleName").textContent =
        App.getGarageVehicleName(vehicle);

    App.$("maintenanceOdometer").value =
        App.state.maintenance.odometers[id] ?? "";

    App.$("maintenanceSaveOdometer").onclick = () => {
        const input = App.$("maintenanceOdometer");
        const value = Number(input.value);

        if (input.value === "" ||
            !Number.isInteger(value) ||
            value < 0) {

            App.toast("Enter a valid mileage.", "error");
            return;
        }

        const old = App.state.maintenance.odometers[id];

        App.state.maintenance.odometers[id] = value;

        if (!App.saveMaintenance()) {
            if (old === undefined) {
                delete App.state.maintenance.odometers[id];
            } else {
                App.state.maintenance.odometers[id] = old;
            }

            App.toast("Unable to save mileage.", "error");
            return;
        }

        App.renderGarageList();
        App.openMaintenance(id);
    };

    App.$("maintenanceAdd").onclick =
        () => App.openMaintenanceForm(id);

    App.$("maintenanceClose").onclick =
        () => dialog.remove();

    const records = App.getMaintenanceRecords(id);

    const total = records.reduce(
        (sum, record) =>
            sum + Number(record.cost || 0),
        0
    );

    App.$("maintenanceTotal").textContent =
        records.length + " services · " +
        App.money(total) + " total spent";

    const reminders = App.getMaintenanceReminders(id);
    const reminderList = App.$("maintenanceReminders");

    if (!reminders.length) {
        reminderList.textContent = "No reminders set.";
    }

    reminders.forEach(record => {
        const item = document.createElement("div");

        item.className = "maintenance-record";

        const title = document.createElement("strong");
        title.textContent = record.type;

        const status = document.createElement("span");

        const state = App.getMaintenanceStatus(record);

        status.className =
            "maintenance-status " +
            state.toLowerCase().replaceAll(" ", "-");

        status.textContent = state;

        const detail = document.createElement("p");
        detail.className = "muted";

        detail.textContent = [
            record.nextDate
                ? "Date: " + record.nextDate
                : "",
            record.nextMileage != null
                ? "Mileage: " + record.nextMileage + " mi"
                : ""
        ].filter(Boolean).join(" · ");

        item.append(title, status, detail);
        reminderList.appendChild(item);
    });

    const list = App.$("maintenanceRecords");

    if (!records.length) {
        list.textContent = "No maintenance recorded yet.";
    }

    records.forEach(record => {
        const item = document.createElement("div");
        item.className = "maintenance-record";

        const title = document.createElement("strong");
        title.textContent = record.type;

        const detail = document.createElement("p");
        detail.className = "muted";

        detail.textContent = [
            record.date,
            record.mileage + " mi",
            App.money(record.cost),
            record.workshop
        ].filter(Boolean).join(" · ");

        const notes = document.createElement("p");
        notes.textContent = record.notes || "";

        const actions = document.createElement("div");
        actions.className = "garage-vehicle-actions";

        const edit = document.createElement("button");
        edit.className = "secondary";
        edit.textContent = "Edit";

        edit.onclick = () =>
            App.openMaintenanceForm(id, record.id);

        const remove = document.createElement("button");
        remove.className = "garage-remove-button";
        remove.textContent = "Remove";

        remove.onclick = () =>
            App.removeMaintenanceRecord(id, record.id);

        actions.append(edit, remove);
        item.append(title, detail, notes, actions);
        list.appendChild(item);
    });
};

App.openMaintenanceForm = function (id, recordId = null) {
    App.$("maintenanceFormDialog")?.remove();

    const existing =
        App.getMaintenanceRecords(id).find(
            r => r.id === recordId
        );

    const dialog = document.createElement("div");

    dialog.id = "maintenanceFormDialog";
    dialog.className = "garage-remove-overlay";
    dialog.style.zIndex = "1000000";

    const card = document.createElement("div");
    card.className =
        "garage-remove-card maintenance-card";

    card.innerHTML = `
        <h2>Maintenance record</h2>

        <form id="maintenanceForm">

            <label>Service type</label>
            <select id="maintenanceType"></select>

            <label>Service date</label>
            <input id="maintenanceDate"
                   type="date" required>

            <label>Mileage (mi)</label>
            <input id="maintenanceMileage"
                   type="number" min="0"
                   step="1" required>

            <label>Cost ($)</label>
            <input id="maintenanceCost"
                   type="number" min="0"
                   step="0.01" required>

            <label>Workshop (optional)</label>
            <input id="maintenanceWorkshop"
                   maxlength="100">

            <label>Notes (optional)</label>
            <textarea id="maintenanceNotes"
                      maxlength="500"></textarea>

            <h3 class="mt-15">Next service reminder</h3>

            <label>Next service date (optional)</label>
            <input id="maintenanceNextDate" type="date">

            <label>Next service mileage (optional)</label>
            <input id="maintenanceNextMileage"
                   type="number" min="0" step="1">

            <button type="submit"
                    class="primary full-button mt-15">
                Save maintenance
            </button>

            <button type="button"
                    id="maintenanceFormCancel"
                    class="secondary full-button mt-10">
                Cancel
            </button>
        </form>
    `;

    dialog.appendChild(card);
    document.body.appendChild(dialog);

    const types = App.$("maintenanceType");

    App.MAINTENANCE_TYPES.forEach(type => {
        types.add(new Option(type, type));
    });

    types.value = existing?.type || "Oil change";

    App.$("maintenanceDate").value =
        existing?.date || App.maintenanceToday();

    App.$("maintenanceMileage").value =
        existing?.mileage ??
        App.state.maintenance.odometers[id] ?? "";

    App.$("maintenanceCost").value =
        existing?.cost ?? 0;

    App.$("maintenanceWorkshop").value =
        existing?.workshop || "";

    App.$("maintenanceNotes").value =
        existing?.notes || "";

    App.$("maintenanceNextDate").value =
        existing?.nextDate || "";

    App.$("maintenanceNextMileage").value =
        existing?.nextMileage ?? "";

    App.$("maintenanceFormCancel").onclick =
        () => dialog.remove();

    App.$("maintenanceForm").onsubmit = event => {
        event.preventDefault();

        const value = key => App.$(key).value;

        const date = value("maintenanceDate");
        const mileage = Number(value("maintenanceMileage"));
        const cost = Number(value("maintenanceCost"));

        const nextDate = value("maintenanceNextDate");

        const nextMileage =
            value("maintenanceNextMileage") === ""
                ? null
                : Number(value("maintenanceNextMileage"));

        if (!date ||
            date > App.maintenanceToday() ||
            !Number.isInteger(mileage) ||
            mileage < 0 ||
            !Number.isFinite(cost) ||
            cost < 0 ||
            (nextDate && nextDate <= date) ||
            (nextMileage !== null &&
                (!Number.isInteger(nextMileage) ||
                 nextMileage <= mileage))) {

            App.toast(
                "Check your service date, mileage and reminder.",
                "error"
            );

            return;
        }

        const record = {
            id: existing?.id || App.createVehicleId(),
            vehicleId: id,
            type: value("maintenanceType"),
            date,
            mileage,
            cost,
            workshop: value("maintenanceWorkshop").trim(),
            notes: value("maintenanceNotes").trim(),
            nextDate,
            nextMileage
        };

        const state = App.state.maintenance;
        const previous = state.records;

        state.records = [
            record,
            ...previous.filter(r => r.id !== record.id)
        ];

        if (!App.saveMaintenance()) {
            state.records = previous;

            App.toast("Unable to save service.", "error");
            return;
        }

        dialog.remove();

        App.renderGarageList();
        App.openMaintenance(id);

        App.toast("Maintenance saved.", "success");
    };
};

App.removeMaintenanceRecord = function (id, recordId) {
    if (App.$("maintenanceRemoveDialog")) return;

    const dialog = document.createElement("div");

    dialog.id = "maintenanceRemoveDialog";
    dialog.className = "garage-remove-overlay";
    dialog.style.zIndex = "1000000";

    dialog.innerHTML = `
        <div class="garage-remove-card">
            <h2>Remove maintenance record?</h2>

            <p class="muted mt-10">
                This service and its reminder will be removed.
            </p>

            <button id="maintenanceConfirmRemove"
                    class="garage-danger full-button mt-15">
                Remove record
            </button>

            <button id="maintenanceCancelRemove"
                    class="secondary full-button mt-10">
                Cancel
            </button>
        </div>
    `;

    document.body.appendChild(dialog);

    App.$("maintenanceCancelRemove").onclick =
        () => dialog.remove();

    App.$("maintenanceConfirmRemove").onclick = () => {
        const state = App.state.maintenance;
        const previous = state.records;

        state.records = previous.filter(
            r => r.id !== recordId || r.vehicleId !== id
        );

        if (!App.saveMaintenance()) {
            state.records = previous;
            App.toast("Unable to remove record.", "error");
            return;
        }

        dialog.remove();

        App.renderGarageList();
        App.openMaintenance(id);
    };
};

const maintenanceGarageRender = App.renderGarageList;

App.renderGarageList = function (...args) {
    maintenanceGarageRender.apply(this, args);

    const panel = App.$("gasgo-garage-list");
    if (!panel) return;

    const items = panel.querySelectorAll(
        ".garage-vehicle-item"
    );

    App.state.garage.vehicles.forEach((vehicle, index) => {
        const item = items[index];
        if (!item) return;

        const reminders =
            App.getMaintenanceReminders(vehicle.id);

        const due = reminders.filter(
            r => App.getMaintenanceStatus(r) === "Due"
        ).length;

        const soon = reminders.filter(
            r => App.getMaintenanceStatus(r) === "Due soon"
        ).length;

        const button = document.createElement("button");

        button.className =
            "secondary full-button mt-10";

        button.textContent = due
            ? "Maintenance - " + due + " due"
            : soon
                ? "Maintenance - " + soon + " due soon"
                : "Vehicle maintenance";

        button.onclick = () =>
            App.openMaintenance(vehicle.id);

        if (due) button.style.color = "#e05252";

        item.appendChild(button);
    });
};


/* GASGO FAVORITES V2 */

App.isFavoriteStation = function(id) {
    return App.state.favorites.some(
        favorite => String(favorite) === String(id)
    );
};

App.toggleFavoriteStation = function(station) {
    if (!station || station.demo) return;

    const previous = [...App.state.favorites];
    const exists = App.isFavoriteStation(station.id);

    App.state.favorites = exists
        ? previous.filter(id => String(id) !== String(station.id))
        : [...previous, station.id];

    if (!App.saveStorage(
        App.STORAGE.favorites,
        App.state.favorites
    )) {
        App.state.favorites = previous;
        App.toast("Unable to save favorites.", "error");
        return;
    }

    App.renderStationSheet();
    App.renderFavoritesButton();

    if (App.$("gasgoFavoritesDialog")) {
        App.openFavoriteStations();
    }

    App.toast(
        exists ? "Removed from favorites" : "Station saved",
        "success"
    );
};

App.renderFavoritesButton = function() {
    const screen = App.$("screen-stations");
    if (!screen) return;

    let button = App.$("gasgoFavoritesButton");

    if (!button) {
        button = document.createElement("button");
        button.id = "gasgoFavoritesButton";
        button.className = "secondary full-button mt-10";
        button.onclick = () => App.openFavoriteStations();

        const header = screen.querySelector("header");

        if (header) header.after(button);
        else screen.prepend(button);
    }

    button.textContent =
        "Favorites (" + App.state.favorites.length + ")";
};

App.favoriteSort = "saved";

App.openFavoriteStations = function() {
    App.$("gasgoFavoritesDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoFavoritesDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className = "garage-remove-card favorites-panel";

    panel.innerHTML = `
        <h2>Favorite Stations</h2>
        <p class="muted mt-10">
            Your saved fuel stations and EV chargers.
        </p>

        <select id="gasgoFavoriteSort">
            <option value="saved">Recently saved</option>
            <option value="cheap">Lowest fuel price</option>
            <option value="closest">Closest location</option>
        </select>

        <p class="muted mt-10">
            Fuel prices are estimates. Distances are
            straight-line estimates when location is available.
        </p>

        <div id="gasgoFavoriteList"></div>

        <button id="gasgoCloseFavorites"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("gasgoCloseFavorites").onclick =
        () => overlay.remove();

    const sort = App.$("gasgoFavoriteSort");
    sort.value = App.favoriteSort;

    sort.onchange = () => {
        App.favoriteSort = sort.value;
        App.openFavoriteStations();
    };

    const catalog = new Map(
        App.state.stations.map(s => [String(s.id), s])
    );

    let favorites = [...App.state.favorites]
        .reverse()
        .map(id => ({
            id,
            station: catalog.get(String(id))
        }));

    if (App.favoriteSort === "cheap") {
        favorites.sort((a,b) =>
            GasGoData.getPriceForFuel(
                a.station || {}, App.state.selectedFuel
            ) -
            GasGoData.getPriceForFuel(
                b.station || {}, App.state.selectedFuel
            )
        );
    }

    if (
        App.favoriteSort === "closest" &&
        App.state.userLocation
    ) {
        favorites.sort((a,b) =>
            (a.station
                ? App.getStationDistance(a.station)
                : Infinity) -
            (b.station
                ? App.getStationDistance(b.station)
                : Infinity)
        );
    }

    const list = App.$("gasgoFavoriteList");

    if (!favorites.length) {
        list.innerHTML = `
            <div class="favorites-empty">
                <h3>No saved stations</h3>
                <p class="muted">
                    Select a location on the map
                    and save it to your favorites.
                </p>
            </div>
        `;
        return;
    }

    favorites.forEach(({id, station}) => {
        const item = document.createElement("article");
        item.className = "favorite-station-item";

        const name = document.createElement("h3");
        name.textContent = station
            ? station.name
            : "Unavailable location";

        item.appendChild(name);

        const info = document.createElement("p");
        info.className = "muted";

        if (station) {
            const distance = App.getStationDistance(station);

            info.textContent = [
                station.brand,
                station.municipality,
                distance !== null
                    ? App.formatDistance(distance)
                    : ""
            ].filter(Boolean).join(" • ");
        } else {
            info.textContent =
                "Not found in the current catalog.";
        }

        item.appendChild(info);

        if (station?.type === "fuel") {
            const prices = document.createElement("div");
            prices.className = "favorite-price-grid";

            ["regular", "premium", "diesel"].forEach(fuel => {
                const cell = document.createElement("div");
                const label = document.createElement("span");
                label.textContent = fuel;

                const price = document.createElement("strong");
                const value = GasGoData.getPriceForFuel(
                    station, fuel
                );

                price.textContent = Number.isFinite(value)
                    ? App.money(value) + "/L"
                    : "N/A";

                cell.append(label, price);
                prices.appendChild(cell);
            });

            item.appendChild(prices);
        }

        if (station?.type === "ev") {
            const ev = document.createElement("p");
            ev.textContent = "EV charging location";
            item.appendChild(ev);
        }

        const actions = document.createElement("div");
        actions.className = "favorite-actions";

        if (station) {
            const view = document.createElement("button");
            view.className = "secondary";
            view.textContent = "View";
            view.onclick = () => {
                overlay.remove();
                App.state.selectedStation = station;
                App.showScreen("stations");
                App.renderStationSheet();
                App.state.map?.setView(
                    [station.lat, station.lon], 15
                );
                App.$("stationSheet")?.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest"
                });
            };

            const directions = document.createElement("button");
            directions.className = "primary";
            directions.textContent = "Directions";
            directions.onclick = () => {
                window.open(
                    GasGoData.getGoogleMapsURL(station),
                    "_blank",
                    "noopener,noreferrer"
                );
            };

            actions.append(view, directions);
        }

        const remove = document.createElement("button");
        remove.className = "secondary favorite-remove";
        remove.textContent = "Remove";
        remove.onclick = () => {
            App.toggleFavoriteStation(station || {id});
        };

        actions.appendChild(remove);
        item.appendChild(actions);
        list.appendChild(item);
    });
};

const favoritesOriginalScreen = App.showScreen;

App.showScreen = function(...args) {
    const result = favoritesOriginalScreen.apply(this, args);
    App.renderFavoritesButton();
    return result;
};


/* GASGO FAVORITE CONTROL V1 */

App.updateFavoriteControl = function() {
    const button = document.getElementById(
        "gasgoFavoriteControl"
    );

    if (!button) return;

    const station = App.state.selectedStation;

    button.disabled = !station;

    if (!station) {
        button.textContent = "Select a station to save";
        return;
    }

    const saved = App.isFavoriteStation(station.id);

    button.textContent = saved
        ? "★ Remove " + station.name + " from favorites"
        : "☆ Save " + station.name + " to favorites";

    button.setAttribute("aria-pressed", String(saved));

    button.onclick = function() {
        App.toggleFavoriteStation(station);
        App.updateFavoriteControl();
    };
};

const favoriteControlSheet = App.renderStationSheet;

App.renderStationSheet = function(...args) {
    try {
        return favoriteControlSheet.apply(this, args);
    } finally {
        App.updateFavoriteControl();
    }
};

document.addEventListener("DOMContentLoaded", function() {
    App.updateFavoriteControl();
});


/* GASGO PRICE HISTORY V1 */

App.STORAGE.priceHistory = "gasgoPriceHistoryV1";
App.state.priceHistory = {};
App.historyFuel = "regular";
App.historyDays = 30;

const historyLoadLocal = App.loadLocalData;

App.loadLocalData = function(...args) {
    historyLoadLocal.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.priceHistory, {}
    );

    App.state.priceHistory =
        saved && typeof saved === "object"
        && !Array.isArray(saved) ? saved : {};
};

App.recordStationPrices = function() {
    const today = new Date().toLocaleDateString(
        "en-CA",
        {timeZone: "America/Puerto_Rico"}
    );

    const cutoff = Date.now() - 90 * 86400000;
    const history = App.state.priceHistory;

    Object.keys(history).forEach(id => {
        history[id] = history[id].filter(record =>
            Date.parse(record.date) >= cutoff
        );

        if (!history[id].length) delete history[id];
    });

    App.state.stations.forEach(station => {
        if (station.type !== "fuel" || station.demo) return;

        const prices = {};

        ["regular", "premium", "diesel"].forEach(fuel => {
            const price = GasGoData.getPriceForFuel(
                station, fuel
            );

            if (Number.isFinite(price) && price > 0) {
                prices[fuel] = price;
            }
        });

        if (!Object.keys(prices).length) return;

        const records = history[station.id] || [];

        const existing = records.findIndex(
            record => record.date === today
        );

        const record = {
            date: today,
            prices,
            source: "estimate"
        };

        if (existing >= 0) records[existing] = record;
        else records.push(record);

        history[station.id] = records;
    });

    return App.saveStorage(
        App.STORAGE.priceHistory, history
    );
};

const historyOriginalLoad = App.loadStations;

App.loadStations = async function(...args) {
    const result = await historyOriginalLoad.apply(
        this, args
    );

    if (App.state.stationsLoaded) {
        App.recordStationPrices();
    }

    return result;
};

App.updatePriceHistoryButton = function() {
    const button = App.$("gasgoPriceHistoryButton");

    if (!button) return;

    const station = App.state.selectedStation;

    button.disabled = !station
        || station.type !== "fuel"
        || station.demo;

    button.textContent = button.disabled
        ? "Price History"
        : "Price History - " + station.name;

    button.onclick = () => {
        if (!button.disabled) {
            App.openPriceHistory(station);
        }
    };
};

const historyOriginalSheet = App.renderStationSheet;

App.renderStationSheet = function(...args) {
    try {
        return historyOriginalSheet.apply(this, args);
    } finally {
        App.updatePriceHistoryButton();
    }
};

App.openPriceHistory = function(station) {
    if (!station || station.type !== "fuel") return;

    App.$("gasgoPriceHistoryDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoPriceHistoryDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card price-history-panel";

    panel.innerHTML = `
        <h2>Price History</h2>
        <h3 id="historyStationName"></h3>

        <p class="muted mt-10">
            Estimated prices, not verified pump prices.
            One recorded estimate per day.
        </p>

        <div class="history-selectors">
            <select id="historyFuel">
                <option value="regular">Regular</option>
                <option value="premium">Premium</option>
                <option value="diesel">Diesel</option>
            </select>

            <select id="historyDays">
                <option value="7">7 days</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
            </select>
        </div>

        <div id="historyStatistics"></div>
        <div id="historyChart"></div>
        <div id="historyRecords"></div>

        <button id="historyClose"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("historyStationName").textContent =
        station.name;

    App.$("historyFuel").value = App.historyFuel;
    App.$("historyDays").value = String(App.historyDays);

    App.$("historyFuel").onchange = value => {
        App.historyFuel = value.target.value;
        App.renderPriceHistory(station);
    };

    App.$("historyDays").onchange = value => {
        App.historyDays = Number(value.target.value);
        App.renderPriceHistory(station);
    };

    App.$("historyClose").onclick =
        () => overlay.remove();

    App.renderPriceHistory(station);
};

App.renderPriceHistory = function(station) {
    const fuel = App.historyFuel;
    const cutoff = Date.now()
        - App.historyDays * 86400000;

    const records = (
        App.state.priceHistory[station.id] || []
    ).filter(record =>
        Date.parse(record.date) >= cutoff
        && Number.isFinite(record.prices[fuel])
    ).sort((a,b) => a.date.localeCompare(b.date));

    const stats = App.$("historyStatistics");
    const chart = App.$("historyChart");
    const list = App.$("historyRecords");

    stats.replaceChildren();
    chart.replaceChildren();
    list.replaceChildren();

    if (!records.length) {
        chart.innerHTML = `
            <div class="history-empty">
                No price records available yet.
            </div>
        `;
        return;
    }

    const values = records.map(r => r.prices[fuel]);
    const current = values[values.length - 1];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const average = values.reduce(
        (a,b) => a + b, 0
    ) / values.length;

    const change = values.length > 1
        ? current - values[values.length - 2]
        : null;

    const format = value => "$" + (Math.floor(value * 100 + 1e-9) / 100).toFixed(2);

    stats.className = "history-stat-grid";

    [
        ["Latest", format(current)],
        ["Lowest", format(min)],
        ["Highest", format(max)],
        ["Average", format(average)],
        ["Change", change === null
            ? "N/A"
            : (change > 0 ? "+" : "")
                + (change * 100).toFixed(1) + "¢"],
        ["Records", String(records.length)]
    ].forEach(([label,value]) => {
        const cell = document.createElement("div");
        const title = document.createElement("span");
        const number = document.createElement("strong");

        title.textContent = label;
        number.textContent = value;

        cell.append(title, number);
        stats.appendChild(cell);
    });

    if (records.length === 1) {
        chart.innerHTML = `
            <div class="history-empty">
                First price recorded.
                More daily records are needed
                to display a price trend.
            </div>
        `;
    } else {
        const low = min - 0.01;
        const high = max + 0.01;

        const start = Date.parse(records[0].date);
        const end = Date.parse(
            records[records.length - 1].date
        );

        const points = records.map(record => {
            const x = 20 + (
                (Date.parse(record.date) - start)
                / Math.max(end - start, 1)
            ) * 280;

            const y = 15 + (
                (high - record.prices[fuel])
                / (high - low)
            ) * 125;

            return [x,y];
        });

        chart.innerHTML = `
            <div class="history-chart-label">
                Estimated USD per liter
            </div>
            <svg viewBox="0 0 320 160"
                role="img"
                aria-label="Estimated fuel price history">

                <path d="M20 15 V140 H300"
                    fill="none"
                    stroke="currentColor"
                    opacity=".25"/>

                <polyline
                    points="${points.map(p =>
                        p.join(",")
                    ).join(" ")}"
                    fill="none"
                    stroke="#22c55e"
                    stroke-width="2.5"
                    stroke-linejoin="round"/>

                ${points.map(([x,y]) => `
                    <circle cx="${x}" cy="${y}"
                        r="3" fill="#22c55e"/>
                `).join("")}
            </svg>

            <div class="history-chart-dates">
                <span>${App.escape(records[0].date)}</span>
                <span>${App.escape(
                    records[records.length - 1].date
                )}</span>
            </div>
        `;
    }

    [...records].reverse().forEach(record => {
        const row = document.createElement("div");
        row.className = "history-record";

        const date = document.createElement("span");
        date.textContent = record.date;

        const price = document.createElement("strong");
        price.textContent =
            format(record.prices[fuel]) + "/L";

        row.append(date, price);
        list.appendChild(row);
    });
};


/* GASGO PRICE ALERTS V1 */

App.STORAGE.priceAlerts = "gasgoPriceAlertsV1";
App.state.priceAlerts = [];

App.formatAlertPrice = function(value) {
    return "$" + (
        Math.floor(value * 100 + 1e-9) / 100
    ).toFixed(2);
};

const alertsOriginalLocal = App.loadLocalData;

App.loadLocalData = function(...args) {
    alertsOriginalLocal.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.priceAlerts, []
    );

    App.state.priceAlerts =
        Array.isArray(saved) ? saved : [];
};

App.savePriceAlerts = function() {
    return App.saveStorage(
        App.STORAGE.priceAlerts,
        App.state.priceAlerts
    );
};

App.getAlertStation = function(id) {
    return App.state.stations.find(
        station => String(station.id) === String(id)
    );
};

App.checkPriceAlerts = function() {
    let triggered = 0;

    const previous = JSON.stringify(
        App.state.priceAlerts
    );

    App.state.priceAlerts.forEach(alert => {
        if (!alert.enabled) return;

        const station = App.getAlertStation(
            alert.stationId
        );

        if (!station || station.demo) return;

        const price = GasGoData.getPriceForFuel(
            station, alert.fuel
        );

        if (!Number.isFinite(price) || price <= 0) {
            return;
        }

        alert.lastPrice = price;
        alert.lastChecked = new Date().toISOString();

        const reached = price <= alert.target + 1e-9;

        if (reached && !alert.reached) {
            alert.triggeredAt = new Date().toISOString();
            alert.unread = true;
            triggered++;
        }

        alert.reached = reached;
    });

    if (!App.savePriceAlerts()) {
        App.state.priceAlerts = JSON.parse(previous);
        App.toast("Unable to save price alerts.", "error");
        return;
    }

    App.updatePriceAlertsButtons();

    if (triggered) {
        App.toast(
            triggered + " estimated price alert"
            + (triggered === 1 ? "" : "s")
            + " reached!",
            "success"
        );
    }
};

const alertsOriginalStations = App.loadStations;

App.loadStations = async function(...args) {
    const result = await alertsOriginalStations.apply(
        this, args
    );

    if (App.state.stationsLoaded) {
        App.checkPriceAlerts();
    }

    return result;
};

App.updatePriceAlertsButtons = function() {
    const manage = App.$("gasgoManageAlerts");
    const create = App.$("gasgoCreateAlert");
    const station = App.state.selectedStation;

    const unread = App.state.priceAlerts.filter(
        alert => alert.unread
    ).length;

    if (manage) {
        manage.textContent = "Price Alerts ("
            + App.state.priceAlerts.length + ")"
            + (unread ? " - " + unread + " new" : "");
    }

    if (create) {
        create.disabled = !station
            || station.type !== "fuel"
            || station.demo;
    }
};

const alertsOriginalSheet = App.renderStationSheet;

App.renderStationSheet = function(...args) {
    try {
        return alertsOriginalSheet.apply(this, args);
    } finally {
        App.updatePriceAlertsButtons();
    }
};

const alertsOriginalScreen = App.showScreen;

App.showScreen = function(...args) {
    const result = alertsOriginalScreen.apply(
        this, args
    );

    App.updatePriceAlertsButtons();

    return result;
};

App.openPriceAlertForm = function(
    station = App.state.selectedStation,
    alertId = null
) {
    if (!station || station.type !== "fuel"
        || station.demo) return;

    const existing = App.state.priceAlerts.find(
        alert => alert.id === alertId
    );

    App.$("gasgoAlertForm")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoAlertForm";
    overlay.className = "garage-remove-overlay";
    overlay.style.zIndex = "1000000";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card price-alert-panel";

    panel.innerHTML = `
        <h2>${existing ? "Edit" : "Create"} Price Alert</h2>
        <h3 id="alertStationName"></h3>

        <label>Fuel type</label>

        <select id="alertFuel">
            <option value="regular">Regular</option>
            <option value="premium">Premium</option>
            <option value="diesel">Diesel</option>
        </select>

        <p id="alertCurrentPrice" class="muted mt-10"></p>

        <label>Target price (USD/L)</label>

        <input id="alertTarget"
            type="number"
            min="0.01"
            max="10"
            step="0.01"
            inputmode="decimal"
            placeholder="0.85">

        <p class="muted mt-10">
            Alerts use estimated fuel prices and are
            checked when GasGo loads station data.
        </p>

        <button id="alertSave"
            class="primary full-button mt-15">
            Save alert
        </button>

        <button id="alertCancel"
            class="secondary full-button mt-10">
            Cancel
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("alertStationName").textContent =
        station.name;

    const fuel = App.$("alertFuel");
    const target = App.$("alertTarget");

    fuel.value = existing?.fuel
        || App.state.selectedFuel
        || "regular";

    function updateCurrent() {
        const price = GasGoData.getPriceForFuel(
            station, fuel.value
        );

        App.$("alertCurrentPrice").textContent =
            Number.isFinite(price) && price > 0
                ? "Current estimate: "
                    + App.formatAlertPrice(price) + "/L"
                : "Current estimate unavailable";
    }

    fuel.onchange = updateCurrent;
    updateCurrent();

    if (existing) {
        target.value = existing.target.toFixed(2);
    }

    App.$("alertCancel").onclick =
        () => overlay.remove();

    App.$("alertSave").onclick = () => {
        const value = Number(target.value);

        if (!Number.isFinite(value)
            || value < 0.01
            || value > 10
            || Math.abs(value * 100
                - Math.round(value * 100)) > 1e-6) {
            App.toast(
                "Enter a valid price with two decimals.",
                "error"
            );
            return;
        }

        const duplicate = App.state.priceAlerts.some(
            alert => alert.id !== alertId
                && alert.stationId === station.id
                && alert.fuel === fuel.value
        );

        if (duplicate) {
            App.toast(
                "An alert already exists for this fuel.",
                "error"
            );
            return;
        }

        const previous = [...App.state.priceAlerts];

        const record = {
            id: existing?.id
                || App.createVehicleId(),
            stationId: station.id,
            stationName: station.name,
            fuel: fuel.value,
            target: Math.round(value * 100) / 100,
            enabled: existing?.enabled ?? true,
            reached: false,
            unread: false,
            createdAt: existing?.createdAt
                || new Date().toISOString()
        };

        App.state.priceAlerts = [
            ...previous.filter(
                alert => alert.id !== record.id
            ),
            record
        ];

        if (!App.savePriceAlerts()) {
            App.state.priceAlerts = previous;
            App.toast("Unable to save alert.", "error");
            return;
        }

        overlay.remove();

        App.checkPriceAlerts();
        App.openPriceAlerts();
    };
};

App.openPriceAlerts = function() {
    App.$("gasgoAlertsDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoAlertsDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card price-alert-panel";

    panel.innerHTML = `
        <h2>Price Alerts</h2>

        <p class="muted mt-10">
            Manage your estimated fuel price targets.
        </p>

        <div id="gasgoAlertsList"></div>

        <button id="gasgoCloseAlerts"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("gasgoCloseAlerts").onclick =
        () => overlay.remove();

    const list = App.$("gasgoAlertsList");

    if (!App.state.priceAlerts.length) {
        list.innerHTML = `
            <div class="history-empty">
                No price alerts yet.
                Select a fuel station on the map
                to create one.
            </div>
        `;
        return;
    }

    App.state.priceAlerts.forEach(alert => {
        const station = App.getAlertStation(
            alert.stationId
        );

        const item = document.createElement("article");
        item.className = "price-alert-item";

        const title = document.createElement("h3");
        title.textContent =
            station?.name || alert.stationName;

        const fuel = document.createElement("p");
        fuel.className = "alert-fuel-label";
        fuel.textContent = alert.fuel;

        const status = document.createElement("div");
        status.className = "price-alert-status";

        if (!alert.enabled) {
            status.textContent = "Paused";
        } else if (!station) {
            status.textContent = "Station unavailable";
        } else if (alert.reached) {
            status.textContent = "Target reached";
            status.classList.add("alert-reached");
        } else {
            status.textContent = "Monitoring";
        }

        const values = document.createElement("div");
        values.className = "alert-price-values";

        const current = station
            ? GasGoData.getPriceForFuel(
                station, alert.fuel
            )
            : Infinity;

        [
            ["Target", App.formatAlertPrice(alert.target)],
            ["Current estimate",
                Number.isFinite(current) && current > 0
                    ? App.formatAlertPrice(current)
                    : "N/A"]
        ].forEach(([label,value]) => {
            const cell = document.createElement("div");
            const span = document.createElement("span");
            const strong = document.createElement("strong");

            span.textContent = label;
            strong.textContent = value;

            cell.append(span,strong);
            values.appendChild(cell);
        });

        item.append(title,fuel,status,values);

        if (alert.unread) {
            const notice = document.createElement("p");
            notice.className = "alert-new-notice";
            notice.textContent = "New price alert";
            item.appendChild(notice);
        }

        const actions = document.createElement("div");
        actions.className = "favorite-actions";

        function action(label, handler) {
            const button = document.createElement("button");
            button.className = "secondary";
            button.textContent = label;
            button.onclick = handler;
            actions.appendChild(button);
            return button;
        }

        function update(changes) {
            const previous = [...App.state.priceAlerts];

            App.state.priceAlerts = previous.map(a =>
                a.id === alert.id
                    ? {...a,...changes}
                    : a
            );

            if (!App.savePriceAlerts()) {
                App.state.priceAlerts = previous;
                App.toast("Unable to update alert.", "error");
                return;
            }

            App.checkPriceAlerts();
            App.openPriceAlerts();
        }

        if (station) {
            action("Edit", () =>
                App.openPriceAlertForm(station, alert.id)
            );
        }

        action(
            alert.enabled ? "Pause" : "Resume",
            () => update({enabled: !alert.enabled})
        );

        if (alert.unread) {
            action("Mark read", () =>
                update({unread: false})
            );
        }

        const remove = action("Remove", () => {
            const previous = [...App.state.priceAlerts];

            App.state.priceAlerts = previous.filter(
                a => a.id !== alert.id
            );

            if (!App.savePriceAlerts()) {
                App.state.priceAlerts = previous;
                App.toast("Unable to remove alert.", "error");
                return;
            }

            App.updatePriceAlertsButtons();
            App.openPriceAlerts();
        });

        remove.classList.add("favorite-remove");

        item.appendChild(actions);
        list.appendChild(item);
    });
};


/* GASGO COMMUNITY REPORTS V1 */

App.STORAGE.communityReports = "gasgoCommunityReportsV1";
App.state.communityReports = [];

const reportsOriginalLocal = App.loadLocalData;

App.loadLocalData = function(...args) {
    reportsOriginalLocal.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.communityReports, []
    );

    App.state.communityReports =
        Array.isArray(saved) ? saved : [];
};

App.saveCommunityReports = function() {
    return App.saveStorage(
        App.STORAGE.communityReports,
        App.state.communityReports
    );
};

App.getStationReports = function(id) {
    return App.state.communityReports
        .filter(report =>
            String(report.stationId) === String(id)
        )
        .sort((a,b) =>
            b.createdAt.localeCompare(a.createdAt)
        );
};

App.updateCommunityButtons = function() {
    const station = App.state.selectedStation;
    const create = App.$("gasgoCreateReport");
    const view = App.$("gasgoViewReports");

    const available = Boolean(
        station && !station.demo
    );

    if (create) create.disabled = !available;

    if (view) {
        view.disabled = !available;

        const count = available
            ? App.getStationReports(station.id).length
            : 0;

        view.textContent =
            "Community Reports (" + count + ")";
    }
};

const reportsOriginalSheet = App.renderStationSheet;

App.renderStationSheet = function(...args) {
    try {
        return reportsOriginalSheet.apply(this, args);
    } finally {
        App.updateCommunityButtons();
    }
};

App.openCommunityReport = function(
    station = App.state.selectedStation
) {
    if (!station || station.demo) return;

    App.$("gasgoReportForm")?.remove();

    let photo = "";
    let loading = false;

    const overlay = document.createElement("div");
    overlay.id = "gasgoReportForm";
    overlay.className = "garage-remove-overlay";
    overlay.style.zIndex = "1000000";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card community-report-panel";

    panel.innerHTML = `
        <h2>Report Station</h2>
        <h3 id="reportStationName"></h3>

        <label>Report type</label>

        <select id="reportType">
            ${station.type === "fuel" ? `
                <option value="price">Fuel prices</option>
                <option value="no-fuel">Out of fuel</option>
            ` : `
                <option value="charger">Charger unavailable</option>
            `}
            <option value="closed">Station closed</option>
            <option value="open">Station open</option>
            <option value="other">Other issue</option>
        </select>

        <div id="reportPriceFields">
            <label>Regular (USD/L)</label>
            <input id="reportRegular" type="number"
                min="0.01" max="10" step="0.01"
                inputmode="decimal" placeholder="0.89">

            <label>Premium (USD/L)</label>
            <input id="reportPremium" type="number"
                min="0.01" max="10" step="0.01"
                inputmode="decimal" placeholder="1.05">

            <label>Diesel (USD/L)</label>
            <input id="reportDiesel" type="number"
                min="0.01" max="10" step="0.01"
                inputmode="decimal" placeholder="0.97">

            <p class="muted mt-10">
                Enter only the prices you observed.
            </p>
        </div>

        <label>Photo evidence (optional)</label>

        <input id="reportPhoto" type="file"
            accept="image/*">

        <div id="reportPhotoPreview"></div>

        <button id="reportRemovePhoto"
            class="secondary full-button mt-10"
            hidden>
            Remove photo
        </button>

        <label>Additional details</label>

        <textarea id="reportNotes"
            maxlength="300"
            rows="3"
            placeholder="Describe what you observed."></textarea>

        <div class="community-notice">
            Reports are saved on this device.
            They are not publicly shared or verified.
            Avoid including people, license plates
            or personal information in photos.
        </div>

        <button id="reportSubmit"
            class="primary full-button mt-15">
            Submit report
        </button>

        <button id="reportCancel"
            class="secondary full-button mt-10">
            Cancel
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("reportStationName").textContent =
        station.name;

    const type = App.$("reportType");
    const preview = App.$("reportPhotoPreview");
    const photoInput = App.$("reportPhoto");
    const removePhoto = App.$("reportRemovePhoto");
    const submit = App.$("reportSubmit");

    function updateType() {
        App.$("reportPriceFields").hidden =
            type.value !== "price";
    }

    type.onchange = updateType;
    updateType();

    photoInput.onchange = async () => {
        const file = photoInput.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            App.toast("Select a valid image.", "error");
            return;
        }

        if (file.size > 20 * 1024 * 1024) {
            App.toast("Image is too large.", "error");
            return;
        }

        loading = true;
        submit.disabled = true;
        removePhoto.disabled = true;

        try {
            const result = await App.resizeGaragePhoto(file);

            if (!overlay.isConnected) return;

            photo = result;

            preview.replaceChildren();

            const img = document.createElement("img");
            img.src = photo;
            img.alt = "Report photo preview";

            preview.appendChild(img);
            removePhoto.hidden = false;

        } catch (error) {
            App.toast(
                "Unable to process this image.",
                "error"
            );
        } finally {
            loading = false;
            submit.disabled = false;
            removePhoto.disabled = false;
        }
    };

    removePhoto.onclick = () => {
        photo = "";
        photoInput.value = "";
        preview.replaceChildren();
        removePhoto.hidden = true;
    };

    App.$("reportCancel").onclick =
        () => overlay.remove();

    submit.onclick = () => {
        if (loading) return;

        const prices = {};
        const notes = App.$("reportNotes").value.trim();

        if (type.value === "price") {
            for (const fuel of [
                "regular", "premium", "diesel"
            ]) {
                const field = App.$(
                    "report" + fuel[0].toUpperCase()
                    + fuel.slice(1)
                );

                const raw = field.value.trim();

                if (!raw) continue;

                const value = Number(raw);

                if (!Number.isFinite(value)
                    || value < 0.01
                    || value > 10
                    || Math.abs(value * 100
                        - Math.round(value * 100)) > 1e-6) {
                    App.toast(
                        "Enter valid prices with two decimals.",
                        "error"
                    );
                    return;
                }

                prices[fuel] =
                    Math.round(value * 100) / 100;
            }

            if (!Object.keys(prices).length) {
                App.toast(
                    "Enter at least one fuel price.",
                    "error"
                );
                return;
            }
        }

        if (type.value === "other" && !notes) {
            App.toast("Describe the issue.", "error");
            return;
        }

        const previous = [...App.state.communityReports];

        const report = {
            id: App.createVehicleId(),
            stationId: station.id,
            stationName: station.name,
            type: type.value,
            prices,
            notes,
            photo,
            createdAt: new Date().toISOString(),
            verification: "unverified",
            source: "local-user"
        };

        App.state.communityReports = [
            report, ...previous
        ];

        if (!App.saveCommunityReports()) {
            App.state.communityReports = previous;

            App.toast(
                "Unable to save report. Storage may be full.",
                "error"
            );

            return;
        }

        overlay.remove();
        App.updateCommunityButtons();
        App.openCommunityReports(station);

        App.toast("Report saved on this device.", "success");
    };
};

App.openCommunityReports = function(
    station = App.state.selectedStation
) {
    if (!station || station.demo) return;

    App.$("gasgoReportsDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoReportsDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card community-report-panel";

    panel.innerHTML = `
        <h2>Community Reports</h2>
        <h3 id="reportsStationName"></h3>

        <div class="community-notice">
            Local reports only. Prices and station
            conditions have not been verified.
        </div>

        <button id="reportsAdd"
            class="primary full-button mt-10">
            + New report
        </button>

        <div id="gasgoReportsList"></div>

        <button id="reportsClose"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("reportsStationName").textContent =
        station.name;

    App.$("reportsAdd").onclick =
        () => App.openCommunityReport(station);

    App.$("reportsClose").onclick =
        () => overlay.remove();

    const reports = App.getStationReports(station.id);
    const list = App.$("gasgoReportsList");

    if (!reports.length) {
        list.innerHTML = `
            <div class="history-empty">
                No reports for this station yet.
            </div>
        `;
        return;
    }

    const labels = {
        price: "Fuel price report",
        "no-fuel": "Out of fuel",
        closed: "Station closed",
        open: "Station open",
        charger: "Charger unavailable",
        other: "Other issue"
    };

    reports.forEach(report => {
        const item = document.createElement("article");
        item.className = "community-report-item";

        const title = document.createElement("h3");
        title.textContent =
            labels[report.type] || "Station report";

        const status = document.createElement("span");
        status.className = "community-unverified";
        status.textContent = "Unverified";

        const date = document.createElement("p");
        date.className = "muted mt-10";

        date.textContent = new Date(
            report.createdAt
        ).toLocaleString("en-US", {
            timeZone: "America/Puerto_Rico",
            dateStyle: "medium",
            timeStyle: "short"
        }) + " AST";

        item.append(title,status,date);

        if (report.type === "price") {
            const prices = document.createElement("div");
            prices.className = "favorite-price-grid";

            ["regular","premium","diesel"].forEach(fuel => {
                const cell = document.createElement("div");
                const label = document.createElement("span");
                const value = document.createElement("strong");

                label.textContent = fuel;

                value.textContent =
                    Number.isFinite(report.prices?.[fuel])
                        ? App.formatAlertPrice(
                            report.prices[fuel]
                        ) + "/L"
                        : "Not reported";

                cell.append(label,value);
                prices.appendChild(cell);
            });

            item.appendChild(prices);

            const notice = document.createElement("p");
            notice.className = "muted";
            notice.textContent =
                "User-reported prices. Not verified.";

            item.appendChild(notice);
        }

        if (report.notes) {
            const notes = document.createElement("p");
            notes.className = "community-report-notes";
            notes.textContent = report.notes;
            item.appendChild(notes);
        }

        if (report.photo &&
            report.photo.startsWith("data:image/jpeg;")) {
            const img = document.createElement("img");
            img.className = "community-report-photo";
            img.src = report.photo;
            img.alt = "Attached report evidence";
            img.loading = "lazy";

            item.appendChild(img);
        }

        const remove = document.createElement("button");
        remove.className =
            "secondary full-button favorite-remove mt-10";

        remove.textContent = "Delete report";

        remove.onclick = () => {
            if (App.$("gasgoDeleteReport")) return;

            const confirm = document.createElement("div");
            confirm.id = "gasgoDeleteReport";
            confirm.className = "garage-remove-overlay";
            confirm.style.zIndex = "1000000";

            confirm.innerHTML = `
                <div class="garage-remove-card">
                    <h2>Delete report?</h2>
                    <p class="muted mt-10">
                        This report will be permanently
                        removed from this device.
                    </p>
                    <button id="confirmDeleteReport"
                        class="garage-danger full-button mt-15">
                        Delete
                    </button>
                    <button id="cancelDeleteReport"
                        class="secondary full-button mt-10">
                        Cancel
                    </button>
                </div>
            `;

            document.body.appendChild(confirm);

            App.$("cancelDeleteReport").onclick =
                () => confirm.remove();

            App.$("confirmDeleteReport").onclick = () => {
                const previous = [
                    ...App.state.communityReports
                ];

                App.state.communityReports =
                    previous.filter(r => r.id !== report.id);

                if (!App.saveCommunityReports()) {
                    App.state.communityReports = previous;
                    App.toast("Unable to delete report.", "error");
                    return;
                }

                confirm.remove();
                App.updateCommunityButtons();
                App.openCommunityReports(station);
            };
        };

        item.appendChild(remove);
        list.appendChild(item);
    });
};


/* GASGO STATION REVIEWS V1 */

App.STORAGE.stationReviews = "gasgoStationReviewsV1";
App.state.stationReviews = [];

App.REVIEW_CATEGORIES = [
    ["overall", "Overall experience"],
    ["service", "Customer service"],
    ["cleanliness", "Cleanliness"],
    ["safety", "Perceived safety"],
    ["facilities", "Facilities"]
];

const reviewsOriginalLocal = App.loadLocalData;

App.loadLocalData = function(...args) {
    reviewsOriginalLocal.apply(this, args);

    const saved = App.loadStorage(
        App.STORAGE.stationReviews, []
    );

    App.state.stationReviews =
        Array.isArray(saved) ? saved : [];
};

App.saveStationReviews = function() {
    return App.saveStorage(
        App.STORAGE.stationReviews,
        App.state.stationReviews
    );
};

App.getStationReviews = function(id) {
    return App.state.stationReviews
        .filter(review =>
            String(review.stationId) === String(id)
        )
        .sort((a,b) =>
            b.updatedAt.localeCompare(a.updatedAt)
        );
};

App.getStationRating = function(id) {
    const reviews = App.getStationReviews(id);

    if (!reviews.length) return null;

    return reviews.reduce(
        (total, review) =>
            total + review.ratings.overall, 0
    ) / reviews.length;
};

App.updateReviewButtons = function() {
    const station = App.state.selectedStation;
    const button = App.$("gasgoStationReviews");

    if (!button) return;

    button.disabled = !station || station.demo;

    if (button.disabled) {
        button.textContent = "Station Reviews";
        return;
    }

    const reviews = App.getStationReviews(station.id);
    const rating = App.getStationRating(station.id);

    button.textContent = rating === null
        ? "Station Reviews (0)"
        : "Station Reviews - "
            + rating.toFixed(1)
            + " / 5 (" + reviews.length + ")";
};

const reviewsOriginalSheet = App.renderStationSheet;

App.renderStationSheet = function(...args) {
    try {
        return reviewsOriginalSheet.apply(this,args);
    } finally {
        App.updateReviewButtons();
    }
};

App.openStationReviewForm = function(station) {
    if (!station || station.demo) return;

    App.$("gasgoReviewForm")?.remove();

    const existing =
        App.getStationReviews(station.id)[0];

    const ratings = {
        ...(existing?.ratings || {})
    };

    let photo = existing?.photo || "";
    let loading = false;

    const overlay = document.createElement("div");
    overlay.id = "gasgoReviewForm";
    overlay.className = "garage-remove-overlay";
    overlay.style.zIndex = "1000000";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card station-review-panel";

    panel.innerHTML = `
        <h2>${existing ? "Edit" : "Write"} Review</h2>

        <h3 id="reviewStationName"></h3>

        <div id="reviewRatingFields"></div>

        <label>Your experience</label>

        <textarea id="reviewComment"
            rows="4"
            maxlength="500"
            placeholder="Tell us about your experience.">
        </textarea>

        <div id="reviewCharacterCount"
            class="review-character-count">
        </div>

        <label>Photo (optional)</label>

        <input id="reviewPhotoInput"
            type="file"
            accept="image/*">

        <div id="reviewPhotoPreview"></div>

        <button id="reviewRemovePhoto"
            class="secondary full-button mt-10"
            hidden>
            Remove photo
        </button>

        <div class="community-notice">
            Reviews are stored on this device.
            Share your personal experience and avoid
            including private information in photos.
        </div>

        <button id="reviewSave"
            class="primary full-button mt-15">
            ${existing ? "Save changes" : "Submit review"}
        </button>

        <button id="reviewCancel"
            class="secondary full-button mt-10">
            Cancel
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("reviewStationName").textContent =
        station.name;

    const fields = App.$("reviewRatingFields");

    App.REVIEW_CATEGORIES.forEach(([key,label]) => {
        const field = document.createElement("div");
        field.className = "review-rating-field";

        const title = document.createElement("label");

        title.textContent = label
            + (key === "overall" ? " *" : "");

        const stars = document.createElement("div");
        stars.className = "review-star-picker";
        stars.setAttribute("role", "group");
        stars.setAttribute("aria-label", label);

        const description = document.createElement("span");
        description.className = "review-rating-description";

        function renderStars() {
            const value = ratings[key] || 0;

            [...stars.children].forEach((button,i) => {
                const selected = i < value;

                button.textContent =
                    selected ? "★" : "☆";

                button.classList.toggle(
                    "review-star-active", selected
                );

                button.setAttribute(
                    "aria-pressed", String(i + 1 === value)
                );
            });

            description.textContent = value
                ? value + " / 5"
                : key === "overall"
                    ? "Required"
                    : "Optional";
        }

        for (let i = 1; i <= 5; i++) {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "review-star";
            button.setAttribute(
                "aria-label", label + ": " + i + " stars"
            );

            button.onclick = () => {
                if (key !== "overall"
                    && ratings[key] === i) {
                    delete ratings[key];
                } else {
                    ratings[key] = i;
                }

                renderStars();
            };

            stars.appendChild(button);
        }

        field.append(title,stars,description);
        fields.appendChild(field);

        renderStars();
    });

    const comment = App.$("reviewComment");

    comment.value = existing?.comment || "";

    function updateCharacters() {
        App.$("reviewCharacterCount").textContent =
            comment.value.length + " / 500";
    }

    comment.oninput = updateCharacters;
    updateCharacters();

    const input = App.$("reviewPhotoInput");
    const preview = App.$("reviewPhotoPreview");
    const remove = App.$("reviewRemovePhoto");
    const save = App.$("reviewSave");

    function renderPhoto() {
        preview.replaceChildren();

        remove.hidden = !photo;

        if (!photo) return;

        const image = document.createElement("img");

        image.src = photo;
        image.alt = "Review photo";

        preview.appendChild(image);
    }

    renderPhoto();

    input.onchange = async () => {
        const file = input.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")
            || file.size > 20 * 1024 * 1024) {
            App.toast("Select a valid image under 20 MB.", "error");
            return;
        }

        loading = true;
        save.disabled = true;
        remove.disabled = true;
        input.disabled = true;

        try {
            const result =
                await App.resizeGaragePhoto(file);

            if (!overlay.isConnected) return;

            photo = result;
            renderPhoto();

        } catch (error) {
            App.toast("Unable to process image.", "error");
        } finally {
            loading = false;
            save.disabled = false;
            remove.disabled = false;
            input.disabled = false;
        }
    };

    remove.onclick = () => {
        photo = "";
        input.value = "";
        renderPhoto();
    };

    App.$("reviewCancel").onclick =
        () => overlay.remove();

    save.onclick = () => {
        if (loading) return;

        if (!Number.isInteger(ratings.overall)
            || ratings.overall < 1
            || ratings.overall > 5) {
            App.toast("Select an overall rating.", "error");
            return;
        }

        const now = new Date().toISOString();

        const review = {
            id: existing?.id || App.createVehicleId(),
            stationId: station.id,
            stationName: station.name,
            ratings: {...ratings},
            comment: comment.value.trim().slice(0,500),
            photo,
            createdAt: existing?.createdAt || now,
            updatedAt: now,
            author: "local-user",
            verification: "unverified"
        };

        const previous = [...App.state.stationReviews];

        App.state.stationReviews = [
            review,
            ...previous.filter(r =>
                String(r.stationId) !== String(station.id)
            )
        ];

        if (!App.saveStationReviews()) {
            App.state.stationReviews = previous;

            App.toast(
                "Unable to save review. Storage may be full.",
                "error"
            );

            return;
        }

        overlay.remove();

        App.updateReviewButtons();
        App.openStationReviews(station);

        App.toast("Review saved.", "success");
    };
};

App.openStationReviews = function(
    station = App.state.selectedStation
) {
    if (!station || station.demo) return;

    App.$("gasgoReviewsDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoReviewsDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card station-review-panel";

    panel.innerHTML = `
        <h2>Station Reviews</h2>

        <h3 id="reviewsStationName"></h3>

        <div id="stationRatingSummary"></div>

        <button id="writeStationReview"
            class="primary full-button mt-15">
            Write a review
        </button>

        <div class="community-notice">
            Local reviews only. Ratings reflect personal
            opinions and do not guarantee station safety.
        </div>

        <div id="stationReviewsList"></div>

        <button id="closeStationReviews"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("reviewsStationName").textContent =
        station.name;

    const reviews = App.getStationReviews(station.id);
    const average = App.getStationRating(station.id);

    const summary = App.$("stationRatingSummary");

    const score = document.createElement("strong");
    score.className = "review-average-score";
    score.textContent =
        average === null ? "N/A" : average.toFixed(1);

    const stars = document.createElement("div");
    stars.className = "review-display-stars";

    stars.textContent = average === null
        ? "☆☆☆☆☆"
        : "★".repeat(Math.round(average))
            + "☆".repeat(5 - Math.round(average));

    const count = document.createElement("p");
    count.className = "muted";
    count.textContent = reviews.length
        + (reviews.length === 1 ? " review" : " reviews");

    summary.append(score,stars,count);

    if (reviews.length) {
        App.REVIEW_CATEGORIES
            .filter(([key]) => key !== "overall")
            .forEach(([key,label]) => {
                const values = reviews
                    .map(r => r.ratings[key])
                    .filter(v => Number.isFinite(v)
                        && v >= 1 && v <= 5);

                const row = document.createElement("div");
                row.className = "review-average-row";

                const name = document.createElement("span");
                name.textContent = label;

                const value = document.createElement("strong");

                value.textContent = values.length
                    ? (values.reduce((a,b) => a+b,0)
                        / values.length).toFixed(1) + " / 5"
                    : "N/A";

                row.append(name,value);
                summary.appendChild(row);
            });
    }

    const write = App.$("writeStationReview");

    write.textContent = reviews.length
        ? "Edit your review"
        : "Write a review";

    write.onclick = () =>
        App.openStationReviewForm(station);

    App.$("closeStationReviews").onclick =
        () => overlay.remove();

    const list = App.$("stationReviewsList");

    if (!reviews.length) {
        list.innerHTML = `
            <div class="history-empty">
                No reviews for this station yet.
            </div>
        `;
        return;
    }

    reviews.forEach(review => {
        const item = document.createElement("article");
        item.className = "station-review-item";

        const title = document.createElement("h3");
        title.textContent = "Your review";

        const stars = document.createElement("div");
        stars.className = "review-display-stars";

        const rating = review.ratings.overall;

        stars.textContent = "★".repeat(rating)
            + "☆".repeat(5-rating);

        const date = document.createElement("p");
        date.className = "muted mt-10";

        date.textContent = new Date(
            review.updatedAt
        ).toLocaleString("en-US", {
            timeZone: "America/Puerto_Rico",
            dateStyle: "medium",
            timeStyle: "short"
        }) + " AST"
            + (review.createdAt !== review.updatedAt
                ? " - Edited" : "");

        item.append(title,stars,date);

        if (review.comment) {
            const comment = document.createElement("p");

            comment.className = "community-report-notes";
            comment.textContent = review.comment;

            item.appendChild(comment);
        }

        if (review.photo?.startsWith("data:image/jpeg;")) {
            const image = document.createElement("img");

            image.className = "community-report-photo";
            image.src = review.photo;
            image.alt = "Review attachment";
            image.loading = "lazy";

            item.appendChild(image);
        }

        const remove = document.createElement("button");

        remove.className =
            "secondary full-button favorite-remove mt-10";

        remove.textContent = "Delete review";

        remove.onclick = () => {
            if (App.$("gasgoDeleteReview")) return;

            const confirm = document.createElement("div");

            confirm.id = "gasgoDeleteReview";
            confirm.className = "garage-remove-overlay";
            confirm.style.zIndex = "1000000";

            confirm.innerHTML = `
                <div class="garage-remove-card">
                    <h2>Delete review?</h2>

                    <p class="muted mt-10">
                        Your rating, comment and photo
                        will be removed from this device.
                    </p>

                    <button id="confirmDeleteReview"
                        class="garage-danger full-button mt-15">
                        Delete
                    </button>

                    <button id="cancelDeleteReview"
                        class="secondary full-button mt-10">
                        Cancel
                    </button>
                </div>
            `;

            document.body.appendChild(confirm);

            App.$("cancelDeleteReview").onclick =
                () => confirm.remove();

            App.$("confirmDeleteReview").onclick = () => {
                const previous = [
                    ...App.state.stationReviews
                ];

                App.state.stationReviews =
                    previous.filter(r => r.id !== review.id);

                if (!App.saveStationReviews()) {
                    App.state.stationReviews = previous;

                    App.toast("Unable to delete review.", "error");
                    return;
                }

                confirm.remove();

                App.updateReviewButtons();
                App.openStationReviews(station);
            };
        };

        item.appendChild(remove);
        list.appendChild(item);
    });
};


/* GASGO EMERGENCY MODE V1 */

App.EMERGENCY_THRESHOLD = 15;

App.updateEmergencyBanner = function() {
    const banner = App.$("gasgoEmergencyBanner");
    const vehicle = App.state.vehicle;

    if (!banner) return;

    const available = App.hasVehicle();
    const level = Number(vehicle?.level);
    const electric = vehicle?.powertrain === "Electric";

    banner.hidden = !available
        || !Number.isFinite(level)
        || level > App.EMERGENCY_THRESHOLD;

    if (banner.hidden) return;

    App.$("emergencyBannerTitle").textContent =
        electric ? "Low battery warning"
                 : "Low fuel warning";

    App.$("emergencyBannerLevel").textContent =
        Math.round(level) + "% remaining";

    const range = Number(App.getVehicleRange());

    App.$("emergencyBannerRange").textContent =
        Number.isFinite(range)
            ? "Estimated range: "
                + Math.max(0,Math.round(range)) + " mi"
            : "Estimated range unavailable";
};

const emergencyOriginalHome = App.renderHomeVehicle;

App.renderHomeVehicle = function(...args) {
    try {
        return emergencyOriginalHome.apply(this,args);
    } finally {
        App.updateEmergencyBanner();
    }
};

const emergencyOriginalScreen = App.showScreen;

App.showScreen = function(...args) {
    const result = emergencyOriginalScreen.apply(
        this,args
    );

    App.updateEmergencyBanner();

    return result;
};

App.openEmergencyMode = function() {
    App.$("gasgoEmergencyDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoEmergencyDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card emergency-mode-panel";

    panel.innerHTML = `
        <div class="emergency-mode-heading">
            <span class="emergency-mode-label">
                LOW RANGE ASSISTANCE
            </span>
            <h2>Emergency Mode</h2>
        </div>

        <div id="emergencyVehicleSummary"></div>

        <div class="emergency-safety-notice">
            If you are driving, pull over safely before
            using your phone. Distances are straight-line
            estimates, not driving distances.
        </div>

        <label>Station type</label>

        <select id="emergencyEnergyType">
            <option value="fuel">Gas stations</option>
            <option value="ev">Charging stations</option>
            <option value="all">All stations</option>
        </select>

        <button id="emergencyLocate"
            class="primary full-button mt-10">
            Use current location
        </button>

        <p id="emergencyLocationStatus"
            class="muted mt-10"></p>

        <div id="emergencyResults"></div>

        <div class="emergency-safety-notice">
            Station availability, opening hours and
            charger compatibility are not verified.
            If stranded, contact roadside assistance.
            Call 911 for immediate danger.
        </div>

        <button id="emergencyClose"
            class="secondary full-button mt-15">
            Exit Emergency Mode
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const vehicle = App.state.vehicle;
    const available = App.hasVehicle();

    const electric =
        vehicle?.powertrain === "Electric";

    const hybrid = /hybrid/i.test(
        vehicle?.powertrain || ""
    );

    const energy = App.$("emergencyEnergyType");

    energy.value = electric
        ? "ev"
        : hybrid ? "all" : "fuel";

    const summary = App.$("emergencyVehicleSummary");

    if (available) {
        const level = Number(vehicle.level);
        const range = Number(App.getVehicleRange());

        const name = document.createElement("h3");

        name.textContent = [
            vehicle.year,
            vehicle.make,
            vehicle.model
        ].filter(Boolean).join(" ");

        const values = document.createElement("div");
        values.className = "emergency-vehicle-values";

        [
            [
                electric ? "Battery" : "Fuel",
                Number.isFinite(level)
                    ? Math.round(level) + "%"
                    : "N/A"
            ],
            [
                "Estimated range",
                Number.isFinite(range)
                    ? Math.max(0,Math.round(range)) + " mi"
                    : "N/A"
            ]
        ].forEach(([label,value]) => {
            const cell = document.createElement("div");
            const span = document.createElement("span");
            const strong = document.createElement("strong");

            span.textContent = label;
            strong.textContent = value;

            cell.append(span,strong);
            values.appendChild(cell);
        });

        summary.append(name,values);

    } else {
        summary.innerHTML = `
            <p class="muted mt-10">
                No active vehicle. You can still find
                nearby stations, but range comparison
                is unavailable.
            </p>
        `;
    }

    let location = null;

    const status = App.$("emergencyLocationStatus");
    const locate = App.$("emergencyLocate");

    function render() {
        if (!overlay.isConnected) return;

        const results = App.$("emergencyResults");

        results.replaceChildren();

        if (!location) {
            results.innerHTML = `
                <div class="history-empty">
                    Use your current location to find
                    nearby stations.
                </div>
            `;
            return;
        }

        if (!App.state.stationsLoaded) {
            results.innerHTML = `
                <div class="history-empty">
                    Station data is still loading.
                    Try again in a moment.
                </div>
            `;
            return;
        }

        const range = available
            ? Number(App.getVehicleRange())
            : NaN;

        const stations = App.state.stations
            .filter(station =>
                !station.demo
                && Number.isFinite(station.lat)
                && Number.isFinite(station.lon)
                && (
                    energy.value === "all"
                    || station.type === energy.value
                )
            )
            .map(station => ({
                station,
                distance: GasGoData.distanceMiles(
                    location.lat,
                    location.lon,
                    station.lat,
                    station.lon
                )
            }))
            .filter(item =>
                Number.isFinite(item.distance)
            )
            .sort((a,b) => a.distance - b.distance);

        if (!stations.length) {
            results.innerHTML = `
                <div class="emergency-range-warning">
                    No matching stations found in the
                    available catalog.
                </div>
            `;
            return;
        }

        if (Number.isFinite(range)
            && stations[0].distance > range) {
            const warning = document.createElement("div");

            warning.className =
                "emergency-range-warning";

            warning.textContent =
                "No matching station appears within your "
                + "estimated range, even in a straight line. "
                + "Do not rely on this estimate to continue "
                + "driving. Contact roadside assistance.";

            results.appendChild(warning);
        }

        const heading = document.createElement("h3");

        heading.textContent = "Nearest stations";
        heading.className = "mt-15";

        results.appendChild(heading);

        stations.slice(0,5).forEach((item,index) => {
            const station = item.station;

            const card = document.createElement("article");
            card.className = "emergency-station-card";

            const label = document.createElement("span");

            label.className = "emergency-station-rank";
            label.textContent =
                index === 0 ? "NEAREST" : "#" + (index+1);

            const title = document.createElement("h3");
            title.textContent = station.name;

            const type = document.createElement("p");

            type.className = "muted";

            type.textContent =
                station.type === "ev"
                    ? "Charging station"
                    : "Gas station";

            const distance = document.createElement("strong");

            distance.className = "emergency-distance";

            distance.textContent =
                item.distance.toFixed(2) + " mi";

            const detail = document.createElement("p");

            detail.className = "muted";
            detail.textContent = "Straight-line distance";

            card.append(label,title,type,distance,detail);

            const reach = document.createElement("div");

            reach.className = "emergency-reach-status";

            if (!Number.isFinite(range)) {
                reach.textContent =
                    "Range comparison unavailable";

            } else if (item.distance > range) {
                reach.textContent =
                    "Beyond estimated range";

                reach.classList.add("emergency-beyond");

            } else {
                reach.textContent =
                    "Within straight-line estimate. "
                    + "Driving range not confirmed.";

                reach.classList.add("emergency-caution");
            }

            card.appendChild(reach);

            if (station.type === "fuel") {
                const fuel = ["regular","premium","diesel"]
                    .includes(App.state.selectedFuel)
                    ? App.state.selectedFuel
                    : "regular";

                const price = GasGoData.getPriceForFuel(
                    station,fuel
                );

                if (Number.isFinite(price) && price > 0) {
                    const priceLabel =
                        document.createElement("p");

                    priceLabel.className =
                        "emergency-price-label";

                    priceLabel.textContent =
                        fuel[0].toUpperCase()
                        + fuel.slice(1)
                        + ": "
                        + App.formatAlertPrice(price)
                        + "/L (estimated)";

                    card.appendChild(priceLabel);
                }
            }

            const directions = document.createElement("button");

            directions.className =
                "primary full-button mt-10";

            directions.textContent = "Get directions";

            directions.onclick = () => {
                window.open(
                    GasGoData.getGoogleMapsURL(station),
                    "_blank",
                    "noopener,noreferrer"
                );
            };

            card.appendChild(directions);
            results.appendChild(card);
        });
    }

    energy.onchange = render;

    locate.onclick = () => {
        if (!navigator.geolocation) {
            status.textContent =
                "Location is not supported on this device.";
            return;
        }

        locate.disabled = true;

        status.textContent =
            "Finding your current location...";

        navigator.geolocation.getCurrentPosition(
            position => {
                if (!overlay.isConnected) return;

                location = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                };

                locate.disabled = false;

                status.textContent =
                    "Location acquired. Accuracy: approximately "
                    + Math.round(position.coords.accuracy)
                    + " meters.";

                render();
            },
            error => {
                if (!overlay.isConnected) return;

                locate.disabled = false;

                status.textContent =
                    error.code === 1
                        ? "Location permission denied. Enable "
                            + "location access and try again."
                        : "Unable to get your location. Try again.";
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    };

    App.$("emergencyClose").onclick =
        () => overlay.remove();

    render();
};

document.addEventListener("DOMContentLoaded", () => {
    App.updateEmergencyBanner();
});


/* GASGO EMERGENCY ACCESS FIX */

App.ensureEmergencyAccess = function() {
    const stations = App.$("screen-stations");
    const home = App.$("screen-home");

    if (stations) {
        let button = App.$("gasgoEmergencyManual");

        if (!button) {
            button = document.createElement("button");
            button.id = "gasgoEmergencyManual";
        }

        button.className = "gasgo-emergency-access";
        button.textContent = "Emergency Mode";
        button.hidden = false;
        button.disabled = false;
        button.onclick = () => App.openEmergencyMode();

        const header = stations.querySelector("header");

        if (header) {
            header.after(button);
        } else {
            stations.prepend(button);
        }
    }

    if (home) {
        let banner = App.$("gasgoEmergencyBanner");

        if (!banner) {
            banner = document.createElement("div");
            banner.id = "gasgoEmergencyBanner";
            banner.className = "gasgo-emergency-banner";

            banner.innerHTML = `
                <h3 id="emergencyBannerTitle"></h3>
                <strong id="emergencyBannerLevel"></strong>
                <p id="emergencyBannerRange"></p>
                <button id="emergencyHomeAccess"
                    class="gasgo-emergency-access">
                    Find nearby stations
                </button>
            `;
        }

        const header = home.querySelector("header");

        if (header) {
            header.after(banner);
        } else {
            home.prepend(banner);
        }

        const button = banner.querySelector("button");

        if (button) {
            button.onclick = () => App.openEmergencyMode();
        }

        App.updateEmergencyBanner();
    }
};

const emergencyAccessOriginalScreen = App.showScreen;

App.showScreen = function(...args) {
    const result = emergencyAccessOriginalScreen.apply(
        this,args
    );

    App.ensureEmergencyAccess();

    return result;
};

document.addEventListener("DOMContentLoaded", () => {
    App.ensureEmergencyAccess();
});


/* GASGO EMERGENCY HOME FIX */

App.updateEmergencyBanner = function() {
    const home = document.getElementById("screen-home");

    if (!home) return;

    let banner = document.getElementById(
        "gasgoEmergencyBanner"
    );

    if (!banner) {
        banner = document.createElement("article");
        banner.id = "gasgoEmergencyBanner";
    }

    banner.className =
        "card gasgo-emergency-banner";

    const vehicle = App.state.vehicle;
    const level = parseFloat(vehicle?.level);

    const show = App.hasVehicle()
        && Number.isFinite(level)
        && level <= 15;

    if (!show) {
        banner.hidden = true;

        banner.style.setProperty(
            "display", "none", "important"
        );

        return;
    }

    const hero = home.querySelector(".hero");

    if (hero) {
        hero.before(banner);
    } else {
        home.prepend(banner);
    }

    banner.hidden = false;

    banner.style.setProperty(
        "display", "block", "important"
    );

    banner.style.setProperty(
        "visibility", "visible", "important"
    );

    banner.style.setProperty(
        "opacity", "1", "important"
    );

    const electric =
        vehicle.powertrain === "Electric";

    const range = Number(App.getVehicleRange());

    banner.innerHTML = `
        <h3 id="emergencyBannerTitle">
            ${electric
                ? "Low battery warning"
                : "Low fuel warning"}
        </h3>

        <strong id="emergencyBannerLevel">
            ${Math.round(level)}% remaining
        </strong>

        <p id="emergencyBannerRange"
            class="muted mt-10">
            Estimated range:
            ${Number.isFinite(range)
                ? Math.max(0,Math.round(range)) + " mi"
                : "Unavailable"}
        </p>

        <button
            class="gasgo-emergency-access"
            onclick="GasGoApp.openEmergencyMode()">
            Find nearby stations
        </button>
    `;
};

const emergencyHomeOriginalRefresh =
    App.refreshVehicleUI;

App.refreshVehicleUI = function(...args) {
    try {
        return emergencyHomeOriginalRefresh.apply(
            this,args
        );
    } finally {
        App.updateEmergencyBanner();
    }
};

const emergencyHomeOriginalRender =
    App.renderHomeVehicle;

App.renderHomeVehicle = function(...args) {
    try {
        return emergencyHomeOriginalRender.apply(
            this,args
        );
    } finally {
        App.updateEmergencyBanner();
    }
};

document.addEventListener("DOMContentLoaded", () => {
    App.updateEmergencyBanner();
});


/* GASGO EV LOCATOR V1 */

App.EV_CONNECTORS = {
    type1: "J1772 / Type 1",
    type1_combo: "CCS1",
    type2: "Type 2",
    type2_combo: "CCS2",
    chademo: "CHAdeMO",
    nacs: "NACS",
    tesla: "Tesla",
    tesla_supercharger: "Tesla Supercharger",
    tesla_destination: "Tesla Destination",
    schuko: "Schuko",
    nema_5_15: "NEMA 5-15",
    nema_14_50: "NEMA 14-50",
    gb_t: "GB/T"
};

App.getEVConnectorLabel = function(key) {
    return App.EV_CONNECTORS[key]
        || key.replaceAll("_", " ").toUpperCase();
};

App.getEVPower = function(value) {
    if (value === undefined || value === null) {
        return null;
    }

    const values = String(value)
        .split(";")
        .map(part => {
            const match = part.trim().match(
                /^(\d+(?:[.,]\d+)?)\s*(kW|W|MW)$/i
            );

            if (!match) return null;

            let power = Number(
                match[1].replace(",", ".")
            );

            const unit = match[2].toLowerCase();

            if (unit === "w") power /= 1000;
            if (unit === "mw") power *= 1000;

            return power > 0 ? power : null;
        })
        .filter(value => Number.isFinite(value));

    return values.length ? Math.max(...values) : null;
};

App.getEVStationDetails = function(station) {
    const tags = station.tags || {};
    const connectors = [];

    Object.entries(tags).forEach(([key,value]) => {
        const match = key.match(/^socket:([^:]+)$/);

        if (!match) return;

        const normalized = String(value)
            .trim().toLowerCase();

        if (!["yes","true"].includes(normalized)
            && !/^[1-9]\d*$/.test(normalized)) {
            return;
        }

        const connector = match[1];

        connectors.push({
            key: connector,
            label: App.getEVConnectorLabel(connector),
            count: /^\d+$/.test(normalized)
                ? Number(normalized)
                : null,
            power: App.getEVPower(
                tags[key + ":output"]
            )
        });
    });

    const powers = connectors
        .map(connector => connector.power)
        .filter(Number.isFinite);

    const stationPower = App.getEVPower(
        tags["charging_station:output"]
        || tags["output"]
    );

    return {
        operator: tags.operator || "Unknown",
        network: tags.network || "Unknown",
        capacity: tags.capacity || "Unknown",
        openingHours: tags.opening_hours || "Unknown",
        access: tags.access || "Unknown",
        fee: tags.fee || "Unknown",
        connectors,
        stationPower,
        maxConnectorPower: powers.length
            ? Math.max(...powers)
            : null
    };
};

App.getEVLocatorStations = function() {
    return (App.state.stations || []).filter(station =>
        station.type === "ev"
        && !station.demo
        && Number.isFinite(station.lat)
        && Number.isFinite(station.lon)
    );
};

App.openEVChargingLocator = function() {
    App.$("gasgoEVLocatorDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "gasgoEVLocatorDialog";
    overlay.className = "garage-remove-overlay";

    const panel = document.createElement("div");
    panel.className =
        "garage-remove-card ev-locator-panel";

    panel.innerHTML = `
        <div class="ev-locator-heading">
            <span class="ev-locator-eyebrow">
                GASGO ELECTRIC
            </span>
            <h2>EV Charging Locator</h2>
            <p class="muted">
                Find mapped charging stations in Puerto Rico.
            </p>
        </div>

        <div id="evLocatorVehicle"></div>

        <div class="ev-locator-notice">
            Station information comes from OpenStreetMap.
            Charger availability and operating status
            are not verified in real time.
        </div>

        <button id="evLocatorGPS"
            class="primary full-button mt-10">
            Use current location
        </button>

        <p id="evLocatorGPSStatus"
            class="muted mt-10"></p>

        <label>Search stations</label>

        <input id="evLocatorSearch"
            type="search"
            placeholder="Station, operator or municipality">

        <label>Connector type</label>

        <select id="evLocatorConnector">
            <option value="all">All connectors</option>
            <option value="unknown">
                Unknown connector
            </option>
        </select>

        <label>Reported connector power</label>

        <select id="evLocatorPower">
            <option value="all">Any power</option>
            <option value="22">22 kW or higher</option>
            <option value="50">50 kW or higher</option>
            <option value="150">150 kW or higher</option>
            <option value="unknown">Unknown power</option>
        </select>

        <label>Sort by</label>

        <select id="evLocatorSort">
            <option value="closest">Closest</option>
            <option value="power">Highest reported power</option>
            <option value="name">Station name</option>
        </select>

        <button id="evLocatorReset"
            class="secondary full-button mt-10">
            Reset filters
        </button>

        <p id="evLocatorCount"
            class="muted mt-15"></p>

        <div id="evLocatorResults"></div>

        <button id="evLocatorClose"
            class="secondary full-button mt-15">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const vehicle = App.state.vehicle;
    const vehicleBox = App.$("evLocatorVehicle");

    const electric = App.hasVehicle()
        && vehicle.powertrain === "Electric";

    const pluginHybrid = App.hasVehicle()
        && /plug.in|phev/i.test(
            vehicle.powertrain || ""
        );

    const compatibleVehicle = electric || pluginHybrid;

    if (compatibleVehicle) {
        const card = document.createElement("div");

        card.className = "ev-vehicle-summary";

        const title = document.createElement("h3");

        title.textContent = [
            vehicle.year,
            vehicle.make,
            vehicle.model
        ].filter(Boolean).join(" ");

        const level = document.createElement("p");

        level.textContent =
            "Battery level: "
            + Math.round(Number(vehicle.level) || 0)
            + "%";

        const range = document.createElement("p");

        range.textContent =
            "Estimated range: "
            + Math.round(
                Math.max(0,Number(App.getVehicleRange()) || 0)
            )
            + " mi";

        card.append(title,level,range);
        vehicleBox.appendChild(card);
    }

    let location = null;

    const search = App.$("evLocatorSearch");
    const connector = App.$("evLocatorConnector");
    const power = App.$("evLocatorPower");
    const sort = App.$("evLocatorSort");
    const status = App.$("evLocatorGPSStatus");

    const keys = new Set();

    App.getEVLocatorStations().forEach(station => {
        App.getEVStationDetails(station)
            .connectors.forEach(item =>
                keys.add(item.key)
            );
    });

    [...keys].sort().forEach(key => {
        const option = document.createElement("option");

        option.value = key;
        option.textContent =
            App.getEVConnectorLabel(key);

        connector.appendChild(option);
    });

    function render() {
        if (!overlay.isConnected) return;

        const results = App.$("evLocatorResults");
        results.replaceChildren();

        const catalog = App.getEVLocatorStations();

        const query = search.value
            .trim().toLowerCase();

        let stations = catalog.map(station => ({
            station,
            details: App.getEVStationDetails(station),
            distance: location
                ? GasGoData.distanceMiles(
                    location.lat,
                    location.lon,
                    station.lat,
                    station.lon
                )
                : null
        }));

        stations = stations.filter(item => {
            const {station,details} = item;

            const searchable = [
                station.name,
                station.brand,
                station.municipality,
                details.operator,
                details.network
            ].filter(Boolean).join(" ").toLowerCase();

            if (query && !searchable.includes(query)) {
                return false;
            }

            if (connector.value === "unknown"
                && details.connectors.length) {
                return false;
            }

            if (!["all","unknown"].includes(connector.value)
                && !details.connectors.some(c =>
                    c.key === connector.value
                )) {
                return false;
            }

            const matchingConnectors =
                ["all","unknown"].includes(connector.value)
                    ? details.connectors
                    : details.connectors.filter(c =>
                        c.key === connector.value
                    );

            const knownPowers = matchingConnectors
                .map(c => c.power)
                .filter(Number.isFinite);

            item.filterPower = knownPowers.length
                ? Math.max(...knownPowers)
                : null;

            if (power.value === "unknown"
                && item.filterPower !== null) {
                return false;
            }

            if (!["all","unknown"].includes(power.value)
                && (
                    item.filterPower === null
                    || item.filterPower < Number(power.value)
                )) {
                return false;
            }

            return true;
        });

        stations.sort((a,b) => {
            if (sort.value === "closest" && location) {
                return a.distance - b.distance;
            }

            if (sort.value === "power") {
                return (b.filterPower ?? -1)
                    - (a.filterPower ?? -1);
            }

            return String(a.station.name).localeCompare(
                String(b.station.name)
            );
        });

        App.$("evLocatorCount").textContent =
            stations.length + " of "
            + catalog.length + " mapped charging stations"
            + (
                sort.value === "closest" && !location
                    ? " - Enable location to sort by distance."
                    : ""
            );

        if (!stations.length) {
            results.innerHTML = `
                <div class="history-empty">
                    No matching charging stations.
                    Try changing your filters.
                </div>
            `;
            return;
        }

        stations.forEach(item => {
            const {station,details,distance} = item;

            const card = document.createElement("article");
            card.className = "ev-locator-station";

            const title = document.createElement("h3");
            title.textContent = station.name;

            const place = document.createElement("p");
            place.className = "muted";
            place.textContent =
                station.municipality || "Puerto Rico";

            const distanceLabel =
                document.createElement("strong");

            distanceLabel.className =
                "ev-locator-distance";

            distanceLabel.textContent =
                Number.isFinite(distance)
                    ? distance.toFixed(2)
                        + " mi (straight line)"
                    : "Distance unavailable";

            card.append(title,place,distanceLabel);

            const grid = document.createElement("div");

            grid.className = "ev-locator-info-grid";

            [
                ["Operator",details.operator],
                ["Network",details.network],
                ["Capacity",details.capacity],
                ["Access",details.access],
                [
                    "Max connector power",
                    details.maxConnectorPower === null
                        ? "Unknown"
                        : details.maxConnectorPower + " kW"
                ],
                [
                    "Station output (reported)",
                    details.stationPower === null
                        ? "Unknown"
                        : details.stationPower + " kW"
                ],
                [
                    "Charging fee",
                    details.fee === "yes"
                        ? "Paid"
                        : details.fee === "no"
                            ? "Free (reported)"
                            : details.fee
                ],
                ["Opening hours",details.openingHours]
            ].forEach(([label,value]) => {
                const cell = document.createElement("div");
                const name = document.createElement("span");
                const info = document.createElement("strong");

                name.textContent = label;
                info.textContent = value;

                cell.append(name,info);
                grid.appendChild(cell);
            });

            card.appendChild(grid);

            const connectorTitle =
                document.createElement("h4");

            connectorTitle.textContent = "Connectors";

            card.appendChild(connectorTitle);

            const connectorList =
                document.createElement("div");

            connectorList.className =
                "ev-locator-connectors";

            if (!details.connectors.length) {
                const unknown =
                    document.createElement("span");

                unknown.textContent = "Unknown";
                connectorList.appendChild(unknown);
            }

            details.connectors.forEach(item => {
                const chip = document.createElement("span");

                chip.textContent = item.label
                    + (item.count !== null
                        ? " x" + item.count : "")
                    + (item.power !== null
                        ? " - " + item.power + " kW"
                        : "");

                connectorList.appendChild(chip);
            });

            card.appendChild(connectorList);

            const compatibility =
                document.createElement("p");

            compatibility.className = "ev-locator-notice";

            compatibility.textContent =
                "Vehicle compatibility and charger availability "
                + "not confirmed. Check the connector and "
                + "charging requirements before traveling.";

            card.appendChild(compatibility);

            const estimate = document.createElement("button");

            estimate.className =
                "secondary full-button mt-10";

            estimate.textContent =
                "Estimate charging time";

            estimate.onclick = () =>
                App.openEVChargingCalculator(station);

            const directions =
                document.createElement("button");

            directions.className =
                "primary full-button mt-10";

            directions.textContent = "Get directions";

            directions.onclick = () => {
                window.open(
                    GasGoData.getGoogleMapsURL(station),
                    "_blank",
                    "noopener,noreferrer"
                );
            };

            card.append(estimate,directions);
            results.appendChild(card);
        });
    }

    search.oninput = render;
    connector.onchange = render;
    power.onchange = render;
    sort.onchange = render;

    App.$("evLocatorReset").onclick = () => {
        search.value = "";
        connector.value = "all";
        power.value = "all";
        sort.value = "closest";

        render();
    };

    const gps = App.$("evLocatorGPS");

    gps.onclick = () => {
        if (!navigator.geolocation) {
            status.textContent =
                "Location is not supported.";
            return;
        }

        gps.disabled = true;
        status.textContent = "Finding your location...";

        navigator.geolocation.getCurrentPosition(
            position => {
                if (!overlay.isConnected) return;

                location = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                };

                gps.disabled = false;

                status.textContent =
                    "Location acquired. Distances are "
                    + "straight-line estimates.";

                render();
            },
            error => {
                if (!overlay.isConnected) return;

                gps.disabled = false;

                status.textContent = error.code === 1
                    ? "Location permission denied."
                    : "Location unavailable. Try again.";
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    };

    App.$("evLocatorClose").onclick =
        () => overlay.remove();

    render();
};

App.openEVChargingCalculator = function(station) {
    App.$("gasgoEVCalculator")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "gasgoEVCalculator";
    overlay.className = "garage-remove-overlay";
    overlay.style.zIndex = "1000000";

    const panel = document.createElement("div");

    panel.className =
        "garage-remove-card ev-locator-panel";

    panel.innerHTML = `
        <h2>Charging Time Estimate</h2>
        <h3 id="evCalculatorStation"></h3>

        <label>Usable battery capacity (kWh)</label>

        <input id="evCalcBattery"
            type="number" min="1" max="300"
            step="0.1" placeholder="60">

        <label>Current battery level (%)</label>

        <input id="evCalcCurrent"
            type="number" min="0" max="100"
            step="1" placeholder="20">

        <label>Target battery level (%)</label>

        <input id="evCalcTarget"
            type="number" min="1" max="100"
            step="1" value="80">

        <label>Effective charging power (kW)</label>

        <input id="evCalcPower"
            type="number" min="0.1" max="1000"
            step="0.1" placeholder="50">

        <div class="ev-locator-notice">
            Enter an effective average charging power
            supported by both your vehicle and charger.
            Maximum advertised power is not necessarily
            sustained throughout a charging session.
        </div>

        <button id="evCalcCalculate"
            class="primary full-button mt-15">
            Calculate
        </button>

        <div id="evCalcResult"></div>

        <button id="evCalcClose"
            class="secondary full-button mt-10">
            Close
        </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    App.$("evCalculatorStation").textContent =
        station.name;

    const vehicle = App.state.vehicle;

    if (App.hasVehicle()
        && vehicle.powertrain === "Electric") {

        const battery = Number(
            vehicle.batteryKWh
            || vehicle.batteryCapacity
        );

        if (Number.isFinite(battery) && battery > 0) {
            App.$("evCalcBattery").value = battery;
        }

        const level = Number(vehicle.level);

        if (Number.isFinite(level)) {
            App.$("evCalcCurrent").value = level;
        }
    }

    App.$("evCalcCalculate").onclick = () => {
        const inputs = [
            App.$("evCalcBattery"),
            App.$("evCalcCurrent"),
            App.$("evCalcTarget"),
            App.$("evCalcPower")
        ];

        const result = App.$("evCalcResult");

        result.replaceChildren();

        if (inputs.some(input =>
            !input.value.trim()
            || !input.checkValidity()
        )) {
            result.textContent =
                "Enter valid values in all fields.";
            return;
        }

        const [battery,current,target,power] =
            inputs.map(input => Number(input.value));

        if (target <= current) {
            result.textContent =
                "Target must be above the current level.";
            return;
        }

        const energy =
            battery * (target-current) / 100;

        const minutes = Math.ceil(
            energy / power * 60
        );

        const hours = Math.floor(minutes / 60);
        const remaining = minutes % 60;

        result.className = "ev-calculator-result";

        const title = document.createElement("strong");

        title.textContent =
            (hours ? hours + " h " : "")
            + remaining + " min";

        const amount = document.createElement("p");

        amount.textContent =
            energy.toFixed(1)
            + " kWh added to battery";

        const notice = document.createElement("p");

        notice.className = "muted";

        notice.textContent =
            "Theoretical estimate only. Actual charging "
            + "time depends on charging losses, battery "
            + "temperature and charging behavior.";

        result.append(title,amount,notice);
    };

    App.$("evCalcClose").onclick =
        () => overlay.remove();
};

App.ensureEVLocatorAccess = function() {
    const screen = App.$("screen-stations");

    if (!screen) return;

    let button = App.$("gasgoEVLocatorButton");

    if (!button) {
        button = document.createElement("button");
        button.id = "gasgoEVLocatorButton";
        button.className = "gasgo-ev-access";

        const emergency = App.$("gasgoEmergencyManual");
        const header = screen.querySelector("header");

        if (emergency && screen.contains(emergency)) {
            emergency.after(button);
        } else if (header) {
            header.after(button);
        } else {
            screen.prepend(button);
        }
    }

    button.textContent =
        "EV Charging Locator ("
        + App.getEVLocatorStations().length + ")";

    button.onclick = () =>
        App.openEVChargingLocator();
};

const evLocatorOriginalScreen = App.showScreen;

App.showScreen = function(...args) {
    try {
        return evLocatorOriginalScreen.apply(this,args);
    } finally {
        App.ensureEVLocatorAccess();
    }
};

const evLocatorOriginalLoad = App.loadStations;

App.loadStations = async function(...args) {
    try {
        return await evLocatorOriginalLoad.apply(this,args);
    } finally {
        App.ensureEVLocatorAccess();
    }
};

document.addEventListener("DOMContentLoaded", () => {
    App.ensureEVLocatorAccess();
});
