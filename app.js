/**
 * AetherMind Academy - Application JavaScript Logic
 * Implements client-side SPA routing, local storage persistence,
 * Pomodoro timer, leveling mechanics, quiz/flashcards interactive players,
 * drag-and-drop PDF parser (via pdf.js), search filtering,
 * and integration with the Gemini API (with offline fallbacks).
 */

// --- INITIAL STATE & DEFAULT SEED DATA ---
const DEFAULT_STATE = {
    notes: [
        {
            id: "default-note-1",
            title: "Pengenalan AetherMind Academy",
            content: "Selamat datang di AetherMind Academy! Ini adalah platform belajar tergamifikasi. Anda dapat membuat catatan di sini, atau mengunggah PDF catatan untuk diekstrak secara otomatis. Tekan tombol 'Buat Flashcard (AI)' atau 'Buat Quiz (AI)' untuk menghasilkan materi belajar otomatis. Selesaikan sesi Pomodoro (25 menit belajar, 5 menit istirahat) untuk mendapatkan 50 XP. Berlatih flashcard dan menyelesaikan kuis pilihan ganda juga akan meningkatkan level karakter Aether Anda. Anda dapat memasukkan Gemini API Key di Pengaturan untuk menghubungkan AI pendamping secara nyata.",
            date: new Date().toLocaleDateString('id-ID')
        }
    ],
    flashcards: [
        {
            id: "default-fc-1",
            noteId: "default-note-1",
            front: "Bagaimana cara mendapatkan XP di AetherMind Academy?",
            back: "Anda bisa mendapatkan XP dengan: menulis catatan (+10 XP), membuat flashcard manual (+5 XP), menyelesaikan Pomodoro (+50 XP), melatih flashcard (+2 to +6 XP), serta menyelesaikan kuis pilihan ganda (+10 XP per jawaban benar)."
        },
        {
            id: "default-fc-2",
            noteId: "default-note-1",
            front: "Di mana Anda dapat memasukkan Gemini API Key?",
            back: "Di menu 'Pengaturan' (Settings) di bar menu horizontal. API Key disimpan dengan aman di local storage browser Anda."
        }
    ],
    quizzes: [
        {
            id: "default-quiz-1",
            noteId: "default-note-1",
            title: "Pengenalan AetherMind Academy",
            questions: [
                {
                    question: "Berapa XP yang didapatkan ketika menyelesaikan satu sesi belajar Pomodoro?",
                    options: ["10 XP", "25 XP", "50 XP", "100 XP"],
                    correctAnswerIndex: 2,
                    explanation: "Menyelesaikan sesi Pomodoro 25 menit memberikan hadiah XP terbesar yaitu +50 XP."
                },
                {
                    question: "Di mana data catatan dan flashcard Anda disimpan agar tidak hilang?",
                    options: ["Server Cloud AetherMind", "LocalStorage Browser Anda", "Google Drive", "File Teks Desktop"],
                    correctAnswerIndex: 1,
                    explanation: "Semua data disimpan secara lokal di LocalStorage browser Anda, sehingga tidak akan hilang saat di-refresh atau ditutup."
                }
            ]
        }
    ],
    stats: {
        xp: 0,
        level: 1,
        totalStudyMinutes: 0,
        pomodorosCompleted: 0,
        logs: [
            { id: "log-init", action: "Akun akademi baru dibuat!", xp: 0, time: new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}) }
        ]
    },
    chatHistory: [
        { sender: "ai", text: "Halo Kadet! Saya Aether Tutor. Ketikkan apa saja materi yang ingin Anda tanyakan atau diskusikan. Jika Anda sudah menulis catatan, Anda bisa menggunakannya sebagai basis pembelajaran.", timestamp: new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}) }
    ],
    apiKey: ""
};

// Character Levels Configurations
const CHARACTER_LEVELS = {
    1: {
        name: "Novice Spark",
        desc: "Elemen energi murni yang baru bangkit di akademi. Selesaikan tugas belajar untuk berevolusi!",
        avatar: "assets/avatar_level1.jpg",
        xpRequired: 100
    },
    2: {
        name: "Apprentice Wizard",
        desc: "Kadet magang yang mulai menguasai manipulasi memori dan fokus belajar. Buku sihir pertamanya telah terbuka.",
        avatar: "assets/avatar_level2.jpg",
        xpRequired: 300
    },
    3: {
        name: "Aether Scholar",
        desc: "Cendekiawan futuristik yang mampu mensintesis informasi rumit dengan energi magenta. Dilengkapi kacamata analisis.",
        avatar: "assets/avatar_level3.jpg",
        xpRequired: 600
    },
    4: {
        name: "Sage of AetherMind",
        desc: "Master kebijaksanaan tertinggi. Seluruh memori akademi selaras dengan energi magentanya yang abadi.",
        avatar: "assets/avatar_level4.jpg",
        xpRequired: Infinity
    }
};

// Seed offline templates for simulation (gives high-quality results when user has no API key)
const OFFLINE_AI_TEMPLATES = {
    "fotosintesis": {
        flashcards: [
            { front: "Apakah yang dimaksud dengan fotosintesis?", back: "Proses pembuatan makanan oleh tumbuhan hijau dengan bantuan cahaya matahari, air, dan karbon dioksida menjadi glukosa dan oksigen." },
            { front: "Di bagian sel mana fotosintesis terjadi?", back: "Di dalam Kloroplas, khususnya pada bagian klorofil (zat hijau daun)." },
            { front: "Tuliskan reaksi kimia sederhana fotosintesis!", back: "6CO₂ (Karbon Dioksida) + 6H₂O (Air) + Cahaya -> C₆H₁₂O₆ (Glukosa) + 6O₂ (Oksigen)." }
        ],
        quiz: {
            title: "Quiz Fotosintesis Tumbuhan",
            questions: [
                { question: "Zat hijau daun yang berfungsi menyerap cahaya matahari dalam fotosintesis adalah...", options: ["Klorofil", "Karotenoid", "Sitoplasma", "Stomata"], correctAnswerIndex: 0, explanation: "Klorofil adalah pigmen hijau yang menangkap energi cahaya matahari." },
                { question: "Manakah yang merupakan hasil akhir (produk) dari proses fotosintesis?", options: ["Karbon dioksida & Air", "Glukosa & Oksigen", "Nitrogen & Oksigen", "Karbohidrat & Karbon dioksida"], correctAnswerIndex: 1, explanation: "Fotosintesis menghasilkan glukosa (makanan tumbuhan) dan melepaskan oksigen ke udara." },
                { question: "Gas apa yang diserap tumbuhan dari udara untuk proses fotosintesis?", options: ["Oksigen", "Nitrogen", "Karbon Dioksida", "Hidrogen"], correctAnswerIndex: 2, explanation: "Tumbuhan menyerap Karbon Dioksida (CO2) yang diembuskan manusia/hewan dan hasil pembakaran." }
            ]
        }
    },
    "coulomb": {
        flashcards: [
            { front: "Tuliskan rumus Hukum Coulomb!", back: "F = k * (q1 * q2) / r²" },
            { front: "Apa bunyi Hukum Coulomb?", back: "Gaya tarik-menarik atau tolak-menolak antara dua muatan sebanding dengan besar muatan-muatannya dan berbanding terbalik dengan kuadrat jarak keduanya." }
        ],
        quiz: {
            title: "Quiz Hukum Coulomb (Fisika)",
            questions: [
                { question: "Jika jarak antara dua muatan didekatkan menjadi setengah dari jarak semula, gaya Coulomb akan menjadi...", options: ["2 kali semula", "4 kali semula", "Setengah kali semula", "Seperempat kali semula"], correctAnswerIndex: 1, explanation: "Karena gaya berbanding terbalik dengan kuadrat jarak (1/r²), maka jika jarak menjadi 1/2, gayanya menjadi 1/(1/2)² = 4 kali semula." }
            ]
        }
    },
    "krebs": {
        flashcards: [
            { front: "Di mana letak terjadinya siklus Krebs dalam sel?", back: "Di dalam matriks mitokondria." },
            { front: "Apa produk utama dari satu putaran siklus Krebs?", back: "2 CO₂, 3 NADH, 1 FADH₂, dan 1 ATP (per molekul Asetil KoA)." }
        ],
        quiz: {
            title: "Quiz Siklus Krebs & Respirasi",
            questions: [
                { question: "Senyawa apa yang mengawali siklus Krebs dengan berikatan dengan asam oksaloasetat?", options: ["Asam piruvat", "Asetil Ko-A", "NADH", "Asam sitrat"], correctAnswerIndex: 1, explanation: "Asetil Ko-A (2 atom karbon) bergabung dengan asam oksaloasetat (4 atom karbon) membentuk asam sitrat (6 atom karbon) di awal siklus." }
            ]
        }
    }
};

