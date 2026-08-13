// Alle Navigations-Knöpfe (unten UND die drei auf dem Startbildschirm) einsammeln
const navButtons = document.querySelectorAll('#bottom-nav button');
const btnNeuerTag = document.getElementById('btn-neuer-tag');
const btnKalender = document.getElementById('btn-kalender');
const btnEinstellungen = document.getElementById('btn-einstellungen');

// Funktion: zeigt einen bestimmten Bildschirm an, versteckt alle anderen
function zeigeBildschirm(id) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  document.getElementById(id).classList.add('active');
}

// Unteres Menü: bei Klick auf Knopf zum passenden Bildschirm wechseln
navButtons.forEach(button => {
  button.addEventListener('click', () => {
    const zielId = button.getAttribute('data-target');
    zeigeBildschirm(zielId);
  });
});

// Die drei Knöpfe auf dem Startbildschirm
btnNeuerTag.addEventListener('click', () => zeigeBildschirm('screen-neuer-tag'));
btnKalender.addEventListener('click', () => zeigeBildschirm('screen-kalender'));
btnEinstellungen.addEventListener('click', () => zeigeBildschirm('screen-einstellungen'));
// ---------- SOLL-ARBEITSZEIT (Einstellungen) ----------

// Lädt die gespeicherte Soll-Zeit, oder nutzt 7:36 als Standard, falls noch nichts gespeichert ist
function ladeSollzeit() {
  const gespeichert = localStorage.getItem('sollzeit');
  if (gespeichert) {
    return JSON.parse(gespeichert); // z.B. { stunden: 7, minuten: 36 }
  }
  return { stunden: 7, minuten: 36 };
}

function speichereSollzeit(stunden, minuten) {
  localStorage.setItem('sollzeit', JSON.stringify({ stunden, minuten }));
}

// Beim Öffnen der Einstellungen: Felder mit gespeicherten Werten befüllen
const sollzeit = ladeSollzeit();
document.getElementById('input-soll-stunden').value = sollzeit.stunden;
document.getElementById('input-soll-minuten').value = sollzeit.minuten;

// Beim Klick auf "Speichern" in den Einstellungen
document.getElementById('btn-einstellungen-speichern').addEventListener('click', () => {
  const stunden = parseInt(document.getElementById('input-soll-stunden').value);
  const minuten = parseInt(document.getElementById('input-soll-minuten').value);
  speichereSollzeit(stunden, minuten);
  zeigeBildschirm('screen-start');
});
// ---------- ARBEITSTAGE ----------

// Wandelt "14:30" in Minuten seit Mitternacht um (also 870)
function zeitZuMinuten(zeitString) {
  const [stunden, minuten] = zeitString.split(':').map(Number);
  return stunden * 60 + minuten;
}

// Wandelt Minuten (z.B. 456) in einen lesbaren Text um ("7 Std 36 Min")
function minutenZuText(minuten) {
  const vorzeichen = minuten < 0 ? '-' : '';
  const absMinuten = Math.abs(minuten);
  const stunden = Math.floor(absMinuten / 60);
  const rest = absMinuten % 60;
  return `${vorzeichen}${stunden} Std ${rest} Min`;
}

// Lädt alle gespeicherten Tage (leere Liste, falls noch keine da sind)
function ladeTage() {
  const gespeichert = localStorage.getItem('workdays');
  return gespeichert ? JSON.parse(gespeichert) : [];
}

function speichereTage(tage) {
  localStorage.setItem('workdays', JSON.stringify(tage));
}

// Berechnet die Überstunden (in Minuten) für einen einzelnen Tag
function berechneUeberstunden(tag) {
  const soll = ladeSollzeit();
  const sollMinuten = soll.stunden * 60 + soll.minuten;

  if (tag.istBerufsschule) {
    return 0; // Berufsschultag = immer genau Soll, keine Über-/Unterstunden
  }

  const startMin = zeitZuMinuten(tag.start);
  const endeMin = zeitZuMinuten(tag.ende);
  const anwesenheit = endeMin - startMin;

  const gesamtPause = tag.pause + tag.extraPause;
  const ruestzeit = tag.ort === 'buero' ? 5 : 0;

  const tatsaechlicheArbeitszeit = anwesenheit - gesamtPause + ruestzeit;

  return tatsaechlicheArbeitszeit - sollMinuten;
}

