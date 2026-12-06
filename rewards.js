
/* =========================================
   GASGO REWARDS ENGINE
   Version 1.0.0
   ========================================= */

(() => {
  "use strict";

  const DATA = window.GasGoRewardsData;

  if (!DATA) {
    console.error("GasGo Rewards Data not found.");
    return;
  }

  const STORAGE_KEY = "gasgo_rewards_v1";

  const $ = id => document.getElementById(id);

  const format = number =>
    Number(number).toLocaleString("en-US");

  const program = id =>
    DATA.programs.find(p => p.id === id);

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) +
    Math.random().toString(36).slice(2);

  let selectedCategory = "all";
  let selectedReward = null;
  let toastTimer;

  /* =========================================
     STORAGE
     ========================================= */

  function createState() {
    const balances = {};

    DATA.programs.forEach(p => {
      balances[p.id] = 0;
    });

    const bonus = DATA.settings.welcomeBonus;

    balances.gasgo = bonus;

    return {
      version: 1,
      memberId: "GG-" +
        uid().replace(/-/g, "").slice(0, 8).toUpperCase(),
      balances,
      favorite: "",
      lifetimePoints: bonus,
      annualPoints: bonus,
      year: membershipYear(),
      totalRedeemed: 0,
      transactions: [{
        id: uid(),
        type: "earned",
        program: "gasgo",
        title: "Welcome Bonus",
        points: bonus,
        date: new Date().toISOString()
      }],
      redemptions: []
    };
  }


  /* GASGO MEMBERSHIP V2 */

  function membershipYear() {
    return Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Puerto_Rico",
        year: "numeric"
      }).format(new Date())
    );
  }

  function membershipTierFor(points) {
    return [...DATA.tiers]
      .reverse()
      .find(tier =>
        points >= tier.minPoints
      ) || DATA.tiers[0];
  }

  function membershipHistory(target) {
    if (!Array.isArray(target.membershipHistory)) {
      target.membershipHistory = [];
    }

    return target.membershipHistory;
  }

  function recordMembershipChange(
    target,
    previous,
    current,
    reason
  ) {
    if (previous.id === current.id) return;

    membershipHistory(target).unshift({
      id: uid(),
      from: previous.id,
      to: current.id,
      reason,
      year: membershipYear(),
      points: target.annualPoints,
      date: new Date().toISOString()
    });
  }

  function normalizeMembership(target) {
    const year = membershipYear();

    target.annualPoints = Math.max(
      0,
      Math.floor(
        Number(target.annualPoints) || 0
      )
    );

    membershipHistory(target);

    if (target.year !== year) {

      const previous = membershipTierFor(
        target.annualPoints
      );

      target.year = year;
      target.annualPoints = 0;

      recordMembershipChange(
        target,
        previous,
        DATA.tiers[0],
        "Annual renewal"
      );
    }

    return target;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) return createState();

      const saved = JSON.parse(raw);

      if (
        saved.version !== 1 ||
        !saved.balances ||
        !Array.isArray(saved.transactions) ||
        !Array.isArray(saved.redemptions)
      ) {
        return createState();
      }

      DATA.programs.forEach(p => {
        const value = Number(saved.balances[p.id]);

        saved.balances[p.id] =
          Number.isFinite(value) && value >= 0
            ? Math.floor(value)
            : 0;
      });

      return normalizeMembership(saved);

    } catch (error) {
      console.warn("Unable to load rewards:", error);
      return createState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );
    } catch (error) {
      console.warn("Unable to save rewards:", error);
      notify("Storage unavailable. Progress may not be saved.", true);
    }
  }

  function balance(id) {
    return Number(state.balances[id]) || 0;
  }

  function totalBalance() {
    return DATA.programs.reduce(
      (sum, p) => sum + balance(p.id), 0
    );
  }

  /* =========================================
     MEMBERSHIP LEVELS
     ========================================= */

  function getTier() {
    return [...DATA.tiers]
      .reverse()
      .find(t => state.annualPoints >= t.minPoints)
      || DATA.tiers[0];
  }

  function getNextTier() {
    return DATA.tiers.find(
      t => t.minPoints > state.annualPoints
    );
  }

  function renderMembership() {
    const tier = getTier();
    const next = getNextTier();

    $("totalPoints").textContent =
      format(totalBalance());

    /* GASGO POINTS DISPLAY V2 */

    $("totalPointsValue").textContent =
      DATA.formatPointsValue(totalBalance())
      + " in estimated demo rewards";

    $("membershipTier").textContent = tier.name;
    $("membershipTier").style.color = tier.color;

    $("currentLevel").textContent = tier.name;

    $("nextLevel").textContent =
      next ? next.name : "Max Level";

    $("lifetimePoints").textContent =
      format(state.lifetimePoints);

    $("totalRedeemed").textContent =
      format(state.totalRedeemed);

    $("pointsMultiplier").textContent =
      tier.multiplier + "x";

    let progress = 100;

    if (next) {
      progress =
        ((state.annualPoints - tier.minPoints) /
        (next.minPoints - tier.minPoints)) * 100;

      $("tierMessage").textContent =
        format(next.minPoints - state.annualPoints) +
        " points to reach " + next.name + ".";

    } else {
      $("tierMessage").textContent =
        "You reached our highest membership level!";
    }

    $("tierProgress").style.width =
      Math.max(0, Math.min(100, progress)) + "%";
  }


  function membershipBenefits(tier) {
    const benefits = [
      (DATA.settings.pointsPerDollar *
        tier.multiplier) +
        " points per eligible dollar",
      "Birthday reward",
      "Fuel and car wash rewards"
    ];

    if (tier.id === "silver") {
      benefits.push("25% more base purchase points");
    }

    if (tier.id === "gold") {
      benefits.push(
        "50% more base purchase points",
        "Access to Gold Exclusive promotions"
      );
    }

    if (tier.id === "platinum") {
      benefits.push(
        "Double base purchase points",
        "Access to Gold Exclusive promotions"
      );
    }

    return benefits;
  }

  function renderLevels() {
    const current = getTier();

    const container = $("membershipLevels");

    container.innerHTML = DATA.tiers.map(tier => `
      <article
        class="membership-v2-card
          ${current.id === tier.id
            ? "membership-v2-current" : ""}"
        style="--member-color:${tier.color}">

        <div class="membership-v2-header">
          <strong>GasGo</strong>
          <span>♛</span>
        </div>

        <h3>${tier.name.toUpperCase()}</h3>

        <p class="membership-v2-label">
          MEMBERSHIP
        </p>

        <div class="membership-v2-stats">
          <div>
            <small>Points per dollar</small>
            <strong>
              ${DATA.settings.pointsPerDollar *
                tier.multiplier}
            </strong>
          </div>

          <div>
            <small>Annual points required</small>
            <strong>
              ${format(tier.minPoints)}
            </strong>
          </div>
        </div>

        <div class="membership-v2-benefits">
          ${membershipBenefits(tier).map(
            benefit => `<p>✓ ${escapeHTML(benefit)}</p>`
          ).join("")}
        </div>

        <div class="membership-v2-status">
          ${current.id === tier.id
            ? "YOUR CURRENT LEVEL"
            : state.annualPoints >= tier.minPoints
              ? "LEVEL ACHIEVED"
              : format(
                  tier.minPoints - state.annualPoints
                ) + " more annual points required"}
        </div>

      </article>
    `).join("");
  }

  function renderMembershipDetails() {
    const container = $("gasgoMembershipDetails");

    if (!container) return;

    const tier = getTier();
    const next = getNextTier();

    const renewalYear = membershipYear() + 1;

    const renewal = new Date(
      Date.UTC(renewalYear,0,1,4)
    );

    const days = Math.max(
      0,
      Math.ceil(
        (renewal.getTime() - Date.now()) /
        86400000
      )
    );

    const progress = next
      ? Math.max(0,Math.min(100,
          (state.annualPoints - tier.minPoints) /
          (next.minPoints - tier.minPoints) * 100
        ))
      : 100;

    container.innerHTML = `
      <h2>Your Membership</h2>

      <div class="membership-v2-summary">

        <div>
          <small>Current level</small>
          <strong>${tier.name}</strong>
        </div>

        <div>
          <small>Annual qualifying points</small>
          <strong>${format(state.annualPoints)}</strong>
        </div>

        <div>
          <small>GasGo redeemable balance</small>
          <strong>${format(balance("gasgo"))} pts</strong>
        </div>

        <div>
          <small>Base earning rate</small>
          <strong>
            ${DATA.settings.pointsPerDollar *
              tier.multiplier} pts/$
          </strong>
        </div>

      </div>

      <div class="membership-v2-progress">
        <div style="width:${progress}%"></div>
      </div>

      <p class="membership-v2-note">
        ${next
          ? format(
              next.minPoints - state.annualPoints
            ) + " points to reach " + next.name
          : "Highest membership level achieved"}
      </p>

      <div class="membership-v2-renewal">
        <strong>Annual renewal</strong>

        <p>January 1, ${renewalYear}</p>

        <p>${days} days remaining</p>

        <small>
          Your qualifying points reset each
          calendar year. Redeeming rewards does
          not lower your membership level.
          Your redeemable balance is not reset
          by membership renewal.
        </small>
      </div>

      <p class="membership-v2-note">
        Membership is based on points earned
        during the current calendar year.
        Earn qualifying points again after
        renewal to reach your preferred level.
        All benefits are simulated.
      </p>
    `;
  }

  function renderMembershipHistory() {
    const container = $("gasgoMembershipHistory");

    if (!container) return;

    container.replaceChildren();

    const title = document.createElement("h2");

    title.textContent = "Membership History";

    container.appendChild(title);

    const records = membershipHistory(state);

    if (!records.length) {
      const empty = document.createElement("p");

      empty.className = "membership-v2-note";

      empty.textContent =
        "Your future membership changes " +
        "will appear here.";

      container.appendChild(empty);
      return;
    }

    records.forEach(record => {

      const from = DATA.tiers.find(
        tier => tier.id === record.from
      );

      const to = DATA.tiers.find(
        tier => tier.id === record.to
      );

      if (!from || !to) return;

      const row = document.createElement("article");

      row.className = "membership-history-row";

      const name = document.createElement("strong");

      name.textContent =
        from.name + " → " + to.name;

      const reason = document.createElement("p");

      reason.textContent = record.reason;

      const date = document.createElement("small");

      date.textContent =
        formatDate(record.date) +
        " · " + format(record.points) +
        " annual pts";

      row.append(name,reason,date);

      container.appendChild(row);
    });
  }

  function showMembershipCelebration() {
    const records = membershipHistory(state);

    const latest = records[0];

    if (!latest ||
        latest.id === state.lastCelebratedMembership) {
      return;
    }

    const from = DATA.tiers.find(
      tier => tier.id === latest.from
    );

    const to = DATA.tiers.find(
      tier => tier.id === latest.to
    );

    if (!from || !to ||
        to.minPoints <= from.minPoints) {
      return;
    }

    if (Date.now() -
        new Date(latest.date).getTime() > 120000) {
      return;
    }

    if ($("gasgoMembershipCelebration")) return;

    const previous =
      state.lastCelebratedMembership;

    state.lastCelebratedMembership = latest.id;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

    } catch (error) {
      state.lastCelebratedMembership = previous;
      return;
    }

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoMembershipCelebration";
    dialog.className = "membership-celebration";

    const crown = document.createElement("div");

    crown.className = "membership-celebration-crown";
    crown.style.color = to.color;
    crown.textContent = "♛";

    const title = document.createElement("h2");

    title.textContent =
      "Congratulations!";

    const message = document.createElement("p");

    message.textContent =
      "You are now a GasGo " +
      to.name + " member!";

    const benefit = document.createElement("strong");

    benefit.textContent =
      (DATA.settings.pointsPerDollar *
        to.multiplier) +
      " points per eligible dollar";

    const button = document.createElement("button");

    button.type = "button";
    button.className = "membership-v2-button";
    button.textContent = "Continue";

    button.onclick = () => dialog.close();

    dialog.addEventListener(
      "close",
      () => dialog.remove(),
      {once:true}
    );

    dialog.append(
      crown,title,message,benefit,button
    );

    document.body.appendChild(dialog);

    dialog.showModal();
  }

  function renderPrograms() {
    $("overviewPrograms").innerHTML =
      DATA.programs.map(p => `
        <article class="program-card">

          <div class="program-logo"
               style="--brand-color:${p.color}">
            ${p.initials}
          </div>

          <div class="program-info">
            <h3>${p.name}</h3>
            <p>${p.description}</p>
          </div>

          <div class="program-balance">
            ${format(balance(p.id))} pts
            <small class="gasgo-points-value">
              ${DATA.formatPointsValue(balance(p.id))}
              estimated value
            </small>
          </div>

        </article>
      `).join("");
  }

  function renderCards() {
    $("digitalCards").innerHTML =
      DATA.programs.map(p => `
        <article class="digital-card"
                 style="--brand-color:${p.color}">

          <h3>${p.name}</h3>

          <p>
            ${state.favorite === p.id
              ? "★ Favorite brand"
              : "Demo loyalty membership"}
          </p>

          <div class="card-points">
            ${format(balance(p.id))} pts
          </div>

          <button type="button"
                  data-show-card="${p.id}">
            View Digital Card
          </button>

        </article>
      `).join("");
  }

  function showCard(id = "gasgo") {
    const p = program(id);

    if (!p) return;

    $("cardProgramName").textContent = p.name;
    $("cardMemberName").textContent = "GasGo Member";

    $("memberNumber").textContent =
      state.memberId + "-" + id.toUpperCase();

    $("modalCard").style.background =
      `linear-gradient(135deg, ${p.color}66, #101813)`;

    // Demo card identifier.
    // A real QR system requires additional integration.

    $("cardQR").innerHTML = `
      <div style="text-align:center;padding:10px">
        <div style="font-size:44px">💳</div>
        <strong>DEMO CARD</strong>
        <p style="color:#333;font-size:11px">
          QR integration pending
        </p>
      </div>
    `;

    openModal("cardModal");
  }

  /* =========================================
     REWARD CATALOG
     ========================================= */

  function rewardHTML(reward) {
    const p = program(reward.program);
    const available = balance(reward.program);
    const affordable = available >= reward.points;

    return `
      <article class="reward-card">

        <div class="reward-icon">
          ${reward.icon}
        </div>

        <span class="reward-brand">
          ${p.name}
        </span>

        <h3>${reward.name}</h3>

        <p>${reward.description}</p>

        <div class="reward-points">
          ${format(reward.points)} pts
        </div>

        <button type="button"
                class="primary-button"
                data-redeem="${reward.id}"
                ${affordable ? "" : "disabled"}>

          ${affordable
            ? "Redeem Reward"
            : format(reward.points - available) +
              " pts needed"}

        </button>

      </article>
    `;
  }

  function renderFeatured() {
    const ids = [
      "gg02", "pu01", "sh04",
      "to03", "tx02"
    ];

    $("featuredRewards").innerHTML =
      DATA.rewards
        .filter(r => ids.includes(r.id))
        .map(rewardHTML)
        .join("");
  }

  function renderCategories() {
    $("categoryFilters").innerHTML =
      DATA.categories.map(category => `
        <button type="button"
                class="category-chip ${
                  selectedCategory === category.id
                    ? "active" : ""
                }"
                data-category="${category.id}">

          ${category.icon} ${category.name}

        </button>
      `).join("");
  }

  function renderCatalog() {
    const search =
      $("rewardSearch").value.toLowerCase().trim();

    const brand = $("programFilter").value;
    const affordable = $("affordableOnly").checked;
    const sort = $("rewardSort").value;

    let rewards = DATA.rewards.filter(r => {

      const matchesSearch =
        `${r.name} ${r.description} ${program(r.program).name}`
          .toLowerCase().includes(search);

      const matchesProgram =
        brand === "all" || r.program === brand;

      const matchesCategory =
        selectedCategory === "all" ||
        r.category === selectedCategory;

      const matchesBalance =
        !affordable ||
        balance(r.program) >= r.points;

      return matchesSearch &&
        matchesProgram &&
        matchesCategory &&
        matchesBalance;
    });

    if (sort === "low") {
      rewards.sort((a, b) => a.points - b.points);
    }

    if (sort === "high") {
      rewards.sort((a, b) => b.points - a.points);
    }

    $("rewardCount").textContent =
      rewards.length + " rewards available";

    $("rewardCatalog").innerHTML =
      rewards.length
        ? rewards.map(rewardHTML).join("")
        : `<div class="empty-state">
            No matching rewards found.
           </div>`;
  }

  /* =========================================
     SPECIAL OFFERS
     ========================================= */

  function puertoRicoTime() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Puerto_Rico",
      weekday: "short",
      hour: "numeric",
      hourCycle: "h23"
    }).formatToParts(new Date());

    return {
      day: parts.find(p => p.type === "weekday")?.value,
      hour: Number(parts.find(p => p.type === "hour")?.value)
    };
  }

  function isOfferAvailable(offer) {
    if (!offer.active) return false;

    const time = puertoRicoTime();

    if (offer.schedule === "weekend") {
      return ["Sat", "Sun"].includes(time.day);
    }

    if (offer.schedule === "daily") {
      return time.hour >= offer.startHour &&
        time.hour < offer.endHour;
    }

    return true;
  }


  /* GASGO PROMOTIONS V1 */

  const PROMOTIONS = [
    {
      id: "weekend-v1",
      name: "Weekend Boost",
      description:
        "Double points on weekend purchases.",
      multiplier: 2,
      bonus: 0,
      limit: 2,
      weekly: true,
      weekend: true,
      minimum: 10,
      icon: "⚡"
    },
    {
      id: "triple-v1",
      name: "Triple Points",
      description:
        "Triple points on one eligible purchase.",
      multiplier: 3,
      bonus: 0,
      limit: 1,
      duration: 7,
      minimum: 20,
      icon: "🔥"
    },
    {
      id: "gasgo100-v1",
      name: "GasGo Bonus",
      description:
        "Earn 100 additional points.",
      multiplier: 1,
      bonus: 100,
      limit: 1,
      code: "GASGO100",
      minimum: 10,
      icon: "🎁"
    },
    {
      id: "gold-v1",
      name: "Gold Exclusive",
      description:
        "Double points for Gold and Platinum members.",
      multiplier: 2,
      bonus: 0,
      limit: 1,
      duration: 30,
      minimum: 20,
      tiers: ["gold","platinum"],
      icon: "👑"
    }
  ];

  function promotionDateParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Puerto_Rico",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short"
    }).formatToParts(date);

    return Object.fromEntries(
      parts.map(item => [item.type,item.value])
    );
  }

  function promotionWeek(date = new Date()) {
    const parts = promotionDateParts(date);

    const day = new Date(Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day)
    ));

    const offset = (day.getUTCDay() + 6) % 7;

    day.setUTCDate(day.getUTCDate() - offset);

    return day.toISOString().slice(0,10);
  }

  function promotionState() {
    if (!state.promotions ||
        typeof state.promotions !== "object") {

      state.promotions = {
        active: null,
        unlocked: [],
        startedAt: new Date().toISOString()
      };
    }

    if (!Array.isArray(state.promotions.unlocked)) {
      state.promotions.unlocked = [];
    }

    return state.promotions;
  }

  function promotionRemaining(promo) {
    const week = promotionWeek();

    const used = getPurchaseRecords().filter(
      record =>
        record.promotionId === promo.id &&
        ["pending","approved"].includes(
          record.status
        ) &&
        (!promo.weekly ||
          record.promotionWeek === week)
    ).length;

    return Math.max(0,promo.limit - used);
  }

  function promotionExpires(promo) {
    if (!promo.duration) return null;

    return new Date(
      new Date(
        promotionState().startedAt
      ).getTime() +
      promo.duration * 86400000
    );
  }

  function promotionEligibility(promo, amount) {
    if (!promo) return "No promotion selected";

    if (promo.code &&
        !promotionState().unlocked.includes(
          promo.id
        )) {
      return "Enter promo code";
    }

    if (promo.tiers &&
        !promo.tiers.includes(getTier().id)) {
      return "Membership required";
    }

    const expires = promotionExpires(promo);

    if (expires && Date.now() >= expires.getTime()) {
      return "Expired";
    }

    if (promo.weekend &&
        !["Sat","Sun"].includes(
          promotionDateParts().weekday
        )) {
      return "Available on weekends";
    }

    if (promotionRemaining(promo) <= 0) {
      return "Usage limit reached";
    }

    if (amount !== undefined &&
        amount < promo.minimum) {

      return "Minimum purchase $" + promo.minimum;
    }

    return "";
  }

  function activePromotion() {
    return PROMOTIONS.find(
      promo =>
        promo.id === promotionState().active
    ) || null;
  }

  function savePromotion(previous) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

      return true;

    } catch (error) {
      state = previous;

      notify("Unable to save promotion.",true);

      return false;
    }
  }

  function activatePromotion(id) {
    state = loadState();

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    const settings = promotionState();

    if (settings.active === id) {

      settings.active = null;

      if (!savePromotion(previous)) return;

      renderAll();

      notify("Promotion removed.");
      return;
    }

    const promo = PROMOTIONS.find(
      item => item.id === id
    );

    const reason = promotionEligibility(promo);

    if (reason) {
      notify(reason,true);
      renderAll();
      return;
    }

    settings.active = id;

    if (!savePromotion(previous)) return;

    renderAll();

    notify(promo.name + " activated!");
  }

  function unlockPromotionCode() {
    const field = $("gasgoPromoCode");

    const code = field.value.trim().toUpperCase();

    state = loadState();

    const promo = PROMOTIONS.find(
      item => item.code === code
    );

    if (!promo) {
      notify("Invalid promo code.",true);
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    const settings = promotionState();

    if (settings.unlocked.includes(promo.id)) {
      notify("Promo code already unlocked.",true);
      return;
    }

    settings.unlocked.push(promo.id);

    if (!savePromotion(previous)) return;

    field.value = "";

    renderAll();

    notify("Promo code unlocked. Activate your offer.");
  }

  function updatePromotionCountdowns() {
    document.querySelectorAll(
      "[data-promo-expiration]"
    ).forEach(element => {

      const remaining = Math.max(
        0,
        Number(element.dataset.promoExpiration)
        - Date.now()
      );

      if (!remaining) {
        element.textContent = "Expired";
        return;
      }

      const seconds = Math.floor(remaining / 1000);

      const days = Math.floor(seconds / 86400);
      const hours = Math.floor(seconds / 3600) % 24;
      const minutes = Math.floor(seconds / 60) % 60;
      const secs = seconds % 60;

      element.textContent =
        days + "d " +
        String(hours).padStart(2,"0") + "h " +
        String(minutes).padStart(2,"0") + "m " +
        String(secs).padStart(2,"0") + "s";
    });
  }

  function renderOffers() {
    const container = $("offersList");

    const settings = promotionState();

    container.replaceChildren();

    const notice = document.createElement("p");

    notice.className = "promo-note";

    notice.textContent =
      "Demo campaigns. Activate one promotion " +
      "before submitting a purchase.";

    container.appendChild(notice);

    const codeBox = document.createElement("form");

    codeBox.className = "promo-code-box";

    codeBox.innerHTML = `
      <h3>Have a promo code?</h3>

      <input id="gasgoPromoCode"
             type="text"
             maxlength="30"
             placeholder="Enter promo code"
             autocomplete="off"
             required>

      <button type="submit"
              class="promo-button">
        Apply code
      </button>
    `;

    codeBox.onsubmit = event => {
      event.preventDefault();
      unlockPromotionCode();
    };

    container.appendChild(codeBox);

    PROMOTIONS.forEach(promo => {

      const card = document.createElement("article");

      card.className = "promo-card";

      const reason = promotionEligibility(promo);

      const active = settings.active === promo.id;

      const expires = promotionExpires(promo);

      const title = document.createElement("h3");

      title.textContent =
        promo.icon + " " + promo.name;

      const benefit = document.createElement("strong");

      benefit.className = "promo-benefit";

      benefit.textContent =
        promo.bonus
          ? "+" + promo.bonus + " POINTS"
          : promo.multiplier + "X POINTS";

      const description = document.createElement("p");

      description.textContent = promo.description;

      const minimum = document.createElement("p");

      minimum.className = "promo-note";

      minimum.textContent =
        "Minimum purchase: $" + promo.minimum;

      const remaining = document.createElement("p");

      remaining.className = "promo-note";

      remaining.textContent =
        promotionRemaining(promo) +
        " of " + promo.limit +
        " uses remaining" +
        (promo.weekly ? " this week" : "");

      card.append(
        title,benefit,description,minimum,remaining
      );

      if (expires) {
        const timer = document.createElement("p");

        timer.className = "promo-countdown";

        timer.dataset.promoExpiration =
          expires.getTime();

        card.appendChild(timer);
      }

      const status = document.createElement("p");

      status.className = "promo-note";

      status.textContent =
        reason || (active ? "Activated" : "Available");

      card.appendChild(status);

      const button = document.createElement("button");

      button.type = "button";

      button.className = active
        ? "promo-secondary"
        : "promo-button";

      button.disabled = Boolean(reason) && !active;

      button.textContent = active
        ? "Remove active offer"
        : "Activate offer";

      button.onclick = () =>
        activatePromotion(promo.id);

      card.appendChild(button);

      container.appendChild(card);
    });

    const history = document.createElement("section");

    history.className = "promo-history";

    const heading = document.createElement("h3");

    heading.textContent = "Promotion History";

    history.appendChild(heading);

    const records = getPurchaseRecords().filter(
      record => record.promotionId
    );

    if (!records.length) {
      const empty = document.createElement("p");

      empty.className = "promo-note";

      empty.textContent =
        "No promotions used yet.";

      history.appendChild(empty);
    }

    records.forEach(record => {
      const row = document.createElement("article");

      row.className = "promo-history-row";

      const name = document.createElement("strong");

      name.textContent = record.promotionName;

      const details = document.createElement("p");

      details.textContent =
        record.status.charAt(0).toUpperCase() +
        record.status.slice(1) +
        " · $" + Number(record.amount).toFixed(2) +
        " · " +
        format(record.promotionBonus || 0) +
        " bonus pts";

      const date = document.createElement("small");

      date.textContent = formatDate(record.createdAt);

      row.append(name,details,date);

      history.appendChild(row);
    });

    container.appendChild(history);

    updatePromotionCountdowns();
  }

  function renderPurchasePromotion(points) {
    const preview = $("gasgoPurchaseValue");

    if (!preview) return;

    let box = $("gasgoPurchasePromotion");

    if (!box) {
      box = document.createElement("div");

      box.id = "gasgoPurchasePromotion";
      box.className = "promo-purchase-preview";

      preview.insertAdjacentElement(
        "afterend",box
      );
    }

    const promo = activePromotion();

    box.replaceChildren();

    const text = document.createElement("p");

    if (!promo) {
      text.textContent = "No active promotion.";
    } else if (points.promotionId) {
      text.textContent =
        promo.name +
        " · +" +
        format(points.promotionBonus) +
        " bonus pts";
    } else {
      text.textContent =
        promo.name + " — " +
        (promotionEligibility(
          promo,
          Number($("purchaseAmount").value)
        ) || "Enter a valid purchase amount.");
    }

    box.appendChild(text);

    if (promo) {
      const remove = document.createElement("button");

      remove.type = "button";

      remove.className = "promo-secondary";

      remove.textContent = "Remove promotion";

      remove.onclick = () =>
        activatePromotion(promo.id);

      box.appendChild(remove);
    }
  }

  /* GASGO PURCHASE POINTS V1 */

  function calculatePoints() {
    const id = $("purchaseProgram").value;
    const amount = Number($("purchaseAmount").value);

    const p = program(id);

    if (!p || id === "gasgo" ||
        !Number.isFinite(amount) ||
        amount < 1 || amount > 500 ||
        Math.abs(amount * 100 -
          Math.round(amount * 100)) > 0.000001) {

      return {
        gasgo: 0,
        partner: 0,
        total: 0
      };
    }

    const tier = getTier();

    const points = Math.floor(
      amount *
      DATA.settings.pointsPerDollar *
      tier.multiplier + 0.000001
    );

    const promo = activePromotion();

    const eligible = promo &&
      !promotionEligibility(promo,amount);

    const bonus = eligible
      ? Math.floor(
          points * (promo.multiplier - 1)
        ) + promo.bonus
      : 0;

    return {
      gasgo: points + bonus,
      partner: 0,
      total: points + bonus,
      basePoints: points,
      promotionId: eligible ? promo.id : null,
      promotionName: eligible ? promo.name : null,
      promotionBonus: bonus
    };
  }

  function updatePurchasePreview() {
    const points = calculatePoints();

    $("estimatedPoints").textContent =
      format(points.total) + " pts";

    $("estimatedPoints").title =
      "Pending verification. GasGo points only.";

    const preview = $("gasgoPurchaseValue");

    if (preview) {
      preview.textContent =
        DATA.formatPointsValue(points.total)
        + " estimated reward value";
    }

    renderPurchasePromotion(points);
  }

  function addPoints(id, points, title) {
    if (!program(id) || points <= 0) return;

    normalizeMembership(state);

    const previousTier = getTier();

    state.balances[id] = balance(id) + points;

    state.lifetimePoints += points;
    state.annualPoints += points;

    recordMembershipChange(
      state,
      previousTier,
      getTier(),
      title
    );

    state.transactions.unshift({
      id: uid(),
      type: "earned",
      program: id,
      title,
      points,
      date: new Date().toISOString()
    });
  }


  function getPurchaseRecords() {
    if (!Array.isArray(state.purchases)) {
      state.purchases = [];
    }

    return state.purchases;
  }

  function savePurchaseState(previous) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

      return true;

    } catch (error) {
      state = previous;

      notify("Unable to save purchase.", true);

      return false;
    }
  }

  function simulatePurchase(event) {
    event.preventDefault();

    const id = $("purchaseProgram").value;
    const p = program(id);
    const amount = Number($("purchaseAmount").value);
    const fuel = $("purchaseFuel").value;

    const reference = $("gasgoReceiptReference")
      .value.trim().toUpperCase();

    state = loadState();

    const points = calculatePoints();

    if (!p || points.total <= 0) {
      notify("Enter a valid purchase amount.",true);
      return;
    }

    if (activePromotion() && !points.promotionId) {
      notify(
        "Active promotion is not eligible. " +
        "Remove it or meet its requirements.",
        true
      );

      updatePurchasePreview();
      return;
    }

    if (!/^[A-Z0-9-]{4,40}$/.test(reference)) {
      notify(
        "Enter a valid receipt reference.",
        true
      );
      return;
    }

    const records = getPurchaseRecords();

    if (records.some(record =>
      record.program === id &&
      record.reference === reference
    )) {
      notify(
        "This receipt reference already exists.",
        true
      );
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    records.unshift({
      id: uid(),
      program: id,
      merchant: p.name,
      amount: amount,
      fuel: fuel,
      reference: reference,
      points: points.total,
      basePoints: points.basePoints,
      promotionId: points.promotionId,
      promotionName: points.promotionName,
      promotionBonus: points.promotionBonus,
      promotionWeek: promotionWeek(),
      tier: getTier().name,
      multiplier: getTier().multiplier,
      status: "pending",
      source: "demo",
      createdAt: new Date().toISOString()
    });

    if (points.promotionId) {
      promotionState().active = null;
    }

    if (!savePurchaseState(previous)) return;

    closeModal("purchaseModal");

    $("purchaseForm").reset();

    renderAll();

    notify(
      "Purchase submitted. Points pending approval."
    );
  }

  function reviewDemoPurchase(id, decision) {
    if (!["approved","rejected"].includes(decision)) {
      return;
    }

    state = loadState();

    const record = getPurchaseRecords().find(
      item => item.id === id
    );

    if (!record || record.status !== "pending") {
      notify(
        "This purchase has already been reviewed.",
        true
      );

      renderAll();
      return;
    }

    if (record.source !== "demo") return;

    if (decision === "approved" &&
        (!Number.isSafeInteger(record.points) ||
         record.points <= 0)) {

      notify("Invalid purchase points.",true);
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    record.status = decision;

    record.reviewedAt =
      new Date().toISOString();

    if (decision === "approved") {
      addPoints(
        "gasgo",
        record.points,
        "$" + record.amount.toFixed(2)
        + " purchase at " + record.merchant
      );

      state.transactions[0].purchaseId =
        record.id;

      state.transactions[0].source =
        "demo-purchase";

      if (record.promotionId) {
        state.transactions[0].promotionId =
          record.promotionId;

        state.transactions[0].promotionBonus =
          record.promotionBonus;

        state.transactions[0].title +=
          " · " + record.promotionName;
      }
    }

    if (!savePurchaseState(previous)) {
      renderAll();
      return;
    }

    renderAll();

    notify(
      decision === "approved"
        ? format(record.points) + " demo points earned!"
        : "Demo purchase rejected."
    );
  }

  function renderPurchaseRecords() {
    const container = $("gasgoPurchaseRecords");

    if (!container) return;

    const records = getPurchaseRecords();

    const pending = records.filter(
      item => item.status === "pending"
    );

    const pendingPoints = pending.reduce(
      (sum,item) => sum + item.points,0
    );

    container.replaceChildren();

    const header = document.createElement("div");

    header.innerHTML = `
      <h2>Purchase Activity</h2>
      <p class="purchase-note">
        Track your submitted purchases.
        Only approved purchases earn points.
      </p>

      <div class="purchase-summary">
        <div>
          <small>Pending purchases</small>
          <strong>${format(pending.length)}</strong>
        </div>
        <div>
          <small>Pending points</small>
          <strong>${format(pendingPoints)}</strong>
        </div>
      </div>

      <button type="button"
              id="gasgoNewPurchase"
              class="purchase-primary">
        + Submit demo purchase
      </button>

      <p class="purchase-note">
        Demo verification only. No actual
        merchant approval or payment processing.
      </p>
    `;

    container.appendChild(header);

    $("gasgoNewPurchase").onclick = () => {
      openModal("purchaseModal");
      updatePurchasePreview();
    };

    if (!records.length) {
      const empty = document.createElement("p");

      empty.className = "purchase-note";

      empty.textContent =
        "No purchases submitted yet.";

      container.appendChild(empty);
      return;
    }

    records.forEach(record => {
      const card = document.createElement("article");

      card.className = "purchase-record";

      const row = document.createElement("div");

      row.className = "purchase-record-top";

      const merchant = document.createElement("strong");

      merchant.textContent = record.merchant;

      const status = document.createElement("span");

      status.className =
        "purchase-status " + record.status;

      status.textContent =
        record.status.charAt(0).toUpperCase()
        + record.status.slice(1);

      row.append(merchant,status);

      const amount = document.createElement("h3");

      amount.textContent =
        "$" + Number(record.amount).toFixed(2);

      const points = document.createElement("p");

      points.textContent =
        format(record.points) + " pts"
        + " · " + record.tier
        + " · " + record.multiplier + "x";

      const reference = document.createElement("small");

      reference.textContent =
        "Receipt: " + record.reference;

      const date = document.createElement("small");

      date.textContent =
        new Date(record.createdAt).toLocaleString(
          "en-US",
          {timeZone:"America/Puerto_Rico"}
        );

      card.append(
        row,amount,points,reference,date
      );

      if (record.promotionId) {
        const promotion = document.createElement("p");

        promotion.className = "promo-purchase-preview";

        promotion.textContent =
          record.promotionName +
          " · +" +
          format(record.promotionBonus) +
          " bonus pts";

        card.appendChild(promotion);
      }

      if (record.status === "pending") {
        const actions = document.createElement("div");

        actions.className = "purchase-actions";

        const approve = document.createElement("button");

        approve.type = "button";
        approve.className = "purchase-primary";
        approve.textContent = "Demo approve";

        approve.onclick = () =>
          reviewDemoPurchase(record.id,"approved");

        const reject = document.createElement("button");

        reject.type = "button";
        reject.className = "purchase-reject";
        reject.textContent = "Demo reject";

        reject.onclick = () =>
          reviewDemoPurchase(record.id,"rejected");

        actions.append(approve,reject);

        card.appendChild(actions);
      }

      container.appendChild(card);
    });
  }


  /* GASGO CAR WASH REWARDS V1 */

  function isGasGoCarWash(reward) {
    return reward &&
      reward.category === "carwash" &&
      reward.program === "gasgo" &&
      reward.demoOnly === true;
  }

  function carWashExpiration(date, days) {
    const start = new Date(date).getTime();

    return new Date(
      start + days * 86400000
    ).toISOString();
  }

  function carWashStatus(record) {
    if (!record.expiresAt) return "Unknown";

    if (Date.now() >=
        new Date(record.expiresAt).getTime()) {
      return "Expired";
    }

    if (record.usedAt) return "Used";

    return "Available";
  }

  function renderCarWashRewards() {
    const container = $("gasgoCarWashRewards");

    if (!container) return;

    container.replaceChildren();

    const heading = document.createElement("h2");

    heading.textContent = "Car Wash Rewards";

    const description = document.createElement("p");

    description.className = "wash-note";

    description.textContent =
      "Keep your car clean with GasGo points.";

    const button = document.createElement("button");

    button.type = "button";
    button.className = "wash-button";
    button.textContent = "Explore Car Wash Rewards";

    button.onclick = () => {
      selectedCategory = "carwash";

      $("rewardSearch").value = "";
      $("programFilter").value = "all";
      $("affordableOnly").checked = false;

      openTab("redeem");
      renderCategories();
      renderCatalog();
    };

    const notice = document.createElement("p");

    notice.className = "wash-note";

    notice.textContent =
      "Demo offers only. No participating merchants confirmed.";

    container.append(
      heading,description,button,notice
    );
  }

  function renderCarWashCoupons() {
    const container = $("gasgoCarWashCoupons");

    if (!container) return;

    container.replaceChildren();

    const heading = document.createElement("h2");

    heading.textContent = "My Car Wash Coupons";

    container.appendChild(heading);

    const records = state.redemptions.filter(
      record => record.category === "carwash" &&
        record.expiresAt
    );

    if (!records.length) {
      const empty = document.createElement("p");

      empty.className = "wash-note";

      empty.textContent =
        "Your redeemed car wash coupons will appear here.";

      container.appendChild(empty);

      return;
    }

    records.forEach(record => {
      const card = document.createElement("article");

      card.className = "wash-coupon";

      const name = document.createElement("h3");

      name.textContent = record.name;

      const status = document.createElement("span");

      const currentStatus = carWashStatus(record);

      status.className =
        "wash-status " + currentStatus.toLowerCase();

      status.textContent = currentStatus;

      const code = document.createElement("strong");

      code.className = "wash-code";

      code.textContent = record.code;

      const merchant = document.createElement("p");

      merchant.textContent =
        record.merchant ||
        "GasGo Demo Car Wash Network";

      const expiration = document.createElement("p");

      expiration.className = "wash-note";

      expiration.textContent =
        "Expires: " + formatDate(record.expiresAt);

      const cost = document.createElement("p");

      cost.className = "wash-note";

      cost.textContent =
        format(record.points) + " points redeemed";

      const terms = document.createElement("p");

      terms.className = "wash-note";

      terms.textContent =
        "Single-use demo coupon. No cash value. " +
        "Cannot be combined with other offers. " +
        "Expired coupons do not automatically refund points.";

      card.append(
        name,status,code,merchant,
        expiration,cost,terms
      );

      if (currentStatus === "Available") {

        const copy = document.createElement("button");

        copy.type = "button";
        copy.className = "wash-button";
        copy.textContent = "Copy coupon code";

        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(
              record.code
            );

            notify("Coupon code copied.");

          } catch (error) {
            notify(
              "Copy unavailable. Select the code manually.",
              true
            );
          }
        };

        const use = document.createElement("button");

        use.type = "button";
        use.className = "wash-secondary";
        use.textContent = "Simulate coupon use";

        use.onclick = () =>
          useDemoCarWashCoupon(record.id);

        card.append(copy,use);
      }

      if (record.usedAt) {
        const used = document.createElement("p");

        used.className = "wash-note";

        used.textContent =
          "Used: " + formatDate(record.usedAt);

        card.appendChild(used);
      }

      container.appendChild(card);
    });
  }

  function useDemoCarWashCoupon(id) {
    state = loadState();

    const record = state.redemptions.find(
      item => item.id === id
    );

    if (!record ||
        record.category !== "carwash" ||
        !record.demoOnly ||
        carWashStatus(record) !== "Available") {

      notify("Coupon is unavailable.",true);

      renderAll();
      return;
    }

    if (!window.confirm(
      "Simulate using this coupon? " +
      "It cannot be used again."
    )) return;

    state = loadState();

    const latest = state.redemptions.find(
      item => item.id === id
    );

    if (!latest ||
        latest.category !== "carwash" ||
        !latest.demoOnly ||
        carWashStatus(latest) !== "Available") {

      renderAll();
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    latest.usedAt = new Date().toISOString();

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

    } catch (error) {
      state = previous;

      notify("Unable to save coupon.",true);
      return;
    }

    renderAll();

    notify("Demo coupon marked as used.");
  }

  function showRedemption(id) {
    const reward = DATA.rewards.find(r => r.id === id);

    if (!reward) return;

    const available = balance(reward.program);

    if (available < reward.points) {
      notify("Not enough points in this program.", true);
      return;
    }

    selectedReward = reward;

    $("redeemRewardIcon").textContent = reward.icon;

    $("redeemRewardName").textContent = reward.name;

    $("redeemRewardDescription").textContent =
      reward.description + " — " +
      program(reward.program).name;

    $("redeemCost").textContent =
      format(reward.points);

    $("redeemBalance").textContent =
      format(available);

    $("redeemRemaining").textContent =
      format(available - reward.points);


    if (isGasGoCarWash(reward)) {
      $("redeemRewardDescription").textContent =
        reward.description +
        " — Demo coupon valid for 30 days. " +
        "Single use. No cash value. " +
        "No automatic refund after expiration. " +
        "No real merchant participation.";
    }

    openModal("redeemModal");
  }

  function confirmRedemption() {
    state = loadState();

    const reward = selectedReward;

    if (!reward) return;

    if (balance(reward.program) < reward.points) {
      notify("Insufficient points.", true);
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    selectedReward = null;

    state.balances[reward.program] -= reward.points;

    state.totalRedeemed += reward.points;

    const code = "DEMO-" +
      uid().replace(/-/g, "").slice(0, 10).toUpperCase();

    const date = new Date().toISOString();

    state.transactions.unshift({
      id: uid(),
      type: "redeemed",
      program: reward.program,
      title: reward.name,
      points: reward.points,
      date
    });

    state.redemptions.unshift({
      id: uid(),
      rewardId: reward.id,
      name: reward.name,
      program: reward.program,
      icon: reward.icon,
      points: reward.points,
      code,
      date,

      ...(isGasGoCarWash(reward) ? {
        category: "carwash",
        merchant: reward.merchant,
        expiresAt: carWashExpiration(
          date,
          reward.validityDays
        ),
        demoOnly: true,
        usedAt: null
      } : {})
    });

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

    } catch (error) {
      state = previous;
      selectedReward = reward;

      notify("Unable to save redemption.",true);
      return;
    }

    closeModal("redeemModal");

    $("successRewardName").textContent = reward.name;

    $("redemptionCode").textContent = code;

    renderAll();

    openModal("successModal");
  }

  /* =========================================
     TRANSACTION HISTORY
     ========================================= */

  function formatDate(date) {
    return new Date(date).toLocaleString("en-US", {
      timeZone: "America/Puerto_Rico",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function renderHistory() {
    $("historyEarned").textContent =
      format(state.lifetimePoints);

    $("historySpent").textContent =
      format(state.totalRedeemed);

    const filter = $("historyFilter").value;

    const transactions = state.transactions.filter(t =>
      filter === "all" || t.type === filter
    );

    $("transactionHistory").innerHTML =
      transactions.length
        ? transactions.map(t => `
          <article class="transaction-card">

            <div class="transaction-icon">
              ${t.type === "earned" ? "⚡" : "🎁"}
            </div>

            <div class="transaction-info">

              <h3>${escapeHTML(t.title)}</h3>

              <p>
                ${escapeHTML(program(t.program)?.name || "GasGo")}
                · ${formatDate(t.date)}
              </p>

            </div>

            <div class="transaction-points ${
              t.type === "earned" ? "earned" : "redeemed"
            }">

              ${t.type === "earned" ? "+" : "-"}
              ${format(t.points)}

            </div>

          </article>
        `).join("")
        : `<div class="empty-state">
            No transactions yet.
           </div>`;

    $("redeemedRewards").innerHTML =
      state.redemptions.length
        ? state.redemptions.map(r => `
          <article class="redeemed-card">

            <div class="transaction-icon">
              ${escapeHTML(r.icon)}
            </div>

            <div class="transaction-info">

              <h3>${escapeHTML(r.name)}</h3>

              <p>${escapeHTML(r.code)}</p>

              <p>${formatDate(r.date)} · Demo only</p>

            </div>

            <strong>
              ${format(r.points)} pts
            </strong>

          </article>
        `).join("")
        : `<div class="empty-state">
            Your redeemed rewards will appear here.
           </div>`;
  }

  /* =========================================
     NAVIGATION
     ========================================= */

  function openTab(id) {
    if (!["overview", "cards", "redeem",
          "offers", "history"].includes(id)) return;

    document.querySelectorAll(".tab-panel")
      .forEach(panel => {
        const active = panel.id === id;
        panel.hidden = !active;
        panel.classList.toggle("active", active);
      });

    document.querySelectorAll(".tab-button")
      .forEach(button => {
        const active = button.dataset.tab === id;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active);
      });

    document.querySelectorAll(
      ".bottom-navigation [data-open-tab]"
    ).forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.openTab === id
      );
    });

    if (id === "redeem") renderCatalog();
    if (id === "history") {
      renderHistory();
      renderCarWashCoupons();
      renderMembershipHistory();
    }
    if (id === "offers") renderOffers();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal(id) {
    const modal = $(id);

    if (modal && !modal.open) {
      modal.showModal();
    }
  }

  function closeModal(id) {
    const modal = $(id);

    if (modal?.open) modal.close();
  }

  /* =========================================
     NOTIFICATIONS
     ========================================= */

  function notify(message, error = false) {
    const toast = $("toast");

    if (!toast) return;

    clearTimeout(toastTimer);

    toast.textContent = message;

    toast.classList.toggle("error", error);
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 3500);
  }

  /* =========================================
     SETTINGS
     ========================================= */

  function populateSelects() {
    const partners = DATA.programs.filter(
      p => p.id !== "gasgo"
    );

    const options = partners.map(p => `
      <option value="${p.id}">
        ${p.name}
      </option>
    `).join("");

    $("favoriteProgram").innerHTML =
      `<option value="">Select a brand</option>` +
      options;

    $("favoriteProgram").value = state.favorite;

    $("purchaseProgram").innerHTML = options;

    $("programFilter").innerHTML =
      `<option value="all">All Programs</option>` +
      DATA.programs.map(p => `
        <option value="${p.id}">
          ${p.name}
        </option>
      `).join("");
  }

  function saveFavorite() {
    state.favorite = $("favoriteProgram").value;

    saveState();
    renderCards();

    notify("Favorite brand saved!");
  }

  function resetDemo() {
    if (!window.confirm(
      "Reset all demo points, rewards and history?"
    )) return;

    state = createState();
    selectedReward = null;
    selectedCategory = "all";

    $("rewardSearch").value = "";
    $("affordableOnly").checked = false;
    $("rewardSort").value = "featured";
    $("historyFilter").value = "all";

    populateSelects();
    saveState();
    renderAll();
    openTab("overview");

    notify("Demo data reset successfully.");
  }

  /* =========================================
     EVENTS
     ========================================= */

  function bindEvents() {

    document.addEventListener("click", event => {

      const button = event.target.closest("button");

      if (!button || button.disabled) return;

      if (button.dataset.tab) {
        openTab(button.dataset.tab);
      }

      if (button.dataset.openTab) {
        openTab(button.dataset.openTab);
      }

      if (button.dataset.showCard) {
        showCard(button.dataset.showCard);
      }

      if (button.dataset.redeem) {
        showRedemption(button.dataset.redeem);
      }

      if (button.dataset.category) {
        selectedCategory = button.dataset.category;
        renderCategories();
        renderCatalog();
      }

      if (button.dataset.closeModal) {
        closeModal(button.dataset.closeModal);
      }
    });

    $("showCardButton").addEventListener(
      "click", () => showCard("gasgo")
    );

    $("showPurchaseButton").addEventListener(
      "click", () => {
        updatePurchasePreview();
        openModal("purchaseModal");
      }
    );

    $("purchaseForm").addEventListener(
      "submit", simulatePurchase
    );

    ["purchaseProgram", "purchaseFuel",
     "purchaseAmount"].forEach(id => {
      $(id).addEventListener(
        "input", updatePurchasePreview
      );
    });

    $("confirmRedeemButton").addEventListener(
      "click", confirmRedemption
    );

    $("saveFavoriteButton").addEventListener(
      "click", saveFavorite
    );

    $("rewardSearch").addEventListener(
      "input", renderCatalog
    );

    ["programFilter", "affordableOnly",
     "rewardSort"].forEach(id => {
      $(id).addEventListener(
        "change", renderCatalog
      );
    });

    $("historyFilter").addEventListener(
      "change", renderHistory
    );

    $("resetDemoButton").addEventListener(
      "click", resetDemo
    );

    document.querySelectorAll("dialog")
      .forEach(dialog => {
        dialog.addEventListener("click", event => {
          if (event.target === dialog) {
            const rect = dialog.getBoundingClientRect();

            if (
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom
            ) {
              dialog.close();
            }
          }
        });
      });

    window.addEventListener("storage", event => {
      if (event.key === STORAGE_KEY) {
        state = loadState();
        $("favoriteProgram").value = state.favorite;
        renderAll();
      }
    });
  }

  /* =========================================
     RENDER ENGINE
     ========================================= */


  /* GASGO BIRTHDAY REWARDS V1 */

  function birthdayToday() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Puerto_Rico",
      year: "numeric",
      month: "numeric",
      day: "numeric"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map(part => [part.type, part.value])
    );

    return {
      year: Number(values.year),
      month: Number(values.month),
      day: Number(values.day)
    };
  }

  function birthdayDate(year, month, day) {
    const lastDay = new Date(
      Date.UTC(year, month, 0)
    ).getUTCDate();

    return Date.UTC(
      year,
      month - 1,
      Math.min(day, lastDay)
    );
  }

  function birthdayDaysRemaining() {
    if (!state.birthday) return null;

    const today = birthdayToday();

    const current = Date.UTC(
      today.year,
      today.month - 1,
      today.day
    );

    let next = birthdayDate(
      today.year,
      state.birthday.month,
      state.birthday.day
    );

    if (next < current ||
        (next === current &&
         state.birthdayClaimedYear === today.year)) {

      next = birthdayDate(
        today.year + 1,
        state.birthday.month,
        state.birthday.day
      );
    }

    return Math.round(
      (next - current) / 86400000
    );
  }

  function saveBirthdayState(previous) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

      return true;

    } catch (error) {
      state = previous;

      notify(
        "Unable to save birthday rewards.",
        true
      );

      return false;
    }
  }

  function claimBirthdayReward() {
    state = loadState();

    const today = birthdayToday();

    if (!state.birthday) return;

    const current = Date.UTC(
      today.year,
      today.month - 1,
      today.day
    );

    const birthday = birthdayDate(
      today.year,
      state.birthday.month,
      state.birthday.day
    );

    if (current !== birthday) {
      notify(
        "Your birthday reward is not available yet.",
        true
      );

      renderAll();
      return;
    }

    if (state.birthdayClaimedYear === today.year) {
      notify(
        "Birthday reward already claimed this year.",
        true
      );

      renderAll();
      return;
    }

    const previous = JSON.parse(
      JSON.stringify(state)
    );

    const bonus = DATA.settings.birthdayBonus;

    addPoints(
      "gasgo",
      bonus,
      "Annual Birthday Bonus"
    );

    state.birthdayClaimedYear = today.year;

    if (!saveBirthdayState(previous)) {
      renderAll();
      return;
    }

    renderAll();

    notify(
      "Happy birthday! You earned "
      + format(bonus)
      + " demo points."
    );
  }

  function renderBirthdayRewards() {
    const container = $("gasgoBirthdayRewards");

    if (!container) return;

    container.replaceChildren();

    const heading = document.createElement("div");

    heading.className = "birthday-heading";

    heading.innerHTML = `
      <span class="birthday-icon">🎂</span>
      <div>
        <h2>Birthday Rewards</h2>
        <p>A little gift from GasGo.</p>
      </div>
    `;

    container.appendChild(heading);

    const bonus = document.createElement("div");

    bonus.className = "birthday-bonus";

    bonus.innerHTML = `
      <small>ANNUAL BIRTHDAY BONUS</small>
      <strong>1,200 pts</strong>
      <span>$3.60 in demo rewards</span>
    `;

    container.appendChild(bonus);

    if (!state.birthday) {
      const form = document.createElement("form");

      form.className = "birthday-form";

      form.innerHTML = `
        <p>Register your birthday to unlock
           your annual reward.</p>


        <label for="birthdayName">First name</label>

        <input id="birthdayName"
               type="text"
               maxlength="40"
               autocomplete="given-name"
               placeholder="Your first name"
               required>

        <label for="birthdayYear">Birth year</label>

        <select id="birthdayYear" required>
          <option value="">Select year</option>
        </select>

        <div class="birthday-fields">
          <div>
            <label for="birthdayMonth">Month</label>
            <select id="birthdayMonth" required>
              <option value="">Select month</option>
            </select>
          </div>

          <div>
            <label for="birthdayDay">Day</label>
            <select id="birthdayDay" required>
              <option value="">Select day</option>
            </select>
          </div>
        </div>

        <p class="birthday-note">
          Your name and birth date are stored locally.
          Your birthday cannot be edited after
          registration in this demo.
        </p>

        <label class="birthday-confirm">
          <input type="checkbox"
                 id="birthdayConfirm" required>
          I confirm this is my birthday.
        </label>

        <button type="submit"
                class="birthday-action">
          Save birthday
        </button>
      `;

      container.appendChild(form);


      /* GASGO PERSONAL BIRTHDAY V2 */

      const year = $("birthdayYear");
      const name = $("birthdayName");

      const currentYear = birthdayToday().year;

      for (let i = currentYear; i >= currentYear - 120; i--) {
        const option = document.createElement("option");

        option.value = i;
        option.textContent = i;

        year.appendChild(option);
      }

      const month = $("birthdayMonth");
      const day = $("birthdayDay");

      for (let i = 1; i <= 12; i++) {
        const option = document.createElement("option");

        option.value = i;

        option.textContent =
          new Intl.DateTimeFormat("en-US", {
            month: "long",
            timeZone: "UTC"
          }).format(new Date(
            Date.UTC(2024,i-1,1)
          ));

        month.appendChild(option);
      }

      function updateDays() {
        day.innerHTML =
          '<option value="">Select day</option>';

        if (!month.value || !year.value) return;

        const maximum = new Date(
          Date.UTC(Number(year.value),Number(month.value),0)
        ).getUTCDate();

        for (let i = 1; i <= maximum; i++) {
          const option = document.createElement("option");

          option.value = i;
          option.textContent = i;

          day.appendChild(option);
        }
      }

      month.onchange = updateDays;
      year.onchange = updateDays;

      form.onsubmit = event => {
        event.preventDefault();

        const selectedMonth = Number(month.value);
        const selectedDay = Number(day.value);


        if (!form.checkValidity()) return;

        const selectedName = name.value.trim();
        const selectedYear = Number(year.value);

        const today = birthdayToday();

        if (!selectedName ||
            !Number.isInteger(selectedYear) ||
            selectedYear < today.year - 120 ||
            selectedYear > today.year) {

          notify("Enter a valid name and birth year.",true);
          return;
        }

        if (Date.UTC(
              selectedYear,
              selectedMonth - 1,
              selectedDay
            ) > Date.UTC(
              today.year,
              today.month - 1,
              today.day
            )) {

          notify("Birth date cannot be in the future.",true);
          return;
        }


        if (selectedMonth < 1 ||
            selectedMonth > 12 ||
            selectedDay < 1 ||
            selectedDay > new Date(
              Date.UTC(selectedYear,selectedMonth,0)
            ).getUTCDate()) {

          notify("Invalid birthday.",true);
          return;
        }

        state = loadState();

        if (state.birthday) {
          renderAll();
          return;
        }

        const previous = JSON.parse(
          JSON.stringify(state)
        );

        state.birthday = {
          name: selectedName,
          year: selectedYear,
          month: selectedMonth,
          day: selectedDay,
          registeredAt: new Date().toISOString()
        };

        if (!saveBirthdayState(previous)) {
          return;
        }

        renderAll();

        notify("Birthday registered successfully.");
      };

      return;
    }

    const today = birthdayToday();


    const days = birthdayDaysRemaining();

    function ordinal(number) {
      const lastTwo = number % 100;

      if (lastTwo >= 11 && lastTwo <= 13) {
        return number + "th";
      }

      return number + (
        {1:"st",2:"nd",3:"rd"}[number % 10]
        || "th"
      );
    }

    const isBirthday =
      Date.UTC(today.year,today.month-1,today.day)
      === birthdayDate(
        today.year,
        state.birthday.month,
        state.birthday.day
      );

    if (isBirthday) {
      const greeting = document.createElement("div");

      greeting.className = "birthday-personal-greeting";

      const title = document.createElement("h2");

      const age = today.year - Number(state.birthday.year);

      const ageText =
        state.birthday.year && age >= 0
          ? ordinal(age) + " "
          : "";

      const firstName = state.birthday.name || "";

      title.textContent =
        "Happy " + ageText + "Birthday"
        + (firstName ? ", " + firstName : "")
        + "!";

      const message = document.createElement("p");

      message.textContent =
        "GasGo wishes you an amazing birthday "
        + "and another year of great adventures.";

      greeting.append(title,message);
      container.appendChild(greeting);
    }


    const birthdayLabel = document.createElement("p");

    birthdayLabel.className = "birthday-date";

    birthdayLabel.textContent =
      (state.birthday.name
        ? state.birthday.name + " — "
        : "") + "Your birthday: "
      + new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC"
      }).format(new Date(Date.UTC(
        2024,
        state.birthday.month - 1,
        state.birthday.day
      )));

    container.appendChild(birthdayLabel);

    const countdown = document.createElement("div");

    countdown.className = "birthday-countdown";

    const number = document.createElement("strong");

    number.textContent =
      days === 0 ? "Today!" : String(days);

    const label = document.createElement("span");

    label.textContent =
      days === 0
        ? "Happy birthday!"
        : days === 1
          ? "day until your birthday"
          : "days until your birthday";

    countdown.append(number,label);
    container.appendChild(countdown);

    const button = document.createElement("button");

    button.className = "birthday-action";

    const claimed =
      state.birthdayClaimedYear === today.year;

    button.disabled = claimed || days !== 0;

    button.textContent = claimed
      ? "Reward claimed this year"
      : days === 0
        ? "Claim 1,200 points"
        : "Available on your birthday";

    button.onclick = claimBirthdayReward;

    container.appendChild(button);

    const note = document.createElement("p");

    note.className = "birthday-note";

    note.textContent =
      "One demo reward per calendar year. "
      + "Puerto Rico time. February 29 birthdays "
      + "are celebrated on February 28 "
      + "during non-leap years.";

    container.appendChild(note);
  }

  function renderAll() {
    normalizeMembership(state);

    renderMembership();
    renderMembershipDetails();
    renderBirthdayRewards();
    renderPurchaseRecords();
    renderCarWashRewards();
    renderPrograms();
    renderCards();
    renderLevels();
    renderFeatured();
    renderCategories();
    renderCatalog();
    renderOffers();
    renderHistory();
    renderCarWashCoupons();
    renderMembershipHistory();
    updatePurchasePreview();
    showMembershipCelebration();
  }

  function initialize() {
    populateSelects();
    bindEvents();
    renderAll();
    saveState();

    setInterval(
      updatePromotionCountdowns,
      1000
    );

    setInterval(() => {
      if (state.year !== membershipYear()) {
        state = loadState();
        normalizeMembership(state);
        saveState();
        renderAll();
      }
    },60000);


    console.log(
      "GasGo Rewards Engine V1.0.0 initialized."
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded", initialize
    );
  } else {
    initialize();
  }

})();
