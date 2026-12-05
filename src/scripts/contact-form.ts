const controls = document.querySelectorAll<
  HTMLInputElement | HTMLTextAreaElement
>(".form-control");

controls.forEach((control) => {
  const clearButton = document.querySelector<HTMLButtonElement>(
    `[data-clear-for="${control.id}"]`,
  );

  if (!clearButton) return;

  const updateClearButton = () => {
    clearButton.hidden = control.value.length === 0;
  };

  control.addEventListener("input", updateClearButton);

  clearButton.addEventListener("click", () => {
    control.value = "";
    control.dispatchEvent(new Event("input", { bubbles: true }));
    control.focus();
  });

  updateClearButton();
});
