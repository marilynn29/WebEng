/**
 * app.js - Core Javascript Module
 * Handles shared functionalities like: Navbar, Dark/Light Mode, Favorites management,
 * Ratings management, Recipe loading & fetching, and Toasts.
 */

import { supabase } from './supabase.js';

// Shared State & Storage Keys
const RECIPES_STORAGE_KEY = 'vrb_recipes_data';
const FAVORITES_STORAGE_KEY = 'vrb_favorites';
const RATINGS_STORAGE_KEY = 'vrb_ratings';

// Fallback in-memory recipes in case Fetch CORS prevents reading file:// directly
let recipesData = [];

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initTheme();
  
  // Detect current page and initialize specific logic
  const path = window.location.pathname;
  const page = path.substring(path.lastIndexOf('/') + 1);

  if (page === 'index.html' || page === '') {
    initHomePage();
  } else if (page === 'recipe-details.html') {
    initRecipeDetailsPage();
  }
});

/* ==========================================================================
   THEME (DARK / LIGHT MODE)
   ========================================================================== */
function initTheme() {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;
  
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  toggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
    showToast(`Switched to ${newTheme} mode!`, 'info');
  });
}

function updateThemeIcon(theme) {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;
  
  if (theme === 'dark') {
    toggleBtn.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-12.37c-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06c.39-.38.39-1.03 0-1.41zm-12.37 12.37c-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06c.39-.38.39-1.02 0-1.41z"/>
      </svg>
    `;
  } else {
    toggleBtn.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M12.3 22h-.1c-5.5 0-10-4.5-10-10 0-4.8 3.5-8.9 8.2-9.8.6-.1 1.2.3 1.3.9.1.6-.3 1.2-.9 1.3-3.7.7-6.4 4-6.4 7.8 0 4.4 3.6 8 8 8 3.8 0 7.1-2.7 7.8-6.4.1-.6.7-1 1.3-.9.6.1 1 .7.9 1.3-.9 4.7-5 8.2-9.8 8.2z"/>
      </svg>
    `;
  }
}

/* ==========================================================================
   NAVIGATION BAR
   ========================================================================== */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navMenu = document.getElementById('nav-menu');
  
  if (navbar) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }

  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      navMenu.classList.toggle('active');
      hamburger.classList.toggle('active');
    });

    // Close menu when link is clicked
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        hamburger.classList.remove('active');
      });
    });
  }
}

/* ==========================================================================
   DATA LOADING API
   ========================================================================== */
async function loadRecipes(forceRefresh = false) {
  if (recipesData.length > 0 && !forceRefresh) {
    return recipesData;
  }

  try {
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;

    recipesData = data.map(r => ({
      ...r,
      timeMinutes: r.time_minutes
    }));
    
    // Seed LocalStorage as fallback
    localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipesData));
    return recipesData;
  } catch (error) {
    console.warn('Failed to fetch from Supabase, loading fallback data...', error);
    
    // Check if we have cached data in LocalStorage first
    const storedData = localStorage.getItem(RECIPES_STORAGE_KEY);
    if (storedData) {
      recipesData = JSON.parse(storedData);
      return recipesData;
    }
    
    recipesData = await getEmbeddedFallbackRecipes();
    localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipesData));
    return recipesData;
  }
}

function saveRecipesToStorage(data) {
  recipesData = data;
  localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(data));
}


/* ==========================================================================
   FAVORITES SYSTEM
   ========================================================================== */
function getFavorites() {
  const favorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
  return favorites ? JSON.parse(favorites) : [];
}

function toggleFavorite(id) {
  let favorites = getFavorites();
  const idNum = parseInt(id, 10);
  const index = favorites.indexOf(idNum);
  
  if (index === -1) {
    favorites.push(idNum);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    showToast('Recipe added to favorites!', 'success');
    return true;
  } else {
    favorites.splice(index, 1);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    showToast('Recipe removed from favorites.', 'info');
    return false;
  }
}

function isFavorite(id) {
  const favorites = getFavorites();
  return favorites.includes(parseInt(id, 10));
}

/* ==========================================================================
   RATINGS SYSTEM
   ========================================================================== */
function getRecipeRating(id, defaultRating) {
  const ratings = localStorage.getItem(RATINGS_STORAGE_KEY);
  const ratingsMap = ratings ? JSON.parse(ratings) : {};
  return ratingsMap[id] || defaultRating;
}

