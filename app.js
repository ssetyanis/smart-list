// ===== BAGIAN 1: PENGATURAN DASAR =====
"use strict";

// Ubah nilai-nilai ini kalau mau menyesuaikan aplikasi.
const CONFIG = {
  namaPengguna: "Tyaaa",
  email: "tyaa@email.com",
  kunciSimpan: "smartlist_v1",   // nama "laci" penyimpanan di HP
  batasPeringatan: 0.8,          // 0.8 = peringatan saat 80% anggaran terpakai
  lamaLoadingMs: 2200            // lama layar Loading (milidetik)
};
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
               "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul",
                      "Agu", "Sep", "Okt", "Nov", "Des"];

// ===== BAGIAN 2: DATA APLIKASI (STATE) DAN PENYIMPANAN =====
// "state" adalah satu objek yang menyimpan SEMUA data aplikasi.
const DATA_AWAL = {
  sudahOnboarding: false,
  nama: "Pengguna",
  anggaran: 0,
  ingatkan: true,
  modeHemat: true,
  barang: [],        // daftar barang: {id, nama, jumlah, kategori, estimasi, dibeli, harga, tanggal}
  notifDilihat: []   // kunci notifikasi yang sudah dibaca
};

function salin(obj) { return JSON.parse(JSON.stringify(obj)); }

function muatData() {
  try {
    const teks = localStorage.getItem(CONFIG.kunciSimpan);
    if (teks) { return Object.assign(salin(DATA_AWAL), JSON.parse(teks)); }
  } catch (err) { /* data rusak atau penyimpanan diblokir: pakai data awal */ }
  return salin(DATA_AWAL);
}

function simpanData() {
  try { localStorage.setItem(CONFIG.kunciSimpan, JSON.stringify(state)); }
  catch (err) { /* abaikan */ }
}

let state = muatData();

// ===== BAGIAN 3: FUNGSI BANTU =====
const $ = (id) => document.getElementById(id);

