/**
 * mealplanner.js - Meal Planner Page Module
 * Loaded on mealplanner.html. Connects slots to LocalStorage and displays recipes selector.
 */
import { loadRecipes, showToast } from './app.js';

// LocalStorage Storage Key
const MEAL_PLAN_STORAGE_KEY = 'vrb_meal_plan';

// Day names list
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];

// State
let mealPlan = {};
let allRecipes = [];
let activeTarget = { day: '', meal: '' }; // Slot tracker when modal opens

// Elements
const plannerGrid = document.getElementById('planner-weekly-grid');
const modalOverlay = document.getElementById('recipe-modal-overlay');
const modalClose = document.getElementById('modal-close');
const modalRecipeList = document.getElementById('modal-recipe-list');
const modalSearchInput = document.getElementById('modal-search-input');
const saveBtn = document.getElementById('save-plan-btn');
const clearBtn = document.getElementById('clear-plan-btn');

document.addEventListener('DOMContentLoaded', async () => {
  if (!plannerGrid) return;

  // 1. Initialize or load from LocalStorage
  loadMealPlan();
  
  // 2. Load recipes data
  allRecipes = await loadRecipes();
  
  // 3. Check deep link from Recipe Details
  handleDeepLink();

  // 4. Render Layout
  renderPlanner();
  
  // 5. Modal actions
  initModalEvents();
  
  // 6. Action buttons
  if (saveBtn) saveBtn.addEventListener('click', saveMealPlan);
  if (clearBtn) clearBtn.addEventListener('click', clearMealPlan);
});

function loadMealPlan() {
  const saved = localStorage.getItem(MEAL_PLAN_STORAGE_KEY);
  if (saved) {
    mealPlan = JSON.parse(saved);
  } else {
    // Generate empty structure
    DAYS.forEach(day => {
      mealPlan[day] = {
        Breakfast: null,
        Lunch: null,
        Dinner: null
      };
    });
  }
}

function handleDeepLink() {
  const urlParams = new URLSearchParams(window.location.search);
  const addId = urlParams.get('addRecipeId');
  if (addId) {
    const recipeId = parseInt(addId, 10);
    const recipe = allRecipes.find(r => r.id === recipeId);
    if (recipe) {
      // Find first empty slot starting Monday morning
      let assigned = false;
      for (let day of DAYS) {
        for (let meal of MEALS) {
          if (!mealPlan[day][meal]) {
            mealPlan[day][meal] = recipeId;
            assigned = true;
            localStorage.setItem(MEAL_PLAN_STORAGE_KEY, JSON.stringify(mealPlan));
            showToast(`Assigned ${recipe.name} to ${day} ${meal}!`, 'success');
            // Remove parameter from URL quietly
            window.history.replaceState({}, document.title, window.location.pathname);
            break;
          }
        }
        if (assigned) break;
      }
      
      if (!assigned) {
        showToast('All planner slots are full. Clear some space first!', 'error');
      }
    }
  }
}

function renderPlanner() {
  plannerGrid.innerHTML = '';
  
  DAYS.forEach(day => {
    const col = document.createElement('div');
    col.className = 'day-column';
    
    // Check if this day is today
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const isToday = todayName === day;
    
    col.innerHTML = `
      <div class="day-header ${isToday ? 'today' : ''}">${day}</div>
      <div class="meal-slots"></div>
    `;
    
    const slotsContainer = col.querySelector('.meal-slots');
    
    MEALS.forEach(meal => {
      const slot = document.createElement('div');
      slot.className = 'meal-slot';
      
      const recipeId = mealPlan[day][meal];
      
      if (recipeId) {
        const recipe = allRecipes.find(r => r.id === recipeId);
        if (recipe) {
          slot.innerHTML = `
            <div class="meal-slot-label">${meal}</div>
            <div class="meal-card">
              <a href="recipe-details.html?id=${recipe.id}" class="meal-title" title="${recipe.name}">${recipe.name}</a>
              <div class="meal-actions">
                <button class="remove-meal-btn" data-day="${day}" data-meal="${meal}" title="Remove meal">
                  <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
              </div>
            </div>
          `;
          
          // Remove listener
          slot.querySelector('.remove-meal-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            mealPlan[day][meal] = null;
            localStorage.setItem(MEAL_PLAN_STORAGE_KEY, JSON.stringify(mealPlan));
            renderPlanner();
            showToast(`Removed from ${day} ${meal}.`, 'info');
          });
        } else {
          // If ID exists but recipe not found (e.g. out of bounds), render empty button
          renderEmptySlotButton(slot, day, meal);
        }
      } else {
        renderEmptySlotButton(slot, day, meal);
      }
      
      slotsContainer.appendChild(slot);
    });
    
    plannerGrid.appendChild(col);
  });
}

