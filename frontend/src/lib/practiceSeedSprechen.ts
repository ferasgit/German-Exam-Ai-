import type { PracticeQuestionSeed } from "./practiceSeedLesen";

export const SPRECHEN_SEEDS: PracticeQuestionSeed[] = [
  // ==================== TELC A1 ====================
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Sich vorstellen",
    passage:
      "Stellen Sie sich Ihrem Prüfer und Ihrem Partner kurz vor. Sprechen Sie deutlich in einfachen Sätzen.",
    instruction:
      "Sprechen Sie 1–2 Minuten zu allen angegebenen Stichpunkten und buchstabieren Sie anschließend Ihren Nachnamen.",
    checklistPoints: [
      "Name und Alter nennen",
      "Herkunftsland und aktueller Wohnort",
      "Sprachen, die Sie sprechen",
      "Beruf / Ausbildung und Hobbys",
    ],
    explanation:
      "Typische A1-Struktur: 'Ich heiße..., ich komme aus..., ich wohne in..., ich spreche...' — ruhig und klar sprechen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Buchstabieren & Telefonnummer nennen",
    passage:
      "Im zweiten Schritt von Teil 1 bittet Sie die Prüferin, ein Wort zu buchstabieren und Ihre Telefonnummer zu nennen.",
    instruction:
      "Nennen Sie Ihren Wohnort, buchstabieren Sie ihn und sagen Sie Ihre Handynummer Ziffer für Ziffer.",
    checklistPoints: [
      "Wohnort nennen",
      "Jeden Buchstaben klar aussprechen (z. B. M-Ü-N-C-H-E-N)",
      "Zahlen einzeln deutlich sprechen",
    ],
    explanation:
      "Üben Sie besonders Umlaute (ä, ö, ü) und die Aussprache von 'V', 'W', 'Y' und 'Z'.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Themenkarte: Essen & Trinken — Frühstück",
    passage:
      "Thema: Essen und Trinken | Stichwort auf der Karte: 'Frühstück'",
    instruction:
      "Formulieren Sie eine passende Frage an Ihren Gesprächspartner und beantworten Sie eine ähnliche Frage selbst.",
    checklistPoints: [
      "Frage stellen: 'Was isst du gern zum Frühstück?' oder 'Wann frühstückst du?'",
      "Antwort im ganzen Satz geben (z. B. 'Ich trinke Kaffee und esse ein Brötchen.')",
    ],
    explanation:
      "Im Teil 2 reicht eine klare W-Frage oder Ja/Nein-Frage und eine Antwort in 1–2 vollständigen Sätzen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Themenkarte: Einkaufen — Supermarkt",
    passage: "Thema: Einkaufen | Stichwort auf der Karte: 'Supermarkt'",
    instruction:
      "Stellen Sie Ihrem Partner eine Frage zum Stichwort 'Supermarkt' und reagieren Sie auf die Antwort.",
    checklistPoints: [
      "Frage formulieren: 'Wo kaufst du Obst und Gemüse ein?'",
      "Rückfrage oder kurze Reaktion: 'Danke, ich gehe auch oft dorthin.'",
    ],
    explanation:
      "Achten Sie auf das Verb an Position 2 bei W-Fragen ('Wo kaufst du...?').",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Bildkarte: Fenster öffnen",
    passage:
      "Bildkarte zeigt ein geschlossenes Fenster in einem warmen Kursraum.",
    instruction:
      "Formulieren Sie eine höfliche Bitte an Ihren Partner und reagieren Sie anschließend auf seine Bitte.",
    checklistPoints: [
      "Bitte formulieren: 'Kannst du bitte das Fenster aufmachen? Mir ist warm.'",
      "Höflich antworten: 'Ja, gern! Kein Problem.'",
    ],
    explanation:
      "Für A1 Teil 3 sind kurze Bitten mit 'Kannst du / Können Sie bitte...?' und freundliche Antworten ideal.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Bildkarte: Wasser oder Stift ausleihen",
    passage: "Bildkarte zeigt einen Kugelschreiber auf dem Tisch.",
    instruction:
      "Bitten Sie Ihren Partner höflich um einen Kugelschreiber und bedanken Sie sich.",
    checklistPoints: [
      "Bitte stellen: 'Entschuldigung, hast du einen Stift für mich?'",
      "Bedanken: 'Vielen Dank!'",
    ],
    explanation:
      "Vergessen Sie nicht 'Entschuldigung' oder 'bitte' und 'danke'.",
    order: 2,
  },

  // ==================== GOETHE A1 ====================
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Persönliche Vorstellung (Goethe A1)",
    passage:
      "Begrüßen Sie die Prüfer und stellen Sie sich anhand der sieben Stichpunkte vor.",
    instruction:
      "Sprechen Sie frei über Name, Alter, Land, Wohnort, Sprachen, Beruf und Hobby.",
    checklistPoints: [
      "Begrüßung ('Guten Tag!')",
      "Name, Alter, Herkunft & Wohnort",
      "Sprachen, Beruf & Freizeit",
    ],
    explanation:
      "Halten Sie Augenkontakt und sprechen Sie langsam in kurzen Hauptsätzen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Nach dem Wohnort und Beruf fragen",
    passage:
      "Nachdem Sie sich vorgestellt haben, reagieren Sie kurz auf Ihren Partner.",
    instruction:
      "Stellen Sie Ihrem Partner eine kurze Nachfrage zu seinem Hobby oder Beruf.",
    checklistPoints: [
      "Name des Partners richtig aufnehmen",
      "Einfache Rückfrage ('Was machst du gern am Wochenende?')",
    ],
    explanation:
      "Kurze Rückfragen zeigen Sicherheit in der mündlichen Interaktion.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Thema Wochenende — Karte 'Sonntag'",
    passage: "Thema: Wochenende | Stichwort: 'Sonntag'",
    instruction:
      "Stellen Sie eine Frage über den Sonntag und beantworten Sie die Frage Ihres Partners.",
    checklistPoints: [
      "Frage mit 'am Sonntag': 'Was machst du am Sonntag?'",
      "Antwort mit Zeitangabe: 'Am Sonntag schlafe ich lange und koche.'",
    ],
    explanation:
      "Nach 'Am Sonntag...' folgt sofort das konjugierte Verb an Position 2.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Thema Reisen — Karte 'Zug'",
    passage: "Thema: Reisen | Stichwort: 'Zug'",
    instruction:
      "Fragen Sie Ihren Partner nach Reisen mit dem Zug und antworten Sie auf seine Frage.",
    checklistPoints: [
      "Frage: 'Fährst du oft mit dem Zug?'",
      "Antwort: 'Ja, ich fahre jeden Tag mit dem Zug zur Arbeit.'",
    ],
    explanation:
      "Präposition für Verkehrsmittel: 'mit dem Zug / mit dem Bus'.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Bildkarte: Foto machen",
    passage: "Bildkarte zeigt eine Kamera vor einer Sehenswürdigkeit.",
    instruction:
      "Bitten Sie Ihren Partner, ein Foto von Ihnen zu machen.",
    checklistPoints: [
      "Bitte formulieren: 'Können Sie bitte ein Foto von mir machen?'",
      "Freundlich reagieren: 'Ja, natürlich! Bitte lächeln!'",
    ],
    explanation:
      "Nutzen Sie 'Können Sie bitte...' oder 'Kannst du bitte...' mit dem Infinitiv am Ende.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Bildkarte: Hier nicht rauchen",
    passage: "Bildkarte zeigt ein Durchgestrichene-Zigarette-Schild im Café.",
    instruction:
      "Bitten Sie einen Gast höflich, draußen zu rauchen.",
    checklistPoints: [
      "Bitte äußern: 'Entschuldigung, hier darf man nicht rauchen. Könnten Sie bitte draußen rauchen?'",
      "Reaktion: 'Oh, tut mir leid! Ich gehe sofort nach draußen.'",
    ],
    explanation:
      "Das Modalverb 'dürfen' eignet sich perfekt für Regeln und Verbote.",
    order: 2,
  },

  // ==================== TELC A2 ====================
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Vorstellung & Gespräch über Deutschlernen",
    passage:
      "Stellen Sie sich Ihrem Partner vor und sprechen Sie kurz darüber, seit wann und warum Sie Deutsch lernen.",
    instruction:
      "Stellen Sie sich vor und stellen Sie Ihrem Partner zwei interessierte Rückfragen.",
    checklistPoints: [
      "Name, Herkunft, aktueller Beruf / Studium",
      "Seit wann Sie Deutsch lernen und wofür Sie es brauchen",
      "Zwei natürliche Rückfragen an den Partner",
    ],
    explanation:
      "Auf Niveau A2 sollten Sie Begründungen mit 'weil' oder 'deshalb' einbauen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Gemeinsam ein Geschenk für einen Freund aussuchen",
    passage:
      "Ihr gemeinsamer Freund Julian hat nächste Woche Geburtstag. Sie möchten zusammen ein Geschenk kaufen.",
    instruction:
      "Machen Sie zwei Vorschläge, gehen Sie auf die Ideen Ihres Partners ein und einigen Sie sich auf Zeit und Treffpunkt.",
    checklistPoints: [
      "Vorschlag machen ('Wir könnten ihm ein Buch kaufen.')",
      "Zustimmen oder ablehnen mit Grund",
      "Tag und Uhrzeit zum Einkaufen vereinbaren",
    ],
    explanation:
      "Strukturieren Sie das Gespräch gemeinsam: Vorschlag → Begründung → Einigung.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Über sich erzählen: Mein Tagesablauf",
    passage:
      "Aufgabenkarte: Erzählen Sie von Ihrem typischen Arbeitstag (Wann aufstehen? Wie zur Arbeit/Schule? Was am Abend?).",
    instruction:
      "Sprechen Sie 1–2 Minuten zusammenhängend zu den vier Leitfragen.",
    checklistPoints: [
      "Uhrzeit des Aufstehens und Frühstück",
      "Weg zur Arbeit oder zum Kurs",
      "Tätigkeiten tagsüber und am Abend",
    ],
    explanation:
      "Verbinden Sie Ihre Sätze mit 'Zuerst...', 'Danach...', 'Am Abend...'.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Über sich erzählen: Wohnen in der Stadt",
    passage:
      "Aufgabenkarte: Beschreiben Sie Ihre Wohnung (Wie groß? Mit wem? Was gefällt Ihnen besonders?).",
    instruction:
      "Berichten Sie in klaren A2-Sätzen über Ihre Wohnsituation.",
    checklistPoints: [
      "Größe und Zimmeranzahl der Wohnung",
      "Mit wem Sie zusammenleben",
      "Was Ihnen in der Umgebung gefällt",
    ],
    explanation:
      "Verwenden Sie Adjektive wie 'hell', 'ruhig', 'praktisch' oder 'zentral'.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Einen Ausflug am Sonntag planen",
    passage:
      "Sie und Ihr Partner wollen am Sonntag gemeinsam etwas unternehmen (Kino, See oder Museum).",
    instruction:
      "Schlagen Sie eine Aktivität vor, besprechen Sie das Wetter und legen Sie die Abfahrtszeit fest.",
    checklistPoints: [
      "Aktivität vorschlagen ('Wollen wir am Sonntag an den See fahren?')",
      "Alternative nennen, falls es regnet",
      "Treffpunkt und Uhrzeit festlegen",
    ],
    explanation:
      "Nutzen Sie Bedingungssätze wie 'Wenn es regnet, können wir ins Museum gehen.'",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "A2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Um Hilfe beim Umzug bitten",
    passage:
      "Sie ziehen am Samstag um und bitten Ihren Kollegen um Hilfe beim Kistentragen.",
    instruction:
      "Formulieren Sie eine freundliche Bitte und bedanken Sie sich mit einer Gegeneinladung.",
    checklistPoints: [
      "Konkret um Hilfe bitten (Tag und Uhrzeit)",
      "Sagen, wobei Hilfe gebraucht wird",
      "Als Dankeschön zum Essen einladen",
    ],
    explanation:
      "Kombination aus höflicher Bitte und Dank wirkt im A2-Dialog sehr natürlich.",
    order: 2,
  },

  // ==================== GOETHE A2 ====================
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Kennenlernen & Fragen zur Familie/Freizeit",
    passage:
      "Sie bekommen vier Fragekarten (Wohnort, Beruf, Freizeit, Sprachen) und befragen Ihren Partner.",
    instruction:
      "Ziehen Sie die Stichwörter und führen Sie ein kurzes Kennenlern-Gespräch (2 Minuten).",
    checklistPoints: [
      "Mindestens drei W-Fragen sauber stellen",
      "Antworten des Partners kurz kommentieren",
      "Eigene Angaben klar formulieren",
    ],
    explanation:
      "Halten Sie einen flüssigen Wechsel aus Frage und Antwort aufrecht.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Über das letzte Wochenende sprechen",
    passage:
      "Fragen Sie Ihren Partner nach seinem letzten Wochenende und berichten Sie von Ihrem.",
    instruction:
      "Benutzen Sie Verben im Perfekt ('haben gemacht', 'bin gefahren').",
    checklistPoints: [
      "Frage im Perfekt stellen ('Was hast du am Wochenende gemacht?')",
      "Eigene Aktivität im Perfekt erzählen",
    ],
    explanation:
      "Beachten Sie den Unterschied zwischen 'haben' und 'sein' bei Bewegungsverben.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Monolog: Was machen Sie in Ihrer Freizeit?",
    passage:
      "Karte: Freizeit (Sport / Freunde / Kosten / Wie oft?)",
    instruction:
      "Sprechen Sie etwa eine Minute frei über alle vier Stichpunkte auf Ihrer Karte.",
    checklistPoints: [
      "Lieblingsaktivität nennen",
      "Sagen, wie oft und mit wem Sie sie machen",
      "Kurze Begründung geben ('weil es Spaß macht')",
    ],
    explanation:
      "Nutzen Sie alle vier Anhaltspunkte auf der Karte für eine runde Antwort.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Monolog: Wie lernen Sie am besten Deutsch?",
    passage:
      "Karte: Deutsch lernen (Kurs / Apps / Filme / Sprechen)",
    instruction:
      "Beschreiben Sie anhand der Stichpunkte, wie Sie im Alltag Deutsch üben.",
    checklistPoints: [
      "Erklären, womit Sie lernen (Kurs, Flashcards, Podcasts)",
      "Sagen, was Ihnen besonders hilft",
    ],
    explanation:
      "Verwenden Sie Verben wie 'üben', 'wiederholen', 'verstehen'.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Einen Besuch beim kranken Mitschüler planen",
    passage:
      "Ein Teilnehmer aus Ihrem Deutschkurs liegt mit gebrochenem Bein zu Hause. Sie planen gemeinsam einen Besuch.",
    instruction:
      "Schlagen Sie einen Tag vor, überlegen Sie, was Sie mitbringen, und einigen Sie sich.",
    checklistPoints: [
      "Wann besuchen Sie ihn?",
      "Wie kommen Sie dorthin?",
      "Was bringen Sie mit (Obst, Hausaufgaben)?",
    ],
    explanation:
      "Reagieren Sie aktiv auf die Vorschläge Ihres Partners ('Das ist eine super Idee!').",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "A2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Im Kurs ein gemeinsames Frühstück organisieren",
    passage:
      "Am letzten Kurstag möchten Sie ein internationales Frühstück im Klassenraum organisieren.",
    instruction:
      "Verteilen Sie die Aufgaben (Getränke, Gebäck, Musik) mit Ihrem Partner.",
    checklistPoints: [
      "Vorschlag machen, wer was mitbringt",
      "Uhrzeit absprechen",
      "Zustimmen und zusammenfassen",
    ],
    explanation:
      "Formulierungen wie 'Ich könnte Kaffee mitbringen, und du...?' machen den Dialog lebendig.",
    order: 2,
  },

  // ==================== TELC B1 ====================
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Kontaktaufnahme & Gemeinsam etwas planen: Abschiedsfeier",
    passage:
      "Ihre gemeinsame Kurskollegin zieht in eine andere Stadt. Sie und Ihr Partner möchten eine kleine Abschiedsfeier organisieren.",
    instruction:
      "Planen Sie gemeinsam Ort, Datum, Essen/Getränke und ein Erinnerungsgeschenk.",
    checklistPoints: [
      "Geeigneten Ort und Termin vorschlagen",
      "Aufgaben für Essen und Getränke aufteilen",
      "Gemeinsam über ein Geschenk entscheiden",
      "Einladungsweg festlegen",
    ],
    explanation:
      "Auf Niveau B1 wird aktive Dialogführung erwartet: Vorschläge machen, nachfragen und Kompromisse finden.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Gemeinsam planen: Deutsch-Lerngruppe vor der Prüfung",
    passage:
      "In drei Wochen ist Ihre B1-Prüfung. Sie möchten zu zweit oder in einer kleinen Gruppe regelmäßig üben.",
    instruction:
      "Vereinbaren Sie Lernorte, Uhrzeiten und welche Prüfungsteile Sie besonders trainieren.",
    checklistPoints: [
      "Regelmäßige Wochentage absprechen",
      "Lernort wählen (Bibliothek oder Online-Call)",
      "Schwerpunkte festlegen (z. B. Hören & Sprechen)",
    ],
    explanation:
      "Verwenden Sie Konjunktiv II für Vorschläge: 'Wir könnten uns mittwochs treffen.'",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Thema präsentieren: Gesunde Ernährung im Berufsalltag",
    passage:
      "Präsentationskarte: 'Gesunde Ernährung im Arbeitsalltag' (Eigene Erfahrungen · Situation im Heimatland · Vor- und Nachteile von Kantine vs. Vorkochen · Eigene Meinung).",
    instruction:
      "Halten Sie einen kurzen, gegliederten Vortrag (ca. 3 Minuten) und beantworten Sie Rückfragen.",
    checklistPoints: [
      "Einleitung und Themenvorstellung",
      "Persönliche Erfahrung und Vergleich zum Heimatland",
      "Vor- und Nachteile abwägen",
      "Schlussfolgerung und Dank für die Aufmerksamkeit",
    ],
    explanation:
      "Klarer Aufbau mit Übergängen ('Zuerst möchte ich...', 'Einerseits..., andererseits...', 'Zum Schluss...').",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Thema präsentieren: Arbeiten im Schichtdienst",
    passage:
      "Präsentationskarte: 'Schichtarbeit in der Pflege und anderen Berufen' (Erfahrungen · Vor- und Nachteile · Tipps zur Erholung · Fazit).",
    instruction:
      "Präsentieren Sie das Thema zusammenhängend und gehen Sie auf Rückfragen ein.",
    checklistPoints: [
      "Thema kurz einführen",
      "Vorteile (z. B. freie Tage unter der Woche, Zuschläge) nennen",
      "Nachteile (Schlaf, Familie) diskutieren",
      "Persönliche Empfehlung geben",
    ],
    explanation:
      "Vermeiden Sie einzelne Stichwörter; verbinden Sie Gedanken mit 'außerdem', 'jedoch' und 'deshalb'.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Höfliche Bitte auf der Station: Dienst tauschen",
    passage:
      "Sie brauchen am Freitag dringend frei wegen eines Behördentermins und bitten Ihre Kollegin um einen Schichttausch.",
    instruction:
      "Formulieren Sie Ihre Bitte höflich mit Konjunktiv II und bieten Sie im Gegenzug eine Schichtübernahme an.",
    checklistPoints: [
      "Höfliche Einleitung ('Hätten Sie einen Moment Zeit?')",
      "Bitte mit Begründung ('Könnten wir am Freitag vielleicht tauschen, weil...')",
      "Ausgleich anbieten und sich bedanken",
    ],
    explanation:
      "Konjunktiv II ('Könnten Sie...', 'Wäre es möglich...') wirkt im Berufsalltag besonders professionell.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Beratungsgespräch: Reklamation im Geschäft",
    passage:
      "Sie haben vor drei Tagen Kopfhörer gekauft, aber eine Seite funktioniert nicht mehr. Sie sprechen mit dem Verkäufer.",
    instruction:
      "Erklären Sie das Problem sachlich und bitten Sie um Umtausch oder Reparatur.",
    checklistPoints: [
      "Kaufdatum und Kassenbon erwähnen",
      "Defekt genau beschreiben",
      "Um Ersatzgerät oder Erstattung bitten",
    ],
    explanation:
      "Bleiben Sie freundlich, aber bestimmt ('Ich hätte gern ein neues Gerät oder mein Geld zurück.').",
    order: 2,
  },

  // ==================== GOETHE B1 ====================
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Gemeinsam planen: Besuch für eine ausländische Freundin",
    passage:
      "Eine gemeinsame Freundin aus dem Ausland besucht Ihre Stadt für zwei Tage. Sie planen ihr Programm.",
    instruction:
      "Besprechen Sie Unterkunft, Sehenswürdigkeiten, Essen und Abendprogramm mit Ihrem Partner.",
    checklistPoints: [
      "Übernachtungsmöglichkeit abstimmen",
      "Kultur- und Freizeitaktivitäten vorschlagen",
      "Auf Vorschläge des Partners eingehen",
    ],
    explanation:
      "Gutes B1-Teamwork zeigt man durch Nachfragen wie 'Was hältst du davon?' und 'Einverstanden!'.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Gemeinsam planen: Freiwilligentag im Viertel",
    passage:
      "In Ihrem Stadtteil findet ein Nachbarschaftstag statt. Sie möchten gemeinsam einen Beitrag leisten.",
    instruction:
      "Überlegen Sie, welches Projekt Sie unterstützen und wie Sie andere Nachbarn informieren.",
    checklistPoints: [
      "Projektidee nennen (z. B. Park reinigen oder Kuchenstand)",
      "Material und Uhrzeit festlegen",
      "Zuständigkeiten verteilen",
    ],
    explanation:
      "Sammeln Sie Argumente für Ihre Idee und fassen Sie am Ende die Entscheidung zusammen.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Präsentation: Braucht man heute noch gedruckte Bücher?",
    passage:
      "Thema: 'E-Books vs. gedruckte Bücher' (Einleitung · Eigene Erfahrung · Vor- und Nachteile · Fazit).",
    instruction:
      "Strukturieren Sie Ihre 3-minütige Präsentation klar anhand der 4 Folienpunkte.",
    checklistPoints: [
      "Gliederung am Anfang kurz nennen",
      "Argumente für beide Seiten ausführen",
      "Klare persönliche Stellungnahme abgeben",
    ],
    explanation:
      "Runden Sie die Präsentation mit 'Vielen Dank für Ihre Aufmerksamkeit. Haben Sie noch Fragen?' ab.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Präsentation: Fremdsprachen lernen im Erwachsenenalter",
    passage:
      "Thema: 'Sprachen lernen für den Beruf' (Persönliche Lernstrategie · Herausforderungen · Tipps · Ausblick).",
    instruction:
      "Sprechen Sie frei und nutzen Sie Beispiele aus Ihrer eigenen Deutsch-Lernreise.",
    checklistPoints: [
      "Eigene Motivation und Lernmethoden schildern",
      "Herausforderungen (z. B. Zeitmangel, Grammatik) erklären",
      "Konkreten Rat für andere Lernende geben",
    ],
    explanation:
      "Authentische Beispiele aus dem Alltag machen Ihren Vortrag lebendig und überzeugend.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Rückmeldung & Nachfragen zur Präsentation",
    passage:
      "Ihr Partner hat gerade über 'Online-Shopping' präsentiert. Reagieren Sie angemessen.",
    instruction:
      "Geben Sie ein kurzes positives Feedback und stellen Sie eine weiterführende Frage zum Vortrag.",
    checklistPoints: [
      "Einen positiven Punkt des Vortrags hervorheben",
      "Eine gezielte inhaltliche Frage stellen",
      "Auf die Antwort kurz reagieren",
    ],
    explanation:
      "Formulierungen wie 'Mir hat besonders gefallen, dass...' zeigen aktives Zuhören.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B1",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Höfliche Bitte im Sekretariat",
    passage:
      "Sie benötigen dringend eine Teilnahmebescheinigung für Ihre Arbeitserlaubnis bis morgen Mittag.",
    instruction:
      "Bitten Sie die Mitarbeiterin höflich um eine schnelle Ausstellung und erklären Sie den Grund.",
    checklistPoints: [
      "Situation freundlich erklären",
      "Dringlichkeit höflich begründen",
      "Abholzeit vereinbaren",
    ],
    explanation:
      "Nutzen Sie 'Wäre es Ihnen möglich, ... bis morgen auszustellen?'",
    order: 2,
  },

  // ==================== TELC B2 ====================
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Präsentation: Eine prägende berufliche Erfahrung",
    passage:
      "Stellen Sie ein kurzes berufliches Projekt, eine Station oder eine gelungene Weiterbildung vor, die Sie besonders geprägt hat.",
    instruction:
      "Sprechen Sie 2 Minuten flüssig auf B2-Niveau und beantworten Sie anschließende Detailfragen.",
    checklistPoints: [
      "Rahmenbedingungen und Ihre Rolle darstellen",
      "Herausforderungen und Lösungsweg erklären",
      "Persönliches Fazit für Ihre berufliche Zukunft",
    ],
    explanation:
      "Nutzen Sie differenzierte Verben und Nomen-Verb-Verbindungen ('eine Entscheidung treffen', 'Verantwortung übernehmen').",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Vorstellung eines aktuellen Gesundheitsthemas",
    passage:
      "Berichten Sie kurz über einen Zeitungsartikel oder ein Buch zum Thema Gesundheit, Prävention oder Pflege.",
    instruction:
      "Fassen Sie Kernaussagen zusammen und bewerten Sie die Relevanz für Ihren Alltag.",
    checklistPoints: [
      "Kernaussage des Beitrags präzise zusammenfassen",
      "Eigene Bewertung differenziert formulieren",
      "Relevanz für Deutschland oder Ihr Heimatland erläutern",
    ],
    explanation:
      "Vermeiden Sie zu allgemeine Sätze; stützen Sie Ihre Aussage durch ein konkretes Beispiel.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Diskussion: Work-Life-Balance im Gesundheitswesen",
    passage:
      "Diskussionsthese: 'Flexiblere Arbeitszeitmodelle sind wichtiger als höhere Gehaltszuschläge, um Fachkräfte in der Pflege zu halten.'",
    instruction:
      "Nehmen Sie Stellung, tauschen Sie Argumente mit Ihrem Partner aus und reagieren Sie auf Gegenargumente.",
    checklistPoints: [
      "Klare eigene Position formulieren",
      "Mindestens zwei Argumente mit Beispielen belegen",
      "Auf den Standpunkt des Partners direkt eingehen ('Ich verstehe Ihren Punkt, gebe aber zu bedenken...')",
    ],
    explanation:
      "Auf B2 zählt echte Interaktion: Widersprechen Sie höflich und entwickeln Sie das Gespräch weiter.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Diskussion: Verbot von Smartphones an Schulen",
    passage:
      "Diskussionsthese: 'Smartphones sollten im gesamten Schulgebäude strikt verboten werden, um Konzentration und soziales Miteinander zu stärken.'",
    instruction:
      "Diskutieren Sie Chancen und Risiken eines Verbots im Vergleich zu Medienkompetenz-Unterricht.",
    checklistPoints: [
      "Pro- und Kontra-Aspekte gegenüberstellen",
      "Praxisnahe Kompromisslösung vorschlagen",
    ],
    explanation:
      "Konnektoren wie 'demgegenüber', 'folglich' und 'allerdings' heben Ihr Ausdrucksniveau auf B2.",
    order: 2,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Problemlösung: Interkulturelles Einarbeitungskonzept entwerfen",
    passage:
      "Ihre Klinik nimmt nächste Woche fünf neue Pflegekräfte aus dem Ausland auf. Sie und Ihr Partner sollen die ersten drei Tage planen.",
    instruction:
      "Entwickeln Sie gemeinsam ein konkretes Onboarding-Programm inklusive Ansprechpartner, Sprachtraining und Dienstbegleitung.",
    checklistPoints: [
      "Struktur für Tag 1 bis Tag 3 vorschlagen",
      "Zuständigkeiten (Praxisanleitung, Verwaltung) klären",
      "Gemeinsames Ergebnis knapp zusammenfassen",
    ],
    explanation:
      "Ziel in telc B2 Teil 3 ist ein pragmatischer Kompromiss mit konkreten Beschlüssen.",
    order: 1,
  },
  {
    examBoard: "telc",
    level: "B2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Problemlösung: Dienstplan-Engpass am Feiertag",
    passage:
      "Zwei Kolleginnen sind kurzfristig erkrankt und der Feiertagsdienst ist unterbesetzt. Sie beraten mit der stellvertretenden Leitung.",
    instruction:
      "Wägen Sie faire Lösungen ab (Rufbereitschaft, Springerdienst, Freizeitausgleich) und einigen Sie sich.",
    checklistPoints: [
      "Belastung für das Team berücksichtigen",
      "Faire Ausgleichsregelungen vorschlagen",
      "Konkreten Entschluss formulieren",
    ],
    explanation:
      "Bleiben Sie sachlich, kooperativ und lösungsorientiert.",
    order: 2,
  },

  // ==================== GOETHE B2 ====================
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Kurzvortrag: Ehrenamtliches Engagement in der Gesellschaft",
    passage:
      "Thema: 'Sollten junge Menschen ein verpflichtendes soziales Jahr absolvieren?' (Verschiedene Aspekte · Eigene Position · Vor- und Nachteile).",
    instruction:
      "Halten Sie einen strukturierten Kurzvortrag von ca. 4 Minuten und beantworten Sie Nachfragen.",
    checklistPoints: [
      "Verschiedene gesellschaftliche Perspektiven beleuchten",
      "Vor- und Nachteile einer Pflicht vs. Freiwilligkeit abwägen",
      "Eigenes Urteil differenziert begründen",
    ],
    explanation:
      "Goethe B2 Teil 1 verlangt eine logische Gliederung und abwechslungsreichen Wortschatz.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 1,
    questionType: "self_intro_planning",
    title: "Kurzvortrag: Nachhaltiger Konsum und Verantwortung",
    passage:
      "Thema: 'Wie können Verbraucher im Alltag wirklich umweltfreundlich handeln?' (Alternativen · Kostenfaktor · Politik vs. Individuum).",
    instruction:
      "Präsentieren Sie konkrete Möglichkeiten, benennen Sie Grenzen und ziehen Sie ein Fazit.",
    checklistPoints: [
      "Alltagsbeispiele und Alternativen darstellen",
      "Hürden wie Preise und Zeitmangel kritisch prüfen",
      "Ausgewogenes Fazit ziehen",
    ],
    explanation:
      "Nutzen Sie Passivkonstruktionen und Nominalstil angemessen ('durch die Reduzierung von...').",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Kontroverse Diskussion: Homeoffice als Rechtsanspruch",
    passage:
      "Thema: 'Sollte jeder Arbeitnehmer, dessen Tätigkeit es erlaubt, ein gesetzliches Recht auf Homeoffice haben?'",
    instruction:
      "Verteidigen Sie eine Position im Dialog mit Ihrem Partner, gehen Sie auf Gegenargumente ein und suchen Sie eine ausgewogene Regelung.",
    checklistPoints: [
      "Position überzeugend vertreten",
      "Auf Einwände flexibel reagieren ('Das mag stimmen, dennoch...')",
      "Gemeinsamen Kompromiss am Ende benennen",
    ],
    explanation:
      "Im Goethe B2-Dialog wird besonders bewertet, wie natürlich Sie auf das Gegenüber eingehen.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 2,
    questionType: "cue_card_qa",
    title: "Kontroverse Diskussion: Kostenloser öffentlicher Nahverkehr",
    passage:
      "Thema: 'Sollten Busse und Bahnen in Großstädten für alle Bürger kostenlos sein?'",
    instruction:
      "Diskutieren Sie Finanzierung, Umweltwirkung und Infrastrukturqualität mit Ihrem Gesprächspartner.",
    checklistPoints: [
      "Ökologische Chancen darlegen",
      "Finanzierungs- und Kapazitätsfragen kritisch diskutieren",
      "Realistisches Zwischenergebnis formulieren",
    ],
    explanation:
      "Redemittel wie 'Ein wesentlicher Aspekt scheint mir...', 'Dem möchte ich entgegenhalten...' überzeugen auf B2.",
    order: 2,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Verhandlungsdialog: Schichtanpassung während der B2-Vorbereitung",
    passage:
      "Sie besuchen berufsbegleitend einen Abendkurs für medizinisches Deutsch und bitten Ihren Abteilungsleiter um angepasste Spätschichten für die nächsten sechs Wochen.",
    instruction:
      "Tragen Sie Ihr Anliegen souverän vor, gehen Sie auf betriebliche Bedenken ein und vereinbaren Sie eine tragfähige Lösung.",
    checklistPoints: [
      "Nutzen der Qualifikation für das gesamte Team hervorheben",
      "Konkreten Alternativvorschlag für die Dienstplanung machen",
      "Verbindliche Absprache treffen",
    ],
    explanation:
      "Eine kooperative Argumentation ('Davon profitiert langfristig auch unsere Station...') stärkt Ihre Verhandlungsposition.",
    order: 1,
  },
  {
    examBoard: "goethe",
    level: "B2",
    skill: "sprechen",
    teil: 3,
    questionType: "request_response",
    title: "Reklamation & Verhandlung: Verspätete Lieferung von Fachliteratur",
    passage:
      "Ihre bestellten Lehrbücher für eine Prüfungsvorbereitung sind mit zwei Wochen Verspätung eingetroffen und teilweise beschädigt.",
    instruction:
      "Fordern Sie im Gespräch mit dem Kundenservice Ersatzlieferung oder Preisnachlass und reagieren Sie angemessen auf deren Angebot.",
    checklistPoints: [
      "Sachlage präzise und höflich schildern",
      "Konkrete Lösung fordern (Express-Ersatz oder Rabatt)",
      "Vereinbarung schriftlich bestätigen lassen",
    ],
    explanation:
      "Höfliche Bestimmtheit ohne Aggression ist der Schlüssel zu B2-Verhandlungsgesprächen.",
    order: 2,
  },
];
