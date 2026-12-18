
interface Transaction {
    id: number;
    name: string;
    amount: number;
    type: "income" | "expense";
    category: string;
    date: string;
}

interface Budget {
    category: string;
    amount: number;
}

interface SavingsGoal {
    id: number;
    name: string;
    target: number;
    saved: number;
}

let transactions: Transaction[] = JSON.parse(
    localStorage.getItem("petitTransactions") || "[]"
);

let budgets: Budget[] = JSON.parse(
    localStorage.getItem("petitBudgets") || "[]"
);

let savingsGoals: SavingsGoal[] = JSON.parse(
    localStorage.getItem("petitSavingsGoals") || "[]"
);


const form = document.getElementById("transactionForm") as HTMLFormElement;
const nameInput = document.getElementById("transactionName") as HTMLInputElement;
const amountInput = document.getElementById("transactionAmount") as HTMLInputElement;
const typeInput = document.getElementById("transactionType") as HTMLSelectElement;
const categoryInput = document.getElementById("transactionCategory") as HTMLSelectElement;
const dateInput = document.getElementById("transactionDate") as HTMLInputElement;

const monthSelector = document.getElementById("monthSelector") as HTMLInputElement;

const monthlyIncomeDisplay = document.getElementById("monthlyIncome")!;
const monthlyExpensesDisplay = document.getElementById("monthlyExpenses")!;
const monthlySavingsDisplay = document.getElementById("monthlySavings")!;

const list = document.getElementById("transactionList")!;
const balanceDisplay = document.getElementById("totalBalance")!;
const incomeDisplay = document.getElementById("totalIncome")!;
const expenseDisplay = document.getElementById("totalExpenses")!;
const summary = document.getElementById("categorySummary")!;

const expenseChartCanvas = document.getElementById("expenseChart") as HTMLCanvasElement;

const budgetCategory = document.getElementById("budgetCategory") as HTMLSelectElement;
const budgetAmount = document.getElementById("budgetAmount") as HTMLInputElement;
const saveBudgetButton = document.getElementById("saveBudget") as HTMLButtonElement;
const budgetSummary = document.getElementById("budgetSummary")!;

const savingsForm = document.getElementById("savingsForm") as HTMLFormElement;
const goalNameInput = document.getElementById("goalName") as HTMLInputElement;
const goalTargetInput = document.getElementById("goalTarget") as HTMLInputElement;
const goalSavedInput = document.getElementById("goalSaved") as HTMLInputElement;
const savingsGoalList = document.getElementById("savingsGoalList")!;


const today = new Date();

const todayString =
    today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0") + "-" +
    String(today.getDate()).padStart(2, "0");

dateInput.value = todayString;
monthSelector.value = todayString.slice(0, 7);


function formatMoney(amount: number): string {
    return "₹" + amount.toLocaleString("en-IN");
}

function saveTransactions(): void {
    localStorage.setItem("petitTransactions", JSON.stringify(transactions));
}

function saveBudgets(): void {
    localStorage.setItem("petitBudgets", JSON.stringify(budgets));
}

function saveSavingsGoals(): void {
    localStorage.setItem("petitSavingsGoals", JSON.stringify(savingsGoals));
}


function updateDashboard(): void {
    let income = 0;
    let expenses = 0;

    transactions.forEach(function(transaction) {
        if (transaction.type === "income") {
            income += transaction.amount;
        } else {
            expenses += transaction.amount;
        }
    });

    incomeDisplay.textContent = formatMoney(income);
    expenseDisplay.textContent = formatMoney(expenses);
    balanceDisplay.textContent = formatMoney(income - expenses);
}


function updateMonthlyAnalytics(): void {
    const selectedMonth = monthSelector.value;

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    transactions.forEach(function(transaction) {
        if (transaction.date.startsWith(selectedMonth)) {
            if (transaction.type === "income") {
                monthlyIncome += transaction.amount;
            } else {
                monthlyExpenses += transaction.amount;
            }
        }
    });

    monthlyIncomeDisplay.textContent = formatMoney(monthlyIncome);
    monthlyExpensesDisplay.textContent = formatMoney(monthlyExpenses);
    monthlySavingsDisplay.textContent =
        formatMoney(monthlyIncome - monthlyExpenses);
}


