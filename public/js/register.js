const form = document.getElementById("registerForm");
const message = document.getElementById("registerMessage");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.style.color = "#f8fafc";
  message.textContent = "Creating account...";

  try {

    const formData = new FormData();

    formData.append("username", document.getElementById("username").value.trim());
    formData.append("password", document.getElementById("password").value);
    formData.append("age", document.getElementById("age").value);
    formData.append("gender", document.getElementById("gender").value);
    formData.append("country", document.getElementById("country").value.trim());

    const avatar = document.getElementById("avatar").files[0];

    if (avatar) {
      formData.append("avatar", avatar);
    }

    const response = await fetch("/api/auth/register", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed.");
    }

    message.style.color = "#22c55e";
    message.textContent = `${data.message} Redirecting...`;

    setTimeout(() => {
      location.href = "login.html";
    }, 1000);

  } catch (error) {

    message.style.color = "#f87171";
    message.textContent = error.message;

  }
});