function renderEmptySlotButton(slot, day, meal) {
  slot.innerHTML = `
    <div class="meal-slot-label">${meal}</div>
    <button class="btn-add-meal" data-day="${day}" data-meal="${meal}">
      <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
      Add Recipe
    </button>
  `;
  
  slot.querySelector('.btn-add-meal').addEventListener('click', () => {
    openSelectorModal(day, meal);
  });
}

/* ==========================================================================
   MODAL SELECTOR LOGIC
   ========================================================================== */
function openSelectorModal(day, meal) {
  activeTarget = { day, meal };
  const modalTitle = document.getElementById('modal-title');
  if (modalTitle) modalTitle.textContent = `Assign to ${day} ${meal}`;
  
  if (modalSearchInput) modalSearchInput.value = '';
  renderModalRecipes('');
  
  if (modalOverlay) modalOverlay.classList.add('active');
}

function closeSelectorModal() {
  if (modalOverlay) modalOverlay.classList.remove('active');
}

function renderModalRecipes(query) {
  if (!modalRecipeList) return;
  modalRecipeList.innerHTML = '';
  
  const searchLower = query.toLowerCase();
  const filtered = allRecipes.filter(recipe => 
    recipe.name.toLowerCase().includes(searchLower) ||
    recipe.category.toLowerCase().includes(searchLower)
  );
  
  if (filtered.length === 0) {
    modalRecipeList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 1rem 0;">No recipes found.</p>';
    return;
  }
  
  filtered.forEach(recipe => {
    const item = document.createElement('div');
    item.className = 'modal-recipe-item';
    item.innerHTML = `
      <img src="${recipe.image}" alt="${recipe.name}">
      <div>
        <div class="modal-recipe-name">${recipe.name}</div>
        <div style="font-size: 0.75rem; color: var(--text-secondary);">${recipe.category} &bull; ${recipe.time}</div>
      </div>
    `;
    
    item.addEventListener('click', () => {
      assignRecipe(recipe.id);
    });
    
    modalRecipeList.appendChild(item);
  });
}

function assignRecipe(recipeId) {
  const { day, meal } = activeTarget;
  if (!day || !meal) return;
  
  mealPlan[day][meal] = recipeId;
  localStorage.setItem(MEAL_PLAN_STORAGE_KEY, JSON.stringify(mealPlan));
  
  const recipe = allRecipes.find(r => r.id === recipeId);
  showToast(`Assigned ${recipe.name} to ${day} ${meal}!`, 'success');
  
  closeSelectorModal();
  renderPlanner();
}

function initModalEvents() {
  if (modalClose) {
    modalClose.addEventListener('click', closeSelectorModal);
  }
  
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeSelectorModal();
    });
  }
  
  if (modalSearchInput) {
    modalSearchInput.addEventListener('input', (e) => {
      renderModalRecipes(e.target.value);
    });
  }
}

/* ==========================================================================
   GLOBAL PLANNER ACTIONS
   ========================================================================== */
function saveMealPlan() {
  localStorage.setItem(MEAL_PLAN_STORAGE_KEY, JSON.stringify(mealPlan));
  showToast('Meal plan saved successfully!', 'success');
}

function clearMealPlan() {
  if (confirm('Are you sure you want to clear your meal plan for the entire week?')) {
    DAYS.forEach(day => {
      mealPlan[day] = {
        Breakfast: null,
        Lunch: null,
        Dinner: null
      };
    });
    localStorage.setItem(MEAL_PLAN_STORAGE_KEY, JSON.stringify(mealPlan));
    renderPlanner();
    showToast('Weekly meal plan cleared.', 'info');
  }
}
