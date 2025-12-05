/*****************************************************
 * UNIT TOGGLE DROPDOWN
 *****************************************************/

// Dropdown toggle button
const unitsToggle = document.getElementById("units-toggle");
const dropDownMenu = document.querySelector(".dropdown-menu");

// Open/close dropdown animation
unitsToggle.addEventListener("click", () => {
    dropDownMenu.classList.toggle("scale-y-0");
    dropDownMenu.classList.toggle("scale-y-100");
    dropDownMenu.classList.toggle("opacity-0");
    dropDownMenu.classList.toggle("opacity-100");
});


/*****************************************************
 * METRIC / IMPERIAL MASTER SWITCH
 *****************************************************/

const unitsSwitch = document.getElementById("units-switch");
const unitsLabel = document.getElementById("units-label");

// Toggle between metric → imperial sets of radio buttons
unitsSwitch.addEventListener("click", () => {

    const imperialMode = !unitsSwitch.checked;

    unitsLabel.textContent = imperialMode
        ? "Switch to metric"
        : "Switch to imperial";

    // Update all unit groups automatically
    toggleGroup("temperature", imperialMode ? "imperial" : "metric");
    toggleGroup("wind-speed", imperialMode ? "imperial" : "metric");
    toggleGroup("precipitation", imperialMode ? "imperial" : "metric");

    // Re-fetch weather using new units
    searchCity();
});

// Switches matching radio group to metric/imperial
function toggleGroup(groupName, unit) {
    const radios = document.querySelectorAll(`input[name="${groupName}"]`);

    // Assumes index 0 = metric, index 1 = imperial
    if (unit === "imperial") {
        radios[1].checked = true;
    } else {
        radios[0].checked = true;
    }
}


/*****************************************************
 * RADIO GROUP LIVE CHANGE (instant refresh)
 *****************************************************/

// Refresh weather whenever any radio input changes
document.querySelectorAll('input[type="radio"]').forEach(radio => {
    radio.addEventListener('change', searchCity);
});


/*****************************************************
 * SEARCH WEATHER UI HANDLING
 *****************************************************/

// Weather output container
const weatherBody = document.getElementById("weather-body");

// Search button click
document.getElementById("search-btn").addEventListener("click", searchCity);

// Main search handler
function searchCity() {
    const city = formatCity(
        document.getElementById("search-field").value.trim()
    );

    clearWeather();

    if (city) {
        getGeoData(city);
    } else {
        resetWeatherBody();
    }
}

// Format user city input properly (Capitalize each word)
function formatCity(input) {
    return input
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(", ");
}

// Clear previous UI
function clearWeather() {
    weatherBody.innerHTML = "";
}

// Show "No result"
function resetWeatherBody() {
    weatherBody.innerHTML = `
        <p class="text-3xl text-neutral-50 font-semibold">No search result found!</p>
    `;
}

// Show/hide success/error/loading messages
function fetchingStatus(section) {
    document.getElementById("error").classList.add("hidden");
    document.getElementById("success").classList.add("hidden");
    document.getElementById(section).classList.remove("hidden");
}


/*****************************************************
 * GEOCODE (CITY → LAT, LON)
 *****************************************************/