// --- GLOBAL APP VARIABLE STORAGE ---
let appState = {};
let currentSearchQuery = "";

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    loadState();
    initUI();
    initTimer();
    initTheme();
    initPDFParser();
});

// --- STATE MANAGEMENT ---
function loadState() {
    const savedNotes = localStorage.getItem("aether_notes");
    const savedFCs = localStorage.getItem("aether_flashcards");
    const savedQuizzes = localStorage.getItem("aether_quizzes");
    const savedStats = localStorage.getItem("aether_stats");
    const savedChat = localStorage.getItem("aether_chat_history");
    const savedKey = localStorage.getItem("aether_api_key");

    appState.notes = savedNotes ? JSON.parse(savedNotes) : [...DEFAULT_STATE.notes];
    appState.flashcards = savedFCs ? JSON.parse(savedFCs) : [...DEFAULT_STATE.flashcards];
    appState.quizzes = savedQuizzes ? JSON.parse(savedQuizzes) : [...DEFAULT_STATE.quizzes];
    appState.stats = savedStats ? JSON.parse(savedStats) : {...DEFAULT_STATE.stats};
    appState.chatHistory = savedChat ? JSON.parse(savedChat) : [...DEFAULT_STATE.chatHistory];
    appState.apiKey = savedKey ? atob(savedKey) : "";

    evaluateLevel(false);
}

function saveState() {
    localStorage.setItem("aether_notes", JSON.stringify(appState.notes));
    localStorage.setItem("aether_flashcards", JSON.stringify(appState.flashcards));
    localStorage.setItem("aether_quizzes", JSON.stringify(appState.quizzes));
    localStorage.setItem("aether_stats", JSON.stringify(appState.stats));
    localStorage.setItem("aether_chat_history", JSON.stringify(appState.chatHistory));
    localStorage.setItem("aether_api_key", btoa(appState.apiKey));
}

// XP and Leveling Logic
function awardXP(amount, description) {
    appState.stats.xp += amount;
    
    const timeString = new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'});
    appState.stats.logs.unshift({
        id: "log-" + Date.now(),
        action: description,
        xp: amount,
        time: timeString
    });
    
    if (appState.stats.logs.length > 20) {
        appState.stats.logs.pop();
    }
    
    evaluateLevel(true);
    saveState();
    updateUIWidgets();
}

function evaluateLevel(triggerNotification) {
    let currentXP = appState.stats.xp;
    let oldLevel = appState.stats.level;
    let computedLevel = 1;
    
    if (currentXP <= 100) {
        computedLevel = 1;
    } else if (currentXP <= 300) {
        computedLevel = 2;
    } else if (currentXP <= 600) {
        computedLevel = 3;
    } else {
        computedLevel = 4;
    }
    
    appState.stats.level = computedLevel;
    
    if (triggerNotification && computedLevel > oldLevel) {
        const newRank = CHARACTER_LEVELS[computedLevel].name;
        setTimeout(() => {
            alert(`🎉 SELAMAT! Karakter Aether Anda naik level ke [${newRank}] (Level ${computedLevel})!`);
            playAudioBeep(600, 150);
            setTimeout(() => playAudioBeep(800, 150), 150);
            setTimeout(() => playAudioBeep(1000, 300), 300);
        }, 300);
    }
}

// --- UI ROUTING & SWITCHING ---
function initUI() {
    // Nav menu switching (Matches horizontal bar in referensi.png)
    const navTabs = document.querySelectorAll(".horizontal-tab");
    navTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const tabName = tab.getAttribute("data-tab");
            switchTab(tabName);
        });
    });

    // Theme toggle
    const themeBtn = document.getElementById("theme-toggle");
    themeBtn.addEventListener("click", toggleTheme);

    // Save notes form
    const noteForm = document.getElementById("note-form");
    noteForm.addEventListener("submit", handleSaveNote);

    const cancelEditBtn = document.getElementById("note-cancel-btn");
    cancelEditBtn.addEventListener("click", resetNoteForm);

    // Flashcard manual creator
    const fcForm = document.getElementById("flashcard-form");
    fcForm.addEventListener("submit", handleSaveFlashcard);

    // Flashcards Topic Filter
    const fcFilter = document.getElementById("practice-note-filter");
    fcFilter.addEventListener("change", (e) => {
        renderFlashcardPlayer(e.target.value);
    });

    // Global Search filter input binding
    const searchInput = document.getElementById("global-search");
    searchInput.addEventListener("input", (e) => {
        currentSearchQuery = e.target.value.toLowerCase().trim();
        filterContentBySearch();
    });

    // Chat buttons
    const chatSendBtn = document.getElementById("chat-send-btn");
    chatSendBtn.addEventListener("click", handleChatSend);
    
    const chatInput = document.getElementById("chat-input");
    chatInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleChatSend();
        }
    });

    // Prompt templates chip handler
    const promptChips = document.querySelectorAll(".chip-prompt");
    promptChips.forEach(chip => {
        chip.addEventListener("click", () => {
            chatInput.value = chip.getAttribute("data-prompt");
            chatInput.focus();
        });
    });

    // Settings API Key form
    const saveApiKeyBtn = document.getElementById("save-api-key-btn");
    const apiKeyInput = document.getElementById("api-key-input");
    const toggleKeyBtn = document.getElementById("api-key-toggle-btn");
    
    apiKeyInput.value = appState.apiKey;
    saveApiKeyBtn.addEventListener("click", () => {
        appState.apiKey = apiKeyInput.value.trim();
        saveState();
        updateAPIKeyUIStatus();
        alert("Gemini API Key disimpan!");
    });

    toggleKeyBtn.addEventListener("click", () => {
        if (apiKeyInput.type === "password") {
            apiKeyInput.type = "text";
            toggleKeyBtn.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
        } else {
            apiKeyInput.type = "password";
            toggleKeyBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
        }
    });

    // Backup controls
    document.getElementById("export-data-btn").addEventListener("click", exportBackupData);
    
    const importBtn = document.getElementById("import-data-btn");
    const importInput = document.getElementById("import-file-input");
    importBtn.addEventListener("click", () => importInput.click());
    importInput.addEventListener("change", handleImportBackupData);

    // Danger Reset Data
    document.getElementById("reset-all-btn").addEventListener("click", handleFullReset);

    // Initial render call
    switchTab("dashboard");
    updateAPIKeyUIStatus();
}

function switchTab(tabName) {
    // Toggle nav active highlight
    const navTabs = document.querySelectorAll(".horizontal-tab");
    navTabs.forEach(tab => {
        if (tab.getAttribute("data-tab") === tabName) {
            tab.classList.add("active");
        } else {
            tab.classList.remove("active");
        }
    });

    // Toggle panels visibility
    const panels = document.querySelectorAll(".tab-panel");
    panels.forEach(panel => {
        if (panel.id === `tab-${tabName}`) {
            panel.classList.add("active");
        } else {
            panel.classList.remove("active");
        }
    });

    // Refresh display details for each specific tab
    switch (tabName) {
        case "dashboard":
            renderDashboard();
            break;
        case "notes":
            renderNotesTab();
            break;
        case "flashcards":
            renderFlashcardsTab();
            break;
        case "quizzes":
            renderQuizzesTab();
            break;
        case "ai-chat":
            renderChatTab();
            break;
    }
}

// --- GLOBAL SEARCH BAR FILTERING ---
function filterContentBySearch() {
    // Get currently active tab panel
    const activePanel = document.querySelector(".tab-panel.active");
    if (!activePanel) return;

    if (activePanel.id === "tab-notes") {
        renderNotesTab();
    } else if (activePanel.id === "tab-quizzes") {
        renderQuizzesTab();
    } else if (activePanel.id === "tab-flashcards") {
        // Rerender the active player with search criteria
        const activeFilter = document.getElementById("practice-note-filter").value;
        renderFlashcardPlayer(activeFilter);
    }
}

