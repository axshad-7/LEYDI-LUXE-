(() => {
  const client = window.supabaseClient;

  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const loginForm = document.getElementById("loginForm");
  const loginMessage = document.getElementById("loginMessage");
  const loginButton = document.getElementById("loginButton");
  const logoutButton = document.getElementById("logoutButton");
  const adminRole = document.getElementById("adminRole");
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");

  async function checkAdminAccess(user) {
    const { data, error } = await client
      .from("team_members")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      await client.auth.signOut();
      throw new Error("You are not authorized to access this dashboard.");
    }

    loginSection.hidden = true;
    dashboardSection.hidden = false;
    adminRole.textContent = "Account role: " + data.role;
  }
  forgotPasswordLink.addEventListener("click", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    if (!email) {
      loginMessage.textContent = "Please enter your email address first.";
      return;
    }

    loginMessage.textContent = "Sending recovery email...";

    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: "https://leydiluxe.netlify.app/admin/reset-password.html",
      });

      if (error) throw error;

      loginMessage.textContent =
        "Password recovery email sent. Check your inbox.";
    } catch (error) {
      loginMessage.textContent = error.message;
    }
  });
  function showLogin() {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!client) {
      loginMessage.textContent = "Supabase connection not found.";
      return;
    }

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      await checkAdminAccess(data.user);
    } catch (error) {
      loginMessage.textContent = error.message;
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  });

  logoutButton.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    showLogin();
  });

  async function initializeAdmin() {
    if (!client) {
      loginMessage.textContent = "Supabase connection not found.";
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      loginMessage.textContent = error.message;
      return;
    }

    if (data.session) {
      try {
        await checkAdminAccess(data.session.user);
      } catch (error) {
        showLogin();
        loginMessage.textContent = error.message;
      }
    }
  }

  initializeAdmin();
})();
