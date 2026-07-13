// Export/Import der kompletten Nutzerdaten als JSON-Datei - das dient als
// manuelles Backup, unabhängig vom Browser/Gerät.
window.PT = window.PT || {};
(function (ns) {
  function exportData(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ernaehrungstagebuch-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importData(file, onSuccess, onError) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.schemaVersion || !Array.isArray(parsed.meals)) {
          throw new Error('Die Datei sieht nicht wie eine gültige Sicherung aus.');
        }
        onSuccess(parsed);
      } catch (e) {
        onError(e);
      }
    };
    reader.onerror = () => onError(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsText(file);
  }

  ns.backup = { exportData, importData };
})(window.PT);
