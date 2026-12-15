// Daftar lagu: simpan file mp3 di folder "music", lalu tulis di sini.
// Kalau daftar lagumu sudah lebih banyak, pakai daftarmu sendiri di bagian ini.
const lagu = [
  { judul: "Calm Morning", artis: "Nama Artis", file: "music/musikcalm-morning.mp3.mp3" },
  { judul: "sonin", artis: "Nama Artis", file: "music/sosin-background-music-650340.mp3" },
];

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const disc = $("disc");
const judul = $("judul");
const artis = $("artis");
const btnPlay = $("btnPlay");
const seek = $("seek");
const volume = $("volume");
const listEl = $("playlist");
const cari = $("cari");
const kosong = $("kosong");

let indeks = -1;   // lagu yang sedang dipilih (-1 = belum ada)
let acak = false;
let ulang = false;

// Favorit disimpan di browser (localStorage) berdasarkan nama file lagu
const KUNCI = "musik-favorit";
let favorit = [];
try {
  favorit = JSON.parse(localStorage.getItem(KUNCI)) || [];
} catch (e) {
  favorit = [];
}
let hanyaFavorit = false;

function simpanFavorit() {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(favorit));
  } catch (e) {
    // Penyimpanan tidak tersedia: favorit hanya berlaku selama halaman terbuka
  }
}

function ubahFavorit(file) {
  const pos = favorit.indexOf(file);
  if (pos >= 0) favorit.splice(pos, 1);
  else favorit.push(file);
  simpanFavorit();
  tampilkanDaftar();
}

