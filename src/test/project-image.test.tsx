import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProjectImage } from "@/components/site/Placeholder";

describe("Project image", () => {
  it("renders the linked image when a public URL is available", () => {
    render(
      <ProjectImage
        src="/api/media/m-1/file"
        alt="Proyek"
        label="Proyek"
        className="aspect-video"
      />,
    );
    const img = screen.getByRole("img", { name: "Proyek" });
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("src", "/api/media/m-1/file");
  });

  it("shows the placeholder when the project has no image", () => {
    render(<ProjectImage src="" label="Tanpa gambar" className="aspect-video" />);
    const placeholder = screen.getByRole("img", { name: "Tanpa gambar" });
    expect(placeholder.tagName).not.toBe("IMG");
    expect(placeholder).toHaveTextContent("Tanpa gambar");
  });

  it("falls back to the placeholder when the image fails to load", () => {
    render(<ProjectImage src="/api/media/missing/file" alt="Hilang" label="Hilang" />);
    fireEvent.error(screen.getByRole("img", { name: "Hilang" }));
    const fallback = screen.getByRole("img", { name: "Hilang" });
    expect(fallback.tagName).not.toBe("IMG");
    expect(fallback).toHaveTextContent("Hilang");
  });

  it("applies the saved fit and focal position to the frame", () => {
    render(
      <ProjectImage
        src="/api/media/m-2/file"
        alt="Poster"
        label="Poster"
        fit="contain"
        posX={20}
        posY={80}
        className="aspect-video"
      />,
    );
    const img = screen.getByRole("img", { name: "Poster" });
    expect(img).toHaveStyle({ objectFit: "contain", objectPosition: "20% 80%" });
  });
});
