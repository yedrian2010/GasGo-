/* GASGO AI INTERFACE V1 */

(() => {

  "use strict";

  const App = window.GasGoApp;

  if (!App) return;

  const STORAGE = "gasgoAIChatsV1";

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
        localStorage.getItem(STORAGE) || "[]"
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
        STORAGE,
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
          user ? "You" : "GasGo AI · Preview";

        const content = document.createElement("p");

        content.textContent = message.content;

        bubble.append(name,content);

        container.appendChild(bubble);
      });
    }

    renderVehicleContext();

    $("gasgoAIStatus").textContent =
      persistenceAvailable
        ? "Preview mode · AI service not connected"
        : "Preview mode · Local storage unavailable";

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }

  function updateSendButton() {

    const input = $("gasgoAIInput");

    const button = $("gasgoAISend");

    if (!input || !button) return;

    button.disabled = !input.value.trim();
  }

  function sendMessage(event) {

    event?.preventDefault();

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

    if (chat.messages.length >= 100) {

      alert("Start a new conversation.");

      return;
    }

    chat.messages.push({

      role:"user",

      content:message,

      date:new Date().toISOString()
    });

    chat.messages.push({

      role:"assistant",

      content:
        "Your message has been saved locally. " +
        "GasGo AI is currently in preview mode. " +
        "Intelligent responses will become available " +
        "when the secure AI service is connected.",

      date:new Date().toISOString()
    });

    chat.updatedAt = new Date().toISOString();

    chats = [
      chat,
      ...chats.filter(c => c.id !== chat.id)
    ];

    saveChats();

    input.value = "";

    updateSendButton();

    renderChat();
  }

  function openHistory() {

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
        AI responses are not connected yet.
      </p>

    `;

    home.after(screen);

    $("gasgoAIForm").onsubmit = sendMessage;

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
      "DOMContentLoaded",ensureScreen
    );

  } else {

    ensureScreen();
  }

})();
