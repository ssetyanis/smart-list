// ===== BAGIAN 1: SERVICE WORKER (PENYIMPAN CADANGAN FILE) =====
// Kalau kamu mengubah kode lalu mengunggah ulang, ganti angka versi di bawah
// (misalnya "smartlist-v2") supaya HP mengambil file yang baru.
const NAMA_CACHE = "smartlist-v1";
const FILE_PENTING = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Saat pertama dipasang: simpan semua file penting.
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(NAMA_CACHE).then(function (cache) { return cache.addAll(FILE_PENTING); }));
  self.skipWaiting();
});

// Saat aktif: hapus cadangan versi lama.
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (daftar) {
      return Promise.all(daftar.filter(function (k) { return k !== NAMA_CACHE; })
                              .map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

// Saat ada permintaan file: pakai cadangan dulu, kalau tidak ada baru ambil dari internet.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") { return; }
  e.respondWith(
    caches.match(e.request).then(function (hasil) {
      return hasil || fetch(e.request).then(function (res) {
        const salinan = res.clone();
        caches.open(NAMA_CACHE).then(function (cache) { cache.put(e.request, salinan); });
        return res;
      }).catch(function () { return caches.match("./index.html"); });
    })
  );
});
