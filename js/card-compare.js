/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Card Compare
   Side-by-side comparison of two Pokémon cards
   ═══════════════════════════════════════════════════════════ */

const CardCompare = (() => {
  // Selected cards for comparison
  const _slots = { 1: null, 2: null }; // card objects

  function getEmptySlot() {
    if (!_slots[1]) return 1;
    if (!_slots[2]) return 2;
    return null;
  }

  async function searchSlot(slot) {
    const input = document.getElementById(`compareInput${slot}`);
    const name = input.value.trim();
    if (!name) {
      App.toast("Type a name first!");
      return;
    }

    const resultsDiv = document.getElementById(`compareResults${slot}`);
    resultsDiv.innerHTML =
      '<div style="text-align:center;padding:0.5rem;">⏳ Searching...</div>';

    try {
      const data = await PokemonAPI.searchCards(name, { pageSize: 4 });
      const cards = data.data || [];
      if (!cards.length) {
        resultsDiv.innerHTML =
          '<div style="text-align:center;padding:0.5rem;font-size:0.8rem;color:#64748B;">No cards found 🤷</div>';
        return;
      }
      resultsDiv.innerHTML = cards
        .map((card) => {
          const img = PokemonAPI.imageUrl(card, "small");
          const price = PokemonAPI.getMarketPrice(card);
          return `
          <div class="compare-result-item" onclick="CardCompare.pickCard(${slot}, '${card.id}')">
            <img src="${img}" alt="${card.name}" loading="lazy">
            <div class="compare-result-info">
              <div class="compare-result-name">${card.name}</div>
              <div class="compare-result-meta">${card.set?.name || ""} · ${PokemonAPI.formatPrice(price)}</div>
            </div>
          </div>`;
        })
        .join("");
    } catch (err) {
      const isKeyError =
        err.message && err.message.includes("API_KEY_REQUIRED");
      const errDetail = err.message || String(err);
      resultsDiv.innerHTML = `<div style="padding:0.5rem;font-size:0.8rem;">${isKeyError ? "🔑 API key needed – go to Settings ⚙️" : "😕 Search failed"}<br><span style="font-size:0.65rem;color:#94A3B8;">${errDetail}</span></div>`;
    }
  }

  async function pickCard(slot, cardId) {
    const resultsDiv = document.getElementById(`compareResults${slot}`);
    const display = document.getElementById(`compareCard${slot}`);
    resultsDiv.innerHTML = "";

    display.innerHTML = '<div style="text-align:center;padding:1rem;">⏳</div>';

    try {
      const card = await PokemonAPI.getCard(cardId);
      _slots[slot] = card;
      _renderSlotCard(slot, card);
      _checkReady();
    } catch (err) {
      display.innerHTML =
        '<div style="font-size:0.8rem;">😕 Failed to load</div>';
    }
  }

  async function setCard(slot, cardId) {
    try {
      const card = await PokemonAPI.getCard(cardId);
      _slots[slot] = card;
      _renderSlotCard(slot, card);
      _checkReady();
    } catch (err) {
      console.error("Failed to set compare card:", err);
    }
  }

  function _renderSlotCard(slot, card) {
    const display = document.getElementById(`compareCard${slot}`);
    const img = PokemonAPI.imageUrl(card, "small");
    const price = PokemonAPI.getMarketPrice(card);
    display.innerHTML = `
      <img src="${img}" alt="${card.name}">
      <div class="card-mini-info">
        <div class="card-mini-price">${PokemonAPI.formatPrice(price)}</div>
        <div class="card-mini-rarity">${PokemonAPI.rarityLabel(card.rarity)}</div>
        <button style="margin-top:0.3rem;font-size:0.7rem;padding:0.2rem 0.5rem;border:1px solid #E2E8F0;
                       border-radius:6px;background:white;cursor:pointer;font-family:var(--font);"
                onclick="CardCompare.clearSlot(${slot})">✕ Remove</button>
      </div>`;
  }

  function clearSlot(slot) {
    _slots[slot] = null;
    document.getElementById(`compareCard${slot}`).innerHTML = "";
    document.getElementById(`compareResult`).classList.add("hidden");
    document.getElementById(`compareBtn`).classList.add("hidden");
  }

  function _checkReady() {
    const btn = document.getElementById("compareBtn");
    if (_slots[1] && _slots[2]) {
      btn.classList.remove("hidden");
    } else {
      btn.classList.add("hidden");
    }
  }

  function compare() {
    const card1 = _slots[1];
    const card2 = _slots[2];
    if (!card1 || !card2) {
      App.toast("Pick two cards first!");
      return;
    }

    const price1 = PokemonAPI.getMarketPrice(card1) ?? 0;
    const price2 = PokemonAPI.getMarketPrice(card2) ?? 0;
    const rarity1 = PokemonAPI.rarityScore(card1.rarity);
    const rarity2 = PokemonAPI.rarityScore(card2.rarity);
    const hp1 = parseInt(card1.hp) || 0;
    const hp2 = parseInt(card2.hp) || 0;

    // Winner determination
    let winnerName, winnerEmoji, verdict;
    const priceDiff = Math.abs(price1 - price2);
    const pricePercent =
      Math.max(price1, price2) > 0
        ? (priceDiff / Math.max(price1, price2)) * 100
        : 0;

    if (priceDiff < 0.5 && rarity1 === rarity2) {
      winnerEmoji = "🤝";
      winnerName = "These cards are about equal!";
      verdict = "Both cards have similar value and rarity. A fair swap!";
    } else if (price1 > price2) {
      winnerEmoji = "👈";
      winnerName = `${card1.name} is worth more!`;
      verdict = `${card1.name} is worth ${PokemonAPI.formatPrice(priceDiff)} more than ${card2.name}.`;
    } else {
      winnerEmoji = "👉";
      winnerName = `${card2.name} is worth more!`;
      verdict = `${card2.name} is worth ${PokemonAPI.formatPrice(priceDiff)} more than ${card1.name}.`;
    }

    const resultDiv = document.getElementById("compareResult");
    resultDiv.classList.remove("hidden");
    resultDiv.innerHTML = `
      <div class="compare-winner">${winnerEmoji} ${winnerName}</div>
      <p style="color:#64748B;font-size:0.85rem;">${verdict}</p>
      <div class="compare-breakdown">
        <div class="breakdown-item">
          <div class="breakdown-label">💰 ${card1.name}</div>
          <strong>${PokemonAPI.formatPrice(price1)}</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">💰 ${card2.name}</div>
          <strong>${PokemonAPI.formatPrice(price2)}</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">⭐ ${card1.name}</div>
          <strong>${PokemonAPI.rarityLabel(card1.rarity)}</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">⭐ ${card2.name}</div>
          <strong>${PokemonAPI.rarityLabel(card2.rarity)}</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">❤️ ${card1.name}</div>
          <strong>${hp1 || "—"} HP</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">❤️ ${card2.name}</div>
          <strong>${hp2 || "—"} HP</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">📦 ${card1.name}</div>
          <strong style="font-size:0.75rem;">${card1.set?.name || "?"}</strong>
        </div>
        <div class="breakdown-item">
          <div class="breakdown-label">📦 ${card2.name}</div>
          <strong style="font-size:0.75rem;">${card2.set?.name || "?"}</strong>
        </div>
      </div>
    `;
  }

  // Enter key support
  document.addEventListener("DOMContentLoaded", () => {
    [1, 2].forEach((slot) => {
      const input = document.getElementById(`compareInput${slot}`);
      if (input) {
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") searchSlot(slot);
        });
      }
    });
  });

  return { searchSlot, pickCard, setCard, clearSlot, getEmptySlot, compare };
})();