// --- THEME HANDLER ---
function initTheme() {
    const savedTheme = localStorage.getItem("aether_theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeUI(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("aether_theme", newTheme);
    updateThemeUI(newTheme);
}

function updateThemeUI(theme) {
    const themeBtn = document.getElementById("theme-toggle");
    const themeIcon = themeBtn.querySelector("i");
    if (theme === "dark") {
        themeIcon.className = "fa-solid fa-moon";
    } else {
        themeIcon.className = "fa-solid fa-sun";
    }
}

// --- UPDATE NAVIGATION BAR WIDGETS ---
function updateUIWidgets() {
    const stats = appState.stats;
    const currentLv = stats.level;
    const lvConfig = CHARACTER_LEVELS[currentLv];
    const prevRequired = currentLv === 1 ? 0 : Object.values(CHARACTER_LEVELS)[currentLv - 2].xpRequired;
    const nextRequired = lvConfig.xpRequired;
    
    let percent = 0;
    if (nextRequired !== Infinity) {
        const range = nextRequired - prevRequired;
        const currentProgress = stats.xp - prevRequired;
        percent = Math.max(0, Math.min(100, (currentProgress / range) * 100));
    } else {
        percent = 100;
    }

    // Update Top Navbar Widget
    document.getElementById("nav-level-val").textContent = currentLv;
    document.getElementById("nav-character-name").textContent = lvConfig.name;
    document.getElementById("nav-xp-fill").style.width = `${percent}%`;
    document.getElementById("nav-avatar").src = lvConfig.avatar;

    // Update Top Header Counter
    document.getElementById("total-xp-counter").textContent = stats.xp;
}

// --- Helper: Categorize log entry by action text ---
function getLogCategory(action) {
    const lower = action.toLowerCase();
    if (lower.includes("catatan") || lower.includes("mengekstrak") || lower.includes("menyimpan catatan") || lower.includes("mengedit catatan")) {
        return "catatan";
    }
    if (lower.includes("flashcard") || lower.includes("latihan flashcard") || lower.includes("membuat flashcard")) {
        return "flashcard";
    }
    if (lower.includes("quiz") || lower.includes("kuis") || lower.includes("jawaban benar") || lower.includes("jawaban salah") || lower.includes("kehabisan waktu")) {
        return "quiz";
    }
    if (lower.includes("pomodoro") || lower.includes("istirahat") || (lower.includes("sesi") && lower.includes("belajar"))) {
        return "pomodoro";
    }
    return "lainnya";
}

// --- Helper: Render log list with optional filter ---
function renderLogList(filter) {
    const logList = document.getElementById("xp-log-list");
    const stats = appState.stats;
    
    const hasOnlyInit = stats.logs.length === 1 && stats.logs[0].id === "log-init" && stats.logs[0].xp === 0;
    
    if (stats.logs.length === 0 || hasOnlyInit) {
        logList.innerHTML = `<li class="empty-log">Belum ada aktivitas belajar hari ini. Yuk mulai!</li>`;
        return;
    }

    let filteredLogs = stats.logs;
    if (filter && filter !== "all") {
        filteredLogs = stats.logs.filter(log => getLogCategory(log.action) === filter);
    }

    if (filteredLogs.length === 0) {
        logList.innerHTML = `<li class="empty-log">Tidak ada aktivitas ${filter} ditemukan.</li>`;
        return;
    }

    logList.innerHTML = filteredLogs.map(log => `
        <li>
            <span>${log.action} <span class="xp-time">(${log.time})</span></span>
            <span class="xp-added">${log.xp >= 0 ? '+' : ''}${log.xp} XP</span>
        </li>
    `).join("");
}

// --- 1. DASHBOARD COMPONENT RENDERING ---
function renderDashboard() {
    updateUIWidgets();
    const stats = appState.stats;
    const currentLv = stats.level;
    const lvConfig = CHARACTER_LEVELS[currentLv];
    const prevRequired = currentLv === 1 ? 0 : Object.values(CHARACTER_LEVELS)[currentLv - 2].xpRequired;
    const nextRequired = lvConfig.xpRequired;
    
    let percent = 0;
    if (nextRequired !== Infinity) {
        const range = nextRequired - prevRequired;
        const currentProgress = stats.xp - prevRequired;
        percent = Math.max(0, Math.min(100, (currentProgress / range) * 100));
    } else {
        percent = 100;
    }

    // Dashboard Avatar Card
    document.getElementById("dashboard-avatar").src = lvConfig.avatar;
    document.getElementById("character-rank").textContent = lvConfig.name;
    document.getElementById("character-desc").textContent = lvConfig.desc;
    document.getElementById("char-level-val").textContent = currentLv;
    document.getElementById("char-xp-fill").style.width = `${percent}%`;
    document.getElementById("char-xp-current").textContent = stats.xp;
    document.getElementById("char-xp-next").textContent = nextRequired === Infinity ? "MAX" : `${nextRequired} XP`;

    // Activity log list with current active filter
    const activeFilterBtn = document.querySelector(".log-filter-btn.active");
    const currentFilter = activeFilterBtn ? activeFilterBtn.getAttribute("data-filter") : "all";
    renderLogList(currentFilter);

    // Bind log filter buttons
    document.querySelectorAll(".log-filter-btn").forEach(btn => {
        btn.removeEventListener("click", handleLogFilterClick);
        btn.addEventListener("click", handleLogFilterClick);
    });

    // Statistics indicators
    document.getElementById("stats-notes-count").textContent = appState.notes.length;
    document.getElementById("stats-cards-count").textContent = appState.flashcards.length;
    document.getElementById("stats-time-count").textContent = `${stats.totalStudyMinutes}m`;
    document.getElementById("stats-pomodoro-count").textContent = stats.pomodorosCompleted;
}

// --- Log filter button click handler ---
function handleLogFilterClick(e) {
    const btn = e.currentTarget;
    const filter = btn.getAttribute("data-filter");
    
    document.querySelectorAll(".log-filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    
    renderLogList(filter);
}

// --- 2. NOTES SECTION LOGIC (WITH PDF UPLOAD) ---
function renderNotesTab() {
    const container = document.getElementById("notes-container");
    
    // Search filter
    let filteredNotes = appState.notes;
    if (currentSearchQuery) {
        filteredNotes = appState.notes.filter(note => 
            note.title.toLowerCase().includes(currentSearchQuery) || 
            note.content.toLowerCase().includes(currentSearchQuery)
        );
    }

    if (filteredNotes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-clipboard"></i>
                <p>${currentSearchQuery ? 'Tidak ada catatan yang cocok dengan pencarian Anda.' : 'Belum ada catatan. Silakan tambahkan catatan baru atau unggah PDF catatan di sebelah kiri!'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredNotes.map(note => `
        <div class="note-item" data-id="${note.id}">
            <div class="note-item-header">
                <h4 class="note-item-title">${escapeHTML(note.title)}</h4>
                <span class="note-item-date">${note.date}</span>
            </div>
            <p class="note-item-content">${escapeHTML(note.content)}</p>
            <div class="note-item-actions">
                <button class="btn btn-secondary btn-note-edit" onclick="editNote('${note.id}')"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                <button class="btn btn-danger btn-note-delete" onclick="deleteNote('${note.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
                <button class="btn btn-primary btn-note-fc-ai" onclick="generateFlashcardsAI('${note.id}')"><i class="fa-solid fa-wand-magic-sparkles"></i> Flashcards (AI)</button>
                <button class="btn btn-primary btn-note-quiz-ai" onclick="generateQuizAI('${note.id}')"><i class="fa-solid fa-robot"></i> Buat Quiz (AI)</button>
                <button class="btn btn-secondary btn-note-chat-ai" onclick="chatWithNoteAI('${note.id}')"><i class="fa-solid fa-comments"></i> Tanya AI</button>
            </div>
        </div>
    `).join("");
}

function handleSaveNote(e) {
    e.preventDefault();
    const idField = document.getElementById("note-edit-id").value;
    const titleField = document.getElementById("note-title").value.trim();
    const contentField = document.getElementById("note-content").value.trim();

    if (!titleField || !contentField) return;

    if (idField) {
        // Edit existing
        const noteIndex = appState.notes.findIndex(n => n.id === idField);
        if (noteIndex !== -1) {
            appState.notes[noteIndex].title = titleField;
            appState.notes[noteIndex].content = contentField;
            appState.notes[noteIndex].date = new Date().toLocaleDateString('id-ID') + " (Diedit)";
            awardXP(5, `Mengedit catatan: "${titleField}"`);
        }
    } else {
        // Create new
        const newNote = {
            id: "note-" + Date.now(),
            title: titleField,
            content: contentField,
            date: new Date().toLocaleDateString('id-ID')
        };
        appState.notes.unshift(newNote);
        awardXP(10, `Menyimpan catatan baru: "${titleField}"`);
    }

    saveState();
    renderNotesTab();
    resetNoteForm();
}

function editNote(id) {
    const note = appState.notes.find(n => n.id === id);
    if (!note) return;

    document.getElementById("note-edit-id").value = note.id;
    document.getElementById("note-title").value = note.title;
    document.getElementById("note-content").value = note.content;
    
    document.getElementById("note-save-btn").innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Catatan';
    document.getElementById("note-cancel-btn").classList.remove("hidden");
    
    // Scroll smoothly to form editor top
    document.querySelector(".note-editor-panel").scrollIntoView({ behavior: "smooth" });
}

function deleteNote(id) {
    if (!confirm("Apakah Anda yakin ingin menghapus catatan ini?")) return;
    
    appState.notes = appState.notes.filter(n => n.id !== id);
    saveState();
    renderNotesTab();
}

function resetNoteForm() {
    document.getElementById("note-edit-id").value = "";
    document.getElementById("note-title").value = "";
    document.getElementById("note-content").value = "";
    
    document.getElementById("note-save-btn").innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Simpan Catatan';
    document.getElementById("note-cancel-btn").classList.add("hidden");
}

// Client-Side PDF Text Extractor Logic via pdf.js
function initPDFParser() {
    const dropzone = document.getElementById("pdf-dropzone");
    const fileInput = document.getElementById("pdf-file-input");

    dropzone.addEventListener("click", () => fileInput.click());

    // Drag-over hover feedback effects
    dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
    });

    dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
    });

    dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processPDFFile(files[0]);
        }
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            processPDFFile(e.target.files[0]);
        }
    });
}

