"use strict";

const token = localStorage.getItem("token");
let me = JSON.parse(localStorage.getItem("user") || "null");

if (!token || !me) {
  location.replace("login.html");
  throw new Error("Login required");
}

const socket = io({ auth: { token } });

const $ = (id) => document.getElementById(id);
const roles = {
  OWNER:["👑","OWNER","#facc15"],
  CO_OWNER:["👑","CO-OWNER","#ef4444"],
  SUPER_ADMIN:["⭐","SUPER ADMIN","#fb923c"],
  ADMIN:["⭐","ADMIN","#60a5fa"],
  MODERATOR:["🛡","MODERATOR","#c084fc"],
  SUPER_VIP:["💎","SUPER VIP","#f472b6"],
  VIP:["💜","VIP","#a78bfa"],
  USER:["👤","USER","#cbd5e1"]
};
const roomDescriptions = {
  General:"Talk about anything here",
  Gaming:"Games and teammates",
  Music:"Songs and artists",
  Study:"Learn together",
  Memes:"Funny posts",
  Movies:"Movies and shows",
  Sports:"Sports chat",
  "Night Chat":"Late-night conversations",
  "VIP Lounge":"VIP members only"
};
const roomIcons = {
  General:"💬",Gaming:"🎮",Music:"🎵",Study:"📚",Memes:"😂",
  Movies:"🎬",Sports:"⚽","Night Chat":"🌙","VIP Lounge":"💎"
};

let currentRoom = "General";
let onlineUsers = [];
let profileUser = null;
let dmUser = null;
const conversations = new Map();

function avatar(name) {
  return String(name || "U").trim().charAt(0).toUpperCase();
}

function roleData(role) {
  return roles[role] || roles.USER;
}

function setAppHeight() {
  const height = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty("--app-height", `${height}px`);
}
setAppHeight();
window.addEventListener("resize", setAppHeight);
window.visualViewport?.addEventListener("resize", setAppHeight);

function displayMe() {
  const info = roleData(me.role);
  $("myUsername").textContent = me.username;
  $("myRole").textContent = `${info[0]} ${info[1]}`;
  $("myRole").style.color = info[2];
  $("myAvatar").textContent = avatar(me.username);
  $("ownerBar").hidden = me.role !== "OWNER";
}
displayMe();

async function refreshMe() {
  try {
    const response = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error();
    me = await response.json();
    localStorage.setItem("user", JSON.stringify(me));
    localStorage.setItem("username", me.username);
    localStorage.setItem("role", me.role);
    displayMe();
  } catch {
    localStorage.clear();
    location.replace("login.html");
  }
}
refreshMe();

Object.keys(roomDescriptions).forEach((name) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "room" + (name === currentRoom ? " active" : "");
  button.textContent = `${roomIcons[name]} ${name}`;
  button.addEventListener("click", () => {
    document.querySelectorAll(".room").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    currentRoom = name;
    $("roomTitle").textContent = `# ${name}`;
    $("roomDescription").textContent = roomDescriptions[name];
    $("messages").innerHTML = "";
    socket.emit("join room", name);
    closeMobile();
  });
  $("roomList").appendChild(button);
});

const emojis = ["😀","😂","🥹","😍","😎","😭","🔥","🎉","💙","❤️","👍","👑","⭐","💎","🌊"];
emojis.forEach((emoji) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = emoji;
  button.addEventListener("click", () => {
    $("messageInput").value += emoji;
    $("emojiPicker").classList.remove("show");
    $("messageInput").focus();
  });
  $("emojiPicker").appendChild(button);
});

$("emojiBtn").addEventListener("click", (event) => {
  event.stopPropagation();
  $("emojiPicker").classList.toggle("show");
});
document.addEventListener("click", (event) => {
  if (!$("emojiPicker").contains(event.target) && event.target !== $("emojiBtn")) {
    $("emojiPicker").classList.remove("show");
  }
});

$("messageForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("messageInput").value.trim();
  if (!message) return;
  socket.emit("chat message", { message });
  $("messageInput").value = "";
  socket.emit("stop typing");
});

let typingTimer;
$("messageInput").addEventListener("input", () => {
  socket.emit("typing");
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => socket.emit("stop typing"), 800);
});

socket.on("typing", (username) => {
  $("typingIndicator").textContent = `${username} is typing...`;
});
socket.on("stop typing", () => {
  $("typingIndicator").textContent = "";
});

