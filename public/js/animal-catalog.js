(function registerAnimalCatalog() {
  function initSpeciesAutocomplete() {
    document.querySelectorAll("[data-species-autocomplete='true']").forEach((input) => {
      const datalist = input.parentElement?.querySelector("#species-suggestions") || document.querySelector("#species-suggestions");
      if (!datalist || input.dataset.bound === "1") {
        return;
      }

      input.dataset.bound = "1";
      let timer = null;
      input.addEventListener("input", () => {
        window.clearTimeout(timer);
        const query = input.value.trim();
        if (query.length < 2) {
          return;
        }

        timer = window.setTimeout(async () => {
          try {
            const response = await fetch(`/api/species/search?q=${encodeURIComponent(query)}`);
            if (!response.ok) {
              return;
            }

            const payload = await response.json();
            if (!Array.isArray(payload.results)) {
              return;
            }

          datalist.replaceChildren(...payload.results.map((name) => new Option(String(name), String(name))));
          } catch (error) {
            console.error("Tierarten-Autovervollständigung konnte nicht geladen werden", error);
          }
        }, 180);
      });
    });
  }

  function initBreedCatalog() {
    const species = document.querySelector("#animal-species");
    const breed = document.querySelector("#animal-breed");
    const choice = document.querySelector("#animal-breed-choice");
    const template = document.querySelector("#animal-breed-options");
    const preview = document.querySelector("#animal-breed-preview");
    if (!species || !breed || !choice || !template || !preview || choice.dataset.bound) return;
    choice.dataset.bound = "1";
    const all = [...template.content.querySelectorAll("option")];
    const image = preview.querySelector("img");
    const caption = preview.querySelector("figcaption");
    let previousSpecies = species.value.trim().toLocaleLowerCase("de-DE");

    function updatePreview() {
      const selected = [...choice.options].find((option) => option.value === breed.value);
      if (!selected?.dataset.image) {
        preview.classList.add("d-none");
        image.removeAttribute("src");
        return;
      }
      image.src = selected.dataset.image;
      image.alt = `Bild der Rasse ${selected.value}`;
      caption.replaceChildren();
      if (selected.dataset.source) {
        const link = document.createElement("a");
        link.href = selected.dataset.source;
        link.textContent = selected.dataset.credit || "Bildquelle";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        caption.append(link);
      } else {
        caption.textContent = selected.dataset.credit || "";
      }
      preview.classList.remove("d-none");
    }

    function updateChoices() {
      const currentSpecies = species.value.trim().toLocaleLowerCase("de-DE");
      if (currentSpecies !== previousSpecies) breed.value = "";
      previousSpecies = currentSpecies;
      const options = all.filter((option) => option.dataset.species.toLocaleLowerCase("de-DE") === currentSpecies);
      const prompt = currentSpecies
        ? options.length ? "Rasse aus Katalog auswählen" : "Keine Rassen geladen – eigene Eingabe möglich"
        : "Tierart wählen, um Rassen anzuzeigen";
      choice.replaceChildren(new Option(prompt, ""), ...options.map((option) => option.cloneNode(true)));
      choice.value = options.some((option) => option.value === breed.value) ? breed.value : "";
      updatePreview();
    }

    species.addEventListener("input", updateChoices);
    choice.addEventListener("change", () => {
      if (choice.value) {
        breed.value = choice.value;
      }
      updatePreview();
    });
    breed.addEventListener("input", updatePreview);
    updateChoices();
  }

  window.HeartPetFeatures?.register("species-autocomplete", initSpeciesAutocomplete, { contexts: ["page", "fragment"] });
  window.HeartPetFeatures?.register("breed-catalog", initBreedCatalog, { contexts: ["page", "fragment"] });
})();
