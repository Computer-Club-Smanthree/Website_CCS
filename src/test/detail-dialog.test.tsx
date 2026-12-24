import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DetailDialog } from "@/components/site/DetailDialog";

describe("Project detail dialog", () => {
  it("shows the same project image and opens a fullscreen view that keeps it whole", async () => {
    render(
      <DetailDialog
        open
        onOpenChange={() => {}}
        kind="Detail proyek"
        title="Proyek bergambar"
        mediaUrl="/api/media/proyek/file"
        mediaAlt="Proyek bergambar"
        allowFullscreen
        fields={[{ label: "Divisi", value: "Coding Division" }]}
      />,
    );

    const images = screen.getAllByRole("img", { name: "Proyek bergambar", hidden: true });
    expect(images.length).toBe(1);
    expect(images[0]).toHaveAttribute("src", "/api/media/proyek/file");
    expect(images[0]).toHaveStyle({ objectFit: "contain" });

    fireEvent.click(screen.getByRole("button", { name: /perbesar gambar/i }));

    await waitFor(() => {
      const afterOpen = screen.getAllByRole("img", {
        name: "Proyek bergambar",
        hidden: true,
      });
      expect(afterOpen.length).toBeGreaterThanOrEqual(2);
      for (const img of afterOpen) {
        expect(img).toHaveAttribute("src", "/api/media/proyek/file");
        expect(img).toHaveStyle({ objectFit: "contain" });
      }
    });
  });

  it("shows a placeholder when the item has no image", () => {
    render(
      <DetailDialog
        open
        onOpenChange={() => {}}
        kind="Detail artikel"
        title="Tanpa gambar"
        fields={[]}
      />,
    );
    const placeholder = screen.getByRole("img", { name: "Media / dokumentasi" });
    expect(placeholder.tagName).not.toBe("IMG");
  });
});
