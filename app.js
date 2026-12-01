(() => {
  "use strict";

  const supabaseUrl = "https://kvqukqlyzhokwmkyntad.supabase.co";
  const supabasePublishableKey = "sb_publishable_814_KiLbAIS9at8ni-fnlg_SdSlrdfd";
  const supabaseClient = window.supabase.createClient(supabaseUrl, supabasePublishableKey);
  window.supabaseClient = supabaseClient;

  const chats = [
    { id: 1, name: "Maya Putri", initials: "MP", color: "#c78eaa", time: "10:42", preview: "See you this afternoon! ☀️", unread: 2, favorite: true, group: false, online: true,
      messages: [{ from: "them", text: "Hey! Are we still on for coffee?", time: "10:36" }, { from: "me", text: "Absolutely. I know a lovely place near the park.", time: "10:38" }, { from: "them", text: "Perfect, see you there!", time: "10:40" }, { from: "them", text: "See you this afternoon! ☀️", time: "10:42" }] },
    { id: 2, name: "Design Team ✨", initials: "DT", color: "#7d9bce", time: "09:58", preview: "Alex: The new screens look great", unread: 4, favorite: false, group: true,
      messages: [{ from: "them", text: "Morning everyone! Sharing the latest update.", time: "09:40" }, { from: "me", text: "Thanks, taking a look now.", time: "09:45" }, { from: "them", text: "The new screens look great", time: "09:58" }] },
    { id: 3, name: "Daniel", initials: "D", color: "#b88e65", time: "Yesterday", preview: "👍 Sounds good to me", unread: 0, favorite: true, group: false, online: false,
      messages: [{ from: "me", text: "I'll send you the details later today.", time: "18:12" }, { from: "them", text: "👍 Sounds good to me", time: "18:16" }] },
    { id: 4, name: "Weekend Plans", initials: "WP", color: "#8caa83", time: "Yesterday", preview: "You: Let's make it happen!", unread: 0, favorite: false, group: true,
      messages: [{ from: "them", text: "Anyone up for a little getaway this weekend?", time: "16:20" }, { from: "me", text: "Let's make it happen!", time: "16:24" }] },
    { id: 5, name: "Mom ❤️", initials: "M", color: "#c77e7e", time: "Monday", preview: "Don't forget to call grandma", unread: 0, favorite: true, group: false,
      messages: [{ from: "them", text: "Hope you're having a good day!", time: "12:10" }, { from: "them", text: "Don't forget to call grandma", time: "12:14" }] },
    { id: 6, name: "Oliver Chen", initials: "OC", color: "#729f9a", time: "Monday", preview: "Photo", unread: 0, favorite: false, group: false,
      messages: [{ from: "them", text: "Had a great time yesterday. Let's do it again soon!", time: "20:01" }] },
    { id: 7, name: "Product Updates", initials: "PU", color: "#9a8bc4", time: "Sunday", preview: "New features are here 🎉", unread: 0, favorite: false, group: true,
      messages: [{ from: "them", text: "New features are here 🎉", time: "11:30" }] }
  ];

  const $ = (selector) => document.querySelector(selector);
  const app = $("#app");
  const chatList = $("#chatList");
  const conversationContent = $("#conversationContent");
  const emptyState = $("#emptyState");
  const messagesEl = $("#messages");
  const messageArea = $("#messageArea");
  const messageInput = $("#messageInput");
  const searchInput = $("#searchInput");
  const clearSearch = $("#clearSearch");
  const dialog = $("#appDialog");
  const dialogTitle = $("#dialogTitle");
  const dialogBody = $("#dialogBody");
  let activeChatId = null;
  let activeFilter = "all";
  let toastTimer;

  const safeText = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function avatarMarkup(chat, extraClass = "") {
    return '<span class="avatar ' + extraClass + '" style="background:' + safeText(chat.color) + '">' + safeText(chat.initials) + '</span>';
  }

  function getVisibleChats() {
    const query = searchInput.value.trim().toLowerCase();
    return chats.filter((chat) => {
      const matchesQuery = !query || chat.name.toLowerCase().includes(query) || chat.preview.toLowerCase().includes(query);
      const matchesFilter = activeFilter === "all" ||
        (activeFilter === "unread" && chat.unread > 0) ||
        (activeFilter === "favorites" && chat.favorite) ||
        (activeFilter === "groups" && chat.group);
      return matchesQuery && matchesFilter;
    });
  }

  function renderChatList() {
    const visible = getVisibleChats();
    chatList.innerHTML = "";
    if (!visible.length) {
      chatList.innerHTML = '<div class="empty-list">No conversations found.<br>Try another name or search term.</div>';
      return;
    }
    visible.forEach((chat) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "chat-item" + (activeChatId === chat.id ? " selected" : "");
      item.setAttribute("role", "listitem");
      item.setAttribute("aria-label", "Open chat with " + chat.name);
      const preview = chat.messages.length && chat.messages[chat.messages.length - 1].from === "me"
        ? '<span class="check">✓✓</span>' + safeText(chat.preview.replace(/^You: /, ""))
        : safeText(chat.preview);
      item.innerHTML = avatarMarkup(chat) +
        '<span class="chat-meta"><span class="chat-topline"><span class="chat-name">' + safeText(chat.name) +
        '</span><span class="chat-time">' + safeText(chat.time) + '</span></span>' +
        '<span class="chat-bottomline"><span class="chat-preview">' + preview + '</span>' +
        (chat.unread ? '<span class="unread-count">' + chat.unread + '</span>' : (chat.favorite ? '<span class="muted-label">★</span>' : "")) +
        '</span></span>';
      item.addEventListener("click", () => openChat(chat.id));
      chatList.appendChild(item);
    });
  }

  function openChat(id) {
    const chat = chats.find((item) => item.id === id);
    if (!chat) return;
    activeChatId = id;
    chat.unread = 0;
    emptyState.hidden = true;
    conversationContent.hidden = false;
    app.classList.add("chat-open");
    $("#personSummary").innerHTML = avatarMarkup(chat) +
      '<span class="person-details"><strong>' + safeText(chat.name) + '</strong><span>' +
      (chat.online ? "online" : (chat.group ? "Group · " + chat.messages.length + " messages" : "tap here for contact info")) +
      '</span></span>';
    renderMessages(chat);
    renderChatList();
    messageInput.focus({ preventScroll: true });
  }

  function renderMessages(chat) {
    messagesEl.innerHTML = '<div class="day-divider">Today</div>';
    chat.messages.forEach((message) => {
      const bubble = document.createElement("div");
      bubble.className = "message " + (message.from === "me" ? "outgoing" : "incoming");
      bubble.innerHTML = '<span class="message-text">' + safeText(message.text) + '</span>' +
        '<span class="message-time">' + safeText(message.time) +
        (message.from === "me" ? '<span class="ticks">✓✓</span>' : "") + '</span>';
      messagesEl.appendChild(bubble);
    });
    requestAnimationFrame(() => { messageArea.scrollTop = messageArea.scrollHeight; });
  }

  function currentTime() {
    return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  }

  function sendMessage(text) {
    const chat = chats.find((item) => item.id === activeChatId);
    const value = text.trim();
    if (!chat || !value) return;
    chat.messages.push({ from: "me", text: value, time: currentTime() });
    chat.preview = "You: " + value;
    chat.time = currentTime();
    chat.unread = 0;
    renderMessages(chat);
    renderChatList();
    messageInput.value = "";
    messageInput.focus();
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2300);
  }

  function showDialog(title, content) {
    dialogTitle.textContent = title;
    dialogBody.innerHTML = content;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else showToast(title);
  }

  function newChatDialog() {
    showDialog("Start a new chat",
      '<p class="dialog-note">Choose a contact from this demo list to open a conversation.</p>' +
      '<input class="dialog-input" id="contactSearch" placeholder="Search contacts" autocomplete="off">' +
      '<div id="contactResults"></div>');
    const input = $("#contactSearch");
    const results = $("#contactResults");
    const render = () => {
      const q = input.value.toLowerCase();
      const matches = chats.filter((chat) => chat.name.toLowerCase().includes(q));
      results.innerHTML = matches.map((chat) =>
        '<button type="button" class="chat-item contact-choice" data-id="' + chat.id + '">' +
        avatarMarkup(chat) + '<span class="chat-name">' + safeText(chat.name) + '</span></button>'
      ).join("") || '<p class="dialog-note">No contacts found.</p>';
      results.querySelectorAll("[data-id]").forEach((button) => button.addEventListener("click", () => {
        dialog.close();
        openChat(Number(button.dataset.id));
      }));
    };
    input.addEventListener("input", render);
    render();
    input.focus();
  }

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      document.querySelectorAll("[data-view]").forEach((button) => button.classList.toggle("active", button === viewButton));
      const view = viewButton.dataset.view;
      if (view === "chats") {
        $("#listTitle").textContent = "Chats";
        renderChatList();
      } else {
        $("#listTitle").textContent = view.charAt(0).toUpperCase() + view.slice(1);
        chatList.innerHTML = '<div class="empty-list">Your ' + safeText(view) + ' will appear here.</div>';
      }
    }

    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "new-chat") newChatDialog();
    else if (action === "settings") showDialog("Settings", '<p class="dialog-note">Settings preview</p><p>Notifications<br><br>Privacy<br><br>Theme<br><br>Help</p>');
    else if (action === "profile") showDialog("Profile", '<p class="dialog-note">Your profile · Demo account</p><p>TRX<br><br>Status: Available</p>');
    else if (action === "menu" || action === "chat-menu") showDialog("More options", '<p class="dialog-note">This is a local interface demo. Account and message actions are not connected to WhatsApp.</p>');
    else if (action === "video-call" || action === "voice-call") showToast("Calling is not connected in this demo.");
    else if (action === "emoji") showToast("Emoji picker is not included in this demo.");
    else if (action === "attach") showToast("Attachments are not connected in this demo.");
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((chip) => chip.classList.toggle("selected", chip === button));
      renderChatList();
    });
  });

  searchInput.addEventListener("input", () => {
    clearSearch.hidden = !searchInput.value;
    renderChatList();
  });
  clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    clearSearch.hidden = true;
    renderChatList();
    searchInput.focus();
  });

  $("#messageForm").addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(messageInput.value);
  });

  $("#backToChats").addEventListener("click", () => {
    app.classList.remove("chat-open");
    activeChatId = null;
    if (window.matchMedia("(min-width: 601px)").matches) {
      emptyState.hidden = false;
      conversationContent.hidden = true;
    }
    renderChatList();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  renderChatList();
})();