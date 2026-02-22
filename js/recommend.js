/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Trade Recommendations / Tips
   Quick lookup and trading advice for kids
   ═══════════════════════════════════════════════════════════ */

const Recommend = (() => {
  async function search() {
    const input = document.getElementById("tipSearchInput");
    const name = input.value.trim();
    if (!name) {
      App.toast("Type a card name! 🎴");
      return;
    }

    const results = document.getElementById("tipResults");
    results.innerHTML =
      '<div style="text-align:center;padding:1rem;">⏳ Looking up cards...</div>';

    try {
      const data = await PokemonAPI.searchCards(name, { pageSize: 6 });
      const cards = data.data || [];
      if (!cards.length) {
        results.innerHTML =
          '<div style="text-align:center;padding:1rem;color:#64748B;">No cards found 🤷</div>';
        return;
      }

      results.innerHTML = cards
        .map((card) => {
          const img = PokemonAPI.imageUrl(card, "small");
          const price = PokemonAPI.getMarketPrice(card);
          const advice = _getAdvice(card, price);

          return `
          <div class="tip-card-result" onclick="CardSearch.showDetail('${card.id}', {from:'recommend'})">
            <img src="${img}" alt="${card.name}" loading="lazy">
            <div class="tip-card-info">
              <h4>${card.name}</h4>
              <div style="font-size:0.75rem;color:#64748B;">${card.set?.name || ""} · ${PokemonAPI.rarityLabel(card.rarity)}</div>
              <div class="tip-price">${PokemonAPI.formatPrice(price)}</div>
              <span class="tip-verdict ${advice.css}">${advice.label}</span>
              <div style="font-size:0.72rem;color:#64748B;margin-top:0.3rem;">${advice.tip}</div>
            </div>
          </div>`;
        })
        .join("");
    } catch (err) {
      const isKeyError =
        err.message && err.message.includes("API_KEY_REQUIRED");
      results.innerHTML = isKeyError
        ? '<div style="text-align:center;padding:1rem;">🔑 API key needed – go to <strong>Settings ⚙️</strong></div>'
        : '<div style="text-align:center;padding:1rem;">😕 Something went wrong. Try again!</div>';
    }
  }

  function _getAdvice(card, price) {
    const rarity = PokemonAPI.rarityScore(card.rarity);

    // High-value card
    if (price != null && price >= 20) {
      return {
        label: "💎 Super Valuable – Hold!",
        css: "tip-valuable",
        tip: "This card is worth a lot! Don't trade it unless you get something amazing back.",
      };
    }
    if (price != null && price >= 5) {
      return {
        label: "⭐ Valuable – Trade Carefully",
        css: "tip-valuable",
        tip: "This is a good card! Make sure you get fair value if you trade it.",
      };
    }
    if (rarity >= 5) {
      return {
        label: "🌟 Rare – Keep It!",
        css: "tip-valuable",
        tip: "Even without a high price, ultra rare cards are special. Think hard before trading!",
      };
    }
    if (rarity >= 4) {
      return {
        label: "✨ Nice Card – Fair Trade OK",
        css: "tip-hold",
        tip: "A solid holo card! Good to trade for another holo or rare of similar value.",
      };
    }
    if (price != null && price >= 1) {
      return {
        label: "👍 Decent – Open to Trade",
        css: "tip-tradeable",
        tip: "A nice card with some value. Good for trading with friends!",
      };
    }
    // Common / low value
    return {
      label: "📦 Common – Great for Trading!",
      css: "tip-tradeable",
      tip: "Common cards are perfect for trading! Swap them for cards you need.",
    };
  }

  // Enter key support
  document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("tipSearchInput");
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") search();
      });
    }
  });

  return { search };
})();
