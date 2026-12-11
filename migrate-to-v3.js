/* ==========================================================================
   IV PRODUCTION v3 — Safe Non-Destructive Migration Utility
   Run from Admin Console or Node.js once to:
     1) Snapshot all legacy `iv/*` docs into a downloadable JSON backup.
     2) Copy track metadata into `tracks_v3/{id}` with `updatedAt` timestamps.
     3) Keep legacy `iv` and `iv_audio` untouched until verified!
   ========================================================================== */
async function ivRunSafeMigration(cloudDb) {
  if (!cloudDb) throw new Error('Firestore instance required');
  const backup = { exportedAt: new Date().toISOString(), iv: {}, tracksCount: 0 };

  const ivSnap = await cloudDb.collection('iv').get();
  ivSnap.forEach((doc) => { backup.iv[doc.id] = doc.data(); });

  const tracksDoc = backup.iv.tracks && backup.iv.tracks.data;
  if (Array.isArray(tracksDoc)) {
    const batch = cloudDb.batch();
    tracksDoc.forEach((t) => {
      if (!t || !t.id) return;
      const ref = cloudDb.collection('tracks_v3').doc(String(t.id));
      batch.set(ref, Object.assign({}, t, {
        updatedAt: t.updatedAt || Date.now(),
        migratedFromV2: true
      }), { merge: true });
      backup.tracksCount++;
    });
    await batch.commit();
  }

  // Trigger JSON backup download in browser
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'iv-production-backup-' + Date.now() + '.json';
  a.click();
  return backup;
}
