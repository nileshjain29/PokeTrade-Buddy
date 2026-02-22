/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Trade Evaluator
   Multi-card trade fairness checker
   ═══════════════════════════════════════════════════════════ */

const TradeEval = (() => {
  // Cards on each side: { card, price }
  const _sides = { your: [], their: [] };

  async function searchSide(side) {
    const input = document.getElementById(
      side === "your" ? "tradeInputYour" : "tradeInputTheir",
    );
    const name = input.value.trim();
    if (!name) {
      App.toast("Type a card name first!");
      return;
    }

    const resultsDiv = document.getElementById(
      side === "your" ? "tradeSearchYour" : "tradeSearchTheir",
    );
    resultsDiv.innerHTML =
      '<div style="text-align:center;padding:0.3rem;font-size:0.8rem;">⏳ Searching...</div>';

    try {
      const data = await PokemonAPI.searchCards(name, { pageSize: 6 });
      const cards = data.data || [];
      if (!cards.length) {
        resultsDiv.innerHTML =
          '<div style="text-align:center;padding:0.3rem;font-size:0.75rem;color:#64748B;">No cards found 🤷</div>';
        return;
      }
      resultsDiv.innerHTML = cards
        .map((card) => {
          const img = PokemonAPI.imageUrl(card, "small");
          const price = PokemonAPI.getMarketPrice(card);
          return `
          <div class="compare-result-item" onclick="TradeEval.addCard('${side}', '${card.id}')">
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
      resultsDiv.innerHTML = `<div style="padding:0.3rem;font-size:0.75rem;">${isKeyError ? "🔑 API key needed – go to Settings ⚙️" : "😕 Search failed"}</div>`;
    }
  }

  async function addCard(side, cardId) {
    // Clear search results
    const resultsDiv = document.getElementById(
      side === "your" ? "tradeSearchYour" : "tradeSearchTheir",
    );
    const input = document.getElementById(
      side === "your" ? "tradeInputYour" : "tradeInputTheir",
    );
    resultsDiv.innerHTML = "";
    input.value = "";

    try {
      const card = await PokemonAPI.getCard(cardId);
      const price = PokemonAPI.getMarketPrice(card) ?? 0;
      _sides[side].push({ card, price });
      _renderSide(side);
      _hideVerdict();
    } catch (err) {
      App.toast("Could not add card 😕");
    }
  }

  async function addCardById(side, cardId) {
    try {
      const card = await PokemonAPI.getCard(cardId);
      const price = PokemonAPI.getMarketPrice(card) ?? 0;
      _sides[side].push({ card, price });
      _renderSide(side);
    } catch (err) {
      App.toast("Could not add card 😕");
    }
  }

  function removeCard(side, index) {
    _sides[side].splice(index, 1);
    _renderSide(side);
    _hideVerdict();
  }

  function _renderSide(side) {
    const listDiv = document.getElementById(
      side === "your" ? "tradeCardsYour" : "tradeCardsTheir",
    );
    const totalDiv = document.getElementById(
      side === "your" ? "tradeTotalYour" : "tradeTotalTheir",
    );
    const cards = _sides[side];

    if (!cards.length) {
      listDiv.innerHTML =
        '<div style="text-align:center;padding:1rem;color:#94A3B8;font-size:0.8rem;">No cards yet</div>';
      totalDiv.textContent = "Total: $0.00";
      return;
    }

    listDiv.innerHTML = cards
      .map((item, i) => {
        const img = PokemonAPI.imageUrl(item.card, "small");
        return `
        <div class="trade-card-item">
          <img src="${img}" alt="${item.card.name}">
          <div class="trade-card-item-info">
            <div class="trade-card-item-name">${item.card.name}</div>
            <div class="trade-card-item-price">${PokemonAPI.formatPrice(item.price)}</div>
          </div>
          <button class="trade-card-remove" onclick="TradeEval.removeCard('${side}', ${i})">✕</button>
        </div>`;
      })
      .join("");

    const total = cards.reduce((sum, item) => sum + item.price, 0);
    totalDiv.textContent = `Total: ${PokemonAPI.formatPrice(total)}`;
  }

  function _hideVerdict() {
    document.getElementById("tradeVerdict").classList.add("hidden");
  }

  function evaluate() {
    const yours = _sides.your;
    const theirs = _sides.their;

    if (!yours.length && !theirs.length) {
      App.toast("Add some cards to both sides first! 🎴");
      return;
    }
    if (!yours.length) {
      App.toast("Add your cards first! 🙋");
      return;
    }
    if (!theirs.length) {
      App.toast("Add their cards too! 🤝");
      return;
    }

    const yourTotal = yours.reduce((s, i) => s + i.price, 0);
    const theirTotal = theirs.reduce((s, i) => s + i.price, 0);
    const diff = theirTotal - yourTotal;
    const absDiff = Math.abs(diff);
    const avgTotal = (yourTotal + theirTotal) / 2;
    const percentDiff = avgTotal > 0 ? (absDiff / avgTotal) * 100 : 0;

    // Rarity comparison
    const yourMaxRarity = Math.max(
      ...yours.map((i) => PokemonAPI.rarityScore(i.card.rarity)),
    );
    const theirMaxRarity = Math.max(
      ...theirs.map((i) => PokemonAPI.rarityScore(i.card.rarity)),
    );

    let icon, title, text, cssClass;

    if (percentDiff < 15) {
      // Fair trade
      icon = "✅";
      title = "Great Trade!";
      text =
        "This trade looks super fair! Both sides are getting about the same value. Go for it! 🎉";
      cssClass = "verdict-great";
    } else if (percentDiff < 35) {
      // Slightly uneven
      if (diff > 0) {
        icon = "😊";
        title = "Good Deal for You!";
        text = `You're getting a little more value here! Their cards are worth about ${PokemonAPI.formatPrice(absDiff)} more.`;
        cssClass = "verdict-great";
      } else {
        icon = "🤔";
        title = "Hmm, Not Quite Fair";
        text = `Your cards are worth a bit more (about ${PokemonAPI.formatPrice(absDiff)} more). Maybe ask for a little extra?`;
        cssClass = "verdict-fair";
      }
    } else if (percentDiff < 60) {
      // Noticeably uneven
      if (diff > 0) {
        icon = "🎉";
        title = "Really Good for You!";
        text = `Wow! You're getting ${PokemonAPI.formatPrice(absDiff)} more in value. That's a great deal!`;
        cssClass = "verdict-great";
      } else {
        icon = "⚠️";
        title = "Watch Out!";
        text = `Your cards are worth about ${PokemonAPI.formatPrice(absDiff)} more. This trade isn't very fair for you!`;
        cssClass = "verdict-fair";
      }
    } else {
      // Very uneven
      if (diff > 0) {
        icon = "🏆";
        title = "Amazing Deal!";
        text = `Incredible! You're getting ${PokemonAPI.formatPrice(absDiff)} more value! Are they sure about this?`;
        cssClass = "verdict-great";
      } else {
        icon = "🚫";
        title = "Don't Do This Trade!";
        text = `Your cards are worth ${PokemonAPI.formatPrice(absDiff)} more! This trade is NOT fair for you.`;
        cssClass = "verdict-bad";
      }
    }

    // Extra rarity warning
    let rarityNote = "";
    if (yourMaxRarity >= 5 && theirMaxRarity <= 3) {
      rarityNote = `<br><br>⚠️ <strong>Rarity Warning:</strong> You're trading a very rare card for less rare ones! Rare cards are harder to find again.`;
    }

    // Unknown price warning
    const yourUnknown = yours.filter(
      (i) => PokemonAPI.getMarketPrice(i.card) == null,
    ).length;
    const theirUnknown = theirs.filter(
      (i) => PokemonAPI.getMarketPrice(i.card) == null,
    ).length;
    let priceWarning = "";
    if (yourUnknown > 0 || theirUnknown > 0) {
      const parts = [];
      if (yourUnknown > 0)
        parts.push(`${yourUnknown} of your card${yourUnknown > 1 ? "s" : ""}`);
      if (theirUnknown > 0)
        parts.push(
          `${theirUnknown} of their card${theirUnknown > 1 ? "s" : ""}`,
        );
      priceWarning = `<br><br>❓ <strong>Price Warning:</strong> ${parts.join(" and ")} had no price data and counted as $0.00. The real value might be different!`;
    }

    const verdictDiv = document.getElementById("tradeVerdict");
    verdictDiv.classList.remove("hidden");
    verdictDiv.className = `trade-verdict ${cssClass}`;
    verdictDiv.innerHTML = `
      <div class="verdict-icon">${icon}</div>
      <div class="verdict-title">${title}</div>
      <div class="verdict-text">${text}${rarityNote}${priceWarning}</div>
      <div class="verdict-diff">
        🙋 Your cards: <strong>${PokemonAPI.formatPrice(yourTotal)}</strong> &nbsp;&nbsp;
        🤝 Their cards: <strong>${PokemonAPI.formatPrice(theirTotal)}</strong>
      </div>
    `;

    // Scroll to verdict
    verdictDiv.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Enter key support
  document.addEventListener("DOMContentLoaded", () => {
    ["your", "their"].forEach((side) => {
      const input = document.getElementById(
        side === "your" ? "tradeInputYour" : "tradeInputTheir",
      );
      if (input) {
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") searchSide(side);
        });
      }
    });
  });

  return { searchSide, addCard, addCardById, removeCard, evaluate };
})();
