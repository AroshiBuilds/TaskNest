
/* ==========================================
   TASKNEST - STUDENT PRODUCTIVITY DASHBOARD
   script.js
   ========================================== */


/* 1. DOM ELEMENTS */

const addTimetableBtn = document.getElementById("addTimetableBtn");
const timetableList = document.getElementById("timetableList");
const timetableFormContainer = document.getElementById("timetableFormContainer");

const themeToggle = document.getElementById("themeToggle");
const addAssignmentBtn = document.getElementById("addAssignmentBtn");
const assignmentList = document.getElementById("assignmentList");

const totalAssignments = document.getElementById("totalAssignments");
const completedAssignments = document.getElementById("completedAssignments");
const pendingAssignments = document.getElementById("pendingAssignments");
const overallProgress = document.getElementById("overallProgress");
const progressBar = document.getElementById("progressBar");


/* 2. APPLICATION DATA */

let assignments = [];
let timetable = [];

const STORAGE_KEY = "tasknest_assignments";
const THEME_KEY = "tasknest_theme";
const TIMETABLE_KEY = "tasknest_timetable";


/* 3. INITIALIZE APPLICATION */

function initializeApp() {
    loadTheme();
    loadAssignments();
    renderAssignments();
    updateDashboard();

    loadTimetable();
    renderTimetable();
}


/* 4. DARK / LIGHT THEME */

function loadTheme() {
    try {
        const savedTheme = localStorage.getItem(THEME_KEY);

        document.body.classList.toggle(
            "light-theme",
            savedTheme === "light"
        );

    } catch (error) {
        console.error("Could not load theme:", error);
    }
}


function toggleTheme() {
    const isLightTheme = document.body.classList.toggle("light-theme");

    const selectedTheme = isLightTheme ? "light" : "dark";

    try {
        localStorage.setItem(THEME_KEY, selectedTheme);
    } catch (error) {
        console.error("Could not save theme:", error);
    }
}


/* 5. LOAD ASSIGNMENTS */

function loadAssignments() {
    try {
        const savedAssignments = localStorage.getItem(STORAGE_KEY);

        if (!savedAssignments) {
            assignments = [];
            return;
        }

        const parsedAssignments = JSON.parse(savedAssignments);

        if (!Array.isArray(parsedAssignments)) {
            throw new Error("Invalid assignment data.");
        }

        assignments = parsedAssignments.filter(assignment => {
            return (
                assignment &&
                typeof assignment.id === "string" &&
                typeof assignment.title === "string" &&
                typeof assignment.subject === "string" &&
                typeof assignment.description === "string" &&
                typeof assignment.dueDate === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(assignment.dueDate) &&
                isValidDate(assignment.dueDate) &&
                typeof assignment.completed === "boolean"
            );
        });

    } catch (error) {
        console.error("Could not load assignments:", error);
        assignments = [];
    }
}


/* 6. SAVE ASSIGNMENTS */

function saveAssignments() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(assignments)
        );

        return true;

    } catch (error) {
        console.error("Could not save assignments:", error);

        alert("Unable to save assignments. Please check browser storage.");

        return false;
    }
}


/* 7. CREATE ASSIGNMENT FORM */