// 200000 -> "200.000"
function formatAngka(n) {
  return String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
// 200000 -> "Rp200.000"
function rp(n) { return (n < 0 ? "-" : "") + "Rp" + formatAngka(n); }
// "27.000" -> 27000 (hanya mengambil angka)
function parseAngka(teks) {
  const bersih = String(teks).replace(/\D/g, "");
  return bersih ? parseInt(bersih, 10) : 0;
}
// Mengamankan teks buatan pengguna sebelum dimasukkan ke HTML
function esc(teks) {
  return String(teks).replace(/&/g, "&amp;").replace(/</g, "&lt;")
                     .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function dua(n) { return n < 10 ? "0" + n : String(n); }
function hariIni() {
  const d = new Date();
  return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate());
}
function tglPendek(iso) {            // "2026-12-13" -> "13 Des"
  if (!iso) { return ""; }
  const p = iso.split("-");
  return parseInt(p[2], 10) + " " + BULAN_PENDEK[parseInt(p[1], 10) - 1] + " " + p[0];
}
function bulanTahun() {
  const d = new Date();
  return BULAN[d.getMonth()] + " " + d.getFullYear();
}
function formatPersen(p) { return String(Math.round(p * 10) / 10); }   // 37.5 -> "37.5"

// ===== BAGIAN 4: HITUNGAN ANGGARAN =====
function barangDibeli() { return state.barang.filter((b) => b.dibeli); }
function totalTerpakai() { return barangDibeli().reduce((jml, b) => jml + b.harga, 0); }
function totalPcs() { return barangDibeli().reduce((jml, b) => jml + b.jumlah, 0); }
function sisaAnggaran() { return state.anggaran - totalTerpakai(); }
function persenAsli() {
  return state.anggaran > 0 ? (totalTerpakai() / state.anggaran) * 100 : 0;
}
function cariBarang(id) { return state.barang.find((b) => b.id === id); }

// ===== BAGIAN 5: IKON (GAMBAR KECIL) =====
// Setiap ikon adalah potongan SVG pada kotak 24 x 24.
const ICON = {
  "home": '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-7h4v7"/>',
  "clipboard-list": '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6M9 15h6"/>',
  "clipboard": '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/>',
  "bar-chart": '<path d="M6 20v-7M12 20V4M18 20V10"/>',
  "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  "bell": '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  "chevron-left": '<path d="M15 5l-7 7 7 7"/>',
  "chevron-right": '<path d="M9 5l7 7-7 7"/>',
  "chevron-down": '<path d="M6 9l6 6 6-6"/>',
  "plus": '<path d="M12 5v14M5 12h14"/>',
  "minus": '<path d="M5 12h14"/>',
  "check": '<path d="M5 12l5 5L19 7"/>',
  "box": '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  "alert-circle": '<circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 16.5v.5"/>',
  "alert-triangle": '<path d="M12 3l10 17H2z"/><path d="M12 9v5M12 17v.5"/>',
  "lightbulb": '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  "calendar": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  "cart": '<path d="M2 3h3l2.5 12H19l2-8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  "trash": '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  "settings": '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  "info": '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7v.5"/>',
  "logout": '<path d="M9 21H4V3h5M10 12h11M16 7l5 5-5 5"/>',
  "leaf": '<path d="M11 20C5 20 4 12 10 6c4-3 7-3 10-4 1 4 1 8-1 12-2 4-5 6-8 6z"/><path d="M3 21l10-9"/>',
  "basket": '<path d="M4 9h16l-2 12H6z"/><path d="M8 9l4-6 4 6M9.5 12v6M12 12v6M14.5 12v6"/>',
  "wallet": '<rect x="3" y="7" width="18" height="13" rx="3" fill="#CFE5D0"/><path d="M3 10.5h18"/><rect x="14" y="12.5" width="7" height="5" rx="2" fill="#FFFFFF"/><circle cx="17.5" cy="15" r="0.9" fill="currentColor"/><path d="M17 2l1 2.8M20 3.5l2 1.8M14 2.8l0.8 2"/>'
};

// Membuat ikon. "tebal" dihitung dalam piksel layar, jadi ikon besar tidak ikut menebal.
function ikon(nama, ukuran, tebal) {
  const u = ukuran || 24;
  const sw = ((tebal || 2) * 24) / u;
  return '<svg width="' + u + '" height="' + u + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" ' +
         'stroke-linejoin="round" aria-hidden="true">' + ICON[nama] + "</svg>";
}

// Mengisi semua elemen yang punya atribut data-icon di index.html
function pasangIkon() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = ikon(el.dataset.icon, Number(el.dataset.size) || 24, Number(el.dataset.stroke) || 2);
  });
}

// ===== BAGIAN 6: NAVIGASI ANTAR LAYAR =====
// Menu bawah yang menyala untuk setiap layar (kosong = menu bawah disembunyikan).
const NAV_AKTIF = {
  home: "home", kebutuhan: "kebutuhan", tambah: "kebutuhan", ringkasan: "home",
  pengeluaran: "pengeluaran", profil: "profil", atur: "profil", notifikasi: "home"
};
let layarSekarang = "";
const riwayat = [];          // tumpukan layar sebelumnya, dipakai tombol kembali

function tampilkan(nama) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === nama));
  layarSekarang = nama;
  const aktif = NAV_AKTIF[nama];
  $("nav").classList.toggle("hidden", !aktif);
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === aktif));
  renderLayar(nama);
  $(nama).scrollTop = 0;
}
function pindah(nama) {                 // pindah ke layar lain, ingat layar asal
  if (layarSekarang && layarSekarang !== "loading" && layarSekarang !== "onboarding") {
    riwayat.push(layarSekarang);
  }
  tampilkan(nama);
}
function kembali() { tampilkan(riwayat.pop() || "home"); }
function keTab(nama) { riwayat.length = 0; tampilkan(nama); }   // menu bawah: riwayat dikosongkan

function renderLayar(nama) {
  const peta = {
    home: renderHome, kebutuhan: renderKebutuhan, ringkasan: renderRingkasan,
    pengeluaran: renderPengeluaran, profil: renderProfil, notifikasi: renderNotifikasi,
    atur: renderAtur, tambah: renderTambah
  };
  if (peta[nama]) { peta[nama](); }
}
function renderLayarAktif() { renderLayar(layarSekarang); }

