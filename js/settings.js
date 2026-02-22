/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Settings (API key management)
   ═══════════════════════════════════════════════════════════ */

const Settings = (() => {
  function init() {
    const input = document.getElementById("apiKeyInput");
    if (!input) return;

    // Pre-fill with existing key (masked)
    const existing = PokemonAPI.getApiKey();
    if (existing) {
      input.value = existing;
      _showStatus("✅ API key is set", "success");
    }
  }

  function saveKey() {
    const input = document.getElementById("apiKeyInput");
    const key = input.value.trim();
    if (!key) {
      _showStatus("⚠️ Please enter an API key", "warn");
      return;
    }
    PokemonAPI.setApiKey(key);
    _showStatus("✅ API key saved! Try searching for cards now.", "success");
    App.toast("API key saved! 🔑");
  }

  function toggleKeyVisibility() {
    const input = document.getElementById("apiKeyInput");
    input.type = input.type === "password" ? "text" : "password";
  }

  function _showStatus(message, type) {
    const el = document.getElementById("apiKeyStatus");
    el.innerHTML = message;
    el.className = "settings-status";
    if (type) el.classList.add(`status-${type}`);
  }

  document.addEventListener("DOMContentLoaded", init);

  return { saveKey, toggleKeyVisibility };
})();
