const form = document.getElementById("employeeForm");
const message = document.getElementById("message");
const employeeTableBody = document.getElementById("employeeTableBody");
const activeCount = document.getElementById("activeCount");
const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const resetButton = document.getElementById("resetButton");
const refreshButton = document.getElementById("refreshButton");
const searchEmployeeIdInput = document.getElementById("searchEmployeeId");
const searchEmployeeButton = document.getElementById("searchEmployeeButton");
const searchResult = document.getElementById("searchResult");
const employeeIdInput = document.getElementById("employeeId");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const departmentInput = document.getElementById("department");
const salaryInput = document.getElementById("salary");
let lastFetchedEmployee = null;


function showMessage(text, type = "success") {
    message.textContent = text;
    message.className = `message ${type}`;
}


function resetForm() {
    form.reset();
    employeeIdInput.value = "";
    formTitle.textContent = "Add Employee";
    submitButton.textContent = "Add Employee";
}


function formatSalary(value) {
    return Number(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}


function loadEmployeeIntoUpdateForm(employee) {
    employeeIdInput.value = employee.id;
    nameInput.value = employee.name;
    emailInput.value = employee.email;
    departmentInput.value = employee.department;
    salaryInput.value = employee.salary;
    formTitle.textContent = `Update Employee #${employee.id}`;
    submitButton.textContent = "Update Employee";
    showMessage(`Employee #${employee.id} loaded for update (${employee.status}).`, "success");
    window.scrollTo({ top: 0, behavior: "smooth" });
}


function renderSearchResult(employee) {
    lastFetchedEmployee = employee;
    const reactivateButtonHtml = employee.status === "INACTIVE"
        ? '<button class="ghost-button inline-action" type="button" id="reactivateFetchedEmployeeButton">Reactivate Employee</button>'
        : "";

    searchResult.className = "search-result";
    searchResult.innerHTML = `
        <strong>Employee Found</strong><br>
        ID: ${employee.id}<br>
        Name: ${employee.name}<br>
        Email: ${employee.email}<br>
        Department: ${employee.department}<br>
        Salary: $${formatSalary(employee.salary)}<br>
        Status: ${employee.status}<br>
        <button class="ghost-button inline-action" type="button" id="updateFetchedEmployeeButton">Update This Employee</button>
        ${reactivateButtonHtml}
    `;

    const updateFetchedEmployeeButton = document.getElementById("updateFetchedEmployeeButton");
    updateFetchedEmployeeButton.addEventListener("click", () => {
        if (lastFetchedEmployee) {
            loadEmployeeIntoUpdateForm(lastFetchedEmployee);
        }
    });

    const reactivateFetchedEmployeeButton = document.getElementById("reactivateFetchedEmployeeButton");
    if (reactivateFetchedEmployeeButton) {
        reactivateFetchedEmployeeButton.addEventListener("click", reactivateFetchedEmployee);
    }
}


function renderSearchError(text) {
    lastFetchedEmployee = null;
    searchResult.className = "search-result error";
    searchResult.textContent = text;
}


async function fetchEmployeeById() {
    const id = Number(searchEmployeeIdInput.value);

    if (!id || id < 1) {
        renderSearchError("Please enter a valid employee ID.");
        return;
    }

    try {
        const response = await fetch(`/employee/${id}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Employee not found.");
        }

        renderSearchResult(data.employee);
    } catch (error) {
        renderSearchError(error.message);
    }
}


async function reactivateFetchedEmployee() {
    if (!lastFetchedEmployee) {
        renderSearchError("Fetch an employee first.");
        return;
    }

    try {
        const response = await fetch(`/reactivate_employee/${lastFetchedEmployee.id}`, {
            method: "PUT",
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to reactivate employee.");
        }

        lastFetchedEmployee = data.employee;
        renderSearchResult(data.employee);
        showMessage(data.message, "success");
        loadEmployees();
    } catch (error) {
        showMessage(error.message, "error");
    }
}


async function loadEmployees() {
    try {
        const response = await fetch("/employees");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load employees.");
        }

        renderEmployees(data.employees);
    } catch (error) {
        employeeTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">${error.message}</td>
            </tr>
        `;
    }
}


function renderEmployees(employees) {
    activeCount.textContent = employees.length;

    if (!employees.length) {
        employeeTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">No active employees found.</td>
            </tr>
        `;
        return;
    }

    employeeTableBody.innerHTML = employees
        .map(
            (employee) => `
                <tr>
                    <td>${employee.id}</td>
                    <td>${employee.name}</td>
                    <td>${employee.email}</td>
                    <td>${employee.department}</td>
                    <td>$${formatSalary(employee.salary)}</td>
                    <td>
                        <div class="row-actions">
                            <button class="action-button edit-button" type="button" onclick="editEmployee(${employee.id})">Update</button>
                            <button class="action-button delete-button" type="button" onclick="deleteEmployee(${employee.id})">Delete</button>
                        </div>
                    </td>
                </tr>
            `
        )
        .join("");
}


async function editEmployee(id) {
    try {
        const response = await fetch(`/employee/${id}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Employee not found.");
        }

        loadEmployeeIntoUpdateForm(data.employee);
    } catch (error) {
        showMessage(error.message, "error");
    }
}


async function deleteEmployee(id) {
    if (!confirm("Are you sure you want to mark this employee as inactive?")) {
        return;
    }

    try {
        const response = await fetch(`/delete_employee/${id}`, {
            method: "DELETE",
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to delete employee.");
        }

        showMessage(data.message, "success");
        resetForm();
        loadEmployees();
    } catch (error) {
        showMessage(error.message, "error");
    }
}


form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        department: departmentInput.value.trim(),
        salary: salaryInput.value,
    };

    const employeeId = employeeIdInput.value;
    const url = employeeId ? `/update_employee/${employeeId}` : "/add_employee";
    const method = employeeId ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        showMessage(data.message, "success");
        resetForm();
        loadEmployees();
    } catch (error) {
        showMessage(error.message, "error");
    }
});


resetButton.addEventListener("click", () => {
    resetForm();
    showMessage("Form cleared.", "success");
});


refreshButton.addEventListener("click", loadEmployees);
searchEmployeeButton.addEventListener("click", fetchEmployeeById);
searchEmployeeIdInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        fetchEmployeeById();
    }
});


window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;

resetForm();
loadEmployees();