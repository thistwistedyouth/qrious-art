/* QriousArt: AJ's sign-in, on the page's side (8 Dec 2026, behind the switch `signin`).
 *
 * For every visitor: the list of pieces AJ has hidden (api/hidden.json, a plain file the server writes),
 * so a hidden piece is left out of the front page, the timeline and the pads. Nothing is sent, nothing is kept.
 *
 * For AJ: the sign-in button in the header, and the questions to the server (api/aj.php) that sign her in
 * and out and hide or show a piece. This is the only script on the site that sends anything to the server.
 *
 * For everyone, too: the "Make a wish" button in the header (8 Dec 2026, the switch `wishes`). A wish needs AJ's
 * friend word. It goes to the server, then to Clive's private project on GitHub. It is never shown on the site.
 *
 * The sign-in button only shows on a device that has opened the sign-in page (signin.html) once. That is not the lock,
 * only tidiness, so visitors are not offered a sign-in that is not for them. The lock is her password,
 * checked on the server.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var API = "api/aj.php", KEY = "qa-aj-key", KINDS = ["art", "paper"];

  function remembered() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

  function norm(j) {
    var o = { art: [], paper: [] };
    KINDS.forEach(function (k) {
      if (j && Array.isArray(j[k])) o[k] = j[k].filter(function (f) { return typeof f === "string"; });
    });
    return o;
  }

  // ---------- what is hidden (every visitor) ----------
  var hiddenP = null;
  function hidden() {
    if (!hiddenP) {
      hiddenP = fetch("api/hidden.json", { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
        .then(norm, function () { return norm(null); });
    }
    return hiddenP;
  }

  // AJ's published pieces in one folder ("art" or "paper"), with the hidden ones left out.
  // With all = true (AJ signed in) they stay in, each marked hidden: true.
  function published(folder, all) {
    var list = fetch(folder + "/index.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
      .then(function (j) { return j && Array.isArray(j.pieces) ? j.pieces.filter(function (p) { return p && typeof p.file === "string"; }) : []; },
        function () { return []; });
    return Promise.all([list, hidden()]).then(function (r) {
      var gone = r[1][folder] || [];
      return r[0].filter(function (p) { p.hidden = gone.indexOf(p.file) >= 0; return all || !p.hidden; });
    });
  }

  // ---------- AJ's questions to the server ----------
  var stateP = null;
  function state(fresh) {
    if (!stateP || fresh) {
      stateP = fetch(API + "?a=state", { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.ok !== true) throw new Error("no answer");
          if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
          return { ok: true, ready: !!j.ready, signedIn: !!j.signedIn, wishes: !!j.wishes };
        })
        .catch(function () { return { ok: false, ready: false, signedIn: false }; });
    }
    return stateP;
  }

  function ask(action, body) {
    return fetch(API + "?a=" + action, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", "X-QriousArt": "1" },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return j; });
    }, function () { return { status: 0, error: "offline" }; }).then(function (j) {
      if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
      if (typeof j.signedIn === "boolean") stateP = Promise.resolve({ ok: true, ready: true, signedIn: j.signedIn });
      if (j.signedIn) { remember(); mountButton(); }
      paintButton();
      return j;
    });
  }

  // ---------- the button in the header ----------
  var button = null;
  function paintButton() {
    if (!button) return;
    state().then(function (s) {
      var on = s.ok && s.signedIn;
      button.classList.toggle("in", on);
      button.querySelector(".aj-word").textContent = on ? "Hi AJ" : "Sign in";
      button.setAttribute("aria-label", on ? "Signed in as AJ. Open your sign-in page" : "AJ, sign in");
    });
  }
  function mountButton() {
    if (!QA.isOn || !QA.isOn("signin") || !remembered()) return;
    var head = document.querySelector(".site-head .wrap");
    if (!head || head.querySelector(".aj-btn")) return;
    button = QA.el("a", { class: "aj-btn", href: "signin.html" }, [
      QA.el("span", { class: "aj-egg", "aria-hidden": "true" }),
      QA.el("span", { class: "aj-word", text: "Sign in" })
    ]);
    head.insertBefore(button, head.querySelector("details.settings"));
    paintButton();
  }
  document.addEventListener("DOMContentLoaded", mountButton);

  // ---------- the wish box (everyone) ----------
  var wishDlg = null;
  function wishBox() {
    if (wishDlg) return wishDlg;
    var msg = QA.el("p", { class: "wish-msg", role: "alert" });
    var text = QA.el("textarea", { id: "wishText", rows: "4", maxlength: "300", required: true, placeholder: "A brush that sprinkles stars..." });
    var count = QA.el("span", { class: "soft wish-count", text: "0 / 300" });
    var word = QA.el("input", { id: "wishWord", type: "text", autocomplete: "off", autocapitalize: "none", spellcheck: "false", maxlength: "40", required: true });
    var trap = QA.el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "wish-trap", "aria-hidden": "true" });
    var send = QA.el("button", { class: "btn primary", type: "submit", text: "Send my wish" });
    var close = QA.el("button", { class: "btn", type: "button", text: "Close" });
    var form = QA.el("form", { class: "wish-form", novalidate: true }, [
      QA.el("div", { class: "wish-star", "aria-hidden": "true" }),
      QA.el("h2", { id: "wishH", text: "Make a wish for QriousArt" }),
      QA.el("p", { class: "soft", text: "What should QriousArt have next? A brush, a game, a look, anything at all." }),
      QA.el("label", { class: "aj-field", for: "wishText" }, ["Your wish", text]), count,
      QA.el("label", { class: "aj-field", for: "wishWord" }, ["AJ's friend word", word]),
      QA.el("p", { class: "soft wish-note", text: "Please don't write your name, your school or where you live. Your wish goes to the people who look after QriousArt. It is never shown on the site." }),
      trap,
      QA.el("p", { class: "aj-acts" }, [send, close]), msg
    ]);
    wishDlg = QA.el("dialog", { class: "wish-dlg", "aria-labelledby": "wishH" }, [form]);
    document.body.appendChild(wishDlg);
    text.addEventListener("input", function () { count.textContent = text.value.length + " / 300"; });
    close.addEventListener("click", function () { wishDlg.close(); });
    wishDlg.addEventListener("click", function (ev) { if (ev.target === wishDlg) wishDlg.close(); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var t = text.value.trim(), w = word.value.trim();
      if (t.length < 3) { msg.textContent = "Write your wish first."; text.focus(); return; }
      if (!w) { msg.textContent = "Type AJ's friend word. Ask AJ if you don't know it."; word.focus(); return; }
      msg.textContent = "Sending."; send.disabled = true;
      ask("wish", { text: t, word: w, website: trap.value }).then(function (r) {
        send.disabled = false;
        if (r.ok) {
          text.value = ""; count.textContent = "0 / 300"; msg.textContent = "";
          form.classList.remove("sent"); void form.offsetWidth; form.classList.add("sent");
          QA.toast("Your wish is on its way. Thank you!");
          setTimeout(function () { if (wishDlg.open) wishDlg.close(); form.classList.remove("sent"); }, 1600);
          return;
        }
        var says = {
          word: "That's not the friend word. Ask AJ for it.",
          closed: "Wishes aren't open just now. Try another day.",
          link: "Please leave out web addresses and @names. Just say the wish in words.",
          length: "A wish can be up to 300 letters.",
          busy: "Lots of wishes have just come in. Try again in an hour.",
          resting: "The wish box is having a rest. Try again in 15 minutes."
        };
        msg.textContent = says[r.error] || (r.status === 0 ? "The site can't be reached. Check the internet and try again." : "Something went wrong. Try again in a moment.");
      });
    });
    return wishDlg;
  }
  function openWish() {
    var d = wishBox();
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute("open", "");
    d.querySelector("textarea").focus();
  }
  function mountWish() {
    if (!QA.isOn || !QA.isOn("wishes")) return;
    var head = document.querySelector(".site-head .wrap");
    if (!head || head.querySelector(".wish-btn")) return;
    var b = QA.el("button", { class: "btn wish-btn", type: "button" }, [QA.el("span", { class: "wish-mini", "aria-hidden": "true" }), "Make a wish"]);
    b.addEventListener("click", openWish);
    head.insertBefore(b, head.querySelector(".aj-btn") || head.querySelector("details.settings"));
  }
  document.addEventListener("DOMContentLoaded", mountWish);

  QA.aj = {
    hidden: hidden,
    published: published,
    state: state,
    remembered: remembered,
    remember: remember,
    setup: function (pw) { return ask("setup", { password: pw }); },
    signIn: function (pw) { return ask("signin", { password: pw }); },
    signOut: function () { return ask("signout"); },
    hide: function (kind, file) { return ask("hide", { kind: kind, file: file }); },
    show: function (kind, file) { return ask("show", { kind: kind, file: file }); },
    setFriendWord: function (word) { return ask("friendword", { word: word }); },
    openWish: openWish
  };
})();
