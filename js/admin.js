/**
 * admin.js - Admin Dashboard Page Module
 * Loaded on admin.html. Manages Recipes CRUD and Feedback Messages.
 */
import { loadRecipes, saveRecipesToStorage, showToast, renderStars } from './app.js';
import { supabase } from './supabase.js';

// DOM Elements
const kpiRecipes = document.getElementById('kpi-total-recipes');
const kpiFavorites = document.getElementById('kpi-total-favorites');
const kpiMeals = document.getElementById('kpi-total-meals');
const kpiFeedback = document.getElementById('kpi-total-feedback');

const recipesTbody = document.getElementById('admin-recipes-tbody');
const feedbackListContainer = document.getElementById('admin-feedback-list');

const tabs = document.querySelectorAll('.admin-tab');
const sections = document.querySelectorAll('.admin-section');

const recipeModal = document.getElementById('admin-recipe-modal');
const btnAddRecipeModal = document.getElementById('btn-add-recipe-modal');
const btnCloseModal = document.getElementById('modal-form-close');
const btnCancelForm = document.getElementById('form-cancel-btn');
const recipeForm = document.getElementById('admin-recipe-form');

// Form Inputs
const inputRecipeId = document.getElementById('form-recipe-id');
const inputRecipeName = document.getElementById('form-recipe-name');
const inputCategory = document.getElementById('form-recipe-category');
const inputDifficulty = document.getElementById('form-recipe-difficulty');
const inputTime = document.getElementById('form-recipe-time');
const inputTimeMin = document.getElementById('form-recipe-time-min');
const inputImage = document.getElementById('form-recipe-image');
const inputIngredients = document.getElementById('form-recipe-ingredients');
const inputInstructions = document.getElementById('form-recipe-instructions');
const inputCalories = document.getElementById('form-recipe-calories');
const inputProtein = document.getElementById('form-recipe-protein');
const formTitle = document.getElementById('modal-form-title');

// Local Data State
let recipes = [];
let feedbacks = [];

document.addEventListener('DOMContentLoaded', async () => {
  // Load recipes and feedbacks from LocalStorage
  recipes = await loadRecipes();
  feedbacks = JSON.parse(localStorage.getItem('vrb_contact_messages') || '[]');

  // Initialize UI components
  initTabs();
  initModals();
  initFormSubmit();
  
  // Render views
  renderKPIs();
  renderRecipesTable();
  renderFeedbackList();
});

/* ==========================================================================
   TABS SWITCHING LOGIC
   ========================================================================== */
function initTabs() {
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));
      
      tab.classList.add('active');
      const targetId = tab.dataset.target;
      const targetSection = document.getElementById(targetId);
      if (targetSection) targetSection.classList.add('active');
    });
  });
}

/* ==========================================================================
   KPI STATISTICS PANEL
   ========================================================================== */
function renderKPIs() {
  if (kpiRecipes) kpiRecipes.textContent = recipes.length;
  
  // Total Favorites
  const favorites = JSON.parse(localStorage.getItem('vrb_favorites') || '[]');
  if (kpiFavorites) kpiFavorites.textContent = favorites.length;
  
  // Total Meals Scheduled
  const mealPlan = JSON.parse(localStorage.getItem('vrb_meal_plan') || '{}');
  let mealsPlannedCount = 0;
  Object.values(mealPlan).forEach(daySlots => {
    Object.values(daySlots).forEach(val => {
      if (val !== null) mealsPlannedCount++;
    });
  });
  if (kpiMeals) kpiMeals.textContent = mealsPlannedCount;

  // Total Feedback Messages
  if (kpiFeedback) kpiFeedback.textContent = feedbacks.length;
}

/* ==========================================================================
   RECIPES MANAGEMENT TABLE
   ========================================================================== */
