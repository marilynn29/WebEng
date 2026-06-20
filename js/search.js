/**
 * search.js - Recipes Search & Filter Module
 * Loaded on recipes.html. Connects UI controls to the filtered dataset.
 */
import { loadRecipes, createRecipeCard } from './app.js';

// Elements
const recipeGrid = document.getElementById('recipe-catalog-grid');
const noResults = document.getElementById('no-results-state');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const timeFilter = document.getElementById('time-filter');
const activeFiltersContainer = document.getElementById('active-filters');
const resetBtn = document.getElementById('reset-filters-btn');

// State Variables
let allRecipes = [];
let activeFilters = {
  search: '',
  category: 'all',
  time: 'all'
};

document.addEventListener('DOMContentLoaded', async () => {
  if (!recipeGrid) return;
  
  // Show Skeletons
  recipeGrid.innerHTML = Array(6).fill('<div class="skeleton-card skeleton"></div>').join('');
  
  // Load recipes from app.js
  allRecipes = await loadRecipes();
  
  // Check URL query parameters for deep linking (e.g. from Home page or footer)
  parseUrlParams();
  
  // Initialize filter interactions
  initFilterControls();
  
  // Initial draw
  applyFilters();
});

function parseUrlParams() {
  const urlParams = new URLSearchParams(window.location.search);
  
  const searchQuery = urlParams.get('search');
  if (searchQuery) {
    activeFilters.search = searchQuery;
    searchInput.value = searchQuery;
  }
  
  const categoryQuery = urlParams.get('category');
  if (categoryQuery) {
    activeFilters.category = categoryQuery;
    categoryFilter.value = categoryQuery;
  }
}

function initFilterControls() {
  searchInput.addEventListener('input', (e) => {
    activeFilters.search = e.target.value.trim();
    applyFilters();
  });
  
  categoryFilter.addEventListener('change', (e) => {
    activeFilters.category = e.target.value;
    applyFilters();
  });
  
  timeFilter.addEventListener('change', (e) => {
    activeFilters.time = e.target.value;
    applyFilters();
  });
  
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetFilters();
    });
  }
}

function resetFilters() {
  activeFilters = {
    search: '',
    category: 'all',
    time: 'all'
  };
  
  searchInput.value = '';
  categoryFilter.value = 'all';
  timeFilter.value = 'all';
  
  applyFilters();
}

function applyFilters() {
  let filtered = [...allRecipes];
  
  // 1. Search Query Filter (Name or ingredients list)
  if (activeFilters.search) {
    const query = activeFilters.search.toLowerCase();
    filtered = filtered.filter(recipe => 
      recipe.name.toLowerCase().includes(query) || 
      recipe.ingredients.some(ing => ing.toLowerCase().includes(query))
    );
  }
  
  // 2. Category Filter
  if (activeFilters.category !== 'all') {
    filtered = filtered.filter(recipe => recipe.category === activeFilters.category);
  }
  
  // 3. Prep Time Filter
  if (activeFilters.time !== 'all') {
    const maxTime = parseInt(activeFilters.time, 10);
    filtered = filtered.filter(recipe => recipe.timeMinutes <= maxTime);
  }
  
  // Update tags & catalog view
  renderFilterPills();
  renderCatalog(filtered);
}

function renderFilterPills() {
  if (!activeFiltersContainer) return;
  
  let pillsHtml = '';
  
  if (activeFilters.search) {
    pillsHtml += createPill('Search: ' + activeFilters.search, 'search');
  }
  if (activeFilters.category !== 'all') {
    pillsHtml += createPill('Category: ' + activeFilters.category, 'category');
  }
  if (activeFilters.time !== 'all') {
    pillsHtml += createPill('Time: Under ' + activeFilters.time + ' min', 'time');
  }
  
  if (pillsHtml) {
    activeFiltersContainer.innerHTML = pillsHtml;
    activeFiltersContainer.style.display = 'flex';
    
    // Attach deletion handlers to pills
    activeFiltersContainer.querySelectorAll('.filter-pill button').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        if (type === 'search') {
          activeFilters.search = '';
          searchInput.value = '';
        } else if (type === 'category') {
          activeFilters.category = 'all';
          categoryFilter.value = 'all';
        } else if (type === 'time') {
          activeFilters.time = 'all';
          timeFilter.value = 'all';
        }
        applyFilters();
      });
    });
  } else {
    activeFiltersContainer.innerHTML = '';
    activeFiltersContainer.style.display = 'none';
  }
}

function createPill(label, type) {
  return `
    <span class="filter-pill">
      ${label}
      <button data-type="${type}" aria-label="Remove filter">
        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
    </span>
  `;
}

function renderCatalog(recipes) {
  recipeGrid.innerHTML = '';
  
  if (recipes.length === 0) {
    recipeGrid.style.display = 'none';
    noResults.style.display = 'block';
  } else {
    recipeGrid.style.display = 'grid';
    noResults.style.display = 'none';
    
    recipes.forEach(recipe => {
      recipeGrid.appendChild(createRecipeCard(recipe));
    });
  }
}
