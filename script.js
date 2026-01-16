const burger = document.querySelector(".burger");
const open = ["dots4", "dots5", "dots6"];
const dot = document.querySelectorAll(".dots");
const menu = document.querySelector(".menu-burger");
const noScroll = document.body;
burger.addEventListener("click", () => {
  dot.forEach((dots, index) => {
    dots.classList.toggle(open[index]);
  });
  menu.classList.toggle("open");
  noScroll.classList.toggle("no-scroll");
});

/*SUGGESTION ADRESSE ESTIMATION*/
const depart = document.getElementById("depart-estimation");
const suggestionsDepart = document.querySelector(
  ".suggestion-depart-estimation"
);

let timeoutDepart = null;

depart.addEventListener("input", function () {
  const query = this.value;
  clearTimeout(timeoutDepart);

  if (query.length < 3) {
    suggestionsDepart.innerHTML = "";
    return;
  }

  timeoutDepart = setTimeout(() => {
    fetch(
      `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(
        query
      )}&limit=5`
    )
      .then((response) => response.json())
      .then((data) => {
        suggestionsDepart.innerHTML = "";
        data.features.forEach((feature) => {
          const suggestion = document.createElement("div");
          suggestion.textContent = feature.properties.label;
          suggestion.addEventListener("click", () => {
            depart.value = feature.properties.label;
            suggestionsDepart.innerHTML = "";
          });
          suggestionsDepart.appendChild(suggestion);
        });
      });
  }, 300); // petit délai pour éviter les appels trop rapides
});

const arrive = document.getElementById("arrive-estimation");
const suggestionsArrive = document.querySelector(
  ".suggestion-arrive-estimation"
);

let timeoutArrive = null;

arrive.addEventListener("input", function () {
  const query = this.value;
  clearTimeout(timeoutArrive);

  if (query.length < 3) {
    suggestionsArrive.innerHTML = "";
    return;
  }

  timeoutArrive = setTimeout(() => {
    fetch(
      `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(
        query
      )}&limit=5`
    )
      .then((response) => response.json())
      .then((data) => {
        suggestionsArrive.innerHTML = "";
        data.features.forEach((feature) => {
          const suggestion = document.createElement("div");
          suggestion.textContent = feature.properties.label;
          suggestion.addEventListener("click", () => {
            arrive.value = feature.properties.label;
            suggestionsArrive.innerHTML = "";
          });
          suggestionsArrive.appendChild(suggestion);
        });
      });
  }, 300); // petit délai pour éviter les appels trop rapides
});
/*FIN SUGGESTION ADRESSE ESTIMATION*/

/*MAP ET CALCUL ITINERAIRES OPENSTREET*/
document.addEventListener("DOMContentLoaded", () => {
  // Supprimer la carte précédente uniquement si elle existe

  // Initialisation de la carte
  const map = L.map("map").setView([48.866667, 2.333333], 11);
  window.map = map;

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  let markers = [];
  let routeLine = null;

  // Géocodage : adresse → coordonnées
  async function geocode(adresse) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      adresse
    )}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.length === 0) throw new Error("Adresse introuvable : " + adresse);

    const { lat, lon } = data[0];
    return { lat: parseFloat(lat), lon: parseFloat(lon) };
  }

  // Distance réelle via OSRM
  async function getDistanceOSRM(lat1, lon1, lat2, lon2) {
    const url = `https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.code === "Ok") {
      const route = data.routes[0];

      if (routeLine) map.removeLayer(routeLine);
      routeLine = L.geoJSON(route.geometry, {
        color: "dodgerblue",
        weight: 6,
      }).addTo(map);

      return route.distance / 1000; // km
    } else {
      throw new Error("Erreur OSRM : " + data.message);
    }
  }

  // Calcul principal
  async function calculer() {
    const depart = document.getElementById("depart-estimation").value.trim();
    const arrivee = document.getElementById("arrive-estimation").value.trim();
    const resultEuro = document.getElementById("result-euro");
    const resultWay = document.getElementById("result-way");

    if (!depart || !arrivee) {
      alert("Veuillez entrer deux adresses valides !");
      return;
    }

    try {
      result.textContent = "⏳ Estimation en cours...";
      console.log("Départ:", depart);
      console.log("Arrivée:", arrivee);
      const coordDepart = await geocode(depart);
      const coordArrivee = await geocode(arrivee);

      markers.forEach((m) => map.removeLayer(m));
      markers = [
        L.marker([coordDepart.lat, coordDepart.lon])
          .addTo(map)
          .bindPopup("Départ")
          .openPopup(),
        L.marker([coordArrivee.lat, coordArrivee.lon])
          .addTo(map)
          .bindPopup("Arrivée"),
      ];

      map.fitBounds(L.latLngBounds(markers.map((m) => m.getLatLng())), {
        padding: [50, 50],
      });

      const distanceKm = await getDistanceOSRM(
        coordDepart.lat,
        coordDepart.lon,
        coordArrivee.lat,
        coordArrivee.lon
      );
      const prix = 3 + 7 + distanceKm * 2;

      resultWay.textContent = `${distanceKm.toFixed(2)} Km`;
      resultEuro.textContent = `${prix.toFixed(2)} €`;
      result.textContent = "";
    } catch (err) {
      console.error(err);
      alert("Erreur : " + err.message);
    }
  }

  // Réinitialiser la carte
  function resetCarte() {
    document.getElementById("depart-estimation").value = "";
    document.getElementById("arrive-estimation").value = "";
    document.getElementById("result-euro").textContent = "";
    document.getElementById("result-way").textContent = "";

    markers.forEach((m) => map.removeLayer(m));
    markers = [];

    if (routeLine) {
      map.removeLayer(routeLine);
      routeLine = null;
    }

    map.setView([46.5, 2.5], 6);
  }
  // Boutons
  document.getElementById("btnCalc").addEventListener("click", calculer);
  document.getElementById("btnReset").addEventListener("click", resetCarte);
});
/*FIN MAP ET CALCUL ITINERAIRE OPENSTREET*/
