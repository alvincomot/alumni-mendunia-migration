# Replication checkpoint

Baseline dibuat pada 27 November 2026 sebelum porting visual 1:1 dari source
Next.js ke frontend React + Vite.

## Repository baseline

- Source read-only: `D:\alvien\project\alumni-mendunia\alumni-mendunia`
- Source branch/commit: `feat/stitch-dashboard-redesign` / `bbb4b4c`
- Source worktree: bersih saat diperiksa.
- Target branch: `main`.
- Target belum memiliki commit awal; seluruh isi worktree masih berstatus
  untracked. Karena itu checkpoint Git tidak tersedia dan manifest SHA-256 ini
  dipakai untuk mengenali versi sebelum perubahan.

## SHA-256 sebelum perubahan

```text
750989C0852FF48DB5AF282E716F35E678DAD58B19675AB99E639DACDBC0406A  frontend/src/App.tsx
732FFE8A98E4ED95C57FD83301BA4239517387D7EF1228C2FEF4177A929243FE  frontend/src/index.css
98867F0872579C9458CF4A4B4D69A6A3C9467954D48CB87402F825A2B1CC0DAC  frontend/src/pages/records.tsx
0A2A6BBFE82ECE27D07A15D6E006E7771A2326F49F18E9F6B5F059D372A6C067  frontend/src/pages/alumni-actions.tsx
983705EAEA4084FB7084FB076FD99A19EE2753B69491F88952B15747AE2974AA  frontend/src/pages/alumni-form.tsx
8A96C0EB14E189F1026BC51723B5613D102386C617D098A9EB17667D9C27FA25  frontend/src/components/ui.tsx
BCA870BA54E7A8A51D7DA28B9FD5F2F1E8C1641B978BD38B03F8CC1CDC726805  frontend/package.json
B71DC893A03A1E696C104FDBC8103BA2DF8C6A6E6CD0CCE654B86CA925D011FC  frontend/package-lock.json
D67A6D406DA1F78EF7B7CA342894B7FCC1ADD84922AE7FFBEEB2E211FD39808E  DESIGN.md
```

## Batas checkpoint

Checkpoint ini tidak menyimpan kredensial, `node_modules`, build output, data
database, atau source Next.js. Restore dilakukan dengan membandingkan file yang
berubah terhadap hash di atas dan riwayat percakapan/diff pekerjaan ini.