function renderRecipesTable() {
  if (!recipesTbody) return;
  recipesTbody.innerHTML = '';

  if (recipes.length === 0) {
    recipesTbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No recipes in database. Add one to get started!</td></tr>`;
    return;
  }

  recipes.forEach(recipe => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><img src="${recipe.image}" alt="${recipe.name}"></td>
      <td style="font-weight: 600;">${recipe.name}</td>
      <td><span class="recipe-category-badge" style="position: static; font-size: 0.7rem;">${recipe.category}</span></td>
      <td><span class="difficulty-badge ${recipe.difficulty.toLowerCase()}">${recipe.difficulty}</span></td>
      <td>${recipe.time}</td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="color: var(--accent-warm); display: flex;">
            <svg style="width: 14px; height: 14px; fill: currentColor;" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
          </span>
          <span style="font-size: 0.85rem; font-weight: 600;">${recipe.rating.toFixed(1)}</span>
        </div>
      </td>
      <td>
        <div class="actions-cell">
          <button class="btn-edit" data-id="${recipe.id}" title="Edit Recipe">
            <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
          </button>
          <button class="btn-delete" data-id="${recipe.id}" title="Delete Recipe">
            <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          </button>
        </div>
      </td>
    `;

    // Attach Action triggers
    tr.querySelector('.btn-edit').addEventListener('click', () => openEditRecipeModal(recipe.id));
    tr.querySelector('.btn-delete').addEventListener('click', () => deleteRecipe(recipe.id));

    recipesTbody.appendChild(tr);
  });
}

/* ==========================================================================
   USER FEEDBACK MESSAGE LOGS
   ========================================================================== */
function renderFeedbackList() {
  if (!feedbackListContainer) return;
  feedbackListContainer.innerHTML = '';

  if (feedbacks.length === 0) {
    feedbackListContainer.innerHTML = `
      <div class="no-results" style="padding: 2.5rem 1rem;">
        <p style="color: var(--text-secondary); margin-bottom: 0;">No feedback messages received yet.</p>
      </div>
    `;
    return;
  }

  feedbacks.forEach(msg => {
    const div = document.createElement('div');
    div.className = 'message-item';
    div.innerHTML = `
      <div class="message-header">
        <div class="message-sender">
          <h4>${msg.name}</h4>
          <span>${msg.email}</span>
        </div>
        <div class="message-date">${msg.date || 'Today'}</div>
      </div>
      <p class="message-body">${msg.message}</p>
      <button class="message-delete-btn" data-id="${msg.id}" title="Clear message">
        <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
      </button>
    `;

    div.querySelector('.message-delete-btn').addEventListener('click', () => deleteFeedback(msg.id));
    feedbackListContainer.appendChild(div);
  });
}

/* ==========================================================================
   MODAL LOGIC & FORM MANAGEMENTS
   ========================================================================== */
function initModals() {
  if (btnAddRecipeModal) btnAddRecipeModal.addEventListener('click', () => openAddRecipeModal());
  if (btnCloseModal) btnCloseModal.addEventListener('click', closeFormModal);
  if (btnCancelForm) btnCancelForm.addEventListener('click', closeFormModal);
  
  // Close on backdrop click
  if (recipeModal) {
    recipeModal.addEventListener('click', (e) => {
      if (e.target === recipeModal) closeFormModal();
    });
  }
}

function openAddRecipeModal() {
  recipeForm.reset();
  inputRecipeId.value = '';
  formTitle.textContent = 'Add Recipe';
  
  // Clear any errors/validation highlights
  recipeForm.querySelectorAll('.form-control').forEach(el => el.classList.remove('invalid', 'valid'));
  
  if (recipeModal) recipeModal.classList.add('active');
}

function openEditRecipeModal(id) {
  const recipe = recipes.find(r => r.id === id);
  if (!recipe) return;

  // Fill forms
  inputRecipeId.value = recipe.id;
  inputRecipeName.value = recipe.name;
  inputCategory.value = recipe.category;
  inputDifficulty.value = recipe.difficulty;
  inputTime.value = recipe.time;
  inputTimeMin.value = recipe.timeMinutes;
  inputImage.value = recipe.image;
  inputIngredients.value = recipe.ingredients.join(', ');
  inputInstructions.value = recipe.instructions.join('\n');
  inputCalories.value = recipe.nutrition.calories;
  inputProtein.value = recipe.nutrition.protein;

  formTitle.textContent = 'Edit Recipe';
  recipeForm.querySelectorAll('.form-control').forEach(el => el.classList.remove('invalid', 'valid'));
  
  if (recipeModal) recipeModal.classList.add('active');
}

function closeFormModal() {
  if (recipeModal) recipeModal.classList.remove('active');
}

