// Sitedeki sürümün derlenmiş kopyasını (offline-web/) EXE içine girecek dist/ klasörüne koyar.
import { cpSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
cpSync('offline-web', 'dist', { recursive: true });
console.log('dist/ hazır (offline-web kopyası)');
