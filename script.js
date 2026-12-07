const yearNodes = document.querySelectorAll("[data-year]");
yearNodes.forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});

const heroVideo = document.querySelector(".hero-video");
if (heroVideo instanceof HTMLVideoElement) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncHeroPlayback = () => {
    if (prefersReducedMotion.matches) {
      heroVideo.pause();
      return;
    }
    heroVideo.play().catch(() => {});
  };
  syncHeroPlayback();
  prefersReducedMotion.addEventListener("change", syncHeroPlayback);
}

const header = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

const onScroll = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 8);
};

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

if (menuToggle && primaryNav) {
  const menuLabels = {
    en: ["Open menu", "Close menu"],
    ko: ["메뉴 열기", "메뉴 닫기"],
    zh: ["打开菜单", "关闭菜单"],
  }[document.documentElement.lang.slice(0, 2)] || ["メニューを開く", "メニューを閉じる"];

  menuToggle.addEventListener("click", () => {
    const open = primaryNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    menuToggle.setAttribute("aria-label", menuLabels[open ? 1 : 0]);
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      primaryNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", menuLabels[0]);
    });
  });
}

const revealNodes = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
  );
  revealNodes.forEach((node) => observer.observe(node));
} else {
  revealNodes.forEach((node) => node.classList.add("is-visible"));
}

const track = document.querySelector("[data-hero-track]");
const slides = track ? Array.from(track.querySelectorAll(".hero-slide")) : [];
const prevBtn = document.querySelector("[data-hero-prev]");
const nextBtn = document.querySelector("[data-hero-next]");
const dotsWrap = document.querySelector("[data-hero-dots]");

if (slides.length > 0) {
  let index = slides.findIndex((slide) => slide.classList.contains("is-active"));
  if (index < 0) index = 0;
  let timerId = null;

  const dots = slides.map((_, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `スライド ${i + 1}`);
    button.addEventListener("click", () => goTo(i));
    dotsWrap?.appendChild(button);
    return button;
  });

  const render = () => {
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === index);
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
    });
  };

  const goTo = (nextIndex) => {
    index = (nextIndex + slides.length) % slides.length;
    render();
    restart();
  };

  const restart = () => {
    if (timerId) window.clearInterval(timerId);
    timerId = window.setInterval(() => goTo(index + 1), 6500);
  };

  prevBtn?.addEventListener("click", () => goTo(index - 1));
  nextBtn?.addEventListener("click", () => goTo(index + 1));

  track?.addEventListener("mouseenter", () => {
    if (timerId) window.clearInterval(timerId);
  });
  track?.addEventListener("mouseleave", restart);

  render();
  restart();
}

// Shopify Buy Button: "カートに入れる" on each size card and the header cart.
// Settings live in shopify-config.js; nothing changes on the page until they are filled in.
(() => {
  const config = window.NEKOMANEKI_SHOPIFY || {};

  if (config.accountUrl) {
    document.querySelectorAll("[data-account-link]").forEach((link) => {
      link.setAttribute("href", config.accountUrl);
    });
  }

  // The cart lives on pages that show the size cards; other pages keep linking to them.
  if (!config.domain || !config.storefrontAccessToken) return;
  if (!document.querySelector("[data-shopify-product]")) return;

  const slots = Array.from(document.querySelectorAll("[data-shopify-product]")).filter(
    (slot) => config.products && config.products[slot.dataset.shopifyProduct]
  );
  const cartToggles = document.querySelectorAll("[data-cart-toggle]");
  const cartCounts = document.querySelectorAll("[data-cart-count]");
  const SDK_URL = "https://sdks.shopifycdn.com/buy-button/latest/buy-button-storefront.min.js";

  const loadSdk = () =>
    new Promise((resolve, reject) => {
      if (window.ShopifyBuy && window.ShopifyBuy.UI) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.async = true;
      script.src = SDK_URL;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });

  const cartText = {
    title: "カート",
    total: "小計",
    empty: "カートは空です",
    notice: "送料無料。税込価格です。",
    button: "ご購入手続きへ",
  };

  loadSdk()
    .then(() => {
      const client = window.ShopifyBuy.buildClient({
        domain: config.domain,
        storefrontAccessToken: config.storefrontAccessToken,
      });
      return window.ShopifyBuy.UI.onReady(client);
    })
    .then((ui) => {
      const updateCount = () => {
        const cart = ui.components.cart[0];
        const items = (cart && cart.model && cart.model.lineItems) || [];
        const count = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
        cartCounts.forEach((node) => {
          node.textContent = String(count);
          node.hidden = count === 0;
        });
      };

      const options = {
        product: {
          iframe: false,
          contents: { img: false, title: false, price: false, options: false },
          text: { button: "カートに入れる", outOfStock: "売り切れ", unavailable: "販売準備中" },
          styles: {
            button: {
              "font-family": "Shippori Mincho, serif",
              "font-size": "14px",
              "letter-spacing": "0.12em",
              "background-color": "#a86f6f",
              ":hover": { "background-color": "#8f5c5c" },
              ":focus": { "background-color": "#8f5c5c" },
              "border-radius": "999px",
              "padding-left": "28px",
              "padding-right": "28px",
            },
          },
          events: { afterAddVariantToCart: () => setTimeout(updateCount, 300) },
        },
        cart: {
          text: cartText,
          contents: { note: false },
          popup: false,
          events: { afterInit: updateCount, updateItemQuantity: () => setTimeout(updateCount, 300) },
          styles: {
            button: {
              "background-color": "#a86f6f",
              ":hover": { "background-color": "#8f5c5c" },
              ":focus": { "background-color": "#8f5c5c" },
            },
          },
        },
        toggle: { styles: { toggle: { display: "none" } } },
      };

      slots.forEach((slot) => {
        slot.innerHTML = "";
        ui.createComponent("product", {
          id: config.products[slot.dataset.shopifyProduct],
          node: slot,
          moneyFormat: "%C2%A5%7B%7Bamount_no_decimals%7D%7D",
          options,
        });
      });

      cartToggles.forEach((toggle) => {
        toggle.setAttribute("href", "#");
        toggle.addEventListener("click", (event) => {
          event.preventDefault();
          ui.openCart();
        });
      });

      setTimeout(updateCount, 1500);
    })
    .catch(() => {
      // Keep the "Coming soon" fallback if Shopify cannot be reached.
    });
})();