function processPDFFile(file) {
    if (!file || file.type !== "application/pdf") {
        alert("Silakan unggah berkas dengan format PDF saja.");
        return;
    }

    showAILoader("Membuka dokumen PDF...", "Mengekstrak teks halaman demi halaman.");

    const fileReader = new FileReader();
    fileReader.onload = function() {
        const typedarray = new Uint8Array(this.result);

        // Configure pdf.js worker URL (using same version from cdnjs)
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';

        // Load document
        pdfjsLib.getDocument(typedarray).promise.then(function(pdf) {
            const maxPages = pdf.numPages;
            const countPromises = [];

            // Extract each page text contents asynchronously
            for (let j = 1; j <= maxPages; j++) {
                const pagePromise = pdf.getPage(j).then(function(page) {
                    return page.getTextContent().then(function(textContent) {
                        return textContent.items.map(function(item) {
                            return item.str;
                        }).join(' ');
                    });
                });
                countPromises.push(pagePromise);
            }

            Promise.all(countPromises).then(function(texts) {
                hideAILoader();
                const extractedText = texts.join('\n\n').trim();
                
                if (extractedText.length === 0) {
                    alert("Tidak dapat mengekstrak teks dari PDF ini. Kemungkinan dokumen berbentuk gambar/scan. Harap gunakan PDF teks.");
                    return;
                }

                // Populate note title with filename, and content with text
                const docTitle = file.name.replace(/\.pdf$/i, '');
                document.getElementById("note-title").value = docTitle;
                document.getElementById("note-content").value = extractedText;

                awardXP(15, `Mengekstrak catatan PDF: "${docTitle}"`);
                alert(`📚 PDF berhasil dibaca! ${maxPages} halaman teks dimuat di formulir editor. Klik 'Simpan Catatan' untuk menyimpan.`);
                
                // Clear input element so it can trigger change again
                document.getElementById("pdf-file-input").value = "";
            });
        }).catch(err => {
            hideAILoader();
            alert("Gagal membaca dokumen PDF: " + err.message);
        });
    };
    fileReader.readAsArrayBuffer(file);
}

// --- 3. FLASHCARDS SECTION LOGIC ---
function renderFlashcardsTab() {
    const select = document.getElementById("flashcard-note-select");
    select.innerHTML = '<option value="">-- Tanpa Catatan (General) --</option>' + 
        appState.notes.map(note => `<option value="${note.id}">${escapeHTML(note.title)}</option>`).join("");

    const filter = document.getElementById("practice-note-filter");
    filter.innerHTML = '<option value="all">Semua Flashcard</option>' + 
        appState.notes.map(note => `<option value="${note.id}">${escapeHTML(note.title)}</option>`).join("");

    renderFlashcardPlayer("all");
}

function handleSaveFlashcard(e) {
    e.preventDefault();
    const noteId = document.getElementById("flashcard-note-select").value;
    const frontText = document.getElementById("flashcard-front").value.trim();
    const backText = document.getElementById("flashcard-back").value.trim();

    if (!frontText || !backText) return;

    const newFC = {
        id: "fc-" + Date.now(),
        noteId: noteId || null,
        front: frontText,
        back: backText
    };

    appState.flashcards.push(newFC);
    awardXP(5, "Membuat flashcard manual");
    saveState();

    document.getElementById("flashcard-front").value = "";
    document.getElementById("flashcard-back").value = "";

    const activeFilter = document.getElementById("practice-note-filter").value;
    renderFlashcardPlayer(activeFilter);
}

// Spaced Repetition Player Engine
let currentPlaylistCards = [];
let currentPlaylistIndex = 0;

