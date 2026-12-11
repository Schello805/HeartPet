(function registerEventForms() {
  function initEventFormBehavior(scope = document) {
    scope.querySelectorAll("[data-event-form]").forEach((form) => {
      if (form.dataset.eventBound === "1") {
        return;
      }
      form.dataset.eventBound = "1";

      const kindInputs = [...form.querySelectorAll("[data-event-kind-select]")];
      const dateWrap = form.querySelector("[data-event-date-wrap]");
      const dateInput = form.querySelector("[data-event-date]");
      const timeWrap = form.querySelector("[data-event-time-wrap]");
      const timeInput = form.querySelector("[data-event-time]");
      const handledByVet = form.querySelector("[data-handled-by-vet]");
      const veterinarianFields = form.querySelector("[data-veterinarian-fields]");
      const veterinarianSelect = form.querySelector('select[name="veterinarian_id"]');
      const createReminder = form.querySelector("[data-create-reminder]");
      const reminderInlineWrap = form.querySelector("[data-reminder-inline-wrap]");
      const vetInlineWrap = form.querySelector("[data-vet-inline-wrap]");
      const vaccinationCertificateWrap = form.querySelector("[data-vaccination-certificate-wrap]");
      const vaccinationCertificate = form.querySelector("[data-vaccination-certificate]");
      const vaccinationPresetWrap = form.querySelector("[data-vaccination-preset-wrap]");
      const vaccinationChoices = [...form.querySelectorAll("[data-vaccination-choice]")];
      const titleInput = form.querySelector("[data-event-title]");
      const titleLabel = form.querySelector("[data-event-title-label]");

      function validateVaccinationSelection() {
        if (!titleInput) return;
        const isVaccination = kindInputs.find((input) => input.checked)?.value === "vaccination";
        const hasSelection = vaccinationChoices.some((input) => input.checked) || Boolean(titleInput.value.trim());
        titleInput.setCustomValidity(isVaccination && !hasSelection ? "Bitte wähle mindestens eine Impfung aus oder gib eine andere Impfung ein." : "");
      }

      function updateEventForm() {
        const kind = kindInputs.find((input) => input.checked)?.value || "medication";
        const needsDate = kind !== "note" && kind !== "feeding";
        const needsTime = kind === "appointment" || kind === "reminder" || kind === "feeding";
        const canUseVeterinarian = ["medication", "vaccination", "appointment"].includes(kind);
        const showVeterinarian = canUseVeterinarian && Boolean(handledByVet?.checked);
        const canHaveReminder = ["medication", "vaccination", "appointment"].includes(kind);
        const isVaccination = kind === "vaccination";

        if (vaccinationCertificateWrap) {
          vaccinationCertificateWrap.hidden = !isVaccination;
        }
        if (vaccinationCertificate) {
          vaccinationCertificate.disabled = !isVaccination;
          if (!isVaccination) vaccinationCertificate.value = "";
        }
        if (vaccinationPresetWrap) {
          vaccinationPresetWrap.hidden = !isVaccination;
        }
        vaccinationChoices.forEach((input) => {
          input.disabled = !isVaccination;
        });
        if (titleInput) {
          titleInput.required = !isVaccination;
          titleInput.placeholder = isVaccination ? "Andere Impfung ergänzen" : "z. B. Wurmkur, Tollwut, Nachkontrolle";
        }
        if (titleLabel) {
          titleLabel.textContent = isVaccination ? "Andere Impfung (optional)" : "Bezeichnung";
        }

        if (dateWrap) {
          dateWrap.hidden = !needsDate;
        }
        if (dateInput) {
          dateInput.required = needsDate;
          if (!needsDate) {
            dateInput.value = "";
          }
        }

        if (timeWrap) {
          timeWrap.hidden = !needsTime;
        }
        if (timeInput) {
          timeInput.required = needsTime;
          if (!needsTime) {
            timeInput.value = "";
          }
        }

        if (veterinarianFields) {
          veterinarianFields.hidden = !showVeterinarian;
        }
        if (vetInlineWrap) {
          vetInlineWrap.hidden = !canUseVeterinarian;
        }
        if (handledByVet && !canUseVeterinarian) {
          handledByVet.checked = false;
        }
        if (veterinarianSelect) {
          veterinarianSelect.disabled = !showVeterinarian;
          veterinarianSelect.required = false;
          veterinarianSelect.setAttribute("aria-required", showVeterinarian ? "true" : "false");
        }

        if (createReminder) {
          createReminder.disabled = !canHaveReminder;
          if (!canHaveReminder) {
            createReminder.checked = false;
          }
        }

        if (reminderInlineWrap) {
          reminderInlineWrap.hidden = !canHaveReminder;
        }
        validateVaccinationSelection();
      }

      kindInputs.forEach((input) => input.addEventListener("change", updateEventForm));
      vaccinationChoices.forEach((input) => input.addEventListener("change", validateVaccinationSelection));
      titleInput?.addEventListener("input", validateVaccinationSelection);
      handledByVet?.addEventListener("change", updateEventForm);
      form.addEventListener("submit", (event) => {
        if (!handledByVet?.checked || veterinarianSelect?.value) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        const modalElement = document.querySelector("#event-veterinarian-modal");
        const modalSelect = modalElement?.querySelector("[data-event-veterinarian-modal-select]");
        const applyButton = modalElement?.querySelector("[data-event-veterinarian-apply]");
        const removeButton = modalElement?.querySelector("[data-event-veterinarian-remove]");
        if (!modalElement || !modalSelect || !applyButton || !removeButton || !window.bootstrap?.Modal) return;

        modalSelect.replaceChildren(...[...veterinarianSelect.options].map((option) => option.cloneNode(true)));
        modalSelect.value = "";
        applyButton.disabled = true;
        modalSelect.onchange = () => {
          applyButton.disabled = !modalSelect.value;
        };

        const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement);
        applyButton.onclick = () => {
          if (!modalSelect.value) return;
          veterinarianSelect.value = modalSelect.value;
          modal.hide();
          form.requestSubmit();
        };
        removeButton.onclick = () => {
          handledByVet.checked = false;
          updateEventForm();
          modal.hide();
          form.requestSubmit();
        };
        modalElement.addEventListener("shown.bs.modal", () => modalSelect.focus(), { once: true });
        modal.show();
      }, { capture: true });
      updateEventForm();
    });
  }

  function initVaccinationPresets(scope = document) {
    scope.querySelectorAll("[data-vaccination-preset]").forEach((select) => {
      if (select.dataset.bound === "1") return;
      select.dataset.bound = "1";
      select.addEventListener("change", () => {
        const form = select.closest("form");
        const target = form?.querySelector(select.dataset.vaccinationTarget || "");
        if (!(target instanceof HTMLInputElement)) return;
        if (select.value === "__custom__") {
          target.value = "";
          target.focus();
        } else if (select.value) {
          target.value = select.value;
        }
        target.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
  }

  function initVaccinationCompletion(scope = document) {
    const modalElement = document.querySelector("#vaccination-completion-modal");
    const modalForm = modalElement?.querySelector("[data-vaccination-completion-form]");
    const dateInput = modalElement?.querySelector("[data-vaccination-completion-date]");
    const title = modalElement?.querySelector("[data-vaccination-completion-title]");
    if (!modalElement || !modalForm || !dateInput || !title || !window.bootstrap?.Modal) return;

    scope.querySelectorAll("form[data-vaccination-completion]").forEach((form) => {
      if (form.dataset.vaccinationCompletionBound === "1") return;
      form.dataset.vaccinationCompletionBound = "1";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();

      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: document.body.dataset.instanceTimezone || "UTC", year: "numeric", month: "2-digit", day: "2-digit",
      }).formatToParts(new Date());
      const part = (type) => parts.find((item) => item.type === type).value;
      const localToday = `${part("year")}-${part("month")}-${part("day")}`;
        modalForm.action = form.action;
        dateInput.value = localToday;
        dateInput.max = localToday;
        title.textContent = form.dataset.reminderTitle || "Impfung";

        modalElement.addEventListener("shown.bs.modal", () => dateInput.focus(), { once: true });
        window.bootstrap.Modal.getOrCreateInstance(modalElement).show();
      }, { capture: true });
    });
  }

  window.HeartPetFeatures?.register("event-form", initEventFormBehavior, { contexts: ["page", "fragment"] });
  window.HeartPetFeatures?.register("vaccination-presets", initVaccinationPresets, { contexts: ["page", "fragment"] });
  window.HeartPetFeatures?.register("vaccination-completion", initVaccinationCompletion, { contexts: ["page", "fragment"] });
})();
