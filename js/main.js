// BZT Health Care Clinic — shared JS: mobile nav, FAQ accordion, booking form
document.addEventListener("DOMContentLoaded", function () {
  // mobile nav
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); });
    });
  }

  // FAQ accordion
  document.querySelectorAll(".faq-item").forEach(function (item) {
    var q = item.querySelector(".faq-q");
    var a = item.querySelector(".faq-a");
    if (!q || !a) return;
    q.addEventListener("click", function () {
      var open = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach(function (o) {
        o.classList.remove("open");
        o.querySelector(".faq-a").style.maxHeight = null;
      });
      if (!open) {
        item.classList.add("open");
        a.style.maxHeight = a.scrollHeight + "px";
      }
    });
  });

  // booking form -> FormSubmit (activated; posts to encrypted endpoint)
  var form = document.getElementById("booking-form");

  // Build date choices using the clinic's Vancouver calendar, not the visitor's timezone.
  var dateField = document.getElementById("date");
  var dateErr = document.getElementById("date-error");
  var openDays = [1, 4, 6]; // Monday, Thursday, Saturday
  function clinicToday(now) {
    var parts = {};
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(now).forEach(function (part) { parts[part.type] = part.value; });
    return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
  }
  function dateLimit(today) {
    var limit = new Date(today);
    limit.setUTCFullYear(limit.getUTCFullYear() + 1);
    return limit;
  }
  function allowedDate(value, now) {
    var date = new Date(value + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(date.getTime())) return false;
    var today = clinicToday(now);
    return date.toISOString().slice(0, 10) === value && date >= today &&
      date <= dateLimit(today) && openDays.indexOf(date.getUTCDay()) !== -1;
  }
  if (dateField) {
    var start = clinicToday(new Date());
    var end = dateLimit(start);
    var enDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var zhDays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    var fragment = document.createDocumentFragment();
    for (var day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
      var weekday = day.getUTCDay();
      if (openDays.indexOf(weekday) === -1) continue;
      var option = document.createElement("option");
      option.value = day.toISOString().slice(0, 10);
      option.setAttribute("data-text-en", option.value + " (" + enDays[weekday] + ")");
      option.setAttribute("data-text-zh", option.value + "（" + zhDays[weekday] + "）");
      option.textContent = option.getAttribute("data-text-en");
      fragment.appendChild(option);
    }
    dateField.appendChild(fragment);
    dateField.addEventListener("change", function () {
      if (dateErr) dateErr.style.display = "none";
      dateField.removeAttribute("aria-invalid");
    });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (dateErr) dateErr.style.display = "none";
      if (dateField && dateField.value && !allowedDate(dateField.value, new Date())) {
        if (dateErr) dateErr.style.display = "block";
        dateField.setAttribute("aria-invalid", "true");
        dateField.focus();
        return;
      }
      if (dateField) dateField.removeAttribute("aria-invalid");
      var btn = form.querySelector('button[type="submit"]');
      var original = btn.textContent;
      btn.disabled = true;
      btn.textContent = document.documentElement.getAttribute("data-lang") === "en" ? "Sending…" : "发送中…";
      fetch(form.action, {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: new FormData(form)
      }).then(function (res) {
        var ok = document.getElementById("form-success");
        var err = document.getElementById("form-error");
        if (res.ok) {
          if (ok) ok.style.display = "block";
          if (err) err.style.display = "none";
          form.reset();
          form.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          if (err) err.style.display = "block";
        }
      }).catch(function () {
        var err = document.getElementById("form-error");
        if (err) err.style.display = "block";
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = original;
      });
    });
  }


  // ---- Language toggle (一键中英切换) ----
  var rootEl = document.documentElement;
  function applyLang(lang) {
    rootEl.setAttribute('data-lang', lang);
    rootEl.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    try { localStorage.setItem('bzt-lang', lang); } catch (e) {}
    var tt = document.querySelector('title');
    if (tt) {
      var tv = lang === 'zh' ? tt.getAttribute('data-title-zh') : tt.getAttribute('data-title-en');
      if (tv) tt.textContent = tv;
    }
    document.querySelectorAll('[data-ph-zh]').forEach(function (el) {
      var pv = lang === 'zh' ? el.getAttribute('data-ph-zh') : el.getAttribute('data-ph-en');
      if (pv !== null) el.setAttribute('placeholder', pv);
    });
    document.querySelectorAll('[data-text-zh]').forEach(function (el) {
      var xv = lang === 'zh' ? el.getAttribute('data-text-zh') : el.getAttribute('data-text-en');
      if (xv !== null) el.textContent = xv;
    });
    document.querySelectorAll('.lang-toggle').forEach(function (b) {
      b.textContent = lang === 'zh' ? 'EN' : '中文';
      b.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
    });
  }
  var savedLang = null;
  try { savedLang = localStorage.getItem('bzt-lang'); } catch (e) {}
  var initialLang = savedLang || (((navigator.language || '').toLowerCase().indexOf('zh') === 0) ? 'zh' : 'en');
  applyLang(initialLang);
  document.querySelectorAll('.lang-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      applyLang(rootEl.getAttribute('data-lang') === 'zh' ? 'en' : 'zh');
    });
  });

  // footer year
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
});
