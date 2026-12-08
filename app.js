const byId = (id) => document.getElementById(id);
const detail = byId("detail");
const editor = byId("editor");
const form = byId("recipe-form");
const fields = form.elements;
const categories = ["Breakfast", "Lunch", "Dinner", "Dessert", "Sides", "Other"];
const storageKey = "the-recipe-book-edits-v1";

let published = [];
let edits = [];
let category = "All";
let currentId;
let editingId;
let toastTimer;

function element(tag, content = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

function hasChickenBreastUpdate(recipe) {
  return ["butter-chicken", "korean-fried-chicken"].includes(recipe?.id)
    && recipe.notes.startsWith("Estimated nutrition per serving");
}

function recipes() {
  const collection = new Map(published.map((recipe) => [recipe.id, recipe]));
  for (const { includesChickenBreastUpdate, ...recipe } of edits) {
    const shared = collection.get(recipe.id);
    if (!includesChickenBreastUpdate && hasChickenBreastUpdate(shared)) {
      recipe.ingredients = recipe.ingredients.map((item) => item.replace(/chicken thighs/gi, "chicken breast"));
      recipe.description = recipe.description.replace(/chicken thighs/gi, "chicken breast");
      recipe.servings ??= shared.servings;
      if (!recipe.directions.length) recipe.directions = shared.directions;
      if (!recipe.notes.includes(shared.notes)) {
        recipe.notes = [recipe.notes, shared.notes].filter(Boolean).join("\n\n");
      }
    }
    recipe.servingWeightGrams ??= shared?.servingWeightGrams;
    collection.set(recipe.id, recipe);
  }
  return Array.from(collection.values());
}

function announce(message) {
  clearTimeout(toastTimer);
  byId("status").textContent = message;
  toastTimer = setTimeout(() => { byId("status").textContent = ""; }, 4500);
}

function photoPath(recipe) {
  return /^[a-z]+(?:-[a-z]+)*$/.test(recipe.photo ?? "") ? `url("assets/${recipe.photo}.webp")` : "";
}

function render() {
  const collection = recipes();
  const featured = collection[0];
  byId("hero").hidden = !featured;
  if (featured) {
    byId("hero-title").textContent = featured.title;
    byId("hero-description").textContent = featured.description;
    byId("hero-photo").style.backgroundImage = photoPath(featured);
    byId("hero-photo").setAttribute("aria-label", featured.title);
  }

  const available = ["All", ...categories.filter((name) => collection.some((recipe) => recipe.category === name))];
  if (!available.includes(category)) category = "All";
  byId("filters").replaceChildren(...available.map((name) => {
    const button = element("button", name, "filter");
    button.dataset.category = name;
    button.setAttribute("aria-pressed", String(name === category));
    return button;
  }));

  const query = byId("search").value.trim().toLowerCase();
  const matches = collection.filter((recipe) =>
    (category === "All" || recipe.category === category) &&
    [recipe.title, recipe.description, recipe.category, ...recipe.ingredients].join(" ").toLowerCase().includes(query)
  );
  byId("count").textContent = `${matches.length} ${matches.length === 1 ? "recipe" : "recipes"}`;
  byId("cards").replaceChildren(...matches.map(recipeCard));
  if (!matches.length) {
    const message = collection.length ? "No recipes match your search." : "Use Add recipe to start your collection.";
    byId("cards").append(element("p", message, "empty"));
  }
}

function recipeCard(recipe) {
  const card = element("button", "", "card");
  card.dataset.recipe = recipe.id;
  const image = element("span", recipe.photo ? "" : "♨", "card-photo");
  image.setAttribute("aria-hidden", "true");
  image.style.backgroundImage = photoPath(recipe);
  const body = element("span", "", "card-body");
  const footer = element("span", "", "card-bottom");
  footer.append(element("span", recipe.minutes ? `◷ ${recipe.minutes} min` : "View recipe"), element("span", "↗"));
  body.append(
    element("span", recipe.category, "card-category"),
    element("span", recipe.title, "card-title"),
    element("span", recipe.description, "card-summary"),
    footer
  );
  card.append(image, body);
  return card;
}

const ingredientHeading = /^\[([^\[\]]+)\]$/;

function showRecipe(id) {
  const recipe = recipes().find((item) => item.id === id);
  if (!recipe) return;
  currentId = id;
  byId("detail-title").textContent = recipe.title;
  byId("detail-category").textContent = recipe.category;
  byId("detail-description").textContent = recipe.description;
  const info = [];
  if (recipe.minutes) info.push(element("span", `${recipe.minutes} min`));
  if (recipe.servings) info.push(element("span", `Serves ${recipe.servings}`));
  byId("detail-meta").replaceChildren(...info);
  byId("ingredients").replaceChildren(...recipe.ingredients.map((ingredient) => {
    const row = element("li");
    const heading = ingredient.match(ingredientHeading);
    if (heading) {
      row.append(element("h4", heading[1]));
      return row;
    }
    const label = element("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    label.append(checkbox, element("span", ingredient));
    row.append(label);
    return row;
  }));
  byId("directions-heading").hidden = !recipe.directions.length;
  byId("directions").hidden = !recipe.directions.length;
  byId("directions").replaceChildren(...recipe.directions.map((step) => element("li", step)));
  byId("notes").replaceChildren();
  if (recipe.notes) {
    const servingSize = `Serving size: about ${recipe.servingWeightGrams} g cooked`;
    const notes = recipe.servingWeightGrams
      ? recipe.notes.replace(/^Estimated nutrition per serving.*$/m, (heading) => `${heading}\n${servingSize}`)
      : recipe.notes;
    byId("notes").append(element("h3", "Notes"), element("p", notes));
  }
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
}

function showEditor(recipe) {
  editingId = recipe?.id;
  byId("editor-title").textContent = recipe ? "Edit recipe" : "Add recipe";
  byId("form-error").hidden = true;
  form.reset();
  for (const name of ["title", "description", "minutes", "servings", "notes"]) {
    fields[name].value = recipe?.[name] ?? "";
  }
  fields.category.value = recipe?.category ?? "Dinner";
  fields.ingredients.value = recipe?.ingredients.join("\n") ?? "";
  fields.directions.value = recipe?.directions.join("\n") ?? "";
  editor.showModal();
  editor.scrollTop = 0;
  fields.title.focus();
}

fields.category.replaceChildren(...categories.map((name) => element("option", name)));
byId("add").onclick = () => showEditor();
byId("edit").onclick = () => showEditor(recipes().find((recipe) => recipe.id === currentId));
byId("feature").onclick = () => showRecipe(recipes()[0]?.id);
byId("search").addEventListener("input", render);
byId("cards").onclick = (event) => {
  const card = event.target.closest("button[data-recipe]");
  if (card) showRecipe(card.dataset.recipe);
};
byId("filters").onclick = (event) => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  category = button.dataset.category;
  render();
  byId("filters").querySelector('[aria-pressed="true"]').focus();
};
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => byId(button.dataset.close).close();
}

