
/* ============================================================
   HAMMOND BIM TECH
   STATICALLY DETERMINATE STRUCTURES
   SHARED INDEX + QUESTION PAGE
   ============================================================ */

(() => {

    "use strict";


    // ========================================================
    // CONFIGURATION
    // ========================================================

    const DATA_URL =
        "/portfolio/structures/statically-determinate/statically-determinate.json";

    const INDEX_URL =
        "/portfolio/structures/statically-determinate/index.html";

    const QUESTION_URL =
        "/portfolio/structures/statically-determinate/question/index.html";


    // ========================================================
    // SHARED DATA
    // ========================================================

    let questions = [];

    let dataBaseURL = null;


    async function loadQuestionData() {

        if (questions.length) {
            return questions;
        }

        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error("Unable to load structural question data.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Structural question data must be an array.");
        }

        questions = data;

        dataBaseURL = new URL(DATA_URL, window.location.origin);

        return questions;

    }


    // Resolve image and notebook paths relative to the site root
    // or relative to the JSON file.

    function resolvePath(path) {

        if (!path) return "";

        return new URL(
            path,
            dataBaseURL || window.location.origin
        ).href;

    }


    // ========================================================
    // INDEX PAGE
    // ========================================================

    async function initialiseIndex() {

        const grid = document.getElementById("sd-question-grid");

        if (!grid) return;

        const count = document.getElementById("sd-count");

        try {

            const data = await loadQuestionData();

            renderQuestionCards(data, grid);

            if (count) {
                count.textContent =
                    `${data.length} ${data.length === 1 ? "calculation" : "calculations"}`;
            }

        } catch (error) {

            console.error("Structural index error:", error);

            grid.replaceChildren();

            const message = document.createElement("p");

            message.className = "sd-error";

            message.textContent =
                "Unable to load structural calculations.";

            grid.appendChild(message);

        }

    }


    // ========================================================
    // CREATE QUESTION CARD
    // ========================================================

    function createQuestionCard(question) {

        const card = document.createElement("a");

        card.className = "sd-question-card";

        card.href =
            `${QUESTION_URL}?code=${encodeURIComponent(question.code)}`;

        card.setAttribute(
            "aria-label",
            `View calculation ${question.code}`
        );


        // Image container

        const imageContainer = document.createElement("div");

        imageContainer.className = "sd-question-image";


        const image = document.createElement("img");

        image.src = resolvePath(question.question);

        image.alt = `Original question ${question.code}`;

        image.loading = "lazy";

        image.decoding = "async";


        imageContainer.appendChild(image);


        // Question code

        const code = document.createElement("span");

        code.className = "sd-question-code";

        code.textContent = question.code;


        // Question heading

        const title = document.createElement("h3");

        title.className = "sd-question-title";

        title.textContent = question.code;


        // View link

        const link = document.createElement("div");

        link.className = "sd-question-link";


        const linkText = document.createElement("span");

        linkText.textContent = "View worked solution";


        const arrow = document.createElement("span");

        arrow.textContent = "↗";

        arrow.setAttribute("aria-hidden", "true");


        link.append(linkText, arrow);


        // Assemble card

        card.append(
            imageContainer,
            code,
            title,
            link
        );

        return card;

    }


    // ========================================================
    // RENDER QUESTION CARDS
    // ========================================================

    function renderQuestionCards(data, grid) {

        grid.replaceChildren();

        if (!data.length) {

            const message = document.createElement("p");

            message.className = "sd-empty";

            message.textContent =
                "No structural calculations published yet.";

            grid.appendChild(message);

            return;

        }


        const fragment = document.createDocumentFragment();

        data.forEach(question => {

            if (!question.code || !question.question) {

                console.warn("Skipping invalid question:", question);

                return;

            }

            fragment.appendChild(
                createQuestionCard(question)
            );

        });

        grid.appendChild(fragment);

    }


    // ========================================================
    // INDIVIDUAL QUESTION PAGE
    // ========================================================

    async function initialiseQuestionPage() {

        const heading = document.getElementById("question-code");

        if (!heading) return;

        try {

            const data = await loadQuestionData();

            const params = new URLSearchParams(
                window.location.search
            );

            const code = params.get("code");

            if (!code) {
                throw new Error("No question code provided.");
            }


            const question = data.find(
                item => item.code === code
            );

            if (!question) {
                throw new Error(`Question not found: ${code}`);
            }


            renderQuestion(question);

        } catch (error) {

            console.error("Question page error:", error);

            heading.textContent = "Question unavailable";

            const main = document.querySelector(".sd-question-page .inner");

            if (main) {

                const message = document.createElement("p");

                message.className = "sd-error";

                message.textContent =
                    "This structural calculation could not be found.";

                main.appendChild(message);

            }

        }

    }


    // ========================================================
    // RENDER QUESTION CONTENT
    // ========================================================

    function renderQuestion(question) {

        // Page title

        document.title =
            `${question.code} | Hammond BIM Tech`;


        // Question heading

        const heading = document.getElementById("question-code");

        if (heading) {
            heading.textContent = question.code;
        }


        // Original question image

        const questionImage =
            document.getElementById("question-image");

        if (questionImage) {

            questionImage.src = resolvePath(question.question);

            questionImage.alt =
                `Original structural engineering question ${question.code}`;

        }


        // Handwritten notes slider

        initialiseNotesSlider(question.notes || []);


        
            // ========================================================
            // JUPYTER NOTEBOOK
            // ========================================================

            const notebookFrame =
                document.getElementById("notebook-frame");

            const notebookOpen =
                document.getElementById("notebook-open");

            if (notebookFrame && question.notebook) {

                const notebookURL = resolvePath(question.notebook);

                notebookFrame.src = notebookURL;

                if (notebookOpen) {
                    notebookOpen.href = notebookURL;
                }

            } else {

                if (notebookFrame) {
                    notebookFrame.hidden = true;
                }

                if (notebookOpen) {
                    notebookOpen.hidden = true;
                }

            }


    }


    // ========================================================
    // HANDWRITTEN NOTES SLIDER
    // ========================================================

    function initialiseNotesSlider(notes) {

        const image = document.getElementById("notes-image");

        const previous = document.getElementById("notes-prev");

        const next = document.getElementById("notes-next");

        const counter = document.getElementById("notes-counter");

        if (!image || !previous || !next || !counter) return;


        // No notes available

        if (!notes.length) {

            image.hidden = true;

            counter.textContent = "No notes available";

            previous.disabled = true;

            next.disabled = true;

            return;

        }


        let currentIndex = 0;


        // Display current image

        function displayNote() {

            image.src = resolvePath(notes[currentIndex]);

            image.alt =
                `Handwritten solution page ${currentIndex + 1}`;

            counter.textContent =
                `${currentIndex + 1} / ${notes.length}`;

            previous.disabled = currentIndex === 0;

            next.disabled = currentIndex === notes.length - 1;

        }


        // Previous page

        previous.addEventListener("click", () => {

            if (currentIndex > 0) {

                currentIndex--;

                displayNote();

            }

        });


        // Next page

        next.addEventListener("click", () => {

            if (currentIndex < notes.length - 1) {

                currentIndex++;

                displayNote();

            }

        });


        displayNote();

    }


    // ========================================================
    // INITIALISE
    // ========================================================

    initialiseIndex();

    initialiseQuestionPage();


})();
