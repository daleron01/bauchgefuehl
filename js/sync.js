// Optionaler Cloud-Abgleich über Supabase. Läuft komplett "best effort":
// ohne Sync-Code oder ohne Internet funktioniert die App weiter rein lokal.
//
// Sicherheitsmodell: der Sync-Code ist wie ein selbst ausgedachtes Passwort.
// Nur wer ihn kennt, kommt über die zwei Datenbank-Funktionen (siehe
// supabase/setup.sql) an den passenden Datensatz - die Tabelle selbst ist
// über Row Level Security komplett gesperrt.
window.PT = window.PT || {};
(function (ns) {
  const SUPABASE_URL = 'https://rrbskvfxwjryxvrehemh.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_CPt0fqMyvUg7IgoxYrRrUw_G8B6s2js';
  const SYNC_CODE_KEY = 'pt_sync_code';
  const PUSH_DELAY_MS = 600;

  let client = null;
  if (window.supabase && window.supabase.createClient) {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  let pushTimer = null;
  let status = { state: 'off', message: 'Kein Sync-Code hinterlegt.' };
  const listeners = [];

  function getSyncCode() {
    return (localStorage.getItem(SYNC_CODE_KEY) || '').trim();
  }

  function setSyncCode(code) {
    const clean = (code || '').trim();
    if (clean) {
      localStorage.setItem(SYNC_CODE_KEY, clean);
      setStatus({ state: 'idle', message: '' });
    } else {
      localStorage.removeItem(SYNC_CODE_KEY);
      setStatus({ state: 'off', message: 'Kein Sync-Code hinterlegt.' });
    }
  }

  function onStatusChange(fn) {
    listeners.push(fn);
  }

  function setStatus(next) {
    status = next;
    listeners.forEach((fn) => fn(status));
  }

  function getStatus() {
    return status;
  }

  async function pullFromCloud() {
    const code = getSyncCode();
    if (!client || !code) return null;
    setStatus({ state: 'syncing', message: 'Gleiche ab …' });
    try {
      const { data, error } = await client.rpc('get_sync_data', { p_code: code });
      if (error) throw error;
      setStatus({ state: 'ok', message: 'Verbunden.' });
      return data || null;
    } catch (e) {
      console.error('Sync-Abruf fehlgeschlagen', e);
      setStatus({ state: 'error', message: 'Kein Abgleich möglich (offline?)' });
      return null;
    }
  }

  async function pushToCloud(payload) {
    const code = getSyncCode();
    if (!client || !code) return false;
    setStatus({ state: 'syncing', message: 'Speichere in der Cloud …' });
    try {
      const { error } = await client.rpc('set_sync_data', { p_code: code, p_data: payload });
      if (error) throw error;
      setStatus({ state: 'ok', message: 'Zuletzt synchronisiert: ' + new Date().toLocaleTimeString('de-DE') });
      return true;
    } catch (e) {
      console.error('Sync-Speichern fehlgeschlagen', e);
      setStatus({ state: 'error', message: 'Konnte nicht in die Cloud speichern (offline?)' });
      return false;
    }
  }

  // Bündelt schnell aufeinanderfolgende Speicherungen zu einem einzigen Push.
  function schedulePush(payload) {
    if (!getSyncCode()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => pushToCloud(payload), PUSH_DELAY_MS);
  }

  // Beim Start bzw. beim Verbinden: lokale und Cloud-Version vergleichen,
  // die mit dem neueren Zeitstempel gewinnt ("wer zuletzt geändert hat").
  async function reconcile(localData) {
    const code = getSyncCode();
    if (!client || !code) {
      setStatus({ state: 'off', message: 'Kein Sync-Code hinterlegt.' });
      return { data: localData, source: 'local' };
    }
    const cloud = await pullFromCloud();
    if (!cloud) {
      // Noch kein Datensatz für diesen Code in der Cloud - unsere lokalen Daten dort anlegen.
      await pushToCloud(localData);
      return { data: localData, source: 'local' };
    }
    const localTime = localData.updatedAt ? new Date(localData.updatedAt).getTime() : 0;
    const cloudTime = cloud.updatedAt ? new Date(cloud.updatedAt).getTime() : 0;
    if (cloudTime > localTime) {
      return { data: cloud, source: 'cloud' };
    }
    if (localTime > cloudTime) {
      pushToCloud(localData);
      return { data: localData, source: 'local' };
    }
    return { data: localData, source: 'local' };
  }

  ns.sync = {
    getSyncCode,
    setSyncCode,
    pullFromCloud,
    pushToCloud,
    schedulePush,
    reconcile,
    onStatusChange,
    getStatus
  };
})(window.PT);
