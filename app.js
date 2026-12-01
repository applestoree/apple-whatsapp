(() => {
  "use strict";

  const supabaseUrl = "https://kvqukqlyzhokwmkyntad.supabase.co";
  const supabasePublishableKey = "sb_publishable_814_KiLbAIS9at8ni-fnlg_SdSlrdfd";
  const supabaseClient = window.supabase.createClient(supabaseUrl, supabasePublishableKey);
  window.supabaseClient = supabaseClient;

  const chats = [];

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
  let realtimeChannel = null;
  let refreshInProgress = false;
  let refreshQueued = false;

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
        (message.from === "me" ? messageStatusMarkup(message.status) : "") + '</span>';
      messagesEl.appendChild(bubble);
    });
    requestAnimationFrame(() => { messageArea.scrollTop = messageArea.scrollHeight; });
  }

  function currentTime() {
    return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  }

  function messageStatusMarkup(status) {
    const normalized = String(status || "").toLowerCase();
    if (normalized === "read") return '<span class="ticks read" title="Read">✓✓</span>';
    if (normalized === "delivered") return '<span class="ticks" title="Delivered">✓✓</span>';
    if (normalized === "sent") return '<span class="ticks sent" title="Sent">✓</span>';
    if (normalized === "failed") return '<span class="ticks failed" title="Failed">!</span>';
    return '<span class="ticks pending" title="Pending">◷</span>';
  }

  function sendMessage(text) {
    if (!text.trim()) return;
    showToast("Message sending is not connected yet.");
  }

  function formatMessageTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  }

  function formatPreview(row) {
    if (row.text_body) return row.text_body;
    const type = row.message_type || "message";
    return "[" + type + "]";
  }

  async function refreshWhatsAppData() {
    if (refreshInProgress) {
      refreshQueued = true;
      return;
    }
    refreshInProgress = true;
    try {
      const [contactsResult, messagesResult, statusEventsResult] = await Promise.all([
        supabaseClient
          .from("whatsapp_contact")
          .select("id,wa_id,profile_name,phone_number,last_seen_at,updated_at")
          .order("updated_at", { ascending: false }),
        supabaseClient
          .from("whatsapp_messages")
          .select("id,contact_id,meta_message_id,from_number,to_number,direction,message_type,text_body,status,message_timestamp,created_at")
          .order("message_timestamp", { ascending: true, nullsFirst: true })
          .order("created_at", { ascending: true })
          .limit(1000),
        supabaseClient
          .from("whatsapp_message_status_events")
          .select("meta_message_id,status,status_timestamp,created_at")
          .order("created_at", { ascending: false })
          .limit(2000)
      ]);

      if (contactsResult.error) throw contactsResult.error;
      if (messagesResult.error) throw messagesResult.error;
      if (statusEventsResult.error) throw statusEventsResult.error;

      const latestStatusByMessageId = new Map();
      const orderedStatusEvents = (statusEventsResult.data || []).slice().sort((a, b) => {
        const aTime = Date.parse(a.status_timestamp || a.created_at || "") || 0;
        const bTime = Date.parse(b.status_timestamp || b.created_at || "") || 0;
        return aTime - bTime;
      });
      orderedStatusEvents.forEach((event) => {
        if (event.meta_message_id) {
          latestStatusByMessageId.set(event.meta_message_id, event.status);
        }
      });

      const byId = new Map();
      const nextChats = (contactsResult.data || []).map((contact) => {
        const chat = {
          id: contact.id,
          name: contact.profile_name || contact.phone_number || contact.wa_id,
          initials: (contact.profile_name || contact.phone_number || contact.wa_id || "?").slice(0, 2).toUpperCase(),
          color: "#789b91",
          time: "",
          preview: "No messages yet",
          unread: 0,
          favorite: false,
          group: false,
          online: false,
          lastTimestamp: contact.updated_at || "",
          messages: []
        };
        byId.set(contact.id, chat);
        return chat;
      });

      (messagesResult.data || []).forEach((row) => {
        const phone = row.direction === "outbound" ? row.to_number : row.from_number;
        const key = row.contact_id || ("phone:" + (phone || row.id));
        let chat = byId.get(key);
        if (!chat) {
          const label = phone || "Unknown contact";
          chat = {
            id: key, name: label, initials: label.slice(0, 2).toUpperCase(), color: "#789b91",
            time: "", preview: "", unread: 0, favorite: false, group: false, online: false,
            lastTimestamp: "", messages: []
          };
          byId.set(key, chat);
          nextChats.push(chat);
        }
        const timestamp = row.message_timestamp || row.created_at;
        const message = {
          id: row.id,
          from: row.direction === "outbound" ? "me" : "them",
          text: formatPreview(row),
          time: formatMessageTime(timestamp),
          status: row.direction === "outbound" && row.meta_message_id
            ? (latestStatusByMessageId.get(row.meta_message_id) || row.status)
            : row.status
        };
        chat.messages.push(message);
        chat.preview = (message.from === "me" ? "You: " : "") + message.text;
        chat.time = message.time;
        chat.lastTimestamp = timestamp || chat.lastTimestamp;
      });

      nextChats.sort((a, b) => {
        const aTime = Date.parse(a.lastTimestamp || "") || 0;
        const bTime = Date.parse(b.lastTimestamp || "") || 0;
        return bTime - aTime;
      });
      chats.splice(0, chats.length, ...nextChats);
      renderChatList();

      if (activeChatId !== null) {
        const activeChat = chats.find((item) => item.id === activeChatId);
        if (activeChat) renderMessages(activeChat);
        else {
          activeChatId = null;
          app.classList.remove("chat-open");
          conversationContent.hidden = true;
          emptyState.hidden = false;
        }
      }
    } catch (error) {
      console.error("Unable to load WhatsApp data:", error);
      showToast("Could not load messages from Supabase.");
      if (!chats.length) chatList.innerHTML = '<div class="empty-list">Unable to load conversations. Check Supabase access and try again.</div>';
    } finally {
      refreshInProgress = false;
      if (refreshQueued) {
        refreshQueued = false;
        refreshWhatsAppData();
      }
    }
  }

  function startWhatsAppRealtime() {
    if (realtimeChannel) return;
    realtimeChannel = supabaseClient
      .channel("whatsapp-messages-live")
      .on("postgres_changes", {
        event: "*", schema: "public", table: "whatsapp_messages"
      }, () => refreshWhatsAppData())
      .on("postgres_changes", {
        event: "*", schema: "public", table: "whatsapp_contact"
      }, () => refreshWhatsAppData())
      .on("postgres_changes", {
        event: "*", schema: "public", table: "whatsapp_message_status_events"
      }, () => refreshWhatsAppData())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          showToast("Supabase Realtime connection issue.");
        }
      });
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

  chatList.innerHTML = '<div class="empty-list">Loading conversations…</div>';
  startWhatsAppRealtime();
  refreshWhatsAppData();
})();