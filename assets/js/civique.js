(() => {
    "use strict";

    const EXAM_LENGTH = 40;
    const KNOWLEDGE_LENGTH = 28;
    const SCENARIO_LENGTH = 12;
    const DURATION_SECONDS = 45 * 60;
    const PASS_MARK = 32;
    const SESSION_KEY = "arnaudlemascon-civique-session-v1";

    const paths = {
        csp: { label: "Carte de séjour pluriannuelle (CSP)", sourceUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/" },
        cr: { label: "Carte de résident (CR)", sourceUrl: "https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/" },
        naturalisation: { label: "Naturalisation", sourceUrl: "https://www.immigration.interieur.gouv.fr/Integration-et-Acces-a-la-nationalite/La-nationalite-francaise/Les-procedures-d-acces-a-la-nationalite-francaise" }
    };

    const setupView = document.getElementById("setup-view");
    const examView = document.getElementById("exam-view");
    const resultView = document.getElementById("result-view");
    const questionText = document.getElementById("question-text");
    const questionTheme = document.getElementById("question-theme");
    const questionKind = document.getElementById("question-kind");
    const progress = document.getElementById("exam-progress");
    const progressLabel = document.getElementById("progress-label");
    const timer = document.getElementById("timer");
    const writtenAnswer = document.getElementById("written-answer");
    const knowledgeAnswer = document.getElementById("knowledge-answer");
    const scenarioAnswer = document.getElementById("scenario-answer");
    const suggestedAnswer = document.getElementById("suggested-answer");
    const answerSourceNote = document.getElementById("answer-source-note");
    const revealAnswer = document.getElementById("reveal-answer");
    const scenarioOptions = document.getElementById("scenario-options");
    const scenarioFeedback = document.getElementById("scenario-feedback");
    const checkScenario = document.getElementById("check-scenario");
    const gradeStatus = document.getElementById("grade-status");
    const saveStatus = document.getElementById("save-status");
    const resumeBox = document.getElementById("resume-box");
    const resumeMessage = document.getElementById("resume-message");
    const resultSummary = document.getElementById("result-summary");
    const resultCaveat = document.getElementById("result-caveat");
    const reviewList = document.getElementById("review-list");

    let banks;
    let session = null;
    let pendingSession = null;
    let timerInterval = null;

    const shuffle = (items) => {
        const result = items.slice();
        for (let i = result.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };

    function validateData(questionBanks, naturalisationData) {
        for (const path of ["csp", "cr"]) {
            if (!Array.isArray(questionBanks.knowledgeBanks[path]) || questionBanks.knowledgeBanks[path].length < KNOWLEDGE_LENGTH) {
                throw new Error(`La banque officielle ${path.toUpperCase()} ne contient pas assez de questions.`);
            }
        }
        if (!Array.isArray(questionBanks.scenarios) || questionBanks.scenarios.length < SCENARIO_LENGTH) {
            throw new Error("La banque de mises en situation ne contient pas assez de questions.");
        }
        if (!Array.isArray(naturalisationData.data)) {
            throw new Error("Le fichier de questions de naturalisation est invalide.");
        }
        const questions = naturalisationData.data.flatMap((theme) =>
            (theme.questions || []).map((question) => ({
                id: `nat-${question.id}`,
                theme: theme.theme,
                question: question.question,
                suggestedAnswers: question.suggested_answers || []
            }))
        );
        if (questions.length < KNOWLEDGE_LENGTH || questions.some((question) => !question.question)) {
            throw new Error("La banque naturalisation est incomplète ou contient une question vide.");
        }
        questionBanks.knowledgeBanks.naturalisation = questions;
        questionBanks.scenarios.forEach((question, index) => {
            if (!question.question || !Array.isArray(question.options) || question.options.length !== 4 ||
                !Number.isInteger(question.correct) || question.correct < 0 || question.correct > 3) {
                throw new Error(`La mise en situation ${index + 1} est invalide.`);
            }
        });
    }

    function showView(view) {
        setupView.hidden = view !== "setup";
        examView.hidden = view !== "exam";
        resultView.hidden = view !== "result";
    }

    function getQuestion() {
        return session.items[session.index];
    }

    function persistSession() {
        if (!session) return;
        try {
            session.savedAt = Date.now();
            localStorage.setItem(SESSION_KEY, JSON.stringify(session));
            saveStatus.textContent = "Reprise enregistrée sur cet appareil.";
        } catch (error) {
            saveStatus.textContent = "Impossible d’enregistrer la reprise sur cet appareil.";
            console.error("Échec de l’enregistrement local de l’entraînement.", error);
        }
    }

    function clearSavedSession() {
        try {
            localStorage.removeItem(SESSION_KEY);
        } catch (error) {
            console.error("Impossible d’effacer la reprise locale.", error);
        }
    }

    function restoreSavedSession() {
        let serialized;
        try {
            serialized = localStorage.getItem(SESSION_KEY);
        } catch (error) {
            resumeMessage.textContent = "Le navigateur ne permet pas de lire une reprise enregistrée sur cet appareil.";
            resumeBox.hidden = false;
            document.getElementById("resume-button").hidden = true;
            document.getElementById("discard-button").hidden = true;
            console.error("Échec de la lecture de la reprise locale.", error);
            return;
        }
        if (!serialized) return;

        try {
            const saved = JSON.parse(serialized);
            if (!paths[saved.path] || !Array.isArray(saved.items) || saved.items.length !== EXAM_LENGTH ||
                !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= EXAM_LENGTH ||
                !Number.isFinite(saved.timeRemaining) || saved.timeRemaining <= 0) {
                throw new Error("Reprise enregistrée invalide ou expirée.");
            }
            if (Number.isFinite(saved.savedAt)) saved.timeRemaining -= Math.floor((Date.now() - saved.savedAt) / 1000);
            if (saved.timeRemaining <= 0) throw new Error("Le temps de la reprise est écoulé.");
            saved.savedAt = Date.now();
            resumeMessage.textContent = `Un entraînement ${paths[saved.path].label} est en cours (${saved.items.filter((item) => item.graded).length} réponses évaluées).`;
            resumeBox.hidden = false;
            pendingSession = saved;
            session = null;
        } catch (error) {
            clearSavedSession();
            console.error("La reprise enregistrée ne peut pas être restaurée.", error);
        }
    }

    function beginExam(path, savedSession) {
        if (!savedSession) {
            const knowledgePool = path === "naturalisation"
                ? banks.knowledgeBanks.naturalisation
                : banks.knowledgeBanks[path];
            const pickedKnowledge = shuffle(knowledgePool).slice(0, KNOWLEDGE_LENGTH);
            const pickedScenarios = shuffle(banks.scenarios).slice(0, SCENARIO_LENGTH);
            const items = [
                ...pickedKnowledge.map((item) => ({
                    id: item.id || `${path}-${item.theme}-${item.question}`,
                    kind: "knowledge",
                    theme: item.theme,
                    question: item.question,
                    suggestedAnswers: item.suggestedAnswers || [],
                    answer: "",
                    grade: null,
                    revealed: false,
                    graded: false
                })),
                ...pickedScenarios.map((item, index) => {
                    const shuffledOptions = shuffle(item.options.map((text, optionIndex) => ({
                        text,
                        isCorrect: optionIndex === item.correct
                    })));
                    return {
                        id: `scenario-${index}-${item.question}`,
                        kind: "scenario",
                        theme: "Mise en situation pédagogique originale",
                        question: item.question,
                        options: shuffledOptions.map((option) => option.text),
                        correct: shuffledOptions.findIndex((option) => option.isCorrect),
                        explanation: item.explanation,
                        selected: null,
                        graded: false,
                        grade: null
                    };
                })
            ];
            session = {
                path,
                items: shuffle(items),
                index: 0,
                startedAt: Date.now(),
                timeRemaining: DURATION_SECONDS
            };
        } else {
            session = savedSession;
        }
        pendingSession = null;
        showView("exam");
        document.getElementById("exam-path-label").textContent = paths[session.path].label;
        renderQuestion();
        persistSession();
        startTimer();
        questionText.focus();
    }

    function renderSuggestedAnswers(item) {
        suggestedAnswer.replaceChildren();
        if (item.suggestedAnswers.length === 0) return;
        const heading = document.createElement("p");
        heading.textContent = "Suggestions pédagogiques du fichier fourni (non officielles) :";
        suggestedAnswer.append(heading);
        const list = document.createElement("ul");
        item.suggestedAnswers.forEach((answer) => {
            const listItem = document.createElement("li");
            listItem.textContent = answer;
            list.append(listItem);
        });
        suggestedAnswer.append(list);
    }

    function renderScenarioFeedback(item) {
        scenarioFeedback.replaceChildren();
        if (!item.graded) {
            scenarioFeedback.hidden = true;
            return;
        }
        const result = document.createElement("p");
        result.textContent = item.grade ? "Bonne réponse dans cet exercice." : "Réponse à revoir.";
        const correct = document.createElement("p");
        correct.textContent = `Réponse attendue : ${item.options[item.correct]}`;
        correct.className = "correct-answer";
        const explanation = document.createElement("p");
        explanation.textContent = item.explanation;
        scenarioFeedback.append(result, correct, explanation);
        scenarioFeedback.hidden = false;
    }

    function renderQuestion() {
        const item = getQuestion();
        questionText.textContent = item.question;
        questionTheme.textContent = item.theme;
        questionKind.textContent = item.kind === "knowledge"
            ? "Question de connaissances publiée"
            : "Mise en situation originale — non officielle";
        progress.value = session.index + 1;
        progressLabel.textContent = `Question ${session.index + 1} sur ${EXAM_LENGTH}`;
        document.getElementById("previous-button").disabled = session.index === 0;
        document.getElementById("next-button").textContent = session.index === EXAM_LENGTH - 1 ? "Afficher le résultat" : "Suivante";

        knowledgeAnswer.hidden = item.kind !== "knowledge";
        scenarioAnswer.hidden = item.kind !== "scenario";

        if (item.kind === "knowledge") {
            writtenAnswer.value = item.answer;
            const hasSuggestions = item.suggestedAnswers.length > 0;
            revealAnswer.hidden = !hasSuggestions;
            revealAnswer.textContent = item.revealed ? "Masquer la suggestion de réponse" : "Afficher la suggestion de réponse";
            answerSourceNote.textContent = hasSuggestions
                ? "Ces propositions ne sont pas un corrigé officiel. Comparez-les à votre réponse avant de vous auto-évaluer."
                : "Les choix et corrigés de ces questions ne sont pas publiés. Utilisez les fiches officielles avant de vous auto-évaluer.";
            renderSuggestedAnswers(item);
            suggestedAnswer.hidden = !item.revealed || !hasSuggestions;
            document.querySelectorAll(".grade-button").forEach((button) => {
                button.setAttribute("aria-pressed", String(item.graded && button.dataset.grade === (item.grade ? "correct" : "incorrect")));
            });
            gradeStatus.textContent = item.graded
                ? (item.grade ? "Évaluée juste par vous." : "Marquée à revoir par vous.")
                : "Non évaluée.";
        } else {
            scenarioOptions.replaceChildren();
            item.options.forEach((option, index) => {
                const label = document.createElement("label");
                label.className = "option-label";
                if (item.graded && index === item.correct) label.classList.add("is-correct");
                if (item.graded && item.selected === index && !item.grade) label.classList.add("is-incorrect");
                const input = document.createElement("input");
                input.type = "radio";
                input.name = "scenario-option";
                input.value = String(index);
                input.checked = item.selected === index;
                input.disabled = item.graded;
                const text = document.createElement("span");
                text.textContent = option;
                label.append(input, text);
                scenarioOptions.append(label);
            });
            checkScenario.disabled = item.graded;
            renderScenarioFeedback(item);
        }
    }

    function formatTimer() {
        const minutes = Math.floor(session.timeRemaining / 60).toString().padStart(2, "0");
        const seconds = (session.timeRemaining % 60).toString().padStart(2, "0");
        timer.textContent = `${minutes}:${seconds}`;
        timer.classList.toggle("is-low", session.timeRemaining <= 5 * 60);
    }

    function startTimer() {
        window.clearInterval(timerInterval);
        formatTimer();
        timerInterval = window.setInterval(() => {
            session.timeRemaining -= 1;
            formatTimer();
            if (session.timeRemaining <= 0) {
                session.timeRemaining = 0;
                window.clearInterval(timerInterval);
                finishExam(true);
            } else if (session.timeRemaining % 5 === 0) {
                persistSession();
            }
        }, 1000);
    }

    function saveCurrentAnswer() {
        const item = getQuestion();
        if (item.kind === "knowledge") {
            item.answer = writtenAnswer.value;
        } else {
            const selected = scenarioOptions.querySelector('input[name="scenario-option"]:checked');
            item.selected = selected ? Number(selected.value) : null;
        }
        persistSession();
    }

    function goToQuestion(index) {
        saveCurrentAnswer();
        session.index = index;
        renderQuestion();
        persistSession();
        questionText.focus();
    }

    function gradeKnowledge(grade) {
        const item = getQuestion();
        if (!item || item.kind !== "knowledge") return;
        item.answer = writtenAnswer.value;
        if (!item.answer.trim()) {
            gradeStatus.textContent = "Saisissez votre réponse avant de l’évaluer.";
            writtenAnswer.focus();
            return;
        }
        item.grade = grade;
        item.graded = true;
        renderQuestion();
        persistSession();
    }

    function gradeScenario() {
        const item = getQuestion();
        if (!item || item.kind !== "scenario") return;
        const selected = scenarioOptions.querySelector('input[name="scenario-option"]:checked');
        if (!selected) {
            scenarioFeedback.textContent = "Choisissez une réponse avant de la vérifier.";
            scenarioFeedback.hidden = false;
            return;
        }
        item.selected = Number(selected.value);
        item.grade = item.selected === item.correct;
        item.graded = true;
        renderQuestion();
        persistSession();
    }

    function makeReviewItem(item, index) {
        const listItem = document.createElement("li");
        listItem.className = "review-item";
        const heading = document.createElement("h4");
        heading.textContent = `${item.kind === "scenario" ? "Mise en situation" : "Connaissances"} — question ${index + 1}`;
        const question = document.createElement("p");
        question.textContent = item.question;
        const status = document.createElement("p");
        status.textContent = !item.graded ? "Non évaluée — comptée comme non réussie dans le total." : "À revoir.";
        listItem.append(heading, question, status);
        if (item.kind === "scenario") {
            const expected = document.createElement("p");
            expected.textContent = `Réponse attendue : ${item.options[item.correct]} ${item.explanation}`;
            expected.className = "correct-answer";
            listItem.append(expected);
        } else if (item.suggestedAnswers.length > 0) {
            const expected = document.createElement("p");
            expected.textContent = `Suggestions non officielles : ${item.suggestedAnswers.join(" / ")}`;
            listItem.append(expected);
        } else {
            const unavailable = document.createElement("p");
            unavailable.textContent = "Aucun corrigé officiel n’est fourni pour cette question.";
            listItem.append(unavailable);
        }
        return listItem;
    }

    function finishExam(timeExpired) {
        if (!session) return;
        saveCurrentAnswer();
        window.clearInterval(timerInterval);
        const knowledgeItems = session.items.filter((item) => item.kind === "knowledge");
        const scenarioItems = session.items.filter((item) => item.kind === "scenario");
        const knowledgeCorrect = knowledgeItems.filter((item) => item.graded && item.grade).length;
        const scenarioCorrect = scenarioItems.filter((item) => item.graded && item.grade).length;
        const score = knowledgeCorrect + scenarioCorrect;
        const issues = session.items.map((item, index) => ({ item, index }))
            .filter(({ item }) => !item.graded || !item.grade);

        resultSummary.textContent = `${score} / ${EXAM_LENGTH} — seuil indicatif de ${PASS_MARK} / ${EXAM_LENGTH} ${score >= PASS_MARK ? "atteint" : "non atteint"}.`;
        resultCaveat.textContent = `${timeExpired ? "Temps écoulé. " : ""}Questions de connaissances auto-évaluées : ${knowledgeCorrect} / ${KNOWLEDGE_LENGTH}. Mises en situation corrigées automatiquement : ${scenarioCorrect} / ${SCENARIO_LENGTH}. Les réponses non évaluées comptent comme non réussies. Ce résultat n’est pas officiel.`;
        reviewList.replaceChildren();
        issues.forEach(({ item, index }) => reviewList.append(makeReviewItem(item, index)));
        document.getElementById("all-correct").hidden = issues.length > 0;
        session.finishedAt = Date.now();
        session.result = { score, knowledgeCorrect, scenarioCorrect, timeExpired };
        clearSavedSession();
        showView("result");
        document.getElementById("result-title").focus();
    }

    function exportResult() {
        const knowledgeCorrect = session.items.filter((item) => item.kind === "knowledge" && item.graded && item.grade).length;
        const scenarioCorrect = session.items.filter((item) => item.kind === "scenario" && item.graded && item.grade).length;
        const score = knowledgeCorrect + scenarioCorrect;
        const lines = [
            "ENTRAÎNEMENT À L’EXAMEN CIVIQUE — RÉSULTAT INDICATIF",
            `Parcours : ${paths[session.path].label}`,
            `Date : ${new Date().toLocaleString("fr-FR")}`,
            `Score auto-évalué : ${score} / ${EXAM_LENGTH} (seuil indicatif officiel : ${PASS_MARK} / ${EXAM_LENGTH})`,
            `Questions de connaissances marquées justes : ${knowledgeCorrect} / ${KNOWLEDGE_LENGTH}`,
            `Mises en situation originales réussies : ${scenarioCorrect} / ${SCENARIO_LENGTH}`,
            "",
            "DÉTAIL DES RÉPONSES"
        ];
        session.items.forEach((item, index) => {
            lines.push("", `${index + 1}. ${item.question}`, `Évaluation : ${!item.graded ? "non évaluée" : item.grade ? "juste" : "à revoir"}`);
            if (item.kind === "knowledge") {
                lines.push(`Votre réponse : ${item.answer || "(aucune)"}`);
                if (item.suggestedAnswers.length) lines.push(`Suggestions pédagogiques non officielles : ${item.suggestedAnswers.join(" / ")}`);
                else lines.push("Corrigé officiel non publié.");
            } else {
                lines.push(`Votre choix : ${item.selected === null ? "(aucun)" : item.options[item.selected]}`);
                lines.push(`Réponse attendue dans cet exercice original : ${item.options[item.correct]}`, `Explication : ${item.explanation}`);
            }
        });
        lines.push("", "Sources :", "https://formation-civique.interieur.gouv.fr/examen-civique/informations-g%C3%A9n%C3%A9rales-sur-lexamen-civique/", paths[session.path].sourceUrl);
        lines.push("", "Simulation pédagogique non officielle. Les questions CSP/CR n’ont pas de choix ni de corrigé officiel ici ; les suggestions naturalisation proviennent du fichier fourni et ne sont pas officielles. Les mises en situation sont originales.");
        const blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `resultat-examen-civique-${session.path}-${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function abandonExam() {
        if (!window.confirm("Abandonner cet entraînement et effacer la reprise enregistrée ?")) return;
        window.clearInterval(timerInterval);
        session = null;
        clearSavedSession();
        showView("setup");
        resumeBox.hidden = true;
    }

    async function initialize() {
        try {
            const [banksResponse, naturalisationResponse] = await Promise.all([
                fetch("../assets/json/examen-civique-banks.json"),
                fetch("../assets/json/examen-civique-naturalisation.json")
            ]);
            if (!banksResponse.ok || !naturalisationResponse.ok) {
                throw new Error(`Impossible de charger les banques de questions (${banksResponse.status}, ${naturalisationResponse.status}).`);
            }
            banks = await banksResponse.json();
            const naturalisationData = await naturalisationResponse.json();
            validateData(banks, naturalisationData);
            restoreSavedSession();
            document.querySelectorAll(".start-button").forEach((button) => {
                button.disabled = false;
            });
        } catch (error) {
            const message = document.createElement("p");
            message.className = "load-error";
            message.setAttribute("role", "alert");
            message.textContent = `L’entraînement ne peut pas être chargé : ${error.message}`;
            setupView.prepend(message);
            console.error("Échec de l’initialisation de l’entraînement civique.", error);
        }
    }

    document.querySelectorAll(".start-button").forEach((button) => {
        button.disabled = true;
        button.addEventListener("click", () => beginExam(button.dataset.path));
    });
    document.getElementById("resume-button").addEventListener("click", () => {
        const saved = pendingSession;
        if (!saved || saved.timeRemaining <= 0) {
            clearSavedSession();
            resumeBox.hidden = true;
            return;
        }
        if (Number.isFinite(saved.savedAt)) saved.timeRemaining -= Math.floor((Date.now() - saved.savedAt) / 1000);
        if (saved.timeRemaining <= 0) {
            clearSavedSession();
            resumeBox.hidden = true;
            return;
        }
        saved.savedAt = Date.now();
        beginExam(saved.path, saved);
    });
    document.getElementById("discard-button").addEventListener("click", () => {
        clearSavedSession();
        resumeBox.hidden = true;
        pendingSession = null;
        session = null;
    });
    writtenAnswer.addEventListener("input", () => {
        const item = getQuestion();
        item.answer = writtenAnswer.value;
        if (item.graded) {
            item.graded = false;
            item.grade = null;
            gradeStatus.textContent = "Réponse modifiée : évaluez-la à nouveau.";
            document.querySelectorAll(".grade-button").forEach((button) => button.setAttribute("aria-pressed", "false"));
        }
        persistSession();
    });
    document.getElementById("previous-button").addEventListener("click", () => {
        if (session.index > 0) goToQuestion(session.index - 1);
    });
    document.getElementById("next-button").addEventListener("click", () => {
        if (session.index === EXAM_LENGTH - 1) {
            finishExam(false);
        } else {
            goToQuestion(session.index + 1);
        }
    });
    document.getElementById("finish-button").addEventListener("click", () => finishExam(false));
    document.getElementById("abandon-button").addEventListener("click", abandonExam);
    document.getElementById("restart-button").addEventListener("click", () => {
        session = null;
        showView("setup");
    });
    revealAnswer.addEventListener("click", () => {
        const item = getQuestion();
        if (!item || item.kind !== "knowledge" || item.suggestedAnswers.length === 0) return;
        item.revealed = !item.revealed;
        revealAnswer.textContent = item.revealed ? "Masquer la suggestion de réponse" : "Afficher la suggestion de réponse";
        suggestedAnswer.hidden = !item.revealed;
        persistSession();
    });
    document.querySelectorAll(".grade-button").forEach((button) => {
        button.addEventListener("click", () => gradeKnowledge(button.dataset.grade === "correct"));
    });
    scenarioOptions.addEventListener("change", saveCurrentAnswer);
    checkScenario.addEventListener("click", gradeScenario);
    document.getElementById("export-button").addEventListener("click", exportResult);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && session) persistSession();
    });
    window.addEventListener("beforeunload", () => {
        if (session) persistSession();
    });

    initialize();
})();
