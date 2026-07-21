const form = document.getElementById("loginForm");
const message = document.getElementById("loginMessage");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.style.color = "#f8fafc";
  message.textContent = "Logging in...";

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: document.getElementById("username").value.trim(),
        password: document.getElementById("password").value
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Login failed.");

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("username", data.user.username);
    localStorage.setItem("role", data.user.role);

    location.href = "chat.html";
  } catch (error) {
    message.style.color = "#f87171";
    message.textContent = error.message;
  }
});