// ===== BAGIAN 7: BARIS DAFTAR BARANG =====
// Membuat HTML satu baris barang (dipakai di Home dan Kebutuhan).
function barisBarang(b, denganHapus) {
  const sub = b.jumlah + " pcs" + (b.dibeli ? ", sudah dibeli" : "");
  let kanan, kelas = "";
  if (b.dibeli) { kanan = rp(b.harga); kelas = " harga-asli"; }
  else if (b.estimasi > 0) { kanan = "Est. " + rp(b.estimasi); }
  else { kanan = "Harga belum diisi"; }
  return '<div class="row">' +
    '<button class="check' + (b.dibeli ? " on" : "") + '" data-aksi="centang" data-id="' + b.id +
    '" aria-label="Tandai dibeli">' + (b.dibeli ? ikon("check", 14, 3) : "") + "</button>" +
    '<div class="row-text"><div class="row-name">' + esc(b.nama) + "</div>" +
    '<div class="row-sub">' + sub + "</div></div>" +
    '<div class="row-price' + kelas + '">' + kanan + "</div>" +
    (denganHapus ? '<button class="icon-btn" data-aksi="hapus" data-id="' + b.id +
      '" aria-label="Hapus">' + ikon("trash", 20) + "</button>" : "") +
    "</div>";
}

// ===== BAGIAN 8: TAMPILAN HOME =====
function renderHome() {
  const adaAnggaran = state.anggaran > 0;
  $("homeBudget").textContent = rp(state.anggaran);
  $("homeProgress").hidden = !adaAnggaran;
  $("btnAturHome").hidden = adaAnggaran;
  if (adaAnggaran) {
    $("homeBar").style.width = Math.min(100, persenAsli()) + "%";
    $("homeTerpakai").textContent = "Terpakai: " + rp(totalTerpakai());
    $("homeSisa").textContent = "Sisa: " + rp(sisaAnggaran());
  }
  const ada = state.barang.length > 0;
  $("homeEmpty").hidden = ada;
  $("homeList").innerHTML = state.barang.slice(0, 3).map((b) => barisBarang(b, false)).join("");
  const belum = state.barang.filter((b) => !b.dibeli).length;
  $("homeLihat").hidden = !ada;
  $("homeLihat").textContent = belum > 0 ? "Lihat Semua (" + belum + " belum dibeli)" : "Lihat Semua";
  $("bellDot").hidden = !adaNotifBaru();
}

// ===== BAGIAN 9: TAMPILAN KEBUTUHAN =====
function renderKebutuhan() {
  const n = state.barang.length;
  $("kSudah").textContent = barangDibeli().length + " dari " + n;
  $("kTerpakai").textContent = rp(totalTerpakai());
  $("kList").innerHTML = state.barang.map((b) => barisBarang(b, true)).join("");
  $("kEmpty").hidden = n > 0;
  $("kHint").hidden = !(n > 0 && barangDibeli().length === 0);
}

// ===== BAGIAN 10: TAMPILAN RINGKASAN BELANJA =====
function renderRingkasan() {
  const t = totalTerpakai();
  const keliling = 2 * Math.PI * 86;                    // keliling lingkaran donut
  const isi = (Math.min(100, persenAsli()) / 100) * keliling;
  $("donutBar").setAttribute("stroke-dasharray", isi + " " + keliling);
  $("donutBar").style.strokeDasharray = isi + " " + keliling;
  $("donutPct").textContent = formatPersen(persenAsli()) + "%";
  $("rTerpakai").textContent = rp(t);
  $("rSisa").textContent = rp(sisaAnggaran());
  let pesan;
  if (state.anggaran <= 0) { pesan = "Atur anggaranmu dulu ya, supaya bisa dipantau."; }
  else if (t > state.anggaran) { pesan = "Anggaran sudah terlampaui. Yuk kurangi belanja."; }
  else if (t >= state.anggaran * CONFIG.batasPeringatan) { pesan = "Hati-hati, anggaranmu hampir habis!"; }
  else { pesan = "Kamu masih hemat bulan ini!"; }
  $("rPesan").textContent = pesan;
}

