/* Personal homepage logic: language, theme, repository list and stats. */
(function () {
  "use strict";

  var config = window.SITE_CONFIG || {};
  var strings = config.i18n || {};
  var DEFAULT_LANG = "zh";
  var LANG_KEY = "preferred-lang";
  var THEME_KEY = "preferred-theme";
  var LIVE_TIMEOUT_MS = 8000;

  /* GitHub's language colours (github.com/github-linguist/linguist). */
  var LANGUAGE_COLORS = {
    C: "#555555",
    "C#": "#178600",
    "C++": "#f34b7d",
    CMake: "#DA3434",
    CSS: "#563d7c",
    Dockerfile: "#384d54",
    Go: "#00ADD8",
    HTML: "#e34c26",
    Java: "#b07219",
    JavaScript: "#f1e05a",
    "Jupyter Notebook": "#DA5B0B",
    Kotlin: "#A97BFF",
    Lua: "#000080",
    Makefile: "#427819",
    Markdown: "#083fa1",
    Python: "#3572A5",
    Rust: "#dea584",
    Shell: "#89e051",
    TypeScript: "#3178c6",
    Vue: "#41b883",
  };

  var state = {
    lang: initialLang(),
    filter: "all",
    profile: null,
    repos: [],
  };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  function readStore(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* Storage can be unavailable in private mode; the site still works. */
    }
  }

  function initialLang() {
    var saved = readStore(LANG_KEY);
    if (saved === "zh" || saved === "en") {
      return saved;
    }
    return (navigator.language || "").toLowerCase().indexOf("zh") === 0
      ? "zh"
      : "en";
  }

  function t(key) {
    var table = strings[state.lang] || {};
    if (Object.prototype.hasOwnProperty.call(table, key)) {
      return table[key];
    }
    var fallback = strings[DEFAULT_LANG] || {};
    return Object.prototype.hasOwnProperty.call(fallback, key)
      ? fallback[key]
      : key;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[character];
    });
  }

  function locale() {
    return state.lang === "zh" ? "zh-CN" : "en";
  }

  function relativeTime(isoDate) {
    var date = new Date(isoDate);
    if (isNaN(date.getTime())) {
      return "";
    }
    var seconds = (Date.now() - date.getTime()) / 1000;
    if (seconds < 60) {
      return t("projects.just_now");
    }
    if (typeof Intl !== "undefined" && Intl.RelativeTimeFormat) {
      var units = [
        ["year", 31536000],
        ["month", 2592000],
        ["week", 604800],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
      ];
      for (var index = 0; index < units.length; index += 1) {
        var unit = units[index][0];
        var secondsInUnit = units[index][1];
        if (Math.abs(seconds) >= secondsInUnit || unit === "minute") {
          /* RelativeTimeFormat counts negative values as the past. */
          var amount = Math.max(1, Math.round(Math.abs(seconds) / secondsInUnit));
          return new Intl.RelativeTimeFormat(locale(), { numeric: "auto" })
            .format(-amount, unit);
        }
      }
    }
    return new Intl.DateTimeFormat(locale(), {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  }

  function isDark() {
    var theme = document.documentElement.getAttribute("data-theme");
    if (theme === "dark" || theme === "light") {
      return theme === "dark";
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function setText(id, value) {
    var element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  function renderLanguage() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title = t("page.title");
    setText("lang-toggle", state.lang === "zh" ? "EN" : "中");
    var langButton = document.getElementById("lang-toggle");
    if (langButton) {
      langButton.lang = state.lang === "zh" ? "en" : "zh-CN";
    }

    var translated = document.querySelectorAll("[data-i18n]");
    for (var index = 0; index < translated.length; index += 1) {
      var element = translated[index];
      element.textContent = t(element.getAttribute("data-i18n"));
    }

    var attributes = document.querySelectorAll("[data-i18n-attr]");
    for (var attrIndex = 0; attrIndex < attributes.length; attrIndex += 1) {
      var target = attributes[attrIndex];
      var pairs = target.getAttribute("data-i18n-attr").split(",");
      for (var pairIndex = 0; pairIndex < pairs.length; pairIndex += 1) {
        var parts = pairs[pairIndex].trim().split(":");
        if (parts.length === 2) {
          target.setAttribute(parts[0], t(parts[1]));
        }
      }
    }
  }

  function renderLinks() {
    var email = (config.links && config.links.email) || "";
    var mailto = document.querySelectorAll("[data-mailto]");
    for (var index = 0; index < mailto.length; index += 1) {
      var link = mailto[index];
      link.hidden = !email;
      if (email) {
        link.href = "mailto:" + email;
        if (link.hasAttribute("data-mailto-address")) {
          link.textContent = email;
        }
      }
    }
  }

  function renderDisplayName() {
    var name =
      config.displayName ||
      (state.profile && state.profile.login) ||
      config.github.username;
    setText("display-name", name);
    var nameLinks = document.querySelectorAll("[data-display-name]");
    for (var index = 0; index < nameLinks.length; index += 1) {
      nameLinks[index].textContent = name;
    }
  }

  function renderStats() {
    var profile = state.profile;
    var repos = state.repos;
    if (!profile) {
      return;
    }
    var total = function (key) {
      return repos.reduce(function (sum, repo) {
        return sum + (Number(repo[key]) || 0);
      }, 0);
    };

    setText("stat-repos", String(profile.public_repos));
    setText("stat-stars", String(total("stargazers_count")));
    setText("stat-forks", String(total("forks_count")));
    setText("stat-since", String(new Date(profile.created_at).getUTCFullYear()));
  }

  function repoCard(repo) {
    var name = escapeHtml(repo.name);
    var isFork = Boolean(repo.fork);
    var badge = isFork
      ? '<span class="repo-badge">' + escapeHtml(t("projects.fork_badge")) + "</span>"
      : "";
    var description = repo.description
      ? escapeHtml(repo.description)
      : '<span class="repo-nodesc">' + escapeHtml(t("projects.no_description")) + "</span>";

    var topics = (repo.topics || []).slice(0, 4);
    var topicHtml = topics.length
      ? '<ul class="repo-topics">' +
        topics
          .map(function (topic) {
            return "<li>" + escapeHtml(topic) + "</li>";
          })
          .join("") +
        "</ul>"
      : "";

    var language = repo.language
      ? '<span class="repo-meta-item"><span class="lang-dot" style="background-color: ' +
        escapeHtml(LANGUAGE_COLORS[repo.language] || "#898781") +
        '"></span>' +
        escapeHtml(repo.language) +
        "</span>"
      : "";

    var stars = repo.stargazers_count > 0 ? countItem("star", repo.stargazers_count) : "";
    var forks = repo.forks_count > 0 ? countItem("fork", repo.forks_count) : "";

    var updated = relativeTime(repo.pushed_at);
    var updatedHtml = updated
      ? '<span class="repo-meta-item">' +
        escapeHtml(t("projects.updated").replace("{time}", updated)) +
        "</span>"
      : "";

    return (
      '<li class="card repo-card">' +
      '<a class="repo-link" href="' + escapeHtml(repo.html_url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="repo-name-row"><span class="repo-name">' + name + "</span>" + badge + "</span>" +
      '<span class="repo-desc">' + description + "</span>" +
      topicHtml +
      '<span class="repo-meta">' + language + stars + forks + updatedHtml + "</span>" +
      "</a>" +
      "</li>"
    );
  }

  function countItem(kind, count) {
    var path =
      kind === "star"
        ? "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z"
        : "M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z";
    return (
      '<span class="repo-meta-item">' +
      '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="' + path + '"/></svg>' +
      escapeHtml(String(count)) +
      "</span>"
    );
  }

  function renderRepos() {
    var list = document.getElementById("repo-list");
    if (!list) {
      return;
    }
    var repos = state.repos.filter(function (repo) {
      return state.filter === "all" || (state.filter === "fork") === Boolean(repo.fork);
    });
    list.innerHTML = repos.map(repoCard).join("");
    setText("repo-empty", state.repos.length ? t("projects.empty") : t("projects.unavailable"));
    var empty = document.getElementById("repo-empty");
    if (empty) {
      empty.hidden = repos.length > 0;
    }
  }

  function renderSkills() {
    var list = document.getElementById("skill-list");
    if (!list) {
      return;
    }
    list.innerHTML = (config.skills || [])
      .map(function (group) {
        var title = group.title[state.lang] || group.title[DEFAULT_LANG];
        var items = (group.items || [])
          .map(function (item) {
            return "<li>" + escapeHtml(item) + "</li>";
          })
          .join("");
        return (
          '<li class="card skill-card"><h3>' + escapeHtml(title) + "</h3><ul>" + items + "</ul></li>"
        );
      })
      .join("");
  }

  /* ------------------------------------------------------------------ */
  /* Data                                                                */
  /* ------------------------------------------------------------------ */

  function sortRepos(repos) {
    return repos.slice().sort(function (left, right) {
      return (right.pushed_at || "").localeCompare(left.pushed_at || "");
    });
  }

  function normalizeRepo(repo) {
    return {
      name: repo.name,
      html_url: repo.html_url,
      description: repo.description,
      fork: repo.fork,
      language: repo.language,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      topics: repo.topics || [],
      pushed_at: repo.pushed_at,
    };
  }

  function normalizeProfile(profile) {
    return {
      login: profile.login,
      public_repos: profile.public_repos,
      created_at: profile.created_at,
    };
  }

  function loadSnapshot() {
    return fetch("data/snapshot.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("snapshot unavailable");
        }
        return response.json();
      })
      .then(function (snapshot) {
        state.profile = snapshot.profile;
        state.repos = sortRepos(snapshot.repos.map(normalizeRepo));
      })
      .catch(function () {
        /* No snapshot (for example when opened from the filesystem): the live
           request below or the GitHub link still get visitors to the list. */
      });
  }

  function fetchJson(url) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, LIVE_TIMEOUT_MS);

    return fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    }).then(function (response) {
      clearTimeout(timer);
      if (!response.ok) {
        throw new Error("GitHub API responded with " + response.status);
      }
      return response.json();
    });
  }

  function loadLive() {
    if (!window.fetch || !window.AbortController) {
      return Promise.resolve();
    }
    var base = "https://api.github.com/users/" + encodeURIComponent(config.github.username);
    return Promise.all([
      fetchJson(base + "/repos?per_page=100&type=public"),
      fetchJson(base),
    ])
      .then(function (results) {
        state.repos = sortRepos(results[0].map(normalizeRepo));
        state.profile = normalizeProfile(results[1]);
        renderDisplayName();
        renderStats();
        renderRepos();
      })
      .catch(function () {
        /* Offline, blocked or rate limited: keep showing the snapshot. */
      });
  }

  /* ------------------------------------------------------------------ */
  /* Interactions                                                        */
  /* ------------------------------------------------------------------ */

  function renderAll() {
    renderLanguage();
    renderLinks();
    renderDisplayName();
    renderSkills();
    renderRepos();
  }

  function setupLanguageToggle() {
    var button = document.getElementById("lang-toggle");
    if (!button) {
      return;
    }
    button.addEventListener("click", function () {
      state.lang = state.lang === "zh" ? "en" : "zh";
      writeStore(LANG_KEY, state.lang);
      renderAll();
    });
  }

  function setupThemeToggle() {
    var button = document.getElementById("theme-toggle");
    if (!button) {
      return;
    }
    button.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      writeStore(THEME_KEY, next);
    });
  }

  function setupFilters() {
    var buttons = document.querySelectorAll("[data-filter]");
    for (var index = 0; index < buttons.length; index += 1) {
      buttons[index].addEventListener("click", function (event) {
        var filter = event.currentTarget.getAttribute("data-filter");
        if (filter === state.filter) {
          return;
        }
        state.filter = filter;
        for (var inner = 0; inner < buttons.length; inner += 1) {
          buttons[inner].setAttribute(
            "aria-pressed",
            buttons[inner] === event.currentTarget ? "true" : "false"
          );
        }
        renderRepos();
      });
    }
  }

  function setupReveal() {
    var elements = document.querySelectorAll(".reveal");
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      for (var index = 0; index < elements.length; index += 1) {
        elements[index].classList.add("is-visible");
      }
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        for (var entryIndex = 0; entryIndex < entries.length; entryIndex += 1) {
          if (entries[entryIndex].isIntersecting) {
            entries[entryIndex].target.classList.add("is-visible");
            observer.unobserve(entries[entryIndex].target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    for (var elementIndex = 0; elementIndex < elements.length; elementIndex += 1) {
      observer.observe(elements[elementIndex]);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Start                                                               */
  /* ------------------------------------------------------------------ */

  function start() {
    setupLanguageToggle();
    setupThemeToggle();
    setupFilters();
    setupReveal();
    renderSkills();
    renderLinks();
    renderDisplayName();
    renderLanguage();
    setText("footer-year", String(new Date().getFullYear()));

    loadSnapshot().then(function () {
      renderDisplayName();
      renderStats();
      renderRepos();
      loadLive();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
