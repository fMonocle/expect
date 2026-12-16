(function () {
  "use strict";

  var TIME_ZONE = "America/Argentina/Buenos_Aires";
  var DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  function todayKey() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    var get = function (type) {
      return parts.find(function (p) { return p.type === type; }).value;
    };
    return get("year") + "-" + get("month") + "-" + get("day");
  }

  function parseDate(key) {
    var p = key.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function dayName(key) {
    return DAY_NAMES[parseDate(key).getDay()];
  }

  function formatPrice(price) {
    if (price === null || price === undefined || price === "") {
      return "Precio a confirmar";
    }
    return "$" + Number(price).toLocaleString("es-AR");
  }

  function orderLink(store, dish) {
    var message = "Hola! Quiero pedir " + dish + " para retirar. ¿Me confirmás disponibilidad y el total?";
    return "https://wa.me/" + store.whatsapp + "?text=" + encodeURIComponent(message);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderToday(container, store, day) {
    container.innerHTML = "";
    if (!day) {
      container.appendChild(el("p", "empty", "Hoy todavía no hay menú cargado. Escribinos por WhatsApp."));
      container.appendChild(linkButton(orderLink(store, "algo del menú"), "Consultar por WhatsApp"));
      return;
    }

    container.appendChild(el("h2", "dish-name", day.dish));

    var meta = formatPrice(day.price);
    if (typeof day.portions_left === "number") {
      meta += " · Quedan " + day.portions_left;
    }
    container.appendChild(el("p", "dish-meta", meta));

    if (day.note) {
      container.appendChild(el("p", "dish-note", day.note));
    }

    container.appendChild(linkButton(orderLink(store, day.dish), "Pedir por WhatsApp"));
  }

  function linkButton(href, label) {
    var a = el("a", "btn-order", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  function renderNext(container, days) {
    container.innerHTML = "";
    if (!days.length) {
      container.appendChild(el("p", "empty", "Todavía no hay próximos días cargados."));
      return;
    }
    days.forEach(function (day) {
      var row = el("div", "next-item");
      var left = el("div");
      left.appendChild(el("div", "next-day", dayName(day.date)));
      left.appendChild(el("p", "next-dish", day.dish));
      row.appendChild(left);
      row.appendChild(el("span", "muted small", formatPrice(day.price)));
      container.appendChild(row);
    });
  }

  function copyAlias(alias, button) {
    var done = function () {
      button.textContent = "Copiado";
      setTimeout(function () { button.textContent = "Copiar"; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(alias).then(done, function () {});
      return;
    }
    var input = document.createElement("textarea");
    input.value = alias;
    document.body.appendChild(input);
    input.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* sin acción */ }
    document.body.removeChild(input);
  }

  function init(data) {
    var store = data.store;
    var today = todayKey();

    document.getElementById("store-name").textContent = store.name;
    document.getElementById("store-tagline").textContent = store.tagline;
    document.getElementById("alias").textContent = store.alias;
    document.getElementById("pickup").textContent = store.pickup;
    document.getElementById("cutoff").textContent = store.order_cutoff;
    document.title = store.name + " · Comida casera";

    var days = (data.days || []).slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
    var todayEntry = days.find(function (d) { return d.date === today; });
    var upcoming = days.filter(function (d) { return d.date > today; });

    renderToday(document.getElementById("today"), store, todayEntry);
    renderNext(document.getElementById("next"), upcoming);

    document.getElementById("copy-alias").addEventListener("click", function (event) {
      copyAlias(store.alias, event.currentTarget);
    });
  }

  fetch("menu.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("menu.json " + res.status);
      return res.json();
    })
    .then(init)
    .catch(function () {
      document.getElementById("today").textContent = "No pudimos cargar el menú. Probá de nuevo en un rato.";
    });
})();