function createAssignmentForm(assignment = null) {

    const existingForm = document.getElementById("assignmentForm");

    if (existingForm) {
        existingForm.remove();
    }

    const isEditing = assignment !== null;

    const form = document.createElement("form");
    form.id = "assignmentForm";
    form.className = "assignment-form";

    const heading = document.createElement("h3");
    heading.textContent = isEditing
        ? "Edit Assignment"
        : "Add New Assignment";

    form.appendChild(heading);


    function createField(labelText, id, type, value = "") {

        const wrapper = document.createElement("div");
        wrapper.className = "form-group";

        const label = document.createElement("label");
        label.htmlFor = id;
        label.textContent = labelText;

        let input;

        if (type === "textarea") {
            input = document.createElement("textarea");
            input.rows = 3;
        } else {
            input = document.createElement("input");
            input.type = type;
        }

        input.id = id;
        input.name = id;
        input.required = true;
        input.value = value;

        wrapper.appendChild(label);
        wrapper.appendChild(input);
        form.appendChild(wrapper);

        return input;
    }


    const titleInput = createField(
        "Assignment Title",
        "assignmentTitle",
        "text",
        assignment?.title || ""
    );

    titleInput.maxLength = 100;

    const subjectInput = createField(
        "Subject",
        "assignmentSubject",
        "text",
        assignment?.subject || ""
    );

    subjectInput.maxLength = 60;

    const descriptionInput = createField(
        "Description",
        "assignmentDescription",
        "textarea",
        assignment?.description || ""
    );

    descriptionInput.maxLength = 500;

    const dueDateInput = createField(
        "Due Date",
        "assignmentDueDate",
        "date",
        assignment?.dueDate || ""
    );

    dueDateInput.min = getTodayDate();


    const buttonContainer = document.createElement("div");
    buttonContainer.className = "form-actions";

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = isEditing
        ? "Update Assignment"
        : "Save Assignment";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";

    cancelButton.addEventListener("click", () => {
        form.remove();
    });

    buttonContainer.appendChild(saveButton);
    buttonContainer.appendChild(cancelButton);

    form.appendChild(buttonContainer);

    assignmentList.before(form);


    form.addEventListener("submit", function(event) {

        event.preventDefault();

        const title = titleInput.value.trim();
        const subject = subjectInput.value.trim();
        const description = descriptionInput.value.trim();
        const dueDate = dueDateInput.value;

        if (!title || !subject || !description || !dueDate) {
            alert("Please fill in all fields.");
            return;
        }

        if (
            title.length > 100 ||
            subject.length > 60 ||
            description.length > 500
        ) {
            alert("One or more fields exceed the allowed length.");
            return;
        }

        if (!isValidDate(dueDate)) {
            alert("Please enter a valid due date.");
            return;
        }

        if (dueDate < getTodayDate()) {
            alert("Due date cannot be in the past.");
            return;
        }


        if (isEditing) {

            const index = assignments.findIndex(
                item => item.id === assignment.id
            );

            if (index === -1) {
                alert("Assignment not found.");
                return;
            }

            assignments[index] = {
                ...assignments[index],
                title,
                subject,
                description,
                dueDate
            };

        } else {

            assignments.push({
                id: createUniqueId(),
                title,
                subject,
                description,
                dueDate,
                completed: false
            });
        }


        if (saveAssignments()) {
            form.remove();
            renderAssignments();
            updateDashboard();
        }

    });

    titleInput.focus();
}


/* 8. DATE VALIDATION */

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function isValidDate(dateString) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
}


/* 9. GENERATE UNIQUE ID */

function createUniqueId() {
    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 9)
    );
}


/* 10. RENDER ASSIGNMENTS */

function renderAssignments() {

    assignmentList.replaceChildren();

    if (assignments.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.id = "emptyAssignments";
        emptyMessage.textContent =
            "No assignments yet. Add your first assignment!";

        assignmentList.appendChild(emptyMessage);

        return;
    }


    const sortedAssignments = [...assignments].sort(
        (a, b) => a.dueDate.localeCompare(b.dueDate)
    );


    sortedAssignments.forEach(assignment => {

        const card = document.createElement("article");
        card.className = "assignment-card";
        card.dataset.id = assignment.id;

        if (assignment.completed) {
            card.classList.add("completed");
        }


        const title = document.createElement("h3");
        title.textContent = assignment.title;
        card.appendChild(title);


        const subject = document.createElement("p");
        subject.textContent = `Subject: ${assignment.subject}`;
        card.appendChild(subject);


        const description = document.createElement("p");
        description.textContent = assignment.description;
        card.appendChild(description);


        const dueDate = document.createElement("p");
        dueDate.className = "due-date";
        dueDate.textContent =
            `Due: ${formatDate(assignment.dueDate)}`;

        card.appendChild(dueDate);


        const status = document.createElement("p");

        status.textContent = assignment.completed
            ? "Status: Completed"
            : "Status: Pending";

        card.appendChild(status);


        const statusButton = document.createElement("button");
        statusButton.type = "button";

        statusButton.textContent = assignment.completed
            ? "Mark Pending"
            : "Mark Completed";

        statusButton.addEventListener("click", () => {
            toggleAssignmentStatus(assignment.id);
        });

        card.appendChild(statusButton);


        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            createAssignmentForm(assignment);
        });

        card.appendChild(editButton);


        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteAssignment(assignment.id);
        });

        card.appendChild(deleteButton);

        assignmentList.appendChild(card);

    });

}


/* 11. FORMAT DATE */

function formatDate(dateString) {

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}


/* 12. TOGGLE ASSIGNMENT STATUS */