function renderFlashcardPlayer(filterValue) {
    const playerContainer = document.getElementById("flashcard-player-container");
    
    // Filters items
    if (filterValue === "all") {
        currentPlaylistCards = [...appState.flashcards];
    } else {
        currentPlaylistCards = appState.flashcards.filter(c => c.noteId === filterValue);
    }

    // Apply active search filter
    if (currentSearchQuery) {
        currentPlaylistCards = currentPlaylistCards.filter(c => 
            c.front.toLowerCase().includes(currentSearchQuery) || 
            c.back.toLowerCase().includes(currentSearchQuery)
        );
    }

    if (currentPlaylistCards.length === 0) {
        playerContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-rectangle-list"></i>
                <p>${currentSearchQuery ? 'Tidak ada flashcard yang cocok dengan kriteria pencarian.' : 'Tidak ada flashcards untuk topik ini. Silakan buat flashcard manual atau ubah catatan Anda menjadi flashcards menggunakan AI!'}</p>
            </div>
        `;
        return;
    }

    if (currentPlaylistIndex >= currentPlaylistCards.length) {
        currentPlaylistIndex = 0;
    }

    renderCurrentPlaylistCard();
}

function renderCurrentPlaylistCard() {
    const playerContainer = document.getElementById("flashcard-player-container");
    const currentCard = currentPlaylistCards[currentPlaylistIndex];
    const totalCards = currentPlaylistCards.length;

    playerContainer.innerHTML = `
        <div class="flashcard-player-wrap">
            <div class="player-progress-indicator">
                <span>Kartu <strong>${currentPlaylistIndex + 1}</strong> dari ${totalCards}</span>
                <button class="btn-text" onclick="deleteCurrentFlashcard('${currentCard.id}')" title="Hapus kartu ini"><i class="fa-solid fa-trash"></i></button>
            </div>

            <div class="flashcard-card-scene" id="fc-scene" onclick="flipActiveCard()">
                <div class="flashcard-card-inner">
                    <!-- Front -->
                    <div class="flashcard-card-face flashcard-card-front">
                        <span class="card-hint">SISI DEPAN (PERTANYAAN)</span>
                        <div class="card-face-content">${escapeHTML(currentCard.front)}</div>
                        <span class="card-flip-prompt"><i class="fa-solid fa-arrows-rotate"></i> Klik untuk Balik</span>
                    </div>
                    <!-- Back -->
                    <div class="flashcard-card-face flashcard-card-back">
                        <span class="card-hint">SISI BELAKANG (JAWABAN)</span>
                        <div class="card-face-content">${escapeHTML(currentCard.back)}</div>
                        <span class="card-flip-prompt"><i class="fa-solid fa-arrows-rotate"></i> Klik untuk Balik</span>
                    </div>
                </div>
            </div>

            <div class="card-rating-actions hidden" id="fc-ratings" onclick="event.stopPropagation()">
                <button class="btn btn-rating-hard" onclick="rateActiveCard('hard')"><i class="fa-regular fa-face-frown"></i> Sulit (+6 XP)</button>
                <button class="btn btn-rating-medium" onclick="rateActiveCard('medium')"><i class="fa-regular fa-face-meh"></i> Sedang (+4 XP)</button>
                <button class="btn btn-rating-easy" onclick="rateActiveCard('easy')"><i class="fa-regular fa-face-smile"></i> Mudah (+2 XP)</button>
            </div>
        </div>
    `;
}

function flipActiveCard() {
    const scene = document.getElementById("fc-scene");
    const ratingGroup = document.getElementById("fc-ratings");
    
    if (scene.classList.contains("is-flipped")) {
        scene.classList.remove("is-flipped");
        ratingGroup.classList.add("hidden");
    } else {
        scene.classList.add("is-flipped");
        ratingGroup.classList.remove("hidden");
    }
}

function rateActiveCard(rating) {
    let xpGained = 2;
    let label = "Mudah";
    
    if (rating === "hard") {
        xpGained = 6;
        label = "Sulit";
    } else if (rating === "medium") {
        xpGained = 4;
        label = "Sedang";
    }

    awardXP(xpGained, `Latihan Flashcard: Menilai "${label}"`);
    playAudioBeep(523.25, 100);
    
    currentPlaylistIndex++;
    if (currentPlaylistIndex >= currentPlaylistCards.length) {
        currentPlaylistIndex = 0;
        alert("🎉 Hebat! Anda telah meninjau seluruh deck flashcard ini. Pembelajaran dimulai kembali dari kartu pertama!");
    }

    renderCurrentPlaylistCard();
}

function deleteCurrentFlashcard(id) {
    if (!confirm("Hapus flashcard ini dari koleksi Anda?")) return;
    
    appState.flashcards = appState.flashcards.filter(c => c.id !== id);
    saveState();
    
    const filter = document.getElementById("practice-note-filter").value;
    renderFlashcardPlayer(filter);
}

// --- 4. QUIZZES SECTION LOGIC ---
let activeQuizObject = null;
let activeQuizIndex = 0;
let activeQuizScore = 0;
let activeQuizTimer = null;
let activeQuizTimeRemaining = 15;

function renderQuizzesTab() {
    const container = document.getElementById("quiz-grid-container");
    const lobbyView = document.getElementById("quiz-lobby-view");
    const activeView = document.getElementById("quiz-active-view");
    const resultView = document.getElementById("quiz-result-view");

    lobbyView.classList.remove("hidden");
    activeView.classList.add("hidden");
    resultView.classList.add("hidden");

    // Search filter
    let filteredQuizzes = appState.quizzes;
    if (currentSearchQuery) {
        filteredQuizzes = appState.quizzes.filter(quiz => 
            quiz.title.toLowerCase().includes(currentSearchQuery)
        );
    }

    if (filteredQuizzes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-graduation-cap"></i>
                <p>${currentSearchQuery ? 'Tidak ada kuis yang cocok dengan pencarian Anda.' : 'Belum ada kuis yang tersedia. Tulis catatan Anda dan tekan tombol \'Buat Quiz (AI)\' untuk melahirkan kuis baru!'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredQuizzes.map(quiz => {
        const associatedNote = appState.notes.find(n => n.id === quiz.noteId);
        const sourceName = associatedNote ? associatedNote.title : "General";
        return `
            <div class="quiz-card">
                <div class="quiz-card-info">
                    <h4>${escapeHTML(quiz.title)}</h4>
                    <p>Sumber: ${escapeHTML(sourceName)}</p>
                </div>
                <div class="quiz-card-meta">
                    <span><i class="fa-solid fa-clipboard-question"></i> ${quiz.questions.length} Soal</span>
                    <span><i class="fa-solid fa-circle-nodes"></i> Maks +${quiz.questions.length * 10 + 15} XP</span>
                </div>
                <button class="btn btn-primary" onclick="startQuiz('${quiz.id}')"><i class="fa-solid fa-play"></i> Mulai Latihan</button>
            </div>
        `;
    }).join("");
}

function startQuiz(quizId) {
    const quiz = appState.quizzes.find(q => q.id === quizId);
    if (!quiz || quiz.questions.length === 0) return;

    activeQuizObject = quiz;
    activeQuizIndex = 0;
    activeQuizScore = 0;

    document.getElementById("quiz-lobby-view").classList.add("hidden");
    document.getElementById("quiz-active-view").classList.remove("hidden");
    document.getElementById("quiz-result-view").classList.add("hidden");
    
    document.getElementById("quiz-quit-btn").onclick = () => {
        if (confirm("Keluar dari kuis? Progress Anda dalam sesi ini akan hilang.")) {
            clearInterval(activeQuizTimer);
            renderQuizzesTab();
        }
    };

    renderActiveQuizQuestion();
}

function renderActiveQuizQuestion() {
    const questionData = activeQuizObject.questions[activeQuizIndex];
    const total = activeQuizObject.questions.length;

    document.getElementById("quiz-current-question-num").textContent = activeQuizIndex + 1;
    document.getElementById("quiz-total-question-num").textContent = total;
    document.getElementById("quiz-question-text").textContent = questionData.question;
    
    const percent = ((activeQuizIndex) / total) * 100;
    document.getElementById("quiz-progress-bar").style.width = `${percent}%`;

    const optionsContainer = document.getElementById("quiz-options-container");
    optionsContainer.innerHTML = questionData.options.map((opt, index) => `
        <button class="quiz-option" onclick="submitQuizAnswer(${index})">${escapeHTML(opt)}</button>
    `).join("");

    document.getElementById("quiz-feedback-banner").className = "quiz-feedback-banner hidden";
    const nextBtn = document.getElementById("quiz-next-btn");
    nextBtn.disabled = true;

    initQuestionTimer();
}

function initQuestionTimer() {
    clearInterval(activeQuizTimer);
    activeQuizTimeRemaining = 15;
    document.getElementById("quiz-timer-val").textContent = activeQuizTimeRemaining;

    activeQuizTimer = setInterval(() => {
        activeQuizTimeRemaining--;
        document.getElementById("quiz-timer-val").textContent = activeQuizTimeRemaining;

        if (activeQuizTimeRemaining <= 0) {
            clearInterval(activeQuizTimer);
            submitQuizAnswer(-1);
        }
    }, 1000);
}

function submitQuizAnswer(selectedIndex) {
    clearInterval(activeQuizTimer);
    const questionData = activeQuizObject.questions[activeQuizIndex];
    const correctIdx = questionData.correctAnswerIndex;
    const optionButtons = document.querySelectorAll("#quiz-options-container .quiz-option");
    
    optionButtons.forEach(btn => btn.disabled = true);

    const isCorrect = selectedIndex === correctIdx;
    
    if (selectedIndex !== -1) {
        if (isCorrect) {
            optionButtons[selectedIndex].classList.add("correct");
            activeQuizScore++;
            awardXP(10, `Quiz Jawaban Benar: "${questionData.question.substring(0,25)}..."`);
            playAudioBeep(659.25, 150);
        } else {
            optionButtons[selectedIndex].classList.add("wrong");
            optionButtons[correctIdx].classList.add("correct");
            awardXP(2, `Quiz Jawaban Salah: "${questionData.question.substring(0,25)}..."`);
            playAudioBeep(220, 250);
        }
    } else {
        optionButtons[correctIdx].classList.add("correct");
        awardXP(0, "Quiz Kehabisan Waktu");
        playAudioBeep(220, 250);
    }

    const feedbackBanner = document.getElementById("quiz-feedback-banner");
    const feedbackTitle = document.getElementById("feedback-title");
    const feedbackDesc = document.getElementById("feedback-desc");

    feedbackBanner.classList.remove("hidden");
    if (isCorrect) {
        feedbackBanner.className = "quiz-feedback-banner is-correct";
        feedbackTitle.textContent = "Luar Biasa! Jawaban Benar";
    } else {
        feedbackBanner.className = "quiz-feedback-banner is-wrong";
        feedbackTitle.textContent = selectedIndex === -1 ? "Waktu Habis!" : "Kurang Tepat!";
    }
    feedbackDesc.textContent = questionData.explanation || `Jawaban yang benar adalah: ${questionData.options[correctIdx]}.`;

    const nextBtn = document.getElementById("quiz-next-btn");
    nextBtn.disabled = false;
    nextBtn.onclick = () => {
        activeQuizIndex++;
        if (activeQuizIndex < activeQuizObject.questions.length) {
            renderActiveQuizQuestion();
        } else {
            finishActiveQuiz();
        }
    };
}

function finishActiveQuiz() {
    document.getElementById("quiz-active-view").classList.add("hidden");
    document.getElementById("quiz-result-view").classList.remove("hidden");

    const total = activeQuizObject.questions.length;
    const accuracy = Math.round((activeQuizScore / total) * 100);
    const scoreText = `${activeQuizScore} / ${total}`;
    
    const completionXP = 15;
    
    document.getElementById("result-score").textContent = scoreText;
    document.getElementById("result-accuracy").textContent = `${accuracy}%`;
    document.getElementById("result-xp").textContent = `+${completionXP} XP`;

    const feedbackTextEl = document.getElementById("quiz-result-feedback");
    if (accuracy === 100) {
        feedbackTextEl.textContent = "Sempurna! Kamu telah memahami materi ini secara menyeluruh.";
    } else if (accuracy >= 70) {
        feedbackTextEl.textContent = "Hebat! Pemahaman kamu sangat kuat. Terus pertahankan!";
    } else {
        feedbackTextEl.textContent = "Ulasan yang bagus! Coba baca catatanmu lagi dan ulangi kuis untuk melatih memori.";
    }

    awardXP(completionXP, `Menyelesaikan Quiz: "${activeQuizObject.title}"`);

    document.getElementById("quiz-complete-finish-btn").onclick = () => {
        renderQuizzesTab();
    };
}

// --- 5. AI CHAT BOT LOGIC ---
function renderChatTab() {
    const chatContainer = document.getElementById("chat-messages-container");
    chatContainer.innerHTML = appState.chatHistory.map(msg => `
        <div class="message ${msg.sender}">
            <div class="message-content">
                ${formatChatMessage(msg.text)}
            </div>
        </div>
    `).join("");
    scrollToChatBottom();
}

function handleChatSend() {
    const input = document.getElementById("chat-input");
    const query = input.value.trim();
    if (!query) return;

    const userMsg = {
        sender: "user",
        text: query,
        timestamp: new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})
    };
    appState.chatHistory.push(userMsg);
    renderChatTab();
    input.value = "";

    const chatContainer = document.getElementById("chat-messages-container");
    const typingBubble = document.createElement("div");
    typingBubble.className = "message ai typing-indicator-bubble";
    typingBubble.innerHTML = `<div class="message-content"><em>Aether AI sedang merenung...</em></div>`;
    chatContainer.appendChild(typingBubble);
    scrollToChatBottom();

    callAetherAI(query, (aiResponse) => {
        const indicator = document.querySelector(".typing-indicator-bubble");
        if (indicator) indicator.remove();

        const aiMsg = {
            sender: "ai",
            text: aiResponse,
            timestamp: new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})
        };
        appState.chatHistory.push(aiMsg);
        saveState();
        renderChatTab();
    });
}

function chatWithNoteAI(noteId) {
    const note = appState.notes.find(n => n.id === noteId);
    if (!note) return;

    switchTab("ai-chat");
    const chatInput = document.getElementById("chat-input");
    chatInput.value = `Saya ingin berdiskusi mengenai catatan saya: "${note.title}". Isi catatannya adalah:\n"${note.content}"\n\nBeri saya penjelasan sederhana atau pertanyaan ulasan singkat dari materi di atas!`;
    chatInput.focus();
}

function scrollToChatBottom() {
    const chatContainer = document.getElementById("chat-messages-container");
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function formatChatMessage(text) {
    let html = escapeHTML(text);
    html = html.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>");
    html = html.replace(/`{3}([\s\S]*?)`{3}/g, (match, code) => `<pre>${code}</pre>`);
    html = html.replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1</strong>');
    return `<p>${html}</p>`;
}

// --- POMODORO TIMER ENGINE ---
let timerInterval = null;
let timerSecondsTotal = 25 * 60;
let timerSecondsElapsed = 0;
let timerRunning = false;
let timerMode = "study";

function initTimer() {
    const startBtn = document.getElementById("timer-start");
    const pauseBtn = document.getElementById("timer-pause");
    const resetBtn = document.getElementById("timer-reset");
    const testModeCheckbox = document.getElementById("test-mode-checkbox");

    startBtn.addEventListener("click", startTimer);
    pauseBtn.addEventListener("click", pauseTimer);
    resetBtn.addEventListener("click", resetTimer);

    testModeCheckbox.addEventListener("change", () => {
        resetTimer();
    });

    updateTimerDisplay();
}

function startTimer() {
    if (timerRunning) return;

    timerRunning = true;
    document.getElementById("timer-start").disabled = true;
    document.getElementById("timer-pause").disabled = false;

    timerInterval = setInterval(() => {
        timerSecondsElapsed++;
        updateTimerDisplay();

        // Increment minutes studied dynamically every 60 seconds of real-time studying
        const isTestMode = document.getElementById("test-mode-checkbox").checked;
        if (!isTestMode && timerMode === "study" && timerSecondsElapsed % 60 === 0) {
            appState.stats.totalStudyMinutes++;
            saveState();
            renderDashboard();
        }

        if (timerSecondsElapsed >= timerSecondsTotal) {
            clearInterval(timerInterval);
            timerRunning = false;
            handleTimerCycleComplete();
        }
    }, 1000);
}

function pauseTimer() {
    if (!timerRunning) return;

    clearInterval(timerInterval);
    timerRunning = false;
    document.getElementById("timer-start").disabled = false;
    document.getElementById("timer-pause").disabled = true;
}

function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSecondsElapsed = 0;
    
    const isTestMode = document.getElementById("test-mode-checkbox").checked;
    
    if (timerMode === "study") {
        timerSecondsTotal = isTestMode ? 5 : 25 * 60;
    } else {
        timerSecondsTotal = isTestMode ? 5 : 5 * 60;
    }

    document.getElementById("timer-start").disabled = false;
    document.getElementById("timer-pause").disabled = true;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const remaining = timerSecondsTotal - timerSecondsElapsed;
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    
    const clockText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    document.getElementById("timer-clock").textContent = clockText;
    
    const labelEl = document.getElementById("timer-label");
    if (timerMode === "study") {
        labelEl.textContent = "Waktu Belajar";
        labelEl.style.color = "var(--magenta-primary)";
    } else {
        labelEl.textContent = "Istirahat Sejenak";
        labelEl.style.color = "var(--success)";
    }

    const ringCircle = document.getElementById("timer-progress-ring");
    const radius = ringCircle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    
    ringCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    
    const fraction = remaining / timerSecondsTotal;
    const offset = circumference * (1 - fraction);
    ringCircle.style.strokeDashoffset = offset;
}

function handleTimerCycleComplete() {
    playAudioBeep(587.33, 300);
    setTimeout(() => playAudioBeep(659.25, 300), 200);
    setTimeout(() => playAudioBeep(880, 500), 400);

    const isTestMode = document.getElementById("test-mode-checkbox").checked;

    if (timerMode === "study") {
        timerMode = "break";
        timerSecondsTotal = isTestMode ? 5 : 5 * 60;
        
        appState.stats.pomodorosCompleted++;
        const addedMinutes = isTestMode ? 25 : 0; // Award 25 mins at completion if in test mode; in normal mode, minutes are added dynamically every 60 seconds of study!
        appState.stats.totalStudyMinutes += addedMinutes;
        
        awardXP(50, "Menyelesaikan sesi Pomodoro (Belajar 25 Min)");
        alert("🎓 Sesi belajar selesai! Waktunya istirahat sejenak 5 menit.");
    } else {
        timerMode = "study";
        timerSecondsTotal = isTestMode ? 5 : 25 * 60;
        
        awardXP(10, "Menyelesaikan sesi Istirahat Pomodoro");
        alert("⚡ Istirahat selesai! Mari kembali fokus belajar.");
    }

    timerSecondsElapsed = 0;
    updateTimerDisplay();
    renderDashboard();
    
    document.getElementById("timer-start").disabled = false;
    document.getElementById("timer-pause").disabled = true;
}

// --- BUILT-IN AI API INTEGRATOR ---

function updateAPIKeyUIStatus() {
    const statusDot = document.querySelector("#chat-api-status .status-dot");
    const statusLabel = document.querySelector("#chat-api-status .status-label");
    const infoBox = document.getElementById("api-key-info-status");

    if (appState.apiKey) {
        statusDot.className = "status-dot online";
        statusLabel.textContent = "Koneksi Gemini AI Aktif";
        if (infoBox) {
            infoBox.innerHTML = `
                <i class="fa-solid fa-circle-check" style="color: var(--success)"></i>
                <span>Gemini API Key tersambung! Fitur pembuatan Flashcard, Quiz, dan Tanya Jawab AI akan di-generate langsung secara cerdas.</span>
            `;
        }
    } else {
        statusDot.className = "status-dot offline";
        statusLabel.textContent = "Simulasi Offline (Atur API Key di Settings)";
        if (infoBox) {
            infoBox.innerHTML = `
                <i class="fa-solid fa-triangle-exclamation text-magenta"></i>
                <span>Saat ini Anda menggunakan <strong>Simulasi AI Offline</strong>. Fitur pembuatan Flashcard/Quiz AI dan tanya-jawab akan memakai template simulasi bawaan.</span>
            `;
        }
    }
}

function callAetherAI(prompt, callback) {
    if (!appState.apiKey) {
        setTimeout(() => {
            const lowerPrompt = prompt.toLowerCase();
            let matchedResponse = "Saya menerima pertanyaan Anda tentang belajar. Maaf, saya sedang beroperasi dalam mode *Offline*. Untuk mendapatkan jawaban dinamis dari model Gemini 2.5 Flash, silakan masukkan **Gemini API Key** Anda di tab **Pengaturan**.\n\nNamun, sebagai asisten akademis Anda, saya sarankan Anda membaca kembali catatan Anda dan membuat flashcards untuk memperkuat ingatan.";
            
            if (lowerPrompt.includes("krebs")) {
                matchedResponse = "Siklus Krebs (atau siklus asam sitrat) adalah rantai reaksi kimia utama dalam matriks mitokondria sel. Proses ini mengoksidasi asetil Ko-A hasil katabolisme karbohidrat, lemak, dan protein menjadi Karbon Dioksida (CO₂), serta menghasilkan pembawa elektron kaya energi berupa NADH dan FADH₂, serta molekul energi langsung ATP. Senyawa penampung pertama di siklus ini adalah asam sitrat.";
            } else if (lowerPrompt.includes("fotosintesis")) {
                matchedResponse = "Fotosintesis adalah reaksi anabolisme pada tumbuhan berklorofil untuk membentuk zat karbohidrat (glukosa) dari Karbon Dioksida dan Air dengan energi yang ditangkap dari cahaya matahari. Reaksinya:\n```6CO2 + 6H2O + Cahaya -> C6H12O6 + 6O2```\nProses ini terbagi menjadi dua tahap utama: Reaksi Terang (pada membran tilakoid, butuh cahaya) dan Reaksi Gelap/Siklus Calvin (pada stroma, tidak butuh cahaya langsung).";
            } else if (lowerPrompt.includes("coulomb")) {
                matchedResponse = "Hukum Coulomb menerangkan gaya listrik di antara dua partikel bermuatan listrik. Rumusnya:\n```F = k * (q1 * q2) / r²```\ndi mana F adalah gaya coulomb (Newton), k konstanta pembanding (9 x 10⁹ N m²/C²), q₁ dan q₂ adalah muatan masing-masing benda (Coulomb), dan r adalah jarak pisah keduanya (meter). Gaya berbanding lurus dengan muatan dan berbanding terbalik dengan kuadrat jarak.";
            } else if (lowerPrompt.includes("proklamasi")) {
                matchedResponse = "Proklamasi Kemerdekaan Indonesia dilaksanakan pada hari Jumat, 17 Agustus 1945 tahun Masehi, atau tanggal 17 Agustus 2605 menurut tahun Jepang, yang dibacakan oleh Soekarno didampingi oleh Mohammad Hatta di Jalan Pegangsaan Timur 56, Jakarta Pusat. Naskah proklamasi disusun di rumah Laksamana Maeda pada malam sebelumnya pasca peristiwa Rengasdengklok.";
            }
            
            callback(matchedResponse);
        }, 1200);
        return;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${appState.apiKey}`;
    const fullPrompt = `Anda adalah Aether Tutor, asisten belajar AI yang ramah di AetherMind Academy. Bantu siswa memahami konsep materi secara rinci, terstruktur, namun mudah dipahami. Gunakan format Markdown yang rapi dalam merespon. Pertanyaan siswa: ${prompt}`;

    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }]
        })
    })
    .then(response => {
        if (!response.ok) throw new Error("Gagal menghubungi server Gemini API. Pastikan API Key valid.");
        return response.json();
    })
    .then(data => {
        if (data.candidates && data.candidates[0].content.parts[0].text) {
            callback(data.candidates[0].content.parts[0].text);
        } else {
            callback("Maaf, format respons AI tidak dikenal.");
        }
    })
    .catch(err => {
        console.error(err);
        callback(`❌ Terjadi kesalahan koneksi: ${err.message}`);
    });
}

