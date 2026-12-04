"use strict";

const storageKey = "todo-app";
const form = document.querySelector("#add-form");
const taskText = document.querySelector("#task-text");
const taskSearch = document.querySelector("#task-search");
const taskList = document.querySelector("#task-list");
const counter = document.querySelector("#counter");
const emptyMessage = document.querySelector("#empty-message");
const memoryError = document.querySelector("#memory-error");
const filterButtons = document.querySelectorAll("[data-filter]");

// Data
let tasks = loadTasks();
let filter = "all";

// Memory
function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(savedTasks) && savedTasks.every(isTask)) {
      return savedTasks;
    }
  } catch {
    return [];
  }
  return [];
}

function isTask(task) {
  return task && typeof task.text === "string" && task.text.trim() !== "" &&
    typeof task.done === "boolean" &&
    (!Object.hasOwn(task, "urgent") || typeof task.urgent === "boolean");
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    memoryError.hidden = true;
  } catch {
    memoryError.hidden = false;
  }
}

// Display
function showTasks() {
  const remaining = tasks.filter((task) => !task.done).length;
  counter.textContent = remaining === 1 ? "1 task left" : remaining + " tasks left";

  const keyword = taskSearch.value.trim().toLowerCase();
  const visibleTasks = tasks.filter((task) =>
    (filter === "all" || task.done === (filter === "done")) &&
    task.text.toLowerCase().includes(keyword)
  );
  visibleTasks.sort((first, second) => Number(Boolean(second.urgent)) - Number(Boolean(first.urgent)));
  taskList.replaceChildren(...visibleTasks.map(makeTaskRow));

  const messages = {
    all: "Ready when you are, Mom. Add a task above.",
    active: "You're all caught up, Mom!",
    done: "Check off a task and it will show up here."
  };
  const emptyText = keyword ? "No tasks match your search." : messages[filter];
  emptyMessage.textContent = visibleTasks.length ? "" : emptyText;

  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  return visibleTasks;
}

function makeTaskRow(task) {
  const row = document.createElement("li");
  row.className = "task";
  row.classList.toggle("task-urgent", Boolean(task.urgent));

  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  const text = document.createElement("span");
  text.textContent = task.text;
  label.append(checkbox, text);

  const urgentButton = document.createElement("button");
  urgentButton.type = "button";
  urgentButton.className = "urgent-button";
  urgentButton.textContent = "Urgent";
  urgentButton.setAttribute("aria-label", "Urgent: " + task.text);
  urgentButton.setAttribute("aria-pressed", String(Boolean(task.urgent)));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-button";
  deleteButton.textContent = "Delete";
  deleteButton.setAttribute("aria-label", "Delete " + task.text);
  row.append(label, urgentButton, deleteButton);

  checkbox.addEventListener("change", () => {
    task.done = checkbox.checked;
    updateAfterAction(row, "input", filter === "all" ? task : null);
  });
  urgentButton.addEventListener("click", () => {
    task.urgent = !task.urgent;
    updateAfterAction(row, ".urgent-button", task);
  });
  deleteButton.addEventListener("click", () => {
    tasks = tasks.filter((item) => item !== task);
    updateAfterAction(row, ".delete-button");
  });

  return row;
}

// Actions
function updateAfterAction(row, control, taskToFocus) {
  const rowIndex = Array.from(taskList.children).indexOf(row);
  saveTasks();
  const visibleTasks = showTasks();
  const nextIndex = taskToFocus
    ? visibleTasks.indexOf(taskToFocus)
    : Math.min(rowIndex, visibleTasks.length - 1);
  const nextControl = taskList.children[nextIndex]?.querySelector(control);
  (nextControl || taskText).focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskText.value.trim();
  if (!text) {
    taskText.focus();
    return;
  }

  tasks.push({ text, done: false, urgent: false });
  if (filter === "done") {
    filter = "active";
  }
  taskText.value = "";
  saveTasks();
  showTasks();
  taskText.focus();
});

taskSearch.addEventListener("input", showTasks);

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    showTasks();
  });
}

showTasks();
