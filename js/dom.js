// Small helpers to build HTML from JavaScript.

// Text always goes in as plain text, never as HTML, so a subject called
// "<b>Maths</b>" shows exactly that and cannot run code on the page.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "style") for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
    else if (key in node && !["list", "dir"].includes(key)) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

// A row of choices where only one can be picked.
export function choices({ name, legend, options, value, label, className = "", face }) {
  return el("fieldset", {},
    el("legend", { textContent: legend }),
    el("div", { className: `choices ${className}` }, options.map((option) => el("label", {},
      el("input", { type: "radio", name, value: option, checked: option === value, "aria-label": label(option) }),
      face ? face(option) : el("span", { textContent: label(option) })))));
}

export function field(label, input, hint) {
  return el("label", { className: "field" }, el("span", { textContent: label }), input,
    hint ? el("small", { textContent: hint }) : null);
}

// A form that checks its values first. It shows what is wrong, or hands the values over.
export function form({ check, onValid, t }, ...children) {
  const error = el("p", { className: "error", role: "alert", hidden: true });
  const node = el("form", { noValidate: true }, children.slice(0, -1), error, children.at(-1));
  node.addEventListener("input", () => { error.hidden = true; });
  node.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(node));
    const problem = check(values);
    error.hidden = !problem;
    error.textContent = problem ? t(problem) : "";
    if (!problem) onValid(values);
  });
  return node;
}
