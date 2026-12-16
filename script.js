
// REVISION HQ - MAIN JAVASCRIPT

const $ = id => document.getElementById(id);

const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

const load = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

// DATE
$("current-date").textContent = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

// TIMETABLE GENERATOR
let timetable = load("revisionTimetable", []);

function renderTimetable() {
    const output = $("timetable-output");
    output.innerHTML = "";

    timetable.forEach(day => {
        const card = document.createElement("div");
        card.className = "day-card";

        const heading = document.createElement("h3");
        heading.textContent = day.name;
        card.appendChild(heading);

        day.sessions.forEach(session => {
            const item = document.createElement("div");
            item.className = "session";

            const subject = document.createElement("strong");
            subject.textContent = session.subject;

            const time = document.createElement("small");
            time.textContent = session.time;

            item.append(subject, time);
            card.appendChild(item);
        });

        output.appendChild(card);
    });
}

$("generate-timetable").addEventListener("click", () => {
    const days = [...document.querySelectorAll(".day-options input:checked")]
        .map(input => input.value);

    const subjects = [...document.querySelectorAll(".subject-options input:checked")]
        .map(input => input.value);

    const start = $("start-time").value;
    const end = $("end-time").value;
    const duration = Number($("duration").value);

    if (!days.length || !subjects.length) {
        alert("Please select at least one day and one subject.");
        return;
    }

    if (!start || !end) {
        alert("Please enter your start and finish times.");
        return;
    }

    const toMinutes = time => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
    };

    const startMinutes = toMinutes(start);
    const endMinutes = toMinutes(end);

    if (endMinutes <= startMinutes || endMinutes - startMinutes < duration) {
        alert("Your finish time must allow at least one full revision session.");
        return;
    }

    const gap = 10;
    const sessionsPerDay = Math.floor(
        (endMinutes - startMinutes + gap) / (duration + gap)
    );

    if (sessionsPerDay < 1) {
        alert("There isn't enough time for a session.");
        return;
    }

    let subjectIndex = 0;

    timetable = days.map(day => {
        const sessions = [];

        for (let i = 0; i < sessionsPerDay; i++) {
            const sessionStart = startMinutes + i * (duration + gap);
            const sessionEnd = sessionStart + duration;

            if (sessionEnd > endMinutes) break;

            const format = minutes => {
                const h = Math.floor(minutes / 60);
                const m = minutes % 60;
                return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
            };

            sessions.push({
                subject: subjects[subjectIndex % subjects.length],
                time: `${format(sessionStart)} – ${format(sessionEnd)}`
            });

            subjectIndex++;
        }

        return { name: day, sessions };
    });

    save("revisionTimetable", timetable);
    renderTimetable();
    $("timetable-output").scrollIntoView({ behavior: "smooth" });
});

renderTimetable();

// FLASHCARDS
let flashcards = load("revisionFlashcards", []);
let currentCard = 0;
let showingAnswer = false;

function renderFlashcard() {
    const card = flashcards[currentCard];

    $("card-counter").textContent = flashcards.length
        ? `${currentCard + 1} / ${flashcards.length}`
        : "0 / 0";

    if (!card) {
        $("card-subject").textContent = "Your flashcards";
        $("card-question").textContent = "No cards yet";
        $("card-answer").textContent = "Create your first flashcard below!";
        $("card-hint").textContent = "GET STARTED";
        return;
    }

    $("card-subject").textContent = card.subject;
    $("card-question").textContent = showingAnswer ? card.answer : card.question;
    $("card-answer").textContent = "";
    $("card-hint").textContent = showingAnswer ? "ANSWER" : "TAP TO REVEAL";
    $("flip-card").textContent = showingAnswer ? "Show question" : "Reveal answer";
}

function flipCard() {
    if (!flashcards.length) return;
    showingAnswer = !showingAnswer;
    renderFlashcard();
}

$("flashcard").addEventListener("click", flipCard);
$("flip-card").addEventListener("click", flipCard);

$("next-card").addEventListener("click", () => {
    if (!flashcards.length) return;
    currentCard = (currentCard + 1) % flashcards.length;
    showingAnswer = false;
    renderFlashcard();
});