// ===== BAGIAN 11: TAMPILAN PENGELUARAN =====
function renderPengeluaran() {
  $("pBulan").textContent = bulanTahun();
  $("pPcs").textContent = totalPcs() + " pcs";
  $("pTotal").textContent = rp(totalTerpakai());
  const urut = barangDibeli().slice().sort((a, b) => {
    if (a.tanggal !== b.tanggal) { return a.tanggal < b.tanggal ? 1 : -1; }
    return b.id - a.id;
  });
  $("pList").innerHTML = urut.map((b) =>
    '<div class="row"><div class="ic-circle">' + ikon("cart", 24) + "</div>" +
    '<div class="row-text"><div class="row-name">' + esc(b.nama) + "</div>" +
    '<div class="row-sub">' + b.jumlah + " pcs, " + tglPendek(b.tanggal) + "</div></div>" +
    '<div class="row-price harga-asli">' + rp(b.harga) + "</div></div>"
  ).join("");
  $("pEmpty").hidden = urut.length > 0;
}

// ===== BAGIAN 12: TAMPILAN PROFIL DAN ATUR ANGGARAN =====
function setToggle(id, hidup) {
  $(id).classList.toggle("on", hidup);
  $(id).setAttribute("aria-checked", String(hidup));
}
function renderProfil() {
$("pNama").textContent = state.nama;
  setToggle("tglHemat", state.modeHemat);
}
function renderAtur() {
  $("aturInput").value = state.anggaran > 0 ? formatAngka(state.anggaran) : "";
  $("aturInput").classList.remove("salah");
  $("errAtur").hidden = true;
  tandaiChip();
  setToggle("tglIngatkan", state.ingatkan);
}
function tandaiChip() {
  const nilai = parseAngka($("aturInput").value);
  document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", Number(c.dataset.nilai) === nilai));
}

// ===== BAGIAN 13: NOTIFIKASI =====
// Notifikasi dibuat otomatis dari kondisi data, bukan disimpan.
function buatNotifikasi() {
  const daftar = [];
  const t = totalTerpakai();
  const a = state.anggaran;
  if (a > 0 && t > a) {
    daftar.push({ kunci: "lewat", ikon: "alert-triangle", judul: "Anggaran terlampaui",
                  isi: "Pengeluaranmu sudah melebihi anggaran bulan ini." });
  } else if (a > 0 && state.ingatkan && t >= a * CONFIG.batasPeringatan) {
    daftar.push({ kunci: "menipis", ikon: "alert-triangle", judul: "Anggaran menipis",
                  isi: "Pengeluaranmu sudah " + Math.round((t / a) * 100) + "% dari anggaran bulan ini." });
  }
  const belum = state.barang.filter((b) => !b.dibeli).length;
  if (belum > 0) {
    daftar.push({ kunci: "belanja" + belum, ikon: "cart", judul: "Waktunya belanja",
                  isi: "Ada " + belum + " kebutuhan yang belum dibeli." });
  }
  daftar.push({ kunci: "catat", ikon: "clipboard", judul: "Catat pengeluaran",
                isi: "Jangan lupa catat belanja hari ini." });
  return daftar;
}
function adaNotifBaru() {
  return buatNotifikasi().some((n) => state.notifDilihat.indexOf(n.kunci) === -1);
}
function renderNotifikasi() {
  const daftar = buatNotifikasi();
  $("nList").innerHTML = daftar.map((n) => {
    const baru = state.notifDilihat.indexOf(n.kunci) === -1;
    return '<div class="notif' + (baru ? " baru" : "") + '"><div class="notif-ic">' + ikon(n.ikon, 24) +
      '</div><div><p class="notif-title">' + esc(n.judul) + '</p><p class="notif-text">' + esc(n.isi) +
      "</p></div>" + (baru ? '<span class="notif-dot"></span>' : "") + "</div>";
  }).join("");
  state.notifDilihat = daftar.map((n) => n.kunci);   // tandai semuanya sudah dibaca
  simpanData();
}

// ===== BAGIAN 14: TAMBAH BARANG =====
let qtyTambah = 1;
function renderTambah() {
  qtyTambah = 1;
  $("qtyVal").textContent = "1";
  $("inName").value = "";
  $("inCat").value = "";
  $("inEst").value = "";
  tampilError("inName", "errName", false);
}
function tampilError(idInput, idPesan, tampil) {
  $(idPesan).hidden = !tampil;
  $(idInput).classList.toggle("salah", tampil);
}
function simpanBarang() {
  const nama = $("inName").value.trim();
  if (!nama) { tampilError("inName", "errName", true); $("inName").focus(); return; }
  state.barang.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    nama: nama,
    jumlah: qtyTambah,
    kategori: $("inCat").value,
    estimasi: parseAngka($("inEst").value),
    dibeli: false,
    harga: 0,
    tanggal: ""
  });
  simpanData();
  toast("Barang ditambahkan");
  keTab("kebutuhan");
}

