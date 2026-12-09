/* GASGO AI INTERFACE V1 */

(() => {

  "use strict";

  const App = window.GasGoApp;

  if (!App) return;

  /* GASGO AI LIVE V1 */

  const config = window.GasGoAuthConfig;

  const client = window.supabase.createClient(
    config.url,
    config.publishableKey
  );

  let session = null;
  let busy = false;
  let authBusy = false;
  let accountId = null;

  const STORAGE = "gasgoAIChatsV1";

  function storageKey() {
    return STORAGE + ":" + (accountId || "guest");
  }


  /* GASGO ACCOUNT PROFILE V1 */

  let profileUserId = null;
  let profileSaving = false;
  let profileMetadataKey = null;

  function renderAccountProfile() {
    const form = $("gasgoProfileForm");
    const email = $("gasgoProfileEmail");
    const first = $("gasgoProfileFirstName");
    const last = $("gasgoProfileLastName");
    const button = $("gasgoProfileAccount");
    const status = $("gasgoProfileStatus");
    const save = $("gasgoProfileSave");

    if (!form || !email || !first || !last ||
        !button || !status || !save) return;

    const user = session?.user || null;
    const id = user?.id || null;
    const metadata = user?.user_metadata || {};

    const metadataKey = JSON.stringify([
      metadata.first_name || "",
      metadata.last_name || ""
    ]);

    if (profileUserId !== id ||
        profileMetadataKey !== metadataKey) {

      first.value = user
        ? String(metadata.first_name || "") : "";

      last.value = user
        ? String(metadata.last_name || "") : "";

      status.textContent = "";
      profileUserId = id;
      profileMetadataKey = metadataKey;
    }

    const recovering = Boolean(recoveryUserId);

    form.hidden = !user || recovering;
    form.style.display =
      user && !recovering ? "" : "none";

    email.textContent = recovering
      ? "Complete password recovery first."
      : user
        ? user.email || "Signed in"
        : "Sign in to manage your account.";

    button.textContent = user
      ? "Sign Out"
      : "Sign In / Create Account";

    button.disabled = profileSaving || recovering;
    save.disabled = profileSaving || recovering;
    first.disabled = profileSaving || recovering;
    last.disabled = profileSaving || recovering;
  }

  function initAccountProfile() {
    const form = $("gasgoProfileForm");
    const button = $("gasgoProfileAccount");

    if (!form || !button) return;

    button.onclick = async () => {
      if (profileSaving || recoveryUserId) return;
      await accountAction();
      renderAccountProfile();
    };

    form.onsubmit = async event => {
      event.preventDefault();

      if (!session?.user || profileSaving ||
          authBusy || busy || recoveryUserId) return;

      const id = session.user.id;
      const status = $("gasgoProfileStatus");

      const first = $("gasgoProfileFirstName")
        .value.trim();

      const last = $("gasgoProfileLastName")
        .value.trim();

      if (!first || !last ||
          first.length > 60 || last.length > 60) {
        status.textContent =
          "Enter a valid first and last name.";
        return;
      }

      profileSaving = true;
      authBusy = true;
      renderAccountProfile();

      status.textContent = "Saving profile...";

      try {
        const {data, error} =
          await client.auth.updateUser({
            data: {
              first_name: first,
              last_name: last,
              full_name: first + " " + last
            }
          });

        if (error) throw error;

        if (session?.user?.id !== id) return;

        if (!data?.user || data.user.id !== id) {
          throw new Error("Invalid user response");
        }

        applySession({
          ...session,
          user: data.user
        });

        renderAccountProfile();

        status.textContent =
          "Profile saved successfully.";

      } catch {
        if (session?.user?.id === id) {
          status.textContent =
            "Unable to save profile. Please retry.";
        }
      } finally {
        profileSaving = false;
        authBusy = false;
        renderAccountProfile();
      }
    };

    renderAccountProfile();
  }

  function applySession(next) {
    window.GasGoCloudFuel?.connect(client, next);
    window.GasGoCloudMaintenance?.connect(client, next);
    window.GasGoCloudDiagnostics?.connect(client, next);
    window.GasGoCloudGarage?.connect(client, next);
    window.GasGoFuelBudget?.connect(client, next);


    const nextId = next?.user?.id || null;

    session = next;

    if (nextId !== accountId) {

      accountId = nextId;
      activeId = null;
      loadChats();

      const input = $("gasgoAIInput");
      if (input) input.value = "";

      $("gasgoAIHistoryDialog")?.close();
    }

    renderChat();
    updateSendButton();
    renderAccountProfile();
  }

  /* GASGO ACCOUNT REGISTRATION V1 */

  function openLogin() {

    if (busy || authBusy) return;

    $("gasgoAILoginDialog")?.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoAILoginDialog";
    dialog.className = "gasgo-ai-history-dialog";

    let registering = false;

    dialog.innerHTML = `
      <h2 id="gasgoAccountTitle">Welcome to GasGo</h2>

      <p id="gasgoAccountDescription">
        Sign in to your GasGo account.
      </p>

      <form id="gasgoAILoginForm"
            class="gasgo-ai-login-form">

        <label for="gasgoAIEmail">Email</label>

        <input type="email"
               id="gasgoAIEmail"
               autocomplete="email"
               required>

        <label for="gasgoAIPassword">Password</label>

        <input type="password"
               id="gasgoAIPassword"
               autocomplete="current-password"
               required>

        <div id="gasgoAccountConfirmGroup" hidden>

          <label for="gasgoAccountConfirm">
            Confirm password
          </label>

          <input type="password"
                 id="gasgoAccountConfirm"
                 autocomplete="new-password"
                 disabled>

          <p>Use at least 12 characters.</p>

        </div>

        <p id="gasgoAILoginError"
           role="alert"></p>

        <p id="gasgoAccountSuccess"
           role="status"
           aria-live="polite"></p>

        <button class="gasgo-ai-primary"
                id="gasgoAILoginSubmit"
                type="submit">
          Sign In
        </button>

        <button type="button"
                id="gasgoAccountToggle">
          Create Account
        </button>

        <button type="button"
                id="gasgoAccountForgot">
          Forgot Password?
        </button>

        <button type="button"
                id="gasgoAILoginCancel">
          Cancel
        </button>

      </form>
    `;

    document.body.appendChild(dialog);

    const email = $("gasgoAIEmail");
    const password = $("gasgoAIPassword");
    const confirmation = $("gasgoAccountConfirm");
    const button = $("gasgoAILoginSubmit");
    const toggle = $("gasgoAccountToggle");
    const errorBox = $("gasgoAILoginError");
    const successBox = $("gasgoAccountSuccess");
    const cancel = $("gasgoAILoginCancel");

    function setMode(value) {

      registering = value;
      $("gasgoAccountForgot").hidden = value;

      $("gasgoAccountTitle").textContent =
        value ? "Create your GasGo account" :
        "Welcome to GasGo";

      $("gasgoAccountDescription").textContent =
        value ? "Register with your email address." :
        "Sign in to your GasGo account.";

      $("gasgoAccountConfirmGroup").hidden = !value;

      confirmation.disabled = !value;
      confirmation.required = value;

      password.autocomplete =
        value ? "new-password" : "current-password";

      if (value) {
        password.minLength = 12;
      } else {
        password.removeAttribute("minlength");
      }

      password.value = "";
      confirmation.value = "";

      button.textContent =
        value ? "Create Account" : "Sign In";

      toggle.textContent =
        value ? "Back to Sign In" : "Create Account";

      errorBox.textContent = "";
      successBox.textContent = "";
    }

    const forgot = $("gasgoAccountForgot");

    forgot.onclick = async () => {
      if (authBusy) return;

      errorBox.textContent = "";
      successBox.textContent = "";

      if (!email.value.trim() || !email.checkValidity()) {
        errorBox.textContent =
          "Enter a valid email address first.";
        email.focus();
        return;
      }

      authBusy = true;

      const controls = [
        email, password, confirmation,
        button, toggle, cancel, forgot
      ];

      controls.forEach(el => el.disabled = true);
      forgot.textContent = "Sending...";

      try {
        const {error} =
          await client.auth.resetPasswordForEmail(
            email.value.trim(),
            {
              redirectTo:
                window.location.origin + "/?recovery=1"
            }
          );

        if (error) {
          errorBox.textContent =
            error.status === 429
              ? "Too many requests. Try again later."
              : "Unable to send recovery request. Try again.";
          return;
        }

        successBox.textContent =
          "If an account exists for this email, check your inbox for a password recovery link.";

      } catch {
        errorBox.textContent =
          "Connection failed. Try again.";
      } finally {
        authBusy = false;
        controls.forEach(el => el.disabled = false);
        confirmation.disabled = !registering;
        forgot.textContent = "Forgot Password?";
      }
    };

    toggle.onclick = () => {
      if (!authBusy) setMode(!registering);
    };

    cancel.onclick = () => {
      if (!authBusy) dialog.close();
    };

    dialog.addEventListener("cancel", event => {
      if (authBusy) event.preventDefault();
    });

    dialog.addEventListener("close", () => {
      password.value = "";
      confirmation.value = "";
      dialog.remove();
    }, {once:true});

    $("gasgoAILoginForm").onsubmit = async event => {

      event.preventDefault();

      if (authBusy) return;

      errorBox.textContent = "";
      successBox.textContent = "";

      const address = email.value.trim();
      const secret = password.value;

      if (registering && secret.length < 12) {

        errorBox.textContent =
          "Password must contain at least 12 characters.";

        return;
      }

      if (registering && secret !== confirmation.value) {

        errorBox.textContent =
          "Passwords do not match.";

        return;
      }

      authBusy = true;

      const controls = [
        email, password, confirmation,
        button, toggle, cancel
      ];

      controls.forEach(el => el.disabled = true);

      button.textContent = registering ?
        "Creating account..." : "Signing in...";

      try {

        if (registering) {

          const {data,error} =
            await client.auth.signUp({
              email: address,
              password: secret
            });

          if (error) {

            const code = error.code || "";

            if (code === "weak_password") {

              errorBox.textContent =
                "Choose a stronger password.";

            } else if (
              error.status === 429 ||
              code.includes("rate_limit")
            ) {

              errorBox.textContent =
                "Too many requests. Please try again later.";

            } else {

              errorBox.textContent =
                "Unable to complete registration. Check your details or try signing in.";

            }

            return;
          }

          if (data.session) {

            applySession(data.session);
            dialog.close();
            return;
          }

          setMode(false);

          successBox.textContent =
            "If registration is available for this email, check your inbox for a confirmation link before signing in.";

        } else {

          const {data,error} =
            await client.auth.signInWithPassword({
              email: address,
              password: secret
            });

          if (error || !data.session) {

            errorBox.textContent =
              error?.code === "email_not_confirmed"
                ? "Please confirm your email before signing in."
                : "Unable to sign in. Check your credentials.";

            return;
          }

          applySession(data.session);
          dialog.close();
        }

      } catch {

        errorBox.textContent =
          "Connection failed. Try again.";

      } finally {

        authBusy = false;

        controls.forEach(el => el.disabled = false);

        confirmation.disabled = !registering;

        button.textContent =
          registering ? "Create Account" : "Sign In";

      }
    };

    dialog.showModal();
  }


  /* GASGO PASSWORD RECOVERY V1 */

  let recoveryUserId = null;

  function openPasswordRecovery(userId) {

    if (!userId) return;

    recoveryUserId = userId;

    if ($("gasgoRecoveryDialog")) return;

    const previous = $("gasgoAILoginDialog");

    if (previous?.open) previous.close();

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoRecoveryDialog";
    dialog.className = "gasgo-ai-history-dialog";

    dialog.innerHTML = `
      <h2>Reset your password</h2>

      <p>Create a new password for your GasGo account.</p>

      <form id="gasgoRecoveryForm"
            class="gasgo-ai-login-form">

        <label for="gasgoNewPassword">
          New password
        </label>

        <input type="password"
               id="gasgoNewPassword"
               autocomplete="new-password"
               minlength="12"
               required>

        <label for="gasgoNewPasswordConfirm">
          Confirm new password
        </label>

        <input type="password"
               id="gasgoNewPasswordConfirm"
               autocomplete="new-password"
               minlength="12"
               required>

        <p>Use at least 12 characters.</p>

        <p id="gasgoRecoveryError"
           role="alert"></p>

        <button type="submit"
                id="gasgoRecoverySubmit"
                class="gasgo-ai-primary">
          Update Password
        </button>

        <button type="button"
                id="gasgoRecoveryCancel">
          Cancel
        </button>

      </form>
    `;

    document.body.appendChild(dialog);

    const password = $("gasgoNewPassword");
    const confirmation = $("gasgoNewPasswordConfirm");
    const submit = $("gasgoRecoverySubmit");
    const cancel = $("gasgoRecoveryCancel");
    const errorBox = $("gasgoRecoveryError");

    let updating = false;

    const controls = [
      password, confirmation, submit, cancel
    ];

    function cleanURL() {
      const url = new URL(window.location.href);
      url.searchParams.delete("recovery");
      url.searchParams.delete("code");
      url.hash = "";
      history.replaceState(null, "", url.toString());
    }

    async function finish(message) {

      recoveryUserId = null;

      const {error} = await client.auth.signOut();

      if (error) {
        errorBox.textContent =
          "Unable to close the recovery session. Please retry.";
        return false;
      }

      password.value = "";
      confirmation.value = "";

      cleanURL();

      dialog.close();

      applySession(null);

      openLogin();

      const status = $("gasgoAccountSuccess");

      if (status) status.textContent = message;

      return true;
    }

    dialog.addEventListener("cancel", event => {
      event.preventDefault();
    });

    dialog.addEventListener("close", () => {
      password.value = "";
      confirmation.value = "";
      dialog.remove();
    }, {once:true});

    cancel.onclick = async () => {

      if (updating) return;

      updating = true;
      controls.forEach(el => el.disabled = true);

      try {
        await finish("Password recovery cancelled.");
      } catch {
        errorBox.textContent =
          "Unable to close the recovery session.";
      } finally {
        updating = false;
        controls.forEach(el => el.disabled = false);
      }
    };

    $("gasgoRecoveryForm").onsubmit = async event => {

      event.preventDefault();

      if (updating) return;

      errorBox.textContent = "";

      if (password.value.length < 12) {
        errorBox.textContent =
          "Password must contain at least 12 characters.";
        return;
      }

      if (password.value !== confirmation.value) {
        errorBox.textContent =
          "Passwords do not match.";
        return;
      }

      updating = true;

      controls.forEach(el => el.disabled = true);

      submit.textContent = "Updating...";

      try {

        const {data,error:sessionError} =
          await client.auth.getSession();

        if (
          sessionError ||
          !data.session ||
          data.session.user.id !== recoveryUserId
        ) {
          errorBox.textContent =
            "Recovery session expired. Request a new link.";
          return;
        }

        const {error} =
          await client.auth.updateUser({
            password: password.value
          });

        if (error) {

          errorBox.textContent =
            error.code === "same_password"
              ? "Choose a different password."
              : "Unable to update password. Request a new link if the session expired.";

          return;
        }

        await finish(
          "Password updated successfully. Sign in with your new password."
        );

      } catch {
        errorBox.textContent =
          "Connection failed. Try again.";
      } finally {
        updating = false;
        controls.forEach(el => el.disabled = false);
        submit.textContent = "Update Password";
      }
    };

    dialog.showModal();
  }

  async function accountAction() {

    if (busy || authBusy) return;

    if (!session) {

      openLogin();
      return;
    }

    if (!confirm("Sign out of GasGo?")) return;

    authBusy = true;

    try {

      const {error} = await client.auth.signOut({
        scope: "local"
      });

      if (error) throw error;

      applySession(null);

    } catch {

      alert("Unable to sign out. Try again.");

    } finally {

      authBusy = false;
    }
  }


  const $ = id => document.getElementById(id);

  let chats = [];

  let activeId = null;

  let persistenceAvailable = true;

  function uid() {
    return window.crypto?.randomUUID?.() ||
      Date.now() + "-" + Math.random().toString(36).slice(2);
  }

  function loadChats() {
    try {

      const saved = JSON.parse(
        localStorage.getItem(storageKey()) || "[]"
      );

      chats = Array.isArray(saved)
        ? saved.filter(c =>
            c && c.id &&
            Array.isArray(c.messages)
          )
        : [];

      persistenceAvailable = true;

    } catch {
      chats = [];
      persistenceAvailable = false;
    }
  }

  function saveChats() {
    try {

      localStorage.setItem(
        storageKey(),
        JSON.stringify(chats)
      );

      persistenceAvailable = true;

      return true;

    } catch {

      persistenceAvailable = false;

      return false;
    }
  }

  function activeChat() {
    return chats.find(c => c.id === activeId);
  }

  function newChat() {
    if (busy) return;

    activeId = null;

    renderChat();

    $("gasgoAIInput")?.focus();
  }

  function vehicleContext() {

    const v = App.state?.vehicle;

    if (!v?.year || !v?.make || !v?.model) {
      return "No active vehicle";
    }

    return [
      v.year,
      v.make,
      v.model
    ].join(" ");
  }

  function renderVehicleContext() {

    const label = $("gasgoAIVehicle");

    if (!label) return;

    label.textContent =
      "Active vehicle: " + vehicleContext();
  }

  const suggestions = [

    {
      icon:"⛽",
      title:"Find the best gas station",
      prompt:"Help me find the best gas station."
    },

    {
      icon:"↗",
      title:"Analyze my expenses",
      prompt:"Help me analyze my fuel expenses."
    },

    {
      icon:"⚙",
      title:"Vehicle maintenance",
      prompt:"Help me plan my vehicle maintenance."
    },

    {
      icon:"◎",
      title:"Diagnose an OBD-II code",
      prompt:"Help me understand an OBD-II code."
    },

    {
      icon:"⚡",
      title:"Improve fuel efficiency",
      prompt:"How can I improve my fuel efficiency?"
    },

    {
      icon:"⌖",
      title:"Plan my next trip",
      prompt:"Help me plan my next road trip."
    }
  ];

  function renderWelcome(container) {

    const welcome = document.createElement("div");

    welcome.className = "gasgo-ai-welcome";

    welcome.innerHTML = `
      <div class="gasgo-ai-orb">✦</div>
      <h2>How can I help you?</h2>
      <p>Your personal automotive assistant.</p>
    `;

    const grid = document.createElement("div");

    grid.className = "gasgo-ai-suggestions";

    suggestions.forEach(item => {

      const button = document.createElement("button");

      button.type = "button";

      const icon = document.createElement("span");

      icon.textContent = item.icon;

      const title = document.createElement("strong");

      title.textContent = item.title;

      button.append(icon,title);

      button.onclick = () => {

        $("gasgoAIInput").value = item.prompt;

        $("gasgoAIInput").focus();

        updateSendButton();
      };

      grid.appendChild(button);
    });

    container.append(welcome,grid);
  }


  /* GASGO AI STATION CARDS V1 */

  function renderStationCards(container, supplied = null, onUpdate = null) {

    const result = supplied || window.GasGoAIStations?.recommend();

    if (!result) return;

    const section = document.createElement("div");
    section.className = "gasgo-ai-station-results";

    const heading = document.createElement("h3");
    heading.textContent = "Recommended stations";
    section.appendChild(heading);

    if (result.status === "location_required") {

      const notice = document.createElement("p");
      notice.textContent =
        "Enable your location to find nearby stations.";

      const locate = document.createElement("button");
      locate.textContent = "Use My Location";
      locate.className = "gasgo-ai-primary";

      /* GASGO AI LOCATION FIX V1 */

      locate.onclick = async () => {

        locate.disabled = true;
        locate.textContent = "Finding your location...";

        try {

          await App.requestLocation();

          const deadline = Date.now() + 20000;

          while (
            !App.state.userLocation &&
            Date.now() < deadline
          ) {
            await new Promise(
              resolve => setTimeout(resolve,250)
            );
          }

          if (!section.isConnected) return;

          if (!App.state.userLocation) {

            notice.textContent =
              "Location unavailable. Check your browser permissions and try again.";

            return;
          }

          const updated =
            window.GasGoAIStations.recommend({
              ...(result.intent || {}),
              fuel:result.fuel
            });

          const holder =
            document.createElement("div");

          if (onUpdate) onUpdate(updated);

        renderStationCards(holder,updated,onUpdate);

          if (holder.firstElementChild) {
            section.replaceWith(
              holder.firstElementChild
            );
          }

          container.scrollTop =
            container.scrollHeight;

        } catch {

          notice.textContent =
            "Unable to access your location. Please try again.";

        } finally {

          locate.disabled = false;
          locate.textContent = "Use My Location";

        }
      };

      section.append(notice,locate);
    }

    else if (result.status !== "ready") {

      const notice = document.createElement("p");

      notice.textContent =
        result.status === "stations_unavailable"
          ? "Station data is not available yet."
          : "No matching stations found within 10 miles.";

      section.appendChild(notice);
    }

    else {

      for (const station of result.stations) {

        const card = document.createElement("article");
        card.className = "gasgo-ai-station-card";

        const title = document.createElement("h3");
        title.textContent = station.name;

        const reason = document.createElement("small");
        reason.textContent = station.reasons.join(" · ");

        const distance = document.createElement("p");
        distance.textContent =
          station.distanceMiles.toFixed(1) +
          " mi · Straight-line distance";

        const price = document.createElement("strong");
        price.className = "gasgo-ai-station-price";

        price.textContent =
          station.pricePerLiter === null
            ? "Price unavailable"
            : "$" +
              (Math.floor(station.pricePerLiter * 100) / 100)
                .toFixed(2) +
              "/L · " + station.fuel;

        const actions = document.createElement("div");
        actions.className = "gasgo-ai-station-actions";

        const view = document.createElement("button");
        view.textContent = "View Station";

        view.onclick = () => {

          App.showScreen("stations");

          App.selectStationById(station.id);
        };

        const directions = document.createElement("button");
        directions.textContent = "Directions";

        directions.onclick = () => {

          const destination = encodeURIComponent(
            station.lat + "," + station.lon
          );

          window.open(
            "https://www.google.com/maps/dir/?api=1&destination=" +
            destination,
            "_blank",
            "noopener,noreferrer"
          );
        };

        actions.append(view,directions);

        card.append(
          title,reason,distance,price,actions
        );

        section.appendChild(card);
      }

      const disclaimer = document.createElement("small");

      disclaimer.textContent =
        "Reference prices only. Actual prices and availability may vary. Driving distance may be longer.";

      section.appendChild(disclaimer);
    }

    container.appendChild(section);
  }

  function renderChat() {

    const container = $("gasgoAIMessages");

    if (!container) return;

    container.replaceChildren();

    const chat = activeChat();

    if (!chat || !chat.messages.length) {

      renderWelcome(container);

    } else {

      chat.messages.forEach(message => {

        const bubble = document.createElement("article");

        const user = message.role === "user";

        bubble.className =
          "gasgo-ai-message " +
          (user ? "user" : "assistant");

        const name = document.createElement("small");

        name.textContent =
          user ? "You" :
          message.live ? "GasGo AI" :
          "GasGo AI · Notice";

        const content = document.createElement("p");

        content.textContent = message.content;

        bubble.append(name,content);

        container.appendChild(bubble);

    /* GASGO OBD CARDS V1 */
    if (!user && message.obdCodes) {
      window.GasGoOBDUI?.renderCards(
        container,
        message.obdCodes
      );
    }


        if (!user && message.stationResult) {
          renderStationCards(
          container,
          message.stationResult,
          updated => {
            message.stationResult = updated;
            saveChats();
          }
        );
        }


      });
    }


    /* GASGO AI THINKING V1 */

    if (busy) {

      const thinking = document.createElement("article");

      thinking.className =
        "gasgo-ai-message assistant gasgo-ai-thinking";

      thinking.innerHTML = `
        <small>GasGo AI</small>
        <div class="gasgo-ai-thinking-content">
          <div class="gasgo-ai-thinking-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <span>Thinking...</span>
        </div>
      `;

      container.appendChild(thinking);
    }


    const stationButton = document.createElement("button");

    stationButton.type = "button";
    stationButton.className = "gasgo-ai-station-trigger";
    stationButton.textContent = "Find Nearby Stations";

    stationButton.onclick = () => {

      container.querySelector(
        ".gasgo-ai-station-results"
      )?.remove();

      renderStationCards(container);

      container.scrollTop = container.scrollHeight;
    };

    container.appendChild(stationButton);

    renderVehicleContext();


    $("gasgoAIStatus").textContent =
      busy
        ? "GasGo AI is thinking..."
        : !session
          ? "Sign in to use GasGo AI"
          : persistenceAvailable
            ? "Connected · Gemini"
            : "Connected · Local storage unavailable";

    const account = $("gasgoAIAccount");

    if (account) {
      account.textContent =
        session ? "Sign Out" : "Sign In";

      account.disabled = busy || authBusy;
    }

    updateSendButton();

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }

  function updateSendButton() {

    const input = $("gasgoAIInput");

    const button = $("gasgoAISend");

    if (!input || !button) return;

    button.disabled = busy || !input.value.trim();
  }


  async function sendMessage(event) {

    event?.preventDefault();

    if (busy) return;

    if (!session) {
      openLogin();
      return;
    }

    const input = $("gasgoAIInput");
    const message = input.value.trim();

    if (!message || message.length > 2000) return;

    let chat = activeChat();

    if (!chat) {

      if (chats.length >= 50) {
        alert("Delete an older conversation first.");
        return;
      }

      chat = {
        id:uid(),
        title:message.slice(0,60),
        createdAt:new Date().toISOString(),
        messages:[]
      };

      chats.unshift(chat);
      activeId = chat.id;
    }

    if (chat.messages.length >= 99) {
      alert("Start a new conversation.");
      return;
    }


    /* GASGO AI AUTO STATIONS V1 */

    const stationIntent =
      window.GasGoAIStations?.detectIntent(message);

    const stationResult = stationIntent
      ? window.GasGoAIStations.recommend(stationIntent)
      : null;


    /* GASGO OFFLINE CHAT V1 */

    /* GASGO AI EXPENSE ROUTING V1 */
    const expenseAnswer =
      window.GasGoAIExpenses?.answer(message);

    /* GASGO OBD ROUTING V1 */
    const obdAnswer =
      window.GasGoAIOBDChat?.answer(message);

    /* GASGO AI MAINTENANCE ROUTING V1 */
    const maintenanceAnswer =
      window.GasGoAIMaintenance?.answer(message);

    /* GASGO AI HEALTH ROUTING V1 */
    const healthAnswer =
      window.GasGoAIHealth?.answer(message);

    /* GASGO AI EFFICIENCY ROUTING V1 */
    const efficiencyAnswer =
      window.GasGoAIEfficiency?.answer(message);

    const localAnswer = healthAnswer || obdAnswer || efficiencyAnswer || maintenanceAnswer || expenseAnswer ||
      window.GasGoAIOffline?.answer(
        message,
        activeChat()?.messages || []
      );

    if (localAnswer && accountId) {

      let localChat = activeChat();

      if (!localChat) {

        if (chats.length >= 50) {
          alert("Delete an older conversation first.");
          return;
        }

        localChat = {
          id:uid(),
          title:message.slice(0,60),
          createdAt:new Date().toISOString(),
          messages:[]
        };

        chats.unshift(localChat);
        activeId = localChat.id;
      }

      if (localChat.messages.length >= 99) {
        alert("Start a new conversation.");
        return;
      }

      localChat.messages.push({
        role:"user",
        content:message,
        date:new Date().toISOString()
      });

      localChat.messages.push({
        role:"assistant",
        content:localAnswer.reply,
        stationResult:localAnswer.stationResult,
        obdCodes: localAnswer.codes || null,
        provider:"local",
        live:false,
        date:new Date().toISOString()
      });

      localChat.updatedAt =
        new Date().toISOString();

      chats = [
        localChat,
        ...chats.filter(c => c.id !== localChat.id)
      ];

      saveChats();

      $("gasgoAIInput").value = "";

      updateSendButton();
      renderChat();

      return;
    }

    const owner = accountId;
    const chatId = chat.id;

    busy = true;

    chat.messages.push({
      role:"user",
      content:message,
      date:new Date().toISOString()
    });

    saveChats();

    input.value = "";

    renderChat();

    let reply = "";
    let live = false;

    try {

      const {data:authData,error:authError} =
        await client.auth.getSession();

      const token = authData.session?.access_token;

      if (authError || !token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        config.url + "/functions/v1/gasgo-ai",
        {
          method:"POST",
          headers:{
            "Content-Type":"application/json",
            "apikey":config.publishableKey,
            "Authorization":"Bearer " + token
          },

          /* GASGO AI CONTEXT V1 */

          body:JSON.stringify({

            message,


            stationContext:stationResult ? {

              status:stationResult.status,
              fuel:stationResult.fuel,

              stations:stationResult.stations
                .slice(0,3)
                .map(station => ({
                  name:station.name,
                  brand:station.brand,
                  type:station.type,
                  distanceMiles:station.distanceMiles,
                  pricePerLiter:station.pricePerLiter,
                  reasons:station.reasons
                }))

            } : null,

            history:chat.messages
              .slice(0, -1)
              .filter(item =>
                item.role === "user" ||
                (item.role === "assistant" && item.live === true)
              )
              .slice(-12)
              .map(item => ({
                role:item.role,
                content:item.content.slice(0,1500)
              })),

            vehicle:(() => {

              const v = App.state?.vehicle;

              if (!v?.year || !v?.make || !v?.model) {
                return null;
              }

              const context = {};

              for (const key of [
                "year", "make", "model",
                "configuration", "powertrain"
              ]) {

                if (
                  typeof v[key] === "string" ||
                  typeof v[key] === "number"
                ) {

                  context[key] =
                    String(v[key]).slice(0,120);
                }
              }

              for (const key of [
                "level", "fullRange",
                "tankCapacity",
                "batteryCapacity",
                "batteryKWh"
              ]) {

                if (
                  v[key] !== null &&
                  v[key] !== undefined &&
                  v[key] !== "" &&
                  Number.isFinite(Number(v[key]))
                ) {

                  context[key] = Number(v[key]);
                }
              }

              if (
                Number.isFinite(context.fullRange) &&
                Number.isFinite(context.level)
              ) {

                context.estimatedRange = Math.round(
                  context.fullRange * context.level / 100
                );
              }

              return context;

            })()
          }),

          signal:AbortSignal.timeout(45000)
        }
      );

      const result = await response.json()
        .catch(() => ({}));

      if (response.status === 429) {

        throw new Error(
          "AI usage limit reached. Try again later."
        );
      }

      if (response.status === 401) {

        throw new Error(
          "Session expired. Sign out and sign in again."
        );
      }

      if (
        !response.ok ||
        result.mode !== "live" ||
        typeof result.reply !== "string" ||
        !result.reply.trim()
      ) {

        throw new Error(
          "AI service unavailable. Try again later."
        );
      }

      reply = result.reply.trim();
      live = true;

    } catch (error) {

      reply = error.name === "TimeoutError"
        ? "The request timed out. Try again later."
        : error instanceof TypeError
          ? "Connection failed. Check your internet."
          : error.message || "Unable to get a response.";

    } finally {

      if (accountId === owner) {

        const target = chats.find(c => c.id === chatId);

        if (target) {

          target.messages.push({
            role:"assistant",
            content:reply,
            live,
            stationResult,
            date:new Date().toISOString()
          });

          target.updatedAt = new Date().toISOString();

          chats = [
            target,
            ...chats.filter(c => c.id !== chatId)
          ];

          saveChats();
        }
      }

      busy = false;
      renderChat();
      updateSendButton();
    }
  }

  function openHistory() {
    if (busy) return;

    const previous = $("gasgoAIHistoryDialog");

    if (previous) previous.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "gasgoAIHistoryDialog";

    dialog.className = "gasgo-ai-history-dialog";

    const heading = document.createElement("h2");

    heading.textContent = "Chat History";

    dialog.appendChild(heading);

    if (!chats.length) {

      const empty = document.createElement("p");

      empty.textContent = "No conversations yet.";

      dialog.appendChild(empty);
    }

    chats.forEach(chat => {

      const row = document.createElement("div");

      row.className = "gasgo-ai-history-row";

      const open = document.createElement("button");

      open.type = "button";

      open.textContent = chat.title;

      open.onclick = () => {

        activeId = chat.id;

        dialog.close();

        renderChat();
      };

      const remove = document.createElement("button");

      remove.type = "button";

      remove.textContent = "Delete";

      remove.className = "gasgo-ai-delete";

      remove.onclick = () => {

        if (!confirm("Delete this conversation?")) {
          return;
        }

        const previousChats = chats;

        chats = chats.filter(c => c.id !== chat.id);

        if (!saveChats()) {

          chats = previousChats;

          alert("Unable to save changes.");

          return;
        }

        if (activeId === chat.id) {

          activeId = null;
        }

        dialog.close();

        renderChat();

        openHistory();
      };

      row.append(open,remove);

      dialog.appendChild(row);
    });

    const close = document.createElement("button");

    close.type = "button";

    close.className = "gasgo-ai-primary";

    close.textContent = "Close";

    close.onclick = () => dialog.close();

    dialog.appendChild(close);

    dialog.addEventListener(
      "close",
      () => dialog.remove(),
      {once:true}
    );

    document.body.appendChild(dialog);

    dialog.showModal();
  }

  function ensureScreen() {

    if ($("screen-ai")) return;

    const home = $("screen-home");

    if (!home) return;

    const screen = document.createElement("section");

    screen.id = "screen-ai";

    screen.className = "screen gasgo-ai-screen";

    screen.hidden = true;

    screen.style.display = "none";

    screen.innerHTML = `

      <div class="gasgo-ai-header">

        <div>
          <h1>GasGo <span>AI</span></h1>
          <p>Automotive Assistant</p>
        </div>

        <div class="gasgo-ai-header-actions">

          <button type="button"
                  id="gasgoAINew"
                  aria-label="New conversation">
            ＋
          </button>

          <button type="button"
                  id="gasgoAIHistory"
                  aria-label="Chat history">
            ◷
          </button>

        </div>

      </div>

      <div id="gasgoAIVehicle"
           class="gasgo-ai-vehicle"></div>

      <button type="button"
              id="gasgoAIAccount"
              class="gasgo-ai-account">
        Sign In
      </button>

      <div id="gasgoAIStatus"
           class="gasgo-ai-status"></div>

      <div id="gasgoAIMessages"
           class="gasgo-ai-messages"
           aria-live="polite"></div>

      <form id="gasgoAIForm"
            class="gasgo-ai-composer">

        <textarea id="gasgoAIInput"
                  maxlength="2000"
                  rows="2"
                  aria-label="Message"
                  placeholder="Ask GasGo AI..."></textarea>

        <button type="submit"
                id="gasgoAISend"
                aria-label="Send message"
                disabled>
          ↑
        </button>

      </form>

      <p class="gasgo-ai-disclaimer">
        Conversations are stored locally.
        Messages are sent to Google Gemini.
        Do not include personal or sensitive information.
        Free-tier data may be used to improve Google services.
        AI responses may contain errors.
      </p>

    `;

    home.after(screen);

    $("gasgoAIForm").onsubmit = sendMessage;

    $("gasgoAIAccount").onclick = accountAction;

    $("gasgoAIInput").oninput = updateSendButton;

    $("gasgoAINew").onclick = newChat;

    $("gasgoAIHistory").onclick = openHistory;

    renderChat();
  }

  const originalShowScreen = App.showScreen;

  App.showScreen = function(id,...args) {

    ensureScreen();

    const ai = $("screen-ai");

    if (id !== "ai") {

      if (ai) {

        ai.hidden = true;

        ai.classList.remove("active");

        ai.style.display = "none";
      }

      return originalShowScreen.call(
        this,id,...args
      );
    }

    if (!ai) return;

    document.querySelectorAll(".screen")
      .forEach(screen => {

        screen.classList.toggle(
          "active",screen === ai
        );
      });

    ai.hidden = false;

    ai.style.display = "flex";

    document.querySelectorAll(".bottom .nav")
      .forEach(button => {

        button.classList.toggle(
          "active",
          button.dataset.screen === "ai"
        );
      });

    renderChat();

    window.scrollTo(0,0);
  };

  loadChats();

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded", initAccountProfile
    );
  } else {
    initAccountProfile();
  }

  client.auth.onAuthStateChange((event,next) => {

    applySession(next);

    if (event === "PASSWORD_RECOVERY" && next?.user) {

      setTimeout(() => {
        openPasswordRecovery(next.user.id);
        renderAccountProfile();
      }, 0);

    }

  });

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",ensureScreen
    );

  } else {

    ensureScreen();
  }

})();
