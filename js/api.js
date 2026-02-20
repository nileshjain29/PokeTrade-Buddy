/* ═══════════════════════════════════════════════════════════
   PokéTrade Buddy – Pokémon TCG API Client
   Uses the free pokemontcg.io API (no key required)
   ═══════════════════════════════════════════════════════════ */

const PokemonAPI = (() => {
  const BASE = "https://api.pokemontcg.io/v2";

  // Simple in-memory cache to avoid repeated API calls
  const _cache = new Map();
  const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  function _cacheKey(url) {
    return url;
  }

  async function _fetch(url) {
    const key = _cacheKey(url);
    const cached = _cache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return cached.data;
    }

    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`API error: ${resp.status} ${resp.statusText}`);
    }
    const data = await resp.json();
    _cache.set(key, { data, ts: Date.now() });
    return data;
  }

  /**
   * Search cards by name, with optional rarity filter.
   * Returns { data: [...cards], totalCount, page, pageSize }
   */
  async function searchCards(
    name,
    { rarity = "", page = 1, pageSize = 20 } = {},
  ) {
    let q = `name:"${name}*"`;
    if (rarity) {
      q += ` rarity:"${rarity}"`;
    }
    const url = `${BASE}/cards?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}&orderBy=-set.releaseDate`;
    return _fetch(url);
  }

  /**
   * Get a single card by its ID (e.g. "base1-4").
   */
  async function getCard(id) {
    const url = `${BASE}/cards/${id}`;
    const result = await _fetch(url);
    return result.data;
  }

  /**
   * Get the best market price for a card.
   * Tries: tcgplayer.prices (various sub-types) → cardmarket.prices.averageSellPrice
   * Returns a number (dollars) or null if no price data.
   */
  function getMarketPrice(card) {
    // TCGPlayer prices
    if (card.tcgplayer?.prices) {
      const priceTypes = [
        "holofoil",
        "1stEditionHolofoil",
        "reverseHolofoil",
        "normal",
        "1stEditionNormal",
        "unlimitedHolofoil",
        "1stEdition",
        "unlimited",
      ];
      for (const pt of priceTypes) {
        const p = card.tcgplayer.prices[pt];
        if (p) {
          // Prefer market, then mid, then low
          return p.market ?? p.mid ?? p.low ?? null;
        }
      }
    }
    // Cardmarket fallback
    if (card.cardmarket?.prices) {
      return card.cardmarket.prices.averageSellPrice ?? null;
    }
    return null;
  }

  /**
   * Get all available price tiers for a card.
   * Returns { low, mid, high, market } or null.
   */
  function getPriceTiers(card) {
    if (card.tcgplayer?.prices) {
      const priceTypes = [
        "holofoil",
        "1stEditionHolofoil",
        "reverseHolofoil",
        "normal",
        "1stEditionNormal",
        "unlimitedHolofoil",
        "1stEdition",
        "unlimited",
      ];
      for (const pt of priceTypes) {
        const p = card.tcgplayer.prices[pt];
        if (p) {
          return {
            low: p.low ?? null,
            mid: p.mid ?? null,
            high: p.high ?? null,
            market: p.market ?? null,
            source: "TCGPlayer",
            priceType: pt,
          };
        }
      }
    }
    if (card.cardmarket?.prices) {
      const cm = card.cardmarket.prices;
      return {
        low: cm.lowPrice ?? null,
        mid: cm.averageSellPrice ?? null,
        high: cm.trendPrice ?? null,
        market: cm.averageSellPrice ?? null,
        source: "Cardmarket",
        priceType: "average",
      };
    }
    return null;
  }

  /**
   * Compute a "rarity score" (1–6) for sort/comparison.
   */
  function rarityScore(rarity) {
    if (!rarity) return 1;
    const r = rarity.toLowerCase();
    if (r.includes("secret")) return 6;
    if (r.includes("ultra") || r.includes("illustration")) return 5;
    if (r.includes("holo") && r.includes("rare")) return 4;
    if (r.includes("rare")) return 3;
    if (r.includes("uncommon")) return 2;
    return 1; // common or unknown
  }

  /**
   * Human-friendly rarity label with emoji.
   */
  function rarityLabel(rarity) {
    if (!rarity) return "● Common";
    const score = rarityScore(rarity);
    const labels = {
      1: "● Common",
      2: "◆ Uncommon",
      3: "★ Rare",
      4: "★✨ Rare Holo",
      5: "🌟 Ultra Rare",
      6: "💎 Secret Rare",
    };
    return labels[score] || rarity;
  }

  /**
   * Get the card image URL (prefer small for lists, large for detail).
   */
  function imageUrl(card, size = "small") {
    if (card.images) {
      return size === "large"
        ? card.images.large || card.images.small
        : card.images.small || card.images.large;
    }
    return "";
  }

  /**
   * Format a dollar amount kid-friendly.
   */
  function formatPrice(price) {
    if (price == null) return "Unknown";
    if (price > 0 && price < 0.01) return "Less than $0.01";
    return "$" + price.toFixed(2);
  }

  return {
    searchCards,
    getCard,
    getMarketPrice,
    getPriceTiers,
    rarityScore,
    rarityLabel,
    imageUrl,
    formatPrice,
  };
})();