// ===== BAGIAN 15: KOTAK CATAT PENGELUARAN =====
let sheetId = null;
let sheetQty = 1;
function bukaSheet(id) {
  const b = cariBarang(id);
  if (!b) { return; }
  sheetId = id;
  sheetQty = b.jumlah;
  $("sheetNama").textContent = b.nama;
  $("sheetQty").textContent = String(sheetQty);
  $("sheetHarga").value = b.estimasi > 0 ? formatAngka(b.estimasi) : "";
  tampilError("sheetHarga", "errHarga", false);
  $("sheetBackdrop").classList.add("show");
}
function tutupSheet() { $("sheetBackdrop").classList.remove("show"); sheetId = null; }
function simpanPengeluaran() {
  const b = cariBarang(sheetId);
  const harga = parseAngka($("sheetHarga").value);
  if (!b) { tutupSheet(); return; }
  if (harga <= 0) { tampilError("sheetHarga", "errHarga", true); return; }
  b.dibeli = true;
  b.jumlah = sheetQty;
  b.harga = harga;
  b.tanggal = hariIni();
  simpanData();
  tutupSheet();
  if (state.modeHemat && state.anggaran > 0 && totalTerpakai() > state.anggaran) {
    toast("Awas, pengeluaran melebihi anggaran!");
  } else {
    toast("Pengeluaran dicatat");
  }
  renderLayarAktif();
}

// ===== BAGIAN 16: DIALOG DAN TOAST =====
let aksiDialog = null;
function dialog(opsi) {
  $("dlgJudul").textContent = opsi.judul;
  $("dlgIsi").textContent = opsi.isi;
  $("dlgOk").textContent = opsi.ok || "Ya";
  $("dlgBatal").textContent = opsi.batal || "Batal";
  $("dlgBatal").hidden = opsi.batal === null;
  aksiDialog = opsi.onOk || null;
  $("dialogBackdrop").classList.add("show");
}
function tutupDialog() { $("dialogBackdrop").classList.remove("show"); }

let timerToast = null;
function toast(teks) {
  const t = $("toast");
  t.textContent = teks;
  t.classList.add("show");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove("show"), 2200);
}

