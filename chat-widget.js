// AI チャット（画面右下の「質問する」ボタン）。
// 質問は /api/chat（api/chat.js）に送られ、Claude が llms.txt と FAQ の内容をもとに答える。
// 表示する文言は下の TEXT。ページの <html lang="..."> で言語を切り替える。
(function () {
  "use strict";

  var TEXT = {
    ja: {
      open: "質問する",
      title: "NEKOMANEKI に質問",
      close: "閉じる",
      hello: "こんにちは。夢猫のことや、サイズ・価格、贈り物選び、ご購入のご相談など、なんでも聞いてください。",
      chips: ["夢猫ってどんな招き猫？", "サイズと価格は？", "開店祝いにおすすめは？", "夢猫を購入したい"],
      mail: "メールで送る",
      placeholder: "質問を入力",
      send: "送信",
      thinking: "考えています…",
      note: "AI がサイトの情報をもとに答えます。まちがえることもあります。",
      error: "いまはお答えできません。お手数ですが、お問い合わせページ https://www.nekomaneki.jp/contact.html からご連絡ください。",
      busy: "混み合っています。少し時間をおいて、もう一度お試しください。",
      refused: "その質問にはお答えできません。夢猫や NEKOMANEKI について聞いてください。",
    },
    en: {
      open: "Ask us",
      title: "Ask NEKOMANEKI",
      close: "Close",
      hello: "Hello! Ask me anything about YUMENEKO, sizes and prices, choosing a gift, or buying one.",
      chips: ["What is YUMENEKO?", "Sizes and prices?", "A good gift for a shop opening?", "I'd like to buy YUMENEKO"],
      mail: "Send by email",
      placeholder: "Type your question",
      send: "Send",
      thinking: "Thinking…",
      note: "Answers are written by AI from this site. They may contain mistakes.",
      error: "Sorry, I can't answer right now. Please reach us through https://www.nekomaneki.jp/contact.html",
      busy: "It's busy right now. Please try again in a moment.",
      refused: "Sorry, I can't answer that. Please ask about YUMENEKO or NEKOMANEKI.",
    },
    ko: {
      open: "질문하기",
      title: "NEKOMANEKI에 질문",
      close: "닫기",
      hello: "안녕하세요. 유메네코, 사이즈와 가격, 선물 고르기, 구매 상담 등 무엇이든 물어보세요.",
      chips: ["유메네코는 어떤 마네키네코인가요?", "사이즈와 가격은?", "개업 선물로 추천하는 것은?", "유메네코를 구매하고 싶어요"],
      mail: "이메일로 보내기",
      placeholder: "질문을 입력하세요",
      send: "보내기",
      thinking: "생각하는 중…",
      note: "AI가 사이트 정보를 바탕으로 답합니다. 틀릴 수도 있습니다.",
      error: "지금은 답변할 수 없습니다. https://www.nekomaneki.jp/contact.html 에서 문의해 주세요.",
      busy: "지금 이용자가 많습니다. 잠시 후 다시 시도해 주세요.",
      refused: "그 질문에는 답할 수 없습니다. 유메네코나 NEKOMANEKI에 대해 물어봐 주세요.",
    },
    zh: {
      open: "咨询",
      title: "向 NEKOMANEKI 提问",
      close: "关闭",
      hello: "您好！关于梦猫、尺寸与价格、挑选礼物、购买咨询等，欢迎随时提问。",
      chips: ["梦猫是什么样的招财猫？", "有哪些尺寸和价格？", "开业贺礼推荐哪款？", "我想购买梦猫"],
      mail: "通过邮件发送",
      placeholder: "请输入问题",
      send: "发送",
      thinking: "正在思考…",
      note: "回答由 AI 根据本网站信息生成，可能有误。",
      error: "暂时无法回答。请通过 https://www.nekomaneki.jp/contact.html 联系我们。",
      busy: "当前访问较多，请稍后再试。",
      refused: "抱歉，无法回答这个问题。欢迎咨询梦猫或 NEKOMANEKI 相关内容。",
    },
  };

  var lang = (document.documentElement.lang || "ja").toLowerCase();
  var key = lang.indexOf("zh") === 0 ? "zh" : TEXT[lang.slice(0, 2)] ? lang.slice(0, 2) : "ja";
  var t = TEXT[key];
  var STORE = "nm-chat-" + key;
  var ENDPOINT = "/api/chat";
  var MAX_CHARS = 500;

  var history = [];
  try {
    history = JSON.parse(sessionStorage.getItem(STORE) || "[]");
    if (!Array.isArray(history)) history = [];
  } catch (e) {
    history = [];
  }
  function save() {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(history.slice(-20)));
    } catch (e) {}
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // 公式サイトの URL とメールだけをリンクにする（ほかは文字のまま）
  function fillText(node, text) {
    var re = /(https:\/\/(?:www\.)?nekomaneki\.jp\/[A-Za-z0-9._\-\/#?=&%]*[A-Za-z0-9\/]|hello@unprologue\.jp)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      if (m.index > last) node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = el("a", null, m[0]);
      a.href = m[0].indexOf("@") > 0 ? "mailto:" + m[0] : m[0];
      node.appendChild(a);
      last = re.lastIndex;
    }
    if (last < text.length) node.appendChild(document.createTextNode(text.slice(last)));
  }

  var ICON =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-4.2 3.4A.5.5 0 0 1 4 21v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 6.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/></svg>';

  var root = el("div", "nm-chat");
  var launcher = el("button", "nm-chat__launcher");
  launcher.type = "button";
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "nm-chat-panel");
  launcher.innerHTML = ICON;
  launcher.appendChild(el("span", null, t.open));

  var panel = el("section", "nm-chat__panel");
  panel.id = "nm-chat-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", t.title);

  var head = el("div", "nm-chat__head");
  head.appendChild(el("p", "nm-chat__title", t.title));
  var closeBtn = el("button", "nm-chat__close");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", t.close);
  closeBtn.innerHTML = "<span aria-hidden=\"true\">&times;</span>";
  head.appendChild(closeBtn);

  var log = el("div", "nm-chat__log");
  log.setAttribute("aria-live", "polite");

  var chips = el("div", "nm-chat__chips");
  t.chips.forEach(function (q) {
    var b = el("button", "nm-chat__chip", q);
    b.type = "button";
    b.addEventListener("click", function () {
      ask(q);
    });
    chips.appendChild(b);
  });

  var form = el("form", "nm-chat__form");
  var input = el("textarea", "nm-chat__input");
  input.rows = 1;
  input.maxLength = MAX_CHARS;
  input.placeholder = t.placeholder;
  input.setAttribute("aria-label", t.placeholder);
  var sendBtn = el("button", "nm-chat__send", t.send);
  sendBtn.type = "submit";
  form.appendChild(input);
  form.appendChild(sendBtn);

  panel.appendChild(head);
  panel.appendChild(log);
  panel.appendChild(chips);
  panel.appendChild(form);
  panel.appendChild(el("p", "nm-chat__note", t.note));
  root.appendChild(panel);
  root.appendChild(launcher);

  function bubble(role, text) {
    var b = el("div", "nm-chat__msg nm-chat__msg--" + role);
    fillText(b, text);
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  // 購入のご相談：お客さまのメールアプリを開くボタン（送り先は hello@unprologue.jp だけ）
  function mailButton(href) {
    if (typeof href !== "string" || href.indexOf("mailto:hello@unprologue.jp?") !== 0) return;
    var a = el("a", "nm-chat__mail", t.mail);
    a.href = href;
    log.appendChild(a);
    log.scrollTop = log.scrollHeight;
  }

  function render() {
    log.textContent = "";
    bubble("assistant", t.hello);
    history.forEach(function (m) {
      bubble(m.role, m.content);
      if (m.mailto) mailButton(m.mailto);
    });
    chips.hidden = history.length > 0;
  }

  var busy = false;
  function ask(question) {
    question = (question || "").trim().slice(0, MAX_CHARS);
    if (!question || busy) return;
    busy = true;
    sendBtn.disabled = true;
    chips.hidden = true;
    history.push({ role: "user", content: question });
    save();
    bubble("user", question);
    input.value = "";
    resize();
    var wait = bubble("assistant", t.thinking);
    wait.classList.add("is-waiting");

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: history.slice(-10).map(function (m) {
          return { role: m.role, content: m.content };
        }),
      }),
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            return { status: res.status, data: data };
          });
      })
      .then(function (r) {
        var reply = r.data && r.data.reply;
        if (r.status === 200 && reply) {
          var item = { role: "assistant", content: reply };
          if (r.data.mailto) item.mailto = r.data.mailto;
          history.push(item);
          save();
          return item;
        }
        // 答えられなかった質問は履歴から外す（次の質問が送れるように）
        history.pop();
        save();
        if (r.data && r.data.error === "refused") return t.refused;
        if (r.status === 429) return t.busy;
        return t.error;
      })
      .catch(function () {
        history.pop();
        save();
        return t.error;
      })
      .then(function (result) {
        var text = typeof result === "string" ? result : result.content;
        wait.classList.remove("is-waiting");
        wait.textContent = "";
        fillText(wait, text);
        if (result && result.mailto) mailButton(result.mailto);
        log.scrollTop = log.scrollHeight;
        busy = false;
        sendBtn.disabled = false;
      });
  }

  function resize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    if (open) {
      log.scrollTop = log.scrollHeight;
      if (window.matchMedia("(min-width: 761px)").matches) input.focus();
    } else {
      launcher.focus();
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(panel.hidden);
  });
  closeBtn.addEventListener("click", function () {
    setOpen(false);
  });
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value);
  });
  input.addEventListener("input", resize);
  input.addEventListener("keydown", function (e) {
    // Enter で送信、Shift+Enter で改行（日本語の変換中は送らない）
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      ask(input.value);
    }
  });

  render();
  document.body.appendChild(root);
})();
