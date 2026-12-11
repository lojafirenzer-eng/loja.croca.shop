// Módulo isolado: Vídeo "3 · Drageado" reproduzido automaticamente na abertura da loja
// dentro da galeria principal (.gallery__main), preservando integralmente as miniaturas
// de fotos e a troca de imagem ao selecionar cada sabor.

const DRAGEADO_VIDEO = "/assets/aistudio/Video_Project_1__5__b4216189.mp4";
const DRAGEADO_POSTER = "/croca/video/hero-drageado-poster.webp";

export function mountHeroVideo() {
  const galleryMain = document.querySelector("#comprar .gallery__main");
  const thumbsWrap = document.querySelector("#comprar .gallery__thumbs");
  if (!galleryMain || !thumbsWrap || galleryMain.querySelector("[data-cm-hero-video]")) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Create overlay video layer inside .gallery__main without removing the original <img>
  const layer = document.createElement("div");
  layer.className = "cm-hero-video is-active";
  layer.setAttribute("data-cm-hero-video", "");
  layer.innerHTML = `
    <video
      class="cm-hero-video__el"
      autoplay
      muted
      playsinline
      loop
      preload="auto"
      poster="${DRAGEADO_POSTER}"
      aria-label="Drageado: cada morango ganha camadas de chocolate até formar a casquinha"
    >
      <source src="${DRAGEADO_VIDEO}" type="video/mp4">
    </video>
    <div class="cm-hero-video__caption">
      <strong>Drageado</strong> · Cada morango ganha camadas de chocolate até formar a casquinha.
    </div>
    <button type="button" class="sound-btn cm-hero-video__sound" data-cm-hero-sound aria-pressed="false">
      <span class="sound-btn__icon" aria-hidden="true">🔇</span>
      <span data-cm-sound-text>Ouvir</span>
    </button>`;

  galleryMain.appendChild(layer);

  const video = layer.querySelector("video");
  const soundBtn = layer.querySelector("[data-cm-hero-sound]");
  const soundIcon = layer.querySelector(".sound-btn__icon");
  const soundText = layer.querySelector("[data-cm-sound-text]");

  // Add a dedicated "Vídeo Drageado" thumb at the start of .gallery__thumbs so the shopper
  // can switch freely between the Drageado video and all product packaging photos.
  const videoThumb = document.createElement("button");
  videoThumb.type = "button";
  videoThumb.className = "cm-video-thumb is-active";
  videoThumb.setAttribute("data-cm-video-thumb", "");
  videoThumb.setAttribute("aria-label", "Ver vídeo Drageado");
  videoThumb.innerHTML = `
    <img src="${DRAGEADO_POSTER}" alt="" width="120" height="120" loading="eager">
    <span class="cm-video-thumb__play" aria-hidden="true">▶</span>`;

  // Deactivate the initial photo thumb while video is active on load
  thumbsWrap.querySelectorAll("[data-gallery-thumb]").forEach((b) => b.classList.remove("is-active"));
  thumbsWrap.prepend(videoThumb);

  function showVideo() {
    layer.classList.add("is-active");
    thumbsWrap.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === videoThumb));
    if (video && !reduce) {
      const p = video.play();
      if (p) p.catch(() => {});
    }
  }

  function hideVideo() {
    layer.classList.remove("is-active");
    videoThumb.classList.remove("is-active");
    if (video) video.pause();
  }

  videoThumb.addEventListener("click", (e) => {
    e.preventDefault();
    showVideo();
  });

  // Hide the video overlay whenever the customer clicks any original photo thumbnail
  thumbsWrap.addEventListener("click", (e) => {
    const photoThumb = e.target.closest("[data-gallery-thumb]");
    if (photoThumb) hideVideo();
  });

  // Hide the video overlay whenever the customer picks a flavor in the original picker
  const picker = document.querySelector("[data-flavor-picker]");
  if (picker) {
    picker.addEventListener("click", (e) => {
      if (e.target.closest(".flavor")) hideVideo();
    });
  }

  // Also hide when "Escolher" on any catalog card scrolls back up to show that flavor
  document.querySelectorAll("[data-pick]").forEach((btn) => {
    btn.addEventListener("click", hideVideo);
  });

  // Sound toggle on hero video
  if (soundBtn && video) {
    soundBtn.addEventListener("click", () => {
      video.muted = !video.muted;
      if (!video.muted) {
        video.currentTime = 0;
        const p = video.play();
        if (p) p.catch(() => {});
      }
      soundBtn.setAttribute("aria-pressed", String(!video.muted));
      if (soundIcon) soundIcon.textContent = video.muted ? "🔇" : "🔊";
      if (soundText) soundText.textContent = video.muted ? "Ouvir" : "Som ligado";
    });
  }

  // Trigger autoplay immediately on entry (muted autoplay is universally allowed)
  if (video && !reduce) {
    video.muted = true;
    const p = video.play();
    if (p) p.catch(() => {});
  }
}