form.onsubmit = (event) => {
  event.preventDefault();
  const previous = recipes().find((recipe) => recipe.id === editingId);
  const text = (field) => fields[field].value.trim();
  const lines = (field) => text(field).split("\n").map((line) => line.trim()).filter(Boolean);
  const recipe = {
    id: previous?.id ?? crypto.randomUUID(),
    title: text("title"),
    description: text("description"),
    category: fields.category.value,
    minutes: Number(fields.minutes.value) || null,
    servings: Number(fields.servings.value) || null,
    ingredients: lines("ingredients"),
    directions: lines("directions"),
    notes: text("notes"),
  };
  if (previous?.photo) recipe.photo = previous.photo;
  if (previous?.servingWeightGrams) recipe.servingWeightGrams = previous.servingWeightGrams;
  const error = byId("form-error");
  if (!recipe.title || !recipe.ingredients.some((item) => !ingredientHeading.test(item))) {
    error.textContent = "Enter a recipe name and at least one ingredient.";
    error.hidden = false;
    return;
  }

  const shared = published.find((item) => item.id === recipe.id);
  const saved = { ...recipe, includesChickenBreastUpdate: hasChickenBreastUpdate(shared) };
  const updated = [...edits.filter((item) => item.id !== recipe.id), saved];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    error.textContent = "This browser could not save the recipe. Leave the editor open to keep your changes.";
    error.hidden = false;
    return;
  }
  edits = updated;
  if (!previous) {
    category = "All";
    byId("search").value = "";
  }
  editor.close();
  render();
  showRecipe(recipe.id);
  announce(previous ? "Recipe updated on this device." : "Recipe added on this device.");
};

byId("export").onclick = () => {
  const file = new Blob([JSON.stringify(recipes(), null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.download = "recipes.json";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function readEdits() {
  try {
    edits = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(edits)) edits = [];
  } catch {
    edits = [];
  }
}
window.addEventListener("storage", (event) => {
  if (event.key !== storageKey) return;
  readEdits();
  render();
});

readEdits();
try {
  const response = await fetch("./recipes.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("Could not load recipes");
  published = await response.json();
} catch {
  announce("The shared recipe list could not be loaded.");
}
render();