function format(detik) {
  if (!isFinite(detik)) return "0:00";
  const m = Math.floor(detik / 60);
  const s = Math.floor(detik % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function tampilkanDaftar() {
  const kata = cari.value.trim().toLowerCase();
  listEl.innerHTML = "";
  let jumlah = 0;

  lagu.forEach((l, i) => {
    if (!(l.judul + " " + l.artis).toLowerCase().includes(kata)) return;
    if (hanyaFavorit && !favorit.includes(l.file)) return;
    jumlah++;

    const li = document.createElement("li");
    if (i === indeks) li.classList.add("aktif");

    const tombol = document.createElement("button");
    tombol.className = "pilih";
    tombol.textContent = l.judul;
    const kecil = document.createElement("small");
    kecil.textContent = l.artis;
    tombol.appendChild(kecil);
    tombol.addEventListener("click", () => {
      konteks = null; // keluar dari playlist, kembali ke semua lagu
      putarLagu(i);
    });

    const suka = favorit.includes(l.file);
    const hati = document.createElement("button");
    hati.className = "fav";
    hati.textContent = suka ? "♥" : "♡";
    hati.setAttribute("aria-pressed", suka);
    hati.setAttribute("aria-label", (suka ? "Hapus dari favorit: " : "Tambah ke favorit: ") + l.judul);
    hati.addEventListener("click", () => ubahFavorit(l.file));

    li.appendChild(tombol);
    li.appendChild(hati);
    listEl.appendChild(li);
  });

  kosong.textContent = hanyaFavorit && !kata
    ? "Belum ada lagu favorit. Tekan ♡ pada sebuah lagu untuk menambahkannya."
    : "Lagu tidak ditemukan.";
  kosong.hidden = jumlah > 0;
}

function putarLagu(i) {
  indeks = i;
  const l = lagu[i];
  audio.src = l.file;
  judul.textContent = l.judul;
  artis.textContent = l.artis;
  perbaruiSumber();
  tampilkanDaftar();
  audio.play().catch(() => {
    artis.textContent = "File tidak ditemukan: " + l.file;
  });
}

// Nomor lagu yang sedang tampil: semua, atau favorit saja
function daftarAktif() {
  const p = konteks && playlists.find((x) => x.id === konteks);
  if (p) {
    return p.lagu
      .map((f) => lagu.findIndex((l) => l.file === f))
      .filter((i) => i >= 0);
  }
  return lagu
    .map((_, i) => i)
    .filter((i) => !hanyaFavorit || favorit.includes(lagu[i].file));
}

function berikutnya() {
  const pool = daftarAktif();
  if (pool.length === 0) return;
  if (acak) {
    putarLagu(pool[Math.floor(Math.random() * pool.length)]);
  } else {
    const pos = pool.indexOf(indeks);
    putarLagu(pool[(pos + 1) % pool.length]);
  }
}

function sebelumnya() {
  const pool = daftarAktif();
  if (pool.length === 0) return;
  const pos = pool.indexOf(indeks);
  if (pos < 0) return putarLagu(pool[0]);
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  putarLagu(pool[(pos - 1 + pool.length) % pool.length]);
}

// Tombol kontrol
btnPlay.addEventListener("click", () => {
  if (indeks < 0) return putarLagu(0);
  if (audio.paused) audio.play();
  else audio.pause();
});
$("btnNext").addEventListener("click", berikutnya);
$("btnPrev").addEventListener("click", sebelumnya);

$("btnAcak").addEventListener("click", (e) => {
  acak = !acak;
  e.currentTarget.setAttribute("aria-pressed", acak);
});
$("btnUlang").addEventListener("click", (e) => {
  ulang = !ulang;
  e.currentTarget.setAttribute("aria-pressed", ulang);
});

// Peristiwa dari elemen audio
audio.addEventListener("play", () => {
  btnPlay.textContent = "⏸";
  btnPlay.title = "Jeda";
  disc.classList.add("berputar");
});
audio.addEventListener("pause", () => {
  btnPlay.textContent = "▶";
  btnPlay.title = "Putar";
  disc.classList.remove("berputar");
});
audio.addEventListener("ended", () => {
  if (ulang) {
    audio.currentTime = 0;
    audio.play();
  } else {
    berikutnya();
  }
});
audio.addEventListener("loadedmetadata", () => {
  $("durasi").textContent = format(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  $("waktuSekarang").textContent = format(audio.currentTime);
  if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
});

// Geser posisi lagu, volume, dan pencarian
seek.addEventListener("input", () => {
  if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
});
volume.addEventListener("input", () => {
  audio.volume = volume.value;
});
cari.addEventListener("input", tampilkanDaftar);

function aturFilter(favoritSaja) {
  hanyaFavorit = favoritSaja;
  $("filterSemua").setAttribute("aria-pressed", !favoritSaja);
  $("filterFavorit").setAttribute("aria-pressed", favoritSaja);
  tampilkanDaftar();
}
$("filterSemua").addEventListener("click", () => aturFilter(false));
$("filterFavorit").addEventListener("click", () => aturFilter(true));

// ---------- Playlist ----------
const KUNCI_PL = "musik-playlist";

function bacaPlaylist() {
  try {
    const data = JSON.parse(localStorage.getItem(KUNCI_PL));
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

let playlists = bacaPlaylist(); // [{ id, nama, lagu: [file, ...] }]
let konteks = null;             // id playlist yang sedang diputar (null = semua lagu)
let aksi = null;                // { id, jenis: "ganti" | "hapus" } untuk playlist yang sedang diubah

function simpanPlaylist() {
  try {
    localStorage.setItem(KUNCI_PL, JSON.stringify(playlists));
  } catch (e) {
    // Penyimpanan tidak tersedia: playlist hanya berlaku selama halaman terbuka
  }
  perbaruiSumber();
  tampilkanPlaylist();
}

// Pembuat elemen singkat, contoh: el("button", { class: "kecil", onclick: fn }, "Teks")
function el(tag, attrs = {}, ...anak) {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === "onclick") e.addEventListener("click", attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  anak.forEach((a) => e.append(a));
  return e;
}

function perbaruiSumber() {
  const p = konteks && playlists.find((x) => x.id === konteks);
  $("sumber").textContent = p ? "Playlist: " + p.nama : "Semua lagu";
}

function setTab(nama) {
  const pl = nama === "playlist";
  $("viewPemutar").hidden = pl;
  $("viewPlaylist").hidden = !pl;
  $("tabPemutar").setAttribute("aria-pressed", !pl);
  $("tabPlaylist").setAttribute("aria-pressed", pl);
}

function putarPlaylist(id) {
  const p = playlists.find((x) => x.id === id);
  if (!p) return;
  konteks = id;
  const pool = daftarAktif();
  if (pool.length === 0) {
    konteks = null;
    $("pesanPlaylist").textContent = `Playlist "${p.nama}" masih kosong. Tambahkan lagu dulu.`;
    return;
  }
  $("pesanPlaylist").textContent = "";
  putarLagu(pool[0]);
  setTab("pemutar");
}

function tampilkanPlaylist() {
  const wadah = $("semuaPlaylist");
  wadah.innerHTML = "";
  $("plKosong").hidden = playlists.length > 0;

  playlists.forEach((p) => {
    const sedang = aksi && aksi.id === p.id ? aksi.jenis : null;
    const batal = el("button", { class: "kecil", onclick: () => { aksi = null; tampilkanPlaylist(); } }, "Batal");
    const kartu = el("article", { class: "kartu" });

    // Judul, atau isian ganti nama
    if (sedang === "ganti") {
      const input = el("input", { type: "text", value: p.nama, maxlength: "40", "aria-label": "Nama playlist" });
      const simpan = el("button", {
        class: "kecil utama",
        onclick: () => {
          const baru = input.value.trim();
          if (baru) p.nama = baru;
          aksi = null;
          simpanPlaylist();
        },
      }, "Simpan");
      kartu.append(el("div", { class: "baris" }, input, simpan, batal));
    } else {
      kartu.append(el("h3", {}, p.nama, el("small", {}, `${p.lagu.length} lagu`)));
    }

    // Tombol aksi, atau konfirmasi hapus di dalam halaman
    if (sedang === "hapus") {
      const ya = el("button", {
        class: "kecil bahaya",
        onclick: () => {
          playlists = playlists.filter((x) => x.id !== p.id);
          if (konteks === p.id) konteks = null;
          aksi = null;
          simpanPlaylist();
        },
      }, "Ya, hapus");
      kartu.append(el("div", { class: "baris" }, el("span", {}, `Hapus playlist "${p.nama}"?`), ya, batal));
    } else if (!sedang) {
      kartu.append(el("div", { class: "baris" },
        el("button", { class: "kecil utama", onclick: () => putarPlaylist(p.id) }, "Putar playlist"),
        el("button", { class: "kecil", onclick: () => { aksi = { id: p.id, jenis: "ganti" }; tampilkanPlaylist(); } }, "Ganti nama"),
        el("button", { class: "kecil", onclick: () => { aksi = { id: p.id, jenis: "hapus" }; tampilkanPlaylist(); } }, "Hapus")
      ));
    }

    // Lagu di dalam playlist
    p.lagu.forEach((f) => {
      const l = lagu.find((x) => x.file === f);
      if (!l) return;
      kartu.append(el("div", { class: "butir" },
        el("span", {}, l.judul, el("small", {}, l.artis)),
        el("button", {
          class: "kecil",
          "aria-label": `Hapus ${l.judul} dari playlist`,
          onclick: () => { p.lagu = p.lagu.filter((x) => x !== f); simpanPlaylist(); },
        }, "Hapus")
      ));
    });

    // Tambah lagu dari daftar `lagu`
    const pilih = el("select", { "aria-label": "Pilih lagu untuk ditambahkan" });
    lagu.filter((l) => !p.lagu.includes(l.file))
      .forEach((l) => pilih.append(el("option", { value: l.file }, l.judul)));
    if (pilih.options.length > 0) {
      kartu.append(el("div", { class: "baris" }, pilih,
        el("button", { class: "kecil", onclick: () => { p.lagu.push(pilih.value); simpanPlaylist(); } }, "Tambah lagu")
      ));
    }

    wadah.append(kartu);
  });
}

$("formPlaylist").addEventListener("submit", (e) => {
  e.preventDefault();
  const nama = $("namaPlaylist").value.trim();
  if (!nama) return;
  playlists.push({ id: Date.now().toString(36), nama, lagu: [] });
  $("namaPlaylist").value = "";
  simpanPlaylist();
});
$("tabPemutar").addEventListener("click", () => setTab("pemutar"));
$("tabPlaylist").addEventListener("click", () => setTab("playlist"));

audio.volume = volume.value;
tampilkanDaftar();
tampilkanPlaylist();