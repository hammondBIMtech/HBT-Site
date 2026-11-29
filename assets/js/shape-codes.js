(() => {
    "use strict";


    // =========================================================
    // CONFIGURATION
    // =========================================================

    const page = document.getElementById("shape-codes-page");
    const grid = document.getElementById("shape-codes-grid");
    const pagination = document.getElementById("shape-codes-pagination");

    const SHAPE_CODES_URL = "/assets/data/shape-codes.json";

    /*
     * Change this to the deployed FastAPI URL when the API
     * is live.
     *
     * Example:
     *
     * const API_BASE_URL = "https://your-api-domain.com";
     *
     * For local development the FastAPI server normally runs
     * on port 8000.
     */
    const API_BASE_URL =
        window.SHAPE_CODES_API_BASE_URL ||
        "https://hbt-shape-code-api.onrender.com";

    const SHAPES_PER_PAGE = 9;


    // =========================================================
    // STATE
    // =========================================================

    let shapes = [];
    let currentPage = 1;

    let activeShape = null;


    // =========================================================
    // STOP IF PAGE DOES NOT EXIST
    // =========================================================

    if (!page || !grid || !pagination) {
        return;
    }


    // =========================================================
    // API ROUTE MAP
    // =========================================================

    /*
     * The FastAPI project currently exposes these calculators.
     *
     * Shape 16 is deliberately not included because the supplied
     * FastAPI main.py does not currently register /calculators/s16.
     *
     * Shape 44 is included because the API contains s44 and the
     * FastAPI main.py registers /calculators/s44.
     */

    const API_ROUTES = {
        "11": "/calculate/s11",
        "12": "/calculate/s12",

        "13": "/calculators/s13",
        "14": "/calculators/s14",
        "15": "/calculators/s15",

        "21": "/calculators/s21",
        "22": "/calculators/s22",
        "23": "/calculators/s23",
        "24": "/calculators/s24",
        "25": "/calculators/s25",
        "26": "/calculators/s26",
        "27": "/calculators/s27",
        "28": "/calculators/s28",
        "29": "/calculators/s29",

        "31": "/calculators/s31",
        "32": "/calculators/s32",
        "33": "/calculators/s33",
        "34": "/calculators/s34",
        "35": "/calculators/s35",
        "36": "/calculators/s36",

        "41": "/calculators/s41",
        "44": "/calculators/s44",
        "46": "/calculators/s46",
        "47": "/calculators/s47",

        "51": "/calculators/s51",
        "56": "/calculators/s56",

        "63": "/calculators/s63",
        "64": "/calculators/s64",
        "67": "/calculators/s67",

        "75": "/calculators/s75",
        "77": "/calculators/s77",

        "98": "/calculators/s98"
    };


    // =========================================================
    // INPUT DEFINITIONS
    // =========================================================

    /*
     * B1 diameter table supplied by the API project.
     *
     * These are deliberately generated here rather than being
     * manually written into the HTML.
     */

    const BAR_DIAMETERS = [
        6,
        8,
        10,
        12,
        16,
        20,
        25,
        32,
        40,
        50
    ];


    /*
     * Shape 12 is currently the only calculator supplied that
     * requires an additional user input.
     *
     * API:
     *
     * s12(bar_diameter, bend_radius)
     *
     * The bend radius therefore needs its own input.
     *
     * The default bend radius is populated from B1 when the
     * diameter is selected.
     */

    const SHAPE_INPUT_DEFINITIONS = {
        "12": [
            {
                key: "bar_diameter",
                label: "Bar diameter",
                type: "diameter"
            },
            {
                key: "bar_radius",
                label: "Bend radius",
                type: "bend-radius"
            }
        ]
    };


    // =========================================================
    // FETCH SHAPE DATA
    // =========================================================

    async function fetchShapes() {

        grid.textContent = "Loading shape codes...";

        try {

            const response =
                await fetch(SHAPE_CODES_URL);

            if (!response.ok) {

                throw new Error(
                    `HTTP error: ${response.status}`
                );

            }

            const data =
                await response.json();


            if (
                !data ||
                !Array.isArray(data.shapes)
            ) {

                throw new Error(
                    "The shape codes JSON must contain a shapes array."
                );

            }


            shapes = data.shapes;

            renderShapes();

            renderPagination();

        } catch (error) {

            console.error(
                "Could not load shape codes:",
                error
            );

            grid.textContent =
                "Sorry, shape codes could not be loaded.";

            pagination.replaceChildren();

        }
    }


    // =========================================================
    // CREATE ONE SHAPE CARD
    // =========================================================

    function createShapeCard(shape) {

        const card =
            document.createElement("article");

        card.className =
            "shape-code-card";

        card.setAttribute(
            "tabindex",
            "0"
        );

        card.setAttribute(
            "role",
            "button"
        );

        card.setAttribute(
            "aria-label",
            `Open shape code ${shape.shape_code}`
        );


        // -----------------------------------------------------
        // SHAPE CODE
        // -----------------------------------------------------

        const code =
            document.createElement("div");

        code.className =
            "shape-code-number";

        code.textContent =
            `Shape ${shape.shape_code}`;


        // -----------------------------------------------------
        // IMAGE
        // -----------------------------------------------------

        const imageContainer =
            document.createElement("div");

        imageContainer.className =
            "shape-code-image";


        const image =
            document.createElement("img");

        image.src =
            shape.image;

        image.alt =
            `Reinforcement bar shape code ${shape.shape_code}`;

        image.loading =
            "lazy";


        imageContainer.appendChild(image);

        card.append(
            code,
            imageContainer
        );


        // -----------------------------------------------------
        // OPEN CALCULATOR
        // -----------------------------------------------------

        card.addEventListener(
            "click",
            () => {

                openShapeModal(shape);

            }
        );


        // -----------------------------------------------------
        // KEYBOARD ACCESSIBILITY
        // -----------------------------------------------------

        card.addEventListener(
            "keydown",
            event => {

                if (
                    event.key === "Enter" ||
                    event.key === " "
                ) {

                    event.preventDefault();

                    openShapeModal(shape);

                }

            }
        );


        return card;
    }


    // =========================================================
    // OPEN SHAPE MODAL
    // =========================================================

    function openShapeModal(shape) {

        activeShape =
            shape;

        closeExistingModal();

        const overlay =
            document.createElement("div");

        overlay.className =
            "shape-calculator-overlay";

        overlay.setAttribute(
            "role",
            "dialog"
        );

        overlay.setAttribute(
            "aria-modal",
            "true"
        );

        overlay.setAttribute(
            "aria-labelledby",
            "shape-calculator-title"
        );


        // -----------------------------------------------------
        // MODAL
        // -----------------------------------------------------

        const modal =
            document.createElement("div");

        modal.className =
            "shape-calculator-modal";


        // -----------------------------------------------------
        // HEADER
        // -----------------------------------------------------

        const header =
            document.createElement("header");

        header.className =
            "shape-calculator-header";


        const title =
            document.createElement("h2");

        title.id =
            "shape-calculator-title";

        title.textContent =
            `Shape ${shape.shape_code}`;


        const closeButton =
            document.createElement("button");

        closeButton.type =
            "button";

        closeButton.className =
            "shape-calculator-close";

        closeButton.setAttribute(
            "aria-label",
            "Close calculator"
        );

        closeButton.innerHTML =
            "&times;";


        closeButton.addEventListener(
            "click",
            closeShapeModal
        );


        header.append(
            title,
            closeButton
        );


        // -----------------------------------------------------
        // BODY
        // -----------------------------------------------------

        const body =
            document.createElement("div");

        body.className =
            "shape-calculator-body";


        // -----------------------------------------------------
        // LEFT IMAGE PANEL
        // -----------------------------------------------------

        const imagePanel =
            document.createElement("div");

        imagePanel.className =
            "shape-calculator-image-panel";


        const modalImage =
            document.createElement("img");

        modalImage.src =
            shape.image;

        modalImage.alt =
            `Reinforcement bar shape code ${shape.shape_code}`;


        imagePanel.appendChild(
            modalImage
        );


        // -----------------------------------------------------
        // RIGHT CALCULATOR PANEL
        // -----------------------------------------------------

        const calculatorPanel =
            document.createElement("div");

        calculatorPanel.className =
            "shape-calculator-panel";


        const inputSection =
            document.createElement("section");

        inputSection.className =
            "shape-calculator-inputs";


        const inputHeading =
            document.createElement("h3");

        inputHeading.textContent =
            "Input";


        inputSection.appendChild(
            inputHeading
        );


        // -----------------------------------------------------
        // INPUTS
        // -----------------------------------------------------

        const inputDefinitions =
            getInputDefinitions(shape.shape_code);


        inputDefinitions.forEach(
            definition => {

                const field =
                    createInputField(
                        definition
                    );

                inputSection.appendChild(
                    field
                );

            }
        );


        // -----------------------------------------------------
        // RESULTS
        // -----------------------------------------------------

        const resultsSection =
            document.createElement("section");

        resultsSection.className =
            "shape-calculator-results";


        const resultsHeading =
            document.createElement("h3");

        resultsHeading.textContent =
            "Calculated dimensions";


        resultsSection.appendChild(
            resultsHeading
        );


        const resultsContainer =
            document.createElement("div");

        resultsContainer.className =
            "shape-calculator-result-list";

        resultsContainer.id =
            "shape-calculator-results";


        resultsSection.appendChild(
            resultsContainer
        );


        // -----------------------------------------------------
        // CALCULATE BUTTON
        // -----------------------------------------------------

        const calculateButton =
            document.createElement("button");

        calculateButton.type =
            "button";

        calculateButton.className =
            "shape-calculator-submit";

        calculateButton.textContent =
            "Calculate";


        calculateButton.addEventListener(
            "click",
            async () => {

                await calculateShape(
                    shape,
                    inputSection,
                    resultsContainer,
                    calculateButton
                );

            }
        );


        calculatorPanel.append(
            inputSection,
            calculateButton,
            resultsSection
        );


        body.append(
            imagePanel,
            calculatorPanel
        );


        modal.append(
            header,
            body
        );


        overlay.appendChild(
            modal
        );


        // -----------------------------------------------------
        // CLOSE WHEN CLICKING OUTSIDE MODAL
        // -----------------------------------------------------

        overlay.addEventListener(
            "click",
            event => {

                if (
                    event.target === overlay
                ) {

                    closeShapeModal();

                }

            }
        );


        document.body.appendChild(
            overlay
        );


        document.body.classList.add(
            "shape-modal-open"
        );


        // -----------------------------------------------------
        // ESC KEY
        // -----------------------------------------------------

        document.addEventListener(
            "keydown",
            handleModalKeydown
        );


        closeButton.focus();


        // -----------------------------------------------------
        // INITIAL DIAMETER SETUP
        // -----------------------------------------------------

        const diameterSelect =
            modal.querySelector(
                '[data-input-key="bar_diameter"]'
            );


        if (diameterSelect) {

            updateBendRadius(
                diameterSelect.value,
                modal
            );

        }

    }


    // =========================================================
    // GET INPUT DEFINITIONS
    // =========================================================

    function getInputDefinitions(shapeCode) {

        if (
            SHAPE_INPUT_DEFINITIONS[shapeCode]
        ) {

            return SHAPE_INPUT_DEFINITIONS[
                shapeCode
            ];

        }


        /*
         * Every standard shape currently uses
         * bar diameter as its input.
         */

        return [
            {
                key: "bar_diameter",
                label: "Bar diameter",
                type: "diameter"
            }
        ];

    }


    // =========================================================
    // CREATE INPUT FIELD
    // =========================================================

    function createInputField(definition) {

        const wrapper =
            document.createElement("div");

        wrapper.className =
            "shape-calculator-field";


        const label =
            document.createElement("label");

        label.textContent =
            definition.label;


        let input;


        // -----------------------------------------------------
        // BAR DIAMETER SELECT
        // -----------------------------------------------------

        if (
            definition.type === "diameter"
        ) {

            input =
                document.createElement("select");

            input.className =
                "shape-calculator-input";

            input.dataset.inputKey =
                definition.key;


            const placeholder =
                document.createElement("option");

            placeholder.value =
                "";

            placeholder.textContent =
                "Select diameter";

            placeholder.disabled =
                true;

            placeholder.selected =
                true;


            input.appendChild(
                placeholder
            );


            BAR_DIAMETERS.forEach(
                diameter => {

                    const option =
                        document.createElement("option");

                    option.value =
                        String(diameter);

                    option.textContent =
                        `${diameter} mm`;

                    input.appendChild(
                        option
                    );

                }
            );


            input.addEventListener(
                "change",
                event => {

                    const modal =
                        event.target.closest(
                            ".shape-calculator-modal"
                        );

                    updateBendRadius(
                        event.target.value,
                        modal
                    );

                }
            );

        }


        // -----------------------------------------------------
        // BEND RADIUS
        // -----------------------------------------------------

        else if (
            definition.type === "bend-radius"
        ) {

            input =
                document.createElement("input");

            input.type =
                "number";

            input.min =
                "0";

            input.step =
                "1";

            input.placeholder =
                "Enter bend radius";

            input.className =
                "shape-calculator-input";

            input.dataset.inputKey =
                definition.key;

        }


        // -----------------------------------------------------
        // GENERIC INPUT
        // -----------------------------------------------------

        else {

            input =
                document.createElement("input");

            input.type =
                "number";

            input.min =
                "0";

            input.step =
                "1";

            input.className =
                "shape-calculator-input";

            input.dataset.inputKey =
                definition.key;

        }


        wrapper.append(
            label,
            input
        );


        return wrapper;

    }


    // =========================================================
    // UPDATE BEND RADIUS
    // =========================================================

    function updateBendRadius(
        diameter,
        modal
    ) {

        if (!modal || !diameter) {
            return;
        }


        const bendRadiusInput =
            modal.querySelector(
                '[data-input-key="bar_radius"]'
            );


        if (!bendRadiusInput) {
            return;
        }


        const radius =
            getMinimumBendRadius(
                Number(diameter)
            );


        if (
            radius !== null
        ) {

            bendRadiusInput.value =
                radius;

            bendRadiusInput.placeholder =
                `Minimum ${radius} mm`;

        }

    }


    // =========================================================
    // GET MINIMUM BEND RADIUS FROM B1
    // =========================================================

    function getMinimumBendRadius(
        diameter
    ) {

        const bendRadiusTable = {
            6: 12,
            8: 16,
            10: 20,
            12: 24,
            16: 32,
            20: 70,
            25: 87,
            32: 112,
            40: 140,
            50: 175
        };


        return (
            bendRadiusTable[diameter] ??
            null
        );

    }


    // =========================================================
    // CALCULATE SHAPE
    // =========================================================

    async function calculateShape(
        shape,
        inputSection,
        resultsContainer,
        calculateButton
    ) {

        const route =
            API_ROUTES[
                String(shape.shape_code)
            ];


        if (!route) {

            renderError(
                resultsContainer,
                `Shape ${shape.shape_code} does not currently have an API calculator registered.`
            );

            return;

        }


        const inputs =
            inputSection.querySelectorAll(
                "[data-input-key]"
            );


        const payload = {};


        let valid =
            true;


        inputs.forEach(
            input => {

                const key =
                    input.dataset.inputKey;

                const value =
                    input.value;


                if (
                    value === ""
                ) {

                    valid =
                        false;

                    input.classList.add(
                        "invalid"
                    );

                } else {

                    input.classList.remove(
                        "invalid"
                    );

                    payload[key] =
                        Number(value);

                }

            }
        );


        if (!valid) {

            renderError(
                resultsContainer,
                "Please complete all required inputs."
            );

            return;

        }


        calculateButton.disabled =
            true;

        calculateButton.textContent =
            "Calculating...";


        resultsContainer.replaceChildren();


        try {

            const response =
                await fetch(
                    `${API_BASE_URL}${route}`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body:
                            JSON.stringify(payload)
                    }
                );


            if (!response.ok) {

                let errorMessage =
                    `API request failed (${response.status}).`;

                try {

                    const errorData =
                        await response.json();

                    if (
                        errorData.detail
                    ) {

                        errorMessage =
                            errorData.detail;

                    }

                } catch (_) {
                    // Ignore JSON parsing failure.
                }


                throw new Error(
                    errorMessage
                );

            }


            const result =
                await response.json();


            renderResults(
                resultsContainer,
                result
            );


        } catch (error) {

            console.error(
                `Could not calculate shape ${shape.shape_code}:`,
                error
            );


            renderError(
                resultsContainer,
                error.message ||
                "The calculation could not be completed."
            );

        } finally {

            calculateButton.disabled =
                false;

            calculateButton.textContent =
                "Calculate";

        }

    }


    // =========================================================
    // RENDER API RESULTS
    // =========================================================

    function renderResults(
        container,
        result
    ) {

        container.replaceChildren();


        if (
            !result ||
            typeof result !== "object" ||
            Array.isArray(result)
        ) {

            renderError(
                container,
                "The API returned an invalid response."
            );

            return;

        }


        const entries =
            Object.entries(result);


        if (
            entries.length === 0
        ) {

            renderError(
                container,
                "The API returned no calculated dimensions."
            );

            return;

        }


        entries.forEach(
            ([key, value]) => {

                const resultField =
                    document.createElement("div");

                resultField.className =
                    "shape-calculator-result";


                const label =
                    document.createElement("span");

                label.className =
                    "shape-calculator-result-label";

                label.textContent =
                    formatResultLabel(key);


                const valueElement =
                    document.createElement("span");

                valueElement.className =
                    "shape-calculator-result-value";

                valueElement.textContent =
                    formatResultValue(value);


                resultField.append(
                    label,
                    valueElement
                );


                container.appendChild(
                    resultField
                );

            }
        );

    }


    // =========================================================
    // FORMAT RESULT LABEL
    // =========================================================

    function formatResultLabel(key) {

        const labels = {
            "Amin": "A min",
            "Bmin": "B min",
            "Cmin": "C min",
            "Dmin": "D min",
            "Emin": "E min",
            "Fmin": "F min",
            "BRmin": "Minimum bend radius",
            "BFmin": "Minimum former radius",
            "BF": "Former radius"
        };


        return (
            labels[key] ||
            key
        );

    }


    // =========================================================
    // FORMAT RESULT VALUE
    // =========================================================

    function formatResultValue(value) {

        if (
            typeof value === "number"
        ) {

            return `${value} mm`;

        }


        return String(value);

    }


    // =========================================================
    // ERROR MESSAGE
    // =========================================================

    function renderError(
        container,
        message
    ) {

        container.replaceChildren();


        const error =
            document.createElement("div");

        error.className =
            "shape-calculator-error";

        error.textContent =
            message;


        container.appendChild(
            error
        );

    }


    // =========================================================
    // CLOSE EXISTING MODAL
    // =========================================================

    function closeExistingModal() {

        const existing =
            document.querySelector(
                ".shape-calculator-overlay"
            );


        if (existing) {

            existing.remove();

        }

    }


    // =========================================================
    // CLOSE SHAPE MODAL
    // =========================================================

    function closeShapeModal() {

        const overlay =
            document.querySelector(
                ".shape-calculator-overlay"
            );


        if (overlay) {

            overlay.remove();

        }


        document.body.classList.remove(
            "shape-modal-open"
        );


        document.removeEventListener(
            "keydown",
            handleModalKeydown
        );


        activeShape =
            null;

    }


    // =========================================================
    // ESC KEY / MODAL KEYBOARD HANDLING
    // =========================================================

    function handleModalKeydown(event) {

        if (
            event.key === "Escape"
        ) {

            closeShapeModal();

        }

    }


    // =========================================================
    // RENDER CURRENT PAGE
    // =========================================================

    function renderShapes() {

        grid.replaceChildren();


        const startIndex =
            (currentPage - 1) *
            SHAPES_PER_PAGE;


        const pageShapes =
            shapes.slice(
                startIndex,
                startIndex +
                    SHAPES_PER_PAGE
            );


        const fragment =
            document.createDocumentFragment();


        pageShapes.forEach(
            shape => {

                fragment.appendChild(
                    createShapeCard(shape)
                );

            }
        );


        grid.appendChild(
            fragment
        );

    }


    // =========================================================
    // PAGINATION
    // =========================================================

    function renderPagination() {

        pagination.replaceChildren();


        const totalPages =
            Math.ceil(
                shapes.length /
                    SHAPES_PER_PAGE
            );


        if (
            totalPages <= 1
        ) {

            return;

        }


        // -----------------------------------------------------
        // PREVIOUS
        // -----------------------------------------------------

        const previous =
            document.createElement("button");

        previous.type =
            "button";

        previous.textContent =
            "Previous";

        previous.disabled =
            currentPage === 1;


        previous.addEventListener(
            "click",
            () => {

                if (
                    currentPage > 1
                ) {

                    changePage(
                        currentPage - 1
                    );

                }

            }
        );


        pagination.appendChild(
            previous
        );


        // -----------------------------------------------------
        // PAGE NUMBERS
        // -----------------------------------------------------

        for (
            let pageNumber = 1;
            pageNumber <= totalPages;
            pageNumber++
        ) {

            const button =
                document.createElement("button");

            button.type =
                "button";

            button.textContent =
                String(pageNumber);

            button.setAttribute(
                "aria-label",
                `Go to page ${pageNumber}`
            );


            if (
                pageNumber === currentPage
            ) {

                button.classList.add(
                    "active"
                );

                button.disabled =
                    true;

                button.setAttribute(
                    "aria-current",
                    "page"
                );

            }


            button.addEventListener(
                "click",
                () => {

                    changePage(
                        pageNumber
                    );

                }
            );


            pagination.appendChild(
                button
            );

        }


        // -----------------------------------------------------
        // NEXT
        // -----------------------------------------------------

        const next =
            document.createElement("button");

        next.type =
            "button";

        next.textContent =
            "Next";

        next.disabled =
            currentPage === totalPages;


        next.addEventListener(
            "click",
            () => {

                if (
                    currentPage <
                    totalPages
                ) {

                    changePage(
                        currentPage + 1
                    );

                }

            }
        );


        pagination.appendChild(
            next
        );

    }


    // =========================================================
    // CHANGE PAGE
    // =========================================================

    function changePage(
        pageNumber
    ) {

        const totalPages =
            Math.ceil(
                shapes.length /
                    SHAPES_PER_PAGE
            );


        if (
            pageNumber < 1 ||
            pageNumber > totalPages
        ) {

            return;

        }


        currentPage =
            pageNumber;


        renderShapes();

        renderPagination();


        page.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }


    // =========================================================
    // START
    // =========================================================

    fetchShapes();

})();