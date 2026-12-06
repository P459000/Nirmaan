export const programSlugFromCode = (code) =>
  code.toLowerCase().replace(/_/g, "-");

export const titleCase = (value) =>
  value
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