// Aktualisiert die große Zahl auf dem Startbildschirm
function aktualisiereGesamtanzeige() {
  const tage = ladeTage();
  const gesamtMinuten = tage.reduce((summe, tag) => summe + tag.ueberstundenMinuten, 0);
  document.getElementById('gesamt-ueberstunden').textContent = minutenZuText(gesamtMinuten);
}

// Beim Klick auf "Berufsschultag": Felder automatisch sperren/befüllen (visuelles Feedback)
document.getElementById('btn-berufsschule').addEventListener('click', () => {
  document.getElementById('tag-ergebnis').textContent = 'Berufsschultag ausgewählt – wird beim Speichern automatisch mit voller Soll-Zeit eingetragen.';
  document.getElementById('btn-tag-speichern').dataset.berufsschule = 'true';
});

document.getElementById('btn-tag-speichern').addEventListener('click', () => {
  const speichernBtn = document.getElementById('btn-tag-speichern');
  const istBerufsschule = speichernBtn.dataset.berufsschule === 'true';
  const bearbeiteId = speichernBtn.dataset.bearbeiteId; // undefined, wenn neuer Eintrag

  const tagDaten = {
    datum: document.getElementById('input-datum').value,
    ort: document.getElementById('input-ort').value,
    start: document.getElementById('input-start').value,
    ende: document.getElementById('input-ende').value,
    pause: parseInt(document.getElementById('input-pause').value) || 0,
    extraPause: parseInt(document.getElementById('input-extra-pause').value) || 0,
    istBerufsschule: istBerufsschule
  };

  tagDaten.ueberstundenMinuten = berechneUeberstunden(tagDaten);

  let tage = ladeTage();

  if (bearbeiteId) {
    // Bestehenden Tag ersetzen
    const index = tage.findIndex(t => t.id === Number(bearbeiteId));
    tagDaten.id = Number(bearbeiteId);
    tage[index] = tagDaten;
  } else {
    // Neuen Tag anlegen
    tagDaten.id = Date.now();
    tage.push(tagDaten);
  }

  speichereTage(tage);

  document.getElementById('tag-ergebnis').textContent =
    `Gespeichert! Überstunden an diesem Tag: ${minutenZuText(tagDaten.ueberstundenMinuten)}`;

  aktualisiereGesamtanzeige();

  // Formular-Merker zurücksetzen
  speichernBtn.dataset.berufsschule = 'false';
  delete speichernBtn.dataset.bearbeiteId;
});

// Beim Start der App: Gesamtanzeige direkt aktuell zeigen
aktualisiereGesamtanzeige();
// ---------- KALENDER ----------

// Baut die Liste aller gespeicherten Tage im Kalender-Bildschirm auf
function zeigeKalenderListe() {
  const tage = ladeTage();
  const container = document.getElementById('kalender-liste');
  container.innerHTML = '';

  const sortierteTage = [...tage].sort((a, b) => new Date(b.datum) - new Date(a.datum));

  if (sortierteTage.length === 0) {
    container.innerHTML = '<p>Noch keine Tage eingetragen.</p>';
    return;
  }

  sortierteTage.forEach(tag => {
    const eintrag = document.createElement('div');
    eintrag.className = 'kalender-eintrag';

    const ortText = tag.istBerufsschule ? 'Berufsschule' : (tag.ort === 'buero' ? 'Büro' : 'Homeoffice');
    const zeitText = tag.istBerufsschule ? '' : `${tag.start} – ${tag.ende} · `;
    const ueText = minutenZuText(tag.ueberstundenMinuten);

    eintrag.innerHTML = `
      <div class="kalender-info" data-id="${tag.id}">
        <strong>${tag.datum}</strong> (${ortText})<br>
        <span>${zeitText}${ueText}</span>
      </div>
      <button class="btn-loeschen" data-id="${tag.id}">Löschen</button>
    `;

    container.appendChild(eintrag);
  });

  // Klick auf den Info-Bereich (nicht den Löschen-Knopf) = Bearbeiten
  document.querySelectorAll('.kalender-info').forEach(info => {
    info.addEventListener('click', () => {
      const id = Number(info.getAttribute('data-id'));
      oeffneZumBearbeiten(id);
    });
  });

  document.querySelectorAll('.btn-loeschen').forEach(btn => {
    btn.addEventListener('click', () => {
      const idZumLoeschen = Number(btn.getAttribute('data-id'));
      let tage = ladeTage();
      tage = tage.filter(t => t.id !== idZumLoeschen);
      speichereTage(tage);
      zeigeKalenderListe();
      aktualisiereGesamtanzeige();
    });
  });
}