function toggleAssignmentStatus(id) {

    const assignment = assignments.find(
        item => item.id === id
    );

    if (!assignment) return;

    const originalStatus = assignment.completed;

    assignment.completed = !assignment.completed;

    if (saveAssignments()) {
        renderAssignments();
        updateDashboard();
    } else {
        assignment.completed = originalStatus;
    }

}


/* 13. DELETE ASSIGNMENT */

function deleteAssignment(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this assignment?"
    );

    if (!confirmed) return;

    const originalAssignments = assignments;

    assignments = assignments.filter(
        item => item.id !== id
    );

    if (saveAssignments()) {
        renderAssignments();
        updateDashboard();
    } else {
        assignments = originalAssignments;
    }

}


/* 14. UPDATE DASHBOARD */

function updateDashboard() {

    const total = assignments.length;

    const completed = assignments.filter(
        item => item.completed
    ).length;

    const pending = total - completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);


    totalAssignments.textContent = total;
    completedAssignments.textContent = completed;
    pendingAssignments.textContent = pending;
    overallProgress.textContent = `${percentage}%`;

    progressBar.value = percentage;
    progressBar.textContent = `${percentage}%`;

}


/* 15. LOAD TIMETABLE */

function loadTimetable() {

    try {
        const saved = localStorage.getItem(TIMETABLE_KEY);

        if (saved) {

            const parsed = JSON.parse(saved);

            if (!Array.isArray(parsed)) {
                throw new Error("Invalid timetable data.");
            }

            timetable = parsed.filter(session => {
                return (
                    session &&
                    typeof session.id === "string" &&
                    typeof session.subject === "string" &&
                    typeof session.day === "string" &&
                    typeof session.time === "string" &&
                    typeof session.description === "string"
                );
            });

        } else {

            timetable = [
                {
                    id: createUniqueId(),
                    subject: "Mathematics",
                    day: "Daily",
                    date: getTodayDate(),
                    time: "07:00",
                    description: "Practice and problem solving"
                },
                {
                    id: createUniqueId(),
                    subject: "Science",
                    day: "Daily",
                    date: getTodayDate(),
                    time: "09:00",
                    description: "Reading and revision"
                },
                {
                    id: createUniqueId(),
                    subject: "English",
                    day: "Daily",
                    date: getTodayDate(),
                    time: "11:00",
                    description: "Writing and grammar practice"
                },
                {
                    id: createUniqueId(),
                    subject: "Social Science",
                    day: "Daily",
                    date: getTodayDate(),
                    time: "16:00",
                    description: "Study and note-making"
                }
            ];

            saveTimetable();
        }

    } catch (error) {
        console.error("Could not load timetable:", error);
        timetable = [];
    }
}


/* 16. SAVE TIMETABLE */

function saveTimetable() {

    try {
        localStorage.setItem(
            TIMETABLE_KEY,
            JSON.stringify(timetable)
        );

        return true;

    } catch (error) {
        console.error("Could not save timetable:", error);
        alert("Could not save timetable.");

        return false;
    }
}


/* 17. CREATE TIMETABLE FORM */