socket.on("chat message", (data) => {
  const mine = data.username.toLowerCase() === me.username.toLowerCase();
  const info = roleData(data.role);

  const article = document.createElement("article");
  article.className = "message" + (mine ? " mine" : "");

  const picture = document.createElement("div");
  picture.className = "avatar";
  picture.textContent = avatar(data.username);

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const head = document.createElement("div");
  head.className = "message-head";

  const username = document.createElement("strong");
  username.textContent = data.username;
  username.style.color = info[2];
  username.style.cursor = "pointer";
  username.addEventListener("click", () => openProfile(data.username));

  const badge = document.createElement("span");
  badge.className = "role-badge";
  badge.textContent = `${info[0]} ${info[1]}`;

  const time = document.createElement("small");
  time.textContent = data.time;

  const text = document.createElement("div");
  text.textContent = data.message;

  head.append(username, badge, time);
  bubble.append(head, text);
  article.append(picture, bubble);
  $("messages").appendChild(article);
  $("messages").scrollTop = $("messages").scrollHeight;
});

socket.on("online users", (users) => {
  onlineUsers = Array.isArray(users) ? users : [];
  $("onlineCount").textContent = String(onlineUsers.length);
  renderUsers();
  renderStaffUsers();
});

function renderUsers() {
  $("onlineUsers").innerHTML = "";

  onlineUsers.forEach((user) => {
    const info = roleData(user.role);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "online-user";
    button.dataset.name = user.username.toLowerCase();

    const picture = document.createElement("span");
    picture.className = "avatar";
    picture.textContent = avatar(user.username);

    const copy = document.createElement("span");
    copy.className = "online-copy";
    const name = document.createElement("strong");
    name.textContent = user.username;
    name.style.color = info[2];
    const role = document.createElement("small");
    role.textContent = `${info[0]} ${info[1]}`;
    copy.append(name, role);

    const dot = document.createElement("span");
    dot.className = "online-dot";

    button.append(picture, copy, dot);
    button.addEventListener("click", () => openProfile(user.username, user));
    $("onlineUsers").appendChild(button);
  });
}

$("userSearch").addEventListener("input", () => {
  const query = $("userSearch").value.toLowerCase();
  document.querySelectorAll(".online-user").forEach((row) => {
    row.style.display = row.dataset.name.includes(query) ? "flex" : "none";
  });
});

