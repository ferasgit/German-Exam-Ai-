import type { PracticeQuestionSeed } from "./practiceSeedLesen";

export const SCHREIBEN_SEEDS: PracticeQuestionSeed[] = [
  // ==================== TELC A1 ====================
  {
    examBoard: "telc",
    level: "A1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Anmeldung im Sportclub",
    passage:
      "Ihr Freund Pedro Silva (geboren am 14.05.1998) möchte Mitglied im Sportclub Berlin werden. Er wohnt in der Lindenstraße 8, 10115 Berlin, und möchte den Kurs 'Schwimmen' am Montagabend besuchen.",
    instruction: "Füllen Sie die fehlenden Felder im Anmeldeformular für Pedro aus.",
    formFields: [
      { label: "Vor- und Nachname", key: "fullName", expected: "Pedro Silva" },
      { label: "Geburtsdatum", key: "birthDate", expected: "14.05.1998" },
      { label: "Postleitzahl", key: "zipCode", expected: "10115" },
      { label: "Gewählter Kurs", key: "course", expected: "Schwimmen" },
    ],
    explanation:
      "Alle Angaben stammen direkt aus der kurzen Beschreibung von Pedro Silva.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Hotelbuchung am Bodensee",
    passage:
      "Frau Ananya Patel bucht ein Einzelzimmer im Hotel Seeblick in Konstanz. Sie reist am 12.08.2026 an und bleibt 3 Nächte. Sie bezahlt mit Kreditkarte.",
    instruction: "Tragen Sie die passenden Buchungsdaten in das Formular ein.",
    formFields: [
      { label: "Gastname", key: "guestName", expected: "Ananya Patel" },
      { label: "Reiseziel / Stadt", key: "city", expected: "Konstanz" },
      { label: "Anreisedatum", key: "arrival", expected: "12.08.2026" },
      { label: "Anzahl der Nächte", key: "nights", expected: "3" },
    ],
    explanation:
      "Achten Sie auf den Zielort Konstanz, das Anreisedatum 12.08.2026 und 3 Nächte.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Kurze E-Mail an die Sprachschule",
    passage:
      "Sie möchten nächsten Monat einen Deutschkurs A1 besuchen. Schreiben Sie an die Sprachschule Dialog.",
    instruction:
      "Schreiben Sie eine kurze E-Mail (ca. 30–40 Wörter) zu allen drei Punkten.",
    checklistPoints: [
      "Warum schreiben Sie? (Interesse an Deutschkurs A1)",
      "Wann können Sie lernen? (z. B. am Abend / vormittags)",
      "Fragen Sie nach dem Preis.",
    ],
    explanation:
      "Verwenden Sie eine höfliche Anrede ('Sehr geehrte Damen und Herren,') und einen Gruß am Ende ('Mit freundlichen Grüßen').",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Nachricht an eine Freundin",
    passage:
      "Ihre Freundin Sara hat Sie am Sonntag zum Kaffee eingeladen. Sie können aber leider nicht kommen.",
    instruction:
      "Schreiben Sie eine kurze Nachricht an Sara (ca. 30 Wörter) und beachten Sie alle drei Punkte.",
    checklistPoints: [
      "Bedanken Sie sich für die Einladung.",
      "Sagen Sie, warum Sie am Sonntag keine Zeit haben.",
      "Schlagen Sie einen neuen Tag vor (z. B. Dienstag).",
    ],
    explanation:
      "Bei einer Freundin benutzen Sie 'du': 'Liebe Sara, ... Viele Grüße'.",
    order: 2,
  },

  // ==================== GOETHE A1 ====================
  {
    examBoard: "goethe",
    level: "A1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Reiseanmeldung nach Dresden",
    passage:
      "Ihre Bekannte Eva Novak reist mit ihrem Mann nach Dresden (2 Personen). Sie fahren am 04.07.2026 mit dem Zug und zahlen bar im Reisebüro.",
    instruction: "Ergänzen Sie die vier Felder im Reiseformular.",
    formFields: [
      { label: "Name", key: "name", expected: "Eva Novak" },
      { label: "Anzahl der Personen", key: "persons", expected: "2" },
      { label: "Reiseziel", key: "destination", expected: "Dresden" },
      { label: "Zahlungsart", key: "payment", expected: "bar" },
    ],
    explanation:
      "Eva Novak reist mit ihrem Mann (2 Personen) nach Dresden und bezahlt bar.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Anmeldung in der Stadtbibliothek",
    passage:
      "Herr Tariq Hassan möchte einen Bibliotheksausweis. Seine Telefonnummer ist 0176-445590 und seine E-Mail-Adresse lautet tariq@mail.de. Er lebt in Frankfurt.",
    instruction: "Füllen Sie die fehlenden Angaben im Bibliotheksantrag aus.",
    formFields: [
      { label: "Name", key: "name", expected: "Tariq Hassan" },
      { label: "Wohnort", key: "city", expected: "Frankfurt" },
      { label: "Telefon", key: "phone", expected: "0176-445590" },
      { label: "E-Mail", key: "email", expected: "tariq@mail.de" },
    ],
    explanation:
      "Übertragen Sie Name, Wohnort, Telefonnummer und E-Mail-Adresse exakt.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Urlaubsinformation beim Hotel erfragen",
    passage:
      "Sie wollen im August Urlaub in München machen. Schreiben Sie eine kurze E-Mail an die Touristeninformation.",
    instruction:
      "Schreiben Sie ca. 30 Wörter und nennen Sie alle drei Leitpunkte.",
    checklistPoints: [
      "Wann kommen Sie nach München?",
      "Fragen Sie nach einem günstigen Hotel.",
      "Fragen Sie nach einem Stadtplan.",
    ],
    explanation:
      "Achten Sie auf höfliche Sie-Formen ('Können Sie mir bitte helfen?') und Grußformel.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Einladung zum Abendessen",
    passage:
      "Sie haben eine neue Wohnung und möchten Ihren Kollegen Paul einladen.",
    instruction:
      "Schreiben Sie eine kurze Einladung (ca. 30 Wörter) zu allen drei Punkten.",
    checklistPoints: [
      "Wann ist das Essen? (Tag und Uhrzeit)",
      "Wo wohnen Sie? (Adresse)",
      "Was soll Paul mitbringen?",
    ],
    explanation:
      "Schreiben Sie kurz und freundlich in der du-Form oder Sie-Form — je nachdem, wie gut Sie Paul kennen.",
    order: 2,
  },

  // ==================== TELC A2 ====================
  {
    examBoard: "telc",
    level: "A2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Anmeldung zum Erste-Hilfe-Kurs",
    passage:
      "Die Auszubildende Sofia Rossi (E-Mail: sofia.rossi@klinik.de) meldet sich für den Erste-Hilfe-Kurs am 22.09.2026 an. Ihr Arbeitgeber ist das Klinikum Nord.",
    instruction: "Tragen Sie alle benötigten Daten in das Kursformular ein.",
    formFields: [
      { label: "Teilnehmerin", key: "participant", expected: "Sofia Rossi" },
      { label: "E-Mail", key: "email", expected: "sofia.rossi@klinik.de" },
      { label: "Kurstermin", key: "date", expected: "22.09.2026" },
      { label: "Arbeitgeber", key: "employer", expected: "Klinikum Nord" },
    ],
    explanation:
      "Übernehmen Sie Name, E-Mail, Datum und Arbeitgeber vollständig aus dem Prompt.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Paket-Umleitung im Online-Shop",
    passage:
      "Herr Mateo Gomez möchte sein Paket mit der Bestellnummer DE-8821 nicht nach Hause, sondern in die Filiale 'Postpunkt Mitte' liefern lassen. Abholdatum ist der 05.11.2026.",
    instruction: "Vervollständigen Sie das Lieferformular.",
    formFields: [
      { label: "Empfänger", key: "recipient", expected: "Mateo Gomez" },
      { label: "Bestellnummer", key: "orderNumber", expected: "DE-8821" },
      { label: "Wunschfiliale", key: "branch", expected: "Postpunkt Mitte" },
      { label: "Abholdatum", key: "pickupDate", expected: "05.11.2026" },
    ],
    explanation:
      "Alle vier Angaben lassen sich direkt der Versandnachricht entnehmen.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "SMS / E-Mail an den Vermieter",
    passage:
      "In Ihrer Wohnung funktioniert die Heizung im Wohnzimmer nicht mehr. Schreiben Sie Ihrem Vermieter, Herrn Krause.",
    instruction:
      "Schreiben Sie eine kurze Nachricht (ca. 45–60 Wörter) zu allen drei Punkten.",
    checklistPoints: [
      "Erklären Sie das Problem (Heizung funktioniert nicht).",
      "Schreiben Sie, seit wann das Problem besteht.",
      "Schlagen Sie vor, wann ein Handwerker kommen kann.",
    ],
    explanation:
      "Benutzen Sie eine formelle Anrede ('Sehr geehrter Herr Krause,') und verbinden Sie Sätze mit 'weil' oder 'deshalb'.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Dankesnachricht nach dem Ausflug",
    passage:
      "Sie haben am Wochenende mit Ihrem Freund Jonas einen Ausflug in die Berge gemacht.",
    instruction:
      "Schreiben Sie Jonas eine E-Mail (ca. 45–60 Wörter) über das Wochenende.",
    checklistPoints: [
      "Bedanken Sie sich für die schöne Organisation.",
      "Schreiben Sie, was Ihnen am besten gefallen hat.",
      "Laden Sie Jonas nächste Woche zu sich ein.",
    ],
    explanation:
      "Verwenden Sie Perfektformen für die Erzählung über das Wochenende (z. B. 'Wir haben viel gelacht', 'Wir sind gewandert').",
    order: 2,
  },

  // ==================== GOETHE A2 ====================
  {
    examBoard: "goethe",
    level: "A2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Fundbüro Verlustmeldung",
    passage:
      "Frau Linnea Berg hat am 19.04.2026 in der Straßenbahn Linie 4 einen schwarzen Rucksack verloren. Ihre Telefonnummer ist 0152-901234.",
    instruction: "Füllen Sie die Verlustmeldung für das Fundbüro aus.",
    formFields: [
      { label: "Name", key: "name", expected: "Linnea Berg" },
      { label: "Verlustdatum", key: "lossDate", expected: "19.04.2026" },
      { label: "Gegenstand", key: "item", expected: "schwarzer Rucksack" },
      { label: "Verkehrsmittel", key: "transit", expected: "Straßenbahn Linie 4" },
    ],
    explanation:
      "Nennen Sie Gegenstand, Datum, Linie 4 und Name präzise.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Anmeldung zum Tandem-Abend",
    passage:
      "Herr Arnav Nair spricht Hindi und lernt Deutsch auf Niveau A2. Er möchte am Mittwoch teilnehmen und bevorzugt das Thema 'Beruf'.",
    instruction: "Ergänzen Sie das Anmeldeformular für das Sprachtandem.",
    formFields: [
      { label: "Name", key: "name", expected: "Arnav Nair" },
      { label: "Muttersprache", key: "nativeLang", expected: "Hindi" },
      { label: "Deutschniveau", key: "level", expected: "A2" },
      { label: "Wunschtag", key: "day", expected: "Mittwoch" },
    ],
    explanation:
      "Alle Angaben entsprechen den Informationen aus dem Profil von Herrn Nair.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Entschuldigung beim Kursleiter",
    passage:
      "Sie können morgen nicht zum Deutschkurs kommen, weil Sie einen wichtigen Termin beim Zahnarzt haben.",
    instruction:
      "Schreiben Sie eine Nachricht an Ihren Lehrer, Herrn Weber (ca. 45–60 Wörter).",
    checklistPoints: [
      "Entschuldigen Sie sich für morgen.",
      "Nennen Sie den Grund.",
      "Fragen Sie nach den Hausaufgaben.",
    ],
    explanation:
      "Verwenden Sie den Nebensatz mit 'weil' ('weil ich einen Termin beim Zahnarzt habe').",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Geburtstagsfeier planen",
    passage:
      "Ihr Kollege Tobias feiert am Freitag seinen Geburtstag im Büro. Sie schreiben Ihrer Kollegin Hannah.",
    instruction:
      "Schreiben Sie Hannah eine kurze Nachricht (ca. 45–60 Wörter).",
    checklistPoints: [
      "Wann beginnt die kleine Feier?",
      "Was möchten Sie zusammen kaufen?",
      "Was soll Hannah mitbringen?",
    ],
    explanation:
      "Achten Sie auf klare Vorschläge mit 'Wir könnten...' oder 'Kannst du bitte...?'",
    order: 2,
  },

  // ==================== TELC B1 ====================
  {
    examBoard: "telc",
    level: "B1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Urlaubsantrag in der Klinik",
    passage:
      "Krankenpfleger Samuel Mensah (Personalnummer: P-3049) auf Station 'Innere Medizin' beantragt Erholungsurlaub vom 03.08.2026 bis 14.08.2026. Als Vertretung wurde Kollegin Laura Fink eingetragen.",
    instruction: "Übertragen Sie die Daten korrekt in den digitalen Urlaubsantrag.",
    formFields: [
      { label: "Mitarbeiter", key: "employee", expected: "Samuel Mensah" },
      { label: "Personalnummer", key: "staffId", expected: "P-3049" },
      { label: "Station", key: "ward", expected: "Innere Medizin" },
      { label: "Vertretung", key: "substitute", expected: "Laura Fink" },
    ],
    explanation:
      "Achten Sie bei Dienstformularen besonders auf Personalnummer, Station und eingetragene Vertretung.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Anmeldung zur telc B1-Prüfung",
    passage:
      "Frau Mei-Ling Chen meldet sich für die Prüfung 'telc Deutsch B1' am 27.06.2026 in Stuttgart an. Sie wählt den Zahlungsweg 'Überweisung'.",
    instruction: "Vervollständigen Sie die Prüfungsanmeldung.",
    formFields: [
      { label: "Name", key: "name", expected: "Mei-Ling Chen" },
      { label: "Prüfungsstufe", key: "examLevel", expected: "B1" },
      { label: "Prüfungsort", key: "location", expected: "Stuttgart" },
      { label: "Zahlungsart", key: "payment", expected: "Überweisung" },
    ],
    explanation:
      "Alle Angaben finden sich direkt im Anmeldungstext.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Brief an die Stationsleitung: Schichttausch",
    passage:
      "Sie arbeiten im Krankenhaus und haben nächsten Samstag Frühschicht. Sie müssen aber dringend an einer Familienfeier teilnehmen und möchten mit einem Kollegen tauschen.",
    instruction:
      "Schreiben Sie eine höfliche E-Mail (ca. 100–120 Wörter) an Ihre Stationsleitung Frau Meyer.",
    checklistPoints: [
      "Grund für Ihr Schreiben und um welche Schicht es geht",
      "Erklärung, warum der Termin wichtig ist",
      "Vorschlag, welcher Kollege Sie vertritt",
      "Bitte um Rückmeldung und Dank",
    ],
    explanation:
      "Verbinden Sie alle vier Leitpunkte flüssig mit Nebensätzen ('obwohl', 'damit', 'weil') und formeller Sie-Anrede.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Antwort an eine Freundin: Neuer Beruf",
    passage:
      "Ihre Freundin Julia hat Ihnen geschrieben, dass sie bald ihre erste Stelle als Pflegekraft beginnt, aber etwas nervös ist.",
    instruction:
      "Schreiben Sie eine persönliche Antwort-E-Mail (ca. 100–120 Wörter).",
    checklistPoints: [
      "Glückwunsch zum neuen Job",
      "Tipps für die ersten Arbeitstage (z. B. Fragen stellen, Notizen machen)",
      "Eigene Erfahrung aus Ihrem Arbeits- oder Lernalltag",
      "Vorschlag für ein baldiges Treffen",
    ],
    explanation:
      "Halten Sie einen herzlichen, persönlichen Ton in der du-Form ein und bauen Sie alle vier Punkte ein.",
    order: 2,
  },

  // ==================== GOETHE B1 ====================
  {
    examBoard: "goethe",
    level: "B1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Schadensmeldung im Mietshaus",
    passage:
      "Mieter Daniel Weber (Wohnung 3B) meldet einen tropfenden Wasserhahn im Badezimmer. Der Schaden besteht seit dem 10.10.2026. Er ist telefonisch ab 17:00 Uhr erreichbar.",
    instruction: "Füllen Sie die digitale Mängelanzeige aus.",
    formFields: [
      { label: "Mieter", key: "tenant", expected: "Daniel Weber" },
      { label: "Wohnungsnummer", key: "unit", expected: "3B" },
      { label: "Schaden / Ort", key: "issue", expected: "tropfender Wasserhahn im Badezimmer" },
      { label: "Erreichbar ab", key: "availableFrom", expected: "17:00 Uhr" },
    ],
    explanation:
      "Geben Sie Wohnungsnummer, Schaden und Erreichbarkeit klar an.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Teilnahme am Sprachcafé",
    passage:
      "Frau Clara Mendes (Niveau B1) möchte sich als freiwillige Helferin für das wöchentliche Sprachcafé registrieren. Ihr Schwerpunkt ist 'Alltagskommunikation' und sie bevorzugt den Donnerstag.",
    instruction: "Füllen Sie die Registrierungskarte aus.",
    formFields: [
      { label: "Name", key: "name", expected: "Clara Mendes" },
      { label: "Sprachniveau", key: "level", expected: "B1" },
      { label: "Schwerpunkt", key: "focus", expected: "Alltagskommunikation" },
      { label: "Wochentag", key: "day", expected: "Donnerstag" },
    ],
    explanation:
      "Alle Angaben entsprechen dem Profil von Clara Mendes.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Forumsbeitrag: Einkaufen im Internet oder im Geschäft?",
    passage:
      "In einem Internetforum wird darüber diskutiert, ob man Kleidung und Bücher lieber online oder in lokalen Geschäften kaufen sollte.",
    instruction:
      "Schreiben Sie einen Diskussionsbeitrag (ca. 80–100 Wörter) mit Ihrer Meinung.",
    checklistPoints: [
      "Eigene Einkaufsgewohnheiten beschreiben",
      "Einen Vorteil und einen Nachteil des Online-Shoppings nennen",
      "Eigene Meinung deutlich begründen",
    ],
    explanation:
      "Nutzen Sie Redemittel für Meinungsäußerungen ('Meiner Meinung nach...', 'Einerseits..., andererseits...').",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Nachricht an die Kursleitung: Verspätete Abgabe",
    passage:
      "Sie konnten Ihre Projektarbeit nicht pünktlich abgeben, weil Sie letzte Woche krank waren.",
    instruction:
      "Schreiben Sie eine formelle E-Mail an Ihre Kursleiterin Frau Dr. Hartmann (ca. 80 Wörter).",
    checklistPoints: [
      "Höfliche Entschuldigung für die Verspätung",
      "Kurze Begründung nennen",
      "Neuen Abgabetermin vorschlagen",
    ],
    explanation:
      "Wählen Sie einen respektvollen Ton ('Sehr geehrte Frau Dr. Hartmann') und klare Konjunktiv-II-Bitten ('Könnten Sie bitte...').",
    order: 2,
  },

  // ==================== TELC B2 ====================
  {
    examBoard: "telc",
    level: "B2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Fortbildungsantrag Pflegeberuf",
    passage:
      "Gesundheits- und Krankenpflegerin Nora Al-Khatib beantragt die Kostenübernahme (480 Euro) für das Seminar 'Wundmanagement Aufbaukurs' vom 16.11.2026 bis 18.11.2026 beim Anbieter 'MedAkademie Süd'.",
    instruction: "Vervollständigen Sie den Antrag auf Fortbildungsförderung.",
    formFields: [
      { label: "Antragstellerin", key: "applicant", expected: "Nora Al-Khatib" },
      { label: "Seminartitel", key: "seminar", expected: "Wundmanagement Aufbaukurs" },
      { label: "Bildungsträger", key: "provider", expected: "MedAkademie Süd" },
      { label: "Gesamtkosten", key: "cost", expected: "480 Euro" },
    ],
    explanation:
      "Bei B2-Anträgen müssen Seminartitel, Träger und exakte Kosten fehlerfrei übernommen werden.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Reklamation eines Sprachkurses (Formblatt)",
    passage:
      "Teilnehmer Lucas Ferreira (Kundennummer: K-9912) reklamiert den Online-Kurs 'B2 Beruf' aufgrund technischer Ausfälle am 02.09.2026 und beantragt eine anteilige Erstattung von 120 Euro.",
    instruction: "Füllen Sie die offiziellen Felder der Reklamationsmeldung aus.",
    formFields: [
      { label: "Kunde", key: "customer", expected: "Lucas Ferreira" },
      { label: "Kundennummer", key: "customerId", expected: "K-9912" },
      { label: "Betroffener Kurs", key: "course", expected: "B2 Beruf" },
      { label: "Geforderte Erstattung", key: "refund", expected: "120 Euro" },
    ],
    explanation:
      "Kundennummer, Kursbezeichnung und Erstattungsbetrag müssen eindeutig dokumentiert werden.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Beschwerdebrief: Mangelhafte Kursorganisation",
    passage:
      "Sie haben einen teuren Intensivkurs zur B2-Prüfungsvorbereitung gebucht, doch mehrere Unterrichtsstunden fielen ohne Ersatz aus und das Lehrmaterial war veraltet.",
    instruction:
      "Verfassen Sie ein formelles Beschwerdeschreiben an das Institut (ca. 150–180 Wörter).",
    checklistPoints: [
      "Anlass des Schreibens und Erwartungen vor Kursbeginn",
      "Konkrete Schilderung der aufgetretenen Mängel",
      "Forderung nach angemessener Lösung oder Teilrückerstattung",
      "Fristsetzung für eine Antwort",
    ],
    explanation:
      "Verwenden Sie gehobene B2-Ausdrucksweisen ('zu meinem Bedauern musste ich feststellen...', 'ich erwarte eine Rückmeldung bis zum...').",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Bitte um Information: Berufliche Anerkennung",
    passage:
      "Sie möchten sich beim Klinikum Stuttgart für ein Anpassungsprogramm im Bereich Pflege bewerben und benötigen vorab verbindliche Informationen.",
    instruction:
      "Schreiben Sie eine formelle Anfrage an die Personalabteilung (ca. 150 Wörter).",
    checklistPoints: [
      "Kurze Vorstellung Ihrer beruflichen Qualifikation",
      "Fragen zu Dauer, Vergütung und Praxisanleitung",
      "Frage nach einzureichenden Dokumenten",
      "Höflicher Schluss mit Gesprächsangebot",
    ],
    explanation:
      "Achten Sie auf indirekte Fragesätze ('Darf ich Sie fragen, ob...', 'Könnten Sie mir mitteilen, welche Unterlagen...').",
    order: 2,
  },

  // ==================== GOETHE B2 ====================
  {
    examBoard: "goethe",
    level: "B2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Protokoll-Stichpunkte: Teambesprechung",
    passage:
      "Im Protokoll der Stationssitzung am 11.05.2026 wird festgehalten: Moderatorin ist Frau Dr. Keller, Schwerpunkt ist 'Neue Medikamenten-Checkliste', Umsetzungsdatum ist der 01.06.2026.",
    instruction: "Tragen Sie die vier Kernangaben in das Protokollformular ein.",
    formFields: [
      { label: "Sitzungsdatum", key: "meetingDate", expected: "11.05.2026" },
      { label: "Moderatorin", key: "moderator", expected: "Dr. Keller" },
      { label: "Schwerpunkt", key: "topic", expected: "Neue Medikamenten-Checkliste" },
      { label: "Umsetzung ab", key: "effectiveDate", expected: "01.06.2026" },
    ],
    explanation:
      "Übernehmen Sie Daten, verantwortliche Person und Beschlussgegenstand exakt.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "schreiben",
    teil: 1,
    questionType: "form_filling",
    title: "Antrag auf Bildungsurlaub",
    passage:
      "Herr Mateo Silva beantragt 5 Tage Bildungsurlaub für den Kurs 'Interkulturelle Kommunikation im Gesundheitswesen' (Kursnummer: BU-214) vom 07.09.2026 bis 11.09.2026.",
    instruction: "Füllen Sie die fehlenden Felder im Bildungsurlaub-Formular aus.",
    formFields: [
      { label: "Name", key: "name", expected: "Mateo Silva" },
      { label: "Kursnummer", key: "courseCode", expected: "BU-214" },
      { label: "Anzahl Tage", key: "days", expected: "5" },
      { label: "Zeitraum", key: "period", expected: "07.09.2026 bis 11.09.2026" },
    ],
    explanation:
      "Alle Angaben werden direkt dem Antragsszenario entnommen.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Forumsbeitrag: Künstliche Intelligenz in der Pflege und Medizin",
    passage:
      "In einem Fachforum diskutieren Nutzer darüber, ob KI-Dokumentationssysteme in Kliniken den Arbeitsalltag entlasten oder den menschlichen Kontakt verringern.",
    instruction:
      "Schreiben Sie einen strukturierten Forumsbeitrag (ca. 160–200 Wörter).",
    checklistPoints: [
      "Ihre persönliche Haltung zum Thema äußern",
      "Gründe nennen, warum digitale Tools im Klinikalltag genutzt werden",
      "Mögliche Risiken oder Grenzen diskutieren",
      "Alternativen oder sinnvolle Rahmenbedingungen vorschlagen",
    ],
    explanation:
      "Gliedern Sie in Einleitung, Argumentation, Abwägung und Fazit mit konzessiven Konnektoren ('zwar..., aber', 'dennoch').",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "schreiben",
    teil: 2,
    questionType: "guided_writing",
    title: "Formelle E-Mail an die Klinikdirektion: Weiterbildungsvorschlag",
    passage:
      "Sie haben bemerkt, dass neue internationale Kolleginnen und Kollegen am Anfang Schwierigkeiten mit medizinischen Abkürzungen haben, und möchten einen kurzen Workshop vorschlagen.",
    instruction:
      "Schreiben Sie eine überzeugende E-Mail an die Pflegedienstleitung (ca. 120–150 Wörter).",
    checklistPoints: [
      "Anlass Ihres Vorschlags verständlich erklären",
      "Konkreten Ablauf oder Umfang des Workshops skizzieren",
      "Vorteile für das gesamte Stationsteam hervorheben",
      "Um ein kurzes Gespräch bitten",
    ],
    explanation:
      "Achten Sie auf diplomatische, lösungsorientierte Sprache ('Ich möchte anregen, ...', 'Dadurch ließe sich...').",
    order: 2,
  },
];
