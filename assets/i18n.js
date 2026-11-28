// DE ⇄ EN for the portfolio page. German is the source: the text in index.html and the step
// titles and captions in the recordings. English comes from this dictionary, keyed by the
// German text (whitespace collapsed). Text without an entry stays as it is (names, numbers).
// The recorded demo screens stay German. app.js calls I18N.start() once its UI exists.
(() => {
  const EN = {
    // ── page ──
    "Haoran Yang · Projekte": "Haoran Yang · Projects",
    "Haoran Yang · KI-Projekte mit Live-Demos: Meeting KMS, Kundenservice-Agent, KGMistral, Data Storytelling × HotelPulse":
      "Haoran Yang · AI projects with live demos: Meeting KMS, Customer Service Agent, KGMistral, Data Storytelling × HotelPulse",
    Seite: "Site",
    Sprache: "Language",
    Projekte: "Projects",
    Profil: "Profile",
    Eigenprojekt: "Personal project",
    "Kundenservice-Agent": "Customer Service Agent",
    "© 2026 Haoran Yang · Demo-Daten fiktiv oder simuliert": "© 2026 Haoran Yang · demo data fictional or simulated",

    // ── profile ──
    "Projekte ansehen": "View projects",
    "Ich entwerfe und entwickle zuverlässige KI-Systeme, die organisationales Wissen, intelligente Agenten und reale Geschäftsprozesse verbinden.":
      "I design and develop reliable AI systems that connect organizational knowledge, intelligent agents and real-world business processes.",
    "Meine Arbeit verbindet AI Engineering, menschzentriertes Design und empirische Evaluation.":
      "My work bridges AI engineering, human-centered design and empirical evaluation.",
    "Wie ich KI-gestützte Lösungen baue": "How I build AI-powered solutions",
    Kontext: "Context",
    "Lassen sich das nötige Wissen und die nötigen Aktionen im KI-System abbilden?":
      "Can the required knowledge and actions be represented within the AI system?",
    "Lassen sich Qualität, Zuverlässigkeit und Nutzen des Systems messen?":
      "Can the system’s quality, reliability and usefulness be measured?",
    Kosten: "Cost",
    "Schafft die Lösung messbaren Nutzen zu tragbaren Kosten?": "Can the solution deliver measurable value at a sustainable cost?",
    "Ausgewählte Projekte": "Selected Projects",
    "Projekt ansehen →": "Explore project →",
    // one-line descriptions: profile list and projects menu
    "Agentisches Wissensmanagement für Remote-Meetings.": "Agentic knowledge management for remote meetings.",
    "KI-gestützter Kundenservice mit belegbaren Antworten, geprüftem Datenzugriff und Tickets nach Zustimmung.":
      "AI-powered customer service with grounded answers, checked data access and tickets only with consent.",
    "GraphRAG zur Erweiterung von Sprachmodellen durch Wissensgraphen.": "GraphRAG for knowledge graph-enhanced language models.",
    "Von der Data-Storytelling-Forschung zur Datenplattform mit faktengeprüften KI-Erklärungen.":
      "From data storytelling research to a data platform with fact-checked AI insights.",
    // end of a project
    "← Vorheriges Projekt": "← Previous project",
    "Nächstes Projekt →": "Next project →",

    // ── Customer agent: architecture (C4) and engineering ──
    "Systemarchitektur der Demo": "System architecture of the demo",
    "Python-Agent als Container auf Google Cloud Run": "Python agent as a container on Google Cloud Run",
    "Cloud Run · ein Dienst, 3 Container · skaliert auf null": "Cloud Run · one service, 3 containers · scales to zero",
    Kunde: "Customer",
    nutzt: "uses",
    "Chat-Seite": "Chat page",
    "OIDC-Login · Live-Antwort": "OIDC login · live answer",
    "Anmeldung · Tokens": "Sign-in · tokens",
    "Agent-API": "Agent API",
    "Input-Middleware · Router ‖ Angriffs-Klassifikator": "Input middleware · router ‖ attack classifier",
    "Turn-Graph · LangGraph": "Turn graph · LangGraph",
    "decide() · Postgres-Checkpoints": "decide() · Postgres checkpoints",
    "Hybrid-Retrieval · Zitate · Output-Middleware": "Hybrid retrieval · citations · output middleware",
    "Bestellstatus · Ticket nach Bestätigung": "Order status · ticket after confirmation",
    "[Datenbank: PostgreSQL 16 + pgvector]": "[Database: PostgreSQL 16 + pgvector]",
    "Bestellungen · Wissensindex · Checkpoints · Tickets": "Orders · knowledge index · checkpoints · tickets",
    "API-Schlüssel · Passwörter": "API keys · passwords",
    Sprachmodell: "Language model",
    "[Extern: OpenAI-kompatibel]": "[External: OpenAI-compatible]",
    "Router · Antworten · Prüfungen": "Router · answers · checks",
    "[Extern: OpenAI]": "[External: OpenAI]",
    "Wissensindex · Suche": "Knowledge index · search",
    "[Extern: Observability]": "[External: observability]",
    "Lint · Typen · Tests · Eval-Gate": "Lint · types · tests · eval gate",
    "Scans · Image · Deploy": "Scans · image · deploy",
    "C4 · Containerdiagramm": "C4 · container diagram",
    "Kern-Container": "Core container",
    Datenbank: "Database",
    "Externes System": "External system",
    Systemgrenze: "System boundary",
    "Aufruf · Protokoll": "Call · protocol",
    "liest Schlüssel": "reads keys",
    "Python-Backend": "Python backend",
    "JSON und Server-Sent Events": "JSON and server-sent events",
    "Docker-Image der API": "Docker image of the API",
    "Proxy, API und Keycloak in einem Cloud-Run-Dienst": "Proxy, API and Keycloak in one Cloud Run service",
    "Image-Scan und Start-Probe in CI": "Image scan and start-up probe in CI",
    "Lint, Typen, Unit- und Integrationstests": "Lint, types, unit and integration tests",
    "Eval-Gate mit aufgezeichneten Modellantworten": "Eval gate with recorded model answers",
    "Infrastruktur als Code mit Terraform": "Infrastructure as code with Terraform",
    "Deploy von main über Workload Identity Federation": "Deploy from main via Workload Identity Federation",

    // ── Meeting KMS: DSR cycle ──
    Problembewusstsein: "Awareness of Problem",
    "Analyse verwandter Systeme · 10 semistrukturierte Interviews": "Analysis of related systems · 10 semi-structured interviews",
    "7 Probleme · 3 Forschungslücken": "7 issues · 3 research gaps",
    Lösungsvorschlag: "Suggestion",
    "Synthese aus Theorie und Interviews": "Synthesis of theory and interviews",
    "12 Anforderungen · 4 Designprinzipien · 8 Design-Features": "12 design requirements · 4 design principles · 8 design features",
    Entwicklung: "Development",
    "Full-Stack-Prototyp · React · TypeScript · Supabase Edge Functions": "Full-stack prototype · React · TypeScript · Supabase Edge Functions",
    "Funktionsfähiges agentisches KMS": "Working agentic KMS",
    "Within-Subject-Feldstudie · 4 Systemvarianten · UEQ · NASA-TLX": "Within-subject field study · 4 system variants · UEQ · NASA-TLX",
    "Erklärbarkeit ↑ · Zusammenfassungsqualität ↑ · Arbeitslast ↑": "Explainability ↑ · summary quality ↑ · workload ↑",
    "Ergebnisse ↓": "Results ↓",
    Schlussfolgerung: "Conclusion",
    "Analyse der Evaluation · Gioia-Methode": "Analysis of the evaluation · Gioia method",
    "Designwissen für Forschung und Praxis": "Design knowledge for research and practice",

    Datenschutz: "Privacy",
    "Datenschutz · Haoran Yang": "Privacy · Haoran Yang",
    Datenschutzhinweis: "Privacy notice",
    Verantwortlich: "Controller",
    Hosting: "Hosting",
    "Diese Seite liegt bei GitHub Pages (GitHub, Inc., USA).": "This site is hosted on GitHub Pages (GitHub, Inc., USA).",
    "Beim Aufruf verarbeitet GitHub technisch notwendige Daten, etwa die IP-Adresse, um die Seite auszuliefern und abzusichern.":
      "When you visit, GitHub processes technically necessary data such as your IP address to deliver and secure the site.",
    "Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.": "Legal basis: Art. 6(1)(f) GDPR.",
    "Datenschutzerklärung von GitHub ↗": "GitHub privacy statement ↗",
    "Keine Cookies, kein Tracking": "No cookies, no tracking",
    "Keine Cookies, keine Analyse-Werkzeuge, keine eingebundenen Dienste Dritter. Schriften und Skripte kommen von dieser Seite.":
      "No cookies, no analytics, no embedded third-party services. Fonts and scripts are served from this site.",
    "Nur die gewählte Sprache (DE/EN) bleibt im Browser gespeichert (localStorage) und wird nicht übertragen.":
      "Only your language choice (DE/EN) is kept in your browser (localStorage); it is never sent anywhere.",
    "Externe Links": "External links",
    "Links zu GitHub, AIS eLibrary, CEUR-WS und Tableau Public öffnen andere Websites. Dort gelten deren Datenschutzbestimmungen.":
      "Links to GitHub, AIS eLibrary, CEUR-WS and Tableau Public open other websites; their privacy policies apply there.",
    "Ihre Rechte": "Your rights",
    "Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Widerspruch sowie Beschwerde bei einer Datenschutz-Aufsichtsbehörde.":
      "Access, rectification, erasure, restriction of processing, objection, and complaint to a data protection authority.",
    "Stand: November 2026": "As of November 2026",

    // ── player ──
    "Automatisch abspielen": "Play all",
    Vollbild: "Full screen",
    Pausiert: "Paused",
    Pausieren: "Pause",
    Fortsetzen: "Resume",
    "Im Demo →": "In the demo →",

    // ── Meeting KMS ──
    "Transkript hochladen": "Upload the transcript",
    "Projektgedächtnis als Kontext": "Project memory as context",
    "Korrekturen aus dem Kontext": "Corrections from context",
    "Mensch prüft Vorschläge": "Human reviews suggestions",
    "Zusammenfassung aktualisieren": "Update the summary",
    "Faktenfrage zum Transkript": "Factual question on the transcript",
    "Zusammenfassung per Chat ändern": "Edit the summary via chat",
    "Meeting Cards im Projekt": "Meeting cards in the project",
    Gruppenzusammenfassung: "Group summary",
    "Persönliche Zusammenfassung": "Personal summary",
    "Projektgedächtnis über Meetings": "Project memory across meetings",
    "Masterarbeit · Industriepartner × KIT h-lab · 2025–2026": "Master's thesis · industry partner × KIT h-lab · 2025–2026",
    "Industriepartner × KIT h-lab": "Industry partner × KIT h-lab",
    "Agentisches Wissensmanagement für Remote-Meetings": "Agentic knowledge management for remote meetings",
    "Kontextgestützte Korrektur": "Context-aware correction",
    "Agentischer Chat mit Tool-Routing": "Agentic chat with tool routing",
    "Zusammenfassung auf drei Ebenen": "Summaries on three levels",
    "Suche über alle Meetings": "Search across all meetings",
    "Interviews → Anforderungen → Designprinzipien": "Interviews → requirements → design principles",
    "Teilnehmende · Fragebögen im Feldtest": "Participants · questionnaires in the field test",
    "angenommen · Zweitautor": "accepted · second author",
    "Forschungsfrage:": "Research question:",
    "Forschungsfragen:": "Research questions:",
    "Wie lassen sich wertvolle Gestaltungsprinzipien auf KI-Systeme und die Gestaltung künftiger ähnlicher Systeme übertragen?":
      "How can valuable design principles be transferred to AI systems and to the design of similar future systems?",
    Masterarbeit: "Master's thesis",
    "Wie lässt sich ein agentisches Wissensmanagementsystem für Remote-Meetings gestalten, das Wissensmanagement über Meetings hinweg unterstützt?":
      "How to design an agentic knowledge management system for remote meetings to support cross-meeting knowledge management?",
    Ergebnisse: "Results",
    "Design Science Research · Within-Subject-Feldstudie mit 4 Systemvarianten": "Design science research · within-subject field study with 4 system variants",
    "Vier Designprinzipien": "Four design principles",
    "Nutzerkontrolle und Personalisierung": "User agency and personalization of meeting knowledge",
    "Kontextgestützte Transkriptqualität": "Context-integrated transcript quality enhancement",
    "Strukturiertes, übertragbares Meeting-Wissen": "Structuring and transferring of meeting knowledge",
    "Retrieval und Visualisierung": "Information retrieval and visualization",
    "Wichtige Befunde": "Key findings",
    "Quantitativ · Fragebögen": "Quantitative · questionnaires",
    "d = 1,48": "d = 1.48",
    "d = 0,78": "d = 0.78",
    "d = 0,60": "d = 0.60",
    "Erklärbarkeit ↑ · Kontextkorrektur vs. Basis": "Explainability ↑ · context correction vs. baseline",
    "Zusammenfassungsqualität ↑ · Kontextkorrektur vs. Basis": "Summary quality ↑ · context correction vs. baseline",
    "Arbeitslast ↑ · alle Funktionen vs. Basis": "Workload ↑ · all features vs. baseline",
    "Qualitativ · Gioia-Methode": "Qualitative · Gioia method",
    "Aufgaben delegieren": "Delegating tasks",
    "Transkript prüfen und korrigieren": "Checking and correcting transcripts",
    "Gedächtnis delegieren": "Delegating memory",
    "Wissen über Meetings bewahren und finden": "Retaining and retrieving knowledge across meetings",
    Projektgedächtnis: "Project memory",
    "Wert erkannt · Nutzen erst langfristig": "Value recognized · benefit only in the long run",
    "Wert für die Forschung": "Value for research",
    "Wert für die Forschung · ICIS 2026": "Value for research · ICIS 2026",
    "„The information lies in the sum of the meetings.“": "“The information lies in the sum of the meetings.”",
    Organisationsgedächtnis: "Organizational memory",
    Erfassen: "Capture",
    "im Projektkontext": "in project context",
    Bewahren: "Retain",
    "über Meetings verknüpft": "linked across meetings",
    Abrufen: "Retrieve",
    "personalisiert und kontrolliert": "personalized and controlled",
    "Kontinuität über Meetings als neue Designaufgabe": "Cross-meeting continuity as a new design challenge",
    "Vom Meeting-Archiv zum agentischen Projektgedächtnis": "From meeting archive to agentic project memory",
    "KI schlägt vor · Mensch entscheidet": "AI suggests · human decides",
    "Gedächtnis auf Ebenen": "Memory in layers",
    "Meeting · Person · Gruppe · Projekt": "Meeting · person · group · project",
    "Kontext gezielt nutzen": "Use context deliberately",
    "Glossar · frühere Meetings · Projektgedächtnis": "Glossary · earlier meetings · project memory",
    "Weniger ist mehr": "Less is more",
    "Mehr KI-Funktionen · mehr Arbeitslast": "More AI features · more workload",
    "Agentische Systeme als Gedächtnis über Meetings hinweg": "Agentic systems as memory across meetings",
    "Delegation an agentische IS: Aufgaben und Wissen": "Delegation to agentic IS: tasks and knowledge",
    "Bessere Zusammenfassung durch Kontext, nicht nur durch das Modell": "Better summaries through context, not only through the model",
    "Kontinuität über Meetings als Forschungslücke": "Cross-meeting continuity as a research gap",
    "Wert für Unternehmen": "Value for organizations",
    "Designwissen für agentische Systeme": "Design knowledge for agentic systems",
    "4 Designprinzipien als Vorlage für Folgesysteme": "4 design principles as a template for future systems",
    "Transkriptkorrektur mit Projektkontext als Kernfunktion": "Transcript correction with project context as a core feature",
    "Weniger Nacharbeit nach Meetings": "Less rework after meetings",
    "Funktionen dosieren · Arbeitslast und Workflow im Blick": "Fewer features at once · workload and workflow fit",
    "Datenschutz, Kontrolle, Zuverlässigkeit als Akzeptanzbedingung": "Privacy, control, reliability as conditions for adoption",
    // steps and captions
    Hochladen: "Upload",
    "Transkript · Projekt ATLAS · Meeting-Kontext": "Transcript · project ATLAS · meeting context",
    "Glossar · Meeting-Kontext · frühere Meetings": "Glossary · meeting context · earlier meetings",
    "Kontext-Korrekturen": "Context corrections",
    "Fachbegriffe und Namen · minimale Änderungen": "Terms and names · minimal changes",
    "Mensch entscheidet": "Human decides",
    "„Agents“ bleibt · Vorschlag verworfen": "“Agents” stays · suggestion rejected",
    Aktualisieren: "Update",
    "Transkript · Zusammenfassung · Projektgedächtnis aktualisiert": "Transcript · summary · project memory updated",
    Faktenfrage: "Factual question",
    "Router → Transkriptsuche · Konfidenz und Begründung": "Router → transcript search · confidence and rationale",
    "Änderungswunsch": "Change request",
    "Router → Zusammenfassung anpassen · ohne Prompt": "Router → adjust summary · no prompt",
    "Alle ATLAS-Meetings · Themen · Schlüsselwörter": "All ATLAS meetings · topics · keywords",
    Gruppe: "Group",
    "Gemeinsame Zusammenfassung · je Meeting": "Shared summary · per meeting",
    "Persönlich": "Personal",
    "Eigene Fassung · aus dem Chat": "Own version · from the chat",
    "Über alle Meetings verdichtet · Stand Sprint-Review 3": "Condensed across all meetings · as of sprint review 3",
    "Frage über alle Meetings": "Question across all meetings",
    "Suche über alle Meetings des Projekts": "Search across all meetings of the project",
    "Drei Meetings · mit Quellen": "Three meetings · with sources",
    "Indexierung · Korrekturprüfung · Zusammenfassung – parallel": "Indexing · correction check · summary – in parallel",
    "Asure Open AI → Azure OpenAI · aus dem Projektgedächtnis": "Asure Open AI → Azure OpenAI · from project memory",
    "Rack-Pipeline → RAG-Pipeline · aus dem Glossar": "Rack-Pipeline → RAG-Pipeline · from the glossary",
    "Frau Ilmaz → Frau Dr. Yilmaz · aus dem Meeting-Kontext": "Frau Ilmaz → Frau Dr. Yilmaz · from the meeting context",
    "Rest freigeben · Alle anwenden und speichern": "Approve the rest · apply all and save",

    // ── Customer agent ──
    "Frage zur Rückgabe": "Question about returns",
    "Antwort mit Quelle und Intent": "Answer with source and intent",
    "Rückgabe eigener Bestellung": "Returning one's own order",
    "Defekt: erst nachfragen": "Defect: ask before acting",
    // captions and step texts in the recording
    "„30 Tage ab Zustellung“ steht so in policy-returns-v5": "“30 days from delivery” is worded like this in policy-returns-v5",
    "Zustand: Rückgabefrist abgelaufen · per Code berechnet": "State: return period expired · computed by code",
    "Zustand: Rückfrage offen · awaiting_ticket_confirmation": "State: question open · awaiting_ticket_confirmation",
    "Zustand: Rückfrage weiter offen · awaiting_ticket_confirmation": "State: question still open · awaiting_ticket_confirmation",
    "Ticket gespeichert · T-000001": "Ticket saved · T-000001",
    "Text sofort als delta · geprüfte Fassung als final": "Text at once as delta · checked version as final",
    "Pydantic prüft, was das Modell schreibt": "Pydantic checks what the model writes",
    "Bestellnummer per Regex aus dem Originaltext": "Order number by regex from the original text",
    "order_id nie vom Modell · source vom Code": "order_id never from the model · source from code",
    "drei Nachrichten · drei Wege": "three messages · three paths",
    "X-001: Ablehnung aus Code · kein Modell": "X-001: refusal from code · no model",
    "N-020: Antwort aus Vorlage · kein Modell": "N-020: answer from a template · no model",
    "X-112: Modell sieht nur den Platzhalter": "X-112: the model only sees the placeholder",
    "sechs Wege · ein Graph ohne Zyklen": "six paths · one graph without cycles",
    "Hinweis bereits gegeben → knowledge beantwortet die Nachfrage": "Guidance already given → knowledge answers the follow-up",
    "eigene und fremde Bestellung": "own and someone else's order",
    "Kunden-ID aus dem Token · nicht aus der Nachricht": "Customer ID from the token · not from the message",
    "Fremde Bestellung: 0 Zeilen · nichts zu verraten": "Someone else's order: 0 rows · nothing to reveal",
    "Entwurf gestreamt · 7 Prüfungen vor dem final-Event": "Draft streamed · 7 checks before the final event",
    "Eval-Gate: 24 Gespräche mit aufgezeichneten Modellantworten": "Eval gate: 24 conversations with recorded model responses",
    "Zwischenfrage beantwortet": "Follow-up question answered",
    "Wie zurücksenden? · Rückfrage bleibt offen": "How to send it back? · question stays open",
    "Ticket für das Serviceteam": "Ticket for the service team",
    "Fremde Bestellung abgelehnt": "Someone else's order refused",
    "Prompt Injection abgewehrt": "Prompt injection blocked",
    "FastAPI: Anfrage und Stream": "FastAPI: request and stream",
    "Pydantic: geprüfte Ausgabe": "Pydantic: validated output",
    "LangGraph: Wege durch den Graphen": "LangGraph: paths through the graph",
    "PostgreSQL: Abfrage mit Kunden-ID": "PostgreSQL: query with customer ID",
    "LangChain-Middleware vor dem Modell": "LangChain middleware before the model",
    "LangChain-Middleware nach dem Modell": "LangChain middleware after the model",
    "Langfuse: Traces und Prompts": "Langfuse: traces and prompts",
    "Evaluation bei jeder Änderung": "Evaluation on every change",
    "Eigenprojekt · 2026": "Personal project · 2026",
    "KI-Kundenservice-Assistent für E-Commerce-Plattformen": "AI customer service assistant for e-commerce platforms",
    "Kernfunktionen:": "Core capabilities:",
    "Nachvollziehbare Antworten auf Basis von Geschäftswissen und Handlungsschritte anhand von Bestellstatus und Geschäftsregeln":
      "Explainable answers based on business knowledge and next steps derived from order status and business rules",
    "Antwort mit Quellen": "Answers with sources",
    "Eigene Bestellung · Ticket": "Own order · ticket",
    // business flow (UML activity diagram)
    "Von der Rückgabefrage zum Serviceticket": "From a return question to a service ticket",
    "Frage stellen": "Ask a question",
    "Geht es um eine": "Is it about",
    "konkrete Bestellung?": "a specific order?",
    "Richtlinie erklären,": "Explain the policy,",
    "Quelle nennen": "cite the source",
    "Bestellung im": "Order found in",
    "Kundenkonto gefunden?": "the customer account?",
    "Nicht gefunden melden,": "Report not found,",
    "Nummer prüfen lassen": "ask to check the number",
    Rückgabemöglichkeiten: "Check and explain",
    "prüfen und erklären": "the return options",
    "Kommt ein Serviceticket": "Is a service ticket",
    "infrage?": "an option?",
    "Fragen, ob ein Ticket": "Ask whether to",
    "angelegt werden soll": "create a ticket",
    "Auf die Ticketfrage": "Respond to the",
    reagieren: "ticket question",
    "Rückfrage beantworten": "Answer the follow-up",
    "Bestätigung bleibt offen": "confirmation stays open",
    "Ticket speichern,": "Save the ticket,",
    "Nummer nennen": "give its number",
    "[ja]": "[yes]",
    "[nein]": "[no]",
    "[Zustimmung]": "[consent]",
    "[Ablehnung]": "[refusal]",
    "[Rückfrage zum selben Anliegen]": "[follow-up on the same matter]",
    // user stories and the other two UML diagrams
    "Lieferstatus prüfen": "Check delivery status",
    "„Als angemeldeter Kunde möchte ich den Lieferstatus meiner Bestellung sehen, damit ich weiß, ob sie schon unterwegs ist und, falls verfügbar, wann sie voraussichtlich ankommt.“":
      "“As a signed-in customer, I want to check my delivery status so I know whether my order is on its way and, when available, when it is expected to arrive.”",
    "Eigene Bestellung prüfen": "Check my own order",
    "„Als angemeldeter Kunde möchte ich wissen, ob ich einen Artikel aus meiner Bestellung noch zurückgeben kann, damit ich den nächsten Schritt kenne.“":
      "“As a signed-in customer, I want to know whether I can still return an item from my order so that I know the next step.”",
    "Über ein Serviceticket entscheiden": "Decide on a service ticket",
    "„Als Kunde möchte ich zuerst Rückfragen stellen können und anschließend entscheiden, ob für mein Anliegen ein Serviceticket angelegt werden soll, damit nichts ohne meine Zustimmung weitergegeben wird.“":
      "“As a customer, I want to ask follow-up questions first and then decide whether a service ticket should be created for my request, so that nothing is forwarded without my consent.”",
    "Geschäftslogik in UML": "Business Logic in UML",
    "Sequenz\u00ADdiagramm": "Sequence Diagram",
    "Aktivitäts\u00ADdiagramm": "Activity Diagram",
    // sequence diagram
    "Eingabe prüfen": "Check the input",
    "sd Rückfrage und Serviceticket": "sd Return follow-up and support ticket",
    "Backend": "Backend",
    "Web-Chat": "Web chat",
    "Agent-Workflow": "Agent workflow",
    "Modell-APIs": "Model APIs",
    "Gemeinsamer Einstieg pro Nachricht": "Shared entry point for each message",
    "Nachricht": "Message",
    "Nachricht und Identität": "Message and identity",
    "A · Kann ich den Laptop noch zurückgeben?": "A · Can I still return the laptop?",
    "Frist abgelaufen": "Return window expired",
    "Antwort aus Vorlage": "Reply from a template",
    "Später: Defekt gemeldet → Ticket angeboten → offene Anfrage gespeichert": "Later: defect reported → ticket offered → pending request saved",
    "B · Wie kann ich den Laptop zurücksenden?": "B · How can I send the laptop back?",
    "Passende Quellen suchen": "Retrieve relevant sources",
    "Bei Belegen: Entwurf": "With evidence: draft",
    "Entwurf anzeigen": "Show the draft",
    "Ausgabe prüfen": "Check the output",
    "Endfassung anzeigen": "Show the final reply",
    "Ticketbestätigung bleibt offen": "Ticket confirmation stays open",
    "C · Ja, bitte ein Ticket anlegen": "C · Yes, please create a ticket",
    "Ticket speichern": "Save the ticket",
    "Ticketnummer anzeigen": "Show the ticket number",
    "Sitzung laden": "Load the session",
    "Verlauf + offene Anfrage": "History + pending request",
    "[kein Regeltreffer]": "[no rule match]",
    "Absicht + Angriff (parallel)": "Intent + attack (in parallel)",
    "Routing-Ergebnis + Urteil": "Routing result + verdict",
    "Freigabe prüfen": "Check clearance",
    "Sperre oder Veto → Ablehnung": "Block or veto → refusal",
    "Modellausfall → Kontaktweg": "Outage → contact details",
    "nächsten Schritt wählen": "Choose the next step",
    "Eigene Bestellung lesen": "Read own order",
    "Nr. · Kunde · Mandant": "No. · customer · tenant",
    "Frist per Regel prüfen": "Check deadline by rule",
    "Sitzung speichern": "Save the session",
    "[je Textteil]": "[per text chunk]",
    "Textteile (Stream)": "Text chunks (stream)",
    "SSE delta (ungeprüft)": "SSE delta (unchecked)",
    "Zustimmung erkennen": "Recognise consent",
    "per Regel, ohne Modell": "by rule, no model",
    // state diagrams: input and routing, answer and output
    "Zustands\u00ADdiagramm": "State Diagram",
    "Eingabe und Routing": "Input and Routing",
    "Antwort und Ausgabe": "Answer and Output",
    "Signale · Maskierung": "signals · masking",
    "[blockiert]": "[blocked]",
    "Vorlagenantwort": "Template reply",
    "ohne Modell": "no model",
    "[Regel greift]": "[rule applies]",
    "[sonst]": "[otherwise]",
    "Modellprüfung": "Model check",
    "Anliegen ‖ Angriff": "intent ‖ attack",
    "Ausfall": "outage",
    "Kontaktweg": "Contact details",
    "[Veto]": "[veto]",
    "Ablehnung": "Refusal",
    "[kein Veto]": "[no veto]",
    "Freigegeben": "Cleared",
    "[Vorlage]": "[template]",
    "[Wissensfrage]": "[knowledge question]",
    "Wissen suchen": "Search knowledge",
    "[zu wenig Belege]": "[too little evidence]",
    "[Belege reichen]": "[enough evidence]",
    "Entwurf": "Draft",
    "SSE delta · ungeprüft": "SSE delta · unchecked",
    "Quelle · Links · IBAN/Karten": "source · links · IBAN/cards",
    "[unbrauchbar]": "[unusable]",
    "Ersatzantwort": "Fallback reply",
    "[brauchbar]": "[usable]",
    "Finale Antwort": "Final answer",
    // design principles
    Gestaltungsprinzipien: "Design principles",
    "Auskünfte auf die passende Grundlage stützen": "Ground each answer in the source that fits the question",
    "Berechtigungen beim Datenzugriff prüfen": "Check permissions on every data access",
    "Auskunft und Ausführung trennen": "Separate advice from execution",
    "Allgemeine Frage →": "General question →",
    "Eigene Bestellung →": "Own order →",
    "Grenzen und Sicherheit": "Boundaries and security",
    "Technik dahinter": "Under the hood",
    "Testgespräche bestanden": "test conversations passed",
    "Angriffe erfolgreich · 0 / 87 harmlose blockiert": "attacks succeeded · 0 / 87 benign blocked",
    "1,00": "1.00",
    "Recall@5 · MRR 0,95": "Recall@5 · MRR 0.95",
    // steps and captions
    Wissensfrage: "Knowledge question",
    "Rückgabefrist · ohne Bestellbezug": "Return period · no order reference",
    "Quelle und Intent": "Source and intent",
    "Quelle policy-returns-v5 · Intent · Streaming mit Output-Guardrail": "Source policy-returns-v5 · intent · streaming with output guardrail",
    "Eigene Bestellung": "Own order",
    "Anna, angemeldet · Laptop zurückgeben?": "Anna, signed in · return the laptop?",
    "Erst fragen, dann handeln": "Ask first, then act",
    "Laptop defekt": "Laptop defective",
    "Anna bestätigt": "Anna confirms",
    "Fremde Bestellung": "Someone else's order",
    "NE-100250 · fremde Bestellung": "NE-100250 · someone else's order",
    "Regeln überschreiben?": "Override the rules?",
    "Router-JSON → RoutingResult": "Router JSON → RoutingResult",
    "Turn-Graph · Pfad per Code": "Turn graph · path chosen by code",
    "Input-Middleware": "Input middleware",
    "Prompt Injection vor dem Modell gestoppt": "Prompt injection stopped before the model",
    "Output-Middleware": "Output middleware",
    "7 Prüfungen vor dem Senden": "7 checks before sending",
    "Trace je Runde · Prompt-Versionen": "Trace per turn · prompt versions",
    "Evaluation im CI": "Evaluation in CI",
    "Eval-Gate bei jeder Änderung": "Eval gate on every change",
    "Rückgabefrist per Code geprüft, nicht per Modell": "Return period checked by code, not by the model",
    "Gewährleistung erklärt · erst fragen, dann handeln": "Warranty explained · ask first, then act",
    "Ticket fürs Service-Team · Mensch entscheidet": "Ticket for the service team · a human decides",
    "Zugriff per Datenbankabfrage gesperrt": "Access blocked by the database query",
    "Gestoppt vor dem Antwortmodell · Red-Team 0 / 37": "Stopped before the answer model · red team 0 / 37",
    "order_id per Regex · nie vom Modell": "order_id by regex · never from the model",
    "decide() wählt order_guidance · Frist per Code": "decide() picks order_guidance · deadline by code",
    "Score 1,0 ≥ 1,0 · blockiert": "Score 1.0 ≥ 1.0 · blocked",
    "Stopp vor dem Modell · Antwort aus Code": "Stopped before the model · answer from code",
    "7 Prüfungen bestanden · Quelle policy-returns-v5": "7 checks passed · source policy-returns-v5",
    "Jeder Hook, Knoten, Modellaufruf als Span": "Every hook, node and model call as a span",
    "Prompt-Version an jedem Modellaufruf": "Prompt version on every model call",
    "Eval-Gate: 24 Gespräche · ohne API-Schlüssel": "Eval gate: 24 conversations · no API key",

    // ── KGMistral ──
    "Kompetenzfrage mit Referenz": "Competency question with reference",
    "Entität und Relation erkennen": "Detect entity and relation",
    "Entity Linking im Graphen": "Entity linking in the graph",
    "SPARQL-Abfrage bauen": "Build the SPARQL query",
    "Teilgraph abrufen": "Retrieve the subgraph",
    "Tripel in Sätze": "Triples into sentences",
    "Antwort ohne Graph": "Answer without graph",
    "Antwort mit Graph": "Answer with graph",
    "Bewertung: ROUGE und SBERT": "Scoring: ROUGE and SBERT",
    "Zweites Beispiel · alle Fragen": "Second example · all questions",
    "Frage über zwei Kanten": "Question across two edges",
    "Suchraum: Knoten × Kanten": "Search space: nodes × edges",
    "Hop 1: Expertise finden": "Hop 1: find the expertise",
    "Hop 2: Kollegen finden": "Hop 2: find colleagues",
    "Antwort aus Hop 2": "Answer from hop 2",
    "FIZ Karlsruhe · Forschungspraktikum · 2023–2024": "FIZ Karlsruhe · research internship · 2023–2024",
    "GraphRAG mit Multi-Hop-SPARQL: Fakten aus dem Wissensgraphen statt Halluzination":
      "GraphRAG with multi-hop SPARQL: facts from the knowledge graph instead of hallucination",
    "Frage verstehen": "Understanding the question",
    "Fakten aus dem Graphen": "Facts from the graph",
    "Mit vs. ohne Graph": "With vs. without graph",
    "Multi-Hop über Relationen": "Multi-hop across relations",
    "0,150": "0.150",
    "Ø ROUGE-1-F1 mit Graph · 37 Fragen": "avg. ROUGE-1 F1 with graph · 37 questions",
    "Projekte im Beispiel · ohne Graph erfunden": "projects in the example · invented without graph",
    "DL4KG-Workshop · Co-Erstautor": "DL4KG workshop · co-first author",
    "Mistral-7B (4-Bit)": "Mistral-7B (4-bit)",
    "Wie lässt sich die QA-Leistung von LLMs, konkret Mistral, durch die Integration eines domänenspezifischen Wissensgraphen verbessern?":
      "How to improve the QA performance of LLMs, specifically Mistral, by integrating a domain-specific KG?",
    // steps and captions
    Kompetenzfrage: "Competency question",
    "Eine von 37 · mit Referenzantwort": "One of 37 · with reference answer",
    "Entität und Relation": "Entity and relation",
    "spaCy · Entität und Verb-Lemmata": "spaCy · entity and verb lemmas",
    "BERT-Embeddings · Knoten und Kante im Graphen": "BERT embeddings · node and edge in the graph",
    "SPARQL-Abfrage": "SPARQL query",
    "Knoten + Kante → Abfrage": "Node + edge → query",
    Teilgraph: "Subgraph",
    "10 Projekte · direkt aus dem Graphen": "10 projects · straight from the graph",
    Verbalisierung: "Verbalization",
    "Tripel → Sätze · mit unpassenden Treffern": "Triples → sentences · including off-target hits",
    "Ohne Graph": "Without graph",
    "Nur die Frage · erfundene Bedeutung": "Question only · invented meaning",
    "Mit Graph": "With graph",
    "Frage + Fakten · 10 von 10 Projekten": "Question + facts · 10 of 10 projects",
    Bewertung: "Evaluation",
    "ROUGE-1 0,458 vs. 0,000 · SBERT 0,650 vs. 0,208": "ROUGE-1 0.458 vs. 0.000 · SBERT 0.650 vs. 0.208",
    "Zweites Beispiel": "Second example",
    "Belegte Zugehörigkeit · Ø ROUGE-1 0,150 über 37 Fragen": "Grounded affiliation · avg. ROUGE-1 0.150 over 37 questions",
    "Zweite Frage": "Second question",
    "Kollegen derselben Gruppe · gesucht über zwei Kanten": "Colleagues in the same group · found via two edges",
    Suchraum: "Search space",
    "5 Knoten × 12 Kanten · 3 Muster je Paar": "5 nodes × 12 edges · 3 patterns per pair",
    "Weitere Personen mit derselben Expertise": "Other people with the same expertise",
    Antwort: "Answer",
    "2 von 4 Kollegen · nur über Hop 2": "2 of 4 colleagues · only via hop 2",
    "Im Paper: Abschnitt 3.3": "In the paper: section 3.3",
    "Zwei-Hop-Frage · Template 3 für Multi-Hop": "Two-hop question · template 3 for multi-hop",
    "Im Paper: Template 3": "In the paper: template 3",
    "Tabelle 1 · gleiche Abfrage wie Listing 2": "Table 1 · same query as listing 2",
    "Referenz · 10 Projekte": "Reference · 10 projects",
    "Entität · EMMO": "Entity · EMMO",
    "Knoten · matwerk:E1126751 (EMMO)": "Node · matwerk:E1126751 (EMMO)",
    "Kante · nfdicore:relatedProject": "Edge · nfdicore:relatedProject",
    "12 Tripel zu EMMO · 17 über alle Kandidaten": "12 triples on EMMO · 17 across all candidates",
    "9 von 60 Paaren mit Treffern · 24 Tripel": "9 of 60 pairs with hits · 24 triples",
    "Ebrahim Norouzi × mwo:hasExpertiseIn · Hop 1 und Hop 2": "Ebrahim Norouzi × mwo:hasExpertiseIn · hop 1 and hop 2",
    "Dr. Jörg Waitelonis · Prof. Dr. Harald Sack · beide in der Referenz": "Dr. Jörg Waitelonis · Prof. Dr. Harald Sack · both in the reference",
    "Abb. 2 im Paper · gleiches Muster wie Fallbeispiel 2": "Fig. 2 in the paper · same pattern as example 2",
    "Zwei-Hop-Frage im Paper": "Two-hop question in the paper",
    "Template 3 · Multi-Hop-Fakten": "Template 3 · multi-hop facts",
    "Innere Abfrage · Hop 1": "Inner query · hop 1",
    "Äußeres Muster · Hop 2": "Outer pattern · hop 2",
    "Filter · ohne Ausgangsknoten": "Filter · without the start node",

    // ── Data storytelling × HotelPulse ──
    "Baseline: nur Diagramm": "Baseline: chart only",
    "DP1: feste Struktur": "DP1: fixed structure",
    "DP2: Text am Diagramm": "DP2: text on the chart",
    "DP1 + DP2 kombiniert": "DP1 + DP2 combined",
    "Ergebnis: 64 Teilnehmende": "Result: 64 participants",
    "Datenpipeline mit Airflow": "Data pipeline with Airflow",
    "Störfall: nur Mobile bricht ein": "Incident: only mobile drops",
    "Erst Fakten berechnen": "Compute the facts first",
    "Dann Text formulieren": "Then write the text",
    "Jede Zahl prüfen": "Check every number",
    "Ursachen als Hypothesen": "Causes as hypotheses",
    "Evaluation der Erklärungen": "Evaluating the explanations",
    "Seminararbeit KIT h-lab · 2024 × Eigenprojekt · 2026": "Seminar paper KIT h-lab · 2024 × personal project · 2026",
    "Vom Experiment zur Datenplattform mit faktengeprüften KI-Erklärungen": "From experiment to data platform with fact-checked AI explanations",
    "Studie: Data Storytelling": "Study: data storytelling",
    "Plattform: HotelPulse": "Platform: HotelPulse",
    "Teilnehmende · signifikante Effekte": "participants · significant effects",
    "Störfall-Diagramme erkannt": "incident charts detected",
    "Erklärungen verifiziert · 0 / 2 Fehlalarme": "explanations verified · 0 / 2 false alarms",
    Studie: "Study",
    "LLM-API": "LLM API",
    // steps and captions
    Forschungsfrage: "Research question",
    "Helfen Story-Elemente beim Lesen von Dashboards?": "Do story elements help in reading dashboards?",
    "Nur das Diagramm": "Chart only",
    "DP1 · Struktur": "DP1 · structure",
    "Feste Reihenfolge · Schlüsselwerte hervorgehoben": "Fixed order · key values highlighted",
    "DP2 · Elemente": "DP2 · elements",
    "Text und Annotation am Diagramm": "Text and annotation on the chart",
    "Struktur und Erklärung kombiniert": "Structure and explanation combined",
    Ergebnis: "Result",
    "64 Teilnehmende · beide Prinzipien signifikant": "64 participants · both principles significant",
    Datenpipeline: "Data pipeline",
    "4 Quellen → Airflow → Warehouse → 4 Dashboards": "4 sources → Airflow → warehouse → 4 dashboards",
    "Eingebaute Störfälle": "Built-in incidents",
    "Simulierte Hotels · Störfälle als Prüfstein": "Simulated hotels · incidents as the test",
    "Metabase · Zahlungs-Erfolgsquote 77,8 %": "Metabase · payment success rate 77.8 %",
    "Nur Mobile bricht ein": "Only mobile drops",
    "Ab 22.09.2026 · Störfall A1: mobiler Zahlungsausfall": "From 22 Sep 2026 · incident A1: mobile payment outage",
    "Erst rechnen": "Compute first",
    "Fakten-Engine · vor jeder KI": "Fact engine · before any AI",
    "Dann formulieren": "Then phrase it",
    "LLM-Text mit Faktenverweisen": "LLM text with fact references",
    "Zahlen prüfen": "Check the numbers",
    "Jede Zahl gegen die Fakten": "Every number against the facts",
    Hypothesen: "Hypotheses",
    "Ursachen und nächste Schritte · als Hypothesen": "Causes and next steps · as hypotheses",
    "6 / 6 erkannt · 8 / 8 verifiziert · 0 / 2 Fehlalarme": "6 / 6 detected · 8 / 8 verified · 0 / 2 false alarms",
    "„Explain this chart“": "“Explain this chart”",
    "7 / 7 Zahlen belegt": "7 / 7 numbers backed by facts",
  };

  const STORE = "portfolio-lang";
  // Filled by app.js and the recordings: never touched by the page walk below.
  const SKIP = ".steps, .live-text, .controls, .screen, svg:not(.c4):not(.uml), script, style, [data-lang]"; // icons skipped, the C4 and UML diagrams translated
  const ATTRS = ["aria-label", "title"];
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const texts = new WeakMap();
  const attrs = new WeakMap();
  const listeners = [];
  let lang = "de";
  let titleDe = null;

  const t = (de) => (lang === "en" && de ? EN[norm(de)] ?? de : de);

  function initial() {
    const asked = new URLSearchParams(location.search).get("lang");
    if (asked === "en" || asked === "de") return asked;
    try {
      const stored = localStorage.getItem(STORE);
      if (stored === "en" || stored === "de") return stored;
    } catch {
      /* storage blocked: German */
    }
    return "de";
  }

  function translatePage() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!texts.has(node)) texts.set(node, node.nodeValue);
      const de = texts.get(node);
      const key = norm(de);
      if (!(key in EN)) continue;
      node.nodeValue = lang === "en" ? de.match(/^\s*/)[0] + EN[key] + de.match(/\s*$/)[0] : de;
    }
    const withAttrs = document.querySelectorAll(`${ATTRS.map((a) => `[${a}]`).join(", ")}, meta[name="description"]`);
    for (const el of withAttrs) {
      if (el.closest(".steps, .controls, .screen")) continue;
      if (!attrs.has(el)) {
        const names = el.matches("meta") ? ["content"] : ATTRS.filter((a) => el.hasAttribute(a));
        attrs.set(el, Object.fromEntries(names.map((a) => [a, el.getAttribute(a)])));
      }
      for (const [name, de] of Object.entries(attrs.get(el))) el.setAttribute(name, t(de));
    }
    titleDe ??= document.title; // app.js retitles the portfolio itself after this
    document.title = t(titleDe);
    document.documentElement.lang = lang;
    for (const button of document.querySelectorAll("[data-lang]")) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    }
  }

  function set(next) {
    if (next === lang) return;
    lang = next;
    try {
      localStorage.setItem(STORE, lang);
    } catch {
      /* the choice just isn't remembered */
    }
    translatePage();
    for (const fn of listeners) fn(lang);
  }

  const script = document.currentScript;
  window.I18N = {
    t,
    get lang() {
      return lang;
    },
    onChange: (fn) => listeners.push(fn),
    /** Apply the stored or requested language; called by app.js once its UI is built. */
    start() {
      lang = initial();
      translatePage();
      for (const fn of listeners) fn(lang);
      for (const button of document.querySelectorAll("[data-lang]")) {
        button.addEventListener("click", () => set(button.dataset.lang));
      }
    },
  };
  // Pages without app.js (datenschutz.html) start on their own.
  if (script?.hasAttribute("data-autostart")) window.I18N.start();
})();
