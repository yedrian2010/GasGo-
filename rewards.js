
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


  /* GASGO DIGITAL MEMBERSHIP V2 */

  function digitalMemberName() {
    return String(
      state.cardName ||
      state.birthday?.name ||
      "GasGo Member"
    ).trim().slice(0,60);
  }

  function digitalMemberNumber(id) {
    return state.memberId + "-" + id.toUpperCase();
  }

  function saveDigitalMemberName(value) {
    const name = String(value).trim();

    if (name.length < 2 || name.length > 60) {
      notify("Enter a name between 2 and 60 characters.",true);
      return false;
    }

    state = loadState();

    const previous = state.cardName;

    state.cardName = name;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
      );

      return true;

    } catch (error) {
      state.cardName = previous;

      notify("Unable to save member name.",true);

      return false;
    }
  }

  function buildDigitalQR(container,id) {
    container.replaceChildren();

    if (typeof window.QRCode !== "function") {
      container.textContent =
        "QR generator unavailable.";

      return;
    }

    const payload =
      "GASGO:DEMO:MEMBER:V1:" +
      digitalMemberNumber(id);

    try {
      new window.QRCode(container,{
        text: payload,
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });

    } catch (error) {
      container.textContent =
        "Unable to generate QR code.";
    }
  }

  function refreshDigitalCard() {
    const dialog = $("cardModal");

    if (!dialog || !dialog.open) return;

    const id = dialog.dataset.program;

    if (id && program(id)) {
      showCard(id);
    }
  }


  /* GASGO QR RECOVERY V1 */

  function recoverDigitalQR(id) {
    const container = $("cardQR");

    if (!container) return;

    container.replaceChildren();

    container.style.background = "#ffffff";
    container.style.padding = "18px";
    container.style.width = "fit-content";
    container.style.height = "auto";
    container.style.minHeight = "220px";
    container.style.margin = "20px auto";
    container.style.display = "block";

    if (typeof window.QRCode !== "function") {

      container.textContent =
        "QR library unavailable. Reload GasGo.";

      container.style.color = "#111111";

      return;
    }

    try {

      new window.QRCode(container,{
        text: "GASGO:DEMO:MEMBER:V1:" +
          state.memberId + "-" + id.toUpperCase(),
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });

    } catch (error) {

      console.error("GasGo QR error:",error);

      container.textContent =
        "Unable to generate membership QR.";

      container.style.color = "#111111";
    }
  }

  function showCard(id = "gasgo") {
    const p = program(id);

    if (!p) return;

    state = loadState();

    const tier = getTier();

    const dialog = $("cardModal");

    dialog.dataset.program = id;

    $("cardProgramName").textContent = p.name;

    $("cardMemberName").textContent =
      digitalMemberName();

    $("memberNumber").textContent =
      digitalMemberNumber(id);

    const color =
      id === "gasgo" ? tier.color : p.color;

    const card = $("modalCard");

    card.classList.add("digital-membership-v2");

    card.style.setProperty(
      "--digital-member-color",color
    );

    card.style.background =
      "linear-gradient(145deg,#252c27,#101813)";

    buildDigitalQR($("cardQR"),id);

    let details = $("gasgoDigitalCardDetails");

    if (!details) {
      details = document.createElement("div");

      details.id = "gasgoDigitalCardDetails";
      details.className = "digital-member-details";

      card.appendChild(details);
    }

    details.replaceChildren();

    const level = document.createElement("h3");

    level.className = "digital-member-tier";

    level.textContent = id === "gasgo"
      ? tier.name.toUpperCase() + " MEMBER"
      : "DEMO PARTNER CARD";

    const stats = document.createElement("div");

    stats.className = "digital-member-stats";

    const balanceBox = document.createElement("div");

    const balanceLabel = document.createElement("small");

    balanceLabel.textContent = "Available points";

    const balanceValue = document.createElement("strong");

    balanceValue.textContent = format(balance(id));

    balanceBox.append(balanceLabel,balanceValue);

    const multiplierBox = document.createElement("div");

    const multiplierLabel = document.createElement("small");

    multiplierLabel.textContent =
      id === "gasgo" ? "Multiplier" : "Program";

    const multiplierValue = document.createElement("strong");

    multiplierValue.textContent =
      id === "gasgo" ? tier.multiplier + "x" : "Demo";

    multiplierBox.append(
      multiplierLabel,multiplierValue
    );

    stats.append(balanceBox,multiplierBox);

    const notice = document.createElement("p");

    notice.className = "digital-member-note";

    notice.textContent =
      "Demo membership. QR identifies this local " +
      "account only. Not valid for merchant payments.";

    details.append(level,stats,notice);

    let controls = $("gasgoDigitalCardControls");

    if (!controls) {
      controls = document.createElement("div");

      controls.id = "gasgoDigitalCardControls";
      controls.className = "digital-member-controls";

      card.insertAdjacentElement(
        "afterend",controls
      );
    }

    controls.replaceChildren();

    const copy = document.createElement("button");

    copy.type = "button";
    copy.className = "digital-member-button";
    copy.textContent = "Copy membership ID";

    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(
          digitalMemberNumber(id)
        );

        notify("Membership ID copied.");

      } catch (error) {
        notify(
          "Copy unavailable. Select the ID manually.",
          true
        );
      }
    };

    const full = document.createElement("button");

    full.type = "button";
    full.className = "digital-member-button";

    full.textContent = dialog.classList.contains(
      "digital-member-fullscreen"
    ) ? "Exit full screen" : "Full screen";

    full.onclick = () => {
      const expanded = dialog.classList.toggle(
        "digital-member-fullscreen"
      );

      full.textContent = expanded
        ? "Exit full screen"
        : "Full screen";
    };

    const edit = document.createElement("button");

    edit.type = "button";
    edit.className = "digital-member-secondary";
    edit.textContent = "Edit member name";

    edit.onclick = () => {

      const existing = $("gasgoDigitalNameForm");

      if (existing) {
        existing.remove();
        return;
      }

      const form = document.createElement("form");

      form.id = "gasgoDigitalNameForm";
      form.className = "digital-member-name-form";

      const label = document.createElement("label");

      label.textContent = "Member name";
      label.htmlFor = "gasgoDigitalNameInput";

      const input = document.createElement("input");

      input.id = "gasgoDigitalNameInput";
      input.type = "text";
      input.minLength = 2;
      input.maxLength = 60;
      input.required = true;

      input.value =
        digitalMemberName() === "GasGo Member"
          ? "" : digitalMemberName();

      const save = document.createElement("button");

      save.type = "submit";
      save.className = "digital-member-button";
      save.textContent = "Save name";

      form.append(label,input,save);

      form.onsubmit = event => {
        event.preventDefault();

        if (!saveDigitalMemberName(input.value)) {
          return;
        }

        showCard(id);

        notify("Member name updated.");
      };

      controls.appendChild(form);

      input.focus();
    };

    controls.append(copy,full,edit);

    if (!dialog.dataset.digitalCloseBound) {

      dialog.dataset.digitalCloseBound = "true";

      dialog.addEventListener("close",() => {
        dialog.classList.remove(
          "digital-member-fullscreen"
        );
      });
    }


    recoverDigitalQR(id);

    openModal("cardModal");
  }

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

    ensureVerificationControls();
    renderVerificationPreview();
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


  /* GASGO PURCHASE VERIFICATION V1 */

  const VERIFICATION_LIMITS = {
    dailyRequests: 10,
    dailyPoints: 15000,
    dailyAmount: 1500,
    mediumAmount: 150,
    highAmount: 300,
    maxPhotoBytes: 20 * 1024 * 1024
  };

  let receiptPhoto = null;
  let receiptPhotoLoading = false;
  let receiptPhotoVersion = 0;

  function verificationDay(date) {
    return new Intl.DateTimeFormat("en-CA",{
      timeZone:"America/Puerto_Rico",
      year:"numeric",
      month:"2-digit",
      day:"2-digit"
    }).format(new Date(date));
  }

  function dailyVerificationUsage() {
    const today = verificationDay(new Date());

    const records = getPurchaseRecords().filter(
      record =>
        verificationDay(record.createdAt) === today
    );

    const reserved = records.filter(
      record =>
        ["pending","approved"].includes(record.status)
    );

    return {
      requests: records.length,
      amount: reserved.reduce(
        (sum,r) => sum + Number(r.amount),0
      ),
      points: reserved.reduce(
        (sum,r) => sum + Number(r.points),0
      )
    };
  }

  function verificationAssessment(
    id,amount,reference,points,photo
  ) {
    const records = getPurchaseRecords();

    const usage = dailyVerificationUsage();

    const blocked = [];

    const flags = [];

    if (!program(id) || id === "gasgo") {
      blocked.push("Invalid merchant.");
    }

    if (!Number.isFinite(amount) ||
        amount < 1 || amount > 500) {

      blocked.push("Invalid purchase amount.");
    }

    if (!/^[A-Z0-9-]{4,40}$/.test(reference)) {
      blocked.push("Invalid receipt reference.");
    }

    if (!Number.isSafeInteger(points.total) ||
        points.total <= 0) {

      blocked.push("Invalid points calculation.");
    }

    if (records.some(r =>
      r.program === id &&
      r.reference === reference
    )) {
      blocked.push("Duplicate receipt reference.");
    }

    if (photo && records.some(r =>
      r.receiptPhotoHash === photo.hash
    )) {
      blocked.push("Identical receipt photo already submitted.");
    }

    if (usage.requests >=
        VERIFICATION_LIMITS.dailyRequests) {

      blocked.push("Daily purchase request limit reached.");
    }

    if (usage.points + points.total >
        VERIFICATION_LIMITS.dailyPoints) {

      blocked.push("Daily purchase points limit exceeded.");
    }

    if (usage.amount + amount >
        VERIFICATION_LIMITS.dailyAmount) {

      blocked.push("Daily purchase amount limit exceeded.");
    }

    if (amount >= VERIFICATION_LIMITS.highAmount) {
      flags.push("High purchase amount.");

    } else if (
      amount >= VERIFICATION_LIMITS.mediumAmount
    ) {
      flags.push("Elevated purchase amount.");
    }

    if (!photo) {
      flags.push("No receipt photo provided.");
    }

    const today = verificationDay(new Date());

    const similar = records.some(r =>
      r.program === id &&
      r.amount === amount &&
      r.status !== "rejected" &&
      verificationDay(r.createdAt) === today
    );

    if (similar) {
      flags.push("Similar purchase submitted today.");
    }

    const risk =
      blocked.length ||
      amount >= VERIFICATION_LIMITS.highAmount ||
      flags.length >= 3
        ? "high"
        : flags.length
          ? "medium"
          : "low";

    return {
      risk,
      blocked,
      flags,
      usage
    };
  }

  function clearReceiptPhoto() {
    receiptPhotoVersion++;

    receiptPhoto = null;

    receiptPhotoLoading = false;

    const input = $("gasgoReceiptPhoto");

    if (input) input.value = "";

    const preview = $("gasgoReceiptPreview");

    if (preview) preview.replaceChildren();

    const status = $("gasgoReceiptPhotoStatus");

    if (status) {
      status.textContent = "No photo selected.";
    }
  }

  async function processReceiptPhoto(file) {
    if (!file ||
        !file.type.startsWith("image/")) {

      throw new Error("Select a valid image.");
    }

    if (file.size >
        VERIFICATION_LIMITS.maxPhotoBytes) {

      throw new Error("Image exceeds 20 MB.");
    }

    if (!window.crypto?.subtle) {
      throw new Error(
        "Secure connection required for photo hashing."
      );
    }

    const bytes = await file.arrayBuffer();

    const digest = await crypto.subtle.digest(
      "SHA-256",bytes
    );

    const hash = Array.from(
      new Uint8Array(digest)
    ).map(
      byte => byte.toString(16).padStart(2,"0")
    ).join("");

    const url = URL.createObjectURL(file);

    try {
      const image = new Image();

      await new Promise((resolve,reject) => {
        image.onload = resolve;

        image.onerror = () =>
          reject(new Error("Unable to read image."));

        image.src = url;
      });

      if (!image.naturalWidth ||
          !image.naturalHeight) {

        throw new Error("Invalid image dimensions.");
      }

      const scale = Math.min(
        1,
        1000 / Math.max(
          image.naturalWidth,
          image.naturalHeight
        )
      );

      const canvas = document.createElement("canvas");

      canvas.width = Math.max(
        1,Math.round(image.naturalWidth * scale)
      );

      canvas.height = Math.max(
        1,Math.round(image.naturalHeight * scale)
      );

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Image processing unavailable.");
      }

      ctx.fillStyle = "#ffffff";

      ctx.fillRect(
        0,0,canvas.width,canvas.height
      );

      ctx.drawImage(
        image,0,0,canvas.width,canvas.height
      );

      const data = canvas.toDataURL(
        "image/jpeg",.65
      );

      if (data.length > 350000) {
        throw new Error(
          "Image too large after compression."
        );
      }

      return {hash,data};

    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function renderVerificationPreview() {
    const container = $("gasgoVerificationPreview");

    if (!container) return;

    const id = $("purchaseProgram").value;

    const amount = Number(
      $("purchaseAmount").value
    );

    const reference = $("gasgoReceiptReference")
      .value.trim().toUpperCase();

    const points = calculatePoints();

    const result = verificationAssessment(
      id,amount,reference,points,receiptPhoto
    );

    container.replaceChildren();

    const heading = document.createElement("strong");

    heading.textContent = "Automatic screening";

    container.appendChild(heading);

    const usage = document.createElement("p");

    usage.textContent =
      result.usage.requests + "/" +
      VERIFICATION_LIMITS.dailyRequests +
      " requests today · " +
      format(result.usage.points) + "/" +
      format(VERIFICATION_LIMITS.dailyPoints) +
      " purchase points reserved or earned";

    container.appendChild(usage);

    if (!reference || amount < 1) return;

    const risk = document.createElement("span");

    risk.className =
      "verification-risk " + result.risk;

    risk.textContent =
      result.risk.toUpperCase() + " RISK";

    container.appendChild(risk);

    [
      ...result.blocked,
      ...result.flags
    ].forEach(message => {

      const item = document.createElement("p");

      item.textContent = message;

      container.appendChild(item);
    });

    if (!result.blocked.length) {

      const note = document.createElement("p");

      note.textContent =
        "Local checks passed. Manual demo review required.";

      container.appendChild(note);
    }
  }

  function ensureVerificationControls() {
    if ($("gasgoReceiptPhoto")) return;

    const section = document.createElement("section");

    section.className = "verification-section";

    section.innerHTML = `
      <h3>Receipt Evidence</h3>

      <label for="gasgoReceiptPhoto">
        Upload receipt photo (optional)
      </label>

      <input id="gasgoReceiptPhoto"
             type="file"
             accept="image/*">

      <p id="gasgoReceiptPhotoStatus">
        No photo selected.
      </p>

      <div id="gasgoReceiptPreview"></div>

      <button type="button"
              id="gasgoRemoveReceipt"
              class="verification-secondary">
        Remove photo
      </button>

      <p class="verification-note">
        Use sample receipts. Do not upload card
        numbers, addresses or other sensitive data.
        Photos remain on this device.
      </p>

      <div id="gasgoVerificationPreview"
           class="verification-preview"></div>
    `;

    const form = $("purchaseForm");

    const submit = form.querySelector(
      'button[type="submit"],input[type="submit"]'
    );

    if (submit) {
      submit.before(section);
    } else {
      form.appendChild(section);
    }

    $("gasgoReceiptPhoto").onchange = async () => {

      const input = $("gasgoReceiptPhoto");

      const file = input.files?.[0];

      const version = ++receiptPhotoVersion;

      receiptPhoto = null;

      $("gasgoReceiptPreview").replaceChildren();

      if (!file) {
        clearReceiptPhoto();
        renderVerificationPreview();
        return;
      }

      receiptPhotoLoading = true;

      $("gasgoReceiptPhotoStatus").textContent =
        "Processing receipt...";

      try {

        const result = await processReceiptPhoto(file);

        if (version !== receiptPhotoVersion) return;

        receiptPhoto = result;

        const preview = document.createElement("img");

        preview.src = result.data;

        preview.alt = "Receipt preview";

        $("gasgoReceiptPreview").appendChild(preview);

        $("gasgoReceiptPhotoStatus").textContent =
          "Receipt ready.";

      } catch (error) {

        if (version !== receiptPhotoVersion) return;

        receiptPhoto = null;

        input.value = "";

        $("gasgoReceiptPhotoStatus").textContent =
          error.message;

      } finally {

        if (version === receiptPhotoVersion) {
          receiptPhotoLoading = false;
          renderVerificationPreview();
        }
      }
    };

    $("gasgoRemoveReceipt").onclick = () => {
      clearReceiptPhoto();
      renderVerificationPreview();
    };

    $("gasgoReceiptReference").addEventListener(
      "input",renderVerificationPreview
    );

    form.addEventListener("reset",() => {
      clearReceiptPhoto();

      setTimeout(renderVerificationPreview,0);
    });

    $("purchaseModal").addEventListener(
      "close",() => {
        clearReceiptPhoto();
        renderVerificationPreview();
      }
    );
  }

  function verifyRecordedPurchase(record) {
    if (!record ||
        !program(record.program) ||
        record.program === "gasgo") {

      return "Invalid merchant.";
    }

    if (!Number.isFinite(record.amount) ||
        record.amount < 1 ||
        record.amount > 500 ||
        Math.abs(record.amount * 100 -
          Math.round(record.amount * 100)) > .000001) {

      return "Invalid recorded amount.";
    }

    const tier = DATA.tiers.find(t =>
      t.name === record.tier &&
      t.multiplier === record.multiplier
    );

    if (!tier) return "Invalid membership multiplier.";

    const expectedBase = Math.floor(
      record.amount *
      DATA.settings.pointsPerDollar *
      tier.multiplier + .000001
    );

    let expectedBonus = 0;

    if (record.promotionId) {

      const promo = PROMOTIONS.find(
        item => item.id === record.promotionId
      );

      if (!promo) return "Unknown promotion.";

      expectedBonus = Math.floor(
        expectedBase * (promo.multiplier - 1)
      ) + promo.bonus;
    }

    if (record.points !== expectedBase + expectedBonus) {
      return "Recorded points do not match calculation.";
    }

    if (record.basePoints != null &&
        record.basePoints !== expectedBase) {

      return "Recorded base points do not match.";
    }

    if (record.promotionBonus != null &&
        record.promotionBonus !== expectedBonus) {

      return "Recorded bonus points do not match.";
    }

    if (state.transactions.some(
      t => t.purchaseId === record.id
    )) {
      return "Purchase points already credited.";
    }

    if (getPurchaseRecords().some(r =>
      r.id !== record.id &&
      r.status === "approved" &&
      r.program === record.program &&
      r.reference === record.reference
    )) {
      return "Duplicate approved receipt.";
    }

    if (record.receiptPhotoHash &&
        getPurchaseRecords().some(r =>
          r.id !== record.id &&
          r.status === "approved" &&
          r.receiptPhotoHash === record.receiptPhotoHash
        )) {

      return "Duplicate approved receipt photo.";
    }

    return null;
  }

  function renderVerificationRecord(card,record) {
    const section = document.createElement("div");

    section.className = "verification-record";

    const risk = document.createElement("span");

    risk.className = "verification-risk " +
      (record.verification?.risk || "legacy");

    risk.textContent = record.verification
      ? record.verification.risk.toUpperCase() + " RISK"
      : "LEGACY RECORD";

    section.appendChild(risk);

    const evidence = document.createElement("p");

    evidence.textContent = record.receiptPhoto
      ? "Receipt evidence attached"
      : "No receipt evidence";

    section.appendChild(evidence);

    if (record.receiptPhoto &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/
          .test(record.receiptPhoto)) {

      const details = document.createElement("details");

      const summary = document.createElement("summary");

      summary.textContent = "View receipt photo";

      const image = document.createElement("img");

      image.src = record.receiptPhoto;

      image.alt = "Submitted receipt";

      details.append(summary,image);

      section.appendChild(details);
    }

    (record.verification?.flags || [])
      .forEach(flag => {

        const line = document.createElement("p");

        line.textContent = flag;

        section.appendChild(line);
      });

    if (record.reviewedAt) {

      const reviewed = document.createElement("p");

      reviewed.textContent =
        "Reviewed: " + formatDate(record.reviewedAt);

      section.appendChild(reviewed);
    }

    if (record.reviewReason) {

      const reason = document.createElement("p");

      reason.textContent =
        "Review reason: " + record.reviewReason;

      section.appendChild(reason);
    }

    card.appendChild(section);
  }

  function openPurchaseReview(id) {
    state = loadState();

    const record = getPurchaseRecords().find(
      item => item.id === id
    );

    if (!record || record.status !== "pending") {
      renderAll();
      return;
    }

    const existing = $("gasgoPurchaseReviewDialog");

    if (existing) existing.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoPurchaseReviewDialog";

    dialog.className =
      "rewards-modal verification-dialog";

    const heading = document.createElement("h2");

    heading.textContent = "Purchase Review";

    const description = document.createElement("p");

    description.textContent =
      record.merchant + " · $" +
      Number(record.amount).toFixed(2) +
      " · " + format(record.points) + " pts";

    dialog.append(heading,description);

    renderVerificationRecord(dialog,record);

    const issue = verifyRecordedPurchase(record);

    const result = document.createElement("p");

    result.textContent = issue ||
      "Recorded points calculation passed.";

    dialog.appendChild(result);

    const label = document.createElement("label");

    label.textContent = "Review reason";

    const reason = document.createElement("textarea");

    reason.maxLength = 200;

    reason.rows = 3;

    reason.placeholder =
      "Required for rejection or high-risk approval";

    label.appendChild(reason);

    const approve = document.createElement("button");

    approve.type = "button";

    approve.className = "purchase-primary";

    approve.textContent = "Approve demo purchase";

    approve.disabled = Boolean(issue);

    approve.onclick = () => {

      const value = reason.value.trim();

      if (record.verification?.risk === "high" &&
          value.length < 3) {

        reason.setCustomValidity(
          "Enter a reason for high-risk approval."
        );

        reason.reportValidity();

        return;
      }

      dialog.close();

      reviewDemoPurchase(id,"approved",value);
    };

    const reject = document.createElement("button");

    reject.type = "button";

    reject.className = "purchase-reject";

    reject.textContent = "Reject purchase";

    reject.onclick = () => {

      const value = reason.value.trim();

      if (value.length < 3) {

        reason.setCustomValidity(
          "Enter a rejection reason."
        );

        reason.reportValidity();

        return;
      }

      dialog.close();

      reviewDemoPurchase(id,"rejected",value);
    };

    reason.oninput = () =>
      reason.setCustomValidity("");

    const close = document.createElement("button");

    close.type = "button";

    close.className = "verification-secondary";

    close.textContent = "Cancel";

    close.onclick = () => dialog.close();

    const notice = document.createElement("p");

    notice.className = "verification-note";

    notice.textContent =
      "Local demo review. This does not verify " +
      "that a real purchase occurred.";

    dialog.append(
      label,approve,reject,close,notice
    );

    dialog.addEventListener(
      "close",
      () => dialog.remove(),
      {once:true}
    );

    document.body.appendChild(dialog);

    dialog.showModal();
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


    if (receiptPhotoLoading) {
      notify("Wait for receipt processing.",true);
      return;
    }

    const assessment = verificationAssessment(
      id,amount,reference,points,receiptPhoto
    );

    if (assessment.blocked.length) {
      notify(assessment.blocked[0],true);
      renderVerificationPreview();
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
      receiptPhoto: receiptPhoto?.data || null,
      receiptPhotoHash: receiptPhoto?.hash || null,
      verification: {
        version: 1,
        risk: assessment.risk,
        flags: assessment.flags,
        checkedAt: new Date().toISOString()
      },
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

  function reviewDemoPurchase(id, decision, reason = "") {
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

    reason = String(reason).trim().slice(0,200);

    if (decision === "rejected" &&
        reason.length < 3) {

      notify("Rejection reason required.",true);
      return;
    }

    if (decision === "approved") {

      const issue = verifyRecordedPurchase(record);

      if (issue) {
        notify(issue,true);
        return;
      }

      if (record.verification?.risk === "high" &&
          reason.length < 3) {

        notify("High-risk approval reason required.",true);
        return;
      }
    }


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

    record.reviewReason = reason ||
      "Approved through local demo review.";

    record.reviewSource = "local-demo";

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


      renderVerificationRecord(card,record);

      if (record.status === "pending") {

        const review = document.createElement("button");

        review.type = "button";

        review.className = "purchase-primary";

        review.textContent = "Review purchase";

        review.onclick = () =>
          openPurchaseReview(record.id);

        card.appendChild(review);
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
    if (record.usedAt) return "Used";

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

    const redemptionId = uid();

    state.transactions[0].redemptionId =
      redemptionId;

    state.redemptions.unshift({
      id: redemptionId,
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


  /* GASGO TRANSACTION HISTORY V2 */

  function transactionDay(date) {
    const value = new Date(date);

    if (!Number.isFinite(value.getTime())) {
      return "";
    }

    const parts = new Intl.DateTimeFormat(
      "en-US",{
        timeZone:"America/Puerto_Rico",
        year:"numeric",
        month:"2-digit",
        day:"2-digit"
      }
    ).formatToParts(value);

    const get = type => parts.find(
      part => part.type === type
    )?.value;

    return get("year") + "-" +
      get("month") + "-" + get("day");
  }

  function transactionPurchase(t) {
    return getPurchaseRecords().find(
      record => record.id === t.purchaseId
    );
  }

  function transactionRedemption(t) {
    if (t.type !== "redeemed") return null;

    if (t.redemptionId) {
      return state.redemptions.find(
        record => record.id === t.redemptionId
      );
    }

    const matches = state.redemptions.filter(
      record =>
        record.program === t.program &&
        record.date === t.date &&
        record.points === t.points &&
        record.name === t.title
    );

    return matches.length === 1
      ? matches[0] : null;
  }

  function transactionCategory(t) {
    if (t.type === "redeemed") return "redemption";

    if (t.purchaseId) return "purchase";

    if (/birthday/i.test(t.title)) return "birthday";

    if (/welcome/i.test(t.title)) return "welcome";

    return "other";
  }

  function transactionCategoryLabel(t) {
    return {
      redemption:"Reward redemption",
      purchase:"Approved purchase",
      birthday:"Birthday bonus",
      welcome:"Welcome bonus",
      other:"Other activity"
    }[transactionCategory(t)];
  }

  function transactionMerchant(t) {
    return transactionPurchase(t)?.merchant ||
      transactionRedemption(t)?.merchant ||
      program(t.program)?.name ||
      "GasGo";
  }

  function transactionBonus(t) {
    const purchase = transactionPurchase(t);

    const bonus =
      purchase?.promotionBonus ??
      t.promotionBonus;

    if (Number.isSafeInteger(bonus) &&
        bonus >= 0 &&
        bonus <= t.points) {
      return bonus;
    }

    return t.promotionId ? null : 0;
  }

  function transactionBase(t) {
    if (transactionCategory(t) !== "purchase") {
      return null;
    }

    const purchase = transactionPurchase(t);

    if (Number.isSafeInteger(purchase?.basePoints) &&
        purchase.basePoints >= 0 &&
        purchase.basePoints <= t.points) {
      return purchase.basePoints;
    }

    const bonus = transactionBonus(t);

    return bonus === null
      ? null : t.points - bonus;
  }

  function transactionBalances() {
    const results = new Map();

    DATA.programs.forEach(p => {

      const records = state.transactions.filter(
        t => t.program === p.id
      );

      let running = 0;

      const temporary = new Map();

      let valid = true;

      const ids = new Set();

      [...records].reverse().forEach(t => {

        if (!t.id ||
            ids.has(t.id) ||
            !Number.isSafeInteger(t.points) ||
            t.points <= 0 ||
            !["earned","redeemed"].includes(t.type)) {

          valid = false;
          return;
        }

        ids.add(t.id);

        running += t.type === "earned"
          ? t.points : -t.points;

        if (running < 0 ||
            !Number.isSafeInteger(running)) {
          valid = false;
        }

        temporary.set(t.id,running);
      });

      if (valid && running === balance(p.id)) {
        temporary.forEach(
          (value,id) => results.set(id,value)
        );
      }
    });

    return results;
  }

  function filteredTransactions() {
    const type = $("historyFilter").value;

    const category =
      $("gasgoHistoryCategory").value;

    const brand =
      $("gasgoHistoryBrand").value;

    const from =
      $("gasgoHistoryFrom").value;

    const to =
      $("gasgoHistoryTo").value;

    const query =
      $("gasgoHistorySearch").value
        .trim().toLowerCase();

    if (from && to && from > to) return [];

    return state.transactions.filter(t => {

      if (type !== "all" && t.type !== type) {
        return false;
      }

      if (category === "promotion") {
        if (!t.promotionId) return false;

      } else if (
        category !== "all" &&
        transactionCategory(t) !== category
      ) {
        return false;
      }

      const purchase = transactionPurchase(t);

      if (brand !== "all" &&
          (purchase?.program || t.program) !== brand) {
        return false;
      }

      const day = transactionDay(t.date);

      if (from && (!day || day < from)) return false;

      if (to && (!day || day > to)) return false;

      const searchable = [
        t.title,
        transactionMerchant(t),
        transactionCategoryLabel(t),
        purchase?.reference,
        purchase?.promotionName,
        transactionRedemption(t)?.code
      ].join(" ").toLowerCase();

      return !query || searchable.includes(query);
    });
  }

  function historyField(label,value) {
    const field = document.createElement("div");

    field.className = "history-v2-field";

    const name = document.createElement("small");

    name.textContent = label;

    const content = document.createElement("strong");

    content.textContent = String(value ?? "Unavailable");

    field.append(name,content);

    return field;
  }

  function renderMonthlyHistory() {
    const container = $("gasgoMonthlyHistory");

    container.replaceChildren();

    const month = $("gasgoHistoryMonth").value ||
      transactionDay(new Date()).slice(0,7);

    const records = state.transactions.filter(
      t => transactionDay(t.date).slice(0,7) === month
    );

    const earned = records.filter(
      t => t.type === "earned"
    ).reduce((sum,t) => sum + t.points,0);

    const redeemed = records.filter(
      t => t.type === "redeemed"
    ).reduce((sum,t) => sum + t.points,0);

    const promotions = records.reduce(
      (sum,t) => sum + (transactionBonus(t) || 0),
      0
    );

    const unknownBonuses = records.some(
      t => transactionBonus(t) === null
    );

    const net = earned - redeemed;

    container.append(
      historyField("Points earned",format(earned)),
      historyField("Points redeemed",format(redeemed)),
      historyField(
        "Recorded promotion points",
        format(promotions) +
          (unknownBonuses ? " (partial)" : "")
      ),
      historyField(
        "Net points",
        (net >= 0 ? "+" : "-") +
          format(Math.abs(net))
      )
    );
  }

  function openTransactionDetails(id) {
    const t = state.transactions.find(
      item => item.id === id
    );

    if (!t) return;

    const existing = $("gasgoTransactionDialog");

    if (existing) existing.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoTransactionDialog";

    dialog.className =
      "rewards-modal history-v2-dialog";

    const title = document.createElement("h2");

    title.textContent = t.title;

    const fields = document.createElement("div");

    fields.className = "history-v2-details";

    const purchase = transactionPurchase(t);

    const redemption = transactionRedemption(t);

    const balances = transactionBalances();

    const base = transactionBase(t);

    const bonus = transactionBonus(t);

    fields.append(
      historyField("Transaction ID",t.id),
      historyField("Type",transactionCategoryLabel(t)),
      historyField("Date",formatDate(t.date)),
      historyField("Merchant",transactionMerchant(t)),
      historyField(
        "Points account",
        program(t.program)?.name || t.program
      ),
      historyField(
        "Points",
        (t.type === "earned" ? "+" : "-") +
          format(t.points)
      ),
      historyField(
        "Balance after transaction",
        balances.has(t.id)
          ? format(balances.get(t.id)) + " pts"
          : "Unavailable"
      )
    );

    if (purchase) {

      fields.append(
        historyField(
          "Purchase amount",
          "$" + Number(purchase.amount).toFixed(2)
        ),
        historyField(
          "Receipt reference",
          purchase.reference
        ),
        historyField(
          "Membership at submission",
          purchase.tier
        ),
        historyField(
          "Base points",
          base === null ? "Unavailable" : format(base)
        ),
        historyField(
          "Promotion points",
          bonus === null ? "Unavailable" : format(bonus)
        ),
        historyField(
          "Promotion",
          purchase.promotionName || "None"
        )
      );
    }

    if (redemption) {

      fields.append(
        historyField("Reward",redemption.name),
        historyField("Demo code",redemption.code)
      );

      if (redemption.expiresAt) {

        fields.append(
          historyField(
            "Expiration",
            formatDate(redemption.expiresAt)
          ),
          historyField(
            "Coupon status",
            carWashStatus(redemption)
          )
        );
      }
    }

    const notice = document.createElement("p");

    notice.className = "history-v2-note";

    notice.textContent =
      "Demo transaction. Historical balances " +
      "are reconstructed only when the recorded " +
      "account activity reconciles with its balance.";

    const close = document.createElement("button");

    close.type = "button";

    close.className = "history-v2-button";

    close.textContent = "Close";

    close.onclick = () => dialog.close();

    dialog.addEventListener(
      "close",
      () => dialog.remove(),
      {once:true}
    );

    dialog.append(title,fields,notice,close);

    document.body.appendChild(dialog);

    dialog.showModal();
  }

  function historyCSVCell(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula execution.
    if (/^[\s]*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g,'""') + '"';
  }

  function exportTransactionHistory() {
    const records = filteredTransactions();

    if (!records.length) {
      notify("No transactions to export.",true);
      return;
    }

    const balances = transactionBalances();

    const rows = [[
      "Transaction ID",
      "Date ISO",
      "Date Puerto Rico",
      "Type",
      "Merchant",
      "Points account",
      "Description",
      "Points earned",
      "Points redeemed",
      "Base purchase points",
      "Promotion points",
      "Balance after transaction"
    ]];

    records.forEach(t => {

      const base = transactionBase(t);

      const bonus = transactionBonus(t);

      rows.push([
        t.id,
        t.date,
        formatDate(t.date),
        transactionCategoryLabel(t),
        transactionMerchant(t),
        program(t.program)?.name || t.program,
        t.title,
        t.type === "earned" ? t.points : 0,
        t.type === "redeemed" ? t.points : 0,
        base ?? "",
        bonus ?? "",
        balances.get(t.id) ?? ""
      ]);
    });

    const csv = "\uFEFF" + rows.map(
      row => row.map(historyCSVCell).join(",")
    ).join("\r\n");

    const blob = new Blob([csv],{
      type:"text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      "GasGo-Rewards-" +
      transactionDay(new Date()) +
      ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      30000
    );
  }

  function ensureHistoryControls() {
    if ($("gasgoHistoryControls")) return;

    const container = document.createElement("section");

    container.id = "gasgoHistoryControls";

    container.className = "history-v2-controls";

    container.innerHTML = `
      <h2>Monthly Activity</h2>

      <label for="gasgoHistoryMonth">Month</label>

      <input id="gasgoHistoryMonth" type="month">

      <div id="gasgoMonthlyHistory"
           class="history-v2-grid"></div>

      <h2>Transaction Filters</h2>

      <label for="gasgoHistorySearch">
        Search transactions
      </label>

      <input id="gasgoHistorySearch"
             type="search"
             placeholder="Merchant, reward or receipt">

      <label for="gasgoHistoryCategory">Category</label>

      <select id="gasgoHistoryCategory">
        <option value="all">All categories</option>
        <option value="purchase">Purchases</option>
        <option value="promotion">Promotions</option>
        <option value="birthday">Birthday bonuses</option>
        <option value="welcome">Welcome bonuses</option>
        <option value="redemption">Redemptions</option>
        <option value="other">Other activity</option>
      </select>

      <label for="gasgoHistoryBrand">Brand</label>

      <select id="gasgoHistoryBrand">
        <option value="all">All brands</option>
      </select>

      <div class="history-v2-grid">
        <div>
          <label for="gasgoHistoryFrom">From</label>
          <input id="gasgoHistoryFrom" type="date">
        </div>

        <div>
          <label for="gasgoHistoryTo">To</label>
          <input id="gasgoHistoryTo" type="date">
        </div>
      </div>

      <button type="button"
              id="gasgoHistoryReset"
              class="history-v2-secondary">
        Reset filters
      </button>

      <button type="button"
              id="gasgoHistoryExport"
              class="history-v2-button">
        Export filtered history (CSV)
      </button>

      <p id="gasgoHistoryCount"
         class="history-v2-note"></p>

      <p class="history-v2-note">
        Only credited points and completed redemptions
        appear in this ledger. Pending and rejected
        purchases remain in Purchase Activity.
      </p>
    `;

    $("transactionHistory").before(container);

    $("gasgoHistoryMonth").value =
      transactionDay(new Date()).slice(0,7);

    DATA.programs.forEach(p => {

      const option = document.createElement("option");

      option.value = p.id;

      option.textContent = p.name;

      $("gasgoHistoryBrand").appendChild(option);
    });

    [
      "gasgoHistoryMonth",
      "gasgoHistoryCategory",
      "gasgoHistoryBrand",
      "gasgoHistoryFrom",
      "gasgoHistoryTo"
    ].forEach(id => {
      $(id).addEventListener("change",renderHistory);
    });

    $("gasgoHistorySearch").addEventListener(
      "input",renderHistory
    );

    $("gasgoHistoryReset").onclick = () => {

      $("historyFilter").value = "all";

      $("gasgoHistoryCategory").value = "all";

      $("gasgoHistoryBrand").value = "all";

      $("gasgoHistorySearch").value = "";

      $("gasgoHistoryFrom").value = "";

      $("gasgoHistoryTo").value = "";

      renderHistory();
    };

    $("gasgoHistoryExport").onclick =
      exportTransactionHistory;
  }

  function renderTransactionHistoryV2() {
    ensureHistoryControls();

    renderMonthlyHistory();

    const records = filteredTransactions();

    const container = $("transactionHistory");

    container.replaceChildren();

    const from = $("gasgoHistoryFrom").value;

    const to = $("gasgoHistoryTo").value;

    $("gasgoHistoryCount").textContent =
      from && to && from > to
        ? "Invalid date range."
        : format(records.length) +
          " matching transactions";

    if (!records.length) {

      const empty = document.createElement("div");

      empty.className = "empty-state";

      empty.textContent =
        "No matching transactions.";

      container.appendChild(empty);

      return;
    }

    const balances = transactionBalances();

    records.forEach(t => {

      const card = document.createElement("article");

      card.className = "history-v2-transaction";

      const top = document.createElement("div");

      top.className = "history-v2-transaction-top";

      const info = document.createElement("div");

      const title = document.createElement("h3");

      title.textContent = t.title;

      const description = document.createElement("p");

      description.textContent =
        transactionMerchant(t) +
        " · " + formatDate(t.date);

      const category = document.createElement("small");

      category.textContent =
        transactionCategoryLabel(t);

      info.append(title,description,category);

      const amount = document.createElement("strong");

      amount.className = t.type === "earned"
        ? "history-v2-earned"
        : "history-v2-spent";

      amount.textContent =
        (t.type === "earned" ? "+" : "-") +
        format(t.points);

      top.append(info,amount);

      card.appendChild(top);

      const base = transactionBase(t);

      const bonus = transactionBonus(t);

      if (t.promotionId) {

        const promo = document.createElement("p");

        promo.className = "history-v2-promotion";

        promo.textContent =
          (base === null ? "Unknown" : format(base)) +
          " base + " +
          (bonus === null ? "unknown" : format(bonus)) +
          " promotion points";

        card.appendChild(promo);
      }

      if (balances.has(t.id)) {

        const after = document.createElement("p");

        after.className = "history-v2-note";

        after.textContent =
          "Account balance after: " +
          format(balances.get(t.id)) + " pts";

        card.appendChild(after);
      }

      const details = document.createElement("button");

      details.type = "button";

      details.className = "history-v2-secondary";

      details.textContent = "View details";

      details.onclick = () =>
        openTransactionDetails(t.id);

      card.appendChild(details);

      container.appendChild(card);
    });
  }

  function renderHistory() {
    $("historyEarned").textContent =
      format(state.lifetimePoints);

    $("historySpent").textContent =
      format(state.totalRedeemed);

    renderTransactionHistoryV2();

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
    refreshDigitalCard();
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