// ===== BAGIAN 17: PENANGANAN KLIK DAN KETIKAN =====
function jalankanAksi(nama, id, el) {
  
  switch (nama) {
    case "mulai":
      state.sudahOnboarding = true; simpanData(); keTab("home"); break;
          case "ubahNama": {
      const baru = prompt("Masukkan namamu:", state.nama);
      if (baru !== null && baru.trim() !== "") {
        state.nama = baru.trim().slice(0, 20);
        simpanData();
        renderLayarAktif();
        toast("Nama disimpan");
      }
      break;
    }
    case "centang": {
      const b = cariBarang(id);
      if (!b) { break; }
      if (b.dibeli) {
        dialog({ judul: "Batalkan pembelian?", isi: "Harga yang tercatat untuk \"" + b.nama + "\" akan dihapus.",
          ok: "Ya, batalkan", onOk: () => { b.dibeli = false; b.harga = 0; b.tanggal = "";
            simpanData(); renderLayarAktif(); toast("Pembelian dibatalkan"); } });
      } else { bukaSheet(id); }
      break;
    }
    case "hapus": {
      const b = cariBarang(id);
      if (!b) { break; }
      dialog({ judul: "Hapus barang?", isi: "\"" + b.nama + "\" akan dihapus dari daftar.",
        ok: "Hapus", onOk: () => { state.barang = state.barang.filter((x) => x.id !== id);
          simpanData(); renderLayarAktif(); toast("Barang dihapus"); } });
      break;
    }
    case "qtyMinus": qtyTambah = Math.max(1, qtyTambah - 1); $("qtyVal").textContent = String(qtyTambah); break;
    case "qtyPlus": qtyTambah = Math.min(99, qtyTambah + 1); $("qtyVal").textContent = String(qtyTambah); break;
    case "sheetMinus": sheetQty = Math.max(1, sheetQty - 1); $("sheetQty").textContent = String(sheetQty); break;
    case "sheetPlus": sheetQty = Math.min(99, sheetQty + 1); $("sheetQty").textContent = String(sheetQty); break;
    case "simpanBarang": simpanBarang(); break;
    case "simpanPengeluaran": simpanPengeluaran(); break;
    case "tutupSheet": tutupSheet(); break;
    case "chip":
      $("aturInput").value = formatAngka(Number(el.dataset.nilai));
      tampilError("aturInput", "errAtur", false); tandaiChip(); break;
    case "simpanAnggaran": {
      const nilai = parseAngka($("aturInput").value);
      if (nilai <= 0) { tampilError("aturInput", "errAtur", true); break; }
      state.anggaran = nilai; simpanData(); toast("Anggaran disimpan"); keTab("home"); break;
    }
    case "toggleIngatkan":
      state.ingatkan = !state.ingatkan; simpanData(); setToggle("tglIngatkan", state.ingatkan); break;
    case "toggleHemat":
      state.modeHemat = !state.modeHemat; simpanData(); setToggle("tglHemat", state.modeHemat); break;
    case "tentang":
      dialog({ judul: "Smart List v1.0", isi: "Aplikasi perencana belanja dan pengontrol anggaran. " +
        "Data tersimpan di HP kamu.", ok: "Tutup", batal: null }); break;
    case "keluar":
      dialog({ judul: "Keluar?", isi: "Data kamu tetap tersimpan di HP.", ok: "Keluar",
        onOk: () => { state.sudahOnboarding = false; simpanData(); riwayat.length = 0; tampilkan("onboarding"); } });
      break;
    case "dlgOk": {
      const f = aksiDialog; aksiDialog = null; tutupDialog(); if (f) { f(); } break;
    }
    case "dlgBatal": aksiDialog = null; tutupDialog(); break;
  }
}

document.addEventListener("click", function (e) {
  if (e.target.id === "sheetBackdrop") { tutupSheet(); return; }
  const el = e.target.closest("[data-tab],[data-go],[data-back],[data-aksi]");
  if (!el) { return; }
  if (el.dataset.tab) { keTab(el.dataset.tab); return; }
  if (el.dataset.go) { pindah(el.dataset.go); return; }
  if (el.hasAttribute("data-back")) { kembali(); return; }
  jalankanAksi(el.dataset.aksi, el.dataset.id ? Number(el.dataset.id) : null, el);
});

// Kolom nominal otomatis diberi titik ribuan saat diketik.
function pasangFormatAngka(idInput, idError, setelah) {
  // Saat kolom disentuh, seluruh isinya terpilih: tinggal ketik angka baru.
  $(idInput).addEventListener("focus", function () {
    setTimeout(function () { $(idInput).select(); }, 0);
  });
  $(idInput).addEventListener("input", function () {
    const n = parseAngka($(idInput).value);
    $(idInput).value = n > 0 ? formatAngka(n) : "";
    if (idError) { tampilError(idInput, idError, false); }
    if (setelah) { setelah(); }
  });
}
pasangFormatAngka("aturInput", "errAtur", tandaiChip);
pasangFormatAngka("inEst", null, null);
pasangFormatAngka("sheetHarga", "errHarga", null);
$("inName").addEventListener("input", () => tampilError("inName", "errName", false));

// ===== BAGIAN 18: MENJALANKAN APLIKASI =====
function mulai() {
  pasangIkon();
  tampilkan("loading");
  setTimeout(() => { $("loadFill").style.width = "100%"; }, 60);   // memulai animasi progress
  setTimeout(() => {
    if (state.sudahOnboarding) { keTab("home"); } else { tampilkan("onboarding"); }
  }, CONFIG.lamaLoadingMs);

  // Service worker membuat aplikasi bisa dibuka tanpa internet.
  // Dimatikan saat uji di komputer sendiri supaya tidak membingungkan.
  const lokal = ["localhost", "127.0.0.1", ""].indexOf(location.hostname) !== -1;
  if ("serviceWorker" in navigator && !lokal) {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* abaikan */ });
  }
}
mulai();