function generateFlashcardsAI(noteId) {
    const note = appState.notes.find(n => n.id === noteId);
    if (!note) return;

    showAILoader("Menganalisis paragraf catatan...", "Merumuskan flashcards tanya-jawab interaktif.");

    if (!appState.apiKey) {
        setTimeout(() => {
            let resultFCs = [];
            const noteLower = note.content.toLowerCase();
            
            let templateMatched = false;
            for (const key in OFFLINE_AI_TEMPLATES) {
                if (noteLower.includes(key)) {
                    resultFCs = OFFLINE_AI_TEMPLATES[key].flashcards.map(fc => ({
                        ...fc,
                        id: "fc-ai-" + Date.now() + Math.random(),
                        noteId: note.id
                    }));
                    templateMatched = true;
                    break;
                }
            }

            if (!templateMatched) {
                resultFCs = [
                    {
                        id: "fc-ai-1-" + Date.now(),
                        noteId: note.id,
                        front: `Apa topik utama dari catatan "${note.title}"?`,
                        back: `Topik utama mencakup ringkasan berikut: "${note.content.substring(0, 100)}..."`
                    },
                    {
                        id: "fc-ai-2-" + Date.now(),
                        noteId: note.id,
                        front: `Sebutkan ringkasan materi dari "${note.title}"!`,
                        back: note.content
                    }
                ];
            }

            appState.flashcards = [...appState.flashcards, ...resultFCs];
            saveState();
            hideAILoader();
            awardXP(15, `AI merumuskan ${resultFCs.length} Flashcard dari catatan: "${note.title}"`);
            alert(`🎉 AI berhasil menghasilkan ${resultFCs.length} flashcards baru (Simulasi Offline)! Anda bisa memeriksanya di tab Flashcards.`);
        }, 2000);
        return;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${appState.apiKey}`;
    const structuredPrompt = `
        Tugas Anda adalah membaca materi pelajaran berikut dan mengekstraknya menjadi daftar flashcard interaktif (tanya-jawab terpisah).
        Buat minimal 3 hingga 5 flashcard yang fokus pada konsep penting, rumus, atau fakta kunci dari materi.
        
        Materi Catatan:
        Judul: ${note.title}
        Isi: ${note.content}

        Anda HARUS mengembalikan respons berupa format JSON murni (Array of Object) dengan kunci 'front' dan 'back'. Jangan sertakan format teks markdown lainnya di luar JSON.
        Contoh format output:
        [
          {"front": "Apa nama organel pembangkit energi sel?", "back": "Mitokondria"},
          {"front": "Berapa kecepatan cahaya?", "back": "Sekitar 300.000 km/s"}
        ]
    `;

    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ parts: [{ text: structuredPrompt }] }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        })
    })
    .then(response => {
        if (!response.ok) throw new Error("Gagal memanggil API Gemini. Periksa API Key Anda.");
        return response.json();
    })
    .then(data => {
        hideAILoader();
        const jsonText = data.candidates[0].content.parts[0].text;
        try {
            const parsedArray = JSON.parse(jsonText);
            if (Array.isArray(parsedArray)) {
                const finalCards = parsedArray.map(fc => ({
                    id: "fc-ai-" + Date.now() + Math.random(),
                    noteId: note.id,
                    front: fc.front || "Pertanyaan kosong",
                    back: fc.back || "Jawaban kosong"
                }));
                appState.flashcards = [...appState.flashcards, ...finalCards];
                saveState();
                awardXP(15, `AI merumuskan ${finalCards.length} Flashcard dari catatan: "${note.title}"`);
                alert(`🎉 Sukses! Gemini AI menghasilkan ${finalCards.length} flashcards belajar baru.`);
            } else {
                throw new Error("Format output AI tidak berupa array JSON.");
            }
        } catch (e) {
            console.error(e, jsonText);
            alert("Gagal memproses parsing output JSON dari AI. Coba lagi.");
        }
    })
    .catch(err => {
        hideAILoader();
        alert(`Gagal membuat flashcard: ${err.message}`);
    });
}

function generateQuizAI(noteId) {
    const note = appState.notes.find(n => n.id === noteId);
    if (!note) return;

    showAILoader("Menyusun opsi pengecoh...", "Menghitung kunci jawaban kuis bergaya game.");

    if (!appState.apiKey) {
        setTimeout(() => {
            let resultQuiz = null;
            const noteLower = note.content.toLowerCase();
            
            let templateMatched = false;
            for (const key in OFFLINE_AI_TEMPLATES) {
                if (noteLower.includes(key)) {
                    resultQuiz = {
                        id: "quiz-ai-" + Date.now(),
                        noteId: note.id,
                        title: OFFLINE_AI_TEMPLATES[key].quiz.title,
                        questions: OFFLINE_AI_TEMPLATES[key].quiz.questions
                    };
                    templateMatched = true;
                    break;
                }
            }

            if (!templateMatched) {
                resultQuiz = {
                    id: "quiz-ai-" + Date.now(),
                    noteId: note.id,
                    title: `Kuis - ${note.title}`,
                    questions: [
                        {
                            question: `Berdasarkan catatan "${note.title}", manakah pernyataan yang BENAR?`,
                            options: [
                                `Catatan berisi rangkuman detail materi: "${note.content.substring(0, 40)}..."`,
                                `Materi tidak mengandung informasi belajar apapun`,
                                `Catatan ini ditulis menggunakan bahasa kuno`,
                                `Catatan tidak disimpan di localStorage`
                            ],
                            correctAnswerIndex: 0,
                            explanation: "Jawaban opsi pertama sesuai dengan teks materi yang diinput pada catatan Anda."
                        },
                        {
                            question: `Apa judul dari modul catatan yang sedang diuji ini?`,
                            options: [
                                "Belajar Tanpa Arah",
                                note.title,
                                "AetherMind Sandbox",
                                "Kamus Pintar"
                            ],
                            correctAnswerIndex: 1,
                            explanation: `Judul catatan yang sesuai adalah "${note.title}".`
                        }
                    ]
                };
            }

            appState.quizzes.push(resultQuiz);
            saveState();
            hideAILoader();
            awardXP(15, `AI merancang Quiz baru dari catatan: "${note.title}"`);
            alert(`🎉 AI sukses membuat Quiz Pilihan Ganda (Simulasi Offline)! Selesaikan kuis ini di tab 'Quiz Latihan'.`);
            switchTab("quizzes");
        }, 2000);
        return;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${appState.apiKey}`;
    const structuredPrompt = `
        Tugas Anda adalah membaca materi catatan belajar berikut dan menyusun sebuah kuis pilihan ganda yang interaktif (terdiri dari 3 sampai 5 soal).
        Setiap soal wajib memiliki 4 opsi jawaban, 1 kunci jawaban benar (gunakan indeks 0 untuk opsi pertama, 1 untuk kedua, dst.), serta 1 penjelasan singkat mengapa jawaban tersebut benar.
        
        Materi Catatan:
        Judul: ${note.title}
        Isi: ${note.content}

        Anda HARUS mengembalikan respons berupa format JSON murni (Array of Object) dengan skema pertanyaan berikut tanpa membungkusnya dalam format teks markdown lainnya di luar JSON.
        Skema output JSON:
        [
          {
            "question": "Bunyi pertanyaan...",
            "options": ["Opsi A", "Opsi B", "Opsi C", "Opsi D"],
            "correctAnswerIndex": 1,
            "explanation": "Penjelasan mengapa opsi tersebut benar..."
          }
        ]
    `;

    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ parts: [{ text: structuredPrompt }] }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        })
    })
    .then(response => {
        if (!response.ok) throw new Error("Gagal memanggil API Gemini. Periksa API Key Anda.");
        return response.json();
    })
    .then(data => {
        hideAILoader();
        const jsonText = data.candidates[0].content.parts[0].text;
        try {
            const parsedArray = JSON.parse(jsonText);
            if (Array.isArray(parsedArray)) {
                const finalQuiz = {
                    id: "quiz-ai-" + Date.now(),
                    noteId: note.id,
                    title: `Kuis - ${note.title}`,
                    questions: parsedArray.map(q => ({
                        question: q.question || "Pertanyaan kosong?",
                        options: q.options || ["A", "B", "C", "D"],
                        correctAnswerIndex: typeof q.correctAnswerIndex === 'number' ? q.correctAnswerIndex : 0,
                        explanation: q.explanation || "Penjelasan materi."
                    }))
                };
                appState.quizzes.push(finalQuiz);
                saveState();
                awardXP(15, `AI merancang Quiz baru dari catatan: "${note.title}"`);
                alert(`🎉 Sukses! Gemini AI merumuskan kuis latihan baru berisi ${finalQuiz.questions.length} soal.`);
                switchTab("quizzes");
            } else {
                throw new Error("Format JSON tidak valid.");
            }
        } catch (e) {
            console.error(e, jsonText);
            alert("Gagal memproses parsing output JSON dari AI. Coba lagi.");
        }
    })
    .catch(err => {
        hideAILoader();
        alert(`Gagal membuat quiz: ${err.message}`);
    });
}

