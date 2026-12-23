# QA Findings — CCS Digital Home

## F-15: ESLint / Prettier CRLF Line-Ending Errors
- **Severity**: Low
- **Modul**: Toolchain / Formatter
- **Lokasi**: Seluruh file `.ts`/`.tsx`/`.js` di Windows
- **Deskripsi**: `npm run lint` melaporkan 11.983 error `prettier/prettier` (`Delete ␍`) karena line ending CRLF di Windows.
- **Root Cause**: File di-checkout dengan CRLF sedangkan konfigurasi Prettier mengharapkan LF.
- **Status Perbaikan**: Didokumentasikan (tidak dilakukan konversi massal agar tidak mengotori diff lokal).

## F-17: Rate Limiter `x-forwarded-for` Header Spoofing
- **Severity**: Medium
- **Modul**: Security / Rate Limiter
- **Lokasi**: `src/server/security.ts`, `src/server/env.ts`
- **Deskripsi**: `getClientIp(request)` sebelumnya langsung mempercayai header `x-forwarded-for` tanpa memeriksa apakah aplikasi berjalan di belakang reverse proxy tepercaya.
- **Root Cause**: Tidak ada konfigurasi `CCS_TRUST_PROXY`.
- **Status Perbaikan**: **FIXED** — Menambahkan `trustProxy` di `src/server/env.ts` (`CCS_TRUST_PROXY === "true"`) dan membatasi pembacaan `x-forwarded-for` hanya jika `trustProxy` aktif.