function displayTransactions(): void {
    list.innerHTML = "";

    if (transactions.length === 0) {
        list.textContent = "No transactions yet. Add your first one!";
        return;
    }

    transactions.forEach(function(transaction) {
        const row = document.createElement("div");
        row.className = "transaction";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = transaction.name;

        const category = document.createElement("p");
        category.textContent =
            transaction.type + " • " + transaction.category;

        const date = document.createElement("small");
        date.textContent = transaction.date;

        const amount = document.createElement("span");
        amount.textContent =
            (transaction.type === "income" ? "+ " : "- ") +
            formatMoney(transaction.amount);

        amount.className =
            transaction.type === "income"
                ? "income-amount"
                : "expense-amount";

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {
            deleteTransaction(transaction.id);
        });

        details.appendChild(title);
        details.appendChild(category);
        details.appendChild(date);

        row.appendChild(details);
        row.appendChild(amount);
        row.appendChild(deleteButton);

        list.appendChild(row);
    });
}


function updateCategorySummary(): void {
    const categoryTotals: { [key: string]: number } = {};
    let totalSpent = 0;

    transactions.forEach(function(transaction) {
        if (transaction.type === "expense") {
            if (!categoryTotals[transaction.category]) {
                categoryTotals[transaction.category] = 0;
            }

            categoryTotals[transaction.category] += transaction.amount;
            totalSpent += transaction.amount;
        }
    });

    summary.innerHTML = "";

    if (Object.keys(categoryTotals).length === 0) {
        summary.textContent = "No expenses recorded yet.";
        return;
    }

    for (let category in categoryTotals) {
        const item = document.createElement("div");
        item.className = "transaction";

        const name = document.createElement("h3");
        name.textContent = category;

        const amount = document.createElement("span");
        amount.textContent = formatMoney(categoryTotals[category]);

        const percentage = document.createElement("p");
        const percent = (categoryTotals[category] / totalSpent) * 100;
        percentage.textContent = percent.toFixed(1) + "%";

        const barBackground = document.createElement("div");
        barBackground.className = "bar-background";

        const bar = document.createElement("div");
        bar.className = "category-bar";
        bar.style.width = percent + "%";

        barBackground.appendChild(bar);

        item.appendChild(name);
        item.appendChild(amount);
        item.appendChild(percentage);
        item.appendChild(barBackground);

        summary.appendChild(item);
    }
}


function drawExpenseChart(): void {
    const canvas = expenseChartCanvas;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        return;
    }

    canvas.width = 320;
    canvas.height = 320;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const categoryTotals: { [key: string]: number } = {};
    let totalSpent = 0;

    transactions.forEach(function(transaction) {
        if (
            transaction.type === "expense" &&
            transaction.date.startsWith(monthSelector.value)
        ) {
            if (!categoryTotals[transaction.category]) {
                categoryTotals[transaction.category] = 0;
            }

            categoryTotals[transaction.category] += transaction.amount;
            totalSpent += transaction.amount;
        }
    });

    if (totalSpent === 0) {
        ctx.fillStyle = "#747C48";
        ctx.font = "16px Arial";
        ctx.textAlign = "center";
        ctx.fillText("No expenses yet", 160, 165);
        return;
    }

    const colors = [
        "#183D32",
        "#747C48",
        "#B69A67",
        "#A65C48",
        "#D8D0B4",
        "#292D27"
    ];

    let startAngle = -Math.PI / 2;
    let colorIndex = 0;

    for (let category in categoryTotals) {
        const sliceAngle =
            (categoryTotals[category] / totalSpent) * Math.PI * 2;

        ctx.beginPath();
        ctx.arc(
            160,
            160,
            100,
            startAngle,
            startAngle + sliceAngle
        );

        ctx.strokeStyle = colors[colorIndex % colors.length];
        ctx.lineWidth = 35;
        ctx.stroke();

        startAngle += sliceAngle;
        colorIndex++;
    }

    ctx.fillStyle = "#292D27";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("₹" + totalSpent.toLocaleString("en-IN"), 160, 155);

    ctx.font = "12px Arial";
    ctx.fillText("TOTAL SPENT", 160, 180);
}


