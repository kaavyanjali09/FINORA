// ===================================
// FINORA - SUPABASE CONNECTION
// ===================================

const SUPABASE_URL = "https://kpfbqzgiqolxoxmajjws.supabase.co";

const SUPABASE_KEY = "sb_publishable_Y7UX3gSH3RZEBfwhYeg33A_ZBkDpb0I";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ===================================
// ANIMATION HELPERS
// ===================================

function animateAmount(elementId, finalAmount) {
    const element = document.getElementById(elementId);
    if (!element) return;

    const duration = 1000;
    const startTime = performance.now();

    function update(currentTime) {
        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent =
            "₹" + (finalAmount * eased).toFixed(2);

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

function animateSection(element) {
    if (!element) return;

    element.classList.remove("finora-enter");
    void element.offsetWidth;
    element.classList.add("finora-enter");
}


// =====================================
// FINORA - LOADING SCREEN
// =====================================

function createFinoraLoader() {
    if (document.getElementById("finoraLoader")) return;

    const loader = document.createElement("div");
    loader.id = "finoraLoader";

    loader.innerHTML = `
        <div class="finora-loader-logo">FINORA</div>
        <div class="finora-spinner"></div>
        <p class="finora-loader-text">Preparing your dashboard...</p>
    `;

    document.body.appendChild(loader);
}

function showFinoraLoader(message = "Preparing your dashboard...") {
    createFinoraLoader();

    const loader = document.getElementById("finoraLoader");
    loader.querySelector(".finora-loader-text").textContent = message;

    loader.classList.add("active");
}

function hideFinoraLoader() {
    const loader = document.getElementById("finoraLoader");

    if (loader) {
        loader.classList.remove("active");
    }
}


// ===================================
// PAGE NAVIGATION
// ===================================

function showSignup() {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("signupPage").style.display = "block";
    animateSection(document.getElementById("signupPage"));
}

function showLogin() {
    document.getElementById("signupPage").style.display = "none";
    document.getElementById("loginPage").style.display = "block";
    animateSection(document.getElementById("loginPage"));
}

async function showDashboard() {
    showFinoraLoader("Preparing your dashboard...");

    document.getElementById("loginPage").style.display = "none";
    document.getElementById("signupPage").style.display = "none";

    const dashboard = document.getElementById("dashboardPage");
    dashboard.style.display = "block";
    animateSection(dashboard);

    try {
        await loadTransactions();

        // Give the loading screen a brief moment to appear
        await new Promise(resolve => setTimeout(resolve, 700));

    } finally {
        hideFinoraLoader();
    }

    animateDashboardContent();
}


// ===================================
// CHECK SESSION
// ===================================

async function checkSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    if (data.session) {
        await showDashboard();
    } else {
        document.getElementById("dashboardPage").style.display = "none";
        document.getElementById("loginPage").style.display = "block";
    }
}


// ===================================
// SIGNUP
// ===================================

document.getElementById("signupForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const fullName = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    const { error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
            data: { full_name: fullName }
        }
    });

    if (error) {
        alert(error.message);
        return;
    }

    alert("Signup successful! Please verify your email.");
    this.reset();
    showLogin();
});


// ===================================
// LOGIN
// ===================================

document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const loginButton = this.querySelector('button[type="submit"]');

    const originalText = loginButton
        ? loginButton.innerHTML
        : "Login";

    if (loginButton) {
        loginButton.disabled = true;
        loginButton.innerHTML =
            '<span class="finora-button-spinner"></span>Logging in...';
    }

    try {
        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            alert(error.message);
            return;
        }

        this.reset();
        await showDashboard();

    } catch (error) {
        console.error("Login / Dashboard error:", error);
        console.error("Ërror details:", error?.message);

    } finally {
        if (loginButton) {
            loginButton.disabled = false;
            loginButton.innerHTML = originalText;
        }
    }
});


// ===================================
// LOGOUT
// ===================================

async function logout() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    document.getElementById("dashboardPage").style.display = "none";
    document.getElementById("loginPage").style.display = "block";

    animateSection(document.getElementById("loginPage"));
    alert("Logged out successfully!");
}


// ===================================
// FORGOT PASSWORD
// ===================================