function initFormSubmit() {
  if (!recipeForm) return;

  recipeForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Custom quick validations
    let isValid = true;
    const fields = [inputRecipeName, inputTime, inputTimeMin, inputIngredients, inputInstructions];
    
    fields.forEach(field => {
      if (!field.value.trim()) {
        field.classList.add('invalid');
        isValid = false;
      } else {
        field.classList.remove('invalid');
        field.classList.add('valid');
      }
    });

    if (!isValid) {
      showToast('Please fill all required inputs.', 'error');
      return;
    }

    const idVal = inputRecipeId.value;
    const isEdit = idVal !== '';

    // Extract Arrays
    const ingredientsArr = inputIngredients.value.split(',').map(s => s.trim()).filter(Boolean);
    const instructionsArr = inputInstructions.value.split('\n').map(s => s.trim()).filter(Boolean);

    // Get placeholder image if URL is empty
    const imgUrl = inputImage.value.trim() || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800&auto=format&fit=crop&q=60';

    const dbObject = {
      name: inputRecipeName.value.trim(),
      category: inputCategory.value,
      difficulty: inputDifficulty.value,
      time: inputTime.value.trim(),
      time_minutes: parseInt(inputTimeMin.value, 10),
      ingredients: ingredientsArr,
      instructions: instructionsArr,
      nutrition: {
        calories: parseInt(inputCalories.value, 10) || 350,
        protein: inputProtein.value.trim() || '15g',
        carbs: '40g',
        fat: '12g',
        fiber: '3g'
      },
      image: imgUrl,
      rating: isEdit ? (recipes.find(r => r.id === parseInt(idVal, 10))?.rating || 4.5) : 4.5
    };

    try {
      if (isEdit) {
        // Update on Supabase
        const { data, error } = await supabase
          .from('recipes')
          .update(dbObject)
          .eq('id', parseInt(idVal, 10))
          .select();

        if (error) throw error;

        const updatedRecipe = { ...data[0], timeMinutes: data[0].time_minutes };
        recipes = recipes.map(r => r.id === updatedRecipe.id ? updatedRecipe : r);
        showToast('Recipe updated successfully!', 'success');
      } else {
        // Create on Supabase
        const { data, error } = await supabase
          .from('recipes')
          .insert([dbObject])
          .select();

        if (error) throw error;

        const newRecipe = { ...data[0], timeMinutes: data[0].time_minutes };
        recipes.push(newRecipe);
        showToast('Recipe added successfully!', 'success');
      }

      // Also update local cache for robustness
      saveRecipesToStorage(recipes);
      closeFormModal();
      renderKPIs();
      renderRecipesTable();
    } catch (err) {
      console.error('Error saving recipe to Supabase:', err);
      showToast('Failed to save recipe to database.', 'error');
    }
  });
}

/* ==========================================================================
   CRUD: DELETE ACTIONS
   ========================================================================== */
async function deleteRecipe(id) {
  if (confirm('Are you sure you want to delete this recipe from the catalog?')) {
    try {
      const { error } = await supabase
        .from('recipes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      recipes = recipes.filter(r => r.id !== id);
      saveRecipesToStorage(recipes);
      
      // Clean deleted recipe from favorites & planners
      removeRecipeAssociations(id);
      
      renderKPIs();
      renderRecipesTable();
      showToast('Recipe deleted successfully from database.', 'info');
    } catch (err) {
      console.error('Error deleting recipe from Supabase:', err);
      showToast('Failed to delete recipe from database.', 'error');
    }
  }
}

function removeRecipeAssociations(recipeId) {
  // 1. Remove from Favorites
  let favorites = JSON.parse(localStorage.getItem('vrb_favorites') || '[]');
  favorites = favorites.filter(favId => favId !== recipeId);
  localStorage.setItem('vrb_favorites', JSON.stringify(favorites));

  // 2. Remove from Planner
  const mealPlan = JSON.parse(localStorage.getItem('vrb_meal_plan') || '{}');
  Object.keys(mealPlan).forEach(day => {
    Object.keys(mealPlan[day]).forEach(meal => {
      if (mealPlan[day][meal] === recipeId) {
        mealPlan[day][meal] = null;
      }
    });
  });
  localStorage.setItem('vrb_meal_plan', JSON.stringify(mealPlan));
}

function deleteFeedback(id) {
  feedbacks = feedbacks.filter(msg => msg.id !== id);
  localStorage.setItem('vrb_contact_messages', JSON.stringify(feedbacks));
  renderKPIs();
  renderFeedbackList();
  showToast('Feedback cleared.', 'info');
}
