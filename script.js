console.log("SCRIPT LOADED SUCCESSFULLY!");

function cleanInput(s) {
  if (!s) return "";
 
  s = s.trim();
  s = s.replace(/\b(district|dist|city|state|county)\b/ig, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function titleCase(s){
  return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

async function tryGeocodeOpenMeteo(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5`;
  console.log("OpenMeteo geocode URL:", url);
  const res = await fetch(url);
  return await res.json();
}

async function tryGeocodeNominatim(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
  console.log("Nominatim geocode URL:", url);
  const res = await fetch(url, {
    headers: {
 
      'Accept-Language': 'en'
    }
  });
  return await res.json();
}

async function fetchWeatherForCoords(lat, lon) {
  const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  console.log("Weather URL:", weatherURL);
  const res = await fetch(weatherURL);
  return await res.json();
}

async function getWeather() {
  const raw = document.getElementById("city").value || "";
  const result = document.getElementById("result");
  result.innerHTML = "";
  if (!raw.trim()) {
    result.innerHTML = "Please enter a city!";
    return;
  }

  const attempts = [];
  const cleaned = cleanInput(raw);
  attempts.push(raw);
  if (cleaned && cleaned !== raw) attempts.push(cleaned);
 
  attempts.push(titleCase(cleaned || raw));
  attempts.push((cleaned || raw) + " India");
  attempts.push((cleaned || raw) + ", India");

  console.log("Search attempts:", attempts);

  try {
    let found = null;

    for (const q of attempts) {
      if (!q) continue;
      const g = await tryGeocodeOpenMeteo(q);
      console.log("OpenMeteo result for", q, g);
      if (g && g.results && g.results.length > 0) {
       
        found = {
          name: g.results[0].name,
          latitude: g.results[0].latitude,
          longitude: g.results[0].longitude,
          country: g.results[0].country
        };
        break;
      }
    }

    if (!found) {
      const q = cleaned || raw;
      const nom = await tryGeocodeNominatim(q);
      console.log("Nominatim result:", nom);
      if (Array.isArray(nom) && nom.length > 0) {
        found = {
          name: nom[0].display_name,
          latitude: nom[0].lat,
          longitude: nom[0].lon,
          country: ""
        };
      }
    }

    if (!found) {
      result.innerHTML = "City not found!";
      return;
    }

    console.log("Using coordinates:", found);

    const weatherData = await fetchWeatherForCoords(found.latitude, found.longitude);
    console.log("Weather data:", weatherData);

    if (!weatherData || !weatherData.current_weather) {
      result.innerHTML = "Weather data unavailable for this location.";
      return;
    }

    const temp = weatherData.current_weather.temperature;
    const wind = weatherData.current_weather.windspeed;

    result.innerHTML = `
      <h3>${found.name} ${found.country ? (", " + found.country) : ""}</h3>
      🌡 Temperature: ${temp}°C<br>
      💨 Wind Speed: ${wind} km/h
    `;
  } catch (err) {
    console.error(err);
    result.innerHTML = "Error fetching weather!";
  }
}
