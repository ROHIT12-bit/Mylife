const API_URL = 'https://api.jikan.moe/v4/anime';

const searchBar = document.querySelector('.search-bar');
const animeGrid = document.querySelector('.anime-grid-container');
const loadingScreen = document.querySelector('.loading-screen');

// Function to hide the loading screen
const hideLoadingScreen = () => {
    loadingScreen.style.opacity = '0';
    setTimeout(() => {
        loadingScreen.style.display = 'none';
    }, 500);
};

// Function to search for anime
const searchAnime = async (query) => {
    try {
        const response = await fetch(`${API_URL}?q=${query}&sfw`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.data;
    } catch (error) {
        console.error('Error searching for anime:', error);
        alert('Could not fetch search results. Please try again later.');
        return [];
    }
};

// Function to display anime cards on the home page
const displayAnime = (animeList) => {
    if (!animeGrid) return;
    animeGrid.innerHTML = ''; // Clear the grid

    animeList.forEach(anime => {
        const animeCard = document.createElement('div');
        animeCard.classList.add('anime-card');
        animeCard.innerHTML = `
            <span class="anime-card-badge">${anime.type}</span>
            <img src="${anime.images.jpg.large_image_url}" alt="${anime.title}">
            <div class="anime-card-body">
                <h3 class="anime-card-title">${anime.title}</h3>
            </div>
        `;
        animeCard.addEventListener('click', () => {
            window.location.href = `anime-info.html?id=${anime.mal_id}`;
        });
        animeGrid.appendChild(animeCard);
    });
};

// Event listener for the search bar
if (searchBar) {
    searchBar.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            loadingScreen.style.display = 'flex';
            loadingScreen.style.opacity = '1';
            try {
                const query = searchBar.value;
                const animeList = await searchAnime(query);
                displayAnime(animeList);
            } catch (error) {
                console.error('Error during search:', error);
                alert('An error occurred while searching. Please try again.');
            } finally {
                hideLoadingScreen();
            }
        }
    });
}

// Load popular anime on the home page
const loadPopularAnime = async () => {
    try {
        const response = await fetch(`${API_URL}?order_by=popularity&sort=asc&limit=10`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        displayAnime(data.data);
    } catch (error) {
        console.error('Error loading popular anime:', error);
        if (animeGrid) {
            animeGrid.innerHTML = '<p class="error-message">Could not load popular anime. Please check your connection and try again.</p>';
        }
    } finally {
        hideLoadingScreen();
    }
};

// --- Anime Info Page ---

const populateAnimeInfo = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const animeId = urlParams.get('id');
    if (!animeId) {
        hideLoadingScreen();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${animeId}/full`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const { data: anime } = await response.json();

        document.querySelector('.anime-title').textContent = anime.title;
    document.querySelector('.anime-poster').src = anime.images.jpg.large_image_url;
    document.querySelector('.release-year').textContent = anime.year;
    document.querySelector('.episodes').textContent = `${anime.episodes} Episodes`;
    document.querySelector('.anime-description').textContent = anime.synopsis;

    const ratingContainer = document.querySelector('.rating');
    if (anime.score) {
        const score = (anime.score / 2).toFixed(1); // Convert 10-point scale to 5-star
        const starPercentage = (score / 5) * 100;
        ratingContainer.innerHTML = `
            <div class="stars-outer">
                <div class="stars-inner" style="width: ${starPercentage}%"></div>
            </div>
            <span class="rating-score">${score} / 5</span>
        `;
    }

    const genreBadges = document.querySelector('.genre-badges');
    genreBadges.innerHTML = '';
    anime.genres.forEach(genre => {
        const badge = document.createElement('span');
        badge.classList.add('badge');
        badge.textContent = genre.name;
        genreBadges.appendChild(badge);
    });

    // Populate "Where to Watch" section
    const streamingPlatforms = document.querySelector('.streaming-platforms');
    streamingPlatforms.innerHTML = '';

    if (anime.streaming && anime.streaming.length > 0) {
        anime.streaming.forEach(platform => {
            const platformLink = document.createElement('a');
            platformLink.href = platform.url;
            platformLink.target = '_blank';
            platformLink.classList.add('streaming-button');
            platformLink.textContent = platform.name;
            streamingPlatforms.appendChild(platformLink);
        });
    } else {
        const notAvailable = document.createElement('p');
        notAvailable.textContent = '❌ Not available in your region';
        streamingPlatforms.appendChild(notAvailable);
    }

        // Populate characters
        const charactersResponse = await fetch(`${API_URL}/${animeId}/characters`);
        const charactersData = await charactersResponse.json();
        const charactersGrid = document.querySelector('.characters-grid');
        charactersGrid.innerHTML = ''; // Clear existing characters

        if (charactersData.data && charactersData.data.length > 0) {
            charactersData.data.slice(0, 10).forEach(item => { // Limit to 10 characters
                const characterCard = document.createElement('div');
                characterCard.classList.add('character-card');
                characterCard.innerHTML = `
                    <img src="${item.character.images.jpg.image_url}" alt="${item.character.name}">
                    <p>${item.character.name}</p>
                `;
                charactersGrid.appendChild(characterCard);
            });
        } else {
            document.querySelector('.characters-section').style.display = 'none';
        }
    } catch (error) {
        console.error('Error populating anime info:', error);
        const animeInfoContainer = document.querySelector('.anime-info-container');
        if (animeInfoContainer) {
            animeInfoContainer.innerHTML = '<p class="error-message">Could not load anime details. Please go back and try again.</p>';
        }
    } finally {
        hideLoadingScreen();
    }
};

// Check which page we are on and run the appropriate function
window.addEventListener('load', () => {
    if (window.location.pathname.includes('anime-info.html')) {
        populateAnimeInfo();
    } else {
        loadPopularAnime();
    }
});