async function openProfile(username, cachedUser = null) {
  let user = cachedUser;

  if (!user) {
    const response = await fetch(`/api/auth/profile/${encodeURIComponent(username)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) return;
    user = await response.json();
  }

  profileUser = user;
  const info = roleData(user.role);
  $("profileAvatar").textContent = avatar(user.username);
  $("profileUsername").textContent = user.username;
  $("profileRole").textContent = `${info[0]} ${info[1]}`;
  $("profileRole").style.color = info[2];
  $("profileMood").textContent = user.mood || "Available";
  $("profileCountry").textContent = user.country || "Not set";
  $("profileAge").textContent = user.age || "Not set";
  $("profileGender").textContent = user.gender || "Not set";
  $("profileRelationship").textContent = user.relationship || "Not set";
  $("profileBio").textContent = user.bio || "No bio added yet.";
  $("startDmBtn").hidden = user.username.toLowerCase() === me.username.toLowerCase();
  $("profileModal").classList.add("show");
}

$("myProfileButton").addEventListener("click", () => openProfile(me.username, me));
$("closeProfileBtn").addEventListener("click", () => $("profileModal").classList.remove("show"));
$("profileModal").addEventListener("click", (event) => {
  if (event.target === $("profileModal")) $("profileModal").classList.remove("show");
});

$("startDmBtn").addEventListener("click", () => {
  if (!profileUser) return;
  $("profileModal").classList.remove("show");
  openDm(profileUser.username);
});

function openDm(username) {
  if (username.toLowerCase() === me.username.toLowerCase()) return;
  dmUser = username;
  $("dmTitle").textContent = username;
  $("dmAvatar").textContent = avatar(username);
  $("dmListPanel").classList.remove("show");
  $("dmWindow").classList.add("show");
  renderDm();
  $("dmInput").focus();
}

$("dmForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("dmInput").value.trim();
  if (!message || !dmUser) return;

  socket.emit("private message", { to: dmUser, message });
  addDm(dmUser, { from: me.username, message, mine: true });
  $("dmInput").value = "";
});

socket.on("private message", (data) => {
  addDm(data.from, { from: data.from, message: data.message, mine: false, time: data.time });
  showToast(`💬 ${data.from}: ${data.message}`);
});

function addDm(username, item) {
  if (!conversations.has(username)) conversations.set(username, []);
  conversations.get(username).push(item);
  renderDmList();
  if (dmUser === username) renderDm();
}

function renderDm() {
  $("dmMessages").innerHTML = "";
  (conversations.get(dmUser) || []).forEach((item) => {
    const message = document.createElement("div");
    message.className = "dm-message" + (item.mine ? " mine" : "");
    message.textContent = item.message;
    $("dmMessages").appendChild(message);
  });
  $("dmMessages").scrollTop = $("dmMessages").scrollHeight;
}

function renderDmList() {
  $("dmList").innerHTML = "";
  if (!conversations.size) {
    $("dmList").innerHTML = '<p style="padding:15px;color:#91a7c2">No conversations yet.</p>';
    return;
  }

  conversations.forEach((items, username) => {
    const row = document.createElement("div");
    row.className = "dm-list-item";
    const picture = document.createElement("span");
    picture.className = "avatar";
    picture.textContent = avatar(username);
    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = username;
    const preview = document.createElement("small");
    preview.textContent = items.at(-1)?.message || "";
    copy.append(title, document.createElement("br"), preview);
    row.append(picture, copy);
    row.addEventListener("click", () => openDm(username));
    $("dmList").appendChild(row);
  });
}

$("dmListBtn").addEventListener("click", () => {
  renderDmList();
  $("dmListPanel").classList.toggle("show");
});
$("closeDmListBtn").addEventListener("click", () => $("dmListPanel").classList.remove("show"));
$("closeDmBtn").addEventListener("click", () => $("dmWindow").classList.remove("show"));
$("dmBackBtn").addEventListener("click", () => {
  $("dmWindow").classList.remove("show");
  renderDmList();
  $("dmListPanel").classList.add("show");
});

function renderStaffUsers() {
  if (me.role !== "OWNER") return;
  $("staffUser").innerHTML = '<option value="">Select user</option>';
  onlineUsers
    .filter((user) => user.username.toLowerCase() !== me.username.toLowerCase())
    .forEach((user) => {
      const option = document.createElement("option");
      option.value = user.username;
      option.textContent = `${user.username} — ${user.role}`;
      $("staffUser").appendChild(option);
    });
}

$("updateRoleBtn").addEventListener("click", async () => {
  const username = $("staffUser").value;
  const role = $("staffRole").value;
  if (!username || !role) return alert("Select a user and role.");

  const response = await fetch("/api/staff/role", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ username, role })
  });

  const data = await response.json();
  alert(data.message);
});

socket.on("role updated", (data) => {
  showToast(`${data.username} is now ${data.role}`);
  if (data.username.toLowerCase() === me.username.toLowerCase()) refreshMe();
});

$("announcementBtn").addEventListener("click", () => {
  const message = $("announcementInput").value.trim();
  if (!message) return;
  socket.emit("announcement", message);
  $("announcementInput").value = "";
});

socket.on("announcement", (data) => showToast(`📢 ${data.message}`));

function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 3500);
}

function closeMobile() {
  $("roomsPanel").classList.remove("show");
  $("usersPanel").classList.remove("show");
  $("mobileOverlay").classList.remove("show");
}
$("menuBtn").addEventListener("click", () => {
  $("roomsPanel").classList.toggle("show");
  $("mobileOverlay").classList.toggle("show");
});
$("usersBtn").addEventListener("click", () => {
  $("usersPanel").classList.toggle("show");
  $("mobileOverlay").classList.toggle("show");
});
$("closeUsersBtn").addEventListener("click", closeMobile);
$("mobileOverlay").addEventListener("click", closeMobile);

$("logoutBtn").addEventListener("click", () => {
  localStorage.clear();
  location.replace("login.html");
});

socket.on("connect", () => {
  console.log("✅ TeenVerse chat connected");
});

socket.on("connect_error", (error) => {
  console.error("Socket connection error:", error);

  if (error.message === "AUTH_REQUIRED") {
    localStorage.clear();
    location.replace("login.html");
    return;
  }

  showToast("Could not connect to chat. Refresh the page.");
});

window.addEventListener("error", (event) => {
  console.error("TeenVerse page error:", event.error || event.message);
});

renderDmList();
