/**
 * favorites.js - Favorites Page Module
 * Loaded on favorites.html. Filters recipesData by favorite IDs.
 */
import { loadRecipes, createRecipeCard } from './app.js';

// LocalStorage Key
const FAVORITES_STORAGE_KEY = 'vrb_favorites';

// Elements
const favoritesGrid = document.getElementById('favorites-recipes-grid');
const emptyState = document.getElementById('favorites-empty-state');

document.addEventListener('DOMContentLoaded', async () => {
  if (!favoritesGrid) return;
  
  // Show Skeletons
  favoritesGrid.innerHTML = Array(3).fill('<div class="skeleton-card skeleton"></div>').join('');
  
  // Load recipes and render
  await renderFavorites();
  
  // Listen to LocalStorage changes to sync across tabs/instances
  window.addEventListener('storage', (e) => {
    if (e.key === FAVORITES_STORAGE_KEY) {
      renderFavorites();
    }
  });
});

async function renderFavorites() {
  const favorites = getFavorites();
  const allRecipes = await loadRecipes();
  
  favoritesGrid.innerHTML = '';
  
  const favoritedRecipes = allRecipes.filter(recipe => favorites.includes(recipe.id));
  
  if (favoritedRecipes.length === 0) {
    favoritesGrid.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
  } else {
    favoritesGrid.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';
    
    favoritedRecipes.forEach(recipe => {
      const card = createRecipeCard(recipe);
      
      // Override favorite click listener on favorites page to immediately refresh grid
      const favBtn = card.querySelector('.favorite-btn');
      if (favBtn) {
        favBtn.addEventListener('click', () => {
          // Allow some time for animation, then re-render
          setTimeout(() => renderFavorites(), 300);
        });
      }
      
      favoritesGrid.appendChild(card);
    });
  }
}

function getFavorites() {
  const favorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
  return favorites ? JSON.parse(favorites) : [];
}
