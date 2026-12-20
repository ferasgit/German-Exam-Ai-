import type {
  CefrLevel,
  ExamBoard,
  IPracticeFormField,
  PracticeSkill,
  PracticeTeil,
} from "../models/PracticeQuestion";

export interface PracticeQuestionSeed {
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  questionType: string;
  maxAudioPlays?: number;
  title: string;
  instruction: string;
  passage?: string;
  audioText?: string;
  audioUrl?: string;
  formFields?: IPracticeFormField[];
  options?: string[];
  correctAnswer?: string | boolean;
  checklistPoints?: string[];
  explanation: string;
  order: number;
}

export const LESEN_SEEDS: PracticeQuestionSeed[] = [
  // ==================== TELC A1 ====================
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Einladung zum Geburtstag",
    passage:
      "Hallo Lukas, am Samstag habe ich Geburtstag. Ich mache um 18 Uhr eine kleine Party in meiner Wohnung in der Hauptstraße 12. Kannst du bitte eine Flasche Cola mitbringen? Deine Schwester Anna kann auch gern mitkommen! Liebe Grüße, Mia.",
    instruction: "Aussage: Die Geburtstagsparty beginnt am Samstagabend um 18 Uhr.",
    correctAnswer: true,
    explanation:
      "Im Text steht: 'am Samstag habe ich Geburtstag. Ich mache um 18 Uhr eine kleine Party.' Die Aussage ist richtig.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Nachricht vom Deutschkurs",
    passage:
      "Liebe Kursteilnehmer, unser Kursraum ist heute nicht Raum 204, sondern Raum 108 im ersten Stock. Frau Weber kommt zehn Minuten später. Bitte warten Sie im Raum 108.",
    instruction: "Aussage: Der Deutschkurs findet heute im Raum 204 statt.",
    correctAnswer: false,
    explanation:
      "Heute findet der Kurs nicht in Raum 204, sondern in Raum 108 statt. Deshalb ist die Aussage falsch.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Wohnungssuche in München",
    passage:
      "Situation: Sie suchen am Wochenende ein günstiges Wörterbuch Deutsch–Englisch für Ihren Kurs.\n\nAnzeige A: Buchhandlung Zentrum – Große Auswahl an Kinderbüchern und Romanen. Sonntag geschlossen.\nAnzeige B: Flohmarkt am Marienplatz – Jeden Samstag von 8 bis 14 Uhr. Gebrauchte Schul- und Wörterbücher ab 3 Euro.\nAnzeige C: Stadtbibliothek Süd – Kostenlose Zeitungen lesen, montags bis freitags geöffnet.",
    instruction: "Welche Anzeige passt zu Ihrer Situation?",
    options: [
      "a) Anzeige A – Buchhandlung Zentrum",
      "b) Anzeige B – Flohmarkt am Marienplatz",
      "c) Anzeige C – Stadtbibliothek Süd",
    ],
    correctAnswer: "b) Anzeige B – Flohmarkt am Marienplatz",
    explanation:
      "Der Flohmarkt ist am Samstag geöffnet und bietet günstige gebrauchte Wörterbücher ab 3 Euro an.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Günstiges Mittagessen",
    passage:
      "Situation: Sie haben zwischen 12:00 und 13:00 Uhr Pause und möchten für unter 8 Euro warm essen.\n\nAnzeige A: Café Sonnenschein – Kaffee und Kuchen ab 14 Uhr, warmes Essen nur abends.\nAnzeige B: Bäckerei Stern – Nur belegte Brötchen und kalte Getränke zum Mitnehmen.\nAnzeige C: Mensa am Park – Täglich 11:30–14:00 Uhr zwei warme Menüs für 6,50 Euro.",
    instruction: "Wo können Sie heute Mittag warm und günstig essen?",
    options: [
      "a) Café Sonnenschein",
      "b) Bäckerei Stern",
      "c) Mensa am Park",
    ],
    correctAnswer: "c) Mensa am Park",
    explanation:
      "Die Mensa am Park serviert von 11:30 bis 14:00 Uhr warme Menüs für 6,50 Euro.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Schild im Supermarkt",
    passage:
      "Schild an der Kasse: 'Liebe Kunden, heute können Sie hier leider nur bar bezahlen. Der Kartenautomat ist defekt.'",
    instruction: "Aussage: Sie können heute an dieser Kasse mit Ihrer Bankkarte bezahlen.",
    correctAnswer: false,
    explanation:
      "Das Schild informiert, dass man heute nur bar bezahlen kann, weil der Kartenautomat defekt ist.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Öffnungszeiten der Apotheke",
    passage:
      "Stadt-Apotheke: Montag–Freitag 08:30–18:30 Uhr, Samstag 09:00–13:00 Uhr. Sonntag geschlossen.",
    instruction: "Aussage: Am Samstagvormittag um 10 Uhr ist die Apotheke geöffnet.",
    correctAnswer: true,
    explanation:
      "Am Samstag ist die Apotheke von 09:00 bis 13:00 Uhr geöffnet, also auch um 10 Uhr.",
    order: 2,
  },

  // ==================== GOETHE A1 ====================
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "E-Mail aus Hamburg",
    passage:
      "Liebe Sara, ich bin jetzt seit Montag in Hamburg. Das Wetter ist kalt, aber die Stadt gefällt mir sehr gut. Morgen fahre ich mit dem Zug weiter nach Bremen und besuche meinen Bruder. Am Freitag komme ich zurück nach Berlin. Bis bald! Dein Tom.",
    instruction: "Aussage: Tom bleibt bis Freitag in Hamburg.",
    correctAnswer: false,
    explanation:
      "Tom fährt schon morgen mit dem Zug weiter nach Bremen und besucht dort seinen Bruder.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Neuer Job im Café",
    passage:
      "Hallo Jana, ich arbeite ab nächster Woche im Café am Bahnhof! Ich arbeite dort immer dienstags und donnerstags von 9 bis 15 Uhr. Am Wochenende habe ich frei. Komm mich doch mal besuchen! Liebe Grüße, Lena.",
    instruction: "Aussage: Lena arbeitet ab nächster Woche auch samstags.",
    correctAnswer: false,
    explanation:
      "Lena schreibt ausdrücklich: 'Am Wochenende habe ich frei.' Sie arbeitet nur dienstags und donnerstags.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Fahrkarte für den Bus",
    passage:
      "Situation: Sie möchten online ein Ticket für den Fernbus von Köln nach Frankfurt buchen.\n\nWebsite A: www.stadtplan-koeln.de – Kostenlose Karten und Sehenswürdigkeiten der Stadt Köln.\nWebsite B: www.reisebus-direkt.de – Günstige Bustickets deutschlandweit online kaufen und ausdrucken.\nWebsite C: www.auto-mieten-24.de – Mietwagen für Urlaub und Geschäft.",
    instruction: "Welche Website wählen Sie?",
    options: [
      "a) www.stadtplan-koeln.de",
      "b) www.reisebus-direkt.de",
      "c) www.auto-mieten-24.de",
    ],
    correctAnswer: "b) www.reisebus-direkt.de",
    explanation:
      "Auf www.reisebus-direkt.de kann man Fernbustickets deutschlandweit online kaufen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Deutsch lernen am Abend",
    passage:
      "Situation: Sie arbeiten tagsüber und möchten zweimal pro Woche abends nach 18 Uhr Deutsch lernen.\n\nKurs A: Sprachschule Alpha – Intensivkurs Deutsch, Montag bis Freitag 09:00–12:30 Uhr.\nKurs B: Volkshochschule Mitte – Abendkurs A1, Dienstag und Donnerstag 18:30–20:00 Uhr.\nKurs C: Privatlehrer Online – Nur Samstagvormittag 10:00–12:00 Uhr.",
    instruction: "Welcher Kurs passt zu Ihrer Arbeitszeit?",
    options: [
      "a) Sprachschule Alpha",
      "b) Volkshochschule Mitte",
      "c) Privatlehrer Online",
    ],
    correctAnswer: "b) Volkshochschule Mitte",
    explanation:
      "Der Abendkurs der Volkshochschule Mitte findet dienstags und donnerstags ab 18:30 Uhr statt.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hinweis im Krankenhaus",
    passage:
      "Besuchszeiten Station 3: Täglich von 14:00 bis 19:00 Uhr. Bitte schalten Sie Ihr Handy auf lautlos.",
    instruction: "Aussage: Besucher dürfen um 16:00 Uhr auf Station 3 kommen.",
    correctAnswer: true,
    explanation:
      "16:00 Uhr liegt innerhalb der täglichen Besuchszeit von 14:00 bis 19:00 Uhr.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Schild am Parkplatz",
    passage:
      "Schild: 'Privatparkplatz für Mitarbeiter – Unbefugte Fahrzeuge werden kostenpflichtig abgeschleppt.'",
    instruction: "Aussage: Gäste dürfen hier kostenlos am Wochenende parken.",
    correctAnswer: false,
    explanation:
      "Es ist ein Privatparkplatz nur für Mitarbeiter; fremde Fahrzeuge werden abgeschleppt.",
    order: 2,
  },

  // ==================== TELC A2 ====================
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Umzug am Wochenende",
    passage:
      "Lieber Ben, vielen Dank für deine Hilfe beim Umzug am letzten Samstag! Ohne dein großes Auto hätten wir die schweren Schränke nie in die neue Wohnung gebracht. Nächsten Freitag möchten wir dich und Lisa zum Abendessen einladen. Passt es euch ab 19 Uhr? Viele Grüße, Tim.",
    instruction: "Aussage: Tim hat beim Umzug ein kleines Auto von Lisa geliehen.",
    correctAnswer: false,
    explanation:
      "Ben hat mit seinem großen Auto beim Umzug geholfen, nicht Lisa.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Ferienjob im Hotel",
    passage:
      "Hallo Emma, ich habe eine gute Nachricht: Das Hotel Alpenblick hat mich für August genommen! Ich helfe beim Frühstücksservice und arbeite von 6:30 bis 13:30 Uhr. Danach habe ich den ganzen Nachmittag frei und kann am See schwimmen gehen. Liebe Grüße, Noah.",
    instruction: "Aussage: Noah hat im August nachmittags Zeit für den See.",
    correctAnswer: true,
    explanation:
      "Noah arbeitet bis 13:30 Uhr und schreibt, dass er danach den ganzen Nachmittag frei hat.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Sportkurs nach der Arbeit",
    passage:
      "Situation: Frau Klein hat Rückenschmerzen und sucht am Mittwochabend einen ruhigen Gymnastikkurs in der Nähe.\n\nAnzeige A: Fitness-Club Power – Intensives Krafttraining jeden Tag rund um die Uhr.\nAnzeige B: Gesundheitszentrum Aktiv – Rückengymnastik für Anfänger, mittwochs 18:30–19:30 Uhr, erste Stunde gratis.\nAnzeige C: Schwimmverein Nord – Kraulkurs für Kinder jeden Samstagmorgen.",
    instruction: "Welches Angebot passt zu Frau Klein?",
    options: [
      "a) Fitness-Club Power",
      "b) Gesundheitszentrum Aktiv",
      "c) Schwimmverein Nord",
    ],
    correctAnswer: "b) Gesundheitszentrum Aktiv",
    explanation:
      "Das Gesundheitszentrum Aktiv bietet genau mittwochs abends Rückengymnastik an.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Gebrauchtes Fahrrad kaufen",
    passage:
      "Situation: David braucht ein Damen- oder Herrenrad mit Licht für den Weg zur Arbeit und will maximal 150 Euro ausgeben.\n\nAnzeige A: Zweirad-Werkstatt – Geprüfte Stadträder mit Licht und Schloss ab 120 Euro, Probefahrt möglich.\nAnzeige B: Rennrad-Shop Pro – Neue Carbon-Rennräder ab 1.400 Euro.\nAnzeige C: Kinderland – Laufräder und Kinderfahrräder bis 16 Zoll.",
    instruction: "Welche Anzeige ist richtig für David?",
    options: [
      "a) Zweirad-Werkstatt",
      "b) Rennrad-Shop Pro",
      "c) Kinderland",
    ],
    correctAnswer: "a) Zweirad-Werkstatt",
    explanation:
      "In der Zweirad-Werkstatt gibt es geprüfte Stadträder mit Licht ab 120 Euro.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Aushang im Wohnhaus",
    passage:
      "Liebe Mieterinnen und Mieter, am Dienstag wird zwischen 9:00 und 12:00 Uhr das Wasser wegen einer Reparatur abgestellt. Bitte füllen Sie vorher genügend Trinkwasser ab. Hausverwaltung Meyer.",
    instruction: "Aussage: Am Dienstagvormittag funktioniert die Dusche im Haus nicht.",
    correctAnswer: true,
    explanation:
      "Zwischen 9:00 und 12:00 Uhr gibt es am Dienstag kein Wasser wegen der Reparatur.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hinweis im Schwimmbad",
    passage:
      "Stadtbad West: Während der Schulferien öffnet das Hallenbad schon um 7:00 Uhr statt um 9:00 Uhr. Die Sauna bleibt montags wegen Reinigung geschlossen.",
    instruction: "Aussage: In den Schulferien kann man am Montagmorgen in die Sauna gehen.",
    correctAnswer: false,
    explanation:
      "Die Sauna bleibt montags wegen Reinigung geschlossen.",
    order: 2,
  },

  // ==================== GOETHE A2 ====================
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Reisebericht aus Wien",
    passage:
      "Liebe Eltern, wir sind gut in Wien angekommen. Unser Hotel liegt zwar nicht direkt im Zentrum, aber die U-Bahn ist gleich um die Ecke. Gestern haben wir das Schloss Schönbrunn besichtigt und abends ein Konzert gehört. Morgen fahren wir leider schon weiter. Bis bald, Hannah.",
    instruction: "Aussage: Hannah kann von ihrem Hotel aus schnell mit der U-Bahn fahren.",
    correctAnswer: true,
    explanation:
      "Sie schreibt: 'die U-Bahn ist gleich um die Ecke.' Die Aussage stimmt.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Praktikum im Kindergarten",
    passage:
      "Hallo Jonas, mein Praktikum im Kindergarten macht riesigen Spaß. Morgens spielen wir im Garten, und mittags lese ich den Kindern Geschichten vor. Nur das frühe Aufstehen um halb sechs fällt mir schwer, weil der Bus nur einmal pro Stunde fährt.",
    instruction: "Aussage: Die Schreiberin steht gern um 5:30 Uhr auf.",
    correctAnswer: false,
    explanation:
      "Im Text steht: 'Nur das frühe Aufstehen um halb sechs fällt mir schwer.'",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Hilfe beim Umzug organisieren",
    passage:
      "Situation: Sie ziehen am Ende des Monats um und suchen Studenten, die beim Möbeltragen helfen.\n\nAnzeige A: Umzugs-Helfer StudiJob – Zuverlässige Studierende helfen beim Tragen und Einpacken, 15 Euro/Stunde.\nAnzeige B: Möbelhaus Design – Neue Sofas und Esstische im Sonderangebot.\nAnzeige C: Reinigungsfirma Glanz – Fensterputzen für Büros und Praxen.",
    instruction: "Welche Anzeige hilft Ihnen weiter?",
    options: [
      "a) Umzugs-Helfer StudiJob",
      "b) Möbelhaus Design",
      "c) Reinigungsfirma Glanz",
    ],
    correctAnswer: "a) Umzugs-Helfer StudiJob",
    explanation:
      "Umzugs-Helfer StudiJob vermittelt Studierende genau für das Tragen und Einpacken beim Umzug.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Sprachpartner finden",
    passage:
      "Situation: Sie sprechen Spanisch und möchten eine Person finden, die mit Ihnen Deutsch spricht und selbst Spanisch lernen will.\n\nAnzeige A: Tandem-Börse Uni – Kostenlose Treffen jeden Mittwoch im Café: Deutsch gegen Spanisch, Italienisch oder Französisch.\nAnzeige B: Übersetzungsbüro Schnell – Beglaubigte Übersetzungen von Zeugnissen.\nAnzeige C: Reisebüro Sol – Günstige Flüge nach Madrid und Barcelona.",
    instruction: "Wo finden Sie einen passenden Tandempartner?",
    options: [
      "a) Tandem-Börse Uni",
      "b) Übersetzungsbüro Schnell",
      "c) Reisebüro Sol",
    ],
    correctAnswer: "a) Tandem-Börse Uni",
    explanation:
      "Die Tandem-Börse organisiert kostenlose Sprachaustausch-Treffen für Deutsch und Spanisch.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Information im Museum",
    passage:
      "Eintrittspreise: Erwachsene 9 €, Studierende 5 €, Kinder bis 12 Jahre frei. Jeden ersten Sonntag im Monat ist der Eintritt für alle Besucher kostenlos.",
    instruction: "Aussage: Am ersten Sonntag im Monat zahlen Studierende 5 Euro Eintritt.",
    correctAnswer: false,
    explanation:
      "Jeden ersten Sonntag im Monat ist der Eintritt für alle Besucher kostenlos.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hinweis am Bahnhofsschalter",
    passage:
      "Schalter 1 und 2 sind heute von 12:30 bis 13:15 Uhr nicht besetzt. Fahrkarten erhalten Sie rund um die Uhr am blauen Automaten neben dem Ausgang.",
    instruction: "Aussage: Um 12:45 Uhr kann man am blauen Automaten eine Fahrkarte kaufen.",
    correctAnswer: true,
    explanation:
      "Auch wenn die Schalter geschlossen sind, funktioniert der blaue Automat rund um die Uhr.",
    order: 2,
  },

  // ==================== TELC B1 ====================
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Schichtwechsel in der Pflege",
    passage:
      "Liebe Kolleginnen und Kollegen auf Station 4, ab nächstem Montag testen wir ein neues digitales Übergabe-System auf dem Tablet. Damit wir alle sicher damit arbeiten können, findet am Freitag um 14:30 Uhr eine 30-minütige Einweisung im Besprechungsraum statt. Die Teilnahme ist für alle Pflegekräfte der Früh- und Spätschicht verpflichtend. Wer im Urlaub ist, erhält nächste Woche einen Einzeltermin. Viele Grüße, Stationsleitung Becker.",
    instruction: "Aussage: Pflegekräfte der Spätschicht müssen an der Einweisung am Freitag teilnehmen, sofern sie nicht im Urlaub sind.",
    correctAnswer: true,
    explanation:
      "Laut Text ist die Teilnahme für alle Pflegekräfte der Früh- und Spätschicht verpflichtend; nur Urlauber bekommen einen Einzeltermin.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Homeoffice-Regelung im Betrieb",
    passage:
      "In unserer Firma dürfen Mitarbeiter seit Januar zweimal pro Woche von zu Hause aus arbeiten, allerdings nicht montags, da dann die wöchentlichen Teamsitzungen vor Ort stattfinden. Außerdem müssen Anträge für das Homeoffice spätestens bis Donnerstagmittag bei der Abteilungsleitung eingereicht werden.",
    instruction: "Aussage: Angestellte dürfen sich den Montag flexibel als Homeoffice-Tag aussuchen.",
    correctAnswer: false,
    explanation:
      "Der Montag ist ausdrücklich ausgenommen, weil dann die wöchentlichen Teamsitzungen vor Ort stattfinden.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Berufsbegleitender Pflegekurs",
    passage:
      "Situation: Priya arbeitet als Pflegehelferin in Vollzeit und sucht einen Deutschkurs B2 Pflege, der am Abend oder am Wochenende stattfindet und von der Klinik bezuschusst werden kann.\n\nAnzeige A: Institut MedLingua – Vollzeitkurs B2 Pflege, montags bis freitags 08:30–13:00 Uhr.\nAnzeige B: Bildungszentrum Gesundheit – Berufsbegleitender B2-Pflegekurs (Di & Do 18:00–20:30 Uhr, plus Samstag online). AZAV-zertifiziert für Arbeitgeberförderung.\nAnzeige C: Ferienakademie Bodensee – Zweiwöchiger Sommerkurs für Jugendliche.",
    instruction: "Welcher Kurs erfüllt alle Anforderungen von Priya?",
    options: [
      "a) Institut MedLingua",
      "b) Bildungszentrum Gesundheit",
      "c) Ferienakademie Bodensee",
    ],
    correctAnswer: "b) Bildungszentrum Gesundheit",
    explanation:
      "Nur das Bildungszentrum Gesundheit bietet Abend- und Samstagstermine berufsbegleitend sowie Zertifizierung für Arbeitgeberförderung.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Wohnung mit Haustier",
    passage:
      "Situation: Familie Demir sucht eine ruhige 3-Zimmer-Wohnung mit Balkon außerhalb des Zentrums. Ihr kleiner Hund muss erlaubt sein.\n\nAnzeige A: Altbauwohnung direkt am Hauptbahnhof, 3 Zimmer, 2. OG ohne Balkon, keine Haustiere.\nAnzeige B: Helle 3-Zimmer-Wohnung am Stadtrand, Südbalkon, gute Busverbindung, Tierhaltung nach Absprache erlaubt.\nAnzeige C: Möbliertes 1-Zimmer-Apartment in der Fußgängerzone, ideal für Pendler.",
    instruction: "Welche Wohnung kommt für Familie Demir infrage?",
    options: [
      "a) Anzeige A – Altbauwohnung am Hauptbahnhof",
      "b) Anzeige B – 3-Zimmer-Wohnung am Stadtrand",
      "c) Anzeige C – 1-Zimmer-Apartment",
    ],
    correctAnswer: "b) Anzeige B – 3-Zimmer-Wohnung am Stadtrand",
    explanation:
      "Anzeige B bietet 3 Zimmer, einen Balkon, ruhige Randlage und erlaubt Tierhaltung nach Absprache.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hygienevorschrift auf der Station",
    passage:
      "Aushang Hygieneteam: 'Vor und nach jedem Patientenkontakt sind die Hände mindestens 30 Sekunden lang zu desinfizieren. Schmuck an Händen und Unterarmen, einschließlich Eheringen und Armbanduhren, ist während des Dienstes ausnahmslos abzulegen.'",
    instruction: "Aussage: Eheringe dürfen während der Schicht an der Hand bleiben, wenn man Handschuhe trägt.",
    correctAnswer: false,
    explanation:
      "Der Aushang besagt, dass Schmuck einschließlich Eheringen während des Dienstes ausnahmslos abzulegen ist.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hinweis der Stadtbibliothek",
    passage:
      "Ausleihregeln: Entliehene Bücher können bis zu zweimal online verlängert werden, sofern keine Vormerkung durch andere Leser vorliegt. Bei verspäteter Rückgabe fällt ab dem ersten Werktag eine Gebühr von 1,50 Euro pro Medium an.",
    instruction: "Aussage: Wenn niemand das Buch vorgemerkt hat, lässt es sich zweimal online verlängern.",
    correctAnswer: true,
    explanation:
      "Eine Verlängerung ist bis zu zweimal online möglich, solange keine Vormerkung vorliegt.",
    order: 2,
  },

  // ==================== GOETHE B1 ====================
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Blogbeitrag: Leben ohne Auto",
    passage:
      "Vor zwei Jahren habe ich mein Auto verkauft, weil die Parkplatzsuche in meiner Straße jeden Abend mindestens zwanzig Minuten dauerte. Anfangs war ich skeptisch, ob ich mit dem E-Bike und der Straßenbahn auch bei Regen zurechtkomme. Heute spare ich nicht nur fast 300 Euro im Monat, sondern fühle mich durch die tägliche Bewegung deutlich fitter. Nur für größere Transporte leihe ich mir zweimal im Jahr ein Carsharing-Auto.",
    instruction: "Aussage: Der Autor vermisst sein eigenes Auto jeden Tag und möchte bald wieder eines kaufen.",
    correctAnswer: false,
    explanation:
      "Er fühlt sich fitter, spart Geld und leiht sich nur zweimal im Jahr für große Transporte ein Carsharing-Auto.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Erfahrungsbericht: Freiwilliges Soziales Jahr",
    passage:
      "Nach dem Schulabschluss wusste ich noch nicht genau, welchen Beruf ich ergreifen wollte. Deshalb entschied ich mich für ein Freiwilliges Soziales Jahr in einer Seniorenresidenz. Obwohl die Arbeit körperlich manchmal anstrengend war, hat mir der persönliche Kontakt zu den Bewohnern gezeigt, dass ich später unbedingt eine Ausbildung in der Pflege machen möchte.",
    instruction: "Aussage: Das Freiwillige Soziale Jahr hat der Autorin bei der Berufswahl geholfen.",
    correctAnswer: true,
    explanation:
      "Durch die Erfahrungen im FSJ hat sie erkannt, dass sie eine Ausbildung in der Pflege machen möchte.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Ehrenamtliche Nachhilfe",
    passage:
      "Situation: Lukas möchte einmal wöchentlich Schülern kostenlos bei den Hausaufgaben helfen und sucht dafür ein organisiertes Projekt.\n\nAnzeige A: Lernbrücke e.V. – Ehrenamtliche Lernpaten gesucht! Begleiten Sie Kinder 2 Stunden pro Woche beim Lesen und Rechnen. Einführungskurs inklusive.\nAnzeige B: Nachhilfeprofi GmbH – Bezahlte Lehrkräfte für Abiturvorbereitung in Mathematik gesucht (mind. 6 Stunden/Woche).\nAnzeige C: Buchclub Literatur – Monatliches Treffen zum Austausch über aktuelle Romane.",
    instruction: "Welche Organisation passt zu Lukas?",
    options: [
      "a) Lernbrücke e.V.",
      "b) Nachhilfeprofi GmbH",
      "c) Buchclub Literatur",
    ],
    correctAnswer: "a) Lernbrücke e.V.",
    explanation:
      "Lernbrücke e.V. sucht ehrenamtliche Lernpaten für zwei Stunden pro Woche.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Reparatur eines Laptops",
    passage:
      "Situation: Ihr Laptop startet nicht mehr. Sie möchten ihn schnell von Fachleuten prüfen lassen, bevor Sie Geld für ein neues Gerät ausgeben.\n\nAnzeige A: Technik-Treff Ehrenamt – Jeden ersten Samstag im Monat gemeinsam kleine Haushaltsgeräte löten.\nAnzeige B: PC-Klinik Zentrum – Kostenlose Erstdiagnose innerhalb von 24 Stunden, Kostenvoranschlag vor jeder Reparatur.\nAnzeige C: Elektronikmarkt Mega – Große Auswahl an neuen Notebooks mit Ratenkauf.",
    instruction: "Welcher Anbieter passt zu Ihrem Wunsch?",
    options: [
      "a) Technik-Treff Ehrenamt",
      "b) PC-Klinik Zentrum",
      "c) Elektronikmarkt Mega",
    ],
    correctAnswer: "b) PC-Klinik Zentrum",
    explanation:
      "Die PC-Klinik bietet eine schnelle Diagnose und einen Kostenvoranschlag vor der Reparatur.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hinweis zur Paketabholung",
    passage:
      "Benachrichtigung: 'Ihr Paket liegt ab morgen, 10:00 Uhr, sieben Werktage lang in der Filiale Bahnhofstraße 8 zur Abholung bereit. Bringen Sie bitte Ihren gültigen Personalausweis oder Reisepass mit. Eine Abholung durch eine andere Person ist nur mit schriftlicher Vollmacht möglich.'",
    instruction: "Aussage: Ein Freund kann das Paket abholen, wenn er eine unterschriebene Vollmacht und ein Ausweisdokument vorlegt.",
    correctAnswer: true,
    explanation:
      "Eine Abholung durch Dritte ist laut Hinweis ausdrücklich mit schriftlicher Vollmacht möglich.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Schild im Nationalpark",
    passage:
      "Schutzgebiet: 'Bitte bleiben Sie auf den markierten Wanderwegen. Das Pflücken von Pflanzen, offenes Feuer sowie das Zelten außerhalb ausgewiesener Plätze sind im gesamten Park streng untersagt.'",
    instruction: "Aussage: Wanderer dürfen überall im Nationalpark ihr Zelt aufschlagen, solange sie kein Feuer machen.",
    correctAnswer: false,
    explanation:
      "Das Zelten außerhalb ausgewiesener Plätze ist im gesamten Park streng untersagt.",
    order: 2,
  },

  // ==================== TELC B2 ====================
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Digitalisierung in deutschen Krankenhäusern",
    passage:
      "Während elektronische Patientenakten in vielen europäischen Kliniken längst zum Standard gehören, verläuft die Umstellung in Deutschland vielerorts schleppend. Hauptgründe sind nicht etwa mangelndes Interesse des medizinischen Personals, sondern uneinheitliche Software-Schnittstellen zwischen Hausarztpraxen und Kliniken sowie strenge Datenschutzvorgaben. Experten betonen jedoch, dass eine vernetzte Dokumentation mittelfristig Doppeluntersuchungen vermeidet und Pflegekräfte spürbar entlastet.",
    instruction: "Aussage: Laut Text verzögert sich die digitale Patientenakte vor allem deshalb, weil Ärzte und Pflegekräfte die Technik ablehnen.",
    correctAnswer: false,
    explanation:
      "Der Text nennt ausdrücklich uneinheitliche Schnittstellen und strenge Datenschutzvorgaben als Hauptgründe, nicht mangelndes Interesse des Personals.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Vier-Tage-Woche im Test",
    passage:
      "In einem sechsmonatigen Pilotprojekt testeten 45 mittelständische Unternehmen eine Reduzierung der Arbeitszeit auf vier Tage bei vollem Lohnausgleich. Entgegen anfänglicher Skepsis blieb die Produktivität nicht nur stabil, sondern der Krankenstand sank durchschnittlich um rund ein Drittel. Allerdings gelang die Umstellung vor allem dort reibungslos, wo unnötige Besprechungen konsequent gestrichen wurden.",
    instruction: "Aussage: In den teilnehmenden Betrieben meldeten sich während des Projekts deutlich weniger Beschäftigte krank.",
    correctAnswer: true,
    explanation:
      "Im Text heißt es, dass der Krankenstand im Durchschnitt um rund ein Drittel sank.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Anerkennung ausländischer Abschlüsse",
    passage:
      "Situation: Herr Al-Mansoor hat in seinem Heimatland als Gesundheits- und Krankenpfleger gearbeitet und sucht eine offizielle Stelle, die seine Zeugnisse für die deutsche Berufsanerkennung prüft und fehlende Nachweise erklärt.\n\nAngebot A: Landesamt für Pflege & Anerkennung – Zentrale Beratungs- und Prüfstelle für Gleichwertigkeitsanträge im Gesundheitswesen. Kostenlose Erstprüfung eingereichter Unterlagen.\nAngebot B: Personalvermittlung MedCare – Direkte Vermittlung von Hilfskräften ohne Anerkennungsverfahren.\nAngebot C: Sprachinstitut Dialog – Allgemeine Konversationskurse für Touristen.",
    instruction: "Welche Stelle ist für Herrn Al-Mansoor die richtige Anlaufstelle?",
    options: [
      "a) Landesamt für Pflege & Anerkennung",
      "b) Personalvermittlung MedCare",
      "c) Sprachinstitut Dialog",
    ],
    correctAnswer: "a) Landesamt für Pflege & Anerkennung",
    explanation:
      "Das Landesamt prüft Gleichwertigkeitsanträge im Gesundheitswesen und berät zu erforderlichen Nachweisen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Weiterbildung zum Praxisanleiter",
    passage:
      "Situation: Eine examinierte Pflegefachkraft mit drei Jahren Berufserfahrung sucht eine berufsbegleitende Weiterbildung zur Praxisanleitung (300 Stunden nach Pflegeberufegesetz).\n\nAngebot A: Akademie für Pflegeberufe – Staatlich anerkannte Weiterbildung Praxisanleitung (300 Std.), Blockunterricht einmal monatlich, Voraussetzung: mind. 1 Jahr Berufserfahrung.\nAngebot B: Erste-Hilfe-Schule Kompakt – Eintägiger Auffrischungskurs für Führerscheinbewerber.\nAngebot C: Fernuni Wirtschaft – Masterstudiengang Krankenhausmanagement (4 Semester).",
    instruction: "Welches Angebot entspricht der gesuchten Qualifikation?",
    options: [
      "a) Akademie für Pflegeberufe",
      "b) Erste-Hilfe-Schule Kompakt",
      "c) Fernuni Wirtschaft",
    ],
    correctAnswer: "a) Akademie für Pflegeberufe",
    explanation:
      "Die Akademie bietet die geforderte 300-stündige staatlich anerkannte Weiterbildung Praxisanleitung berufsbegleitend im Blockunterricht an.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Vertragsbedingungen Fitnessstudio",
    passage:
      "Auszug AGB: 'Nach Ablauf der vereinbarten Erstlaufzeit von zwölf Monaten verlängert sich die Mitgliedschaft auf unbestimmte Zeit und kann jederzeit mit einer Frist von einem Monat in Textform (z. B. per E-Mail) gekündigt werden.'",
    instruction: "Aussage: Nach dem ersten Jahr ist man automatisch für weitere zwölf Monate fest gebunden.",
    correctAnswer: false,
    explanation:
      "Nach der Erstlaufzeit verlängert sich der Vertrag unbefristet und ist jederzeit mit einer Monatsfrist kündbar.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Richtlinie zur Schweigepflicht",
    passage:
      "Dienstanweisung Klinikum: 'Die ärztliche und pflegerische Schweigepflicht gilt uneingeschränkt auch über das Ende des Arbeitsverhältnisses hinaus. Auskünfte an Angehörige dürfen telefonisch nur erteilt werden, wenn eine schriftliche Entbindung von der Schweigepflicht in der Patientenakte hinterlegt ist.'",
    instruction: "Aussage: Pflegekräfte dürfen einem Anrufer sofort Diagnosen mitteilen, sobald er sich als Ehepartner vorstellt.",
    correctAnswer: false,
    explanation:
      "Telefonische Auskünfte an Angehörige setzen eine schriftliche Entbindung von der Schweigepflicht in der Patientenakte voraus.",
    order: 2,
  },

  // ==================== GOETHE B2 ====================
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Kommentar: Ehrenamt und Arbeitsmarkt",
    passage:
      "Gesellschaftliches Engagement im Verein, bei der Freiwilligen Feuerwehr oder in der Nachbarschaftshilfe gilt zwar als unverzichtbarer Kitt unserer Gesellschaft, wird bei Bewerbungen in der Wirtschaft aber noch immer häufig als bloße Freizeitbeschäftigung abgetan. Dabei belegen Personalstudien, dass ehrenamtlich Engagierte überdurchschnittliche Teamfähigkeit und Organisationsgeschick mitbringen – Kompetenzen, die in keinem Universitätsseminar theoretisch erlernt werden können.",
    instruction: "Aussage: Der Verfasser bedauert, dass ehrenamtliche Erfahrung von vielen Unternehmen bei Bewerbungen unterschätzt wird.",
    correctAnswer: true,
    explanation:
      "Er kritisiert, dass das Ehrenamt bei Bewerbungen oft als bloße Freizeitbeschäftigung abgetan wird, obwohl es wertvolle Sozialkompetenzen fördert.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 1,
    questionType: "richtig_falsch",
    title: "Artikel: Schlafmangel im Schichtdienst",
    passage:
      "Regelmäßige Nachtschichten bringen den menschlichen Biorhythmus aus dem Takt. Arbeitsmediziner raten Kliniken deshalb zu vorwärts rotierenden Dienstplänen – also Früh-, Spät- und erst danach Nachtschicht –, weil sich der Körper an diesen Rhythmus wesentlich leichter anpasst als an eine rückwärts gerichtete Rotation. Zudem sollte nach einem Nachtdienstblock stets eine mindestens zweitägige Ruhephase eingeplant werden.",
    instruction: "Aussage: Arbeitsmediziner empfehlen, nach einer Nachtschicht direkt wieder eine Frühschicht einzuplanen.",
    correctAnswer: false,
    explanation:
      "Empfohlen werden vorwärts rotierende Pläne (Früh → Spät → Nacht) sowie mindestens zwei Ruhetage nach einem Nachtdienstblock.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Wissenschaftliche Fortbildung auswählen",
    passage:
      "Situation: Sie möchten einen kompakten Online-Workshop zur Vermeidung von Stress und Burnout im medizinischen Berufsalltag besuchen und benötigen dafür eine Teilnahmebescheinigung.\n\nSeminar A: Forum Resilienz – Zweistündiges Live-Webinar 'Stressprävention für Gesundheitsberufe' mit zertifiziertem Teilnahmenachweis.\nSeminar B: Yoga-Retreat Allgäu – Fünftägige Auszeit in den Bergen ohne Zertifikat.\nSeminar C: Podcast MedizinAktuell – Kostenlose wöchentliche Episoden zum Anhören unterwegs.",
    instruction: "Welches Format passt exakt zu Ihrer Anforderung?",
    options: [
      "a) Forum Resilienz – Live-Webinar",
      "b) Yoga-Retreat Allgäu",
      "c) Podcast MedizinAktuell",
    ],
    correctAnswer: "a) Forum Resilienz – Live-Webinar",
    explanation:
      "Nur Forum Resilienz ist ein kompaktes Online-Seminar speziell für Gesundheitsberufe inklusive Teilnahmebescheinigung.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 2,
    questionType: "situation_match",
    title: "Förderung für Sprachprüfung",
    passage:
      "Situation: Eine Auszubildende im zweiten Lehrjahr möchte ihre B2-Prüfungsgebühr erstattet bekommen und sucht nach den passenden Förderbedingungen.\n\nMerkblatt A: Förderprogramm SpracheBeruf – Übernimmt bis zu 100 % der Prüfungsgebühr für Auszubildende in Mangelberufen bei Vorlage der Anmeldung und des Ausbildungsvertrags.\nMerkblatt B: Stipendium Forschung – Unterstützt ausschließlich Promovierende an technischen Hochschulen.\nMerkblatt C: Kreditbank Bildung – Zinsgünstige Darlehen ab 5.000 Euro für ein Auslandsstudium.",
    instruction: "Welches Merkblatt beschreibt eine passende Förderung?",
    options: [
      "a) Förderprogramm SpracheBeruf",
      "b) Stipendium Forschung",
      "c) Kreditbank Bildung",
    ],
    correctAnswer: "a) Förderprogramm SpracheBeruf",
    explanation:
      "Das Förderprogramm SpracheBeruf richtet sich gezielt an Auszubildende und erstattet Prüfungsgebühren.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Bekanntmachung zur Prüfungsordnung",
    passage:
      "Prüfungsamt Hinweis: 'Ein Rücktritt von der angemeldeten Prüfung ohne Angabe von Gründen ist bis spätestens 14 Tage vor dem Prüfungstermin kostenfrei möglich. Bei kurzfristiger Erkrankung am Prüfungstag muss innerhalb von drei Werktagen ein ärztliches Attest eingereicht werden; andernfalls gilt die Prüfung als nicht bestanden.'",
    instruction: "Aussage: Wer am Prüfungstag krank wird, verliert die Gebühr automatisch und darf kein Attest nachreichen.",
    correctAnswer: false,
    explanation:
      "Bei Erkrankung am Prüfungstag kann innerhalb von drei Werktagen ein ärztliches Attest eingereicht werden.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "lesen",
    teil: 3,
    questionType: "notice_comprehension",
    title: "Hausordnung Co-Working-Space",
    passage:
      "Nutzungshinweis Ruhezone: 'In der Ruhezone sind Telefonate und Videokonferenzen auch mit Kopfhörern nicht gestattet. Für Online-Meetings stehen unseren Mitgliedern die schallisolierten Telefonboxen im Erdgeschoss kostenfrei zur Verfügung.'",
    instruction: "Aussage: In der Ruhezone darf man leise Videokonferenzen führen, sofern man Kopfhörer trägt.",
    correctAnswer: false,
    explanation:
      "Telefonate und Videokonferenzen sind in der Ruhezone auch mit Kopfhörern ausdrücklich nicht gestattet.",
    order: 2,
  },
];