function createTimetableForm(session = null) {

    timetableFormContainer.replaceChildren();

    const isEditing = session !== null;

    const form = document.createElement("form");
    form.className = "assignment-form";

    const heading = document.createElement("h3");

    heading.textContent = isEditing
        ? "Edit Study Session"
        : "Add Study Session";

    form.appendChild(heading);


    function createField(labelText, id, type, value = "") {

        const wrapper = document.createElement("div");
        wrapper.className = "form-group";

        const label = document.createElement("label");
        label.htmlFor = id;
        label.textContent = labelText;

        const input = document.createElement("input");

        input.type = type;
        input.id = id;
        input.required = true;
        input.value = value;

        wrapper.appendChild(label);
        wrapper.appendChild(input);

        form.appendChild(wrapper);

        return input;
    }


    const subjectInput = createField(
        "Subject",
        "studySubject",
        "text",
        session?.subject || ""
    );

    subjectInput.maxLength = 60;


    // Day dropdown

    const dayWrapper = document.createElement("div");
    dayWrapper.className = "form-group";

    const dayLabel = document.createElement("label");
    dayLabel.htmlFor = "studyDay";
    dayLabel.textContent = "Day";

    const dayInput = document.createElement("select");
    dayInput.id = "studyDay";
    dayInput.required = true;

    [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
        "Daily"
    ].forEach(day => {

        const option = document.createElement("option");

        option.value = day;
        option.textContent = day;

        dayInput.appendChild(option);

    });

    dayInput.value = session?.day || "Monday";

    dayWrapper.appendChild(dayLabel);
    dayWrapper.appendChild(dayInput);

    form.appendChild(dayWrapper);


    // Date field

    const dateInput = createField(
        "Date",
        "studyDate",
        "date",
        session?.date || getTodayDate()
    );


    // Time field

    const timeInput = createField(
        "Time",
        "studyTime",
        "time",
        session?.time || ""
    );


    // Description field

    const descriptionInput = createField(
        "Description",
        "studyDescription",
        "text",
        session?.description || ""
    );

    descriptionInput.maxLength = 200;


    // Buttons

    const actions = document.createElement("div");
    actions.className = "form-actions";

    const saveButton = document.createElement("button");

    saveButton.type = "submit";

    saveButton.textContent = isEditing
        ? "Update"
        : "Save";


    const cancelButton = document.createElement("button");

    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";

    cancelButton.addEventListener("click", () => {
        timetableFormContainer.replaceChildren();
    });


    actions.append(saveButton, cancelButton);

    form.appendChild(actions);

    timetableFormContainer.appendChild(form);


    // Submit form

    form.addEventListener("submit", event => {

        event.preventDefault();

        const subject = subjectInput.value.trim();
        const day = dayInput.value;
        const date = dateInput.value;
        const time = timeInput.value;
        const description = descriptionInput.value.trim();


        if (
            !subject ||
            !day ||
            !date ||
            !time ||
            !description
        ) {
            alert("Please fill in all fields.");
            return;
        }


        if (!isValidDate(date)) {
            alert("Please enter a valid date.");
            return;
        }


        if (subject.length > 60 || description.length > 200) {
            alert("Text is too long.");
            return;
        }


        if (isEditing) {

            const index = timetable.findIndex(
                item => item.id === session.id
            );

            if (index === -1) {
                alert("Study session not found.");
                return;
            }

            timetable[index] = {
                ...timetable[index],
                subject,
                day,
                date,
                time,
                description
            };

        } else {

            timetable.push({
                id: createUniqueId(),
                subject,
                day,
                date,
                time,
                description
            });

        }


        if (saveTimetable()) {

            timetableFormContainer.replaceChildren();

            renderTimetable();

        }

    });

}


/* 18. RENDER TIMETABLE */

function renderTimetable() {

    timetableList.replaceChildren();

    if (timetable.length === 0) {

        const message = document.createElement("p");

        message.textContent = "No study sessions yet.";

        timetableList.appendChild(message);

        return;
    }


    const sorted = [...timetable].sort((a, b) => {
        return a.time.localeCompare(b.time);
    });


    sorted.forEach(session => {

        const card = document.createElement("article");

        card.className = "timetable-item";


        const time = document.createElement("time");

        time.textContent = formatTime(session.time);


        const details = document.createElement("div");


        const subject = document.createElement("h3");

        subject.textContent = session.subject;


        const day = document.createElement("p");

        day.textContent = `Day: ${session.day}`;


        const dateText = document.createElement("p");

        dateText.textContent =
            `Date: ${session.date ? formatDate(session.date) : "Not set"}`;


        const description = document.createElement("p");

        description.textContent = session.description;


        details.append(
            subject,
            day,
            dateText,
            description
        );


        // Edit button

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            createTimetableForm(session);
        });


        // Delete button

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTimetableSession(session.id);
        });


        card.append(
            time,
            details,
            editButton,
            deleteButton
        );

        timetableList.appendChild(card);

    });

}


/* 19. FORMAT TIME */

function formatTime(timeString) {

    if (!/^\d{2}:\d{2}$/.test(timeString)) {
        return timeString;
    }

    const [hours, minutes] = timeString.split(":");

    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

}


/* 20. DELETE TIMETABLE SESSION */

function deleteTimetableSession(id) {

    if (!confirm("Delete this study session?")) {
        return;
    }

    const original = timetable;

    timetable = timetable.filter(
        session => session.id !== id
    );

    if (saveTimetable()) {
        renderTimetable();
    } else {
        timetable = original;
    }

}


/* 21. EVENT LISTENERS */

// Add timetable session.

addTimetableBtn.addEventListener("click", () => {
    createTimetableForm();
});


// Theme toggle.

themeToggle.addEventListener("click", toggleTheme);


// Add assignment.

addAssignmentBtn.addEventListener("click", () => {
    createAssignmentForm();
});


/* 22. START APPLICATION */

initializeApp();
