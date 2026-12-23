/**
 * Safe, idempotent dictionary seeder for the `Word` collection (`words`).
 * Seeds 170+ curated A1–B2 German–English entries with concise card-friendly glosses,
 * accurate noun articles, plurals, CEFR levels, categories, and example sentences.
 *
 * Example command (run inside frontend/):
 *   npm run dict:seed
 */

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Word } from "../src/models/Word";

interface CuratedWordEntry {
  word: string;
  article: "der" | "die" | "das" | null;
  plural: string | null;
  partOfSpeech: string;
  english: string;
  level: "A1" | "A2" | "B1" | "B2";
  category: "Daily Life" | "Work" | "Nursing" | "Exam" | "General";
  exampleDe: string;
  exampleEn: string;
  source: "curated";
}

function loadEnvLocal(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), "frontend/.env.local"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

type RawRow = [
  word: string,
  article: "der" | "die" | "das" | null,
  plural: string | null,
  partOfSpeech: string,
  english: string,
  level: "A1" | "A2" | "B1" | "B2",
  category: "Daily Life" | "Work" | "Nursing" | "Exam" | "General",
  exampleDe: string,
  exampleEn: string,
];

const RAW_CURATED_WORDS: RawRow[] = [
  // ================= A1 (44 words) =================
  ["Haus", "das", "Häuser", "noun", "House", "A1", "Daily Life", "Unser Haus hat einen kleinen Garten.", "Our house has a small garden."],
  ["Wohnung", "die", "Wohnungen", "noun", "Apartment", "A1", "Daily Life", "Die Wohnung ist hell und ruhig.", "The apartment is bright and quiet."],
  ["Tisch", "der", "Tische", "noun", "Table", "A1", "Daily Life", "Das Buch liegt auf dem Tisch.", "The book is lying on the table."],
  ["Stuhl", "der", "Stühle", "noun", "Chair", "A1", "Daily Life", "Bitte nehmen Sie auf dem Stuhl Platz.", "Please take a seat on the chair."],
  ["Bett", "das", "Betten", "noun", "Bed", "A1", "Nursing", "Das Bett im Zimmer drei ist frei.", "The bed in room three is free."],
  ["Fenster", "das", "Fenster", "noun", "Window", "A1", "Daily Life", "Kann ich bitte das Fenster öffnen?", "May I open the window, please?"],
  ["Tür", "die", "Türen", "noun", "Door", "A1", "Daily Life", "Bitte schließen Sie die Tür leise.", "Please close the door quietly."],
  ["Schlüssel", "der", "Schlüssel", "noun", "Key", "A1", "Daily Life", "Wo liegt mein Schlüssel?", "Where is my key?"],
  ["Wasser", "das", null, "noun", "Water", "A1", "Daily Life", "Möchten Sie ein Glas Wasser trinken?", "Would you like to drink a glass of water?"],
  ["Brot", "das", "Brote", "noun", "Bread", "A1", "Daily Life", "Ich kaufe frisches Brot beim Bäcker.", "I am buying fresh bread at the bakery."],
  ["Milch", "die", null, "noun", "Milk", "A1", "Daily Life", "Wir brauchen noch kalte Milch.", "We still need cold milk."],
  ["Kaffee", "der", null, "noun", "Coffee", "A1", "Daily Life", "Am Morgen trinke ich gern Kaffee.", "In the morning I like to drink coffee."],
  ["Bahnhof", "der", "Bahnhöfe", "noun", "Train station", "A1", "Daily Life", "Der Zug fährt pünktlich vom Bahnhof ab.", "The train departs on time from the station."],
  ["Zug", "der", "Züge", "noun", "Train", "A1", "Daily Life", "Mein Zug nach Köln hat zehn Minuten Verspätung.", "My train to Cologne is ten minutes late."],
  ["Bus", "der", "Busse", "noun", "Bus", "A1", "Daily Life", "Ich fahre jeden Tag mit dem Bus.", "I travel by bus every day."],
  ["Straße", "die", "Straßen", "noun", "Street", "A1", "Daily Life", "Die Apotheke liegt in dieser Straße.", "The pharmacy is on this street."],
  ["Schule", "die", "Schulen", "noun", "School", "A1", "Daily Life", "Die Kinder gehen um acht in die Schule.", "The children go to school at eight."],
  ["Buch", "das", "Bücher", "noun", "Book", "A1", "Exam", "Dieses Buch hilft beim Deutschlernen.", "This book helps with learning German."],
  ["Stift", "der", "Stifte", "noun", "Pen", "A1", "Exam", "Haben Sie einen Stift für das Formular?", "Do you have a pen for the form?"],
  ["Zeit", "die", null, "noun", "Time", "A1", "General", "Ich habe heute Nachmittag viel Zeit.", "I have plenty of time this afternoon."],
  ["Tag", "der", "Tage", "noun", "Day", "A1", "General", "Heute ist ein schöner Tag.", "Today is a lovely day."],
  ["Woche", "die", "Wochen", "noun", "Week", "A1", "General", "Nächste Woche beginnt mein Kurs.", "My course starts next week."],
  ["Jahr", "das", "Jahre", "noun", "Year", "A1", "General", "Ich lerne seit einem Jahr Deutsch.", "I have been learning German for a year."],
  ["Arzt", "der", "Ärzte", "noun", "Doctor", "A1", "Nursing", "Der Arzt spricht gleich mit dem Patienten.", "The doctor will speak with the patient shortly."],
  ["Patient", "der", "Patienten", "noun", "Patient", "A1", "Nursing", "Der Patient schläft heute sehr ruhig.", "The patient is sleeping very calmly today."],
  ["Hilfe", "die", null, "noun", "Help", "A1", "Nursing", "Brauchen Sie Hilfe beim Aufstehen?", "Do you need help getting up?"],
  ["Schmerz", "der", "Schmerzen", "noun", "Pain", "A1", "Nursing", "Haben Sie heute starke Schmerzen?", "Are you having severe pain today?"],
  ["Name", "der", "Namen", "noun", "Name", "A1", "General", "Bitte schreiben Sie Ihren Namen hierhin.", "Please write your name here."],
  ["Stadt", "die", "Städte", "noun", "City", "A1", "Daily Life", "München ist eine große Stadt in Bayern.", "Munich is a large city in Bavaria."],
  ["Freund", "der", "Freunde", "noun", "Friend", "A1", "Daily Life", "Mein Freund besucht mich am Wochenende.", "My friend is visiting me on the weekend."],
  ["Familie", "die", "Familien", "noun", "Family", "A1", "Daily Life", "Meine Familie wohnt noch in meiner Heimat.", "My family still lives in my home country."],
  ["Geld", "das", null, "noun", "Money", "A1", "Daily Life", "Ich habe leider nicht genug Geld dabei.", "Unfortunately I do not have enough money with me."],
  ["Arbeit", "die", "Arbeiten", "noun", "Work", "A1", "Work", "Die Arbeit im Team macht mir Spaß.", "Working in the team is enjoyable for me."],
  ["lernen", null, null, "verb", "to learn", "A1", "Exam", "Wir lernen jeden Abend neue Wörter.", "We learn new words every evening."],
  ["sprechen", null, null, "verb", "to speak", "A1", "General", "Bitte sprechen Sie etwas langsamer.", "Please speak a little more slowly."],
  ["verstehen", null, null, "verb", "to understand", "A1", "General", "Ich verstehe diese Frage sehr gut.", "I understand this question very well."],
  ["helfen", null, null, "verb", "to help", "A1", "Nursing", "Kann ich Ihnen schnell helfen?", "Can I help you quickly?"],
  ["kaufen", null, null, "verb", "to buy", "A1", "Daily Life", "Wir kaufen frisches Obst auf dem Markt.", "We buy fresh fruit at the market."],
  ["warten", null, null, "verb", "to wait", "A1", "Daily Life", "Wir warten vor dem Eingang auf dich.", "We are waiting for you in front of the entrance."],
  ["ruhig", null, null, "adjective", "quiet", "A1", "Daily Life", "Auf der Station ist es nachts sehr ruhig.", "It is very quiet on the ward at night."],
  ["wichtig", null, null, "adjective", "important", "A1", "Exam", "Eine gute Vorbereitung ist sehr wichtig.", "Good preparation is very important."],
  ["schnell", null, null, "adjective", "fast", "A1", "General", "Bitte bringen Sie mir schnell ein Tuch.", "Please bring me a cloth quickly."],
  ["gesund", null, null, "adjective", "healthy", "A1", "Nursing", "Gesundes Essen gibt uns neue Kraft.", "Healthy food gives us new strength."],
  ["freundlich", null, null, "adjective", "friendly", "A1", "Work", "Alle Kolleginnen sind sehr freundlich.", "All colleagues are very friendly."],

  // ================= A2 (44 words) =================
  ["Termin", "der", "Termine", "noun", "Appointment", "A2", "Work", "Ich habe morgen einen Termin beim Amt.", "I have an appointment at the office tomorrow."],
  ["Krankenhaus", "das", "Krankenhäuser", "noun", "Hospital", "A2", "Nursing", "Sie arbeitet als Pflegerin im Krankenhaus.", "She works as a nurse in the hospital."],
  ["Apotheke", "die", "Apotheken", "noun", "Pharmacy", "A2", "Nursing", "Die Medikamente holen wir in der Apotheke.", "We pick up the medication at the pharmacy."],
  ["Rezept", "das", "Rezepte", "noun", "Prescription", "A2", "Nursing", "Für diese Tabletten brauchen Sie ein Rezept.", "You need a prescription for these tablets."],
  ["Fieber", "das", null, "noun", "Fever", "A2", "Nursing", "Der Junge hat seit gestern leichtes Fieber.", "The boy has had a slight fever since yesterday."],
  ["Erkältung", "die", "Erkältungen", "noun", "Cold illness", "A2", "Nursing", "Bei einer Erkältung hilft viel warmer Tee.", "Warm tea helps a lot with a cold."],
  ["Urlaub", "der", "Urlaube", "noun", "Vacation", "A2", "Work", "Im August nehme ich zwei Wochen Urlaub.", "In August I am taking two weeks of vacation."],
  ["Rechnung", "die", "Rechnungen", "noun", "Invoice", "A2", "Work", "Die Rechnung wurde gestern überwiesen.", "The invoice was transferred yesterday."],
  ["Wetter", "das", null, "noun", "Weather", "A2", "Daily Life", "Bei gutem Wetter gehen wir spazieren.", "In good weather we go for a walk."],
  ["Geschenk", "das", "Geschenke", "noun", "Gift", "A2", "Daily Life", "Danke für das schöne Geschenk!", "Thank you for the lovely gift!"],
  ["Nachricht", "die", "Nachrichten", "noun", "Message", "A2", "Daily Life", "Hast du meine Nachricht schon gelesen?", "Have you read my message yet?"],
  ["Prüfung", "die", "Prüfungen", "noun", "Exam", "A2", "Exam", "Die mündliche Prüfung dauert fünfzehn Minuten.", "The oral exam lasts fifteen minutes."],
  ["Aufgabe", "die", "Aufgaben", "noun", "Task", "A2", "Exam", "Bitte lesen Sie die Aufgabe zweimal durch.", "Please read through the task twice."],
  ["Beispiel", "das", "Beispiele", "noun", "Example", "A2", "Exam", "Nennen Sie bitte ein konkretes Beispiel.", "Please give a concrete example."],
  ["Antwort", "die", "Antworten", "noun", "Answer", "A2", "Exam", "Schreiben Sie Ihre Antwort auf den Bogen.", "Write your answer on the sheet."],
  ["Küche", "die", "Küchen", "noun", "Kitchen", "A2", "Daily Life", "In der Küche steht ein großer Kühlschrank.", "There is a large fridge in the kitchen."],
  ["Nachbar", "der", "Nachbarn", "noun", "Neighbor", "A2", "Daily Life", "Unser Nachbar gießt im Sommer die Blumen.", "Our neighbor waters the flowers in summer."],
  ["Gepäck", "das", null, "noun", "Luggage", "A2", "Daily Life", "Stellen Sie Ihr Gepäck bitte in die Ablage.", "Please place your luggage on the rack."],
  ["Fahrkarte", "die", "Fahrkarten", "noun", "Ticket", "A2", "Daily Life", "Vergessen Sie Ihre Fahrkarte beim Einsteigen nicht.", "Do not forget your ticket when boarding."],
  ["Haltestelle", "die", "Haltestellen", "noun", "Transit stop", "A2", "Daily Life", "Die nächste Haltestelle ist direkt am Rathaus.", "The next stop is right by the town hall."],
  ["Beruf", "der", "Berufe", "noun", "Profession", "A2", "Work", "Welchen Beruf möchten Sie gern erlernen?", "Which profession would you like to learn?"],
  ["Kollege", "der", "Kollegen", "noun", "Colleague", "A2", "Work", "Mein Kollege übernimmt heute die Spätschicht.", "My colleague is taking the late shift today."],
  ["Chef", "der", "Chefs", "noun", "Boss", "A2", "Work", "Unser Chef lobt die zuverlässige Arbeit.", "Our boss praises reliable work."],
  ["Kleidung", "die", null, "noun", "Clothing", "A2", "Daily Life", "Im Winter braucht man warme Kleidung.", "In winter one needs warm clothing."],
  ["Kleingeld", "das", null, "noun", "Small change", "A2", "Daily Life", "Haben Sie zufällig etwas Kleingeld?", "Do you happen to have some small change?"],
  ["einladen", null, null, "verb", "to invite", "A2", "Daily Life", "Ich möchte dich herzlich zum Essen einladen.", "I would like to warmly invite you to dinner."],
  ["erklären", null, null, "verb", "to explain", "A2", "Exam", "Können Sie das Wort noch einmal erklären?", "Can you explain the word once more?"],
  ["vergessen", null, null, "verb", "to forget", "A2", "General", "Bitte vergessen Sie Ihren Ausweis nicht.", "Please do not forget your ID card."],
  ["anrufen", null, null, "verb", "to call", "A2", "Daily Life", "Ich rufe Sie morgen Vormittag zurück.", "I will call you back tomorrow morning."],
  ["umziehen", null, null, "verb", "to move house", "A2", "Daily Life", "Nächsten Monat ziehen wir in ein größeres Haus.", "Next month we are moving into a bigger house."],
  ["unterschreiben", null, null, "verb", "to sign", "A2", "Work", "Bitte unterschreiben Sie ganz unten rechts.", "Please sign at the very bottom right."],
  ["ausfüllen", null, null, "verb", "to fill out", "A2", "Exam", "Füllen Sie das Formular bitte mit Kugelschreiber aus.", "Please fill out the form with a ballpoint pen."],
  ["empfehlen", null, null, "verb", "to recommend", "A2", "General", "Welches Restaurant können Sie hier empfehlen?", "Which restaurant can you recommend here?"],
  ["besuchen", null, null, "verb", "to visit", "A2", "Daily Life", "Am Sonntag besuchen wir unsere Großeltern.", "On Sunday we are visiting our grandparents."],
  ["pünktlich", null, null, "adjective", "punctual", "A2", "Work", "Der Dienst beginnt pünktlich um sechs Uhr.", "The shift begins punctually at six o'clock."],
  ["müde", null, null, "adjective", "tired", "A2", "Daily Life", "Nach der Nachtschicht bin ich immer müde.", "After the night shift I am always tired."],
  ["teuer", null, null, "adjective", "expensive", "A2", "Daily Life", "Die Mieten im Zentrum sind ziemlich teuer.", "Rents in the city center are quite expensive."],
  ["billig", null, null, "adjective", "cheap", "A2", "Daily Life", "Auf dem Flohmarkt war das Fahrrad sehr billig.", "At the flea market the bicycle was very cheap."],
  ["gemütlich", null, null, "adjective", "cozy", "A2", "Daily Life", "Das kleine Café an der Ecke ist sehr gemütlich.", "The little cafe on the corner is very cozy."],
  ["vorsichtig", null, null, "adjective", "careful", "A2", "Nursing", "Heben Sie den Patienten bitte sehr vorsichtig.", "Please lift the patient very carefully."],
  ["sauber", null, null, "adjective", "clean", "A2", "Nursing", "Alle Instrumente müssen absolut sauber sein.", "All instruments must be completely clean."],
  ["schwierig", null, null, "adjective", "difficult", "A2", "Exam", "Der Hörteil war heute ein bisschen schwierig.", "The listening section was a bit difficult today."],
  ["bequem", null, null, "adjective", "comfortable", "A2", "Daily Life", "Für die Arbeit brauche ich bequeme Schuhe.", "For work I need comfortable shoes."],
  ["zufrieden", null, null, "adjective", "satisfied", "A2", "Work", "Die Bewohner sind mit dem Pflegeheim zufrieden.", "The residents are satisfied with the care home."],

  // ================= B1 (44 words) =================
  ["Ausbildung", "die", "Ausbildungen", "noun", "Apprenticeship", "B1", "Work", "Er macht eine dreijährige Ausbildung in der Pflege.", "He is doing a three-year nursing apprenticeship."],
  ["Vertrag", "der", "Verträge", "noun", "Contract", "B1", "Work", "Lesen Sie den Arbeitsvertrag vor der Unterschrift.", "Read the employment contract before signing."],
  ["Erfahrung", "die", "Erfahrungen", "noun", "Experience", "B1", "Work", "Sie hat viel Erfahrung auf der Intensivstation.", "She has a lot of experience in the ICU."],
  ["Bewerbung", "die", "Bewerbungen", "noun", "Job application", "B1", "Work", "Meine Bewerbung habe ich gestern abgeschickt.", "I sent off my job application yesterday."],
  ["Gehalt", "das", "Gehälter", "noun", "Salary", "B1", "Work", "Das Gehalt wird immer am Monatsende gezahlt.", "The salary is always paid at the end of the month."],
  ["Schichtdienst", "der", null, "noun", "Shift work", "B1", "Nursing", "Im Schichtdienst wechseln sich Früh- und Spätdienst ab.", "In shift work early and late shifts alternate."],
  ["Blutdruck", "der", null, "noun", "Blood pressure", "B1", "Nursing", "Wir messen jeden Morgen zuerst den Blutdruck.", "Every morning we measure the blood pressure first."],
  ["Spritze", "die", "Spritzen", "noun", "Injection", "B1", "Nursing", "Die Schwester bereitet die Spritze sorgfältig vor.", "The nurse prepares the injection carefully."],
  ["Verband", "der", "Verbände", "noun", "Bandage", "B1", "Nursing", "Der Verband am linken Arm muss erneuert werden.", "The bandage on the left arm needs to be replaced."],
  ["Untersuchung", "die", "Untersuchungen", "noun", "Examination", "B1", "Nursing", "Die Untersuchung beim Facharzt dauert zwanzig Minuten.", "The specialist examination lasts twenty minutes."],
  ["Entscheidung", "die", "Entscheidungen", "noun", "Decision", "B1", "General", "Das war eine wichtige Entscheidung für meine Zukunft.", "That was an important decision for my future."],
  ["Meinung", "die", "Meinungen", "noun", "Opinion", "B1", "Exam", "Meiner Meinung nach sollte man mehr Sport treiben.", "In my opinion one should do more sports."],
  ["Vorschlag", "der", "Vorschläge", "noun", "Suggestion", "B1", "Exam", "Dein Vorschlag klingt wirklich sehr vernünftig.", "Your suggestion sounds really very sensible."],
  ["Erfolg", "der", "Erfolge", "noun", "Success", "B1", "Exam", "Ich wünsche Ihnen viel Erfolg bei der Prüfung!", "I wish you much success in the exam!"],
  ["Ergebnis", "das", "Ergebnisse", "noun", "Result", "B1", "Exam", "Das Ergebnis der B1-Prüfung kommt per Post.", "The result of the B1 exam arrives by mail."],
  ["Gelegenheit", "die", "Gelegenheiten", "noun", "Opportunity", "B1", "General", "Ich nutze jede Gelegenheit zum Deutschsprechen.", "I use every opportunity to speak German."],
  ["Lösung", "die", "Lösungen", "noun", "Solution", "B1", "General", "Gemeinsam finden wir sicher eine gute Lösung.", "Together we will surely find a good solution."],
  ["Versicherung", "die", "Versicherungen", "noun", "Insurance", "B1", "Daily Life", "Jeder braucht in Deutschland eine Krankenversicherung.", "Everyone in Germany needs health insurance."],
  ["Miete", "die", "Mieten", "noun", "Rent", "B1", "Daily Life", "In der Miete sind Heizung und Wasser enthalten.", "Heating and water are included in the rent."],
  ["Nachbarschaft", "die", null, "noun", "Neighborhood", "B1", "Daily Life", "Wir wohnen in einer ruhigen Nachbarschaft.", "We live in a quiet neighborhood."],
  ["Umwelt", "die", null, "noun", "Environment", "B1", "Exam", "Fahrradfahren schont die Umwelt und spart Geld.", "Cycling protects the environment and saves money."],
  ["Ernährung", "die", null, "noun", "Nutrition", "B1", "Nursing", "Auf eine gesunde Ernährung sollte man täglich achten.", "One should pay attention to healthy nutrition daily."],
  ["Gewicht", "das", "Gewichte", "noun", "Weight", "B1", "Nursing", "Das Gewicht des Patienten wird wöchentlich notiert.", "The patient's weight is noted weekly."],
  ["Atmung", "die", null, "noun", "Breathing", "B1", "Nursing", "Nach der Behandlung war die Atmung deutlich ruhiger.", "After the treatment breathing was noticeably calmer."],
  ["Notfall", "der", "Notfälle", "noun", "Emergency", "B1", "Nursing", "Im Notfall drücken Sie bitte sofort die rote Taste.", "In an emergency please press the red button immediately."],
  ["bewerben", null, null, "verb", "to apply", "B1", "Work", "Ich möchte mich um die Stelle im Klinikum bewerben.", "I would like to apply for the position at the hospital."],
  ["vereinbaren", null, null, "verb", "to arrange", "B1", "Work", "Lassen Sie uns einen festen Gesprächstermin vereinbaren.", "Let us arrange a fixed meeting appointment."],
  ["beschweren", null, null, "verb", "to complain", "B1", "Daily Life", "Der Gast hat sich über den Lärm beschwert.", "The guest complained about the noise."],
  ["beobachten", null, null, "verb", "to observe", "B1", "Nursing", "Wir müssen den Patienten nach der OP genau beobachten.", "We must observe the patient closely after surgery."],
  ["pflegen", null, null, "verb", "to care for", "B1", "Nursing", "Mit Geduld pflegen wir ältere Menschen zu Hause.", "With patience we care for elderly people at home."],
  ["betreuen", null, null, "verb", "to look after", "B1", "Nursing", "Jede Pflegekraft betreut fünf Zimmer auf der Station.", "Each caregiver looks after five rooms on the ward."],
  ["verbessern", null, null, "verb", "to improve", "B1", "Exam", "Durch tägliches Hören verbesserst du dein Sprachgefühl.", "Through daily listening you improve your language intuition."],
  ["vergleichen", null, null, "verb", "to compare", "B1", "Exam", "Vergleichen Sie die beiden Angebote sorgfältig.", "Compare the two offers carefully."],
  ["unterstützen", null, null, "verb", "to support", "B1", "Work", "Unser Team unterstützt neue Mitarbeiter gern.", "Our team gladly supports new employees."],
  ["vermeiden", null, null, "verb", "to avoid", "B1", "General", "Flüchtigkeitsfehler lassen sich durch Kontrolle vermeiden.", "Careless mistakes can be avoided by checking."],
  ["zuverlässig", null, null, "adjective", "reliable", "B1", "Work", "Für diesen Beruf muss man pünktlich und zuverlässig sein.", "For this job one must be punctual and reliable."],
  ["geduldig", null, null, "adjective", "patient", "B1", "Nursing", "Im Umgang mit Kindern bleibt sie immer geduldig.", "When dealing with children she always remains patient."],
  ["selbstständig", null, null, "adjective", "independent", "B1", "Work", "Nach der Einarbeitung arbeiten Sie völlig selbstständig.", "After onboarding you work completely independently."],
  ["notwendig", null, null, "adjective", "necessary", "B1", "General", "Ein Sprachzertifikat ist für die Anerkennung notwendig.", "A language certificate is necessary for recognition."],
  ["regelmäßig", null, null, "adjective", "regular", "B1", "Nursing", "Nehmen Sie die Tropfen bitte regelmäßig vor dem Essen.", "Please take the drops regularly before meals."],
  ["deutlich", null, null, "adjective", "clear", "B1", "Exam", "Sprechen Sie am Telefon bitte laut und deutlich.", "Please speak loudly and clearly on the phone."],
  ["angenehm", null, null, "adjective", "pleasant", "B1", "General", "Ich wünsche Ihnen eine angenehme Heimreise.", "I wish you a pleasant journey home."],
  ["aufmerksam", null, null, "adjective", "attentive", "B1", "Nursing", "Aufmerksame Zuhörer merken sofort jede Veränderung.", "Attentive listeners notice every change immediately."],
  ["flexibel", null, null, "adjective", "flexible", "B1", "Work", "Unsere Dienstpläne bleiben für Eltern flexibel.", "Our duty rosters remain flexible for parents."],

  // ================= B2 (40 words) =================
  ["Verantwortung", "die", "Verantwortungen", "noun", "Responsibility", "B2", "Work", "In der Pflege trägt man große Verantwortung für Menschen.", "In nursing one carries great responsibility for people."],
  ["Anerkennung", "die", "Anerkennungen", "noun", "Recognition", "B2", "Work", "Die Anerkennung ausländischer Abschlüsse dauert einige Monate.", "Recognition of foreign degrees takes a few months."],
  ["Voraussetzung", "die", "Voraussetzungen", "noun", "Requirement", "B2", "Exam", "B2-Kenntnisse sind Voraussetzung für die Berufserlaubnis.", "B2 skills are a requirement for the work permit."],
  ["Übergabe", "die", "Übergaben", "noun", "Shift handover", "B2", "Nursing", "Bei der Übergabe besprechen wir alle wichtigen Werte.", "During shift handover we discuss all important values."],
  ["Diagnose", "die", "Diagnosen", "noun", "Diagnosis", "B2", "Nursing", "Die genaue Diagnose steht nach dem Laborbericht fest.", "The exact diagnosis is confirmed after the lab report."],
  ["Wirkstoff", "der", "Wirkstoffe", "noun", "Active ingredient", "B2", "Nursing", "Prüfen Sie vor der Gabe den Wirkstoff des Präparats.", "Check the active ingredient of the preparation before giving it."],
  ["Nebenwirkung", "die", "Nebenwirkungen", "noun", "Side effect", "B2", "Nursing", "Übelkeit ist eine mögliche Nebenwirkung dieses Mittels.", "Nausea is a possible side effect of this medication."],
  ["Behandlung", "die", "Behandlungen", "noun", "Treatment", "B2", "Nursing", "Die ambulante Behandlung zeigt bereits erste Erfolge.", "The outpatient treatment is already showing initial success."],
  ["Genehmigung", "die", "Genehmigungen", "noun", "Permit", "B2", "Work", "Ohne behördliche Genehmigung darf die Praxis nicht öffnen.", "Without official approval the practice may not open."],
  ["Stellungnahme", "die", "Stellungnahmen", "noun", "Statement", "B2", "Exam", "Verfassen Sie eine sachliche Stellungnahme zum Thema.", "Write an objective statement on the topic."],
  ["Zusammenhang", "der", "Zusammenhänge", "noun", "Context", "B2", "Exam", "In diesem Zusammenhang ist ein Punkt besonders wichtig.", "In this context one point is particularly important."],
  ["Fortschritt", "der", "Fortschritte", "noun", "Progress", "B2", "Exam", "Ihre sprachlichen Fortschritte fallen sofort positiv auf.", "Your language progress stands out positively right away."],
  ["Herausforderung", "die", "Herausforderungen", "noun", "Challenge", "B2", "Work", "Der Fachkräftemangel bleibt eine große Herausforderung.", "The skilled labor shortage remains a major challenge."],
  ["Maßnahme", "die", "Maßnahmen", "noun", "Measure", "B2", "Nursing", "Hygienische Maßnahmen schützen vor Infektionen.", "Hygiene measures protect against infections."],
  ["Nachfrage", "die", "Nachfragen", "noun", "Demand", "B2", "Work", "Die Nachfrage nach qualifiziertem Personal steigt weiter.", "Demand for qualified staff continues to rise."],
  ["Zuständigkeit", "die", "Zuständigkeiten", "noun", "Jurisdiction", "B2", "Work", "Klären wir zuerst die genaue Zuständigkeit im Team.", "Let us first clarify exact responsibility within the team."],
  ["Genesung", "die", null, "noun", "Recovery", "B2", "Nursing", "Wir wünschen Ihnen eine schnelle und vollständige Genesung.", "We wish you a swift and complete recovery."],
  ["Bewusstsein", "das", null, "noun", "Consciousness", "B2", "Nursing", "Der Verunglückte verlor kurzzeitig das Bewusstsein.", "The injured person briefly lost consciousness."],
  ["Dokumentation", "die", "Dokumentationen", "noun", "Documentation", "B2", "Nursing", "Eine lückenlose Dokumentation schützt Team und Patienten.", "Seamless documentation protects both team and patients."],
  ["Konflikt", "der", "Konflikte", "noun", "Conflict", "B2", "Work", "Offene Gespräche lösen Konflikte oft schneller.", "Open conversations often resolve conflicts faster."],
  ["beurteilen", null, null, "verb", "to assess", "B2", "Nursing", "Wie beurteilen Sie den aktuellen Zustand des Bewohners?", "How do you assess the resident's current condition?"],
  ["gewährleisten", null, null, "verb", "to ensure", "B2", "Nursing", "Qualitätsstandards gewährleisten eine sichere Versorgung.", "Quality standards ensure safe care."],
  ["berücksichtigen", null, null, "verb", "to consider", "B2", "Exam", "Bitte berücksichtigen Sie alle drei Leitpunkte im Brief.", "Please consider all three bullet points in the letter."],
  ["überzeugen", null, null, "verb", "to convince", "B2", "Exam", "Mit klaren Argumenten konnten wir den Vorstand überzeugen.", "With clear arguments we were able to convince the board."],
  ["verweigern", null, null, "verb", "to refuse", "B2", "Nursing", "Der Patient darf jede invasive Maßnahme verweigern.", "The patient may refuse any invasive measure."],
  ["widersprechen", null, null, "verb", "to contradict", "B2", "Exam", "Diese Aussage widerspricht den Daten in der Grafik.", "This statement contradicts the data in the chart."],
  ["beschleunigen", null, null, "verb", "to speed up", "B2", "Work", "Digitale Akten beschleunigen die Abläufe im Haus.", "Digital files speed up workflows in the facility."],
  ["nachweisen", null, null, "verb", "to prove", "B2", "Work", "Die Fortbildung müssen Sie mit einem Zeugnis nachweisen.", "You must prove the training with a certificate."],
  ["vereinfachen", null, null, "verb", "to simplify", "B2", "Work", "Neue Checklisten vereinfachen die tägliche Routine.", "New checklists simplify the daily routine."],
  ["umsetzen", null, null, "verb", "to implement", "B2", "Work", "Wir möchten den neuen Hygieneplan ab Montag umsetzen.", "We would like to implement the new hygiene plan from Monday."],
  ["sorgfältig", null, null, "adjective", "thorough", "B2", "Nursing", "Dosieren Sie das Medikament bitte äußerst sorgfältig.", "Please dose the medication extremely carefully."],
  ["verbindlich", null, null, "adjective", "binding", "B2", "Work", "Diese Zusage gilt ab sofort als verbindlich.", "This commitment applies as binding immediately."],
  ["umfassend", null, null, "adjective", "comprehensive", "B2", "Exam", "Der Artikel bietet einen umfassenden Überblick zum Thema.", "The article offers a comprehensive overview of the topic."],
  ["sachlich", null, null, "adjective", "objective", "B2", "Exam", "Formulieren Sie Ihre Kritik höflich und sachlich.", "Formulate your criticism politely and objectively."],
  ["belastbar", null, null, "adjective", "resilient", "B2", "Work", "Auch in stressigen Situationen bleibt sie ruhig und belastbar.", "Even in stressful situations she stays calm and resilient."],
  ["auffällig", null, null, "adjective", "noticeable", "B2", "Nursing", "Melden Sie auffällige Laborwerte sofort dem Dienstarzt.", "Report noticeable lab values to the on-duty doctor immediately."],
  ["angemessen", null, null, "adjective", "appropriate", "B2", "Exam", "Wählen Sie eine angemessene Anrede für das Schreiben.", "Choose an appropriate salutation for the letter."],
  ["unverzichtbar", null, null, "adjective", "indispensable", "B2", "Work", "Gegenseitiges Vertrauen ist in der Teamarbeit unverzichtbar.", "Mutual trust is indispensable in teamwork."],
  ["nachvollziehbar", null, null, "adjective", "comprehensible", "B2", "Exam", "Ihre Begründung ist für alle Beteiligten nachvollziehbar.", "Your reasoning is comprehensible for everyone involved."],
  ["wirksam", null, null, "adjective", "effective", "B2", "Nursing", "Welche Therapie hat sich als besonders wirksam erwiesen?", "Which therapy proved to be particularly effective?"],
];

