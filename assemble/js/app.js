/* ============================================
   Halvorsen Bygg – Scroll-Driven Animation
   ============================================ */

(function () {
  "use strict";

  const FRAME_COUNT = 121;
  const FRAME_SPEED = 2.0;
  const IMAGE_SCALE = 0.85;
  const FRAME_PATH = "frames/frame_";
  const FRAME_EXT = ".jpg";

  // DOM
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  const heroSection = document.getElementById("hero");
  const canvasWrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const scrollContainer = document.getElementById("scroll-container");
  const darkOverlay = document.getElementById("dark-overlay");
  const header = document.querySelector(".site-header");

  // State
  const frames = [];
  let currentFrame = 0;
  let bgColor = "#0a0a0a";
  let loaded = 0;

  // ---- Canvas Sizing ----
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.scale(dpr, dpr);
    drawFrame(currentFrame);
  }

  // ---- Background Color Sampling ----
  function sampleBgColor(img) {
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = img.naturalWidth;
    sampleCanvas.height = img.naturalHeight;
    const sCtx = sampleCanvas.getContext("2d");
    sCtx.drawImage(img, 0, 0);
    const px = sCtx.getImageData(2, 2, 1, 1).data;
    return "rgb(" + px[0] + "," + px[1] + "," + px[2] + ")";
  }

  // ---- Draw Frame ----
  function drawFrame(index) {
    const img = frames[index];
    if (!img || !img.complete) return;

    const dpr = window.devicePixelRatio || 1;
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // ---- Frame Preloader ----
  function frameSrc(i) {
    const num = String(i + 1).padStart(4, "0");
    return FRAME_PATH + num + FRAME_EXT;
  }

  function loadFrames() {
    return new Promise(function (resolve) {
      let loadedCount = 0;

      for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.src = frameSrc(i);
        frames[i] = img;

        img.onload = function () {
          loadedCount++;
          const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
          loaderBar.style.width = pct + "%";
          loaderPercent.textContent = pct + "%";

          // Sample bg color every 20 frames
          if (loadedCount % 20 === 0 || loadedCount === 1) {
            bgColor = sampleBgColor(img);
          }

          if (loadedCount === FRAME_COUNT) {
            resolve();
          }
        };

        img.onerror = function () {
          loadedCount++;
          if (loadedCount === FRAME_COUNT) {
            resolve();
          }
        };
      }
    });
  }

  // ---- Lenis Smooth Scroll ----
  function initLenis() {
    const lenis = new Lenis({
      duration: 1.2,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    return lenis;
  }

  // ---- Hero Circle-Wipe Transition ----
  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) {
        const p = self.progress;

        // Hero fades out
        const heroOpacity = Math.max(0, 1 - p * 15);
        heroSection.style.opacity = heroOpacity;
        heroSection.style.pointerEvents = heroOpacity > 0.1 ? "auto" : "none";

        // Canvas circle wipe reveal
        const wipeStart = 0.005;
        const wipeEnd = 0.07;
        const wipeProgress = Math.min(1, Math.max(0, (p - wipeStart) / (wipeEnd - wipeStart)));
        const radius = wipeProgress * 80;
        canvasWrap.style.clipPath = "circle(" + radius + "% at 50% 50%)";
      },
    });
  }

  // ---- Frame-to-Scroll Binding ----
  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(
          Math.floor(accelerated * FRAME_COUNT),
          FRAME_COUNT - 1
        );
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(function () {
            drawFrame(currentFrame);
          });
        }
      },
    });
  }

  // ---- Section Animation System ----
  function initSections() {
    const sections = document.querySelectorAll(".scroll-section");

    sections.forEach(function (section) {
      const type = section.dataset.animation;
      const persist = section.dataset.persist === "true";
      const enter = parseFloat(section.dataset.enter) / 100;
      const leave = parseFloat(section.dataset.leave) / 100;

      const children = section.querySelectorAll(
        ".section-label, .section-heading, .section-body, .section-note, .cta-button, .stat"
      );

      const tl = gsap.timeline({ paused: true });

      switch (type) {
        case "fade-up":
          tl.from(children, {
            y: 50,
            opacity: 0,
            stagger: 0.12,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "slide-left":
          tl.from(children, {
            x: -80,
            opacity: 0,
            stagger: 0.14,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "slide-right":
          tl.from(children, {
            x: 80,
            opacity: 0,
            stagger: 0.14,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "scale-up":
          tl.from(children, {
            scale: 0.85,
            opacity: 0,
            stagger: 0.12,
            duration: 1.0,
            ease: "power2.out",
          });
          break;
        case "stagger-up":
          tl.from(children, {
            y: 60,
            opacity: 0,
            stagger: 0.15,
            duration: 0.8,
            ease: "power3.out",
          });
          break;
        case "clip-reveal":
          tl.from(children, {
            clipPath: "inset(100% 0 0 0)",
            opacity: 0,
            stagger: 0.15,
            duration: 1.2,
            ease: "power4.inOut",
          });
          break;
      }

      let isActive = false;

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: function (self) {
          const p = self.progress;
          const fadeRange = 0.03;
          const inRange = p >= enter - fadeRange;
          const fullyIn = p >= enter;

          if (persist) {
            // Persist: show once we enter, hide if we scroll back before enter
            if (fullyIn && !isActive) {
              section.classList.add("active");
              tl.play();
              isActive = true;
            } else if (p < enter - fadeRange && isActive) {
              section.classList.remove("active");
              tl.reverse();
              isActive = false;
            }
          } else {
            // Normal: show between enter-leave, hide outside
            if (fullyIn && p <= leave && !isActive) {
              section.classList.add("active");
              tl.play();
              isActive = true;
            } else if ((p > leave || p < enter) && isActive) {
              section.classList.remove("active");
              tl.reverse();
              isActive = false;
            }
          }
        },
      });
    });
  }

  // ---- Counter Animations ----
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach(function (el) {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0");
      const obj = { val: 0 };

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: function (self) {
          const statsSection = el.closest(".scroll-section");
          const enter = parseFloat(statsSection.dataset.enter) / 100;
          const leave = parseFloat(statsSection.dataset.leave) / 100;
          const p = self.progress;

          if (p >= enter && p <= leave) {
            const localProgress = Math.min(1, (p - enter) / ((leave - enter) * 0.6));
            const eased = 1 - Math.pow(1 - localProgress, 3);
            const val = target * eased;
            el.textContent = decimals > 0
              ? val.toFixed(decimals)
              : Math.round(val);
          }
        },
      });
    });
  }

  // ---- Dark Overlay ----
  function initDarkOverlay() {
    const statsSection = document.querySelector(".section-stats");
    if (!statsSection) return;

    const enter = parseFloat(statsSection.dataset.enter) / 100;
    const leave = parseFloat(statsSection.dataset.leave) / 100;
    const fadeRange = 0.04;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) {
        const p = self.progress;
        let opacity = 0;

        if (p >= enter - fadeRange && p < enter) {
          opacity = 0.9 * ((p - (enter - fadeRange)) / fadeRange);
        } else if (p >= enter && p <= leave) {
          opacity = 0.9;
        } else if (p > leave && p <= leave + fadeRange) {
          opacity = 0.9 * (1 - (p - leave) / fadeRange);
        }

        darkOverlay.style.opacity = opacity;
      },
    });
  }

  // ---- Horizontal Marquee ----
  function initMarquee() {
    document.querySelectorAll(".marquee-wrap").forEach(function (el) {
      const speed = parseFloat(el.dataset.scrollSpeed) || -30;
      const text = el.querySelector(".marquee-text");

      gsap.to(text, {
        xPercent: speed,
        ease: "none",
        scrollTrigger: {
          trigger: scrollContainer,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      });

      // Fade marquee in and out
      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: function (self) {
          const p = self.progress;
          // Visible between 20% and 80%
          let opacity = 0;
          if (p >= 0.15 && p <= 0.85) {
            const fadeIn = Math.min(1, (p - 0.15) / 0.05);
            const fadeOut = Math.min(1, (0.85 - p) / 0.05);
            opacity = Math.min(fadeIn, fadeOut);
          }
          el.style.opacity = opacity;
        },
      });
    });
  }

  // ---- Header Scroll Effect ----
  function initHeader() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) {
        if (self.progress > 0.02) {
          header.classList.add("scrolled");
        } else {
          header.classList.remove("scrolled");
        }
      },
    });
  }

  // ---- Hero Word Animation ----
  function animateHero() {
    const words = document.querySelectorAll(".hero-heading .word");
    const label = document.querySelector(".hero-standalone .section-label");
    const tagline = document.querySelector(".hero-tagline");
    const indicator = document.querySelector(".scroll-indicator");

    const tl = gsap.timeline({ delay: 0.3 });

    tl.from(label, {
      y: 20,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
    })
      .from(
        words,
        {
          y: 60,
          opacity: 0,
          stagger: 0.1,
          duration: 0.9,
          ease: "power3.out",
        },
        "-=0.4"
      )
      .from(
        tagline,
        {
          y: 30,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
        },
        "-=0.5"
      )
      .from(
        indicator,
        {
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
        },
        "-=0.3"
      );
  }

  // ---- Init ----
  async function init() {
    gsap.registerPlugin(ScrollTrigger);

    // Load frames
    await loadFrames();

    // Resize canvas
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Draw first frame
    drawFrame(0);

    // Hide loader
    loader.classList.add("hidden");

    // Init Lenis
    initLenis();

    // Animate hero
    animateHero();

    // Init all scroll-driven features
    initHeroTransition();
    initFrameScroll();
    initSections();
    initCounters();
    initDarkOverlay();
    initMarquee();
    initHeader();
  }

  // Start
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