function updateBudgetSummary(): void {
    budgetSummary.innerHTML = "";

    if (budgets.length === 0) {
        budgetSummary.textContent = "No budgets set yet.";
        return;
    }

    budgets.forEach(function(budget) {
        let spent = 0;

        transactions.forEach(function(transaction) {
            if (
                transaction.type === "expense" &&
                transaction.category === budget.category &&
                transaction.date.startsWith(monthSelector.value)
            ) {
                spent += transaction.amount;
            }
        });

        const remaining = budget.amount - spent;
        const percentage = (spent / budget.amount) * 100;
        const progress = Math.min(percentage, 100);

        const item = document.createElement("div");
        item.className = "transaction";

        const heading = document.createElement("h3");
        heading.textContent = budget.category;

        const details = document.createElement("p");
        details.textContent =
            formatMoney(spent) + " spent of " +
            formatMoney(budget.amount);

        const remainingText = document.createElement("p");

        remainingText.textContent = remaining >= 0
            ? formatMoney(remaining) + " remaining"
            : formatMoney(Math.abs(remaining)) + " over budget!";

        const barBackground = document.createElement("div");
        barBackground.className = "bar-background";

        const bar = document.createElement("div");
        bar.className = "category-bar";
        bar.style.width = progress + "%";

        barBackground.appendChild(bar);

        item.appendChild(heading);
        item.appendChild(details);
        item.appendChild(remainingText);
        item.appendChild(barBackground);

        budgetSummary.appendChild(item);
    });
}

saveBudgetButton.addEventListener("click", function() {
    const category = budgetCategory.value;
    const amount = Number(budgetAmount.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid budget amount.");
        return;
    }

    const existingBudget = budgets.find(function(budget) {
        return budget.category === category;
    });

    if (existingBudget) {
        existingBudget.amount = amount;
    } else {
        budgets.push({
            category: category,
            amount: amount
        });
    }

    saveBudgets();
    updateBudgetSummary();

    budgetAmount.value = "";
});


function displaySavingsGoals(): void {
    savingsGoalList.innerHTML = "";

    if (savingsGoals.length === 0) {
        savingsGoalList.textContent = "No savings goals yet. Create your first goal!";
        return;
    }

    savingsGoals.forEach(function(goal) {
        const percentage = Math.min(
            (goal.saved / goal.target) * 100,
            100
        );

        const goalCard = document.createElement("div");
        goalCard.className = "goal-card";

        goalCard.innerHTML = `
            <h3>${goal.name}</h3>
            <p>₹${goal.saved.toLocaleString("en-IN")} saved of ₹${goal.target.toLocaleString("en-IN")}</p>

            <div class="goal-progress">
                <div class="goal-progress-fill" style="width: ${percentage}%"></div>
            </div>

            <p>${percentage.toFixed(1)}% completed</p>
        `;

        savingsGoalList.appendChild(goalCard);
    });
}

savingsForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = goalNameInput.value.trim();
    const target = Number(goalTargetInput.value);
    const saved = Number(goalSavedInput.value);

    if (
        !name ||
        !Number.isFinite(target) ||
        target <= 0 ||
        !Number.isFinite(saved) ||
        saved < 0 ||
        saved > target
    ) {
        alert("Please enter a valid goal and savings amount. Saved amount cannot exceed the target.");
        return;
    }

    const goal: SavingsGoal = {
        id: Date.now(),
        name: name,
        target: target,
        saved: saved
    };

    savingsGoals.push(goal);

    saveSavingsGoals();
    displaySavingsGoals();

    savingsForm.reset();
});


let calendarDate = new Date();

let selectedCalendarDate =
    calendarDate.getFullYear() + "-" +
    String(calendarDate.getMonth() + 1).padStart(2, "0") + "-" +
    String(calendarDate.getDate()).padStart(2, "0");

const calendarGrid = document.getElementById("calendarGrid")!;
const calendarMonth = document.getElementById("calendarMonth")!;
const calendarDetails = document.getElementById("calendarDetails")!;

const prevMonthButton = document.getElementById("prevMonth")!;
const nextMonthButton = document.getElementById("nextMonth")!;