function showAILoader(title, subtitle) {
    const overlay = document.getElementById("ai-loading-overlay");
    const subtitleEl = document.getElementById("ai-loading-text");
    if (subtitle) {
        subtitleEl.textContent = subtitle;
    }
    overlay.classList.remove("hidden");
}

function hideAILoader() {
    const overlay = document.getElementById("ai-loading-overlay");
    overlay.classList.add("hidden");
}

// --- UTILITIES & BACKUP HELPERS ---

function playAudioBeep(freq, duration) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.type = "sine";
        oscillator.frequency.value = freq;
        
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration/1000);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + duration/1000);
    } catch (e) {
        console.warn("Audio Context tidak didukung di peramban ini.", e);
    }
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function exportBackupData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `aethermind_backup_${Date.now()}.json`);
    dlAnchorElem.click();
    awardXP(5, "Mengekspor data cadangan belajar");
}

function handleImportBackupData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const importedData = JSON.parse(evt.target.result);
            if (importedData.notes && importedData.flashcards && importedData.stats) {
                appState = importedData;
                saveState();
                alert("Data cadangan berhasil diimpor! Halaman akan memuat ulang.");
                location.reload();
            } else {
                throw new Error("File JSON tidak mengandung data AetherMind yang valid.");
            }
        } catch (err) {
            alert(`Impor gagal: ${err.message}`);
        }
    };
    reader.readAsText(file);
}

function handleFullReset() {
    if (!confirm("⚠️ PERINGATAN! Seluruh data catatan, PDF, kuis, dan level karakter akan dihapus secara permanen.\n\nApakah Anda yakin?")) {
        return;
    }
    localStorage.clear();
    alert("Data berhasil dibersihkan! Aplikasi dimuat ulang.");
    location.reload();
}