const CURATED_WORDS: CuratedWordEntry[] = RAW_CURATED_WORDS.map(
  ([
    word,
    article,
    plural,
    partOfSpeech,
    english,
    level,
    category,
    exampleDe,
    exampleEn,
  ]) => ({
    word,
    article,
    plural,
    partOfSpeech,
    english,
    level,
    category,
    exampleDe,
    exampleEn,
    source: "curated",
  })
);

async function seedDictionaryWords() {
  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set in environment or frontend/.env.local");
  }

  await mongoose.connect(uri, { bufferCommands: false });
  try {
    const existingDocs = await Word.find().select("word").lean();
    const existingSet = new Set(
      existingDocs.map((d) => String(d.word || "").trim().toLowerCase())
    );

    const toInsert = CURATED_WORDS.filter(
      (item) => !existingSet.has(item.word.trim().toLowerCase())
    );

    let inserted = 0;
    let skipped = CURATED_WORDS.length - toInsert.length;

    if (toInsert.length > 0) {
      try {
        const res = await Word.insertMany(toInsert, { ordered: false });
        inserted = res.length;
      } catch (err: unknown) {
        const bulkErr = err as {
          insertedDocs?: unknown[];
          writeErrors?: unknown[];
        };
        const ok = Array.isArray(bulkErr.insertedDocs)
          ? bulkErr.insertedDocs.length
          : 0;
        const fail = Array.isArray(bulkErr.writeErrors)
          ? bulkErr.writeErrors.length
          : toInsert.length - ok;
        inserted = ok;
        skipped += fail;
      }
    }

    const total = await Word.countDocuments();
    console.log(
      `Curated seed total: ${CURATED_WORDS.length} | Inserted: ${inserted} | Skipped existing: ${skipped} | Total in Word DB: ${total}`
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedDictionaryWords().catch((err) => {
  console.error("Dictionary seed error:", err);
  process.exit(1);
});
