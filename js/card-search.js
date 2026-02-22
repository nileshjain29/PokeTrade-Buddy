/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Card Search & Detail
   ═══════════════════════════════════════════════════════════ */

const CardSearch = (() => {
  let _lastQuery = "";

  async function search() {
    const input = document.getElementById("searchInput");
    const rarity = document.getElementById("searchRarity").value;
    const name = input.value.trim();
    if (!name) {
      App.toast("Type a Pokémon name first! 🎴");
      input.focus();
      return;
    }

    _lastQuery = name;
    const results = document.getElementById("searchResults");
    results.innerHTML = _skeletons(8);

    try {
      const data = await PokemonAPI.searchCards(name, { rarity });
      _renderResults(data.data || []);
    } catch (err) {
      console.error("Search error:", err);
      const isKeyError =
        err.message && err.message.includes("API_KEY_REQUIRED");
      const errDetail = err.message || String(err);
      results.innerHTML = `
        <div class="search-empty">
          <div class="empty-icon">${isKeyError ? "🔑" : "😕"}</div>
          <p>${isKeyError ? "API Key Required" : "Oops! Something went wrong."}</p>
          <p class="hint">${isKeyError ? 'Go to <strong>Settings ⚙️</strong> and add your free API key from <a href="https://dev.pokemontcg.io/" target="_blank">dev.pokemontcg.io</a>' : "Check your internet and try again."}</p>
          <p class="hint" style="font-size:0.7rem;color:#94A3B8;margin-top:0.5rem;">Error: ${errDetail}</p>
        </div>`;
    }
  }

  function _renderResults(cards) {
    const results = document.getElementById("searchResults");
    if (!cards.length) {
      results.innerHTML = `
        <div class="search-empty">
          <div class="empty-icon">🤷</div>
          <p>No cards found for "${_lastQuery}"</p>
          <p class="hint">Try a different name or remove the rarity filter</p>
        </div>`;
      return;
    }

    results.innerHTML = cards
      .map((card) => {
        const price = PokemonAPI.getMarketPrice(card);
        const img = PokemonAPI.imageUrl(card, "small");
        return `
        <div class="card-thumb" onclick="CardSearch.showDetail('${card.id}')">
          <img src="${img}" alt="${card.name}" loading="lazy"
               onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 250 350%22><rect fill=%22%23F1F5F9%22 width=%22250%22 height=%22350%22/><text x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 font-size=%2240%22>🎴</text></svg>'">
          <div class="card-thumb-name">${card.name}</div>
          <div class="card-thumb-price">${PokemonAPI.formatPrice(price)}</div>
          <div class="card-thumb-rarity">${PokemonAPI.rarityLabel(card.rarity)}</div>
        </div>`;
      })
      .join("");
  }

  function _skeletons(n) {
    return Array(n)
      .fill(
        `
      <div class="card-skeleton">
        <div class="skeleton-img"></div>
        <div class="skeleton-text"></div>
      </div>`,
      )
      .join("");
  }

  async function showDetail(cardId, { from = "search" } = {}) {
    App.navigate("detail");
    App._detailFrom = from;

    const container = document.getElementById("cardDetail");
    container.innerHTML =
      '<div style="text-align:center;padding:3rem;font-size:2rem;">⏳ Loading...</div>';

    try {
      const card = await PokemonAPI.getCard(cardId);
      _renderDetail(card);
    } catch (err) {
      console.error("Detail error:", err);
      container.innerHTML =
        '<div style="text-align:center;padding:3rem;">😕 Could not load card details.</div>';
    }
  }

  function _renderDetail(card) {
    const container = document.getElementById("cardDetail");
    const img = PokemonAPI.imageUrl(card, "large");
    const price = PokemonAPI.getMarketPrice(card);
    const tiers = PokemonAPI.getPriceTiers(card);
    const score = PokemonAPI.rarityScore(card.rarity);

    // Worth tier
    let worthLabel, worthColor, meterClass, meterWidth;
    if (price == null) {
      worthLabel = "❓ Unknown Value";
      meterClass = "meter-low";
      meterWidth = 10;
    } else if (price < 1) {
      worthLabel = "📦 Budget Card";
      worthColor = "#22C55E";
      meterClass = "meter-low";
      meterWidth = 15;
    } else if (price < 5) {
      worthLabel = "👍 Nice Card!";
      worthColor = "#22C55E";
      meterClass = "meter-low";
      meterWidth = 30;
    } else if (price < 20) {
      worthLabel = "⭐ Valuable Card!";
      worthColor = "#F59E0B";
      meterClass = "meter-mid";
      meterWidth = 55;
    } else if (price < 100) {
      worthLabel = "🌟 Super Valuable!";
      worthColor = "#EF4444";
      meterClass = "meter-high";
      meterWidth = 80;
    } else {
      worthLabel = "💎 MEGA VALUABLE!";
      worthColor = "#7C3AED";
      meterClass = "meter-ultra";
      meterWidth = 100;
    }

    // Types
    const types = (card.types || []).join(", ") || "Unknown";

    // Set info
    const setName = card.set?.name || "Unknown Set";
    const setNumber = card.number ? `#${card.number}` : "";
    const setTotal = card.set?.total ? `/ ${card.set.total}` : "";

    // Attacks
    let attacksHtml = "";
    if (card.attacks?.length) {
      attacksHtml = `
        <div class="detail-stats" style="margin-top:1rem;">
          <h3>⚔️ Attacks</h3>
          ${card.attacks
            .map(
              (a) => `
            <div class="stat-row">
              <span class="stat-label">${a.name} ${a.cost ? `(${a.cost.join(", ")})` : ""}</span>
              <span class="stat-value">${a.damage || "—"}</span>
            </div>
            ${a.text ? `<div style="font-size:0.75rem;color:#64748B;padding:0 0 0.3rem;">${a.text}</div>` : ""}
          `,
            )
            .join("")}
        </div>`;
    }

    // Weaknesses / Resistances
    let wrHtml = "";
    const weaknesses = (card.weaknesses || [])
      .map((w) => `${w.type} ${w.value}`)
      .join(", ");
    const resistances = (card.resistances || [])
      .map((r) => `${r.type} ${r.value}`)
      .join(", ");
    if (weaknesses || resistances) {
      wrHtml = `
        <div class="detail-stats" style="margin-top:1rem;">
          <h3>🛡️ Battle Info</h3>
          ${weaknesses ? `<div class="stat-row"><span class="stat-label">Weakness</span><span class="stat-value">${weaknesses}</span></div>` : ""}
          ${resistances ? `<div class="stat-row"><span class="stat-label">Resistance</span><span class="stat-value">${resistances}</span></div>` : ""}
          ${card.retreatCost ? `<div class="stat-row"><span class="stat-label">Retreat Cost</span><span class="stat-value">${card.retreatCost.length} ⚡</span></div>` : ""}
        </div>`;
    }

    document.getElementById("detailTitle").textContent = card.name;

    container.innerHTML = `
      <div class="detail-layout">
        <div class="detail-image">
          <img src="${img}" alt="${card.name}">
        </div>
        <div class="detail-info">
          <div class="detail-name">${card.name}</div>
          <div class="detail-set">${setName} ${setNumber} ${setTotal}</div>
          <div class="detail-badges">
            <span class="badge badge-rarity">${PokemonAPI.rarityLabel(card.rarity)}</span>
            <span class="badge badge-type">${types}</span>
            ${card.hp ? `<span class="badge badge-hp">HP ${card.hp}</span>` : ""}
          </div>

          <!-- Price Box -->
          ${
            tiers
              ? `
          <div class="price-box">
            <h3>💰 Card Prices ${tiers.source ? `(${tiers.source})` : ""}</h3>
            <div class="price-grid">
              <div class="price-item">
                <div class="price-label">Low</div>
                <div class="price-value">${PokemonAPI.formatPrice(tiers.low)}</div>
              </div>
              <div class="price-item">
                <div class="price-label">Market</div>
                <div class="price-value">${PokemonAPI.formatPrice(tiers.market)}</div>
              </div>
              <div class="price-item">
                <div class="price-label">Mid</div>
                <div class="price-value">${PokemonAPI.formatPrice(tiers.mid)}</div>
              </div>
              <div class="price-item">
                <div class="price-label">High</div>
                <div class="price-value">${PokemonAPI.formatPrice(tiers.high)}</div>
              </div>
            </div>
          </div>`
              : `
          <div class="price-box">
            <h3>💰 Price</h3>
            <p style="text-align:center;font-size:0.85rem;color:#64748B;">No price data available for this card.</p>
          </div>`
          }

          <!-- Worth Meter -->
          <div class="worth-meter">
            <h3>📊 How Valuable Is This Card?</h3>
            <div class="meter-bar">
              <div class="meter-fill ${meterClass}" style="width:${meterWidth}%"></div>
            </div>
            <div class="worth-label" ${worthColor ? `style="color:${worthColor}"` : ""}>${worthLabel}</div>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="detail-stats">
        <h3>📋 Card Info</h3>
        <div class="stat-row"><span class="stat-label">Set</span><span class="stat-value">${setName}</span></div>
        <div class="stat-row"><span class="stat-label">Number</span><span class="stat-value">${setNumber} ${setTotal}</span></div>
        <div class="stat-row"><span class="stat-label">Rarity</span><span class="stat-value">${card.rarity || "Unknown"}</span></div>
        <div class="stat-row"><span class="stat-label">Artist</span><span class="stat-value">${card.artist || "Unknown"}</span></div>
        ${card.evolvesFrom ? `<div class="stat-row"><span class="stat-label">Evolves From</span><span class="stat-value">${card.evolvesFrom}</span></div>` : ""}
        ${card.supertype ? `<div class="stat-row"><span class="stat-label">Supertype</span><span class="stat-value">${card.supertype}</span></div>` : ""}
      </div>

      ${attacksHtml}
      ${wrHtml}

      <!-- Actions -->
      <div class="detail-actions">
        <button class="detail-action-btn btn-compare" onclick="CardSearch.addToCompare('${card.id}')">
          ⚖️ Compare
        </button>
        <button class="detail-action-btn btn-trade" onclick="CardSearch.addToTrade('${card.id}')">
          🔄 Add to Trade
        </button>
      </div>
    `;
  }

  function addToCompare(cardId) {
    // Store the card ID and go to compare page
    const slot = CardCompare.getEmptySlot();
    if (slot) {
      CardCompare.setCard(slot, cardId);
      App.navigate("compare");
    } else {
      App.toast("Both compare slots are full! Clear one first.");
    }
  }

  function addToTrade(cardId) {
    TradeEval.addCardById("your", cardId);
    App.navigate("trade");
    App.toast("Card added to your side! 🎴");
  }

  // Allow pressing Enter to search
  document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("searchInput");
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") search();
      });
    }
  });

  return { search, showDetail, addToCompare, addToTrade };
})();