function saveRecipeRating(id, rating) {
  const ratings = localStorage.getItem(RATINGS_STORAGE_KEY);
  const ratingsMap = ratings ? JSON.parse(ratings) : {};
  ratingsMap[id] = parseFloat(rating);
  localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(ratingsMap));
}

/* ==========================================================================
   UI BUILDERS / HELPERS
   ========================================================================== */
function renderStars(rating) {
  const fullStars = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
  
  let starsHtml = '';
  
  // Full Stars
  for (let i = 0; i < fullStars; i++) {
    starsHtml += `<svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`;
  }
  // Half Star
  if (hasHalf) {
    starsHtml += `<svg viewBox="0 0 24 24"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4V6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>`;
  }
  // Empty Stars
  for (let i = 0; i < emptyStars; i++) {
    starsHtml += `<svg style="color: var(--border);" viewBox="0 0 24 24"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>`;
  }
  
  return starsHtml;
}

function createRecipeCard(recipe) {
  const card = document.createElement('div');
  card.className = 'recipe-card';
  card.dataset.id = recipe.id;
  
  const favoritedClass = isFavorite(recipe.id) ? 'active' : '';
  const currentRating = getRecipeRating(recipe.id, recipe.rating);
  
  card.innerHTML = `
    <div class="recipe-img-container">
      <img src="${recipe.image}" alt="${recipe.name}" loading="lazy">
      <span class="recipe-category-badge">${recipe.category}</span>
      <button class="favorite-btn ${favoritedClass}" aria-label="Add to Favorites" data-id="${recipe.id}">
        <svg viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      </button>
    </div>
    <div class="recipe-info">
      <h3 class="recipe-title">${recipe.name}</h3>
      <div class="recipe-meta">
        <div class="recipe-meta-item">
          <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
          <span>${recipe.time}</span>
        </div>
      </div>
      <div class="recipe-rating">
        <div class="stars">${renderStars(currentRating)}</div>
        <span class="rating-value">${currentRating.toFixed(1)}</span>
      </div>
      <div class="card-footer">
        <span class="difficulty-badge ${recipe.difficulty.toLowerCase()}">${recipe.difficulty}</span>
        <a href="recipe-details.html?id=${recipe.id}" class="btn btn-primary btn-sm" style="padding: 0.5rem 1rem; font-size: 0.85rem;">View Details</a>
      </div>
    </div>
  `;
  
  // Attach event listener for favorite toggle
  const favBtn = card.querySelector('.favorite-btn');
  favBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const active = toggleFavorite(recipe.id);
    if (active) {
      favBtn.classList.add('active');
    } else {
      favBtn.classList.remove('active');
    }
  });
  
  return card;
}

/* ==========================================================================
   TOAST NOTIFICATION SYSTEM
   ========================================================================== */
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = '';
  if (type === 'success') {
    icon = `<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
  } else if (type === 'error') {
    icon = `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.47 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;
  } else {
    icon = `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.47 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
  }
  
  toast.innerHTML = `
    ${icon}
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  
  // Auto remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ==========================================================================
   PAGE SPECIFIC INITIALIZATIONS
   ========================================================================== */

// 1. Home Page Page Init
async function initHomePage() {
  const featuredGrid = document.getElementById('featured-recipes');
  const homeSearch = document.getElementById('home-search');
  const homeSearchBtn = document.getElementById('home-search-btn');
  
  if (homeSearch && homeSearchBtn) {
    const triggerSearch = () => {
      const query = homeSearch.value.trim();
      if (query) {
        window.location.href = `recipes.html?search=${encodeURIComponent(query)}`;
      }
    };
    homeSearchBtn.addEventListener('click', triggerSearch);
    homeSearch.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') triggerSearch();
    });
  }
  
  if (!featuredGrid) return;
  
  // Show Skeletons
  featuredGrid.innerHTML = Array(3).fill('<div class="skeleton-card skeleton"></div>').join('');
  
  const recipes = await loadRecipes();
  featuredGrid.innerHTML = '';
  
  // Display top 3 highly rated recipes as featured
  const featured = [...recipes]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);
    
  featured.forEach(recipe => {
    featuredGrid.appendChild(createRecipeCard(recipe));
  });
}

