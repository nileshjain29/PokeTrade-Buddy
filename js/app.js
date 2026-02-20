/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Main App Controller
   Navigation, splash screen, utilities
   ═══════════════════════════════════════════════════════════ */

const App = (() => {
  let _currentPage = "home";
  let _detailFrom = "search"; // where the detail page was opened from
  let _history = [];

  function init() {
    // Dismiss splash after a short delay
    setTimeout(() => {
      const splash = document.getElementById("splash");
      splash.classList.add("fade-out");
      setTimeout(() => {
        splash.remove();
        document.getElementById("app").classList.remove("hidden");
      }, 500);
    }, 1200);

    // Register service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  function navigate(page) {
    if (page === _currentPage) return;

    _history.push(_currentPage);

    // Hide all pages
    document
      .querySelectorAll(".page")
      .forEach((p) => p.classList.remove("active"));

    // Show target page
    const target = document.getElementById(`page-${page}`);
    if (target) {
      target.classList.add("active");
    }
    _currentPage = page;

    // Update nav buttons
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === page);
    });

    // Scroll to top
    document.querySelector(".pages").scrollTop = 0;
  }

  function goBack() {
    if (_history.length) {
      const prev = _history.pop();
      // Navigate without pushing to history
      document
        .querySelectorAll(".page")
        .forEach((p) => p.classList.remove("active"));
      const target = document.getElementById(`page-${prev}`);
      if (target) target.classList.add("active");
      _currentPage = prev;
      document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.page === prev);
      });
      document.querySelector(".pages").scrollTop = 0;
    } else {
      navigate("home");
    }
  }

  function toast(message, duration = 2500) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(el._timeout);
    el._timeout = setTimeout(() => {
      el.classList.add("hidden");
    }, duration);
  }

  function closePicker() {
    document.getElementById("cardPickerOverlay").classList.add("hidden");
  }

  // Expose _detailFrom for card-search.js
  const proxy = {
    get _detailFrom() {
      return _detailFrom;
    },
    set _detailFrom(v) {
      _detailFrom = v;
    },
  };

  // Boot!
  document.addEventListener("DOMContentLoaded", init);

  return {
    navigate,
    goBack,
    toast,
    closePicker,
    get _detailFrom() {
      return _detailFrom;
    },
    set _detailFrom(v) {
      _detailFrom = v;
    },
  };
})();
