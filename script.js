(() => {
  const form = document.querySelector("#search-form");
  const input = document.querySelector("#search");
  const clear = document.querySelector("#clear-search");
  const status = document.querySelector("#search-status");
  const cards = [...document.querySelectorAll(".movie-box")];
  const genreLinks = [...document.querySelectorAll("[data-genre]")];

  /* ===== البحث ===== */
  const searchable = card => {
    const title = card.dataset.title || card.querySelector("h3")?.textContent || "";
    const story = card.dataset.story || "";
    const meta = card.dataset.meta || "";
    // نجمع العنوان + القصة + كل الـ meta (بما فيها Categories)
    return (title + " " + story + " " + meta).toLowerCase();
  };

  function applyFilter(query = "", genre = "") {
    const q = query.trim().toLowerCase();
    const g = genre.trim().toLowerCase();
    let visible = 0;

    cards.forEach(card => {
      const haystack = searchable(card);
      const matchesText = !q || haystack.includes(q);
      let matchesGenre = true;
      if (g) {
        let meta = {};
        try { meta = JSON.parse(card.dataset.meta || "{}"); } catch { }
        const cats = (meta.Categories || "").toLowerCase();
        matchesGenre = cats.includes(g);
      }
      const show = matchesText && matchesGenre;
      card.hidden = !show;
      if (show) visible++;
    });

    if (q || g) {
      status.textContent = `${visible} title${visible === 1 ? "" : "s"} found${genre ? ` in ${genre}` : ""}${q ? ` for "${query.trim()}"` : ""}.`;
    } else {
      status.textContent = "";
    }
    if (clear) clear.hidden = !q;
  }

  form?.addEventListener("submit", e => {
    e.preventDefault();
    applyFilter(input.value);
    document.querySelector("#movies")?.scrollIntoView({ behavior: "smooth" });
  });
  input?.addEventListener("input", () => applyFilter(input.value));
  clear?.addEventListener("click", () => {
    input.value = "";
    applyFilter("");
    input.focus();
  });
  genreLinks.forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      applyFilter("", link.dataset.genre);
      document.querySelector("#movies")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ===== النافذة المنبثقة + التقييم ===== */
  const modal = document.querySelector("#modal");
  const modalImg = document.querySelector("#modal-img");
  const modalTitle = document.querySelector("#modal-title");
  const modalStory = document.querySelector("#modal-story");
  const modalMeta = document.querySelector("#modal-meta");
  const starsEls = [...document.querySelectorAll("#stars span")];
  const ratingText = document.querySelector("#rating-text");
  const clearBtn = document.querySelector("#clear-rating");

  let currentTitle = "";

  const RATINGS_KEY = "filmReviewsRatings";
  const loadRatings = () => {
    try { return JSON.parse(localStorage.getItem(RATINGS_KEY)) || {}; }
    catch { return {}; }
  };
  const saveRatings = obj => localStorage.setItem(RATINGS_KEY, JSON.stringify(obj));
 
  function renderStars(value) {
    starsEls.forEach(s => {
      s.classList.toggle("active", Number(s.dataset.value) <= value);
      s.setAttribute("aria-checked", Number(s.dataset.value) === value ? "true" : "false");
    });
    ratingText.textContent = value ? `You rated this ${value} / 10` : "Not rated yet";
  }
  /* ===== تحديث شارة "مُقيَّم" على البطاقة ===== */
  function updateBadge(card, value) {
    // احذف الشارة القديمة إذا موجودة
    card.querySelector(".rated-badge")?.remove();
    card.querySelector(".rated-info")?.remove();

    if (value > 0) {
      // شارة أعلى الصورة
      const badge = document.createElement("span");
      badge.className = "rated-badge";
      badge.textContent = "Rated";
      card.appendChild(badge);

            // نص تحت الصورة (داخل summary)
      const info = document.createElement("span");
      info.className = "rated-info";
      info.textContent = `Your rating: ${value}/10 ★`;
      card.querySelector("h3")?.after(info);
    }
  }

  function refreshAllBadges() {
    const ratings = loadRatings();
    cards.forEach(card => {
      const t = card.dataset.title || card.querySelector("h3")?.textContent || "";
      updateBadge(card, ratings[t] || 0);
    });
  }

  function openModal(card) {
    const t = card.dataset.title || card.querySelector("h3")?.textContent || "";
    currentTitle = t;

    modalImg.src = card.dataset.img || card.querySelector("img")?.src || "";
    modalImg.alt = t;
    modalTitle.textContent = t;
    modalStory.textContent = card.dataset.story || "";

    // meta
    modalMeta.innerHTML = "";
    let meta = {};
    try { meta = JSON.parse(card.dataset.meta || "{}"); } catch { }
    Object.entries(meta).forEach(([k, v]) => {
      const li = document.createElement("li");
      li.innerHTML = `<strong>${k}:</strong> ${v}`;
      modalMeta.appendChild(li);
    });

    const ratings = loadRatings();
    renderStars(ratings[currentTitle] || 0);

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close")?.focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  cards.forEach(card => {
    card.addEventListener("click", () => openModal(card));
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(card);
      }
    });
  });

  modal.addEventListener("click", e => {
    if (e.target.matches("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  starsEls.forEach(star => {
    star.addEventListener("click", () => {
      const value = Number(star.dataset.value);
      const ratings = loadRatings();
      ratings[currentTitle] = value;
      saveRatings(ratings);
      renderStars(value);

      // حدّث الشارة على البطاقة
      const card = cards.find(c =>
        (c.dataset.title || c.querySelector("h3")?.textContent) === currentTitle
      );
      if (card) updateBadge(card, value);
    });
    star.addEventListener("mouseenter", () => {
      const v = Number(star.dataset.value);
      starsEls.forEach(s => s.classList.toggle("hover", Number(s.dataset.value) <= v));
    });
  });
  document.querySelector("#stars")?.addEventListener("mouseleave", () => {
    starsEls.forEach(s => s.classList.remove("hover"));
  });

  clearBtn?.addEventListener("click", () => {
    const ratings = loadRatings();
    delete ratings[currentTitle];
    saveRatings(ratings);
    renderStars(0);

    // احذف الشارة من البطاقة
    const card = cards.find(c =>
      (c.dataset.title || c.querySelector("h3")?.textContent) === currentTitle
    );
    if (card) updateBadge(card, 0);
  });

  /* ===== تحديث السنة في الفوتر ===== */
  document.querySelectorAll("footer").forEach(footer => {
    footer.innerHTML = footer.innerHTML.replace(/©\s*\d{4}/, `© ${new Date().getFullYear()}`);
  });

  refreshAllBadges();

})();