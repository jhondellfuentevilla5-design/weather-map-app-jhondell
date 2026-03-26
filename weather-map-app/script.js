const WEATHER_API_KEY = '0bba9dfe3e57387b0b631500c99adc53';

let map = null;
let marker = null;

function initMap() {
  map = new google.maps.Map(document.getElementById('map'), {
    center: { lat: 20, lng: 0 },
    zoom: 2,
    styles: [
      { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
      { elementType: 'labels.text.fill', stylers: [{ color: '#aaaaaa' }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f3460' }] },
      { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#16213e' }] },
      { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    ],
  });

  map.addListener('click', async (e) => {
    const lat = e.latLng.lat();
    const lon = e.latLng.lng();
    await fetchWeatherByCoords(lat, lon);
  });

  document.getElementById('mapHint').classList.remove('hidden');
}

function setLoading(loading) {
  document.getElementById('btnText').textContent = loading ? 'Searching...' : 'Search';
  document.getElementById('btnSpinner').classList.toggle('hidden', !loading);
  document.getElementById('searchBtn').disabled = loading;
}

function showError(message) {
  document.getElementById('errorText').textContent = message;
  document.getElementById('errorMsg').classList.remove('hidden');
  document.getElementById('weatherCard').classList.add('hidden');
}

function clearError() {
  document.getElementById('errorMsg').classList.add('hidden');
}

function getWeatherIcon(id) {
  if (id >= 200 && id < 300) return 'fa-bolt';
  if (id >= 300 && id < 400) return 'fa-cloud-drizzle';
  if (id >= 500 && id < 600) return 'fa-cloud-rain';
  if (id >= 600 && id < 700) return 'fa-snowflake';
  if (id >= 700 && id < 800) return 'fa-smog';
  if (id === 800) return 'fa-sun';
  if (id === 801 || id === 802) return 'fa-cloud-sun';
  return 'fa-cloud';
}

function displayWeather(data) {
  const { name, sys, main, weather, wind, coord } = data;

  document.getElementById('cityName').textContent = `${name}, ${sys.country}`;
  document.getElementById('description').textContent = weather[0].description;
  document.getElementById('temperature').textContent = `${Math.round(main.temp)}°C`;
  document.getElementById('windSpeed').textContent = `${Math.round(wind.speed * 3.6)} km/h wind`;
  document.getElementById('coords').textContent = `${coord.lat.toFixed(2)}, ${coord.lon.toFixed(2)}`;

  const iconEl = document.getElementById('weatherIcon');
  iconEl.className = `fa-solid ${getWeatherIcon(weather[0].id)} weather-icon`;

  document.getElementById('weatherCard').classList.remove('hidden');
}

function updateMap(lat, lon, cityName) {
  if (!map) return;
  const position = { lat, lng: lon };
  map.setCenter(position);
  map.setZoom(11);
  if (marker) marker.setMap(null);
  marker = new google.maps.Marker({
    position,
    map,
    title: cityName,
    animation: google.maps.Animation.DROP,
  });
}

async function fetchWeatherByCoords(lat, lon) {
  clearError();
  setLoading(true);
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API_KEY}`
    );

    if (res.status === 401) {
      showError('API key error. Please check your OpenWeatherMap key.');
      return;
    }
    if (!res.ok) {
      showError(`Something went wrong (status ${res.status}). Please try again.`);
      return;
    }

    const data = await res.json();
    displayWeather(data);
    updateMap(lat, lon, data.name);

  } catch (err) {
    showError('Network error. Please check your connection and try again.');
    console.error(err);
  } finally {
    setLoading(false);
  }
}

async function searchCity() {
  const input = document.getElementById('cityInput').value.trim();

  if (!input) {
    showError('Please enter a city name.');
    return;
  }

  clearError();
  setLoading(true);

  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(input)}&units=metric&appid=${WEATHER_API_KEY}`
    );

    if (res.status === 401) {
      showError('API key error. Please check your OpenWeatherMap key.');
      return;
    }
    if (res.status === 404) {
      showError(`City "${input}" not found. Please check the spelling and try again.`);
      return;
    }
    if (!res.ok) {
      showError(`Something went wrong (status ${res.status}). Please try again.`);
      return;
    }

    const data = await res.json();
    displayWeather(data);
    updateMap(data.coord.lat, data.coord.lon, data.name);

  } catch (err) {
    showError('Network error. Please check your connection and try again.');
    console.error(err);
  } finally {
    setLoading(false);
  }
}

document.getElementById('searchBtn').addEventListener('click', searchCity);
document.getElementById('cityInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchCity();
});
