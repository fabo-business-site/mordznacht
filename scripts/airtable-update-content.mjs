#!/usr/bin/env node
/**
 * Content-Update-Skript: Befüllt bestehende Airtable-Records mit realen
 * Inhalten aus der bestehenden WordPress-Site mordznacht.ch.
 *
 * Quelle: https://mordznacht.ch (gescraped April 2026)
 *
 * Idempotent: findet Records über Slug/Name/Key und PATCHt sie — legt neue
 * Records an wenn nötig (Team_Mitglieder, News, zusätzliche Restaurants).
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envText = readFileSync(resolve(__dirname, '..', '.env.local'), 'utf8')
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const API_KEY = process.env.AIRTABLE_API_KEY
const BASE_ID = process.env.AIRTABLE_BASE_ID

async function api(method, path, body) {
  const res = await fetch(`https://api.airtable.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json)}`)
  return json
}

async function listAll(table, params = {}) {
  const out = []
  let offset
  do {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) qs.set(k, v)
    if (offset) qs.set('offset', offset)
    const data = await api('GET', `/v0/${BASE_ID}/${encodeURIComponent(table)}?${qs.toString()}`)
    out.push(...data.records)
    offset = data.offset
  } while (offset)
  return out
}

async function patchRecord(table, id, fields) {
  return api('PATCH', `/v0/${BASE_ID}/${encodeURIComponent(table)}/${id}`, { fields })
}

async function createRecord(table, fields) {
  return api('POST', `/v0/${BASE_ID}/${encodeURIComponent(table)}`, {
    records: [{ fields }],
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 1) STUECKE — Beschreibungen aus mordznacht.ch
// ─────────────────────────────────────────────────────────────────────────────

const STUECK_UPDATES = {
  'alphuette-des-wahnsinns': {
    Kurzbeschreibung:
      'In einer abgelegenen, eingeschneiten Alphütte betreibt der selbsternannte Doktor Albin eine illegale „Heilanstalt". Als Krankenschwester Anna tot im Stall gefunden wird, verschwimmen Wahrheit, Schuld und Verantwortung.',
    Beschreibung:
      '<p>Die Handlung spielt in einer abgelegenen, eingeschneiten Alphütte, wo ein selbsternannter Doktor namens Albin eine illegale „Heilanstalt" betreibt. Die Bewohner sind zwei Patient:innen — Bella und Leo/Léane — mit psychischen Problemen sowie Krankenschwester Anna, die unter Schuldgefühlen leidet.</p><p>Die Situation eskaliert durch Isolation und gegenseitiges Misstrauen. Nach Annas Tod im Stall werden alle zu Verdächtigen. Eine mysteriöse Wanderin namens Eva erscheint — angeblich Annas Doppelgängerin — und verstärkt die Verwirrung erheblich.</p><p>In Verhören, gegenseitigen Anschuldigungen und Wahnfantasien verschwimmen Wahrheit, Schuld und Verantwortung — bis zum Ende bleibt ungeklärt, was tatsächlich geschah.</p>',
  },
  'von-blindem-adel-und-scharfen-zungen': {
    Kurzbeschreibung:
      'In den 1920er-Jahren fährt ein Zug nach Mailand. An Bord: die ermordete Marie Lüthi, der Hobby-Detektiv Karl Koller, die blinde Erna von Liechtensteig und die zeitreisende Influencerin Chayenne Chantal Cherry Krautwurm.',
    Beschreibung:
      '<p>Die Geschichte spielt in den 1920er-Jahren an Bord eines Zuges, der nach Mailand fährt. Eine junge Frau namens Marie Lüthi wird während der Reise brutal ermordet — und doch leugnet jeder Mitreisende jede Beteiligung.</p><p>Unter den Reisenden: Karl Koller, ein begeisterter Hobby-Detektiv, der keine einzige Krimi-Hörspielfolge verpasst hat und versucht, den Mord aufzuklären. Beobachtet wird er von Erna von Liechtensteig, einer wohlhabenden blinden Dame.</p><p>Dazu gesellen sich Johanna Burri, eine Zugbegleiterin, die ihren neuen Job halten will, und Chayenne Chantal Cherry Krautwurm, eine zeitreisende Influencerin, die sich mehr für Taylor Swift als für die Mordermittlung interessiert.</p><p>So unterschiedlich die Passagiere auch sind — eines haben sie gemeinsam: Sie kannten Marie Lüthi alle, sie fahren alle nach Mailand, und sie haben alle Hunger.</p>',
  },
  'wer-zu-viel-nascht': {
    Kurzbeschreibung:
      'Schokoladenfabrikant Friedrich Klemens lädt zur Vernissage in sein eigenes Hotel — doch er wird seit Jahren von der Mafia gesucht. Undercover-Agentin Josephine soll ihn überführen.',
    Beschreibung:
      '<p>Im Zentrum steht Friedrich Klemens, ein Schokoladenfabrikant, der eine Vernissage zur Schokoladenverkostung in seinem eigenen Hotel veranstaltet. Was die meisten Gäste nicht wissen: Er wird seit Jahren von der Mafia gesucht — was für Komplikationen am Abend sorgt.</p><p>Josephine, eine Undercover-Agentin, hat den Auftrag, ihn zu enttarnen. Sie arbeitet mit ihrem Kollegen Luc/Lucy daran, Klemens zu überführen, der unter Drogenschmuggel-Verdacht steht, aber bisher jeder Strafverfolgung entkommen ist. Emilie, eine Hotel-Angestellte, ahnt nichts von den illegalen Machenschaften ihres Chefs.</p><p>Intrigen, Liebesgeschichten, Mord und Totschlag verweben sich zu einem dichten Abend. Das Besondere an dieser Produktion: Das Publikum stimmt am Ende selbst ab, wer der Mörder ist — so kann jeder Abend anders enden.</p>',
  },
  'mord-auf-dem-kreuzfahrtschiff': {
    Kurzbeschreibung:
      'James und Noemie sind ein Ehepaar, das eine Kreuzfahrt gebucht hat, um seine Beziehungsprobleme zu lösen. Doch an Bord passieren James einige unangenehme Dinge — und am Ende liegt er tot da.',
    Beschreibung:
      '<p>Das Stück dreht sich um James und Noemie, ein Ehepaar, das eine Kreuzfahrt unternimmt, um seine Beziehungsprobleme zu lösen. An Bord allerdings passieren James einige unangenehme Dinge.</p><p>Warum weicht die Schiffs-Sängerin James aus? Welche Verbindung hat er zu einer Darstellerin aus dem Erwachsenenfilm-Bereich? Und vor allem: Wer ermordet James?</p><p>Verdächtig machen sich mehrere — der Kapitän ebenso wie James\' Frau Noemie, die aus Eifersucht oder Rache handeln könnte. Das Publikum erlebt eine spannende, intrigenreiche und lustige Reise auf unserem Kreuzfahrtschiff — und entscheidet am Schluss selbst, wer der Täter war.</p>',
  },
  'die-saga-der-roten-hexen-und-schwarzen-magiern': {
    Kurzbeschreibung:
      'Rot und Schwarz stehen seit Ewigkeiten im Kampf. Eine Prophezeiung verlangt Mord, eine verbotene Liebe entflammt zwischen den Fronten — und das Publikum entscheidet am Ende des dritten Aktes, wer der Mörder ist.',
    Beschreibung:
      '<p>Rot und Schwarz steht für zwei Mächte, die sich seit Ewigkeit bekämpfen. Die schwarzen Magier und Magierinnen wollen über die Welt und die Menschheit herrschen, und die roten Hexen versuchen, dies zu verhindern.</p><p>Eines Tages trifft die mächtige schwarze Magierin Valeria auf eine Prophezeiung, die besagt, dass sie Aelia, eine rote Hexe, umbringen soll. Valeria ist aber nicht die Einzige, die so eine Prophezeiung bekommen hat — auch die anderen Protagonisten des Stückes haben so eine Botschaft erhalten, und jede und jeder muss den anderen umbringen.</p><p>Währenddessen verlieben sich Aelia und Valentin, sie wollen heiraten — aber eine rote Hexe darf keinen schwarzen Magier heiraten. Werden sie trotzdem einen Weg finden, um glücklich zu sein?</p><p>Das Publikum darf sich auf einen fantasievollen Abend voller Geheimnisse, Enthüllungen, Spannungen, Liebe und Hass freuen. Selbstverständlich wird es auch einen Mord geben — und das Publikum darf diesmal am Ende des dritten Aktes entscheiden, wer der Mörder ist.</p>',
  },
  'in-der-drogerie-seifenblase': {
    Kurzbeschreibung:
      'Die Drogerie Seifenblase, 1980 gegründet, steht kurz vor dem Konkurs. Als Filialleiter Sören tot im Büro liegt, kommt Inspektor Klaus Dötzl zufällig vorbei — und das Publikum stimmt am Ende des zweiten Aktes ab, wer der Mörder ist.',
    Beschreibung:
      '<p>Das Stück spielt in der Drogerie Seifenblase, einem 1980 gegründeten Familienbetrieb. Der Laden steht kurz vor dem Konkurs, und um 14:00 Uhr soll ein Vertreter der Drogeriekette „Blütenduft" erscheinen, um über eine Übernahme zu verhandeln.</p><p>Filialleiter Sören wird tot in seinem Büro aufgefunden — entdeckt vom Mitarbeiter Heinz. Inspektor Klaus Dötzl, der zufällig vor Ort ist, um ein Leckerli für seinen Hund Carmelo zu kaufen, beginnt mit den Ermittlungen.</p><p>Vier Verdächtige kristallisieren sich heraus: Mitarbeiter Heinz Bauer, Verkäuferin Caro Klug, Promoter Dieter Sauer und Detektivin Britta Pawlowski.</p><p>Das zentrale Merkmal dieses interaktiven Krimis: Am Ende des zweiten Aktes stimmt das Publikum darüber ab, welchen Verdächtigen es für den Mörder hält. „Der Verdächtige mit den meisten Stimmen wird zum Täter und erklärt anschliessend sein Motiv" — so endet jeder Abend potenziell anders.</p>',
  },
}

async function updateStuecke() {
  console.log('\n📖 Stücke aktualisieren…')
  const records = await listAll('Stuecke', { 'fields[]': 'Slug' })
  let updated = 0
  for (const r of records) {
    const slug = r.fields.Slug
    const update = STUECK_UPDATES[slug]
    if (!update) continue
    await patchRecord('Stuecke', r.id, update)
    console.log(`  ✓ ${slug}`)
    updated++
  }
  console.log(`  → ${updated}/${Object.keys(STUECK_UPDATES).length} Stücke aktualisiert`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 2) SCHAUSPIELER — Bios aus mordznacht.ch
// ─────────────────────────────────────────────────────────────────────────────

const SCHAUSPIELER_UPDATES = {
  'Rhyner|Sarina Santana': {
    Bio: '<p>Sarina begann ihre Theaterkarriere im Alter von 12 Jahren und verbindet diese Leidenschaft mit ihrer Tanzausbildung. Sie ist aktuell in den Mord\'Z\'Nacht-Produktionen „Mord auf dem Kreuzfahrtschiff" und „Die Saga der roten Hexen" (als Aelia) zu sehen.</p><p>An der Freilichtbühne Rüthi spielte sie Walburga in „Anna Göldi", die alte Erzählerin in „Schmugglerkönig" und Miss Harding in „Einer flog über das Kuckucksnest". Weitere Rollen: Walburga in „Rotkäppchen" und die Doppelrolle Sexy Bella/Jennifer in „Kumeedischmaus" (beide Andy Konrad), diverse Rollen in „Gestranded" (Theaterbox München), Judith in „Boeing Boeing" (ISSA Bühne München) sowie die „Mördernacht"-Tournee durch Bayern und Österreich.</p><p>Sarina ist zudem Autorin für Mord\'Z\'Nacht-Produktionen und Vorstandsmitglied von On Stage Theatre.</p>',
    RollenBeschreibung: 'Ensemble · Autorin · Vorstand',
  },
  'Kretz|Daniel': {
    Bio: '<p>Daniel Kretz hat den Grossteil seiner Laufbahn im professionellen Umgang mit Zahlen verbracht. Mitte 30 zog es ihn jedoch in eine andere Welt: 2023, mit 38 Jahren, gab er sein Theaterdebüt. Auf diesem Weg begegnete er Sarina Santana Rhyner und stiess zur Saison 2024 zum Mord\'Z\'Nacht-Team.</p><p>Daniel sieht das Theater als wertvollen Ausgleich zu seinem Berufsleben. Besonders schätzt er, wie sich seine Rolle über verschiedene Vorstellungen im Krimidinner-Format entwickelt. „Keine Vorstellung gleicht der anderen" — er liebt die Möglichkeit, zu improvisieren und sich auf der Bühne frei zu entfalten.</p>',
    RollenBeschreibung: 'Ensemble',
  },
  'Seebach|Noreen': {
    Bio: '<p>Noreen Seebach stand mit neun Jahren zum ersten Mal auf der Bühne und entwickelte eine Leidenschaft für das Theater, die sie über zehn Jahre durch verschiedene Disziplinen führte: Clownerie, Schwarzlichttheater und integratives Theater.</p><p>Nach ihrem Umzug in die Schweiz nahm sie die Schauspielerei wieder auf. Zuletzt stand sie drei Jahre lang am EMK in Sevelen auf der Bühne und wirkte in mehreren Krimidinner-Produktionen mit — unter anderem als Melanie in der Hauptrolle des Stücks „Bist du noch da".</p><p>Heute ist sie Ensemble- und Vorstandsmitglied bei Mord\'Z\'Nacht.</p>',
    RollenBeschreibung: 'Ensemble · Vorstand',
  },
  'Rhyner|Anita': {
    Bio: '<p>Anita Rhyner war ihr Leben lang kreativ unterwegs. Als Tanzlehrerin inszenierte sie verschiedene Musicals und verantwortete Choreografie, Organisation und Regie. Letztes Jahr hat sie erfolgreich einen Improvisations-Kurs abgeschlossen.</p><p>„Mit ihrer aufgeschlossenen Art fasziniert sie jeden." Bei Mord\'Z\'Nacht spielt sie eine wichtige organisatorische Rolle: Sie pflegt die Beziehungen zu den verschiedenen Restaurants und hilft dabei, neue Spielorte zu finden.</p><p>Dieses Jahr feiert sie ihr Schauspiel-Debüt im Ensemble — in der Rolle der Johanna Burri.</p>',
    RollenBeschreibung: 'Ensemble · Organisation · Vorstand',
  },
  'Paskarbies|Nils': {
    Bio: '<p>Nils Paskarbies hat eine dreijährige Schauspielausbildung in München absolviert und stand sowohl auf der Bühne als auch vor der Kamera — unter anderem in der Pasinger Fabrik, am Hoftheater München und im Einstein Kultur sowie in Produktionen für ARD und SAT.1.</p><p>Mit 1,95 Metern Körpergrösse bleibt er in jedem Ensemble unübersehbar.</p>',
    RollenBeschreibung: 'Ensemble',
  },
}

async function updateSchauspieler() {
  console.log('\n🎭 Schauspieler aktualisieren…')
  const records = await listAll('Schauspieler', { 'fields[]': 'Vorname', 'fields[1]': 'Nachname' })
  let updated = 0
  for (const r of records) {
    const key = `${r.fields.Nachname}|${r.fields.Vorname}`
    const update = SCHAUSPIELER_UPDATES[key]
    if (!update) continue
    await patchRecord('Schauspieler', r.id, update)
    console.log(`  ✓ ${r.fields.Vorname} ${r.fields.Nachname}`)
    updated++
  }
  console.log(`  → ${updated}/${Object.keys(SCHAUSPIELER_UPDATES).length} Schauspieler aktualisiert`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 3) RESTAURANTS — zusätzliche Partner anlegen
// ─────────────────────────────────────────────────────────────────────────────

const RESTAURANTS_ZUSATZ = [
  { Name: 'Alpin Royal', Aktiv: true },
  { Name: 'Hotel Rhy', Aktiv: true },
  { Name: 'Badhof', Aktiv: true },
]

async function ensureRestaurants() {
  console.log('\n🍽️  Restaurants ergänzen…')
  const records = await listAll('Restaurants', { 'fields[]': 'Name' })
  const existing = new Set(records.map((r) => r.fields.Name))
  let added = 0
  for (const r of RESTAURANTS_ZUSATZ) {
    if (existing.has(r.Name)) {
      console.log(`  ○ ${r.Name}: existiert`)
      continue
    }
    await createRecord('Restaurants', r)
    console.log(`  ✓ ${r.Name}: angelegt`)
    added++
  }
  console.log(`  → ${added} neue Restaurants angelegt`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 4) TEAM_MITGLIEDER — Autoren, Vorstand
// ─────────────────────────────────────────────────────────────────────────────

const TEAM_MITGLIEDER = [
  // Autoren
  {
    Vorname: 'Sarina Santana',
    Nachname: 'Rhyner',
    Funktion: 'Autorin · Ensemble · Vorstand',
    Kategorie: 'autor',
    Bio: '<p>Verantwortlich für den Inhalt zahlreicher Mord\'Z\'Nacht-Stücke und Gesicht vieler Produktionen. Sarina ist zudem Vorstandsmitglied von On Stage Theatre.</p>',
    Reihenfolge: 1,
    Aktiv: true,
  },
  {
    Vorname: 'Martina',
    Nachname: 'Sedlmeier',
    Funktion: 'Autorin',
    Kategorie: 'autor',
    Bio: '<p>Autorin mehrerer Mord\'Z\'Nacht-Krimidinner-Stücke.</p>',
    Reihenfolge: 2,
    Aktiv: true,
  },
  {
    Vorname: 'Lisa Maria',
    Nachname: 'Righini',
    Funktion: 'Autorin',
    Kategorie: 'autor',
    Bio: '<p>Autorin im Mord\'Z\'Nacht-Kreativteam.</p>',
    Reihenfolge: 3,
    Aktiv: true,
  },
  // Vorstand On Stage Theatre
  {
    Vorname: 'Anita',
    Nachname: 'Rhyner',
    Funktion: 'Vorstand · Organisation Restaurants',
    Kategorie: 'vorstand',
    Bio: '<p>Vorstandsmitglied und Organisations-Kraft bei Mord\'Z\'Nacht. Pflegt die Partnerschaften mit den Restaurants und erschliesst neue Spielorte.</p>',
    Reihenfolge: 10,
    Aktiv: true,
  },
  {
    Vorname: 'Noreen',
    Nachname: 'Seebach',
    Funktion: 'Vorstand · Ensemble',
    Kategorie: 'vorstand',
    Bio: '<p>Vorstandsmitglied von On Stage Theatre und festes Ensemble-Mitglied bei Mord\'Z\'Nacht.</p>',
    Reihenfolge: 11,
    Aktiv: true,
  },
  {
    Vorname: 'Daniel',
    Nachname: 'Kretz',
    Funktion: 'Vorstand · Ensemble',
    Kategorie: 'vorstand',
    Bio: '<p>Vorstandsmitglied von On Stage Theatre und Teil des Mord\'Z\'Nacht-Ensembles seit der Saison 2024.</p>',
    Reihenfolge: 12,
    Aktiv: true,
  },
  // Organisation / Technik
  {
    Vorname: 'Marc',
    Nachname: 'Rhyner',
    Funktion: 'Technik',
    Kategorie: 'organisator',
    Bio: '<p>Zuständig für Technik bei Mord\'Z\'Nacht-Produktionen.</p>',
    Reihenfolge: 20,
    Aktiv: true,
  },
]

async function ensureTeamMitglieder() {
  console.log('\n👥 Team_Mitglieder befüllen…')
  const records = await listAll('Team_Mitglieder', {
    'fields[]': 'Vorname',
    'fields[1]': 'Nachname',
    'fields[2]': 'Kategorie',
  })
  const existing = new Set(
    records.map((r) => `${r.fields.Vorname}|${r.fields.Nachname}|${r.fields.Kategorie}`),
  )
  let added = 0
  for (const m of TEAM_MITGLIEDER) {
    const key = `${m.Vorname}|${m.Nachname}|${m.Kategorie}`
    if (existing.has(key)) {
      console.log(`  ○ ${m.Vorname} ${m.Nachname} (${m.Kategorie}): existiert`)
      continue
    }
    await createRecord('Team_Mitglieder', m)
    console.log(`  ✓ ${m.Vorname} ${m.Nachname} (${m.Kategorie})`)
    added++
  }
  console.log(`  → ${added} Team-Mitglieder angelegt`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 5) NEWS — Teasers für Interview-Reihe
// ─────────────────────────────────────────────────────────────────────────────

const NEWS_ARTIKEL = [
  {
    Titel: 'Interview mit den Schauspielern — Teil 1',
    Slug: 'interview-schauspieler-teil-1',
    Kurzbeschreibung:
      'Die Ensemble-Mitglieder von Mord\'Z\'Nacht erzählen, wie sie zum Krimidinner-Theater gekommen sind, was sie an der Rolle reizt und welche Momente sie nie vergessen werden.',
    Inhalt:
      '<p>Im ersten Teil unserer Interview-Reihe sprechen die Ensemble-Mitglieder von Mord\'Z\'Nacht über ihre Anfänge im Theater, über die Faszination des Krimidinner-Formats und über die Herausforderung, direkt am Gästetisch zu spielen.</p><p><em>Dieser Beitrag wurde aus der alten Website mordznacht.ch übernommen und wird in Kürze mit dem vollständigen Interview-Text ergänzt.</em></p>',
    Kategorie: 'news',
    Status: 'publiziert',
    PubliziertAm: '2025-09-01',
  },
  {
    Titel: 'Interview mit den Schauspielern — Teil 2',
    Slug: 'interview-schauspieler-teil-2',
    Kurzbeschreibung:
      'Teil 2 der Interview-Reihe: Wir blicken hinter die Kulissen der Proben, sprechen über die Zusammenarbeit mit den Restaurants und verraten, was beim Krimidinner schon alles schief­gegangen ist.',
    Inhalt:
      '<p>Im zweiten Teil unserer Interview-Reihe öffnen die Ensemble-Mitglieder den Vorhang hinter die Kulissen: Proben­alltag, Zusammenarbeit mit den Partner-Restaurants und die lustigsten Pannen der letzten Jahre.</p><p><em>Dieser Beitrag wurde aus der alten Website mordznacht.ch übernommen und wird in Kürze mit dem vollständigen Interview-Text ergänzt.</em></p>',
    Kategorie: 'news',
    Status: 'publiziert',
    PubliziertAm: '2025-10-01',
  },
  {
    Titel: 'Das Krimidinner Mord\'Z\'Nacht begeistert',
    Slug: 'zeitungsartikel-mordznacht-begeistert',
    Kurzbeschreibung:
      'Zeitungsartikel über einen ausverkauften Krimidinner-Abend im Rheintal — witzig, spannend und mit leckerem Essen.',
    Inhalt:
      '<p><em>Zeitungsartikel — aus der alten Website mordznacht.ch übernommen. Der Volltext wird mit den Original-Scans im CMS ergänzt.</em></p>',
    Kategorie: 'zeitungsartikel',
    Status: 'publiziert',
    PubliziertAm: '2024-11-15',
  },
  {
    Titel: 'Ein Chocolatier, der mit Drogen handelt',
    Slug: 'zeitungsartikel-chocolatier',
    Kurzbeschreibung:
      'Zeitungsartikel über die Premiere von „Wer zu viel nascht, den bestraft…" im Rheintaler Boten.',
    Inhalt:
      '<p><em>Zeitungsartikel zur Premiere von „Wer zu viel nascht, den bestraft…" — aus der alten Website mordznacht.ch übernommen.</em></p>',
    Kategorie: 'zeitungsartikel',
    Status: 'publiziert',
    PubliziertAm: '2024-10-20',
  },
]

async function ensureNews() {
  console.log('\n📰 News befüllen…')
  const records = await listAll('News', { 'fields[]': 'Slug' })
  const existing = new Set(records.map((r) => r.fields.Slug).filter(Boolean))
  let added = 0
  for (const n of NEWS_ARTIKEL) {
    if (existing.has(n.Slug)) {
      console.log(`  ○ ${n.Slug}: existiert`)
      continue
    }
    await createRecord('News', n)
    console.log(`  ✓ ${n.Titel}`)
    added++
  }
  console.log(`  → ${added} News-Artikel angelegt`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 6) SEITENINHALT — Hero-Text aus mordznacht.ch übernehmen (PATCH by Key)
// ─────────────────────────────────────────────────────────────────────────────

const SEITENINHALT_UPDATES = {
  startseite_hero_eyebrow: 'Krimidinner-Theater',
  startseite_hero_titel: "Mord'Z'Nacht",
  startseite_hero_untertitel:
    'Das besondere Theater mit dem gewissen Kick. Werden Sie zum Ermittler: Geniessen Sie eine packende Show und entscheiden Sie am Ende per Voting selbst, wer der Mörder ist.',
  startseite_intro_eyebrow: 'Der Abend',
  startseite_intro_titel: 'Dinner. Drama. Ein Mordfall.',
  startseite_intro_text:
    'Zwischen den Gängen entspinnt sich ein Theaterstück, an dessen Ende ein Mord aufgeklärt werden will. Unsere Ensemble-Mitglieder spielen direkt an Ihrem Tisch — Sie sind nicht nur Zuschauer, sondern Teil des Abends. Live-Theater und mehrgängiges Dinner in ausgewählten Restaurants der Ostschweiz, in Liechtenstein und im Rheintal.',
  startseite_einlass: '18:30 Uhr',
  startseite_beginn: '19:00 Uhr',
  kontakt_email: 'onstage-theatre@hotmail.com',
  kontakt_telefon: '+423 781 12 12',
  kontakt_adresse: 'Giessenstrasse 12, 9491 Ruggell',
  kontakt_ansprechpartner: 'Sarina Santana Rhyner',
  kontakt_verein: 'On Stage Theatre',
  kontakt_steuernummer: 'PD 106874',
  social_instagram: 'https://www.instagram.com/mordznacht/',
  social_facebook: 'https://www.facebook.com/MordZNacht',
}

async function updateSeiteninhalt() {
  console.log('\n📝 Seiteninhalt aktualisieren…')
  const records = await listAll('Seiteninhalt', { 'fields[]': 'Key' })
  const byKey = new Map(records.map((r) => [r.fields.Key, r.id]))
  let updated = 0
  let added = 0
  for (const [key, value] of Object.entries(SEITENINHALT_UPDATES)) {
    const existingId = byKey.get(key)
    if (existingId) {
      await patchRecord('Seiteninhalt', existingId, { Value: value })
      updated++
    } else {
      await createRecord('Seiteninhalt', { Key: key, Value: value })
      added++
    }
  }
  console.log(`  → ${updated} aktualisiert, ${added} neu`)
}

// ─────────────────────────────────────────────────────────────────────────────
// 7) RECHTLICHE_TEXTE — Impressum mit echten Kontakt-Daten
// ─────────────────────────────────────────────────────────────────────────────

const IMPRESSUM_HTML = `
<h2>Impressum</h2>
<p><strong>Verantwortlich für den Inhalt dieser Seite:</strong><br/>
Sarina Santana Rhyner<br/>
On Stage Theatre<br/>
Giessenstrasse 12<br/>
9491 Ruggell<br/>
Fürstentum Liechtenstein</p>
<p><strong>Telefon:</strong> +423 781 12 12<br/>
<strong>E-Mail:</strong> onstage-theatre@hotmail.com<br/>
<strong>Steuernummer:</strong> PD 106874</p>
<h3>Haftungsausschluss</h3>
<p>Sarina Santana Rhyner ist für den Inhalt von Webseiten, die über externe Links erreicht werden, nicht verantwortlich.</p>
<h3>Bildrechte</h3>
<p>Die Vervielfältigung, ungenehmigte Verwendung, Verlinkung oder jegliche Verwendung der Bilder dieser Homepage ist nicht gestattet.</p>
`.trim()

async function updateImpressum() {
  console.log('\n⚖️  Impressum aktualisieren…')
  const records = await listAll('Rechtliche_Texte', { 'fields[]': 'Key' })
  const impressum = records.find((r) => r.fields.Key === 'impressum')
  if (!impressum) {
    await createRecord('Rechtliche_Texte', { Key: 'impressum', Inhalt: IMPRESSUM_HTML })
    console.log('  ✓ Impressum neu angelegt')
  } else {
    await patchRecord('Rechtliche_Texte', impressum.id, { Inhalt: IMPRESSUM_HTML })
    console.log('  ✓ Impressum aktualisiert')
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Run all
// ─────────────────────────────────────────────────────────────────────────────

try {
  await updateStuecke()
  await updateSchauspieler()
  await ensureRestaurants()
  await ensureTeamMitglieder()
  await ensureNews()
  await updateSeiteninhalt()
  await updateImpressum()
  console.log('\n✅ Content-Update abgeschlossen')
} catch (err) {
  console.error('\n❌ Fehler:', err.message)
  process.exit(1)
}