// Language menu: close it when tapping anywhere else
document.addEventListener("click", (event) => {
  document.querySelectorAll(".lang-switch[open]").forEach((menu) => {
    if (!menu.contains(event.target)) menu.removeAttribute("open");
  });
});

// Japanese line breaks between phrases (文節): 「静かに／開きます。」, not 「静かに開／きます。」.
// Chrome and Edge do this from styles.css (`word-break: auto-phrase`). Safari and Firefox
// cannot, so for them we load BudouX's phrase model (budoux-ja.js) and put invisible break
// points (<wbr>) between phrases. The text itself is not changed.
(() => {
  if (!document.documentElement.lang.startsWith("ja")) return;
  if (window.CSS && CSS.supports("word-break", "auto-phrase")) return;

  const addPhraseBreaks = (model) => {
    let total = 0;
    Object.values(model).forEach((table) => Object.values(table).forEach((v) => (total += v)));
    const score = (group, key) => (model[group] && model[group][key]) || 0;

    // Same scoring as BudouX's parser: a new phrase starts before chars[i] when the score is positive.
    const boundaries = (chars) => {
      const out = [];
      for (let i = 1; i < chars.length; i++) {
        let s = -total;
        if (i > 2) s += 2 * (score("UW1", chars[i - 3]) + score("TW1", chars[i - 3] + chars[i - 2] + chars[i - 1]));
        if (i > 1) {
          s += 2 * (score("UW2", chars[i - 2]) + score("BW1", chars[i - 2] + chars[i - 1]));
          s += 2 * score("TW2", chars[i - 2] + chars[i - 1] + chars[i]);
        }
        s += 2 * (score("UW3", chars[i - 1]) + score("UW4", chars[i]) + score("BW2", chars[i - 1] + chars[i]));
        if (i + 1 < chars.length) {
          s += 2 * (score("UW5", chars[i + 1]) + score("BW3", chars[i] + chars[i + 1]));
          s += 2 * score("TW3", chars[i - 1] + chars[i] + chars[i + 1]);
        }
        if (i + 2 < chars.length) s += 2 * (score("UW6", chars[i + 2]) + score("TW4", chars[i] + chars[i + 1] + chars[i + 2]));
        if (s > 0) out.push(i);
      }
      return out;
    };

    // Collect the text of each paragraph, list item, heading… so a phrase can run across tags.
    const isBlock = (el) => !["inline", "contents"].includes(getComputedStyle(el).display);
    const blocks = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest("script, style, noscript, textarea")) continue;
      let block = node.parentElement;
      while (block !== document.body && !isBlock(block)) block = block.parentElement;
      if (!blocks.has(block)) blocks.set(block, []);
      blocks.get(block).push(node);
    }

    blocks.forEach((nodes, block) => {
      const chars = [];
      const where = []; // for each character: [index of its text node, offset inside it]
      nodes.forEach((node, k) => {
        let offset = 0;
        for (const ch of node.data) {
          chars.push(ch);
          where.push([k, offset]);
          offset += ch.length;
        }
      });
      if (!/[぀-ヿ㐀-鿿]/.test(chars.join(""))) return;

      // Insert from the end so the offsets of earlier break points stay valid.
      boundaries(chars)
        .reverse()
        .forEach((i) => {
          const [k, offset] = where[i];
          const node = nodes[k];
          // Never break inside a .nowrap span; just before it is still a fine place.
          const nowrap = node.parentElement.closest(".nowrap");
          if (nowrap && (offset !== 0 || nowrap.firstChild !== node)) return;
          const before = nowrap || (offset === 0 ? node : node.splitText(offset));
          before.parentNode.insertBefore(document.createElement("wbr"), before);
        });
      block.style.wordBreak = "keep-all";
    });
  };

  const script = document.createElement("script");
  script.src = "budoux-ja.js";
  script.onload = () => {
    if (window.BUDOUX_JA_MODEL) addPhraseBreaks(window.BUDOUX_JA_MODEL);
  };
  document.head.appendChild(script);
})();
