# Alumni Mendunia — workspace migrasi

Migrasi development terpisah dari aplikasi Next.js. Frontend React/Vite ada di `frontend/`; API Laravel 13 dan MariaDB ada di `backend/`. **Belum untuk deployment produksi.** Status dan hambatan terbaru: `MIGRATION_PROGRESS.md` dan `DEPLOYMENT_READINESS_REPORT.md`.

## Menjalankan lokal (PowerShell)

1. Salin `.env.example` ke `.env`, lalu ganti dua password database dengan nilai lokal acak. Salin `backend/.env.example` ke `backend/.env` dan sesuaikan password DB lokal yang sama. Jangan commit file `.env`.
2. Jalankan `docker compose up -d --build`. Container DB dan backend hanya membuka port pada `127.0.0.1`.
3. Di backend: `docker compose exec backend php artisan key:generate` bila `APP_KEY` belum ada, lalu `docker compose exec backend php artisan migrate`. Jangan menjalankan command ini terhadap database hosted.
4. Di `frontend/`, jalankan `npm ci` lalu `npm run dev`. Dev server Vite mem-proxy `/api` dan `/sanctum` ke Laravel lokal. Siapkan akun uji fiktif hanya pada database lokal.

## Pengujian

```powershell
node scripts/test-backend.mjs
docker compose exec -T backend ./vendor/bin/pint --test
node --test migration-scripts/validate-export.test.mjs
cd frontend
npm run lint
npm test
npm run build
npm run test:browser
```

`test-backend.mjs` hanya boleh memakai `alumni_mendunia_test`; tes menolak nama DB lain. Browser smoke memerlukan service lokal dan fixture sesuai skrip. Jangan gunakan akun/data produksi.

Uji browser yang menulis data fiktif development dijalankan terpisah dari `npm test`:

```powershell
cd frontend
$env:RUN_LOCAL_WRITE_E2E = '1'
node --test tests/local-student-workflow.mjs
Remove-Item Env:RUN_LOCAL_WRITE_E2E
```

Skrip ini menolak target selain localhost, memakai akun fiktif NPSN `00000001`, lalu membuat dan menghapus satu murid uji melalui UI. Pastikan layanan lokal dan `LOCAL_TEST_PASSWORD` pada `.env` privat tersedia.

## Data dan deployment

`migration-scripts/README.md` menjelaskan ekspor dari **restore PostgreSQL lokal**, validasi checksum, dan impor pada MariaDB lokal yang kosong. Data nyata, password hash, dan secret harus disimpan di luar workspace/repository. Sebelum build frontend untuk hosting subdomain, set `VITE_API_ORIGIN` ke origin HTTPS API yang benar. `DEPLOYMENT_ARCHITECTURE.md` adalah rancangan; kemampuan Rumahweb aktual belum diuji. Tidak ada commit, push, DNS, migrasi produksi, atau cutover otomatis.
