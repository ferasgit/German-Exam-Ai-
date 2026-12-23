import type { PracticeQuestionSeed } from "./practiceSeedLesen";

export const HOEREN_SEEDS: PracticeQuestionSeed[] = [
  // ==================== TELC A1 ====================
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Im Café bestellen",
    audioText:
      "Kellner: Guten Tag, was möchten Sie bitte? Gast: Ich nehme einen großen Kaffee mit Milch und ein Stück Apfelkuchen. Kellner: Tut mir leid, Apfelkuchen haben wir heute nicht mehr, nur Schokoladenkuchen. Gast: Okay, dann nehme ich den Schokoladenkuchen.",
    instruction: "Was bestellt der Gast am Ende?",
    options: [
      "a) Tee und Apfelkuchen",
      "b) Kaffee mit Milch und Schokoladenkuchen",
      "c) Wasser und ein Käsebrötchen",
    ],
    correctAnswer: "b) Kaffee mit Milch und Schokoladenkuchen",
    explanation:
      "Der Apfelkuchen ist aus, deshalb bestellt der Gast einen Kaffee mit Milch und Schokoladenkuchen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Uhrzeit für das Treffen",
    audioText:
      "Mann: Treffen wir uns heute um 17 Uhr am Kino? Frau: Um 17 Uhr arbeite ich noch. Geht es um 18 Uhr? Mann: Prima, dann sehen wir uns um 18 Uhr vor dem Eingang.",
    instruction: "Wann treffen sich die beiden?",
    options: ["a) Um 17:00 Uhr", "b) Um 18:00 Uhr", "c) Um 19:00 Uhr"],
    correctAnswer: "b) Um 18:00 Uhr",
    explanation:
      "Die Frau arbeitet bis 17 Uhr noch, daher einigen sie sich auf 18 Uhr.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Kaufhaus",
    audioText:
      "Liebe Kunden, unser Kaufhaus schließt heute in zwanzig Minuten um 20 Uhr. Bitte gehen Sie langsam zu den Kassen im Erdgeschoss. Vielen Dank für Ihren Einkauf!",
    instruction: "Aussage: Die Kassen befinden sich im Erdgeschoss.",
    correctAnswer: true,
    explanation:
      "Die Durchsage bittet die Kunden, zu den Kassen im Erdgeschoss zu gehen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage am Bahnhof",
    audioText:
      "Achtung auf Gleis 4! Der Regionalzug nach Stuttgart fährt heute zehn Minuten später ab. Grund ist eine Störung. Bitte warten Sie auf Gleis 4.",
    instruction: "Aussage: Der Zug nach Stuttgart fährt heute von Gleis 2 ab.",
    correctAnswer: false,
    explanation:
      "Der Zug fährt auf Gleis 4 ab, hat aber zehn Minuten Verspätung.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von Paul",
    audioText:
      "Hallo Max, hier ist Paul. Ich bin noch im Supermarkt und kaufe Tomaten und Brot. Kannst du bitte schon die Nudeln kochen? Ich bin in fünfzehn Minuten zu Hause. Tschüss!",
    instruction: "Was soll Max machen?",
    options: [
      "a) Tomaten und Brot kaufen",
      "b) Schon die Nudeln kochen",
      "c) Zum Supermarkt kommen",
    ],
    correctAnswer: "b) Schon die Nudeln kochen",
    explanation:
      "Paul kauft selbst ein und bittet Max, schon die Nudeln zu kochen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anruf von der Arztpraxis",
    audioText:
      "Guten Tag, hier spricht Praxis Dr. Lang. Ihr Termin am Dienstag um 10 Uhr klappt leider nicht. Können Sie am Mittwoch um 11 Uhr kommen? Bitte rufen Sie uns unter 45 89 10 zurück.",
    instruction: "Wann ist der neue Terminvorschlag?",
    options: [
      "a) Dienstag um 10 Uhr",
      "b) Mittwoch um 11 Uhr",
      "c) Donnerstag um 11 Uhr",
    ],
    correctAnswer: "b) Mittwoch um 11 Uhr",
    explanation:
      "Die Praxis schlägt als neuen Termin Mittwoch um 11 Uhr vor.",
    order: 2,
  },

  // ==================== GOETHE A1 ====================
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Wie teuer ist die Jacke?",
    audioText:
      "Kundin: Entschuldigung, was kostet diese blaue Jacke? Verkäufer: Normalerweise kostet sie 79 Euro, aber heute ist sie im Angebot für 55 Euro. Kundin: Super, die nehme ich!",
    instruction: "Wie viel bezahlt die Kundin heute?",
    options: ["a) 55 Euro", "b) 79 Euro", "c) 95 Euro"],
    correctAnswer: "a) 55 Euro",
    explanation:
      "Die Jacke ist heute im Angebot und kostet 55 Euro statt 79 Euro.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Wohin fährt Markus im Urlaub?",
    audioText:
      "Frau: Fährst du im Sommer wieder nach Spanien, Markus? Mann: Nein, Spanien ist mir zu heiß. Dieses Jahr fahre ich mit meiner Familie nach Österreich in die Berge.",
    instruction: "Wo macht Markus dieses Jahr Urlaub?",
    options: ["a) In Spanien", "b) In Italien", "c) In Österreich"],
    correctAnswer: "c) In Österreich",
    explanation:
      "Markus möchte dieses Jahr nicht nach Spanien, sondern nach Österreich in die Berge fahren.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage am Flughafen",
    audioText:
      "Passagiere des Fluges LH 412 nach Rom werden gebeten, sofort zu Ausgang B 14 zu kommen. Das Boarding schließt in fünf Minuten.",
    instruction: "Aussage: Die Passagiere nach Rom sollen zu Ausgang B 14 gehen.",
    correctAnswer: true,
    explanation:
      "In der Durchsage wird Ausgang B 14 für den Flug nach Rom genannt.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Zug",
    audioText:
      "Sehr geehrte Fahrgäste, in wenigen Minuten erreichen wir Frankfurt Hauptbahnhof. Das Bordrestaurant ist ab sofort geschlossen. Wir wünschen Ihnen eine angenehme Weiterreise.",
    instruction: "Aussage: Man kann jetzt im Bordrestaurant noch Mittagessen kaufen.",
    correctAnswer: false,
    explanation:
      "Laut Durchsage ist das Bordrestaurant ab sofort geschlossen.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von Sabine",
    audioText:
      "Hallo Katrin, hier ist Sabine. Mein Zug hat Verspätung. Ich komme nicht um 14 Uhr an, sondern erst um halb vier. Warte bitte im Café neben dem Bahnhof auf mich!",
    instruction: "Wo soll Katrin auf Sabine warten?",
    options: [
      "a) Vor dem Kino",
      "b) Im Café neben dem Bahnhof",
      "c) Auf dem Bahnsteig 1",
    ],
    correctAnswer: "b) Im Café neben dem Bahnhof",
    explanation:
      "Sabine bittet Katrin, im Café neben dem Bahnhof zu warten.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von der Fahrradwerkstatt",
    audioText:
      "Guten Tag Herr Meier, hier ist die Fahrradwerkstatt Blitz. Ihr Fahrrad ist fertig. Die Reparatur kostet 35 Euro. Sie können es heute bis 18 Uhr abholen.",
    instruction: "Was erfährt Herr Meier?",
    options: [
      "a) Sein Fahrrad ist noch kaputt.",
      "b) Er kann das Fahrrad heute bis 18 Uhr abholen.",
      "c) Die Werkstatt hat heute geschlossen.",
    ],
    correctAnswer: "b) Er kann das Fahrrad heute bis 18 Uhr abholen.",
    explanation:
      "Die Werkstatt informiert, dass das Fahrrad fertig ist und bis 18 Uhr abgeholt werden kann.",
    order: 2,
  },

  // ==================== TELC A2 ====================
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Wetter am Wochenende",
    audioText:
      "Und hier der Wetterbericht: Am Freitag bleibt es regnerisch und kühl bei 12 Grad. Am Samstag lässt der Regen am Vormittag nach, und am Sonntag erwarten wir viel Sonne und angenehme 21 Grad.",
    instruction: "Wie wird das Wetter am Sonntag?",
    options: [
      "a) Regnerisch und 12 Grad",
      "b) Sonnig und 21 Grad",
      "c) Stürmisch und kalt",
    ],
    correctAnswer: "b) Sonnig und 21 Grad",
    explanation:
      "Für Sonntag sagt der Wetterbericht viel Sonne und 21 Grad voraus.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Geschenk für die Kollegin",
    audioText:
      "Nina: Was schenken wir Frau Braun zum Abschied? Tom: Blumen sind langweilig. Wie wäre es mit einem Gutschein für die Buchhandlung? Sie liest doch so gern! Nina: Gute Idee, das machen wir.",
    instruction: "Was wollen Nina und Tom schenken?",
    options: [
      "a) Einen Blumenstrauß",
      "b) Eine Schachtel Pralinen",
      "c) Einen Buchgutschein",
    ],
    correctAnswer: "c) Einen Buchgutschein",
    explanation:
      "Da Frau Braun gern liest, entscheiden sich beide für einen Gutschein für die Buchhandlung.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Möbelhaus",
    audioText:
      "Achtung! Der Fahrer des silbernen VW mit dem Kennzeichen M-KL 402 wird gebeten, sofort zur Information am Haupteingang zu kommen. Sie haben das Licht an Ihrem Auto angelassen.",
    instruction: "Aussage: Der Fahrer soll sein Auto sofort auf einen anderen Parkplatz fahren.",
    correctAnswer: false,
    explanation:
      "Der Fahrer wird zur Information am Haupteingang gebeten, weil das Licht am Auto brennt — nicht wegen des Parkplatzes.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage in der S-Bahn",
    audioText:
      "Liebe Fahrgäste, wegen Bauarbeiten endet diese S-Bahn heute bereits am Ostbahnhof. Fahrgäste in Richtung Flughafen steigen bitte am Ostbahnhof in die Linie S8 um.",
    instruction: "Aussage: Um zum Flughafen zu kommen, muss man am Ostbahnhof in die S8 umsteigen.",
    correctAnswer: true,
    explanation:
      "Die Durchsage erklärt genau diesen Umstieg in die Linie S8 am Ostbahnhof.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Rückruf vom Vermieter",
    audioText:
      "Guten Tag Frau Ali, hier spricht Hausverwaltung Berger. Der Handwerker für Ihre Heizung kann leider nicht am Donnerstagmorgen kommen. Passt es Ihnen am Freitag zwischen 13 und 15 Uhr? Bitte geben Sie uns kurz per E-Mail Bescheid.",
    instruction: "Wie soll Frau Ali antworten?",
    options: [
      "a) Persönlich ins Büro gehen",
      "b) Eine kurze E-Mail schreiben",
      "c) Den Handwerker direkt anrufen",
    ],
    correctAnswer: "b) Eine kurze E-Mail schreiben",
    explanation:
      "Die Hausverwaltung bittet darum, kurz per E-Mail Bescheid zu geben.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anruf aus dem Sportverein",
    audioText:
      "Hallo Leon, hier ist Tobias vom Fußballtraining. Wegen des starken Regens fällt das Training heute auf dem Sportplatz aus. Stattdessen treffen wir uns um 18 Uhr in der Sporthalle der Goethe-Schule. Bring bitte Hallenschuhe mit!",
    instruction: "Wo findet das Training heute statt?",
    options: [
      "a) Auf dem Sportplatz",
      "b) In der Sporthalle der Goethe-Schule",
      "c) Es fällt komplett aus",
    ],
    correctAnswer: "b) In der Sporthalle der Goethe-Schule",
    explanation:
      "Das Training wird wegen Regen in die Sporthalle der Goethe-Schule verlegt.",
    order: 2,
  },

  // ==================== GOETHE A2 ====================
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Gespräch im Reisebüro",
    audioText:
      "Kunde: Ich möchte ein Doppelzimmer für drei Nächte in Dresden buchen, am besten mit Frühstück. Beraterin: Gern! Da haben wir ein schönes Hotel in der Altstadt für 95 Euro pro Nacht inklusive Frühstück.",
    instruction: "Was ist im Zimmerpreis von 95 Euro enthalten?",
    options: [
      "a) Halbpension mit Abendessen",
      "b) Das Frühstück",
      "c) Ein Zugticket",
    ],
    correctAnswer: "b) Das Frühstück",
    explanation:
      "Die Beraterin sagt: '95 Euro pro Nacht inklusive Frühstück.'",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Sport am Wochenende",
    audioText:
      "Laura: Gehst du am Samstag wandern, Jan? Jan: Eigentlich wollte ich wandern, aber mein Knie tut noch weh. Deshalb fahre ich lieber gemütlich mit dem Fahrrad am Fluss entlang.",
    instruction: "Was macht Jan am Samstag?",
    options: [
      "a) In den Bergen wandern",
      "b) Zu Hause im Bett bleiben",
      "c) Gemütlich Fahrrad fahren",
    ],
    correctAnswer: "c) Gemütlich Fahrrad fahren",
    explanation:
      "Wegen Knieschmerzen wandert Jan nicht, sondern fährt gemütlich am Fluss entlang Fahrrad.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Museum",
    audioText:
      "Liebe Besucher, in zehn Minuten beginnt im Erdgeschoss eine kostenlose Führung durch die neue Fotoausstellung. Treffpunkt ist direkt vor dem Museumsshop.",
    instruction: "Aussage: Für die Foto-Führung muss man ein Extra-Ticket kaufen.",
    correctAnswer: false,
    explanation:
      "In der Durchsage heißt es ausdrücklich, die Führung sei kostenlos.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Bus",
    audioText:
      "Nächste Haltestelle: Klinikum Nord. Bitte beachten Sie, dass wegen einer Baustelle die Haltestelle Rathausplatz heute nicht angefahren wird.",
    instruction: "Aussage: Der Bus hält heute nicht am Rathausplatz.",
    correctAnswer: true,
    explanation:
      "Wegen einer Baustelle wird die Haltestelle Rathausplatz heute nicht angefahren.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anruf von der Kollegin",
    audioText:
      "Hallo Daniel, hier ist Miriam. Ich sitze noch im Stau auf der Autobahn und schaffe es nicht rechtzeitig zum Meeting um 9 Uhr. Kannst du die Präsentation für mich eröffnen? Ich bin spätestens um halb zehn da.",
    instruction: "Wann erwartet Miriam, im Büro zu sein?",
    options: [
      "a) Punkt 9:00 Uhr",
      "b) Spätestens um 9:30 Uhr",
      "c) Erst nach dem Mittagessen",
    ],
    correctAnswer: "b) Spätestens um 9:30 Uhr",
    explanation:
      "Miriam sagt: 'Ich bin spätestens um halb zehn (9:30 Uhr) da.'",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anruf von der Apotheke",
    audioText:
      "Guten Tag Herr König, hier ist die Linden-Apotheke. Die bestellten Tropfen sind heute Nachmittag geliefert worden. Da wir samstags schon um 13 Uhr schließen, holen Sie sie bitte heute bis 18:30 Uhr ab.",
    instruction: "Warum soll Herr König die Tropfen noch heute abholen?",
    options: [
      "a) Weil die Apotheke morgen geschlossen ist.",
      "b) Weil die Apotheke samstags schon um 13 Uhr schließt.",
      "c) Weil das Medikament zurückgeschickt wird.",
    ],
    correctAnswer: "b) Weil die Apotheke samstags schon um 13 Uhr schließt.",
    explanation:
      "Die Apotheke weist darauf hin, dass sie samstags bereits um 13 Uhr schließt.",
    order: 2,
  },

  // ==================== TELC B1 ====================
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Dienstplan in der Klinik",
    audioText:
      "Pflegerin: Sag mal Thomas, stimmt es, dass wir ab nächsten Monat einen neuen Dienstplan bekommen? Pfleger: Ja, statt sechs Tagen am Stück arbeiten wir dann maximal fünf Tage hintereinander und bekommen zwei feste freie Tage danach, damit wir uns besser erholen können.",
    instruction: "Was ändert sich ab dem nächsten Monat?",
    options: [
      "a) Alle Pflegekräfte arbeiten länger als sechs Tage am Stück.",
      "b) Nach höchstens fünf Arbeitstagen folgen zwei feste freie Tage.",
      "c) Es gibt ab sofort keine Nachtschichten mehr.",
    ],
    correctAnswer: "b) Nach höchstens fünf Arbeitstagen folgen zwei feste freie Tage.",
    explanation:
      "Man arbeitet maximal fünf Tage hintereinander und erhält danach zwei feste freie Tage.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Radiointerview zum Radverkehr",
    audioText:
      "Moderatorin: Immer mehr Berufspendler steigen in Köln aufs Fahrrad um. Woran liegt das, Herr Doktor Klein? Experte: Vor allem die neuen, vom Autoverkehr getrennten Radwege geben den Menschen Sicherheit, obwohl die Stadt noch mehr überdachte Abstellplätze an den Bahnhöfen bauen müsste.",
    instruction: "Was fordert der Experte zusätzlich von der Stadt?",
    options: [
      "a) Höhere Ticketpreise für die Straßenbahn",
      "b) Mehr überdachte Fahrrad-Abstellplätze an Bahnhöfen",
      "c) Ein Fahrverbot für Fahrräder in der Innenstadt",
    ],
    correctAnswer: "b) Mehr überdachte Fahrrad-Abstellplätze an Bahnhöfen",
    explanation:
      "Herr Dr. Klein betont, dass die Stadt an den Bahnhöfen noch mehr überdachte Abstellplätze schaffen müsste.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Fernzug ICE",
    audioText:
      "Meine Damen und Herren, wir erreichen in wenigen Minuten Nürnberg Hauptbahnhof. Aufgrund einer Signalstörung zwischen Nürnberg und Würzburg verlängert sich unsere Fahrzeit nach Frankfurt voraussichtlich um zwanzig Minuten. Ihre Anschlusszüge in Würzburg können leider nicht warten.",
    instruction: "Aussage: Die Anschlusszüge in Würzburg warten auf die Reisenden aus diesem ICE.",
    correctAnswer: false,
    explanation:
      "Die Durchsage informiert ausdrücklich, dass die Anschlusszüge in Würzburg leider nicht warten können.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Universitätsklinikum",
    audioText:
      "Hinweis für unsere Besucher: Aufgrund der aktuellen Erkältungswelle bitten wir alle Gäste auf den Stationen für Innere Medizin und Chirurgie, am Eingang eine medizinische Schutzmaske anzulegen. Kostenlose Masken stehen am Empfang bereit.",
    instruction: "Aussage: Besucher müssen ihre Schutzmaske für die Stationen selbst am Automaten kaufen.",
    correctAnswer: false,
    explanation:
      "Kostenlose Masken stehen am Empfang bereit.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anrufbeantworter der Ausländerbehörde",
    audioText:
      "Guten Tag Frau Nair, hier spricht Frau Hoffmann von der Ausländerbehörde. Ihre Aufenthaltserlaubnis liegt jetzt zur Abholung bereit. Bitte bringen Sie Ihren Reisepass sowie 93 Euro – möglichst per EC-Karte – am Donnerstag um 10:15 Uhr in Zimmer 212 mit.",
    instruction: "Was soll Frau Nair am Donnerstag mitbringen?",
    options: [
      "a) Nur ein Passfoto",
      "b) Ihren Reisepass und 93 Euro (am besten per EC-Karte)",
      "c) Einen neuen Arbeitsvertrag",
    ],
    correctAnswer: "b) Ihren Reisepass und 93 Euro (am besten per EC-Karte)",
    explanation:
      "Frau Hoffmann bittet um den Reisepass und die Gebühr von 93 Euro, möglichst per EC-Karte.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von der Pflegeschule",
    audioText:
      "Hallo Herr Santos, hier ist das Sekretariat der Pflegeschule. Die mündliche B1-Prüfung wurde nicht abgesagt, sondern findet wegen eines Raumwechsels im Nebengebäude Haus B, Raum 04 statt. Bitte seien Sie schon zwanzig Minuten vor Beginn dort.",
    instruction: "Was teilt das Sekretariat mit?",
    options: [
      "a) Die Prüfung fällt aus.",
      "b) Die Prüfung findet in Haus B, Raum 04 statt.",
      "c) Herr Santos muss genau pünktlich zur Minute erscheinen.",
    ],
    correctAnswer: "b) Die Prüfung findet in Haus B, Raum 04 statt.",
    explanation:
      "Wegen eines Raumwechsels findet die Prüfung in Haus B, Raum 04 statt.",
    order: 2,
  },

  // ==================== GOETHE B1 ====================
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Diskussion über Kochen",
    audioText:
      "Mann: Seit ich abends selbst koche, gebe ich viel weniger Geld aus als früher in der Kantine. Frau: Das stimmt zwar, aber unter der Woche fehlt mir nach der Arbeit oft die Geduld zum Einkaufen und Gemüseschneiden. Deshalb koche ich meistens sonntags für zwei Tage vor.",
    instruction: "Wie löst die Frau das Zeitproblem unter der Woche?",
    options: [
      "a) Sie isst jeden Abend im Restaurant.",
      "b) Sie kocht sonntags für zwei Tage vor.",
      "c) Sie bestellt ausschließlich Tiefkühlpizza.",
    ],
    correctAnswer: "b) Sie kocht sonntags für zwei Tage vor.",
    explanation:
      "Die Frau erklärt, dass sie meistens sonntags für zwei Tage vorkocht.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Erfahrung mit Carsharing",
    audioText:
      "Interviewer: Lohnt sich Carsharing für Menschen auf dem Land? Sprecherin: In Großstädten steht an fast jeder Ecke ein Fahrzeug. Auf dem Land gibt es dagegen oft nur einen einzigen Wagen am Bahnhof, sodass man bei spontanen Terminen doch wieder abhängig ist.",
    instruction: "Welches Problem nennt die Sprecherin für Carsharing auf dem Land?",
    options: [
      "a) Die Autos sind zu teuer.",
      "b) Es gibt dort viel zu wenige verfügbare Fahrzeuge.",
      "c) Man braucht keinen Führerschein.",
    ],
    correctAnswer: "b) Es gibt dort viel zu wenige verfügbare Fahrzeuge.",
    explanation:
      "Auf dem Land steht häufig nur ein einziges Auto am Bahnhof, was spontane Fahrten erschwert.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage in der Stadtbibliothek",
    audioText:
      "Liebe Leserinnen und Leser, in fünfzehn Minuten schließt das Lesecafé im zweiten Stock. Alle Ausleihstationen im Erdgeschoss bleiben jedoch wie gewohnt bis 20 Uhr geöffnet.",
    instruction: "Aussage: Man kann auch nach Schließung des Lesecafés noch bis 20 Uhr Bücher ausleihen.",
    correctAnswer: true,
    explanation:
      "Nur das Lesecafé schließt früher; die Ausleihstationen im Erdgeschoss bleiben bis 20 Uhr offen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage beim Stadtfest",
    audioText:
      "Wichtige Durchsage des Veranstalters: Wegen einer Gewitterwarnung wird das Open-Air-Konzert auf dem Marktplatz um 30 Minuten vorverlegt und findet bereits um 19:30 Uhr statt.",
    instruction: "Aussage: Das Konzert beginnt heute später als geplant.",
    correctAnswer: false,
    explanation:
      "Das Konzert wird vorverlegt und beginnt schon früher, nämlich um 19:30 Uhr.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von der Fahrschule",
    audioText:
      "Hallo Lukas, hier ist dein Fahrlehrer Marc. Unsere Überlandfahrt morgen früh um 8 Uhr müssen wir leider verschieben, weil mein Fahrzeug in der Werkstatt ist. Am Nachmittag um 16 Uhr habe ich einen Ersatzwagen. Sag mir bitte bis heute Abend 19 Uhr Bescheid.",
    instruction: "Warum muss die Fahrstunde am Morgen verschoben werden?",
    options: [
      "a) Der Fahrlehrer ist krank.",
      "b) Das Fahrschulauto ist in der Werkstatt.",
      "c) Lukas hat die Theorieprüfung nicht bestanden.",
    ],
    correctAnswer: "b) Das Fahrschulauto ist in der Werkstatt.",
    explanation:
      "Marc sagt, sein Fahrzeug sei in der Werkstatt und er habe erst um 16 Uhr einen Ersatzwagen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von der Wohnungsgenossenschaft",
    audioText:
      "Guten Tag Frau Becker, hier ist Herr Wolf von der Wohnungsgenossenschaft. Wir haben Ihre Bewerbung für die Dreizimmerwohnung erhalten. Wenn Sie noch interessiert sind, schicken Sie uns bitte bis Freitag Ihre letzten drei Gehaltsabrechnungen als PDF.",
    instruction: "Welches Dokument fehlt der Wohnungsgenossenschaft noch?",
    options: [
      "a) Die Kopie des Mietvertrags",
      "b) Die letzten drei Gehaltsabrechnungen",
      "c) Ein polizeiliches Führungszeugnis",
    ],
    correctAnswer: "b) Die letzten drei Gehaltsabrechnungen",
    explanation:
      "Herr Wolf bittet Frau Becker, die letzten drei Gehaltsabrechnungen als PDF zu senden.",
    order: 2,
  },

  // ==================== TELC B2 ====================
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Podcast: Pflegekräftemangel und Onboarding",
    audioText:
      "Moderator: Frau Dr. Wagner, viele Kliniken rekrutieren Pflegekräfte aus dem Ausland, doch manche kündigen bereits im ersten Jahr. Woran scheitert die Integration? Expertin: Nicht an der fachlichen Kompetenz, sondern häufig an fehlenden Mentoren auf der Station. Wo erfahrene Praxisanleiter feste Zeit für die Einarbeitung bekommen, bleibt fast das gesamte Team langfristig.",
    instruction: "Worin sieht Frau Dr. Wagner den entscheidenden Faktor für den Verbleib im Team?",
    options: [
      "a) In noch längeren Probearbeitstagen vor Vertragsbeginn",
      "b) In festen Mentoren mit eingeplanter Einarbeitungszeit",
      "c) In rein theoretischen Online-Schulungen",
    ],
    correctAnswer: "b) In festen Mentoren mit eingeplanter Einarbeitungszeit",
    explanation:
      "Entscheidend ist laut Expertin, dass erfahrene Praxisanleiter feste Zeit für die Einarbeitung erhalten.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Radiobeitrag: Urbane Begrünung",
    audioText:
      "Reporter: Immer mehr Städte begrünen Dachflächen und Straßenbahngleise. Stadtplanerin: Das sieht nicht nur freundlicher aus, sondern speichert bei Starkregen große Mengen Wasser und senkt die sommerlichen Temperaturen in dicht bebauten Vierteln um bis zu drei Grad.",
    instruction: "Welchen Nutzen der Begrünung nennt die Stadtplanerin neben dem Aussehen?",
    options: [
      "a) Höhere Immobilienpreise",
      "b) Wasserspeicherung und Abkühlung im Sommer",
      "c) Weniger Bedarf an öffentlichen Verkehrsmitteln",
    ],
    correctAnswer: "b) Wasserspeicherung und Abkühlung im Sommer",
    explanation:
      "Grünflächen speichern Regenwasser bei Starkregen und senken die Temperaturen im Sommer.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage in der Zentralklinik",
    audioText:
      "Achtung, interne Information für alle Stationen: Wegen der planmäßigen Wartung unseres Labor-Servers stehen die digitalen Befunde heute zwischen 23:00 und 23:45 Uhr nicht online zur Verfügung. In dringenden Notfällen übermittelt das Zentrallabor alle Blutwerte telefonisch.",
    instruction: "Aussage: Während der Serverwartung können Notfall-Blutwerte telefonisch beim Zentrallabor erfragt werden.",
    correctAnswer: true,
    explanation:
      "In dringenden Notfällen übermittelt das Zentrallabor die Blutwerte telefonisch.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Intercity-Express",
    audioText:
      "Sehr geehrte Reisende, aufgrund einer behördlichen Streckensperrung bei Mannheim wird unser Zug über Heilbronn umgeleitet. Die Ankunft in Stuttgart verzögert sich um circa 35 Minuten. Der Halt in Mannheim entfällt leider ersatzlos.",
    instruction: "Aussage: Der Zug hält heute trotz der Umleitung wie gewohnt in Mannheim.",
    correctAnswer: false,
    explanation:
      "In der Durchsage wird mitgeteilt, dass der Halt in Mannheim leider ersatzlos entfällt.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht der Personalabteilung",
    audioText:
      "Guten Tag Herr Alvarez, hier spricht Frau Lindner aus der Personalabteilung des St.-Marien-Krankenhauses. Ihre Berufsurkunde liegt uns nun vor. Bevor wir Ihren Vertrag auf Pflegefachkraft umstellen können, benötigen wir noch die Beglaubigung Ihrer B2-Prüfungsbescheinigung bis spätestens Montag.",
    instruction: "Was fehlt noch für die Vertragsumstellung?",
    options: [
      "a) Die Originale der Schulzeugnisse",
      "b) Die Beglaubigung der B2-Prüfungsbescheinigung",
      "c) Ein ärztliches Gesundheitszeugnis",
    ],
    correctAnswer: "b) Die Beglaubigung der B2-Prüfungsbescheinigung",
    explanation:
      "Die Berufsurkunde liegt bereits vor; es fehlt nur noch die beglaubigte B2-Bescheinigung.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht der Kongress-Organisation",
    audioText:
      "Guten Tag, hier ist das Team vom Pflegekongress Süd. Ihr Workshop 'Deeskalation in der Notaufnahme' wurde aufgrund der hohen Nachfrage von Seminarraum 3 in den Hörsaal B verlegt. Die Uhrzeit bleibt unverändert bei 14:00 Uhr.",
    instruction: "Was hat sich für den Workshop geändert?",
    options: [
      "a) Er beginnt jetzt erst um 16:00 Uhr.",
      "b) Er findet wegen großer Nachfrage im Hörsaal B statt.",
      "c) Das Thema wurde kurzfristig gestrichen.",
    ],
    correctAnswer: "b) Er findet wegen großer Nachfrage im Hörsaal B statt.",
    explanation:
      "Die Uhrzeit (14:00 Uhr) bleibt gleich, aber der Raum wurde in den Hörsaal B verlegt.",
    order: 2,
  },

  // ==================== GOETHE B2 ====================
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Gespräch über Sprachlern-Apps",
    audioText:
      "Moderator: Können Apps einen echten Sprachkurs ersetzen? Linguistin: Für das tägliche Vokabeltraining zwischendurch sind digitale Tools unschlagbar. Wer jedoch lernt, spontan auf Einwände im Beruf zu reagieren, braucht weiterhin echte Dialoge und qualifiziertes Feedback zu Satzbau und Tonfall.",
    instruction: "Wie beurteilt die Linguistin Sprachlern-Apps?",
    options: [
      "a) Sie sind für das Vokabeltraining wertvoll, ersetzen aber keine echten Dialoge.",
      "b) Sie machen Sprachlehrkräfte vollständig überflüssig.",
      "c) Sie eignen sich ausschließlich für Kinder.",
    ],
    correctAnswer: "a) Sie sind für das Vokabeltraining wertvoll, ersetzen aber keine echten Dialoge.",
    explanation:
      "Die Linguistin lobt Apps für Vokabeln, betont aber die Notwendigkeit echter Dialoge und Feedbacks.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 1,
    questionType: "audio_matching",
    maxAudioPlays: 2,
    title: "Interview: Berufswechsel mit dreißig",
    audioText:
      "Interviewer: Bereuen Sie es, Ihren Bürojob nach acht Jahren aufgegeben zu haben? Gast: Überhaupt nicht. Natürlich war das geringere Gehalt während der Umschulung zum Physiotherapeuten anfangs eine Umstellung, aber die tägliche Arbeit direkt mit Patienten gibt mir heute ein ganz anderes Gefühl von Sinn.",
    instruction: "Welche Herausforderung nennt der Gast während seiner Umschulung?",
    options: [
      "a) Den Verlust aller Freunde",
      "b) Das zunächst niedrigere Gehalt",
      "c) Zu wenige Arbeitsplätze nach dem Abschluss",
    ],
    correctAnswer: "b) Das zunächst niedrigere Gehalt",
    explanation:
      "Als anfängliche Herausforderung nennt der Gast das geringere Einkommen während der Umschulung.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage an der Universität",
    audioText:
      "Liebe Studierende, die Vorlesung 'Ethik in der Medizin' bei Professor Brandt entfällt heute leider krankheitsbedingt. Die dazugehörigen Lesetexte werden bis 16 Uhr auf der Lernplattform hochgeladen.",
    instruction: "Aussage: Professor Brandt hält seine Vorlesung heute ausschließlich per Video-Livestream.",
    correctAnswer: false,
    explanation:
      "Die Vorlesung entfällt komplett krankheitsbedingt; es werden lediglich Lesetexte hochgeladen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 2,
    questionType: "announcement_tf",
    maxAudioPlays: 1,
    title: "Durchsage im Kulturhaus",
    audioText:
      "Verehrte Gäste, während der folgenden Podiumsdiskussion bitten wir Sie, Foto- und Tonaufnahmen zu unterlassen. Fragen an die Referenten können Sie nach dem Hauptteil über die Saalmikrofone stellen.",
    instruction: "Aussage: Das Publikum darf während des Hauptteils frei fotografieren, solange der Blitz ausgeschaltet ist.",
    correctAnswer: false,
    explanation:
      "Foto- und Tonaufnahmen sind während der Diskussion generell zu unterlassen.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Anruf vom Prüfungszentrum",
    audioText:
      "Guten Tag Herr Novak, hier ist das Goethe-Prüfungszentrum München. Da Sie für die schriftlichen Module bereits ein Zertifikat besitzen, müssen Sie am Samstag ausschließlich zum Modul Sprechen um 13:30 Uhr erscheinen. Bitte bringen Sie Ihren vorläufigen Ergebnisbescheid mit.",
    instruction: "Welches Modul muss Herr Novak am Samstag ablegen?",
    options: [
      "a) Alle vier Module von vorn",
      "b) Nur das Modul Sprechen um 13:30 Uhr",
      "c) Nur Lesen und Schreiben",
    ],
    correctAnswer: "b) Nur das Modul Sprechen um 13:30 Uhr",
    explanation:
      "Da die schriftlichen Module bereits bestanden sind, legt er ausschließlich das Modul Sprechen ab.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "hoeren",
    teil: 3,
    questionType: "voicemail_mc",
    maxAudioPlays: 2,
    title: "Nachricht von der Klinikleitung",
    audioText:
      "Hallo Frau Kim, hier spricht Oberärztin Dr. Weber. Unser interdisziplinäres Fallgespräch am Mittwoch wurde auf 15:15 Uhr verschoben, damit auch die Kolleginnen aus der Physiotherapie teilnehmen können. Bringen Sie bitte die aktuelle Verlaufsdokumentation von Zimmer 14 mit.",
    instruction: "Warum wurde das Fallgespräch auf 15:15 Uhr verschoben?",
    options: [
      "a) Weil der Besprechungsraum besetzt war",
      "b) Damit das Team der Physiotherapie ebenfalls teilnehmen kann",
      "c) Weil die Unterlagen von Zimmer 14 noch fehlen",
    ],
    correctAnswer: "b) Damit das Team der Physiotherapie ebenfalls teilnehmen kann",
    explanation:
      "Die Verschiebung ermöglicht die Teilnahme der Kolleginnen aus der Physiotherapie.",
    order: 2,
  },
];