async function getGeoData(city) {
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${city}&format=jsonv2`
        );
        if (!res.ok) throw new Error("API error");

        const data = await res.json();

        await getWeather(data[0].lat, data[0].lon, city);

    } catch (error) {
        console.log("Error fetching geolocation:", error);
        fetchingStatus("error");
    }
}


/*****************************************************
 * FETCH WEATHER (Using selected units)
 *****************************************************/

async function getWeather(lat, lon, city) {
    try {
        // Default imperial units
        let urlString =
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            `&daily=weather_code,temperature_2m_min,temperature_2m_max` +
            `&hourly=temperature_2m,weather_code` +
            `&current=temperature_2m,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature` +
            `&wind_speed_unit=mph&temperature_unit=fahrenheit&precipitation_unit=inch`;

        const url = new URL(urlString);

        // Selected radio values
        const tempUnit = document.querySelector('input[name="temperature"]:checked').value;
        const windUnit = document.querySelector('input[name="wind-speed"]:checked').value;
        const precipitationUnit = document.querySelector('input[name="precipitation"]:checked').value;

        // Remove imperial params if metric is selected
        if (tempUnit === "celsius") url.searchParams.delete("temperature_unit");
        if (windUnit === "kph") url.searchParams.delete("wind_speed_unit");
        if (precipitationUnit === "mm") url.searchParams.delete("precipitation_unit");

        // Loading
        showLoading();

        // Fetch weather
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error("API error");

        const data = await res.json();

        // Display UI
        showWeather(data, city, windUnit, precipitationUnit);

    } catch (error) {
        console.log("Error fetching weather:", error);
        fetchingStatus("error");
    }
}


/*****************************************************
 * BUILD FULL WEATHER UI
 *****************************************************/

function showWeather(data, city, windUnit, precipitationUnit) {

    clearWeather();

    const html = `
        <section class="flex flex-col lg:flex-row lg:gap-8 w-full">

            <!-- LEFT COLUMN -->
            <div class="w-full lg:w-[70%]">

                <!-- TODAY -->
                <div class="w-full">
                    <div class="today w-full rounded-3xl bg-neutral-800 bg-[url(../assets/images/bg-today-large.svg)] bg-cover flex items-center justify-around px-6 py-10">
                        
                        <div class="flex flex-col text-neutral-50 py-6 lg:py-14">
                            <span class="capitalize font-semibold text-4xl">${city}</span>
                            <span class="text-2xl mt-6">${new Date().toDateString()}</span>
                        </div>

                        <div class="flex flex-col sm:flex-row gap-6 items-center">
                            <img src="${getWeatherIcon(data.current?.weather_code ?? 0)}" class="w-14 h-14">
                            <span class="text-neutral-50 text-7xl">${Math.round(data.current?.temperature_2m ?? 0)}&deg;</span>
                        </div>
                    </div>

                    <!-- TODAY STATS -->
                    <div class="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-4">
                        <div class="bg-neutral-800 rounded-xl text-neutral-50 p-4">
                            <span class="block mb-3 text-neutral-500">Feels Like</span>
                            <span class="text-3xl">${Math.round(data.current?.apparent_temperature ?? 0)}&deg;</span>
                        </div>

                        <div class="bg-neutral-800 rounded-xl text-neutral-50 p-4">
                            <span class="block mb-3 text-neutral-500">Humidity</span>
                            <span class="text-3xl">${data.current?.relative_humidity_2m ?? "--"} %</span>
                        </div>

                        <div class="bg-neutral-800 rounded-xl text-neutral-50 p-4">
                            <span class="block mb-3 text-neutral-500">Wind</span>
                            <span class="text-3xl">${data.current?.wind_speed_10m ?? 0} ${windUnit}</span>
                        </div>

                        <div class="bg-neutral-800 rounded-xl text-neutral-50 p-4">
                            <span class="block mb-3 text-neutral-500">Precipitation</span>
                            <span class="text-3xl">${data.current?.precipitation ?? 0} ${precipitationUnit}</span>
                        </div>
                    </div>
                </div>

                <!-- DAILY FORECAST -->
                <div class="mt-5">
                    <span class="text-neutral-50 font-bold">Daily forecast</span>

                    <div class="grid grid-cols-3 lg:grid-cols-7 gap-2 text-neutral-50 mt-2">
                        ${generateDailyForecast(data)}
                    </div>
                </div>
            </div>


            <!-- RIGHT COLUMN (Hourly Forecast) -->
            <div class="w-full lg:w-[30%] bg-neutral-800 rounded-3xl p-4 mt-2 md:mt-0">
                
                <div class="flex justify-between items-center mb-4">
                    <span class="text-neutral-50 font-bold">Hourly forecast</span>

                    <!-- Day Selector -->
                    <button id="day-hours" class="flex items-center gap-2 bg-neutral-700 px-2 p-1 rounded-lg hover:bg-neutral-500 transition-colors duration-300 cursor-pointer text-neutral-50 capitalize text-md">
                        ${new Date().toLocaleDateString("en-US", { weekday: "long" })}
                        <img src="./assets/images/icon-dropdown.svg">
                    </button>

                    <!-- Dropdown -->
                    <div id="days-dropdown" class="absolute right-0 mt-2 w-40 bg-neutral-700 rounded-lg shadow-lg hidden flex-col z-50"></div>
                </div>

                <!-- Hourly Items -->
                <div class="hourly-forecast sm:h-[520px] h-80 overflow-y-auto pr-2 text-neutral-50">
                    ${generateHourlyForecast(data)}
                </div>
            </div>

        </section>
    `;

    weatherBody.innerHTML = html;
}


/*****************************************************
 * LOADING UI
 *****************************************************/

function showLoading() {
    weatherBody.innerHTML = `
        <div class="flex flex-col items-center h-64">
            <p class="text-neutral-50 text-6xl">loading...</p>
            <div class="w-16 h-16 border-8 border-white/20 border-t-white rounded-full animate-spin mt-4"></div>
        </div>
    `;
}


/*****************************************************
 * DAILY FORECAST
 *****************************************************/

function generateDailyForecast(data) {
    return data.daily.time.map((day, i) => `
        <div class="text-center bg-neutral-800 p-2 rounded-md">
            <span>${new Date(day).toLocaleDateString("en-US", { weekday: "short" })}</span>
            <img src="${getWeatherIcon(data.daily.weather_code[i])}">
            <div class="flex items-center justify-between">
                <span class="font-semibold">${Math.round(data.daily.temperature_2m_max[i])}&deg;</span>
                <span class="font-semibold">${Math.round(data.daily.temperature_2m_min[i])}&deg;</span>
            </div>
        </div>
    `).join("");
}


/*****************************************************
 * HOURLY FORECAST
 *****************************************************/

function formatHour(dateString) {
    const h = new Date(dateString).getHours();
    const hour12 = h % 12 || 12;
    const ampm = h < 12 ? "AM" : "PM";
    return `${hour12} ${ampm}`;
}

function generateHourlyForecast(data) {
    const now = Date.now();
    const startIndex = data.hourly.time.findIndex(t => new Date(t) > now);
    const endIndex = startIndex + 12;

    const hours = data.hourly.time.slice(startIndex, endIndex);
    const temps = data.hourly.temperature_2m.slice(startIndex, endIndex);
    const weatherCodes = data.hourly.weather_code.slice(startIndex, endIndex);

    return hours.map((t, i) => `
        <div class="flex justify-between bg-neutral-700 rounded-md py-2 px-4 mb-4 items-center font-bold text-neutral-50">
            <div class="flex items-center gap-4">
                <img src="${getWeatherIcon(weatherCodes[i])}" class="w-8 h-8">
                <span>${formatHour(t)}</span>
            </div>
            <span>${Math.round(temps[i])}&deg;</span>
        </div>
    `).join("");
}


/*****************************************************
 * WEATHER ICONS
 *****************************************************/

function getWeatherIcon(code) {
    const icons = {
        0: "./assets/images/icon-sunny.webp",
        1: "./assets/images/icon-partly-cloudy.webp",
        2: "./assets/images/icon-partly-cloudy.webp",
        3: "./assets/images/icon-overcast.webp",
        45: "./assets/images/icon-fog.webp",
        48: "./assets/images/icon-fog.webp",
        51: "./assets/images/icon-drizzle.webp",
        53: "./assets/images/icon-drizzle.webp",
        55: "./assets/images/icon-drizzle.webp",
        56: "./assets/images/icon-drizzle.webp",
        57: "./assets/images/icon-drizzle.webp",
        61: "./assets/images/icon-rain.webp",
        63: "./assets/images/icon-rain.webp",
        65: "./assets/images/icon-rain.webp",
        80: "./assets/images/icon-rain.webp",
        81: "./assets/images/icon-rain.webp",
        82: "./assets/images/icon-rain.webp",
        66: "./assets/images/icon-drizzle.webp",
        67: "./assets/images/icon-drizzle.webp",
        71: "./assets/images/icon-snow.webp",
        73: "./assets/images/icon-snow.webp",
        75: "./assets/images/icon-snow.webp",
        77: "./assets/images/icon-snow.webp",
        85: "./assets/images/icon-snow.webp",
        86: "./assets/images/icon-snow.webp",
        95: "./assets/images/icon-storm.webp",
        96: "./assets/images/icon-storm.webp",
        99: "./assets/images/icon-storm.webp",
    };

    return icons[code] || "./assets/images/icon-sunny.webp";
}


/*****************************************************
 * RESET / INITIAL SCREEN
 *****************************************************/

document.getElementById("retry").addEventListener("click", () => {
    fetchingStatus("success");
    resetWeatherBody();
});

// Initial empty UI
window.addEventListener("load", resetWeatherBody);
