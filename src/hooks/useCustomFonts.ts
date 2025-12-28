import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CustomFont {
  id: string;
  name: string;
  font_file_url: string;
  is_active: boolean;
}

export function useCustomFonts() {
  return useQuery({
    queryKey: ["custom-fonts", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_fonts")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });
      
      if (error) throw error;
      return data as CustomFont[];
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
}

// Function to get a random font from the list
export function getRandomFont(fonts: CustomFont[] | undefined): CustomFont | null {
  if (!fonts || fonts.length === 0) return null;
  const randomIndex = Math.floor(Math.random() * fonts.length);
  return fonts[randomIndex];
}

// Function to load a font dynamically
export async function loadCustomFont(font: CustomFont): Promise<FontFace | null> {
  try {
    // Most uploaded Bengali TTFs are single-weight; treat them as regular (400)
    // so Canvas font matching doesn't fall back to the default font.
    const fontFace = new FontFace(
      `CustomFont-${font.id}`,
      `url(${font.font_file_url})`,
      { weight: "400", style: "normal" }
    );
    await fontFace.load();
    document.fonts.add(fontFace);
    return fontFace;
  } catch (error) {
    console.error("Error loading custom font:", error);
    return null;
  }
}

// Function to get font family name
export function getFontFamily(font: CustomFont | null): string {
  if (!font) return '"Kalpurush"';
  return `"CustomFont-${font.id}", "Kalpurush"`;
}
