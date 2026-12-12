import { toPng } from "html-to-image";

export async function capturePdfPng(element: HTMLElement, options: Parameters<typeof toPng>[1]): Promise<string> {
  const root = document.documentElement;
  const originalTheme = root.getAttribute("data-theme");

  if (originalTheme !== "light") {
    root.setAttribute("data-theme", "light");
  }

  try {
    return await toPng(element, options);
  } finally {
    if (originalTheme === null) {
      root.removeAttribute("data-theme");
    } else if (originalTheme !== "light") {
      root.setAttribute("data-theme", originalTheme);
    }
  }
}