// Öffnet den "Neuer Tag"-Bildschirm, befüllt mit den Werten eines bestehenden Tages
function oeffneZumBearbeiten(id) {
  const tage = ladeTage();
  const tag = tage.find(t => t.id === id);
  if (!tag) return;

  document.getElementById('input-datum').value = tag.datum;
  document.getElementById('input-ort').value = tag.ort;
  document.getElementById('input-start').value = tag.start;
  document.getElementById('input-ende').value = tag.ende;
  document.getElementById('input-pause').value = tag.pause;
  document.getElementById('input-extra-pause').value = tag.extraPause;

  // Merken, dass wir gerade BEARBEITEN statt NEU ANLEGEN
  document.getElementById('btn-tag-speichern').dataset.bearbeiteId = id;
  document.getElementById('btn-tag-speichern').dataset.berufsschule = tag.istBerufsschule ? 'true' : 'false';
  document.getElementById('tag-ergebnis').textContent = 'Du bearbeitest einen bestehenden Eintrag.';

  zeigeBildschirm('screen-neuer-tag');
}
// Immer wenn der Kalender-Bildschirm geöffnet wird, Liste neu laden
btnKalender.addEventListener('click', zeigeKalenderListe);
document.querySelector('[data-target="screen-kalender"]').addEventListener('click', zeigeKalenderListe);
// ---------- ZURÜCK-KNOPF ----------

document.getElementById('btn-zurueck').addEventListener('click', () => {
  // Formular-Merker zurücksetzen, damit ein späterer neuer Eintrag nicht
  // versehentlich als "Bearbeiten" behandelt wird
  const speichernBtn = document.getElementById('btn-tag-speichern');
  speichernBtn.dataset.berufsschule = 'false';
  delete speichernBtn.dataset.bearbeiteId;
  document.getElementById('tag-ergebnis').textContent = '';

  zeigeBildschirm('screen-start');
});
// ---------- PAUSEN-TIMER ----------

let timerIntervall = null; // merkt sich den laufenden Timer, damit wir ihn stoppen können

document.getElementById('btn-timer-start').addEventListener('click', () => {
  // Falls schon ein Timer läuft, erst den alten stoppen (nicht zwei gleichzeitig)
  if (timerIntervall) {
    clearInterval(timerIntervall);
  }

  const pauseMinuten = parseInt(document.getElementById('input-pause').value) || 30;
  let verbleibendeSekunden = pauseMinuten * 60;

  const anzeige = document.getElementById('timer-anzeige');
  const btn = document.getElementById('btn-timer-start');
  btn.textContent = 'Timer läuft...';

  aktualisiereTimerAnzeige(verbleibendeSekunden, anzeige);

  timerIntervall = setInterval(() => {
    verbleibendeSekunden--;

    if (verbleibendeSekunden <= 0) {
      clearInterval(timerIntervall);
      timerIntervall = null;
      anzeige.textContent = 'Pause vorbei!';
      btn.textContent = 'Pause-Timer starten';
      return;
    }

    aktualisiereTimerAnzeige(verbleibendeSekunden, anzeige);
  }, 1000); // 1000 Millisekunden = jede Sekunde
});

// Wandelt Sekunden in "MM:SS" um und zeigt es an
function aktualisiereTimerAnzeige(sekunden, element) {
  const minuten = Math.floor(sekunden / 60);
  const restSekunden = sekunden % 60;
  const restText = restSekunden < 10 ? `0${restSekunden}` : restSekunden;
  element.textContent = `Verbleibend: ${minuten}:${restText}`;
}
// ---------- OFFLINE-FÄHIGKEIT AKTIVIEREN ----------

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}