$("previous-card").addEventListener("click", () => {
    if (!flashcards.length) return;
    currentCard = (currentCard - 1 + flashcards.length) % flashcards.length;
    showingAnswer = false;
    renderFlashcard();
});

$("add-card").addEventListener("click", () => {
    const subject = $("new-subject").value.trim();
    const question = $("new-question").value.trim();
    const answer = $("new-answer").value.trim();

    if (!subject || !question || !answer) {
        alert("Please complete all three flashcard fields.");
        return;
    }

    flashcards.push({ subject, question, answer });
    save("revisionFlashcards", flashcards);

    currentCard = flashcards.length - 1;
    showingAnswer = false;

    $("new-subject").value = "";
    $("new-question").value = "";
    $("new-answer").value = "";

    renderFlashcard();
});

renderFlashcard();

// PROGRESS TRACKER
let topics = load("revisionTopics", []);

function renderTopics() {
    const list = $("topic-list");
    list.innerHTML = "";

    topics.forEach((topic, index) => {
        const item = document.createElement("div");
        item.className = "topic-item" + (topic.done ? " done" : "");

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = topic.done;

        checkbox.addEventListener("change", () => {
            topics[index].done = checkbox.checked;
            save("revisionTopics", topics);
            renderTopics();
        });

        const name = document.createElement("span");
        name.textContent = topic.name;

        const subject = document.createElement("small");
        subject.textContent = topic.subject;

        label.append(checkbox, name);

        const remove = document.createElement("button");
        remove.className = "delete-topic";
        remove.textContent = "✕";
        remove.setAttribute("aria-label", "Delete topic");

        remove.addEventListener("click", () => {
            topics.splice(index, 1);
            save("revisionTopics", topics);
            renderTopics();
        });

        item.append(label, subject, remove);
        list.appendChild(item);
    });

    const completed = topics.filter(topic => topic.done).length;
    const percent = topics.length
        ? Math.round(completed / topics.length * 100)
        : 0;

    $("progress-percent").textContent = percent + "%";
    $("progress-bar").style.width = percent + "%";
    $("topic-count").textContent = completed;
}

$("add-topic").addEventListener("click", () => {
    const name = $("topic-name").value.trim();
    const subject = $("topic-subject").value;

    if (!name) {
        alert("Enter a topic first.");
        return;
    }

    topics.push({ name, subject, done: false });
    save("revisionTopics", topics);
    $("topic-name").value = "";
    renderTopics();
});

renderTopics();

// FOCUS TIMER
let timerMinutes = 25;
let remainingSeconds = timerMinutes * 60;
let timerInterval = null;
let running = false;

function displayTimer() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    $("timer-display").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    running = false;
    $("start-timer").textContent = "Start";
}

$("start-timer").addEventListener("click", () => {
    if (running) {
        stopTimer();
        return;
    }

    if (remainingSeconds <= 0) {
        remainingSeconds = timerMinutes * 60;
    }

    running = true;
    $("start-timer").textContent = "Pause";

    timerInterval = setInterval(() => {
        remainingSeconds--;
        displayTimer();

        if (remainingSeconds <= 0) {
            stopTimer();
            $("timer-mode").textContent = "Session complete! Well done.";
            alert("Focus session complete! Great work.");
            let count = Number(load("revisionSessions", 0)) + 1;
            save("revisionSessions", count);
            $("session-count").textContent = count;
        }
    }, 1000);
});

$("reset-timer").addEventListener("click", () => {
    stopTimer();
    remainingSeconds = timerMinutes * 60;
    $("timer-mode").textContent = "Focus session";
    displayTimer();
});

document.querySelectorAll(".preset").forEach(button => {
    button.addEventListener("click", () => {
        stopTimer();
        timerMinutes = Number(button.dataset.minutes);
        remainingSeconds = timerMinutes * 60;
        $("timer-mode").textContent = "Focus session";
        displayTimer();
    });
});

// LOAD SAVED SESSION COUNT
$("session-count").textContent = load("revisionSessions", 0);

console.log("Revision HQ is ready!");