// 2. Recipe Detail Page Init
async function initRecipeDetailsPage() {
  const detailContainer = document.getElementById('recipe-details-container');
  if (!detailContainer) return;
  
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  
  if (!id) {
    detailContainer.innerHTML = '<div class="no-results"><h3>No Recipe Selected</h3><p>Please go back to the catalog.</p><a href="recipes.html" class="btn btn-primary">Browse Recipes</a></div>';
    return;
  }
  
  const recipes = await loadRecipes();
  const recipe = recipes.find(r => r.id === parseInt(id, 10));
  
  if (!recipe) {
    detailContainer.innerHTML = '<div class="no-results"><h3>Recipe Not Found</h3><p>The selected recipe does not exist.</p><a href="recipes.html" class="btn btn-primary">Browse Recipes</a></div>';
    return;
  }
  
  // Build and render detail elements
  const currentRating = getRecipeRating(recipe.id, recipe.rating);
  const isFav = isFavorite(recipe.id);
  const favoritedText = isFav ? 'Remove from Favorites' : 'Add to Favorites';
  const favIconClass = isFav ? 'active' : '';

  detailContainer.innerHTML = `
    <div class="detail-hero">
      <img src="${recipe.image}" alt="${recipe.name}">
      <div class="detail-hero-overlay">
        <h1 class="detail-title">${recipe.name}</h1>
        <div class="detail-tags">
          <span class="detail-tag">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
            ${recipe.category}
          </span>
          <span class="detail-tag">
            <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
            ${recipe.time}
          </span>
          <span class="detail-tag">
            <span class="difficulty-badge ${recipe.difficulty.toLowerCase()}">${recipe.difficulty}</span>
          </span>
        </div>
      </div>
    </div>
    
    <div class="detail-grid">
      <div class="detail-main">
        <div class="detail-section-card">
          <h3>Ingredients</h3>
          <div class="ingredients-list">
            ${recipe.ingredients.map(ing => `
              <label class="ingredient-item">
                <input type="checkbox">
                <span>${ing}</span>
              </label>
            `).join('')}
          </div>
        </div>
        
        <div class="detail-section-card">
          <h3>Instructions</h3>
          <div class="instructions-list">
            ${recipe.instructions.map((step, idx) => `
              <div class="instruction-step">
                <div class="step-number">${idx + 1}</div>
                <div class="step-text">${step}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      
      <div class="detail-sidebar">
        <div class="detail-section-card action-card">
          <button class="btn btn-primary w-100" id="detail-add-planner-btn">
            <svg style="width: 18px; height: 18px; fill: white;" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            Add to Meal Planner
          </button>
          
          <button class="btn btn-secondary w-100" id="detail-favorite-btn">
            <svg style="width: 18px; height: 18px; fill: ${isFav ? '#E17055' : 'currentColor'};" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            <span>${favoritedText}</span>
          </button>
          
          <div class="rating-interaction">
            <h4>Rate this recipe</h4>
            <div class="interactive-stars" id="interactive-stars">
              ${Array(5).fill(0).map((_, i) => `
                <button data-value="${i + 1}" class="${i < Math.round(currentRating) ? 'selected' : ''}">
                  <svg viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
        
        <div class="detail-section-card">
          <h3>Nutritional Information</h3>
          <div class="nutrition-grid">
            <div class="nutrition-item calories">
              <span class="value">${recipe.nutrition.calories}</span>
              <span class="label">Calories</span>
            </div>
            <div class="nutrition-item">
              <span class="value">${recipe.nutrition.protein}</span>
              <span class="label">Protein</span>
            </div>
            <div class="nutrition-item">
              <span class="value">${recipe.nutrition.carbs}</span>
              <span class="label">Carbs</span>
            </div>
            <div class="nutrition-item">
              <span class="value">${recipe.nutrition.fat}</span>
              <span class="label">Fat</span>
            </div>
            <div class="nutrition-item">
              <span class="value">${recipe.nutrition.fiber}</span>
              <span class="label">Fiber</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach button triggers
  const favBtn = document.getElementById('detail-favorite-btn');
  favBtn.addEventListener('click', () => {
    const active = toggleFavorite(recipe.id);
    const textSpan = favBtn.querySelector('span');
    const svgIcon = favBtn.querySelector('svg');
    if (active) {
      textSpan.textContent = 'Remove from Favorites';
      svgIcon.style.fill = '#E17055';
    } else {
      textSpan.textContent = 'Add to Favorites';
      svgIcon.style.fill = 'currentColor';
    }
  });

  const plannerBtn = document.getElementById('detail-add-planner-btn');
  plannerBtn.addEventListener('click', () => {
    // Save to planner triggers redirect / opens modal on mealplanner page directly
    window.location.href = `mealplanner.html?addRecipeId=${recipe.id}`;
  });

  // Interactive Ratings handler
  const ratingButtons = document.querySelectorAll('#interactive-stars button');
  ratingButtons.forEach((btn, idx) => {
    btn.addEventListener('mouseenter', () => {
      ratingButtons.forEach((b, i) => {
        if (i <= idx) b.classList.add('hovered');
        else b.classList.remove('hovered');
      });
    });
    
    btn.addEventListener('mouseleave', () => {
      ratingButtons.forEach(b => b.classList.remove('hovered'));
    });
    
    btn.addEventListener('click', () => {
      const val = idx + 1;
      saveRecipeRating(recipe.id, val);
      ratingButtons.forEach((b, i) => {
        if (i < val) b.classList.add('selected');
        else b.classList.remove('selected');
      });
      showToast('Thank you for rating!', 'success');
      // Reload rating block slightly
      setTimeout(() => initRecipeDetailsPage(), 1000);
    });
  });
}

// Fallback recipes data array in case files are run natively double-clicked (bypassing CORS)
async function getEmbeddedFallbackRecipes() {
  return [
    {
      "id": 1,
      "name": "Classic Fluffy Pancakes",
      "category": "Breakfast",
      "time": "20 minutes",
      "timeMinutes": 20,
      "difficulty": "Easy",
      "ingredients": [
        "2 cups all-purpose flour",
        "2 tablespoons sugar",
        "2 teaspoons baking powder",
        "1/2 teaspoon baking soda",
        "1/2 teaspoon salt",
        "1 3/4 cups milk",
        "1/4 cup unsalted butter, melted",
        "2 large eggs",
        "1 teaspoon vanilla extract"
      ],
      "instructions": [
        "In a large bowl, whisk together the flour, sugar, baking powder, baking soda, and salt.",
        "In another bowl, whisk milk, melted butter, eggs, and vanilla extract until well combined.",
        "Pour the wet ingredients into the dry ingredients. Stir gently with a spatula just until combined.",
        "Heat a non-stick skillet over medium heat and grease lightly with butter.",
        "Pour 1/4 cup of batter per pancake onto the hot skillet. Cook until bubbles form on the surface, then flip and cook other side."
      ],
      "nutrition": {
        "calories": 350,
        "protein": "8g",
        "carbs": "55g",
        "fat": "11g",
        "fiber": "2g"
      },
      "image": "images/pancakes.png",
      "rating": 4.8
    },
    {
      "id": 2,
      "name": "Artisanal Avocado Toast",
      "category": "Breakfast",
      "time": "10 minutes",
      "timeMinutes": 10,
      "difficulty": "Easy",
      "ingredients": [
        "2 thick slices of sourdough bread",
        "1 ripe avocado",
        "1 tablespoon fresh lemon juice",
        "1/2 cup cherry tomatoes, halved",
        "1 tablespoon extra virgin olive oil",
        "Salt and pepper to taste"
      ],
      "instructions": [
        "Toast the sourdough bread slices until golden brown and crisp.",
        "Mash the avocado with lemon juice, salt, and pepper.",
        "Spread over toasted bread and top with tomatoes and microgreens."
      ],
      "nutrition": {
        "calories": 280,
        "protein": "6g",
        "carbs": "32g",
        "fat": "15g",
        "fiber": "7g"
      },
      "image": "images/avocado-toast.png",
      "rating": 4.6
    },
    {
      "id": 3,
      "name": "Garden Veggie Omelette",
      "category": "Breakfast",
      "time": "15 minutes",
      "timeMinutes": 15,
      "difficulty": "Easy",
      "ingredients": [
        "3 large eggs",
        "1 tablespoon milk",
        "1/2 cup baby spinach leaves",
        "1/4 cup red onion, finely chopped",
        "1/4 cup shredded cheddar or feta cheese"
      ],
      "instructions": [
        "Whisk the eggs with milk, salt, and black pepper.",
        "Sauté onions and bell peppers in butter until soft.",
        "Pour in eggs, fold when set, add cheese and spinach, and melt."
      ],
      "nutrition": {
        "calories": 310,
        "protein": "21g",
        "carbs": "5g",
        "fat": "23g",
        "fiber": "1g"
      },
      "image": "images/veggie-omelette.png",
      "rating": 4.5
    },
    {
      "id": 4,
      "name": "Grilled Chicken Caesar Salad",
      "category": "Lunch",
      "time": "25 minutes",
      "timeMinutes": 25,
      "difficulty": "Easy",
      "ingredients": [
        "2 chicken breasts",
        "1 large head of romaine lettuce",
        "1/2 cup croutons",
        "1/4 cup Parmesan cheese",
        "1/3 cup creamy Caesar dressing"
      ],
      "instructions": [
        "Season chicken breasts and grill for 6-8 minutes per side.",
        "Toss lettuce, croutons, and Caesar dressing together.",
        "Top with sliced grilled chicken and Parmesan cheese."
      ],
      "nutrition": {
        "calories": 420,
        "protein": "32g",
        "carbs": "12g",
        "fat": "26g",
        "fiber": "3g"
      },
      "image": "images/chicken-caesar-salad.png",
      "rating": 4.7
    },
    {
      "id": 5,
      "name": "Mediterranean Veggie Wrap",
      "category": "Lunch",
      "time": "20 minutes",
      "timeMinutes": 20,
      "difficulty": "Easy",
      "ingredients": [
        "2 large whole wheat tortillas",
        "1/2 cup hummus",
        "1/2 cup grilled zucchini",
        "1/2 cup fresh baby spinach",
        "1/4 cup crumbled feta cheese"
      ],
      "instructions": [
        "Spread hummus on the whole wheat tortillas.",
        "Add grilled vegetables, fresh baby spinach, and feta.",
        "Roll tightly and cut diagonally to serve."
      ],
      "nutrition": {
        "calories": 330,
        "protein": "11g",
        "carbs": "44g",
        "fat": "13g",
        "fiber": "6g"
      },
      "image": "images/grilled-veggie-wrap.png",
      "rating": 4.4
    },
    {
      "id": 6,
      "name": "Chicken Biryani",
      "category": "Dinner",
      "time": "45 minutes",
      "timeMinutes": 45,
      "difficulty": "Medium",
      "ingredients": [
        "500g chicken pieces",
        "2 cups Basmati rice",
        "2 large onions, sliced",
        "1/2 cup yogurt",
        "1 tablespoon ginger-garlic paste",
        "Garam masala, saffron, ghee"
      ],
      "instructions": [
        "Marinate chicken with yogurt, ginger-garlic, and spices.",
        "Cook basmati rice to 70% set and layer over chicken.",
        "Cover tightly and dum cook on lowest heat for 15-20 minutes."
      ],
      "nutrition": {
        "calories": 580,
        "protein": "35g",
        "carbs": "65g",
        "fat": "20g",
        "fiber": "3g"
      },
      "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=60",
      "rating": 4.9
    },
    {
      "id": 7,
      "name": "Spaghetti Bolognese",
      "category": "Dinner",
      "time": "35 minutes",
      "timeMinutes": 35,
      "difficulty": "Medium",
      "ingredients": [
        "300g spaghetti",
        "400g ground beef",
        "1 can crushed tomatoes",
        "2 tablespoons tomato paste",
        "Onion, garlic, celery, carrot"
      ],
      "instructions": [
        "Sauté chopped vegetables in olive oil.",
        "Add ground beef and brown it, then stir in tomatoes and herbs.",
        "Simmer for 20 minutes and serve over cooked spaghetti with parmesan."
      ],
      "nutrition": {
        "calories": 520,
        "protein": "28g",
        "carbs": "60g",
        "fat": "18g",
        "fiber": "4g"
      },
      "image": "https://images.unsplash.com/photo-1598866594230-a7e1910bb316?w=800&auto=format&fit=crop&q=60",
      "rating": 4.7
    },
    {
      "id": 8,
      "name": "Garlic Butter Grilled Salmon",
      "category": "Dinner",
      "time": "30 minutes",
      "timeMinutes": 30,
      "difficulty": "Medium",
      "ingredients": [
        "2 salmon fillets",
        "2 tablespoons butter",
        "3 garlic cloves, minced",
        "1 tablespoon lemon juice"
      ],
      "instructions": [
        "Whisk butter, garlic, lemon juice, salt, and pepper.",
        "Brush salmon and grill skin-side down for 5 minutes.",
        "Flip and grill 3 minutes more until cooked through."
      ],
      "nutrition": {
        "calories": 380,
        "protein": "34g",
        "carbs": "2g",
        "fat": "26g",
        "fiber": "0g"
      },
      "image": "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&auto=format&fit=crop&q=60",
      "rating": 4.8
    },
    {
      "id": 9,
      "name": "Fruit Smoothie Bowl",
      "category": "Snacks",
      "time": "10 minutes",
      "timeMinutes": 10,
      "difficulty": "Easy",
      "ingredients": [
        "1 cup frozen berries",
        "1 frozen banana",
        "1/2 cup almond milk",
        "Granola, chia seeds for toppings"
      ],
      "instructions": [
        "Blend frozen fruit, almond milk, and yogurt until thick.",
        "Pour into bowl and arrange sliced fruits and seeds on top."
      ],
      "nutrition": {
        "calories": 240,
        "protein": "9g",
        "carbs": "42g",
        "fat": "5g",
        "fiber": "8g"
      },
      "image": "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?w=800&auto=format&fit=crop&q=60",
      "rating": 4.5
    },
    {
      "id": 10,
      "name": "Tomato Basil Bruschetta",
      "category": "Snacks",
      "time": "15 minutes",
      "timeMinutes": 15,
      "difficulty": "Easy",
      "ingredients": [
        "1 French baguette",
        "4 tomatoes, diced",
        "2 garlic cloves",
        "Basil leaves, olive oil, balsamic vinegar"
      ],
      "instructions": [
        "Toss tomatoes, minced garlic, basil, oil, and vinegar.",
        "Slice and toast baguette, rub with raw garlic slice.",
        "Spoon tomato mixture on top and serve immediately."
      ],
      "nutrition": {
        "calories": 180,
        "protein": "4g",
        "carbs": "26g",
        "fat": "7g",
        "fiber": "2g"
      },
      "image": "https://images.unsplash.com/photo-1572656631137-7935297eff55?w=800&auto=format&fit=crop&q=60",
      "rating": 4.6
    },
    {
      "id": 11,
      "name": "Chocolate Lava Cake",
      "category": "Desserts",
      "time": "30 minutes",
      "timeMinutes": 30,
      "difficulty": "Hard",
      "ingredients": [
        "100g dark chocolate",
        "90g butter",
        "2 eggs + 2 yolks",
        "1/4 cup sugar, flour"
      ],
      "instructions": [
        "Melt chocolate and butter, whisk eggs and sugar.",
        "Fold together with flour and divide into ramekins.",
        "Bake at 425°F for 12 minutes until center is slightly jiggly."
      ],
      "nutrition": {
        "calories": 420,
        "protein": "6g",
        "carbs": "36g",
        "fat": "28g",
        "fiber": "3g"
      },
      "image": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800&auto=format&fit=crop&q=60",
      "rating": 4.9
    },
    {
      "id": 12,
      "name": "Mango Panna Cotta",
      "category": "Desserts",
      "time": "25 minutes",
      "timeMinutes": 25,
      "difficulty": "Medium",
      "ingredients": [
        "1 1/2 cups cream",
        "1/2 cup milk",
        "1/3 cup sugar",
        "Gelatin powder, water, mango puree"
      ],
      "instructions": [
        "Bloom gelatin in cold water.",
        "Heat cream, milk, and sugar; stir in bloomed gelatin.",
        "Pour into glasses, chill 4 hours, and top with mango puree."
      ],
      "nutrition": {
        "calories": 310,
        "protein": "4g",
        "carbs": "28g",
        "fat": "21g",
        "fiber": "1g"
      },
      "image": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800&auto=format&fit=crop&q=60",
      "rating": 4.7
    }
  ];
}
export { loadRecipes, createRecipeCard, showToast, renderStars, getRecipeRating, saveRecipesToStorage, RECIPES_STORAGE_KEY };