function renderSpendingCalendar(): void {
    calendarGrid.innerHTML = "";

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    calendarMonth.textContent = calendarDate.toLocaleString("en-IN", {
        month: "long",
        year: "numeric"
    });

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdays.forEach(function(day) {
        const heading = document.createElement("div");
        heading.className = "calendar-weekday";
        heading.textContent = day;
        calendarGrid.appendChild(heading);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("div");
        calendarGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateString =
            year + "-" +
            String(month + 1).padStart(2, "0") + "-" +
            String(day).padStart(2, "0");

        let dailySpending = 0;

        transactions.forEach(function(transaction) {
            if (
                transaction.date === dateString &&
                transaction.type === "expense"
            ) {
                dailySpending += transaction.amount;
            }
        });

        const dayButton = document.createElement("button");
        dayButton.type = "button";
        dayButton.className = "calendar-day";

        if (dailySpending > 0) {
            dayButton.classList.add("has-spending");
        }

        if (selectedCalendarDate === dateString) {
            dayButton.classList.add("selected");
        }

        const dayNumber = document.createElement("strong");
        dayNumber.textContent = String(day);

        const spending = document.createElement("small");
        spending.textContent =
            dailySpending > 0
                ? formatMoney(dailySpending)
                : "—";

        dayButton.appendChild(dayNumber);
        dayButton.appendChild(spending);

        dayButton.addEventListener("click", function() {
            selectedCalendarDate = dateString;
            renderSpendingCalendar();
        });

        calendarGrid.appendChild(dayButton);
    }

    showCalendarDetails(selectedCalendarDate);
}

function showCalendarDetails(dateString: string): void {
    calendarDetails.innerHTML = "";

    const heading = document.createElement("h3");

    const readableDate = new Date(dateString + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    heading.textContent = "Transactions on " + readableDate;
    calendarDetails.appendChild(heading);

    const dailyTransactions = transactions.filter(function(transaction) {
        return transaction.date === dateString;
    });

    const dailyIncome = dailyTransactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const dailyExpenses = dailyTransactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const dailyNet = dailyIncome - dailyExpenses;

    const summary = document.createElement("div");
    summary.className = "daily-summary";

    summary.innerHTML = `
        <p>Income: ${formatMoney(dailyIncome)}</p>
        <p>Expenses: ${formatMoney(dailyExpenses)}</p>
        <p>Net Savings: ${formatMoney(dailyNet)}</p>
    `;

    calendarDetails.appendChild(summary);

    if (dailyTransactions.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No transactions recorded on this day.";
        calendarDetails.appendChild(message);
        return;
    }

    dailyTransactions.forEach(function(transaction) {
        const item = document.createElement("p");

        item.textContent =
            transaction.name + " • " +
            transaction.category + " • " +
            (transaction.type === "income" ? "+ " : "- ") +
            formatMoney(transaction.amount);

        calendarDetails.appendChild(item);
    });
}


prevMonthButton.addEventListener("click", function() {
    calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() - 1,
        1
    );

    selectedCalendarDate =
        calendarDate.getFullYear() + "-" +
        String(calendarDate.getMonth() + 1).padStart(2, "0") + "-01";

    renderSpendingCalendar();
});

nextMonthButton.addEventListener("click", function() {
    calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() + 1,
        1
    );

    selectedCalendarDate =
        calendarDate.getFullYear() + "-" +
        String(calendarDate.getMonth() + 1).padStart(2, "0") + "-01";

    renderSpendingCalendar();
});


function deleteTransaction(id: number): void {
    transactions = transactions.filter(function(transaction) {
        return transaction.id !== id;
    });

    saveTransactions();
    updateDashboard();
    displayTransactions();
    updateCategorySummary();
    updateMonthlyAnalytics();
    updateBudgetSummary();
    drawExpenseChart();
    renderSpendingCalendar();
}


form.addEventListener("submit", function(event: SubmitEvent) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value as "income" | "expense";

    if (!name || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid name and amount.");
        return;
    }

    if (!dateInput.value) {
        alert("Please select a date.");
        return;
    }

    const newTransaction: Transaction = {
        id: Date.now(),
        name: name,
        amount: amount,
        type: type,
        category: categoryInput.value,
        date: dateInput.value
    };

    transactions.push(newTransaction);

    saveTransactions();
    updateDashboard();
    displayTransactions();
    updateCategorySummary();
    updateMonthlyAnalytics();
    updateBudgetSummary();
    drawExpenseChart();

    form.reset();
    dateInput.value = todayString;

    renderSpendingCalendar();
});


monthSelector.addEventListener("change", function() {
    updateMonthlyAnalytics();
    updateBudgetSummary();
    drawExpenseChart();

    calendarDate = new Date(
        Number(monthSelector.value.slice(0, 4)),
        Number(monthSelector.value.slice(5, 7)) - 1,
        1
    );

    selectedCalendarDate =
        calendarDate.getFullYear() + "-" +
        String(calendarDate.getMonth() + 1).padStart(2, "0") + "-01";

    renderSpendingCalendar();
});


updateDashboard();
displayTransactions();
updateCategorySummary();
updateMonthlyAnalytics();
updateBudgetSummary();
drawExpenseChart();
displaySavingsGoals();
renderSpendingCalendar();
