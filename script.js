document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".header");
  const nav = document.querySelector(".nav");
  const menuToggle = document.getElementById("menuToggle");

  /* 1. ПЛАВНАЯ НАВИГАЦИЯ */
  function getHeaderHeight() {
    return header ? header.offsetHeight : 0;
  }

  function scrollToSection(target) {
    if (!target) return;

    const targetPosition =
      target.getBoundingClientRect().top +
      window.scrollY -
      getHeaderHeight() -
      10;

    window.scrollTo({
      top: Math.max(0, targetPosition),
      behavior: "smooth"
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");

      if (!href || href === "#") return;

      const target = document.getElementById(href.slice(1));

      if (!target) return;

      event.preventDefault();
      scrollToSection(target);
    });
  });

  /* 2. МОБИЛЬНОЕ МЕНЮ */
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      nav.classList.toggle("open");
      menuToggle.classList.toggle("active");

      menuToggle.setAttribute(
        "aria-expanded",
        nav.classList.contains("open")
      );
    });

    document.querySelectorAll(".nav a").forEach(link => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 3. ПОДСВЕТКА АКТИВНОГО РАЗДЕЛА */
  const navLinks = nav
    ? [...nav.querySelectorAll('a[href^="#"]')]
    : [];

  const observedSections = navLinks
    .map(link =>
      document.getElementById(link.getAttribute("href").slice(1))
    )
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length) {
        const id = visible[0].target.id;

        navLinks.forEach(link => {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${id}`
          );
        });
      }
    }, {
      rootMargin: `-${getHeaderHeight() + 10}px 0px -55% 0px`,
      threshold: [0, 0.15, 0.3, 0.5, 0.7]
    });

    observedSections.forEach(section => observer.observe(section));
  }

  /* 4. ПОЯВЛЕНИЕ ПРИ СКРОЛЛЕ */
  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: "0px 0px -50px 0px"
    });

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });
  } else {
    revealElements.forEach(element => {
      element.classList.add("visible");
    });
  }

  /* 5. МОДАЛЬНОЕ ОКНО */
  const modal = document.getElementById("photoModal");
  const modalImage = document.getElementById("modalImage");
  const closeButton = document.getElementById("photoModalClose");

  const overlay = modal
    ? modal.querySelector(".photo-modal__overlay")
    : null;

  const photoItems = document.querySelectorAll(
    ".timeline-item[data-photo]"
  );

  let previousOverflow = "";

  function openPhoto(path) {
    if (!modal || !modalImage) return;

    modalImage.src = path;
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");

    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }

  function closePhoto() {
    if (
      !modal ||
      !modalImage ||
      !modal.classList.contains("active")
    ) return;

    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = previousOverflow;

    setTimeout(() => {
      if (!modal.classList.contains("active")) {
        modalImage.src = "";
      }
    }, 350);
  }

  photoItems.forEach(item => {
    item.addEventListener("click", () => {
      openPhoto(item.dataset.photo);
    });

    item.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPhoto(item.dataset.photo);
      }
    });
  });

  if (closeButton) {
    closeButton.addEventListener("click", closePhoto);
  }

  if (overlay) {
    overlay.addEventListener("click", closePhoto);
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePhoto();
  });

  /* 6. ИНТЕРАКТИВ: СЛАЙДЕР ДО/ПОСЛЕ */
  const slider = document.getElementById("comparisonSlider");
  const wireframeLayer = document.getElementById("wireframeLayer");
  const sliderHandle = document.getElementById("sliderHandle");

  if (slider && wireframeLayer && sliderHandle) {
    let isDragging = false;

    const updateSlider = (clientX) => {
      const rect = slider.getBoundingClientRect();

      let percentage =
        ((clientX - rect.left) / rect.width) * 100;

      percentage = Math.max(2, Math.min(98, percentage));

      wireframeLayer.style.width = `${percentage}%`;
      sliderHandle.style.left = `${percentage}%`;
    };

    slider.addEventListener("mousedown", (event) => {
      isDragging = true;
      updateSlider(event.clientX);
      event.preventDefault();
    });

    window.addEventListener("mousemove", (event) => {
      if (isDragging) {
        event.preventDefault();
        updateSlider(event.clientX);
      }
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
    });

    slider.addEventListener("touchstart", (event) => {
      isDragging = true;
      updateSlider(event.touches[0].clientX);
    }, { passive: true });

    window.addEventListener("touchmove", (event) => {
      if (isDragging) {
        updateSlider(event.touches[0].clientX);
        event.preventDefault();
      }
    }, { passive: false });

    window.addEventListener("touchend", () => {
      isDragging = false;
    });

    wireframeLayer.style.width = "50%";
    sliderHandle.style.left = "50%";
  }

  /* 7. 3D-ВРАЩЕНИЕ ПЛАСТИКОВОГО ДЕРЖАТЕЛЯ */
  const badgeCard = document.getElementById("badgeCard");

  if (badgeCard) {
    let rotateX = 4;
    let rotateY = -12;
    let targetX = 4;
    let targetY = -12;

    let isDragging = false;
    let isIdle = true;
    let idleTimer = null;

    let lastPointerX = 0;
    let lastPointerY = 0;
    let velocityX = 0;
    let velocityY = 0;
    let rafId = null;

    function applyTransform() {
      badgeCard.style.transform =
        `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    }

    function startIdle() {
      if (isIdle) return;

      isIdle = true;
      badgeCard.classList.add("is-idle");
      badgeCard.style.transform = "";
    }

    function stopIdle() {
      if (!isIdle) return;

      isIdle = false;
      badgeCard.classList.remove("is-idle");

      const computed = window.getComputedStyle(badgeCard);
      const matrix = computed.transform;

      if (matrix && matrix !== "none") {
        const values =
          matrix.match(/matrix3d\((.+)\)/) ||
          matrix.match(/matrix\((.+)\)/);

        if (values) {
          const parts = values[1].split(",").map(parseFloat);

          if (parts.length === 6) {
            rotateY = Math.atan2(parts[2], parts[0]) * 180 / Math.PI;
          } else if (parts.length === 16) {
            rotateY = Math.atan2(parts[2], parts[0]) * 180 / Math.PI;
          }
        }
      }

      targetX = rotateX;
      targetY = rotateY;
      applyTransform();
    }

    function scheduleIdle() {
      clearTimeout(idleTimer);

      idleTimer = setTimeout(() => {
        if (!isDragging) startIdle();
      }, 2500);
    }

    badgeCard.classList.add("is-idle");

    badgeCard.addEventListener("pointerdown", (event) => {
      isDragging = true;
      stopIdle();
      clearTimeout(idleTimer);

      lastPointerX = event.clientX;
      lastPointerY = event.clientY;

      velocityX = 0;
      velocityY = 0;

      badgeCard.setPointerCapture(event.pointerId);
      badgeCard.style.transition = "none";
    });

    badgeCard.addEventListener("pointermove", (event) => {
      if (!isDragging) return;

      const dx = event.clientX - lastPointerX;
      const dy = event.clientY - lastPointerY;

      velocityY = dx * 0.6;
      velocityX = -dy * 0.4;

      targetY += velocityY;
      targetX += velocityX;

      targetX = Math.max(-60, Math.min(60, targetX));

      rotateX = targetX;
      rotateY = targetY;

      applyTransform();

      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    });

    function endDrag() {
      if (!isDragging) return;

      isDragging = false;
      badgeCard.style.transition = "transform 0.15s ease-out";

      function inertia() {
        if (isDragging) return;

        if (
          Math.abs(velocityX) < 0.05 &&
          Math.abs(velocityY) < 0.05
        ) {
          scheduleIdle();
          return;
        }

        velocityX *= 0.92;
        velocityY *= 0.92;

        targetX += velocityX;
        targetY += velocityY;

        targetX = Math.max(-60, Math.min(60, targetX));

        rotateX = targetX;
        rotateY = targetY;

        applyTransform();

        rafId = requestAnimationFrame(inertia);
      }

      cancelAnimationFrame(rafId);
      inertia();
    }

    badgeCard.addEventListener("pointerup", endDrag);
    badgeCard.addEventListener("pointercancel", endDrag);
    badgeCard.addEventListener("lostpointercapture", endDrag);

    badgeCard.addEventListener("dblclick", () => {
      cancelAnimationFrame(rafId);

      isDragging = false;

      targetX = 4;
      targetY = -12;
      rotateX = targetX;
      rotateY = targetY;

      badgeCard.style.transition =
        "transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)";

      applyTransform();

      setTimeout(() => {
        badgeCard.style.transition = "";
        startIdle();
      }, 800);
    });

    badgeCard.addEventListener("pointerenter", () => {
      if (!isDragging) stopIdle();
    });

    badgeCard.addEventListener("pointerleave", () => {
      if (!isDragging) scheduleIdle();
    });
  }

  /* 8. ИНТЕРАКТИВ ФОРМЫ ОБРАТНОЙ СВЯЗИ */

  const contactFormCard = document.querySelector(
    ".contact-form-section"
  );

  const contactForm = document.getElementById("contact-form");
  const submitButton = contactForm
    ? contactForm.querySelector(".form-submit")
    : null;

  const formStatus = document.getElementById("form-status");

  const FORM_ID = "qyl7i06v791";

  // Световое пятно двигается за курсором по форме
  if (contactFormCard) {
    contactFormCard.addEventListener("pointermove", (event) => {
      const rect = contactFormCard.getBoundingClientRect();

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      contactFormCard.style.setProperty("--mouse-x", `${x}px`);
      contactFormCard.style.setProperty("--mouse-y", `${y}px`);
    });
  }

  // Кнопка немного следует за курсором
  if (submitButton) {
    submitButton.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;

      const rect = submitButton.getBoundingClientRect();

      const x =
        (event.clientX - rect.left - rect.width / 2) * 0.07;

      const y =
        (event.clientY - rect.top - rect.height / 2) * 0.07;

      submitButton.style.setProperty("--button-x", `${x}px`);
      submitButton.style.setProperty("--button-y", `${y}px`);
    });

    submitButton.addEventListener("pointerleave", () => {
      submitButton.style.setProperty("--button-x", "0px");
      submitButton.style.setProperty("--button-y", "0px");
    });
  }

  // Настоящая отправка через Forminit
  if (contactForm && submitButton && formStatus) {
    const buttonText = submitButton.querySelector("span:first-child");
    const originalButtonText = buttonText
      ? buttonText.textContent
      : "Отправить сообщение";

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      if (typeof Forminit === "undefined") {
        formStatus.textContent =
          "Не удалось загрузить сервис отправки. Обнови страницу и попробуй ещё раз.";

        formStatus.className = "form-status is-error";
        return;
      }

      submitButton.disabled = true;

      if (buttonText) {
        buttonText.textContent = "Отправляем...";
      }

      submitButton.classList.add("is-sending");

      formStatus.textContent = "Сообщение отправляется...";
      formStatus.className = "form-status is-loading";

      try {
        const forminit = new Forminit();
        const formData = new FormData(contactForm);

        const { data, error } = await forminit.submit(
          FORM_ID,
          formData
        );

        if (error) {
          throw new Error(
            error.message || "Не удалось отправить сообщение."
          );
        }

        formStatus.innerHTML = `
          <span class="success-icon">✓</span>
          <span class="success-title">Сообщение отправлено!</span>
          <span class="success-text">
            Спасибо за обращение. Я скоро с тобой свяжусь.
          </span>
        `;

        formStatus.className = "form-status is-success";

        contactForm.reset();

        if (buttonText) {
          buttonText.textContent = "Отправлено";
        }

        submitButton.classList.remove("is-sending");
        submitButton.classList.add("is-success");

      } catch (error) {
        formStatus.textContent =
          error.message ||
          "Что-то пошло не так. Попробуй отправить сообщение ещё раз.";

        formStatus.className = "form-status is-error";

        submitButton.disabled = false;
        submitButton.classList.remove("is-sending");

        if (buttonText) {
          buttonText.textContent = originalButtonText;
        }
      }
    });
  }

  /* 9. ОТЗЫВЫ ИЗ SUPABASE — ЖИВАЯ ЛЕНТА */

  const SUPABASE_URL = "https://hyvftlliayjgvcbkjdyc.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_8bLmBsS95ZgteW_jxPhlNQ_iaYlm5oM";

  let supabaseClient = null;

  if (
    window.supabase &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes("PASTE")
  ) {
    supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY
    );
  }

  const reviewsTrack = document.getElementById("reviewsTrack");
  const reviewPrev = document.getElementById("reviewPrev");
  const reviewNext = document.getElementById("reviewNext");
  const reviewsDots = document.getElementById("reviewsDots");
  const reviewsNote = document.getElementById("reviewsNote");
  const reviewForm = document.getElementById("reviewForm");
  const reviewName = document.getElementById("reviewName");
  const reviewText = document.getElementById("reviewText");
  const reviewSubmit = document.getElementById("reviewSubmit");
  const reviewFormStatus = document.getElementById("reviewFormStatus");

  let reviewItems = [];
  let currentReview = 0;

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getVisibleReviews() {
    if (window.innerWidth <= 650) return 1;
    if (window.innerWidth <= 1000) return 2;
    return 3;
  }

  function reviewCardHtml(review, index) {
    const name = escapeHtml(review.name || "Гость");
    const text = escapeHtml(review.text || "");
    const initial = (name.trim().charAt(0) || "Г").toUpperCase();
    const num = String(index + 1).padStart(2, "0");

    return `
      <article class="review-card">
        <span class="review-quote">“</span>
        <span class="review-number">REV-${num}</span>
        <div class="review-empty">
          <div class="review-empty-icon">✦</div>
          <p>${text}</p>
        </div>
        <div class="review-author">
          <div class="review-avatar">${initial}</div>
          <div>
            <strong>${name}</strong>
            <span>гость сайта</span>
          </div>
        </div>
      </article>`;
  }

  function placeholderCardHtml() {
    return `
      <article class="review-card">
        <span class="review-quote">“</span>
        <span class="review-number">REV-??</span>
        <div class="review-empty">
          <div class="review-empty-icon">✦</div>
          <h3>Пока пусто</h3>
          <p>Стань первым, кто оставит отзыв на этом сайте.</p>
        </div>
        <div class="review-author">
          <div class="review-avatar">?</div>
          <div>
            <strong>Ты?</strong>
            <span>первый гость</span>
          </div>
        </div>
      </article>`;
  }

  function buildDots() {
    if (!reviewsDots || !reviewsTrack) return;

    const visible = getVisibleReviews();
    const count = reviewsTrack.querySelectorAll(".review-card").length;
    const pages = Math.max(1, count - visible + 1);

    reviewsDots.innerHTML = "";

    for (let i = 0; i < pages; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "review-dot";
      dot.setAttribute("aria-label", `Отзывы, страница ${i + 1}`);
      dot.addEventListener("click", () => {
        currentReview = i;
        updateReviews();
      });
      reviewsDots.appendChild(dot);
    }
  }

  function updateReviews() {
    if (!reviewsTrack) return;

    const cards = [...reviewsTrack.querySelectorAll(".review-card")];
    if (!cards.length) return;

    const visible = getVisibleReviews();
    const maxIndex = Math.max(0, cards.length - visible);

    currentReview = Math.max(0, Math.min(currentReview, maxIndex));

    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(reviewsTrack).gap) || 0;

    reviewsTrack.style.transform =
      `translateX(-${currentReview * (cardWidth + gap)}px)`;

    if (reviewPrev) reviewPrev.disabled = currentReview === 0;
    if (reviewNext) reviewNext.disabled = currentReview === maxIndex;

    if (reviewsDots) {
      [...reviewsDots.children].forEach((dot, index) => {
        dot.classList.toggle("active", index === currentReview);
      });
    }
  }

  function renderReviews() {
    if (!reviewsTrack) return;

    if (!reviewItems.length) {
      reviewsTrack.innerHTML =
        placeholderCardHtml() + placeholderCardHtml() + placeholderCardHtml();
    } else {
      reviewsTrack.innerHTML =
        reviewItems.map((r, i) => reviewCardHtml(r, i)).join("");
    }

    buildDots();
    updateReviews();
  }

  async function loadReviews() {
    if (!reviewsTrack) return;

    if (!supabaseClient) {
      if (reviewsNote) {
        reviewsNote.textContent =
          "Отзывы пока не подключены: вставь anon-ключ Supabase в script.js";
      }
      renderReviews();
      return;
    }

    const { data, error } = await supabaseClient
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      if (reviewsNote) {
        reviewsNote.textContent =
          "Не удалось загрузить отзывы. Проверь таблицу и политики в Supabase.";
      }
      renderReviews();
      return;
    }

    reviewItems = data || [];
    renderReviews();

    if (reviewsNote) {
      reviewsNote.textContent = reviewItems.length
        ? `Всего отзывов: ${reviewItems.length}`
        : "Отзывов пока нет — стань первым!";
    }
  }

  function setReviewFormStatus(message, type) {
    if (!reviewFormStatus) return;
    reviewFormStatus.textContent = message;
    reviewFormStatus.className =
      `review-form-status${type ? ` is-${type}` : ""}`;
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();

    if (!supabaseClient) {
      setReviewFormStatus(
        "Отзывы не подключены: вставь anon-ключ Supabase в script.js",
        "error"
      );
      return;
    }

    const name = reviewName ? reviewName.value.trim() : "";
    const text = reviewText ? reviewText.value.trim() : "";

    if (name.length < 2 || text.length < 3) {
      setReviewFormStatus("Заполни имя и текст отзыва.", "error");
      return;
    }

    if (reviewSubmit) {
      reviewSubmit.disabled = true;
      const label = reviewSubmit.querySelector("span:first-child");
      if (label) label.textContent = "Отправляем...";
    }

    setReviewFormStatus("Публикуем отзыв...", "");

    const { error } = await supabaseClient
  .from("reviews")
  .insert({ name, text });

    if (reviewSubmit) {
      reviewSubmit.disabled = false;
      const label = reviewSubmit.querySelector("span:first-child");
      if (label) label.textContent = "Оставить отзыв";
    }

    if (error) {
      setReviewFormStatus(
        "Не получилось опубликовать. Попробуй ещё раз чуть позже.",
        "error"
      );
      return;
    }

    // Мгновенно показываем новый отзыв на сайте
    reviewItems.unshift({
  name,
  text,
  created_at: new Date().toISOString()
});

    currentReview = 0;
    renderReviews();

    if (reviewForm) reviewForm.reset();
    setReviewFormStatus("Спасибо! Твой отзыв уже на сайте ✳", "success");

    if (reviewsNote) {
      reviewsNote.textContent = `Всего отзывов: ${reviewItems.length}`;
    }
  }

  // Подписка на новые отзывы в реальном времени
  function subscribeToReviews() {
    if (!supabaseClient) return;

    try {
      supabaseClient
        .channel("reviews-live")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "reviews" },
          (payload) => {
            const fresh = payload.new;
            if (fresh && !reviewItems.some((item) => item.id === fresh.id)) {
              reviewItems.unshift(fresh);
              renderReviews();
              if (reviewsNote) {
                reviewsNote.textContent = `Всего отзывов: ${reviewItems.length}`;
              }
            }
          }
        )
        .subscribe();
    } catch (error) {
      // Realtime не критичен: отзывы и так подгрузятся при следующем заходе
    }
  }

  if (reviewsTrack) {
    if (reviewPrev) {
      reviewPrev.addEventListener("click", () => {
        currentReview--;
        updateReviews();
      });
    }

    if (reviewNext) {
      reviewNext.addEventListener("click", () => {
        currentReview++;
        updateReviews();
      });
    }

    window.addEventListener("resize", () => {
      buildDots();
      updateReviews();
    });

    if (reviewForm) {
      reviewForm.addEventListener("submit", handleReviewSubmit);
    }

    renderReviews();
    loadReviews();
    subscribeToReviews();
  }

});