async function forgotPassword() {
    const email = document.getElementById("loginEmail").value.trim();

    if (!email) {
        alert("Please enter your email address first!");
        return;
    }

    const { error } = await supabaseClient.auth.resetPasswordForEmail(
        email,
        { redirectTo: window.location.origin }
    );

    if (error) {
        alert(error.message);
        return;
    }

    alert("Password reset link sent to your email!");
}


// ===================================
// OPEN / CLOSE ADD FORM
// ===================================

function openTransactionForm() {
    const form = document.getElementById("addTransactionForm");

    form.style.display =
        form.style.display === "block" ? "none" : "block";

    if (form.style.display === "block") {
        animateSection(form);
    }
}


// ===================================
// LOAD TRANSACTIONS
// ===================================

async function loadTransactions() {
    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        console.error("User error:", userError);
        return;
    }

    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("transaction_date", { ascending: false });

    if (error) {
        console.error("Transaction loading error:", error);
        alert("Could not load transactions: " + error.message);
        return;
    }

    let totalIncome = 0;
    let totalExpenses = 0;
    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const categoryTotals = {};

    data.forEach(item => {
        const amount = Number(item.amount);

        if (item.type === "income") {
            totalIncome += amount;
        } else if (item.type === "expense") {
            totalExpenses += amount;

            const category = item.category || "Other";
            categoryTotals[category] =
                (categoryTotals[category] || 0) + amount;
        }

        const transactionDate = new Date(
            item.transaction_date + "T00:00:00"
        );

        if (
            transactionDate.getMonth() === currentMonth &&
            transactionDate.getFullYear() === currentYear
        ) {
            if (item.type === "income") {
                monthlyIncome += amount;
            } else if (item.type === "expense") {
                monthlyExpenses += amount;
            }
        }
    });

    const balance = totalIncome - totalExpenses;

    animateAmount("totalBalance", balance);
    animateAmount("totalIncome", totalIncome);
    animateAmount("totalExpense", totalExpenses);

    const transactionList = document.getElementById("transactionList");

    if (data.length === 0) {
        transactionList.innerHTML = `
            <div class="empty-state">
                <p>No transactions yet.</p>
                <p>Add your first transaction!</p>
            </div>
        `;
    } else {
        transactionList.innerHTML = data.map(item => {
            const safeDescription = escapeHTML(item.description || "");
            const safeCategory = escapeHTML(item.category || "Other");
            const safeDate = escapeHTML(item.transaction_date || "");

            const amount = Number(item.amount).toFixed(2);
            const sign = item.type === "income" ? "+" : "-";
            const color = item.type === "income" ? "green" : "red";

            return `
                <div class="transaction-item">
                    <div>
                        <h3>${safeDescription}</h3>
                        <p>${safeCategory}</p>
                        <small>${safeDate}</small>
                    </div>

                    <div>
                        <h3 style="color:${color}">
                            ${sign} ₹${amount}
                        </h3>

                        <div class="transaction-actions">
                            <button
                                class="edit-btn"
                                onclick="editTransaction('${item.id}')">
                                Edit
                            </button>

                            <button
                                class="delete-btn"
                                onclick="deleteTransaction('${item.id}')">
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    updateMonthlyChart(monthlyIncome, monthlyExpenses);
    updateCategoryChart(categoryTotals);
}


// ===================================
// HTML SECURITY
// ===================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}


// ===================================
// ADD TRANSACTION
// ===================================

document.getElementById("addTransactionForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const type = document.getElementById("type").value;
    const description = document.getElementById("description").value.trim();
    const category = document.getElementById("category").value;
    const amount = Number(document.getElementById("amount").value);
    const date = document.getElementById("date").value;

    if (
        !type || !description || !category || !date ||
        !Number.isFinite(amount) || amount <= 0
    ) {
        alert("Please enter valid transaction details!");
        return;
    }

    const { error } = await supabaseClient
        .from("transactions")
        .insert([{
            user_id: user.id,
            type,
            description,
            category,
            amount,
            transaction_date: date
        }]);

    if (error) {
        console.error(error);
        alert("Could not add transaction: " + error.message);
        return;
    }

    alert("Transaction added successfully!");

    this.reset();
    this.style.display = "none";

    await loadTransactions();
});


// ===================================
// DELETE TRANSACTION
// ===================================

async function deleteTransaction(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const { error } = await supabaseClient
        .from("transactions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

    if (error) {
        alert(error.message);
        return;
    }

    alert("Transaction deleted successfully!");
    await loadTransactions();
}


// ===================================
// EDIT TRANSACTION
// ===================================

async function editTransaction(id) {
    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

    if (error) {
        alert(error.message);
        return;
    }

    document.getElementById("editId").value = data.id;
    document.getElementById("editType").value = data.type;
    document.getElementById("editDescription").value = data.description;
    document.getElementById("editCategory").value = data.category || "Other";
    document.getElementById("editAmount").value = data.amount;
    document.getElementById("editDate").value = data.transaction_date;

    const editForm = document.getElementById("editTransactionForm");
    editForm.style.display = "block";
    animateSection(editForm);

    editForm.scrollIntoView({ behavior: "smooth" });
}


// ===================================
// CLOSE EDIT FORM
// ===================================

function closeEditForm() {
    document.getElementById("editTransactionForm").style.display = "none";
}


// ===================================
// UPDATE TRANSACTION
// ===================================

document.getElementById("editTransactionForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const id = document.getElementById("editId").value;
    const type = document.getElementById("editType").value;
    const description = document.getElementById("editDescription").value.trim();
    const category = document.getElementById("editCategory").value;
    const amount = Number(document.getElementById("editAmount").value);
    const date = document.getElementById("editDate").value;

    if (
        !description || !category || !date ||
        !Number.isFinite(amount) || amount <= 0
    ) {
        alert("Please enter valid transaction details!");
        return;
    }

    const { error } = await supabaseClient
        .from("transactions")
        .update({
            type,
            description,
            category,
            amount,
            transaction_date: date
        })
        .eq("id", id)
        .eq("user_id", user.id);

    if (error) {
        alert(error.message);
        return;
    }

    alert("Transaction updated successfully!");

    this.reset();
    closeEditForm();

    await loadTransactions();
});


// ===================================
// MONTHLY OVERVIEW CHART
// ===================================

function updateMonthlyChart(income, expenses) {
    const canvas = document.getElementById("monthlyChart");

    if (!canvas || typeof Chart === "undefined") return;

    const existingChart = Chart.getChart(canvas);

    if (existingChart) existingChart.destroy();

    new Chart(canvas, {
        type: "bar",

        data: {
            labels: ["Income", "Expenses"],
            datasets: [{
                label: "Amount (₹)",
                data: [income, expenses],
                backgroundColor: ["#22c55e", "#ef4444"],
                borderRadius: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            animation: {
                duration: 1400,
                easing: "easeOutQuart"
            },

            plugins: {
                legend: { display: false }
            },

            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}


// ===================================
// CATEGORY-WISE EXPENSE CHART
// ===================================

function updateCategoryChart(categoryTotals) {
    const canvas = document.getElementById("categoryChart");

    if (!canvas || typeof Chart === "undefined") return;

    const existingChart = Chart.getChart(canvas);

    if (existingChart) existingChart.destroy();

    let labels = Object.keys(categoryTotals);
    let values = Object.values(categoryTotals);

    let colors = [
        "#8b5cf6",
        "#6366f1",
        "#22c55e",
        "#f59e0b",
        "#ef4444",
        "#06b6d4",
        "#ec4899",
        "#a3e635"
    ];

    if (labels.length === 0) {
        labels = ["No expenses yet"];
        values = [1];
        colors = ["#334155"];
    }

    new Chart(canvas, {
        type: "doughnut",

        data: {
            labels,
            datasets: [{
                label: "Expenses",
                data: values,
                backgroundColor: colors,
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            animation: {
                animateRotate: true,
                animateScale: true,
                duration: 1400,
                easing: "easeOutQuart"
            },

            plugins: {
                legend: { position: "bottom" }
            }
        }
    });
}


// ===================================
// REPORT DEFAULT MONTH AND YEAR
// ===================================

const reportMonth = document.getElementById("reportMonth");
const reportYear = document.getElementById("reportYear");

const currentDate = new Date();

if (reportMonth && reportYear) {
    reportMonth.value = currentDate.getMonth();

    for (
        let year = currentDate.getFullYear();
        year >= 2020;
        year--
    ) {
        const option = document.createElement("option");
        option.value = year;
        option.textContent = year;
        reportYear.appendChild(option);
    }
}


// ===================================
// GENERATE REPORT
// ===================================

let currentReportData = null;

async function generateReport() {
    if (!reportMonth || !reportYear) {
        alert("Report month/year fields not found!");
        return;
    }

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const selectedMonth = Number(reportMonth.value);
    const selectedYear = Number(reportYear.value);

    const firstDay = new Date(selectedYear, selectedMonth, 1);
    const lastDay = new Date(selectedYear, selectedMonth + 1, 0);

    const formatDate = date => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    };

    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .gte("transaction_date", formatDate(firstDay))
        .lte("transaction_date", formatDate(lastDay))
        .order("transaction_date", { ascending: false });

    if (error) {
        alert("Report error: " + error.message);
        return;
    }

    let income = 0;
    let expenses = 0;
    const categories = {};

    data.forEach(item => {
        const amount = Number(item.amount);

        if (item.type === "income") {
            income += amount;
        }

        if (item.type === "expense") {
            expenses += amount;

            const category = item.category || "Other";
            categories[category] =
                (categories[category] || 0) + amount;
        }
    });

    const balance = income - expenses;

    currentReportData = {
        month: selectedMonth,
        year: selectedYear,
        income,
        expenses,
        balance,
        categories,
        transactions: data
    };

    document.getElementById("reportIncome").textContent =
        "₹" + income.toFixed(2);

    document.getElementById("reportExpense").textContent =
        "₹" + expenses.toFixed(2);

    document.getElementById("reportBalance").textContent =
        "₹" + balance.toFixed(2);

    const categoryList =
        document.getElementById("reportCategoryList");

    if (categoryList) {
        if (Object.keys(categories).length === 0) {
            categoryList.innerHTML =
                "<p>No expenses in this month.</p>";
        } else {
            categoryList.innerHTML = Object.entries(categories)
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => `
                    <div class="transaction-item">
                        <h3>${escapeHTML(category)}</h3>
                        <h3>₹${amount.toFixed(2)}</h3>
                    </div>
                `).join("");
        }
    }

    const transactionList =
        document.getElementById("reportTransactionList");

    if (transactionList) {
        if (data.length === 0) {
            transactionList.innerHTML =
                "<p>No transactions found for this month.</p>";
        } else {
            transactionList.innerHTML = data.map(item => {
                const sign = item.type === "income" ? "+" : "-";
                const color = item.type === "income" ? "green" : "red";

                return `
                    <div class="transaction-item">
                        <div>
                            <h3>${escapeHTML(item.description || "")}</h3>
                            <p>${escapeHTML(item.category || "Other")}</p>
                            <small>${escapeHTML(item.transaction_date)}</small>
                        </div>

                        <h3 style="color:${color}">
                            ${sign} ₹${Number(item.amount).toFixed(2)}
                        </h3>
                    </div>
                `;
            }).join("");
        }
    }

    alert("Report generated successfully!");
}


// ==========================================
// FINORA - PROFESSIONAL PDF REPORT
// ==========================================

function downloadReportPDF() {
    if (!currentReportData) {
        alert("Please generate a report first!");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library not loaded. Please refresh.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const report = currentReportData;

    const monthNames = [
        "January", "February", "March",
        "April", "May", "June",
        "July", "August", "September",
        "October", "November", "December"
    ];

    const monthName = monthNames[report.month];

    const income = Number(report.income) || 0;
    const expenses = Number(report.expenses) || 0;
    const balance = Number(report.balance) || 0;

    const transactions = report.transactions || [];
    const categories = Object.entries(report.categories || {});

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 15;
    const contentWidth = pageWidth - margin * 2;

    let y = 0;

    const money = amount =>
        "Rs. " + Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    function sectionTitle(title, subtitle) {
        if (y > pageHeight - 45) {
            doc.addPage();
            y = 20;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(35, 35, 60);
        doc.text(title, margin, y);

        y += 6;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(125, 125, 145);
        doc.text(subtitle, margin, y);

        y += 11;
    }

    // HEADER

    doc.setFillColor(30, 27, 65);
    doc.rect(0, 0, pageWidth, 55, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(25);
    doc.text("FINORA", margin, 23);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("PERSONAL FINANCE REPORT", margin, 32);

    doc.setFontSize(11);
    doc.text(
        monthName + " " + report.year,
        pageWidth - margin,
        23,
        { align: "right" }
    );

    doc.setFontSize(8);
    doc.setTextColor(205, 202, 230);
    doc.text(
        "Your money. Your insights. Your future.",
        margin,
        43
    );

    y = 68;

    // FINANCIAL OVERVIEW

    sectionTitle(
        "Financial Overview",
        "Your monthly financial summary"
    );

    const gap = 5;
    const cardWidth = (contentWidth - gap * 2) / 3;
    const cardHeight = 33;

    const cards = [
        {
            title: "TOTAL INCOME",
            value: income,
            bg: [229, 247, 237],
            color: [22, 130, 75]
        },
        {
            title: "TOTAL EXPENSE",
            value: expenses,
            bg: [255, 235, 237],
            color: [205, 65, 80]
        },
        {
            title: "NET BALANCE",
            value: balance,
            bg: [237, 233, 255],
            color: [105, 75, 190]
        }
    ];

    cards.forEach((card, index) => {
        const x = margin + index * (cardWidth + gap);

        doc.setFillColor(...card.bg);
        doc.roundedRect(
            x, y, cardWidth, cardHeight, 3, 3, "F"
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(...card.color);
        doc.text(card.title, x + 5, y + 10);

        doc.setFontSize(11);
        doc.text(
            money(card.value),
            x + 5,
            y + 23,
            { maxWidth: cardWidth - 10 }
        );
    });

    y += cardHeight + 17;

    // INCOME VS EXPENSE

    sectionTitle(
        "Income vs Expenses",
        "Comparison of money received and money spent"
    );

    const maxAmount = Math.max(income, expenses, 1);
    const barWidth = contentWidth - 35;

    const comparison = [
        {
            label: "Income",
            amount: income,
            color: [40, 170, 105]
        },
        {
            label: "Expenses",
            amount: expenses,
            color: [225, 90, 105]
        }
    ];

    comparison.forEach(item => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(65, 65, 85);

        doc.text(item.label, margin, y);
        doc.text(
            money(item.amount),
            pageWidth - margin,
            y,
            { align: "right" }
        );

        y += 5;

        doc.setFillColor(235, 235, 242);
        doc.roundedRect(
            margin, y, barWidth, 7, 2, 2, "F"
        );

        const filledWidth = barWidth * item.amount / maxAmount;

        if (filledWidth > 0) {
            doc.setFillColor(...item.color);
            doc.roundedRect(
                margin, y, filledWidth, 7, 2, 2, "F"
            );
        }

        y += 16;
    });

    y += 3;

    // CATEGORY BREAKDOWN

    sectionTitle(
        "Expense Breakdown",
        "Category-wise spending details"
    );

    if (categories.length === 0) {
        doc.setFontSize(10);
        doc.setTextColor(130, 130, 145);
        doc.text(
            "No expenses recorded for this month.",
            margin,
            y
        );
        y += 12;
    } else {
        const highestCategory = Math.max(
            ...categories.map(item => Number(item[1]) || 0),
            1
        );

        categories
            .sort((a, b) => Number(b[1]) - Number(a[1]))
            .forEach(([category, amount]) => {
                if (y > pageHeight - 30) {
                    doc.addPage();
                    y = 20;
                }

                const value = Number(amount) || 0;

                doc.setFont("helvetica", "bold");
                doc.setFontSize(9);
                doc.setTextColor(55, 55, 75);

                doc.text(
                    String(category).substring(0, 35),
                    margin,
                    y
                );

                doc.setFont("helvetica", "normal");
                doc.text(
                    money(value),
                    pageWidth - margin,
                    y,
                    { align: "right" }
                );

                y += 4;

                const categoryBarWidth = contentWidth - 35;

                doc.setFillColor(235, 235, 242);
                doc.roundedRect(
                    margin, y, categoryBarWidth, 5, 2, 2, "F"
                );

                doc.setFillColor(135, 105, 225);
                doc.roundedRect(
                    margin,
                    y,
                    categoryBarWidth * value / highestCategory,
                    5,
                    2,
                    2,
                    "F"
                );

                y += 12;
            });
    }

    y += 4;

    // TRANSACTION HISTORY

    sectionTitle(
        "Transaction History",
        "Detailed monthly transaction records"
    );

    const colDate = margin;
    const colType = margin + 30;
    const colDescription = margin + 60;
    const colAmount = pageWidth - margin;

    function drawTableHeader() {
        doc.setFillColor(45, 40, 85);
        doc.roundedRect(
            margin, y - 5, contentWidth, 11, 2, 2, "F"
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);

        doc.text("DATE", colDate + 2, y + 2);
        doc.text("TYPE", colType, y + 2);
        doc.text("DESCRIPTION", colDescription, y + 2);
        doc.text(
            "AMOUNT",
            colAmount - 2,
            y + 2,
            { align: "right" }
        );

        y += 13;
    }

    if (transactions.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(130, 130, 145);
        doc.text("No transactions available.", margin, y);
        y += 10;
    } else {
        drawTableHeader();

        transactions.forEach((item, index) => {
            if (y > pageHeight - 25) {
                doc.addPage();
                y = 20;

                sectionTitle(
                    "Transaction History (Continued)",
                    "Monthly transaction records"
                );

                drawTableHeader();
            }

            if (index % 2 === 0) {
                doc.setFillColor(246, 245, 251);
                doc.rect(
                    margin, y - 5, contentWidth, 10, "F"
                );
            }

            const isIncome = item.type === "income";

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(75, 75, 90);

            doc.text(
                String(item.transaction_date || "").substring(0, 10),
                colDate + 2,
                y
            );

            doc.setFont("helvetica", "bold");
            doc.setTextColor(
                ...(isIncome ? [25, 145, 85] : [205, 65, 80])
            );

            doc.text(
                isIncome ? "INCOME" : "EXPENSE",
                colType,
                y
            );

            doc.setFont("helvetica", "normal");
            doc.setTextColor(75, 75, 90);

            const description = String(
                item.description || item.category || "Transaction"
            );

            const descriptionLines = doc.splitTextToSize(
                description,
                65
            );

            doc.text(descriptionLines[0], colDescription, y);

            doc.setFont("helvetica", "bold");
            doc.text(
                (isIncome ? "+" : "-") + money(item.amount),
                colAmount - 2,
                y,
                { align: "right" }
            );

            y += 10;
        });
    }

    // FOOTER ON EVERY PAGE

    const pageCount = doc.internal.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
        doc.setPage(page);

        doc.setDrawColor(225, 225, 235);
        doc.line(
            margin,
            pageHeight - 15,
            pageWidth - margin,
            pageHeight - 15
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(130, 130, 145);

        doc.text(
            "FINORA | Personal Finance Report",
            margin,
            pageHeight - 9
        );

        doc.text(
            "Page " + page + " of " + pageCount,
            pageWidth - margin,
            pageHeight - 9,
            { align: "right" }
        );
    }

    // DOWNLOAD

    doc.save(
        "Finora_" +
        monthName +
        "_" +
        report.year +
        "_Professional_Report.pdf"
    );

    alert("Professional Finora Report downloaded!");
}


// ===================================
// FINORA - BOTTOM NAVIGATION
// ===================================

async function navigateDashboard(section, button) {

    const sections = {
        home: [
            ".welcome-section",
            ".dashboard-cards",
            ".chart-section",
            ".transactions-section"
        ],
        transactions: [".transactions-section"],
        reports: [".reports-section"],
        profile: ["#profileSection"]
    };

    const allSections = [
        ".welcome-section",
        ".dashboard-cards",
        ".chart-section",
        ".transactions-section",
        ".reports-section",
        "#profileSection"
    ];

    allSections.forEach(selector => {
        const element = document.querySelector(selector);
        if (element) element.style.display = "none";
    });

    if (sections[section]) {
        sections[section].forEach(selector => {
            const element = document.querySelector(selector);
            if (element) element.style.display = "block";
        });
    }

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
    });

    if (button) button.classList.add("active");

    if (section === "profile") {
        const { data, error } = await supabaseClient.auth.getUser();

        const nameElement = document.getElementById("profileName");
        const emailElement = document.getElementById("profileEmail");

        if (error || !data.user) {
            if (nameElement) nameElement.textContent = "User";
            if (emailElement) emailElement.textContent = "Unable to load email";
            return;
        }

        const user = data.user;
        const fullName = user.user_metadata?.full_name || "Finora User";

        if (nameElement) {
            nameElement.textContent = fullName;
        }

        if (emailElement) {
            emailElement.textContent = user.email || "";
        }

        // NEW: PROFILE AVATAR INITIAL

        const initialElement = document.getElementById("profileInitial");

        if (initialElement) {
            initialElement.textContent =
                fullName.charAt(0).toUpperCase();
        }
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// ===================================
// START FINORA
// ===================================

checkSession();