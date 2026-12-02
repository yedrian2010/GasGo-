
/* =========================================
   GASGO REWARDS DATA
   Version 1.0.0
   ========================================= */

window.GasGoRewardsData = {

  version: "1.0.0",
  demoMode: true,
  currency: "USD",

  settings: {
    pointsPerDollar: 5,
    welcomeBonus: 100,
    vehicleBonus: 50,
    referralBonus: 150,
    gasGoLinkBonus: 200,
    startingPoints: 0,
    pointsExpirationDays: 365
  },

  // MEMBERSHIP LEVELS

  tiers: [
    {
      id: "bronze",
      name: "Bronze",
      minPoints: 0,
      multiplier: 1,
      color: "#CD7F32"
    },
    {
      id: "silver",
      name: "Silver",
      minPoints: 1000,
      multiplier: 1.25,
      color: "#C0C0C0"
    },
    {
      id: "gold",
      name: "Gold",
      minPoints: 5000,
      multiplier: 1.5,
      color: "#FFD700"
    },
    {
      id: "platinum",
      name: "Platinum",
      minPoints: 15000,
      multiplier: 2,
      color: "#A8C7E7"
    }
  ],

  // PARTNER PROGRAMS

  programs: [
    {
      id: "gasgo",
      name: "GasGo Rewards",
      initials: "GG",
      color: "#00C853",
      pointsPerDollar: 5,
      description: "Drive. Earn. Redeem."
    },
    {
      id: "puma",
      name: "Puma Rewards",
      initials: "P",
      color: "#009640",
      pointsPerDollar: 5,
      description: "Fuel your next adventure."
    },
    {
      id: "shell",
      name: "Shell Rewards",
      initials: "S",
      color: "#FFCC00",
      pointsPerDollar: 5,
      description: "More rewards with every stop."
    },
    {
      id: "total",
      name: "TotalEnergies Rewards",
      initials: "T",
      color: "#EF3340",
      pointsPerDollar: 5,
      description: "Energy for every journey."
    },
    {
      id: "gulf",
      name: "Gulf Rewards",
      initials: "G",
      color: "#FF7900",
      pointsPerDollar: 5,
      description: "Make every mile count."
    },
    {
      id: "texaco",
      name: "Texaco Rewards",
      initials: "T",
      color: "#D71920",
      pointsPerDollar: 5,
      description: "Earn more on the road."
    },
    {
      id: "mobil",
      name: "Mobil Rewards",
      initials: "M",
      color: "#005DAA",
      pointsPerDollar: 5,
      description: "Rewards that keep you moving."
    }
  ],

  // REWARD CATEGORIES

  categories: [
    { id: "all", name: "All Rewards", icon: "🎁" },
    { id: "fuel", name: "Fuel", icon: "⛽" },
    { id: "food", name: "Food & Drinks", icon: "☕" },
    { id: "carcare", name: "Car Care", icon: "🚘" },
    { id: "technology", name: "Technology", icon: "📱" },
    { id: "ev", name: "EV Charging", icon: "⚡" }
  ],

  // REWARDS CATALOG

  rewards: [

    // GASGO EXCLUSIVE

    {
      id: "gg01",
      program: "gasgo",
      category: "fuel",
      name: "$1 Fuel Discount",
      description: "Save $1 on an eligible fuel purchase.",
      points: 500,
      icon: "⛽"
    },
    {
      id: "gg02",
      program: "gasgo",
      category: "fuel",
      name: "$5 Fuel Discount",
      description: "Save $5 on your next eligible fill-up.",
      points: 2500,
      icon: "⛽"
    },
    {
      id: "gg03",
      program: "gasgo",
      category: "fuel",
      name: "$10 Fuel Discount",
      description: "Get $10 off an eligible fuel purchase.",
      points: 5000,
      icon: "⛽"
    },
    {
      id: "gg04",
      program: "gasgo",
      category: "technology",
      name: "$5 Off GasGo Link",
      description: "Save on your GasGo Link device.",
      points: 2500,
      icon: "📱"
    },
    {
      id: "gg05",
      program: "gasgo",
      category: "technology",
      name: "50% Off GasGo Link",
      description: "Get half off the proposed device price.",
      points: 10000,
      icon: "📱"
    },
    {
      id: "gg06",
      program: "gasgo",
      category: "technology",
      name: "Free GasGo Link",
      description: "Redeem points for a GasGo Link device.",
      points: 20000,
      icon: "🎁"
    },
    {
      id: "gg07",
      program: "gasgo",
      category: "ev",
      name: "$2 EV Charging Credit",
      description: "Save on eligible EV charging.",
      points: 1000,
      icon: "⚡"
    },
    {
      id: "gg08",
      program: "gasgo",
      category: "ev",
      name: "$5 EV Charging Credit",
      description: "Get $5 in eligible charging credit.",
      points: 2500,
      icon: "⚡"
    },

    // PUMA

    {
      id: "pu01",
      program: "puma",
      category: "food",
      name: "Free Coffee",
      description: "Enjoy a regular coffee.",
      points: 750,
      icon: "☕"
    },
    {
      id: "pu02",
      program: "puma",
      category: "food",
      name: "Free Snack",
      description: "Choose an eligible snack.",
      points: 1250,
      icon: "🍫"
    },
    {
      id: "pu03",
      program: "puma",
      category: "fuel",
      name: "$3 Fuel Discount",
      description: "Save on your next fill-up.",
      points: 1500,
      icon: "⛽"
    },
    {
      id: "pu04",
      program: "puma",
      category: "food",
      name: "Free Breakfast Combo",
      description: "Enjoy an eligible breakfast combo.",
      points: 3000,
      icon: "🥪"
    },

    // SHELL

    {
      id: "sh01",
      program: "shell",
      category: "fuel",
      name: "$2 Fuel Discount",
      description: "Save $2 on eligible fuel.",
      points: 1000,
      icon: "⛽"
    },
    {
      id: "sh02",
      program: "shell",
      category: "fuel",
      name: "$5 Premium Fuel Discount",
      description: "Save on eligible premium fuel.",
      points: 2500,
      icon: "⛽"
    },
    {
      id: "sh03",
      program: "shell",
      category: "carcare",
      name: "20% Off Car Wash",
      description: "Discount at participating locations.",
      points: 1500,
      icon: "🧽"
    },
    {
      id: "sh04",
      program: "shell",
      category: "carcare",
      name: "Free Basic Car Wash",
      description: "Redeem a basic vehicle wash.",
      points: 4000,
      icon: "🚘"
    },

    // TOTALENERGIES

    {
      id: "to01",
      program: "total",
      category: "fuel",
      name: "$3 Fuel Discount",
      description: "Save on eligible fuel purchases.",
      points: 1500,
      icon: "⛽"
    },
    {
      id: "to02",
      program: "total",
      category: "carcare",
      name: "$5 Off Lubricants",
      description: "Save on selected automotive lubricants.",
      points: 2500,
      icon: "🛢️"
    },
    {
      id: "to03",
      program: "total",
      category: "food",
      name: "Free Beverage",
      description: "Choose an eligible beverage.",
      points: 1000,
      icon: "🥤"
    },
    {
      id: "to04",
      program: "total",
      category: "carcare",
      name: "$10 Oil Change Discount",
      description: "Save on eligible oil change services.",
      points: 5000,
      icon: "🔧"
    },

    // GULF

    {
      id: "gu01",
      program: "gulf",
      category: "food",
      name: "Free Energy Drink",
      description: "Choose an eligible energy drink.",
      points: 1500,
      icon: "🥤"
    },
    {
      id: "gu02",
      program: "gulf",
      category: "fuel",
      name: "$2 Fuel Discount",
      description: "Save on your next eligible fill-up.",
      points: 1000,
      icon: "⛽"
    },
    {
      id: "gu03",
      program: "gulf",
      category: "food",
      name: "Free Snack Combo",
      description: "Enjoy a snack and beverage.",
      points: 2500,
      icon: "🍿"
    },

    // TEXACO

    {
      id: "tx01",
      program: "texaco",
      category: "fuel",
      name: "$5 Fuel Discount",
      description: "Save on an eligible fuel purchase.",
      points: 2500,
      icon: "⛽"
    },
    {
      id: "tx02",
      program: "texaco",
      category: "carcare",
      name: "Free Air Freshener",
      description: "Choose an eligible air freshener.",
      points: 1500,
      icon: "🌲"
    },
    {
      id: "tx03",
      program: "texaco",
      category: "food",
      name: "Free Coffee",
      description: "Enjoy a regular coffee.",
      points: 750,
      icon: "☕"
    },

    // MOBIL

    {
      id: "mo01",
      program: "mobil",
      category: "fuel",
      name: "$3 Fuel Discount",
      description: "Save on your next eligible fill-up.",
      points: 1500,
      icon: "⛽"
    },
    {
      id: "mo02",
      program: "mobil",
      category: "carcare",
      name: "$10 Off Motor Oil",
      description: "Save on selected motor oil products.",
      points: 5000,
      icon: "🛢️"
    },
    {
      id: "mo03",
      program: "mobil",
      category: "carcare",
      name: "20% Off Oil Change",
      description: "Discount on eligible maintenance.",
      points: 7500,
      icon: "🔧"
    },
    {
      id: "mo04",
      program: "mobil",
      category: "food",
      name: "Free Beverage",
      description: "Choose an eligible beverage.",
      points: 1000,
      icon: "🥤"
    }
  ],

  // SPECIAL PROMOTIONS

  offers: [
    {
      id: "offer01",
      program: "gasgo",
      title: "Double Points Weekend",
      description: "Earn twice the base points on eligible purchases.",
      multiplier: 2,
      schedule: "weekend",
      icon: "⚡",
      active: true
    },
    {
      id: "offer02",
      program: "gasgo",
      title: "Birthday Bonus",
      description: "Celebrate your birthday with 250 bonus points.",
      bonusPoints: 250,
      schedule: "birthday",
      icon: "🎂",
      active: true
    },
    {
      id: "offer03",
      program: "puma",
      title: "Morning Rewards",
      description: "Earn double points on eligible morning purchases.",
      multiplier: 2,
      startHour: 6,
      endHour: 10,
      schedule: "daily",
      icon: "☕",
      active: true
    },
    {
      id: "offer04",
      program: "shell",
      title: "Premium Fuel Bonus",
      description: "Earn 100 extra points on eligible premium fuel purchases.",
      bonusPoints: 100,
      fuelType: "premium",
      icon: "⛽",
      active: true
    },
    {
      id: "offer05",
      program: "gasgo",
      title: "Invite a Friend",
      description: "Earn 150 points for an eligible referral.",
      bonusPoints: 150,
      icon: "👥",
      active: true
    }
  ]

};

console.log(
  "GasGo Rewards Data v" +
  window.GasGoRewardsData.version +
  " loaded successfully."
);
